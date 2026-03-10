// ============================================
// SIMPLIFIED RBAC SEED SCRIPT
// 8 Essential Roles for Real Estate ERP
// ============================================

import { PrismaClient, RoleType, PermissionAction, PermissionScope } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ============================================
// 8 ESSENTIAL ROLE DEFINITIONS
// ============================================

const ROLES = [
  // Platform Level
  { 
    code: 'PLATFORM_OWNER', 
    name: 'Platform Owner', 
    type: RoleType.INTERNAL, 
    level: 0, 
    description: 'Multi-tenant SaaS platform owner - manages all tenants, subscriptions, and platform settings' 
  },
  { 
    code: 'SUPER_ADMIN', 
    name: 'Super Administrator', 
    type: RoleType.INTERNAL, 
    level: 1, 
    description: 'Full system access within tenant - manages all users, roles, and settings' 
  },
  
  // Internal Employees
  { 
    code: 'SALES_EXECUTIVE', 
    name: 'Sales Executive', 
    type: RoleType.INTERNAL, 
    level: 5, 
    description: 'Manages leads, customers, bookings, and site visits' 
  },
  { 
    code: 'FINANCE_MANAGER', 
    name: 'Finance Manager', 
    type: RoleType.INTERNAL, 
    level: 3, 
    description: 'Manages payments, commissions, financial reports, and approvals' 
  },
  { 
    code: 'LEGAL_MANAGER', 
    name: 'Legal Manager', 
    type: RoleType.INTERNAL, 
    level: 3, 
    description: 'Manages KYC verification, agreements, compliance, and legal documents' 
  },
  
  // External Users
  { 
    code: 'CUSTOMER', 
    name: 'Customer', 
    type: RoleType.CUSTOMER, 
    level: 10, 
    description: 'End customer - can view bookings, payments, documents, and raise support tickets' 
  },
  { 
    code: 'CHANNEL_PARTNER', 
    name: 'Channel Partner', 
    type: RoleType.EXTERNAL, 
    level: 8, 
    description: 'External sales partner - can register leads, earn commissions, and track referrals' 
  },
  { 
    code: 'VENDOR', 
    name: 'Vendor', 
    type: RoleType.EXTERNAL, 
    level: 9, 
    description: 'Supplier/Service provider - can manage purchase orders, invoices, and payments' 
  },
];

// ============================================
// PERMISSION DEFINITIONS
// ============================================

