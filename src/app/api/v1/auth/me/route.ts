// ============================================
// AUTH API ROUTES - ME (Get Current User)
// Returns the current authenticated user from session
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken, extractTokenFromCookie } from '@/lib/auth/jwt';

export async function GET(request: NextRequest) {
  try {
    // Extract token from HttpOnly cookie
    const cookieHeader = request.headers.get('cookie') || '';
    const token = extractTokenFromCookie(cookieHeader, 'erp_access_token');
    
    if (!token) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No active session',
        },
      }, { status: 401 });
    }
    
    // Verify token
    const payload = verifyToken(token);
    
    if (!payload || !payload.userId) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid or expired session',
        },
      }, { status: 401 });
    }
    
    // Get user from database
    const user = await db.user.findUnique({
      where: { id: payload.userId },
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
    
    if (!user || !user.isActive) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found or inactive',
        },
      }, { status: 401 });
    }
    
    // Get current role from session or use primary role
    const session = await db.session.findFirst({
      where: {
        userId: user.id,
        id: payload.sessionId,
        expiresAt: { gt: new Date() },
      },
    });
    
    let currentRole = null;
    
    if (session?.currentRoleId) {
      const roleWithPerms = await db.role.findUnique({
        where: { id: session.currentRoleId },
        include: {
          rolePermissions: {
            include: { permission: true },
          },
        },
      });
      if (roleWithPerms) {
        currentRole = roleWithPerms;
      }
    }
    
    // Fallback to primary role
    if (!currentRole) {
      const primaryUserRole = user.userRoles.find(ur => ur.isPrimary) || user.userRoles[0];
      if (primaryUserRole) {
        currentRole = primaryUserRole.role;
      }
    }
    
    const permissions = currentRole?.rolePermissions?.map(rp => rp.permission.code) || [];
    
    // Return user data
    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone || undefined,
          roles: user.userRoles.map(ur => ({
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
              updatedAt: ur.role.updatedAt,
            },
            isPrimary: ur.isPrimary,
            isActive: ur.isActive,
            assignedAt: ur.assignedAt,
          })),
          currentRole: currentRole ? {
            id: currentRole.id,
            code: currentRole.code,
            name: currentRole.name,
            type: currentRole.type,
            level: currentRole.level,
            isActive: currentRole.isActive,
            isSystem: currentRole.isSystem,
            createdAt: currentRole.createdAt,
            updatedAt: currentRole.updatedAt,
            permissions: permissions.map(p => ({ code: p })),
          } : undefined,
          isActive: user.isActive,
          twoFactorEnabled: user.twoFactorEnabled,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      },
    }, { status: 200 });
    
  } catch (error) {
    console.error('[Auth] ME error:', error);
    return NextResponse.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to get user session',
      },
    }, { status: 500 });
  }
}
