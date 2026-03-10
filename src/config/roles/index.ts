// ============================================
// COMPREHENSIVE ROLE CONFIGURATION SYSTEM
// Real Estate ERP - Enterprise Grade RBAC
// ============================================

// ============================================
// ROLE HIERARCHY & TYPES
// ============================================

export type RoleCategory = 'INTERNAL' | 'EXTERNAL_PARTNER' | 'CUSTOMER';

export type Department = 
  | 'EXECUTIVE' 
  | 'SALES' 
  | 'FINANCE' 
  | 'LEGAL' 
  | 'CONSTRUCTION' 
  | 'MARKETING' 
  | 'IT' 
  | 'SUPPORT'
  | 'PARTNER'
  | 'CUSTOMER';

export type PermissionScope = 'OWN' | 'TEAM' | 'DEPARTMENT' | 'PROJECT' | 'COMPANY' | 'ALL';

// ============================================
// PERMISSION DEFINITIONS
// ============================================

export interface Permission {
  code: string;
  name: string;
  description: string;
  module: string;
  action: 'create' | 'read' | 'update' | 'delete' | 'approve' | 'export' | 'assign' | 'transfer';
  scope: PermissionScope;
  dependencies?: string[];
}

export const PERMISSIONS: Permission[] = [
  // ==========================================
  // USER MANAGEMENT PERMISSIONS
  // ==========================================
  { code: 'users.read.own', name: 'View Own Profile', description: 'View own user profile', module: 'users', action: 'read', scope: 'OWN' },
  { code: 'users.update.own', name: 'Update Own Profile', description: 'Update own user profile', module: 'users', action: 'update', scope: 'OWN' },
  { code: 'users.read.team', name: 'View Team Members', description: 'View team member profiles', module: 'users', action: 'read', scope: 'TEAM' },
  { code: 'users.create.team', name: 'Create Team Members', description: 'Create users in own team', module: 'users', action: 'create', scope: 'TEAM' },
  { code: 'users.update.team', name: 'Update Team Members', description: 'Update team member profiles', module: 'users', action: 'update', scope: 'TEAM' },
  { code: 'users.read.department', name: 'View Department Users', description: 'View all users in department', module: 'users', action: 'read', scope: 'DEPARTMENT' },
  { code: 'users.create.department', name: 'Create Department Users', description: 'Create users in department', module: 'users', action: 'create', scope: 'DEPARTMENT' },
  { code: 'users.read.all', name: 'View All Users', description: 'View all users in company', module: 'users', action: 'read', scope: 'COMPANY' },
  { code: 'users.create.all', name: 'Create Any User', description: 'Create users across company', module: 'users', action: 'create', scope: 'COMPANY' },
  { code: 'users.update.all', name: 'Update Any User', description: 'Update any user profile', module: 'users', action: 'update', scope: 'COMPANY' },
  { code: 'users.delete.all', name: 'Delete Users', description: 'Delete users from system', module: 'users', action: 'delete', scope: 'COMPANY' },
  
  // ==========================================
  // LEAD MANAGEMENT PERMISSIONS
  // ==========================================
  { code: 'leads.read.own', name: 'View Own Leads', description: 'View leads assigned to self', module: 'leads', action: 'read', scope: 'OWN' },
  { code: 'leads.create.own', name: 'Create Leads', description: 'Create new leads', module: 'leads', action: 'create', scope: 'OWN' },
  { code: 'leads.update.own', name: 'Update Own Leads', description: 'Update own assigned leads', module: 'leads', action: 'update', scope: 'OWN' },
  { code: 'leads.read.team', name: 'View Team Leads', description: 'View all team leads', module: 'leads', action: 'read', scope: 'TEAM' },
  { code: 'leads.update.team', name: 'Update Team Leads', description: 'Update team leads', module: 'leads', action: 'update', scope: 'TEAM' },
  { code: 'leads.assign.team', name: 'Assign Team Leads', description: 'Assign leads within team', module: 'leads', action: 'assign', scope: 'TEAM' },
  { code: 'leads.transfer.team', name: 'Transfer Team Leads', description: 'Transfer leads to other teams', module: 'leads', action: 'transfer', scope: 'TEAM' },
  { code: 'leads.read.department', name: 'View Department Leads', description: 'View all department leads', module: 'leads', action: 'read', scope: 'DEPARTMENT' },
  { code: 'leads.assign.department', name: 'Assign Department Leads', description: 'Assign leads across department', module: 'leads', action: 'assign', scope: 'DEPARTMENT' },
  { code: 'leads.read.all', name: 'View All Leads', description: 'View all company leads', module: 'leads', action: 'read', scope: 'ALL' },
  { code: 'leads.export.all', name: 'Export Leads', description: 'Export lead data', module: 'leads', action: 'export', scope: 'ALL' },
  { code: 'leads.delete.all', name: 'Delete Leads', description: 'Delete leads from system', module: 'leads', action: 'delete', scope: 'ALL' },
  
  // ==========================================
  // PROPERTY/UNIT PERMISSIONS
  // ==========================================
  { code: 'properties.read.project', name: 'View Project Properties', description: 'View properties in assigned projects', module: 'properties', action: 'read', scope: 'PROJECT' },
  { code: 'properties.read.all', name: 'View All Properties', description: 'View all properties', module: 'properties', action: 'read', scope: 'ALL' },
  { code: 'properties.update.project', name: 'Update Project Properties', description: 'Update properties in project', module: 'properties', action: 'update', scope: 'PROJECT' },
  { code: 'properties.create.all', name: 'Create Properties', description: 'Create new properties', module: 'properties', action: 'create', scope: 'ALL' },
  { code: 'properties.update.all', name: 'Update All Properties', description: 'Update any property', module: 'properties', action: 'update', scope: 'ALL' },
  { code: 'properties.export.all', name: 'Export Properties', description: 'Export property data', module: 'properties', action: 'export', scope: 'ALL' },
  
  // ==========================================
  // BOOKING PERMISSIONS
  // ==========================================
  { code: 'bookings.read.own', name: 'View Own Bookings', description: 'View own bookings', module: 'bookings', action: 'read', scope: 'OWN' },
  { code: 'bookings.create.own', name: 'Create Bookings', description: 'Create new bookings', module: 'bookings', action: 'create', scope: 'OWN' },
  { code: 'bookings.update.own', name: 'Update Own Bookings', description: 'Update own bookings', module: 'bookings', action: 'update', scope: 'OWN' },
  { code: 'bookings.read.team', name: 'View Team Bookings', description: 'View team bookings', module: 'bookings', action: 'read', scope: 'TEAM' },
  { code: 'bookings.approve.team', name: 'Approve Team Bookings', description: 'Approve team bookings', module: 'bookings', action: 'approve', scope: 'TEAM' },
  { code: 'bookings.read.department', name: 'View Department Bookings', description: 'View department bookings', module: 'bookings', action: 'read', scope: 'DEPARTMENT' },
  { code: 'bookings.approve.department', name: 'Approve Department Bookings', description: 'Approve department bookings', module: 'bookings', action: 'approve', scope: 'DEPARTMENT' },
  { code: 'bookings.read.all', name: 'View All Bookings', description: 'View all bookings', module: 'bookings', action: 'read', scope: 'ALL' },
  { code: 'bookings.approve.all', name: 'Approve All Bookings', description: 'Approve any booking', module: 'bookings', action: 'approve', scope: 'ALL' },
  { code: 'bookings.export.all', name: 'Export Bookings', description: 'Export booking data', module: 'bookings', action: 'export', scope: 'ALL' },
  
  // ==========================================
  // PAYMENT PERMISSIONS
  // ==========================================
  { code: 'payments.read.own', name: 'View Own Payments', description: 'View own payments', module: 'payments', action: 'read', scope: 'OWN' },
  { code: 'payments.create.own', name: 'Create Payments', description: 'Create payment records', module: 'payments', action: 'create', scope: 'OWN' },
  { code: 'payments.read.team', name: 'View Team Payments', description: 'View team payments', module: 'payments', action: 'read', scope: 'TEAM' },
  { code: 'payments.read.department', name: 'View Department Payments', description: 'View department payments', module: 'payments', action: 'read', scope: 'DEPARTMENT' },
  { code: 'payments.read.all', name: 'View All Payments', description: 'View all payments', module: 'payments', action: 'read', scope: 'ALL' },
  { code: 'payments.approve.all', name: 'Approve Payments', description: 'Approve payment records', module: 'payments', action: 'approve', scope: 'ALL' },
  { code: 'payments.export.all', name: 'Export Payments', description: 'Export payment data', module: 'payments', action: 'export', scope: 'ALL' },
  
  // ==========================================
  // COMMISSION PERMISSIONS
  // ==========================================
  { code: 'commissions.read.own', name: 'View Own Commissions', description: 'View own commissions', module: 'commissions', action: 'read', scope: 'OWN' },
  { code: 'commissions.read.all', name: 'View All Commissions', description: 'View all commissions', module: 'commissions', action: 'read', scope: 'ALL' },
  { code: 'commissions.approve.all', name: 'Approve Commissions', description: 'Approve commission payouts', module: 'commissions', action: 'approve', scope: 'ALL' },
  
  // ==========================================
  // PROJECT PERMISSIONS
  // ==========================================
  { code: 'projects.read.own', name: 'View Assigned Projects', description: 'View assigned projects', module: 'projects', action: 'read', scope: 'OWN' },
  { code: 'projects.read.all', name: 'View All Projects', description: 'View all projects', module: 'projects', action: 'read', scope: 'ALL' },
  { code: 'projects.create.all', name: 'Create Projects', description: 'Create new projects', module: 'projects', action: 'create', scope: 'ALL' },
  { code: 'projects.update.all', name: 'Update Projects', description: 'Update project details', module: 'projects', action: 'update', scope: 'ALL' },
  
  // ==========================================
  // REPORT PERMISSIONS
  // ==========================================
  { code: 'reports.read.team', name: 'View Team Reports', description: 'View team reports', module: 'reports', action: 'read', scope: 'TEAM' },
  { code: 'reports.read.department', name: 'View Department Reports', description: 'View department reports', module: 'reports', action: 'read', scope: 'DEPARTMENT' },
  { code: 'reports.read.all', name: 'View All Reports', description: 'View all reports', module: 'reports', action: 'read', scope: 'ALL' },
  { code: 'reports.export.all', name: 'Export Reports', description: 'Export report data', module: 'reports', action: 'export', scope: 'ALL' },
  
  // ==========================================
  // SETTINGS PERMISSIONS
  // ==========================================
  { code: 'settings.read.own', name: 'View Own Settings', description: 'View own settings', module: 'settings', action: 'read', scope: 'OWN' },
  { code: 'settings.update.own', name: 'Update Own Settings', description: 'Update own settings', module: 'settings', action: 'update', scope: 'OWN' },
  { code: 'settings.read.all', name: 'View System Settings', description: 'View system settings', module: 'settings', action: 'read', scope: 'ALL' },
  { code: 'settings.update.all', name: 'Update System Settings', description: 'Update system settings', module: 'settings', action: 'update', scope: 'ALL' },
  
  // ==========================================
  // PARTNER PERMISSIONS
  // ==========================================
  { code: 'partners.read.own', name: 'View Own Partner Profile', description: 'View own partner profile', module: 'partners', action: 'read', scope: 'OWN' },
  { code: 'partners.update.own', name: 'Update Partner Profile', description: 'Update partner profile', module: 'partners', action: 'update', scope: 'OWN' },
  { code: 'partners.read.all', name: 'View All Partners', description: 'View all partners', module: 'partners', action: 'read', scope: 'ALL' },
  { code: 'partners.approve.all', name: 'Approve Partners', description: 'Approve partner registrations', module: 'partners', action: 'approve', scope: 'ALL' },
  
  // ==========================================
  // VENDOR PERMISSIONS
  // ==========================================
  { code: 'vendors.read.own', name: 'View Own Vendor Profile', description: 'View own vendor profile', module: 'vendors', action: 'read', scope: 'OWN' },
  { code: 'vendors.update.own', name: 'Update Vendor Profile', description: 'Update vendor profile', module: 'vendors', action: 'update', scope: 'OWN' },
  { code: 'vendors.read.all', name: 'View All Vendors', description: 'View all vendors', module: 'vendors', action: 'read', scope: 'ALL' },
  { code: 'vendors.approve.all', name: 'Approve Vendors', description: 'Approve vendor registrations', module: 'vendors', action: 'approve', scope: 'ALL' },
  
  // ==========================================
  // CUSTOMER PERMISSIONS
  // ==========================================
  { code: 'customers.read.own', name: 'View Own Customer Profile', description: 'View own customer profile', module: 'customers', action: 'read', scope: 'OWN' },
  { code: 'customers.update.own', name: 'Update Customer Profile', description: 'Update customer profile', module: 'customers', action: 'update', scope: 'OWN' },
  { code: 'customers.read.team', name: 'View Team Customers', description: 'View team customers', module: 'customers', action: 'read', scope: 'TEAM' },
  { code: 'customers.read.all', name: 'View All Customers', description: 'View all customers', module: 'customers', action: 'read', scope: 'ALL' },
  
  // ==========================================
  // CONSTRUCTION PERMISSIONS
  // ==========================================
  { code: 'construction.read.project', name: 'View Project Construction', description: 'View construction for assigned projects', module: 'construction', action: 'read', scope: 'PROJECT' },
  { code: 'construction.update.project', name: 'Update Construction Progress', description: 'Update construction progress', module: 'construction', action: 'update', scope: 'PROJECT' },
  { code: 'construction.read.all', name: 'View All Construction', description: 'View all construction', module: 'construction', action: 'read', scope: 'ALL' },
  { code: 'construction.update.all', name: 'Update All Construction', description: 'Update all construction', module: 'construction', action: 'update', scope: 'ALL' },
  
  // ==========================================
  // AUDIT PERMISSIONS
  // ==========================================
  { code: 'audit.read.department', name: 'View Department Audit', description: 'View department audit logs', module: 'audit', action: 'read', scope: 'DEPARTMENT' },
  { code: 'audit.read.all', name: 'View All Audit Logs', description: 'View all audit logs', module: 'audit', action: 'read', scope: 'ALL' },
  { code: 'audit.export.all', name: 'Export Audit Logs', description: 'Export audit logs', module: 'audit', action: 'export', scope: 'ALL' },
];

// ============================================
// ROLE DEFINITION INTERFACE
// ============================================

export interface RoleDefinition {
  code: string;
  name: string;
  description: string;
  category: RoleCategory;
  department: Department;
  level: number; // 1 = highest authority, 10 = lowest
  permissions: string[];
  
  // Dashboard configuration
  dashboardConfig: {
    primaryKPIs: string[];
    secondaryKPIs: string[];
    charts: string[];
    quickActions: string[];
    alerts: string[];
  };
  
  // Navigation configuration
  navigation: {
    primaryPages: string[];
    secondaryPages: string[];
    hiddenPages: string[];
  };
  
  // Role relationships
  relationships: {
    reportsTo?: string;
    manages: string[];
    collaboratesWith: string[];
    canAssignTo: string[];
  };
  
  // User flow configuration
  userFlow: {
    defaultLandingPage: string;
    onboardingPages: string[];
    notificationPreferences: string[];
  };
}

// ============================================
// ALL ROLE DEFINITIONS - EXPORTED SEPARATELY
// ============================================

export * from './roles';
export { ALL_ROLES, getRoleByCode, getRolesByDepartment, getRolesByCategory, getManagedRoles, getReportingLine, hasPermission, canAssignRole } from './roles';
