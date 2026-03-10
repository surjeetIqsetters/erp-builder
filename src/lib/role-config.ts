// ============================================
// ADVANCED RBAC CONFIGURATION
// Enterprise Role-Based Access Control with VENDOR Support
// ============================================

export type RoleCode = 
  // Internal Roles
  | 'SUPER_ADMIN' 
  | 'ADMIN' 
  | 'FINANCE' 
  | 'SALES_MANAGER' 
  | 'SALES_EXECUTIVE' 
  | 'CRM_ADMIN'
  | 'LEGAL_OFFICER'
  | 'CONSTRUCTION_MANAGER'
  // External Partner Roles
  | 'CHANNEL_PARTNER' 
  | 'VENDOR'  // New Vendor Role
  | 'INDIVIDUAL_AGENT'
  | 'REFERRAL_PARTNER'
  | 'BANK_PARTNER'
  // Customer Roles
  | 'CUSTOMER'
  | 'INVESTOR';

export type RoleType = 'INTERNAL' | 'EXTERNAL' | 'CUSTOMER';

export type PermissionScope = 'OWN' | 'TEAM' | 'DEPARTMENT' | 'PROJECT' | 'ALL';

export interface Permission {
  code: string;
  name: string;
  module: string;
  scope: PermissionScope;
}

export interface RoleConfig {
  code: RoleCode;
  name: string;
  description: string;
  type: RoleType;
  level: number; // Lower = higher authority
  permissions: string[];
  dashboardId: string;
  pages: string[];
  generalPageAccess: string[];
  showGeneralPages: boolean;
  defaultPage: string;
}

// ============================================
// PERMISSION DEFINITIONS
// ============================================

