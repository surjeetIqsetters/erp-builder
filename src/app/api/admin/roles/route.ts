// ============================================
// ADMIN ROLE MANAGEMENT API
// SuperAdmin can create, update, delete roles
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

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
// GET ALL ROLES WITH PERMISSIONS
// ============================================
export async function GET(request: NextRequest) {
  try {
    const roles = await db.role.findMany({
      include: {
        rolePermissions: {
          include: { permission: true }
        },
        _count: {
          select: { userRoles: true }
        }
      },
      orderBy: [{ type: 'asc' }, { level: 'asc' }],
    });

    // Get all permissions grouped by module
    const permissions = await db.permission.findMany({
      orderBy: [{ module: 'asc' }, { action: 'asc' }],
    });

    const permissionsByModule = permissions.reduce((acc, p) => {
      if (!acc[p.module]) acc[p.module] = [];
      acc[p.module].push({
        id: p.id,
        code: p.code,
        name: p.name,
        action: p.action,
        resource: p.resource,
        scope: p.scope,
      });
      return acc;
    }, {} as Record<string, typeof permissions>);

    return success({
      roles: roles.map(r => ({
        id: r.id,
        code: r.code,
        name: r.name,
        description: r.description,
        type: r.type,
        level: r.level,
        isActive: r.isActive,
        isSystem: r.isSystem,
        parent: r.parentId,
        createdAt: r.createdAt,
        userCount: r._count.userRoles,
        permissions: r.rolePermissions.map(rp => ({
          id: rp.permission.id,
          code: rp.permission.code,
          name: rp.permission.name,
          module: rp.permission.module,
        })),
      })),
      permissionsByModule,
      allPermissions: permissions,
    });
  } catch (err) {
    console.error('Error fetching roles:', err);
    return error('Failed to fetch roles', 'SERVER_ERROR', 500);
  }
}

// ============================================
// CREATE NEW ROLE
// ============================================
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, code, description, type, level, parentId, permissionIds, isActive } = body;

    // Validate required fields
    if (!name || !code || !type) {
      return error('Name, code, and type are required', 'VALIDATION_ERROR');
    }

    // Check if role code already exists
    const existingRole = await db.role.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (existingRole) {
      return error('Role code already exists', 'DUPLICATE_CODE');
    }

    // Check if role name already exists
    const existingName = await db.role.findUnique({
      where: { name },
    });

    if (existingName) {
      return error('Role name already exists', 'DUPLICATE_NAME');
    }

    // Create role
    const newRole = await db.role.create({
      data: {
        code: code.toUpperCase(),
        name,
        description: description || null,
        type,
        level: level || 99,
        parentId: parentId || null,
        isActive: isActive !== undefined ? isActive : true,
        isSystem: false,
      },
    });

    // Assign permissions if provided
    if (permissionIds && permissionIds.length > 0) {
      await db.rolePermission.createMany({
        data: permissionIds.map((pid: string) => ({
          roleId: newRole.id,
          permissionId: pid,
        })),
        skipDuplicates: true,
      });
    }

    // Fetch the created role with permissions
    const createdRole = await db.role.findUnique({
      where: { id: newRole.id },
      include: {
        rolePermissions: {
          include: { permission: true }
        }
      }
    });

    return success(createdRole, 'Role created successfully');
  } catch (err) {
    console.error('Error creating role:', err);
    return error('Failed to create role', 'SERVER_ERROR', 500);
  }
}

// ============================================
// UPDATE ROLE
// ============================================
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, description, type, level, parentId, permissionIds, isActive } = body;

    if (!id) {
      return error('Role ID is required', 'VALIDATION_ERROR');
    }

    // Check if role exists
    const existingRole = await db.role.findUnique({
      where: { id },
    });

    if (!existingRole) {
      return error('Role not found', 'NOT_FOUND', 404);
    }

    // Prevent modifying system roles critical properties
    if (existingRole.isSystem && (name || type || level !== undefined)) {
      return error('Cannot modify core properties of system roles', 'SYSTEM_ROLE_PROTECTED');
    }

    // Update role
    const updatedRole = await db.role.update({
      where: { id },
      data: {
        name: name || undefined,
        description: description !== undefined ? description : undefined,
        type: type || undefined,
        level: level !== undefined ? level : undefined,
        parentId: parentId !== undefined ? parentId : undefined,
        isActive: isActive !== undefined ? isActive : undefined,
      },
    });

    // Update permissions if provided
    if (permissionIds !== undefined) {
      // Delete existing permissions
      await db.rolePermission.deleteMany({
        where: { roleId: id },
      });

      // Add new permissions
      if (permissionIds.length > 0) {
        await db.rolePermission.createMany({
          data: permissionIds.map((pid: string) => ({
            roleId: id,
            permissionId: pid,
          })),
          skipDuplicates: true,
        });
      }
    }

    // Fetch updated role
    const result = await db.role.findUnique({
      where: { id },
      include: {
        rolePermissions: {
          include: { permission: true }
        }
      }
    });

    return success(result, 'Role updated successfully');
  } catch (err) {
    console.error('Error updating role:', err);
    return error('Failed to update role', 'SERVER_ERROR', 500);
  }
}

// ============================================
// DELETE ROLE
// ============================================
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return error('Role ID is required', 'VALIDATION_ERROR');
    }

    // Check if role exists
    const existingRole = await db.role.findUnique({
      where: { id },
      include: {
        _count: {
          select: { userRoles: true }
        }
      }
    });

    if (!existingRole) {
      return error('Role not found', 'NOT_FOUND', 404);
    }

    // Prevent deleting system roles
    if (existingRole.isSystem) {
      return error('Cannot delete system roles', 'SYSTEM_ROLE_PROTECTED');
    }

    // Check if role has users assigned
    if (existingRole._count.userRoles > 0) {
      return error(`Cannot delete role with ${existingRole._count.userRoles} users assigned. Remove users first.`, 'ROLE_IN_USE');
    }

    // Delete role permissions first
    await db.rolePermission.deleteMany({
      where: { roleId: id },
    });

    // Delete role
    await db.role.delete({
      where: { id },
    });

    return success(null, 'Role deleted successfully');
  } catch (err) {
    console.error('Error deleting role:', err);
    return error('Failed to delete role', 'SERVER_ERROR', 500);
  }
}