const PERMISSIONS = [
  // Platform Management (Platform Owner only)
  { code: 'platform.manage', name: 'Manage Platform', module: 'platform', action: 'MANAGE_ALL', resource: 'platform', scope: 'ALL' },
  { code: 'tenants.view_all', name: 'View All Tenants', module: 'tenants', action: 'VIEW_ALL', resource: 'tenant', scope: 'ALL' },
  { code: 'tenants.create', name: 'Create Tenant', module: 'tenants', action: 'CREATE', resource: 'tenant', scope: 'ALL' },
  { code: 'tenants.update', name: 'Update Tenant', module: 'tenants', action: 'UPDATE', resource: 'tenant', scope: 'ALL' },
  { code: 'tenants.suspend', name: 'Suspend Tenant', module: 'tenants', action: 'UPDATE', resource: 'tenant_suspend', scope: 'ALL' },
  { code: 'subscriptions.view_all', name: 'View All Subscriptions', module: 'subscriptions', action: 'VIEW_ALL', resource: 'subscription', scope: 'ALL' },
  { code: 'subscriptions.manage', name: 'Manage Subscriptions', module: 'subscriptions', action: 'MANAGE_ALL', resource: 'subscription', scope: 'ALL' },
  { code: 'plans.manage', name: 'Manage Plans', module: 'plans', action: 'MANAGE_ALL', resource: 'plan', scope: 'ALL' },

  // User Management
  { code: 'users.view_all', name: 'View All Users', module: 'users', action: 'VIEW_ALL', resource: 'user', scope: 'ALL' },
  { code: 'users.view_team', name: 'View Team Users', module: 'users', action: 'READ', resource: 'user', scope: 'TEAM' },
  { code: 'users.create', name: 'Create User', module: 'users', action: 'CREATE', resource: 'user', scope: 'ALL' },
  { code: 'users.update', name: 'Update User', module: 'users', action: 'UPDATE', resource: 'user', scope: 'ALL' },
  { code: 'users.delete', name: 'Delete User', module: 'users', action: 'DELETE', resource: 'user', scope: 'ALL' },
  { code: 'users.assign_role', name: 'Assign Role', module: 'users', action: 'ASSIGN', resource: 'user', scope: 'ALL' },
  { code: 'users.manage_all', name: 'Manage All Users', module: 'users', action: 'MANAGE_ALL', resource: 'user', scope: 'ALL' },

  // Role Management
  { code: 'roles.view_all', name: 'View All Roles', module: 'roles', action: 'VIEW_ALL', resource: 'role', scope: 'ALL' },
  { code: 'roles.create', name: 'Create Role', module: 'roles', action: 'CREATE', resource: 'role', scope: 'ALL' },
  { code: 'roles.update', name: 'Update Role', module: 'roles', action: 'UPDATE', resource: 'role', scope: 'ALL' },
  { code: 'roles.delete', name: 'Delete Role', module: 'roles', action: 'DELETE', resource: 'role', scope: 'ALL' },

  // Lead Management
  { code: 'leads.view_all', name: 'View All Leads', module: 'leads', action: 'VIEW_ALL', resource: 'lead', scope: 'ALL' },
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
  { code: 'customers.view_own', name: 'View Own Customers', module: 'customers', action: 'READ', resource: 'customer', scope: 'OWN' },
  { code: 'customers.create', name: 'Create Customer', module: 'customers', action: 'CREATE', resource: 'customer', scope: 'OWN' },
  { code: 'customers.update', name: 'Update Customer', module: 'customers', action: 'UPDATE', resource: 'customer', scope: 'OWN' },
  { code: 'customers.kyc_verify', name: 'Verify KYC', module: 'customers', action: 'APPROVE', resource: 'customer_kyc', scope: 'ALL' },

  // Project Management
  { code: 'projects.view_all', name: 'View All Projects', module: 'projects', action: 'VIEW_ALL', resource: 'project', scope: 'ALL' },
  { code: 'projects.create', name: 'Create Project', module: 'projects', action: 'CREATE', resource: 'project', scope: 'ALL' },
  { code: 'projects.update', name: 'Update Project', module: 'projects', action: 'UPDATE', resource: 'project', scope: 'ALL' },
  { code: 'projects.delete', name: 'Delete Project', module: 'projects', action: 'DELETE', resource: 'project', scope: 'ALL' },

  // Property Management
  { code: 'properties.view_all', name: 'View All Properties', module: 'properties', action: 'VIEW_ALL', resource: 'property', scope: 'ALL' },
  { code: 'properties.create', name: 'Create Property', module: 'properties', action: 'CREATE', resource: 'property', scope: 'ALL' },
  { code: 'properties.update', name: 'Update Property', module: 'properties', action: 'UPDATE', resource: 'property', scope: 'ALL' },
  { code: 'properties.block', name: 'Block Property', module: 'properties', action: 'UPDATE', resource: 'property_block', scope: 'ALL' },
  { code: 'properties.release', name: 'Release Property', module: 'properties', action: 'UPDATE', resource: 'property_release', scope: 'ALL' },

  // Booking Management
  { code: 'bookings.view_all', name: 'View All Bookings', module: 'bookings', action: 'VIEW_ALL', resource: 'booking', scope: 'ALL' },
  { code: 'bookings.view_own', name: 'View Own Bookings', module: 'bookings', action: 'READ', resource: 'booking', scope: 'OWN' },
  { code: 'bookings.create', name: 'Create Booking', module: 'bookings', action: 'CREATE', resource: 'booking', scope: 'OWN' },
  { code: 'bookings.update', name: 'Update Booking', module: 'bookings', action: 'UPDATE', resource: 'booking', scope: 'OWN' },
  { code: 'bookings.cancel', name: 'Cancel Booking', module: 'bookings', action: 'CANCEL', resource: 'booking', scope: 'TEAM' },
  { code: 'bookings.approve', name: 'Approve Booking', module: 'bookings', action: 'APPROVE', resource: 'booking', scope: 'ALL' },
  { code: 'bookings.reject', name: 'Reject Booking', module: 'bookings', action: 'REJECT', resource: 'booking', scope: 'ALL' },

  // Payment Management
  { code: 'payments.view_all', name: 'View All Payments', module: 'payments', action: 'VIEW_ALL', resource: 'payment', scope: 'ALL' },
  { code: 'payments.view_own', name: 'View Own Payments', module: 'payments', action: 'READ', resource: 'payment', scope: 'OWN' },
  { code: 'payments.create', name: 'Create Payment', module: 'payments', action: 'CREATE', resource: 'payment', scope: 'OWN' },
  { code: 'payments.update', name: 'Update Payment', module: 'payments', action: 'UPDATE', resource: 'payment', scope: 'OWN' },
  { code: 'payments.approve', name: 'Approve Payment', module: 'payments', action: 'APPROVE', resource: 'payment', scope: 'ALL' },
  { code: 'payments.reject', name: 'Reject Payment', module: 'payments', action: 'REJECT', resource: 'payment', scope: 'ALL' },
  { code: 'payments.refund', name: 'Refund Payment', module: 'payments', action: 'REFUND', resource: 'payment', scope: 'ALL' },

  // Commission Management
  { code: 'commissions.view_all', name: 'View All Commissions', module: 'commissions', action: 'VIEW_ALL', resource: 'commission', scope: 'ALL' },
  { code: 'commissions.view_own', name: 'View Own Commissions', module: 'commissions', action: 'READ', resource: 'commission', scope: 'OWN' },
  { code: 'commissions.create', name: 'Create Commission', module: 'commissions', action: 'CREATE', resource: 'commission', scope: 'ALL' },
  { code: 'commissions.approve', name: 'Approve Commission', module: 'commissions', action: 'APPROVE', resource: 'commission', scope: 'ALL' },
  { code: 'commissions.disburse', name: 'Disburse Commission', module: 'commissions', action: 'APPROVE', resource: 'commission_disburse', scope: 'ALL' },

  // Construction Management
  { code: 'construction.view_all', name: 'View All Construction', module: 'construction', action: 'VIEW_ALL', resource: 'construction', scope: 'ALL' },
  { code: 'construction.update', name: 'Update Construction', module: 'construction', action: 'UPDATE', resource: 'construction', scope: 'ALL' },
  { code: 'construction.milestone', name: 'Manage Milestones', module: 'construction', action: 'CREATE', resource: 'milestone', scope: 'ALL' },

  // Document Management
  { code: 'documents.view_all', name: 'View All Documents', module: 'documents', action: 'VIEW_ALL', resource: 'document', scope: 'ALL' },
  { code: 'documents.view_own', name: 'View Own Documents', module: 'documents', action: 'READ', resource: 'document', scope: 'OWN' },
  { code: 'documents.upload', name: 'Upload Document', module: 'documents', action: 'CREATE', resource: 'document', scope: 'OWN' },
  { code: 'documents.delete', name: 'Delete Document', module: 'documents', action: 'DELETE', resource: 'document', scope: 'OWN' },
  { code: 'documents.verify', name: 'Verify Document', module: 'documents', action: 'APPROVE', resource: 'document', scope: 'ALL' },

  // Vendor Management
  { code: 'vendors.view_all', name: 'View All Vendors', module: 'vendors', action: 'VIEW_ALL', resource: 'vendor', scope: 'ALL' },
  { code: 'vendors.view_own', name: 'View Own Profile', module: 'vendors', action: 'READ', resource: 'vendor', scope: 'OWN' },
  { code: 'vendors.create', name: 'Create Vendor', module: 'vendors', action: 'CREATE', resource: 'vendor', scope: 'ALL' },
  { code: 'vendors.update', name: 'Update Vendor', module: 'vendors', action: 'UPDATE', resource: 'vendor', scope: 'ALL' },
  { code: 'vendors.approve', name: 'Approve Vendor', module: 'vendors', action: 'APPROVE', resource: 'vendor', scope: 'ALL' },

  // Purchase Order Management
  { code: 'purchase_orders.view_all', name: 'View All POs', module: 'purchase_orders', action: 'VIEW_ALL', resource: 'purchase_order', scope: 'ALL' },
  { code: 'purchase_orders.view_own', name: 'View Own POs', module: 'purchase_orders', action: 'READ', resource: 'purchase_order', scope: 'OWN' },
  { code: 'purchase_orders.create', name: 'Create PO', module: 'purchase_orders', action: 'CREATE', resource: 'purchase_order', scope: 'ALL' },
  { code: 'purchase_orders.approve', name: 'Approve PO', module: 'purchase_orders', action: 'APPROVE', resource: 'purchase_order', scope: 'ALL' },

  // Support Ticket Management
  { code: 'tickets.view_all', name: 'View All Tickets', module: 'tickets', action: 'VIEW_ALL', resource: 'ticket', scope: 'ALL' },
  { code: 'tickets.view_own', name: 'View Own Tickets', module: 'tickets', action: 'READ', resource: 'ticket', scope: 'OWN' },
  { code: 'tickets.create', name: 'Create Ticket', module: 'tickets', action: 'CREATE', resource: 'ticket', scope: 'OWN' },
  { code: 'tickets.update', name: 'Update Ticket', module: 'tickets', action: 'UPDATE', resource: 'ticket', scope: 'OWN' },
  { code: 'tickets.resolve', name: 'Resolve Ticket', module: 'tickets', action: 'APPROVE', resource: 'ticket', scope: 'TEAM' },

  // Reports
  { code: 'reports.view_all', name: 'View All Reports', module: 'reports', action: 'VIEW_ALL', resource: 'report', scope: 'ALL' },
  { code: 'reports.view_own', name: 'View Own Reports', module: 'reports', action: 'READ', resource: 'report', scope: 'OWN' },
  { code: 'reports.export', name: 'Export Reports', module: 'reports', action: 'EXPORT', resource: 'report', scope: 'TEAM' },

  // Settings
  { code: 'settings.view', name: 'View Settings', module: 'settings', action: 'READ', resource: 'settings', scope: 'ALL' },
  { code: 'settings.update', name: 'Update Settings', module: 'settings', action: 'UPDATE', resource: 'settings', scope: 'ALL' },

  // Audit Logs
  { code: 'audit.view_all', name: 'View All Audit Logs', module: 'audit', action: 'VIEW_ALL', resource: 'audit_log', scope: 'ALL' },
  { code: 'audit.export', name: 'Export Audit Logs', module: 'audit', action: 'EXPORT', resource: 'audit_log', scope: 'ALL' },

  // Notifications
  { code: 'notifications.view', name: 'View Notifications', module: 'notifications', action: 'READ', resource: 'notification', scope: 'OWN' },
  { code: 'notifications.manage', name: 'Manage Notifications', module: 'notifications', action: 'MANAGE_ALL', resource: 'notification', scope: 'OWN' },

  // Site Visits
  { code: 'site_visits.view_all', name: 'View All Site Visits', module: 'site_visits', action: 'VIEW_ALL', resource: 'site_visit', scope: 'ALL' },
  { code: 'site_visits.create', name: 'Create Site Visit', module: 'site_visits', action: 'CREATE', resource: 'site_visit', scope: 'OWN' },
  { code: 'site_visits.update', name: 'Update Site Visit', module: 'site_visits', action: 'UPDATE', resource: 'site_visit', scope: 'OWN' },
];