export const PERMISSIONS = {
  // User Management
  'users.view': { name: 'View Users', module: 'users', scope: 'TEAM' },
  'users.create': { name: 'Create Users', module: 'users', scope: 'DEPARTMENT' },
  'users.edit': { name: 'Edit Users', module: 'users', scope: 'DEPARTMENT' },
  'users.delete': { name: 'Delete Users', module: 'users', scope: 'ALL' },
  'users.manage_roles': { name: 'Manage User Roles', module: 'users', scope: 'ALL' },
  
  // Role Management
  'roles.view': { name: 'View Roles', module: 'roles', scope: 'ALL' },
  'roles.create': { name: 'Create Roles', module: 'roles', scope: 'ALL' },
  'roles.edit': { name: 'Edit Roles', module: 'roles', scope: 'ALL' },
  'roles.delete': { name: 'Delete Roles', module: 'roles', scope: 'ALL' },
  
  // Property Management
  'properties.view': { name: 'View Properties', module: 'properties', scope: 'PROJECT' },
  'properties.create': { name: 'Create Properties', module: 'properties', scope: 'PROJECT' },
  'properties.edit': { name: 'Edit Properties', module: 'properties', scope: 'PROJECT' },
  'properties.delete': { name: 'Delete Properties', module: 'properties', scope: 'ALL' },
  'properties.export': { name: 'Export Properties', module: 'properties', scope: 'PROJECT' },
  
  // Project Management
  'projects.view': { name: 'View Projects', module: 'projects', scope: 'ALL' },
  'projects.create': { name: 'Create Projects', module: 'projects', scope: 'ALL' },
  'projects.edit': { name: 'Edit Projects', module: 'projects', scope: 'ALL' },
  'projects.delete': { name: 'Delete Projects', module: 'projects', scope: 'ALL' },
  
  // Lead Management
  'leads.view': { name: 'View Leads', module: 'leads', scope: 'OWN' },
  'leads.view_all': { name: 'View All Leads', module: 'leads', scope: 'ALL' },
  'leads.create': { name: 'Create Leads', module: 'leads', scope: 'OWN' },
  'leads.edit': { name: 'Edit Leads', module: 'leads', scope: 'OWN' },
  'leads.delete': { name: 'Delete Leads', module: 'leads', scope: 'TEAM' },
  'leads.assign': { name: 'Assign Leads', module: 'leads', scope: 'TEAM' },
  'leads.transfer': { name: 'Transfer Leads', module: 'leads', scope: 'DEPARTMENT' },
  
  // Booking Management
  'bookings.view': { name: 'View Bookings', module: 'bookings', scope: 'OWN' },
  'bookings.view_all': { name: 'View All Bookings', module: 'bookings', scope: 'ALL' },
  'bookings.create': { name: 'Create Bookings', module: 'bookings', scope: 'OWN' },
  'bookings.edit': { name: 'Edit Bookings', module: 'bookings', scope: 'TEAM' },
  'bookings.cancel': { name: 'Cancel Bookings', module: 'bookings', scope: 'DEPARTMENT' },
  'bookings.approve': { name: 'Approve Bookings', module: 'bookings', scope: 'DEPARTMENT' },
  
  // Payment Management
  'payments.view': { name: 'View Payments', module: 'payments', scope: 'OWN' },
  'payments.view_all': { name: 'View All Payments', module: 'payments', scope: 'ALL' },
  'payments.create': { name: 'Create Payments', module: 'payments', scope: 'OWN' },
  'payments.approve': { name: 'Approve Payments', module: 'payments', scope: 'DEPARTMENT' },
  'payments.refund': { name: 'Process Refunds', module: 'payments', scope: 'ALL' },
  
  // Commission Management
  'commissions.view': { name: 'View Commissions', module: 'commissions', scope: 'OWN' },
  'commissions.view_all': { name: 'View All Commissions', module: 'commissions', scope: 'ALL' },
  'commissions.approve': { name: 'Approve Commissions', module: 'commissions', scope: 'DEPARTMENT' },
  'commissions.process': { name: 'Process Commissions', module: 'commissions', scope: 'ALL' },
  
  // Vendor Management
  'vendors.view': { name: 'View Vendors', module: 'vendors', scope: 'ALL' },
  'vendors.create': { name: 'Create Vendors', module: 'vendors', scope: 'DEPARTMENT' },
  'vendors.edit': { name: 'Edit Vendors', module: 'vendors', scope: 'DEPARTMENT' },
  'vendors.delete': { name: 'Delete Vendors', module: 'vendors', scope: 'ALL' },
  'vendors.approve': { name: 'Approve Vendors', module: 'vendors', scope: 'ALL' },
  'vendors.manage_contracts': { name: 'Manage Vendor Contracts', module: 'vendors', scope: 'ALL' },
  'vendors.view_performance': { name: 'View Vendor Performance', module: 'vendors', scope: 'ALL' },
  
  // Channel Partner Management
  'partners.view': { name: 'View Channel Partners', module: 'partners', scope: 'ALL' },
  'partners.create': { name: 'Create Channel Partners', module: 'partners', scope: 'DEPARTMENT' },
  'partners.edit': { name: 'Edit Channel Partners', module: 'partners', scope: 'DEPARTMENT' },
  'partners.delete': { name: 'Delete Channel Partners', module: 'partners', scope: 'ALL' },
  'partners.approve': { name: 'Approve Channel Partners', module: 'partners', scope: 'ALL' },
  
  // Reports
  'reports.view': { name: 'View Reports', module: 'reports', scope: 'TEAM' },
  'reports.view_all': { name: 'View All Reports', module: 'reports', scope: 'ALL' },
  'reports.export': { name: 'Export Reports', module: 'reports', scope: 'DEPARTMENT' },
  'reports.create': { name: 'Create Reports', module: 'reports', scope: 'DEPARTMENT' },
  
  // Audit & Compliance
  'audit.view': { name: 'View Audit Logs', module: 'audit', scope: 'ALL' },
  'audit.export': { name: 'Export Audit Logs', module: 'audit', scope: 'ALL' },
  
  // Settings
  'settings.view': { name: 'View Settings', module: 'settings', scope: 'ALL' },
  'settings.edit': { name: 'Edit Settings', module: 'settings', scope: 'ALL' },
} as const;

