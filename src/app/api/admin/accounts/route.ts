// ============================================
// ADMIN ACCOUNT MANAGEMENT API
// Switch accounts, view all users with roles
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateTokenPair, hashToken } from '@/lib/auth/jwt';

const success = (data: unknown, message?: string) => NextResponse.json({
  success: true,
  message,
  data,
});

const error = (message: string, code?: string, status = 400) => NextResponse.json({
  success: false,
  error: { code: code || 'ERROR', message },
}, { status });

// ============================================
// GET ALL USERS WITH ROLES
// ============================================
export async function GET(request: NextRequest) {
  try {
    const users = await db.user.findMany({
      where: { deletedAt: null },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true }
                }
              }
            }
          }
        },
        employeeProfile: true,
        customerProfile: true,
        channelPartnerProfile: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Format users for display
    const formattedUsers = users.map(user => ({
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      isActive: user.isActive,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      roles: user.userRoles.map(ur => ({
        id: ur.role.id,
        code: ur.role.code,
        name: ur.role.name,
        type: ur.role.type,
        level: ur.role.level,
        isPrimary: ur.isPrimary,
        permissions: ur.role.rolePermissions?.map(rp => rp.permission.code) || [],
      })),
      profile: user.employeeProfile || user.customerProfile || user.channelPartnerProfile || null,
      profileType: user.employeeProfile ? 'employee' : user.customerProfile ? 'customer' : user.channelPartnerProfile ? 'partner' : null,
    }));

    return success(formattedUsers);
  } catch (err) {
    console.error('Error fetching accounts:', err);
    return error('Failed to fetch accounts', 'SERVER_ERROR', 500);
  }
}

// ============================================
// SWITCH ACCOUNT (IMPERSONATE)
// ============================================
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, roleId } = body;

    if (!userId) {
      return error('User ID is required', 'VALIDATION_ERROR');
    }

    // Find the user
    const user = await db.user.findUnique({
      where: { id: userId },
      include: {
        userRoles: {
          where: roleId ? { roleId } : { isActive: true },
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true }
                }
              }
            }
          }
        }
      },
    });

    if (!user) {
      return error('User not found', 'NOT_FOUND', 404);
    }

    if (!user.isActive) {
      return error('User account is inactive', 'FORBIDDEN', 403);
    }

    const userRoles = user.userRoles;
    if (userRoles.length === 0) {
      return error('User has no roles assigned', 'NO_ROLES', 400);
    }

    // Get the role to use
    const primaryRole = userRoles.find(ur => ur.isPrimary) || userRoles[0];
    const role = primaryRole.role;
    const permissions = role.rolePermissions?.map(rp => rp.permission.code) || [];

    // Create session
    const clientIP = request.headers.get('x-forwarded-for')?.split(',')[0] || 
                     request.headers.get('x-real-ip') || 
                     'unknown';

    const session = await db.session.create({
      data: {
        userId: user.id,
        tokenHash: '',
        ipAddress: clientIP,
        userAgent: request.headers.get('user-agent'),
        currentRoleId: role.id,
        currentRoleCode: role.code,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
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
      data: { lastLoginAt: new Date() },
    });

    // Create response
    const response = NextResponse.json({
      success: true,
      message: 'Account switched successfully',
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          roles: userRoles.map(ur => ({
            id: ur.id,
            roleId: ur.roleId,
            role: {
              id: ur.role.id,
              code: ur.role.code,
              name: ur.role.name,
              type: ur.role.type,
              level: ur.role.level,
            },
            isPrimary: ur.isPrimary,
          })),
          currentRole: {
            id: role.id,
            code: role.code,
            name: role.name,
            type: role.type,
            level: role.level,
            permissions: permissions.map(p => ({ code: p })),
          },
          isActive: user.isActive,
        },
        accessToken: tokens.accessToken,
        expiresIn: tokens.expiresIn,
      },
    });

    // Set cookies
    response.cookies.set({
      name: 'erp_access_token',
      value: tokens.accessToken,
      maxAge: 15 * 60,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    response.cookies.set({
      name: 'erp_refresh_token',
      value: tokens.refreshToken,
      maxAge: 7 * 24 * 60 * 60,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    return response;
  } catch (err) {
    console.error('Error switching account:', err);
    return error('Failed to switch account', 'SERVER_ERROR', 500);
  }
}
