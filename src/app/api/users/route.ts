import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/users - Get all users
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const roleCode = searchParams.get('role');

    const where: any = { deletedAt: null };

    const users = await db.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatar: true,
        isActive: true,
        emailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        userRoles: {
          where: { isActive: true },
          select: {
            id: true,
            isPrimary: true,
            role: {
              select: {
                id: true,
                code: true,
                name: true,
                type: true,
              }
            }
          }
        },
        employeeProfile: {
          select: {
            employeeId: true,
            department: true,
            designation: true,
          }
        },
        _count: {
          select: {
            userRoles: true,
            sessions: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Filter by role if specified
    let filteredUsers = users;
    if (roleCode) {
      filteredUsers = users.filter(user =>
        user.userRoles.some(ur => ur.role.code === roleCode)
      );
    }

    return NextResponse.json({ success: true, data: filteredUsers });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

// POST /api/users - Create a new user
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, name, phone, roleId } = body;

    // Check if user already exists
    const existingUser = await db.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    // Create user with role assignment
    const user = await db.user.create({
      data: {
        email,
        name,
        phone,
        passwordHash: '', // Will need to be set via password reset
        userRoles: roleId ? {
          create: {
            roleId,
            isPrimary: true,
          }
        } : undefined,
      },
      include: {
        userRoles: {
          include: {
            role: true
          }
        }
      }
    });

    return NextResponse.json({ success: true, data: user });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create user' },
      { status: 500 }
    );
  }
}
