/**
 * RBAC API Routes
 * Handles role and permission management operations
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/v1/rbac/roles - List all roles
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get('type');
    const includePermissions = searchParams.get('includePermissions') === 'true';

    const where: any = {};
    if (type) {
      where.type = type;
    }

    const roles = await db.role.findMany({
      where,
      include: {
        _count: {
          select: {
            userRoles: true,
            rolePermissions: true,
          },
        },
        ...(includePermissions && {
          rolePermissions: {
            include: {
              permission: true,
            },
          },
        }),
      },
      orderBy: [
        { level: 'asc' },
        { name: 'asc' },
      ],
    });

    const formattedRoles = roles.map(role => ({
      id: role.id,
      code: role.code,
      name: role.name,
      description: role.description,
      type: role.type,
      level: role.level,
      isActive: role.isActive,
      isSystem: role.isSystem,
      accessScope: 'ALL', // Default, can be derived from permissions
      permissionCount: role._count.rolePermissions,
      userCount: role._count.userRoles,
      createdAt: role.createdAt,
      permissions: includePermissions ? role.rolePermissions?.map((rp: any) => rp.permission) : undefined,
    }));

    return NextResponse.json({
      success: true,
      data: formattedRoles,
    });
  } catch (error) {
    console.error('Error fetching roles:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch roles' },
      { status: 500 }
    );
  }
}

// POST /api/v1/rbac/roles - Create a new role
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, name, description, type, level, accessScope, permissionIds } = body;

    // Check if role code already exists
    const existingRole = await db.role.findUnique({
      where: { code },
    });

    if (existingRole) {
      return NextResponse.json(
        { success: false, error: 'Role code already exists' },
        { status: 400 }
      );
    }

    // Create role
    const role = await db.role.create({
      data: {
        code,
        name,
        description,
        type: type || 'INTERNAL',
        level: level || 5,
        isActive: true,
        isSystem: false,
      },
    });

    // Assign permissions if provided
    if (permissionIds && permissionIds.length > 0) {
      await db.rolePermission.createMany({
        data: permissionIds.map((permissionId: string) => ({
          roleId: role.id,
          permissionId,
        })),
      });
    }

    return NextResponse.json({
      success: true,
      data: role,
      message: 'Role created successfully',
    });
  } catch (error) {
    console.error('Error creating role:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create role' },
      { status: 500 }
    );
  }
}