// ============================================
// ROLE CONFIGURATIONS
// ============================================

export const ROLE_CONFIGS: Record<RoleCode, RoleConfig> = {
  // ============================================
  // INTERNAL ROLES
  // ============================================
  
  SUPER_ADMIN: {
    code: 'SUPER_ADMIN',
    name: 'Super Administrator',
    description: 'Full system access, user management, system configuration',
    type: 'INTERNAL',
    level: 1,
    permissions: [
      'users.view', 'users.create', 'users.edit', 'users.delete', 'users.manage_roles',
      'roles.view', 'roles.create', 'roles.edit', 'roles.delete',
      'properties.view', 'properties.create', 'properties.edit', 'properties.delete', 'properties.export',
      'projects.view', 'projects.create', 'projects.edit', 'projects.delete',
      'leads.view', 'leads.view_all', 'leads.create', 'leads.edit', 'leads.delete', 'leads.assign', 'leads.transfer',
      'bookings.view', 'bookings.view_all', 'bookings.create', 'bookings.edit', 'bookings.cancel', 'bookings.approve',
      'payments.view', 'payments.view_all', 'payments.create', 'payments.approve', 'payments.refund',
      'commissions.view', 'commissions.view_all', 'commissions.approve', 'commissions.process',
      'vendors.view', 'vendors.create', 'vendors.edit', 'vendors.delete', 'vendors.approve', 'vendors.manage_contracts', 'vendors.view_performance',
      'partners.view', 'partners.create', 'partners.edit', 'partners.delete', 'partners.approve',
      'reports.view', 'reports.view_all', 'reports.export', 'reports.create',
      'audit.view', 'audit.export',
      'settings.view', 'settings.edit',
    ],
    dashboardId: 'super-admin-dashboard',
    pages: ['user-management', 'role-configuration', 'audit-logs', 'system-configuration'],
    generalPageAccess: [
      'leads', 'customers', 'properties', 'projects', 'bookings', 'payments',
      'payment-gateway', 'commissions', 'channel-partners', 'kyc', 'agreements',
      'cancellations', 'fraud', 'construction', 'handover', 'warranty',
      'post-sales', 'support', 'notifications', 'reports', 'api-docs', 'admin', 'vendors'
    ],
    showGeneralPages: true,
    defaultPage: 'super-admin-dashboard',
  },
  
  ADMIN: {
    code: 'ADMIN',
    name: 'Administrator',
    description: 'Administrative functions, team management, project oversight',
    type: 'INTERNAL',
    level: 2,
    permissions: [
      'users.view', 'users.create', 'users.edit',
      'roles.view',
      'properties.view', 'properties.create', 'properties.edit', 'properties.export',
      'projects.view', 'projects.create', 'projects.edit',
      'leads.view', 'leads.view_all', 'leads.create', 'leads.edit', 'leads.assign',
      'bookings.view', 'bookings.view_all', 'bookings.create', 'bookings.edit', 'bookings.approve',
      'payments.view', 'payments.view_all', 'payments.approve',
      'commissions.view', 'commissions.view_all', 'commissions.approve',
      'vendors.view', 'vendors.create', 'vendors.edit', 'vendors.approve',
      'partners.view', 'partners.create', 'partners.edit', 'partners.approve',
      'reports.view', 'reports.view_all', 'reports.export',
      'audit.view',
    ],
    dashboardId: 'admin-dashboard',
    pages: ['team-management'],
    generalPageAccess: [
      'leads', 'customers', 'properties', 'projects', 'bookings', 'payments',
      'commissions', 'channel-partners', 'kyc', 'agreements', 'construction', 'vendors'
    ],
    showGeneralPages: true,
    defaultPage: 'admin-dashboard',
  },
  
  FINANCE: {
    code: 'FINANCE',
    name: 'Finance Manager',
    description: 'Payment processing, collections, commission disbursement',
    type: 'INTERNAL',
    level: 3,
    permissions: [
      'bookings.view', 'bookings.view_all',
      'payments.view', 'payments.view_all', 'payments.create', 'payments.approve', 'payments.refund',
      'commissions.view', 'commissions.view_all', 'commissions.approve', 'commissions.process',
      'reports.view', 'reports.view_all', 'reports.export',
    ],
    dashboardId: 'finance-dashboard',
    pages: ['payment-queue', 'receipt-management', 'financial-reports'],
    generalPageAccess: ['bookings', 'payments', 'commissions', 'reports'],
    showGeneralPages: true,
    defaultPage: 'finance-dashboard',
  },
  
  SALES_MANAGER: {
    code: 'SALES_MANAGER',
    name: 'Sales Manager',
    description: 'Team supervision, lead distribution, performance tracking',
    type: 'INTERNAL',
    level: 3,
    permissions: [
      'properties.view', 'properties.export',
      'leads.view', 'leads.view_all', 'leads.create', 'leads.edit', 'leads.assign', 'leads.transfer',
      'bookings.view', 'bookings.view_all', 'bookings.create', 'bookings.edit', 'bookings.approve',
      'reports.view', 'reports.export',
    ],
    dashboardId: 'sales-manager-dashboard',
    pages: ['lead-distribution', 'team-lead-management', 'sales-reports', 'booking-approval'],
    generalPageAccess: ['leads', 'properties', 'projects', 'bookings'],
    showGeneralPages: true,
    defaultPage: 'sales-manager-dashboard',
  },
  
  SALES_EXECUTIVE: {
    code: 'SALES_EXECUTIVE',
    name: 'Sales Executive',
    description: 'Lead handling, site visits, booking creation',
    type: 'INTERNAL',
    level: 4,
    permissions: [
      'properties.view',
      'leads.view', 'leads.create', 'leads.edit',
      'bookings.view', 'bookings.create',
    ],
    dashboardId: 'sales-executive-dashboard',
    pages: ['my-leads', 'lead-capture', 'property-browser', 'create-booking', 'my-bookings'],
    generalPageAccess: ['properties'],
    showGeneralPages: false,
    defaultPage: 'sales-executive-dashboard',
  },
  
  CRM_ADMIN: {
    code: 'CRM_ADMIN',
    name: 'CRM Administrator',
    description: 'System configuration, user management, data quality',
    type: 'INTERNAL',
    level: 3,
    permissions: [
      'users.view', 'users.edit',
      'leads.view', 'leads.view_all', 'leads.edit',
      'reports.view',
      'settings.view', 'settings.edit',
    ],
    dashboardId: 'admin-dashboard',
    pages: ['user-management'],
    generalPageAccess: ['leads', 'customers', 'reports'],
    showGeneralPages: true,
    defaultPage: 'admin-dashboard',
  },
  
  LEGAL_OFFICER: {
    code: 'LEGAL_OFFICER',
    name: 'Legal Officer',
    description: 'Contract review, compliance, disputes',
    type: 'INTERNAL',
    level: 3,
    permissions: [
      'bookings.view', 'bookings.view_all',
      'agreements.view', 'agreements.edit',
      'audit.view',
    ],
    dashboardId: 'admin-dashboard',
    pages: [],
    generalPageAccess: ['agreements', 'kyc', 'audit-logs'],
    showGeneralPages: true,
    defaultPage: 'admin-dashboard',
  },
  
  CONSTRUCTION_MANAGER: {
    code: 'CONSTRUCTION_MANAGER',
    name: 'Construction Manager',
    description: 'Project timeline, milestones, quality assurance',
    type: 'INTERNAL',
    level: 3,
    permissions: [
      'projects.view', 'projects.edit',
      'properties.view',
      'construction.view', 'construction.edit',
    ],
    dashboardId: 'admin-dashboard',
    pages: [],
    generalPageAccess: ['projects', 'properties', 'construction'],
    showGeneralPages: true,
    defaultPage: 'admin-dashboard',
  },
  
  // ============================================
  // EXTERNAL PARTNER ROLES
  // ============================================
  
  CHANNEL_PARTNER: {
    code: 'CHANNEL_PARTNER',
    name: 'Channel Partner',
    description: 'Lead generation, deal facilitation, commission tracking',
    type: 'EXTERNAL',
    level: 5,
    permissions: [
      'properties.view',
      'leads.view', 'leads.create',
      'bookings.view',
      'commissions.view',
    ],
    dashboardId: 'channel-partner-dashboard',
    pages: ['lead-submission', 'partner-leads', 'property-catalog', 'commission-portal', 'partner-profile'],
    generalPageAccess: [],
    showGeneralPages: false,
    defaultPage: 'channel-partner-dashboard',
  },
  
  VENDOR: {
    code: 'VENDOR',
    name: 'Vendor / Supplier',
    description: 'Material supply, service delivery, contract management',
    type: 'EXTERNAL',
    level: 5,
    permissions: [
      'vendors.view', // View own profile
      'projects.view', // View assigned projects
      'properties.view', // Limited view
      'purchase_orders.view', // View assigned purchase orders
      'invoices.view', // View own invoices
      'invoices.create', // Submit invoices
      'documents.view', // View contracts
    ],
    dashboardId: 'vendor-dashboard',
    pages: ['vendor-profile', 'purchase-orders', 'invoices', 'contracts', 'performance'],
    generalPageAccess: [],
    showGeneralPages: false,
    defaultPage: 'vendor-dashboard',
  },
  
  INDIVIDUAL_AGENT: {
    code: 'INDIVIDUAL_AGENT',
    name: 'Individual Agent',
    description: 'Direct customer engagement, referral based',
    type: 'EXTERNAL',
    level: 5,
    permissions: [
      'properties.view',
      'leads.view', 'leads.create',
      'commissions.view',
    ],
    dashboardId: 'channel-partner-dashboard',
    pages: ['partner-leads', 'commission-portal'],
    generalPageAccess: [],
    showGeneralPages: false,
    defaultPage: 'channel-partner-dashboard',
  },
  
  REFERRAL_PARTNER: {
    code: 'REFERRAL_PARTNER',
    name: 'Referral Partner',
    description: 'Lead referral, incentive-based acquisition',
    type: 'EXTERNAL',
    level: 6,
    permissions: [
      'leads.create',
      'commissions.view',
    ],
    dashboardId: 'channel-partner-dashboard',
    pages: ['lead-submission', 'commission-portal'],
    generalPageAccess: [],
    showGeneralPages: false,
    defaultPage: 'channel-partner-dashboard',
  },
  
  BANK_PARTNER: {
    code: 'BANK_PARTNER',
    name: 'Bank Partner',
    description: 'Home loan processing, payment verification',
    type: 'EXTERNAL',
    level: 5,
    permissions: [
      'bookings.view',
      'payments.view',
      'customers.view_limited',
    ],
    dashboardId: 'admin-dashboard',
    pages: [],
    generalPageAccess: ['bookings'],
    showGeneralPages: false,
    defaultPage: 'admin-dashboard',
  },
  
  // ============================================
  // CUSTOMER ROLES
  // ============================================
  
  CUSTOMER: {
    code: 'CUSTOMER',
    name: 'Customer',
    description: 'Property booking, payment tracking, document access',
    type: 'CUSTOMER',
    level: 7,
    permissions: [
      'bookings.view', // Own bookings
      'payments.view', // Own payments
      'documents.view', // Own documents
      'support.create', // Create support tickets
    ],
    dashboardId: 'customer-dashboard',
    pages: ['my-booking', 'payment-portal', 'payment-schedule', 'documents', 'customer-profile'],
    generalPageAccess: [],
    showGeneralPages: false,
    defaultPage: 'customer-dashboard',
  },
  
  INVESTOR: {
    code: 'INVESTOR',
    name: 'Investor / NRI',
    description: 'Remote property management, portfolio tracking',
    type: 'CUSTOMER',
    level: 7,
    permissions: [
      'properties.view',
      'bookings.view',
      'payments.view',
      'documents.view',
      'reports.view_limited',
    ],
    dashboardId: 'customer-dashboard',
    pages: ['my-booking', 'payment-portal', 'documents', 'customer-profile'],
    generalPageAccess: [],
    showGeneralPages: false,
    defaultPage: 'customer-dashboard',
  },
};

