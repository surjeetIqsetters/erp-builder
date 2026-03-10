// ============================================
// AUTH API ROUTES - LOGIN
// Enterprise-grade authentication with HttpOnly cookies
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyPassword } from '@/lib/auth/password';
import { generateTokenPair, hashToken } from '@/lib/auth/jwt';
import { logAuthEvent } from '@/lib/audit/service';
import { enforceRateLimit, getRateLimitIdentifier, Errors, ErrorCodes } from '@/lib/shared';
import type { LoginResponse } from '@/types/auth';

// ============================================
// Cookie Configuration
// ============================================

const COOKIE_CONFIG = {
  // Access token: short-lived, for API requests
  accessToken: {
    name: 'erp_access_token',
    maxAge: 15 * 60, // 15 minutes
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  },
  // Refresh token: long-lived, for refreshing access
  refreshToken: {
    name: 'erp_refresh_token',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  },
};

// ============================================
// Login Endpoint
// ============================================

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const body = await request.json();
    const { email, password, deviceId, deviceName, rememberMe } = body;
    
    // Get client identifier for rate limiting
    const clientIP = request.headers.get('x-forwarded-for')?.split(',')[0] || 
                     request.headers.get('x-real-ip') || 
                     'unknown';
    const identifier = getRateLimitIdentifier(undefined, clientIP);
    
    // Validate input
    if (!email || !password) {
      return NextResponse.json({
        success: false,
        error: {
          code: ErrorCodes.VALIDATION_REQUIRED_FIELD.code,
          message: 'Email and password are required',
        },
      }, { status: 400 });
    }
    
    // Rate limiting
    try {
      await enforceRateLimit(identifier, 'auth', 'AUTH');
    } catch (error) {
      return NextResponse.json({
        success: false,
        error: {
          code: ErrorCodes.RATE_LIMITED.code,
          message: 'Too many login attempts. Please try again later.',
          retryAfter: 60,
        },
      }, { 
        status: 429,
        headers: {
          'Retry-After': '60',
        },
      });
    }
    
    // Find user
    const user = await db.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        userRoles: {
          where: { isActive: true },
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });
    
    // User not found or inactive
    if (!user || !user.isActive) {
      return NextResponse.json({
        success: false,
        error: {
          code: ErrorCodes.AUTH_INVALID_CREDENTIALS.code,
          message: 'Invalid email or password',
        },
      }, { status: 401 });
    }
    
    // Check if account is locked
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const retryAfter = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 1000);
      return NextResponse.json({
        success: false,
        error: {
          code: 'ACCOUNT_LOCKED',
          message: 'Account is temporarily locked',
          retryAfter,
        },
      }, { 
        status: 423,
        headers: { 'Retry-After': retryAfter.toString() },
      });
    }
    
    // Verify password
    const isValidPassword = await verifyPassword(password, user.passwordHash);
    
    if (!isValidPassword) {
      // Increment failed attempts
      const failedCount = user.failedLoginCount + 1;
      const updateData: any = { failedLoginCount: failedCount };
      
      // Lock account after 5 failed attempts
      if (failedCount >= 5) {
        updateData.lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 min lock
      }
      
      await db.user.update({
        where: { id: user.id },
        data: updateData,
      });
      
      return NextResponse.json({
        success: false,
        error: {
          code: ErrorCodes.AUTH_INVALID_CREDENTIALS.code,
          message: 'Invalid email or password',
        },
      }, { status: 401 });
    }
    
    // Get user roles
    const userRoles = user.userRoles;
    if (userRoles.length === 0) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'NO_ROLE_ASSIGNED',
          message: 'No roles assigned to this account. Contact support.',
        },
      }, { status: 403 });
    }
    
    // Multi-role selection needed?
    if (userRoles.length > 1 && !userRoles.some(ur => ur.isPrimary)) {
      // Return temporary session for role selection
      return NextResponse.json({
        success: true,
        data: {
          requiresRoleSelection: true,
          userId: user.id,
          availableRoles: userRoles.map(ur => ({
            id: ur.role.id,
            code: ur.role.code,
            name: ur.role.name,
            type: ur.role.type,
          })),
        },
      }, { status: 200 });
    }
    
    // Get primary role
    const primaryRole = userRoles.find(ur => ur.isPrimary) || userRoles[0];
    const role = primaryRole.role;
    const permissions = role.rolePermissions?.map(rp => rp.permission.code) || [];
    
    // Create session
    const session = await db.session.create({
      data: {
        userId: user.id,
        tokenHash: '',
        ipAddress: clientIP,
        userAgent: request.headers.get('user-agent'),
        deviceId,
        deviceName,
        currentRoleId: role.id,
        currentRoleCode: role.code,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      },
    });
    
    // Generate tokens
    const tokens = generateTokenPair(
      { 
        id: user.id, 
        email: user.email, 
        name: user.name, 
        isActive: user.isActive, 
        twoFactorEnabled: user.twoFactorEnabled, 
        createdAt: user.createdAt, 
        updatedAt: user.updatedAt, 
        roles: [] 
      },
      { 
        id: role.id, 
        code: role.code, 
        name: role.name, 
        type: role.type, 
        level: role.level, 
        isActive: role.isActive, 
        isSystem: role.isSystem, 
        createdAt: role.createdAt, 
        updatedAt: role.updatedAt 
      },
      permissions,
      session.id
    );
    
    // Update session with token hash
    await db.session.update({
      where: { id: session.id },
      data: { tokenHash: hashToken(tokens.accessToken) },
    });
    
    // Create refresh token
    await db.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(tokens.refreshToken),
        expiresAt: new Date(Date.now() + tokens.refreshExpiresIn * 1000),
        ipAddress: clientIP,
        userAgent: request.headers.get('user-agent'),
      },
    });
    
    // Update user login info
    await db.user.update({
      where: { id: user.id },
      data: { 
        lastLoginAt: new Date(), 
        failedLoginCount: 0,
        lockedUntil: null, // Clear any locks
      },
    });
    
    // Log auth event
    await logAuthEvent('login', { userId: user.id, sessionId: session.id });
    
    // Create response
    const response = NextResponse.json<LoginResponse>({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone || undefined,
          roles: userRoles.map(ur => ({
            id: ur.id,
            roleId: ur.roleId,
            role: { 
              id: ur.role.id, 
              code: ur.role.code, 
              name: ur.role.name, 
              type: ur.role.type, 
              level: ur.role.level, 
              isActive: ur.role.isActive, 
              isSystem: ur.role.isSystem, 
              createdAt: ur.role.createdAt, 
              updatedAt: ur.role.updatedAt 
            },
            isPrimary: ur.isPrimary,
            isActive: ur.isActive,
            assignedAt: ur.assignedAt,
          })),
          currentRole: { 
            id: role.id, 
            code: role.code, 
            name: role.name, 
            type: role.type, 
            level: role.level, 
            isActive: role.isActive, 
            isSystem: role.isSystem, 
            createdAt: role.createdAt, 
            updatedAt: role.updatedAt, 
            permissions: permissions.map(p => ({ code: p })) 
          },
          isActive: user.isActive,
          twoFactorEnabled: user.twoFactorEnabled,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
        // Don't send tokens in body - use cookies
        accessToken: '', // Placeholder for response type
        refreshToken: '', // Placeholder for response type
        expiresIn: tokens.expiresIn,
      },
    }, { status: 200 });
    
    // Set HttpOnly cookies
    // Access token cookie (short-lived)
    response.cookies.set({
      name: COOKIE_CONFIG.accessToken.name,
      value: tokens.accessToken,
      maxAge: rememberMe ? COOKIE_CONFIG.accessToken.maxAge * 4 : COOKIE_CONFIG.accessToken.maxAge,
      httpOnly: COOKIE_CONFIG.accessToken.httpOnly,
      secure: COOKIE_CONFIG.accessToken.secure,
      sameSite: COOKIE_CONFIG.accessToken.sameSite,
      path: COOKIE_CONFIG.accessToken.path,
    });
    
    // Refresh token cookie (long-lived)
    response.cookies.set({
      name: COOKIE_CONFIG.refreshToken.name,
      value: tokens.refreshToken,
      maxAge: rememberMe ? COOKIE_CONFIG.refreshToken.maxAge * 4 : COOKIE_CONFIG.refreshToken.maxAge,
      httpOnly: COOKIE_CONFIG.refreshToken.httpOnly,
      secure: COOKIE_CONFIG.refreshToken.secure,
      sameSite: COOKIE_CONFIG.refreshToken.sameSite,
      path: COOKIE_CONFIG.refreshToken.path,
    });
    
    console.log(`[Auth] Login successful for ${email} in ${Date.now() - startTime}ms`);
    
    return response;
    
  } catch (error) {
    console.error('[Auth] Login error:', error);
    return NextResponse.json({
      success: false,
      error: {
        code: ErrorCodes.INTERNAL_ERROR.code,
        message: 'An unexpected error occurred',
      },
    }, { status: 500 });
  }
}
