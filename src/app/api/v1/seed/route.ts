// ============================================
// SEED API ENDPOINT
// Initialize RBAC data for the ERP system
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { RoleType, PermissionAction, PermissionScope } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

// Permission definitions
const PERMISSIONS = [
  // User Management
  { code: 'users.view_all', name: 'View All Users', module: 'users', action: 'VIEW_ALL', resource: 'user', scope: 'ALL' },
  { code: 'users.view_team', name: 'View Team Users', module: 'users', action: 'READ', resource: 'user', scope: 'TEAM' },
  { code: 'users.create', name: 'Create User', module: 'users', action: 'CREATE', resource: 'user', scope: 'ALL' },
  { code: 'users.update', name: 'Update User', module: 'users', action: 'UPDATE', resource: 'user', scope: 'ALL' },
  { code: 'users.delete', name: 'Delete User', module: 'users', action: 'DELETE', resource: 'user', scope: 'ALL' },
  { code: 'users.assign_role', name: 'Assign Role to User', module: 'users', action: 'ASSIGN', resource: 'user', scope: 'ALL' },
  { code: 'users.manage_all', name: 'Manage All Users', module: 'users', action: 'MANAGE_ALL', resource: 'user', scope: 'ALL' },

  // Role Management
  { code: 'roles.view_all', name: 'View All Roles', module: 'roles', action: 'VIEW_ALL', resource: 'role', scope: 'ALL' },
  { code: 'roles.create', name: 'Create Role', module: 'roles', action: 'CREATE', resource: 'role', scope: 'ALL' },
  { code: 'roles.update', name: 'Update Role', module: 'roles', action: 'UPDATE', resource: 'role', scope: 'ALL' },
  { code: 'roles.delete', name: 'Delete Role', module: 'roles', action: 'DELETE', resource: 'role', scope: 'ALL' },

  // Lead Management
  { code: 'leads.view_all', name: 'View All Leads', module: 'leads', action: 'VIEW_ALL', resource: 'lead', scope: 'ALL' },
  { code: 'leads.view_team', name: 'View Team Leads', module: 'leads', action: 'READ', resource: 'lead', scope: 'TEAM' },
  { code: 'leads.view_own', name: 'View Own Leads', module: 'leads', action: 'READ', resource: 'lead', scope: 'OWN' },
  { code: 'leads.create', name: 'Create Lead', module: 'leads', action: 'CREATE', resource: 'lead', scope: 'OWN' },
  { code: 'leads.update', name: 'Update Lead', module: 'leads', action: 'UPDATE', resource: 'lead', scope: 'OWN' },
  { code: 'leads.delete', name: 'Delete Lead', module: 'leads', action: 'DELETE', resource: 'lead', scope: 'OWN' },
  { code: 'leads.assign', name: 'Assign Lead', module: 'leads', action: 'ASSIGN', resource: 'lead', scope: 'TEAM' },
  { code: 'leads.transfer', name: 'Transfer Lead', module: 'leads', action: 'TRANSFER', resource: 'lead', scope: 'ALL' },
  { code: 'leads.export', name: 'Export Leads', module: 'leads', action: 'EXPORT', resource: 'lead', scope: 'TEAM' },
  { code: 'leads.import', name: 'Import Leads', module: 'leads', action: 'IMPORT', resource: 'lead', scope: 'TEAM' },

  // Customer Management
  { code: 'customers.view_all', name: 'View All Customers', module: 'customers', action: 'VIEW_ALL', resource: 'customer', scope: 'ALL' },
  { code: 'customers.view_team', name: 'View Team Customers', module: 'customers', action: 'READ', resource: 'customer', scope: 'TEAM' },
  { code: 'customers.view_own', name: 'View Own Customers', module: 'customers', action: 'READ', resource: 'customer', scope: 'OWN' },
  { code: 'customers.create', name: 'Create Customer', module: 'customers', action: 'CREATE', resource: 'customer', scope: 'OWN' },
  { code: 'customers.update', name: 'Update Customer', module: 'customers', action: 'UPDATE', resource: 'customer', scope: 'OWN' },
  { code: 'customers.kyc_verify', name: 'Verify KYC', module: 'customers', action: 'APPROVE', resource: 'customer_kyc', scope: 'ALL' },

  // Project Management
  { code: 'projects.view_all', name: 'View All Projects', module: 'projects', action: 'VIEW_ALL', resource: 'project', scope: 'ALL' },
  { code: 'projects.create', name: 'Create Project', module: 'projects', action: 'CREATE', resource: 'project', scope: 'ALL' },
  { code: 'projects.update', name: 'Update Project', module: 'projects', action: 'UPDATE', resource: 'project', scope: 'ALL' },

  // Property Management
  { code: 'properties.view_all', name: 'View All Properties', module: 'properties', action: 'VIEW_ALL', resource: 'property', scope: 'ALL' },
  { code: 'properties.create', name: 'Create Property', module: 'properties', action: 'CREATE', resource: 'property', scope: 'ALL' },
  { code: 'properties.update', name: 'Update Property', module: 'properties', action: 'UPDATE', resource: 'property', scope: 'ALL' },
  { code: 'properties.block', name: 'Block Property', module: 'properties', action: 'UPDATE', resource: 'property_block', scope: 'ALL' },

  // Booking Management
  { code: 'bookings.view_all', name: 'View All Bookings', module: 'bookings', action: 'VIEW_ALL', resource: 'booking', scope: 'ALL' },
  { code: 'bookings.view_team', name: 'View Team Bookings', module: 'bookings', action: 'READ', resource: 'booking', scope: 'TEAM' },
  { code: 'bookings.view_own', name: 'View Own Bookings', module: 'bookings', action: 'READ', resource: 'booking', scope: 'OWN' },
  { code: 'bookings.create', name: 'Create Booking', module: 'bookings', action: 'CREATE', resource: 'booking', scope: 'OWN' },
  { code: 'bookings.update', name: 'Update Booking', module: 'bookings', action: 'UPDATE', resource: 'booking', scope: 'OWN' },
  { code: 'bookings.cancel', name: 'Cancel Booking', module: 'bookings', action: 'CANCEL', resource: 'booking', scope: 'TEAM' },
  { code: 'bookings.approve', name: 'Approve Booking', module: 'bookings', action: 'APPROVE', resource: 'booking', scope: 'ALL' },

  // Payment Management
  { code: 'payments.view_all', name: 'View All Payments', module: 'payments', action: 'VIEW_ALL', resource: 'payment', scope: 'ALL' },
  { code: 'payments.view_team', name: 'View Team Payments', module: 'payments', action: 'READ', resource: 'payment', scope: 'TEAM' },
  { code: 'payments.create', name: 'Create Payment', module: 'payments', action: 'CREATE', resource: 'payment', scope: 'OWN' },
  { code: 'payments.approve', name: 'Approve Payment', module: 'payments', action: 'APPROVE', resource: 'payment', scope: 'ALL' },
  { code: 'payments.refund', name: 'Refund Payment', module: 'payments', action: 'REFUND', resource: 'payment', scope: 'ALL' },

  // Commission Management
  { code: 'commissions.view_all', name: 'View All Commissions', module: 'commissions', action: 'VIEW_ALL', resource: 'commission', scope: 'ALL' },
  { code: 'commissions.view_own', name: 'View Own Commissions', module: 'commissions', action: 'READ', resource: 'commission', scope: 'OWN' },
  { code: 'commissions.approve', name: 'Approve Commission', module: 'commissions', action: 'APPROVE', resource: 'commission', scope: 'ALL' },

  // Construction Management
  { code: 'construction.view_all', name: 'View All Construction', module: 'construction', action: 'VIEW_ALL', resource: 'construction', scope: 'ALL' },
  { code: 'construction.update', name: 'Update Construction', module: 'construction', action: 'UPDATE', resource: 'construction', scope: 'ALL' },

  // Reports
  { code: 'reports.view_all', name: 'View All Reports', module: 'reports', action: 'VIEW_ALL', resource: 'report', scope: 'ALL' },
  { code: 'reports.export', name: 'Export Reports', module: 'reports', action: 'EXPORT', resource: 'report', scope: 'TEAM' },

  // Settings
  { code: 'settings.view', name: 'View Settings', module: 'settings', action: 'READ', resource: 'settings', scope: 'ALL' },
  { code: 'settings.update', name: 'Update Settings', module: 'settings', action: 'UPDATE', resource: 'settings', scope: 'ALL' },

  // Audit
  { code: 'audit.view_all', name: 'View All Audit Logs', module: 'audit', action: 'VIEW_ALL', resource: 'audit_log', scope: 'ALL' },

  // Documents
  { code: 'documents.view_all', name: 'View All Documents', module: 'documents', action: 'VIEW_ALL', resource: 'document', scope: 'ALL' },
  { code: 'documents.view_own', name: 'View Own Documents', module: 'documents', action: 'READ', resource: 'document', scope: 'OWN' },
  { code: 'documents.upload', name: 'Upload Document', module: 'documents', action: 'CREATE', resource: 'document', scope: 'OWN' },

  // Notifications
  { code: 'notifications.view', name: 'View Notifications', module: 'notifications', action: 'READ', resource: 'notification', scope: 'OWN' },
];

