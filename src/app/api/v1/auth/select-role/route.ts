// ============================================
// AUTH API ROUTES - ROLE SELECTION
// For users with multiple roles
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateTokenPair, hashToken } from '@/lib/auth/jwt';
import { getRolePermissions } from '@/lib/permissions/service';
import { logAuthEvent } from '@/lib/audit/service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, roleId } = body;
    
    if (!userId || !roleId) {
      return NextResponse.json({
        success: false,
        error: { code: 'INVALID_INPUT', message: 'User ID and Role ID required' },
      }, { status: 400 });
    }
    
    // Verify user exists and has this role
    const userRole = await db.userRole.findFirst({
      where: {
        userId,
        roleId,
        isActive: true,
      },
      include: {
        user: true,
        role: true,
      },
    });
    
    if (!userRole) {
      return NextResponse.json({
        success: false,
        error: { code: 'ROLE_NOT_ASSIGNED', message: 'Role not assigned to user' },
      }, { status: 403 });
    }
    
    const user = userRole.user;
    const role = userRole.role;
    
    if (!user.isActive) {
      return NextResponse.json({
        success: false,
        error: { code: 'ACCOUNT_INACTIVE', message: 'Account is deactivated' },
      }, { status: 403 });
    }
    
    // Get permissions
    const permissions = await getRolePermissions(roleId);
    
    // Create new session
    const clientIP = request.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown';
    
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
      { id: user.id, email: user.email, name: user.name, isActive: user.isActive, twoFactorEnabled: user.twoFactorEnabled, createdAt: user.createdAt, updatedAt: user.updatedAt, roles: [] },
      { id: role.id, code: role.code, name: role.name, type: role.type, level: role.level, isActive: role.isActive, isSystem: role.isSystem, createdAt: role.createdAt, updatedAt: role.updatedAt },
      permissions,
      session.id
    );
    
    // Update session with token
    await db.session.update({
      where: { id: session.id },
      data: { tokenHash: hashToken(tokens.accessToken) },
    });
    
    // Store refresh token
    await db.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(tokens.refreshToken),
        expiresAt: new Date(Date.now() + tokens.refreshExpiresIn * 1000),
        ipAddress: clientIP,
        userAgent: request.headers.get('user-agent'),
      },
    });
    
    // Log role selection
    await logAuthEvent('login', {
      userId: user.id,
      sessionId: session.id,
    });
    
    // Get all user roles
    const allUserRoles = await db.userRole.findMany({
      where: { userId: user.id, isActive: true },
      include: { role: true },
    });
    
    return NextResponse.json({
      success: true,
      message: 'Role selected successfully',
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          roles: allUserRoles.map(ur => ({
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
            permissions: permissions.map(p => ({ code: p })),
          },
          isActive: user.isActive,
          twoFactorEnabled: user.twoFactorEnabled,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: tokens.expiresIn,
      },
    }, { status: 200 });
    
  } catch (error) {
    console.error('Role selection error:', error);
    return NextResponse.json({
      success: false,
      error: { code: 'SERVER_ERROR', message: 'Internal server error' },
    }, { status: 500 });
  }
}
