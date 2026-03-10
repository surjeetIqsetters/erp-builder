/**
 * User Role Assignment API Routes
 * Handles user-role assignments
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/v1/rbac/users - List users with their roles
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const roleId = searchParams.get('roleId');
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    const where: any = {};
    if (status) {
      where.isActive = status === 'active';
    }
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
      ];
    }

    const users = await db.user.findMany({
      where,
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                _count: {
                  select: { rolePermissions: true },
                },
              },
            },
          },
          where: roleId ? { roleId } : undefined,
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    // Find primary role for each user
    const formattedUsers = users.map(user => {
      const primaryRole = user.userRoles.find(ur => ur.isPrimary);
      return {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        status: user.isActive ? 'ACTIVE' : 'INACTIVE',
        currentRole: primaryRole ? {
          id: primaryRole.role.id,
          code: primaryRole.role.code,
          name: primaryRole.role.name,
        } : null,
        roles: user.userRoles.map(ur => ({
          id: ur.id,
          roleId: ur.roleId,
          role: {
            id: ur.role.id,
            code: ur.role.code,
            name: ur.role.name,
          },
          isPrimary: ur.isPrimary,
        })),
        createdAt: user.createdAt,
      };
    });

    return NextResponse.json({
      success: true,
      data: formattedUsers,
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

// POST /api/v1/rbac/users - Assign role to user
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, roleId, isPrimary, assignedById } = body;

    // Check if user exists
    const user = await db.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if role exists
    const role = await db.role.findUnique({
      where: { id: roleId },
    });

    if (!role) {
      return NextResponse.json(
        { success: false, error: 'Role not found' },
        { status: 404 }
      );
    }

    // Check if assignment already exists
    const existingAssignment = await db.userRole.findUnique({
      where: {
        userId_roleId: { userId, roleId },
      },
    });

    if (existingAssignment) {
      return NextResponse.json(
        { success: false, error: 'User already has this role' },
        { status: 400 }
      );
    }

    // If setting as primary, unset other primary roles
    if (isPrimary) {
      await db.userRole.updateMany({
        where: { userId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    // Create assignment
    const userRole = await db.userRole.create({
      data: {
        userId,
        roleId,
        isPrimary: isPrimary || false,
        assignedById,
      },
      include: {
        role: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: userRole,
      message: 'Role assigned successfully',
    });
  } catch (error) {
    console.error('Error assigning role:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to assign role' },
      { status: 500 }
    );
  }
}

// DELETE /api/v1/rbac/users - Remove role from user
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId');
    const roleId = searchParams.get('roleId');

    if (!userId || !roleId) {
      return NextResponse.json(
        { success: false, error: 'userId and roleId are required' },
        { status: 400 }
      );
    }

    await db.userRole.delete({
      where: {
        userId_roleId: { userId, roleId },
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Role removed successfully',
    });
  } catch (error) {
    console.error('Error removing role:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to remove role' },
      { status: 500 }
    );
  }
}