// Internal roles
const INTERNAL_ROLES = [
  { code: 'SUPER_ADMIN', name: 'Super Administrator', level: 1, description: 'Full system access' },
  { code: 'MANAGING_DIRECTOR', name: 'Managing Director', level: 2, description: 'Organization head' },
  { code: 'SALES_DIRECTOR', name: 'Sales Director', level: 3, description: 'Head of sales' },
  { code: 'SALES_MANAGER', name: 'Sales Manager', level: 4, description: 'Manages sales team' },
  { code: 'TEAM_LEADER', name: 'Team Leader', level: 5, description: 'Team leader' },
  { code: 'SENIOR_SALES_EXECUTIVE', name: 'Senior Sales Executive', level: 6, description: 'Senior sales exec' },
  { code: 'SALES_EXECUTIVE', name: 'Sales Executive', level: 7, description: 'Sales executive' },
  { code: 'TELECALLER', name: 'Telecaller', level: 8, description: 'Telecalling exec' },
  { code: 'FINANCE_MANAGER', name: 'Finance Manager', level: 4, description: 'Finance manager' },
  { code: 'ACCOUNTANT', name: 'Accountant', level: 6, description: 'Accountant' },
  { code: 'LEGAL_MANAGER', name: 'Legal Manager', level: 4, description: 'Legal manager' },
  { code: 'CONSTRUCTION_MANAGER', name: 'Construction Manager', level: 4, description: 'Construction manager' },
  { code: 'CRM_ADMINISTRATOR', name: 'CRM Administrator', level: 5, description: 'CRM admin' },
  { code: 'MARKETING_MANAGER', name: 'Marketing Manager', level: 4, description: 'Marketing manager' },
  { code: 'CUSTOMER_SUPPORT_EXECUTIVE', name: 'Customer Support Executive', level: 7, description: 'Support exec' },
];