// ============================================
// DEMO CREDENTIALS
// ============================================

export const DEMO_CREDENTIALS: Record<string, { email: string; password: string; name: string }> = {
  SUPER_ADMIN: { email: 'superadmin@realestateserp.com', password: 'SuperAdmin@123', name: 'Super Administrator' },
  ADMIN: { email: 'admin@realestateserp.com', password: 'Admin@123456', name: 'System Administrator' },
  FINANCE: { email: 'finance@realestateserp.com', password: 'Finance@123', name: 'Finance Manager' },
  SALES_MANAGER: { email: 'salesmanager@realestateserp.com', password: 'SalesManager@123', name: 'Sales Manager' },
  SALES_EXECUTIVE: { email: 'sales@realestateserp.com', password: 'Sales@123', name: 'Sales Executive' },
  CHANNEL_PARTNER: { email: 'partner@realestateserp.com', password: 'Partner@123', name: 'Channel Partner' },
  VENDOR: { email: 'vendor@realestateserp.com', password: 'Vendor@123', name: 'Vendor Supplier' },
  CUSTOMER: { email: 'customer@realestateserp.com', password: 'Customer@123', name: 'Customer' },
};

// ============================================
// HELPER FUNCTIONS
// ============================================

export function getRoleConfig(roleCode: string): RoleConfig | undefined {
  return ROLE_CONFIGS[roleCode as RoleCode];
}

