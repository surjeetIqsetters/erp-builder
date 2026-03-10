// ============================================
// SETUP ENDPOINT
// Creates admin user with proper authentication
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import * as bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { email, password, name } = body;

    // Default admin credentials
    const adminEmail = email || 'admin@realestateserp.com';
    const adminPassword = password || 'Admin@123456';
    const adminName = name || 'Super Administrator';

    // Check if user already exists
    const existingUser = await db.user.findUnique({
      where: { email: adminEmail },
    });

    if (existingUser) {
      // Update password if user exists
      const hashedPassword = await bcrypt.hash(adminPassword, SALT_ROUNDS);
      await db.user.update({
        where: { id: existingUser.id },
        data: {
          passwordHash: hashedPassword,
          isActive: true,
          emailVerified: new Date(),
        },
      });

      return NextResponse.json({
        success: true,
        message: 'User password updated',
        credentials: {
          email: adminEmail,
          password: adminPassword,
        },
      });
    }

    // Create new admin user
    const hashedPassword = await bcrypt.hash(adminPassword, SALT_ROUNDS);

    const user = await db.user.create({
      data: {
        email: adminEmail,
        passwordHash: hashedPassword,
        name: adminName,
        phone: '+91 98765 43210',
        isActive: true,
        emailVerified: new Date(),
      },
    });

    // Get or create SUPER_ADMIN role
    let role = await db.role.findUnique({
      where: { code: 'SUPER_ADMIN' },
    });

    if (!role) {
      role = await db.role.create({
        data: {
          code: 'SUPER_ADMIN',
          name: 'Super Administrator',
          type: 'INTERNAL',
          level: 1,
          description: 'Full system access',
          isSystem: true,
        },
      });
    }

    // Assign role to user
    await db.userRole.create({
      data: {
        userId: user.id,
        roleId: role.id,
        isPrimary: true,
        isActive: true,
      },
    });

    // Create user profile
    await db.userProfile.create({
      data: {
        userId: user.id,
        firstName: adminName.split(' ')[0],
        lastName: adminName.split(' ').slice(1).join(' ') || '',
      },
    }).catch(() => {});

    // Create user preferences
    await db.userPreference.create({
      data: { userId: user.id },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      message: 'Admin user created successfully',
      credentials: {
        email: adminEmail,
        password: adminPassword,
      },
      userId: user.id,
    });
  } catch (error) {
    console.error('Setup error:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to create admin user',
      details: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

export async function GET() {
  try {
    // Check current state
    const users = await db.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
        createdAt: true,
      },
      take: 10,
    });

    const roles = await db.role.findMany({
      select: { id: true, code: true, name: true },
    });

    return NextResponse.json({
      success: true,
      state: {
        usersCount: users.length,
        rolesCount: roles.length,
        users,
        roles,
      },
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: 'Failed to get state',
    }, { status: 500 });
  }
}