// External roles
const EXTERNAL_ROLES = [
  { code: 'CHANNEL_PARTNER', name: 'Channel Partner', level: 2, description: 'Channel partner' },
  { code: 'INDIVIDUAL_AGENT', name: 'Individual Agent', level: 3, description: 'Individual agent' },
  { code: 'REFERRAL_PARTNER', name: 'Referral Partner', level: 4, description: 'Referral partner' },
];

// Customer roles
const CUSTOMER_ROLES = [
  { code: 'REGISTERED_LEAD', name: 'Registered Lead', level: 4, description: 'Registered lead' },
  { code: 'ACTIVE_PROSPECT', name: 'Active Prospect', level: 3, description: 'Active prospect' },
  { code: 'BOOKED_CUSTOMER', name: 'Booked Customer', level: 2, description: 'Booked customer' },
  { code: 'CONFIRMED_CUSTOMER', name: 'Confirmed Customer', level: 1, description: 'Confirmed customer' },
];

// Role-permission mappings
const ROLE_PERMISSIONS: Record<string, string[]> = {
  'SUPER_ADMIN': ['*'],
  'MANAGING_DIRECTOR': ['users.view_all', 'leads.view_all', 'customers.view_all', 'projects.view_all', 'properties.view_all', 'bookings.view_all', 'payments.view_all', 'reports.view_all', 'settings.view'],
  'SALES_DIRECTOR': ['leads.view_all', 'leads.create', 'leads.update', 'leads.assign', 'customers.view_all', 'bookings.view_all', 'bookings.approve', 'reports.view_all'],
  'SALES_MANAGER': ['leads.view_all', 'leads.create', 'leads.update', 'leads.assign', 'customers.view_all', 'bookings.view_all', 'reports.view_all'],
  'TEAM_LEADER': ['leads.view_team', 'leads.create', 'leads.update', 'customers.view_team', 'bookings.view_team', 'reports.view_all'],
  'SENIOR_SALES_EXECUTIVE': ['leads.view_own', 'leads.create', 'leads.update', 'customers.view_own', 'bookings.view_own'],
  'SALES_EXECUTIVE': ['leads.view_own', 'leads.create', 'leads.update', 'customers.view_own', 'bookings.view_own'],
  'TELECALLER': ['leads.view_own', 'leads.create', 'leads.update'],
  'FINANCE_MANAGER': ['payments.view_all', 'payments.approve', 'bookings.view_all', 'reports.view_all'],
  'ACCOUNTANT': ['payments.view_all', 'payments.create', 'reports.view_all'],
  'LEGAL_MANAGER': ['customers.view_all', 'documents.view_all', 'bookings.view_all'],
  'CONSTRUCTION_MANAGER': ['projects.view_all', 'construction.view_all', 'construction.update'],
  'CRM_ADMINISTRATOR': ['users.view_all', 'settings.view', 'audit.view_all'],
  'MARKETING_MANAGER': ['leads.view_all', 'leads.import', 'reports.view_all'],
  'CUSTOMER_SUPPORT_EXECUTIVE': ['customers.view_team', 'documents.view_own'],
  'CHANNEL_PARTNER': ['leads.view_own', 'leads.create', 'customers.view_own', 'bookings.view_own', 'commissions.view_own'],
  'INDIVIDUAL_AGENT': ['leads.view_own', 'leads.create', 'customers.view_own', 'commissions.view_own'],
  'REFERRAL_PARTNER': ['leads.view_own', 'leads.create', 'commissions.view_own'],
  'REGISTERED_LEAD': ['projects.view_all', 'properties.view_all'],
  'ACTIVE_PROSPECT': ['projects.view_all', 'properties.view_all', 'bookings.view_own'],
  'BOOKED_CUSTOMER': ['projects.view_all', 'properties.view_all', 'bookings.view_own', 'payments.view_all'],
  'CONFIRMED_CUSTOMER': ['projects.view_all', 'properties.view_all', 'bookings.view_own', 'payments.view_all'],
};