export function hasPermission(roleCode: string, permission: string): boolean {
  const config = getRoleConfig(roleCode);
  return config?.permissions.includes(permission) ?? false;
}

export function hasPageAccess(roleCode: string, pageId: string): boolean {
  const config = getRoleConfig(roleCode);
  if (!config) return false;
  
  // Check role-specific pages
  if (config.pages.includes(pageId)) return true;
  
  // Check general page access
  if (config.showGeneralPages && config.generalPageAccess.includes(pageId)) return true;
  
  // Check if it's the dashboard
  if (pageId === config.dashboardId) return true;
  
  return false;
}

export function getRoleByType(type: RoleType): RoleCode[] {
  return Object.values(ROLE_CONFIGS)
    .filter(config => config.type === type)
    .map(config => config.code);
}

export function isInternalRole(roleCode: string): boolean {
  const config = getRoleConfig(roleCode);
  return config?.type === 'INTERNAL';
}

export function isExternalRole(roleCode: string): boolean {
  const config = getRoleConfig(roleCode);
  return config?.type === 'EXTERNAL';
}

export function isCustomerRole(roleCode: string): boolean {
  const config = getRoleConfig(roleCode);
  return config?.type === 'CUSTOMER';
}

export function getRoleHierarchy(): RoleCode[] {
  return Object.values(ROLE_CONFIGS)
    .sort((a, b) => a.level - b.level)
    .map(config => config.code);
}

export function canAssignRole(assignerRole: string, targetRole: string): boolean {
  const assignerConfig = getRoleConfig(assignerRole);
  const targetConfig = getRoleConfig(targetRole);
  
  if (!assignerConfig || !targetConfig) return false;
  
  // Can only assign roles at same or lower level (higher level number)
  return assignerConfig.level <= targetConfig.level;
}

export default ROLE_CONFIGS;