// ============================================
// ROLE-PERMISSION MAPPINGS
// ============================================

const ROLE_PERMISSIONS: Record<string, string[]> = {
  // Platform Owner - Full platform access
  'PLATFORM_OWNER': ['*'],

  // Super Admin - Full tenant access
  'SUPER_ADMIN': ['*'],

  // Sales Executive - Sales operations
  'SALES_EXECUTIVE': [
    'leads.view_own', 'leads.create', 'leads.update', 'leads.export',
    'customers.view_own', 'customers.create', 'customers.update',
    'projects.view_all',
    'properties.view_all',
    'bookings.view_own', 'bookings.create', 'bookings.update',
    'site_visits.view_all', 'site_visits.create', 'site_visits.update',
    'documents.view_own', 'documents.upload',
    'notifications.view', 'notifications.manage',
    'reports.view_own',
  ],

  // Finance Manager - Financial operations
  'FINANCE_MANAGER': [
    'payments.view_all', 'payments.create', 'payments.update', 'payments.approve', 'payments.reject', 'payments.refund',
    'commissions.view_all', 'commissions.create', 'commissions.approve', 'commissions.disburse',
    'bookings.view_all', 'bookings.approve',
    'customers.view_all',
    'projects.view_all',
    'properties.view_all',
    'reports.view_all', 'reports.export',
    'audit.view_all',
    'documents.view_all',
    'notifications.view', 'notifications.manage',
  ],

  // Legal Manager - Legal and compliance
  'LEGAL_MANAGER': [
    'customers.view_all', 'customers.kyc_verify',
    'bookings.view_all', 'bookings.approve',
    'documents.view_all', 'documents.upload', 'documents.verify', 'documents.delete',
    'projects.view_all',
    'properties.view_all',
    'reports.view_all', 'reports.export',
    'audit.view_all', 'audit.export',
    'notifications.view', 'notifications.manage',
  ],

  // Customer - End customer
  'CUSTOMER': [
    'projects.view_all',
    'properties.view_all',
    'bookings.view_own',
    'payments.view_own',
    'documents.view_own', 'documents.upload',
    'tickets.view_own', 'tickets.create', 'tickets.update',
    'notifications.view', 'notifications.manage',
  ],

  // Channel Partner - External sales partner
  'CHANNEL_PARTNER': [
    'leads.view_own', 'leads.create', 'leads.update', 'leads.export',
    'customers.view_own', 'customers.create', 'customers.update',
    'projects.view_all',
    'properties.view_all',
    'bookings.view_own', 'bookings.create',
    'commissions.view_own',
    'site_visits.view_all', 'site_visits.create',
    'documents.view_own', 'documents.upload',
    'notifications.view', 'notifications.manage',
    'reports.view_own',
  ],

  // Vendor - Supplier/Service provider
  'VENDOR': [
    'vendors.view_own',
    'purchase_orders.view_own',
    'documents.view_own', 'documents.upload',
    'payments.view_own',
    'tickets.view_own', 'tickets.create', 'tickets.update',
    'notifications.view', 'notifications.manage',
  ],
};

