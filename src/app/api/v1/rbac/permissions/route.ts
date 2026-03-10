/**
 * Permissions API Routes
 * Handles permission management operations
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/v1/rbac/permissions - List all permissions
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const moduleFilter = searchParams.get('module');
    const action = searchParams.get('action');

    const where: any = { isActive: true };
    if (moduleFilter) {
      where.module = moduleFilter;
    }
    if (action) {
      where.action = action;
    }

    const permissions = await db.permission.findMany({
      where,
      orderBy: [
        { module: 'asc' },
        { action: 'asc' },
      ],
    });

    // Group permissions by module
    const groupedPermissions = permissions.reduce((acc, perm) => {
      if (!acc[perm.module]) {
        acc[perm.module] = [];
      }
      acc[perm.module].push({
        id: perm.id,
        code: perm.code,
        name: perm.name,
        description: perm.description,
        module: perm.module,
        action: perm.action,
        scope: perm.scope,
        isActive: perm.isActive,
      });
      return acc;
    }, {} as Record<string, any[]>);

    return NextResponse.json({
      success: true,
      data: {
        permissions,
        grouped: groupedPermissions,
        modules: [...new Set(permissions.map(p => p.module))],
        actions: [...new Set(permissions.map(p => p.action))],
      },
    });
  } catch (error) {
    console.error('Error fetching permissions:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch permissions' },
      { status: 500 }
    );
  }
}

// POST /api/v1/rbac/permissions - Create a new permission
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, name, description, module, action, scope } = body;

    // Check if permission code already exists
    const existingPermission = await db.permission.findUnique({
      where: { code },
    });

    if (existingPermission) {
      return NextResponse.json(
        { success: false, error: 'Permission code already exists' },
        { status: 400 }
      );
    }

    const permission = await db.permission.create({
      data: {
        code,
        name,
        description,
        module,
        action,
        scope: scope || 'OWN',
        isActive: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: permission,
      message: 'Permission created successfully',
    });
  } catch (error) {
    console.error('Error creating permission:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create permission' },
      { status: 500 }
    );
  }
}