export async function POST(request: NextRequest) {
  try {
    const results = {
      permissions: 0,
      roles: 0,
      rolePermissions: 0,
      adminUser: false,
    };

    // 1. Create Permissions
    const permissionMap: Record<string, string> = {};
    for (const perm of PERMISSIONS) {
      const created = await db.permission.upsert({
        where: { code: perm.code },
        update: {},
        create: {
          code: perm.code,
          name: perm.name,
          module: perm.module,
          action: perm.action as PermissionAction,
          resource: perm.resource,
          scope: perm.scope as PermissionScope,
        },
      });
      permissionMap[perm.code] = created.id;
      results.permissions++;
    }

    // 2. Create Roles
    const roleMap: Record<string, string> = {};
    
    for (const role of [...INTERNAL_ROLES, ...EXTERNAL_ROLES, ...CUSTOMER_ROLES]) {
      let type = RoleType.INTERNAL;
      if (EXTERNAL_ROLES.some(r => r.code === role.code)) type = RoleType.EXTERNAL;
      if (CUSTOMER_ROLES.some(r => r.code === role.code)) type = RoleType.CUSTOMER;
      
      const created = await db.role.upsert({
        where: { code: role.code },
        update: { name: role.name },
        create: {
          code: role.code,
          name: role.name,
          type,
          level: role.level,
          description: role.description,
          isSystem: role.code === 'SUPER_ADMIN',
        },
      });
      roleMap[role.code] = created.id;
      results.roles++;
    }

    // 3. Assign Permissions to Roles
    for (const [roleCode, perms] of Object.entries(ROLE_PERMISSIONS)) {
      const roleId = roleMap[roleCode];
      if (!roleId) continue;

      const permCodes = perms.includes('*') ? Object.keys(permissionMap) : perms;

      for (const permCode of permCodes) {
        const permId = permissionMap[permCode];
        if (!permId) continue;

        try {
          await db.rolePermission.create({
            data: { roleId, permissionId: permId },
          });
          results.rolePermissions++;
        } catch {
          // Already exists
        }
      }
    }

    // 4. Create Super Admin User
    const existingAdmin = await db.user.findUnique({
      where: { email: 'admin@realestateserp.com' },
    });

    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash('Admin@123456', 12);
      
      const adminUser = await db.user.create({
        data: {
          email: 'admin@realestateserp.com',
          passwordHash: hashedPassword,
          name: 'Super Administrator',
          isActive: true,
          emailVerified: new Date(),
        },
      });

      await db.userRole.create({
        data: {
          userId: adminUser.id,
          roleId: roleMap['SUPER_ADMIN'],
          isPrimary: true,
          isActive: true,
        },
      });

      await db.userProfile.create({
        data: {
          userId: adminUser.id,
          firstName: 'Super',
          lastName: 'Administrator',
        },
      });

      await db.userPreference.create({
        data: { userId: adminUser.id },
      });

      results.adminUser = true;
    }

    return NextResponse.json({
      success: true,
      message: 'RBAC data seeded successfully',
      data: results,
      credentials: {
        email: 'admin@realestateserp.com',
        password: 'Admin@123456',
      },
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to seed RBAC data',
    }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Use POST to seed RBAC data',
  });
}