async function main() {
  console.log('🚀 Starting Simplified RBAC seed (8 roles)...\n');

  // 1. Create Permissions
  console.log('📋 Creating permissions...');
  const permissionMap: Record<string, string> = {};
  
  for (const perm of PERMISSIONS) {
    const existing = await prisma.permission.findFirst({
      where: {
        module: perm.module,
        action: perm.action as PermissionAction,
        resource: perm.resource,
      },
    });
    
    let created;
    if (existing) {
      created = await prisma.permission.update({
        where: { id: existing.id },
        data: {
          code: perm.code,
          name: perm.name,
          scope: perm.scope as PermissionScope,
        },
      });
    } else {
      created = await prisma.permission.create({
        data: {
          code: perm.code,
          name: perm.name,
          module: perm.module,
          action: perm.action as PermissionAction,
          resource: perm.resource,
          scope: perm.scope as PermissionScope,
        },
      });
    }
    permissionMap[perm.code] = created.id;
  }
  console.log(`   ✅ Created ${PERMISSIONS.length} permissions\n`);

  // 2. Create Roles
  console.log('👥 Creating roles...');
  const roleMap: Record<string, string> = {};
  
  for (const role of ROLES) {
    const created = await prisma.role.upsert({
      where: { code: role.code },
      update: {
        name: role.name,
        level: role.level,
        description: role.description,
        isActive: true,
      },
      create: {
        code: role.code,
        name: role.name,
        type: role.type,
        level: role.level,
        description: role.description,
        isSystem: ['PLATFORM_OWNER', 'SUPER_ADMIN'].includes(role.code),
        isActive: true,
      },
    });
    roleMap[role.code] = created.id;
    console.log(`   ✅ ${role.name} (${role.type})`);
  }
  console.log('');

  // 3. Assign Permissions to Roles
  console.log('🔑 Assigning permissions to roles...');
  
  for (const [roleCode, perms] of Object.entries(ROLE_PERMISSIONS)) {
    const roleId = roleMap[roleCode];
    if (!roleId) {
      console.log(`   ⚠️ Role ${roleCode} not found`);
      continue;
    }

    // Clear existing permissions
    await prisma.rolePermission.deleteMany({
      where: { roleId },
    });

    // If wildcard, assign all permissions
    const permCodes = perms.includes('*') 
      ? Object.keys(permissionMap) 
      : perms;

    // Deduplicate permission codes
    const uniquePermCodes = [...new Set(permCodes)];

    let count = 0;
    for (const permCode of uniquePermCodes) {
      const permId = permissionMap[permCode];
      if (!permId) continue;

      try {
        await prisma.rolePermission.create({
          data: { roleId, permissionId: permId },
        });
        count++;
      } catch {
        // Skip if already exists
      }
    }
    console.log(`   ✅ ${roleCode}: ${count} permissions`);
  }
  console.log('');

  // 4. Create Demo Users for Each Role
  console.log('👤 Creating demo users...');
  
  const DEMO_USERS = [
    {
      email: 'platform.owner@realestateserp.com',
      password: 'Platform@123456',
      name: 'Platform Owner',
      role: 'PLATFORM_OWNER',
      phone: '+91-8888888888',
      empId: 'EMP-000',
      department: 'Platform',
      designation: 'Platform Owner',
    },
    {
      email: 'admin@realestateserp.com',
      password: 'Admin@123456',
      name: 'Super Administrator',
      role: 'SUPER_ADMIN',
      phone: '+91-9999999999',
      empId: 'EMP-001',
      department: 'IT',
      designation: 'System Administrator',
    },
    {
      email: 'sales.executive@realestateserp.com',
      password: 'Sales@123456',
      name: 'Rahul Sharma',
      role: 'SALES_EXECUTIVE',
      phone: '+91-9876543210',
      empId: 'EMP-101',
      department: 'Sales',
      designation: 'Sales Executive',
    },
    {
      email: 'finance.manager@realestateserp.com',
      password: 'Finance@123456',
      name: 'Priya Patel',
      role: 'FINANCE_MANAGER',
      phone: '+91-9876543211',
      empId: 'EMP-201',
      department: 'Finance',
      designation: 'Finance Manager',
    },
    {
      email: 'legal.manager@realestateserp.com',
      password: 'Legal@123456',
      name: 'Amit Kumar',
      role: 'LEGAL_MANAGER',
      phone: '+91-9876543212',
      empId: 'EMP-301',
      department: 'Legal',
      designation: 'Legal Manager',
    },
    {
      email: 'customer@realestateserp.com',
      password: 'Customer@123456',
      name: 'Vijay Mehta',
      role: 'CUSTOMER',
      phone: '+91-9876543213',
      customerNum: 'CUST-001',
    },
    {
      email: 'channel.partner@realestateserp.com',
      password: 'Partner@123456',
      name: 'Suresh Agarwal',
      role: 'CHANNEL_PARTNER',
      phone: '+91-9876543214',
      partnerCode: 'CP-001',
      agencyName: 'SA Properties',
    },
    {
      email: 'vendor@realestateserp.com',
      password: 'Vendor@123456',
      name: 'Ramesh Construction Co.',
      role: 'VENDOR',
      phone: '+91-9876543215',
      vendorCode: 'VND-001',
      vendorType: 'CONSTRUCTION',
    },
  ];

  for (const demo of DEMO_USERS) {
    const existing = await prisma.user.findUnique({
      where: { email: demo.email },
    });

    if (!existing) {
      const hashedPassword = await bcrypt.hash(demo.password, 12);
      
      const user = await prisma.user.create({
        data: {
          email: demo.email,
          passwordHash: hashedPassword,
          name: demo.name,
          phone: demo.phone,
          isActive: true,
          emailVerified: new Date(),
        },
      });

      // Assign role
      await prisma.userRole.create({
        data: {
          userId: user.id,
          roleId: roleMap[demo.role],
          isPrimary: true,
          isActive: true,
        },
      });

      // Create user profile
      await prisma.userProfile.create({
        data: {
          userId: user.id,
          firstName: demo.name.split(' ')[0],
          lastName: demo.name.split(' ').slice(1).join(' '),
        },
      });

      // Create user preferences
      await prisma.userPreference.create({
        data: { userId: user.id },
      });

      // Create role-specific profile
      if (demo.empId) {
        const existingEmp = await prisma.employeeProfile.findUnique({
          where: { employeeId: demo.empId },
        });
        
        if (!existingEmp) {
          await prisma.employeeProfile.create({
            data: {
              userId: user.id,
              employeeId: demo.empId,
              department: demo.department || 'General',
              designation: demo.designation || 'Staff',
              employmentType: 'Full-time',
            },
          });
        }
      }

      if (demo.customerNum) {
        const existingCust = await prisma.customerProfile.findUnique({
          where: { customerNumber: demo.customerNum },
        });
        
        if (!existingCust) {
          await prisma.customerProfile.create({
            data: {
              userId: user.id,
              customerNumber: demo.customerNum,
              customerType: 'Individual',
              kycStatus: 'PENDING',
            },
          });
        }
      }

      if (demo.partnerCode) {
        const existingPartner = await prisma.channelPartnerProfile.findUnique({
          where: { partnerCode: demo.partnerCode },
        });
        
        if (!existingPartner) {
          await prisma.channelPartnerProfile.create({
            data: {
              userId: user.id,
              partnerCode: demo.partnerCode,
              partnerType: 'Individual',
              agencyName: demo.agencyName,
              status: 'ACTIVE',
            },
          });
        }
      }

      if (demo.vendorCode) {
        const existingVendor = await prisma.vendorProfile.findUnique({
          where: { vendorCode: demo.vendorCode },
        });
        
        if (!existingVendor) {
          await prisma.vendorProfile.create({
            data: {
              userId: user.id,
              vendorCode: demo.vendorCode,
              vendorType: demo.vendorType || 'SUPPLIER',
              companyName: demo.name,
              status: 'ACTIVE',
            },
          });
        }
      }

      console.log(`   ✅ ${demo.role}: ${demo.email}`);
    } else {
      console.log(`   ⏭️ ${demo.role}: ${demo.email} (already exists)`);
    }
  }
  console.log('');

  // 5. Summary
  console.log('═══════════════════════════════════════════════════════════');
  console.log('                    🎉 RBAC SEED COMPLETE                  ');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
  console.log('📊 Summary:');
  console.log(`   • ${ROLES.length} roles created`);
  console.log(`   • ${PERMISSIONS.length} permissions defined`);
  console.log(`   • ${DEMO_USERS.length} demo users created`);
  console.log('');
  console.log('🔐 Login Credentials:');
  console.log('────────────────────────────────────────────────────────────');
  console.log('   Platform Owner: platform.owner@realestateserp.com / Platform@123456');
  console.log('   Super Admin:    admin@realestateserp.com / Admin@123456');
  console.log('   Sales Exec:     sales.executive@realestateserp.com / Sales@123456');
  console.log('   Finance Mgr:    finance.manager@realestateserp.com / Finance@123456');
  console.log('   Legal Mgr:      legal.manager@realestateserp.com / Legal@123456');
  console.log('   Customer:       customer@realestateserp.com / Customer@123456');
  console.log('   Channel Part:   channel.partner@realestateserp.com / Partner@123456');
  console.log('   Vendor:         vendor@realestateserp.com / Vendor@123456');
  console.log('═══════════════════════════════════════════════════════════');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
