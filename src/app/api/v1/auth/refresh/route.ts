// ============================================
// AUTH API ROUTES - REFRESH TOKEN
// Enterprise-grade token refresh
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyRefreshToken, generateTokenPair, hashToken } from '@/lib/auth/jwt';
import { getRolePermissions } from '@/lib/permissions/service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { refreshToken } = body;
    
    if (!refreshToken) {
      return NextResponse.json({
        success: false,
        error: { code: 'MISSING_TOKEN', message: 'Refresh token required' },
      }, { status: 400 });
    }
    
    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);
    
    if (!decoded) {
      return NextResponse.json({
        success: false,
        error: { code: 'INVALID_TOKEN', message: 'Invalid refresh token' },
      }, { status: 401 });
    }
    
    // Check if refresh token exists and is not revoked
    const storedToken = await db.refreshToken.findUnique({
      where: { tokenHash: hashToken(refreshToken) },
      include: {
        user: {
          include: {
            userRoles: {
              where: { isActive: true, isPrimary: true },
              include: { role: true },
            },
          },
        },
      },
    });
    
    if (!storedToken || storedToken.isRevoked) {
      return NextResponse.json({
        success: false,
        error: { code: 'TOKEN_REVOKED', message: 'Token has been revoked' },
      }, { status: 401 });
    }
    
    if (storedToken.expiresAt < new Date()) {
      return NextResponse.json({
        success: false,
        error: { code: 'TOKEN_EXPIRED', message: 'Refresh token has expired' },
      }, { status: 401 });
    }
    
    const user = storedToken.user;
    
    if (!user.isActive) {
      return NextResponse.json({
        success: false,
        error: { code: 'ACCOUNT_INACTIVE', message: 'Account is deactivated' },
      }, { status: 403 });
    }
    
    // Get current session
    const session = await db.session.findFirst({
      where: {
        userId: user.id,
        id: decoded.sessionId,
        expiresAt: { gt: new Date() },
      },
    });
    
    if (!session) {
      return NextResponse.json({
        success: false,
        error: { code: 'SESSION_EXPIRED', message: 'Session has expired' },
      }, { status: 401 });
    }
    
    // Get role
    const primaryRole = user.userRoles[0];
    if (!primaryRole) {
      return NextResponse.json({
        success: false,
        error: { code: 'NO_ROLE', message: 'No active role found' },
      }, { status: 403 });
    }
    
    const permissions = await getRolePermissions(primaryRole.roleId);
    
    // Generate new tokens
    const tokens = generateTokenPair(
      { id: user.id, email: user.email, name: user.name, isActive: user.isActive, twoFactorEnabled: user.twoFactorEnabled, createdAt: user.createdAt, updatedAt: user.updatedAt, roles: [] },
      { id: primaryRole.role.id, code: primaryRole.role.code, name: primaryRole.role.name, type: primaryRole.role.type, level: primaryRole.role.level, isActive: primaryRole.role.isActive, isSystem: primaryRole.role.isSystem, createdAt: primaryRole.role.createdAt, updatedAt: primaryRole.role.updatedAt },
      permissions,
      session.id
    );
    
    // Update session
    await db.session.update({
      where: { id: session.id },
      data: {
        tokenHash: hashToken(tokens.accessToken),
        lastActivityAt: new Date(),
      },
    });
    
    // Create new refresh token
    await db.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(tokens.refreshToken),
        expiresAt: new Date(Date.now() + tokens.refreshExpiresIn * 1000),
        ipAddress: request.headers.get('x-forwarded-for')?.split(',')[0],
        userAgent: request.headers.get('user-agent'),
      },
    });
    
    // Revoke old refresh token
    await db.refreshToken.update({
      where: { id: storedToken.id },
      data: {
        isRevoked: true,
        revokedAt: new Date(),
        revokedReason: 'Replaced by new token',
      },
    });
    
    return NextResponse.json({
      success: true,
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: tokens.expiresIn,
      },
    }, { status: 200 });
    
  } catch (error) {
    console.error('Refresh token error:', error);
    return NextResponse.json({
      success: false,
      error: { code: 'SERVER_ERROR', message: 'Internal server error' },
    }, { status: 500 });
  }
}
