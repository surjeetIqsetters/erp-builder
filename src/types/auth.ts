// ============================================
// CORE TYPES - ENTERPRISE GRADE TYPE DEFINITIONS
// Real Estate ERP System
// ============================================

// ============================================
// ROLE TYPES
// ============================================

export type RoleType = 'INTERNAL' | 'EXTERNAL' | 'CUSTOMER';

export interface Role {
  id: string;
  code: string;
  name: string;
  description?: string;
  type: RoleType;
  level: number;
  parentId?: string;
  isActive: boolean;
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
  permissions?: Permission[];
}

// All internal builder organization roles
export const INTERNAL_ROLES = {
  SUPER_ADMIN: { code: 'SUPER_ADMIN', name: 'Super Administrator', level: 1, department: 'IT' },
  MANAGING_DIRECTOR: { code: 'MANAGING_DIRECTOR', name: 'Managing Director', level: 2, department: 'Executive' },
  SALES_DIRECTOR: { code: 'SALES_DIRECTOR', name: 'Sales Director', level: 3, department: 'Sales' },
  SALES_MANAGER: { code: 'SALES_MANAGER', name: 'Sales Manager', level: 4, department: 'Sales' },
  TEAM_LEADER: { code: 'TEAM_LEADER', name: 'Team Leader', level: 5, department: 'Sales' },
  SENIOR_SALES_EXECUTIVE: { code: 'SENIOR_SALES_EXECUTIVE', name: 'Senior Sales Executive', level: 6, department: 'Sales' },
  SALES_EXECUTIVE: { code: 'SALES_EXECUTIVE', name: 'Sales Executive', level: 7, department: 'Sales' },
  TELECALLER: { code: 'TELECALLER', name: 'Telecaller', level: 8, department: 'Sales' },
  CHANNEL_PARTNER_MANAGER: { code: 'CHANNEL_PARTNER_MANAGER', name: 'Channel Partner Manager', level: 4, department: 'Sales' },
  FINANCE_DIRECTOR: { code: 'FINANCE_DIRECTOR', name: 'Finance Director', level: 3, department: 'Finance' },
  FINANCE_MANAGER: { code: 'FINANCE_MANAGER', name: 'Finance Manager', level: 4, department: 'Finance' },
  ACCOUNTANT: { code: 'ACCOUNTANT', name: 'Accountant', level: 6, department: 'Finance' },
  COLLECTIONS_EXECUTIVE: { code: 'COLLECTIONS_EXECUTIVE', name: 'Collections Executive', level: 7, department: 'Finance' },
  LEGAL_MANAGER: { code: 'LEGAL_MANAGER', name: 'Legal Manager', level: 4, department: 'Legal' },
  LEGAL_EXECUTIVE: { code: 'LEGAL_EXECUTIVE', name: 'Legal Executive', level: 6, department: 'Legal' },
  COMPLIANCE_OFFICER: { code: 'COMPLIANCE_OFFICER', name: 'Compliance Officer', level: 5, department: 'Legal' },
  CONSTRUCTION_MANAGER: { code: 'CONSTRUCTION_MANAGER', name: 'Construction Manager', level: 4, department: 'Construction' },
  SITE_ENGINEER: { code: 'SITE_ENGINEER', name: 'Site Engineer', level: 7, department: 'Construction' },
  CRM_ADMINISTRATOR: { code: 'CRM_ADMINISTRATOR', name: 'CRM Administrator', level: 5, department: 'IT' },
  MARKETING_MANAGER: { code: 'MARKETING_MANAGER', name: 'Marketing Manager', level: 4, department: 'Marketing' },
  CUSTOMER_SUPPORT_LEAD: { code: 'CUSTOMER_SUPPORT_LEAD', name: 'Customer Support Lead', level: 5, department: 'Support' },
  CUSTOMER_SUPPORT_EXECUTIVE: { code: 'CUSTOMER_SUPPORT_EXECUTIVE', name: 'Customer Support Executive', level: 7, department: 'Support' },
} as const;

// External channel partner roles
export const EXTERNAL_ROLES = {
  MASTER_CHANNEL_PARTNER: { code: 'MASTER_CHANNEL_PARTNER', name: 'Master Channel Partner', level: 1 },
  CHANNEL_PARTNER: { code: 'CHANNEL_PARTNER', name: 'Channel Partner', level: 2 },
  INDIVIDUAL_AGENT: { code: 'INDIVIDUAL_AGENT', name: 'Individual Agent', level: 3 },
  REFERRAL_PARTNER: { code: 'REFERRAL_PARTNER', name: 'Referral Partner', level: 4 },
  BANK_REPRESENTATIVE: { code: 'BANK_REPRESENTATIVE', name: 'Bank Representative', level: 2 },
  LEGAL_PARTNER: { code: 'LEGAL_PARTNER', name: 'Legal Partner', level: 2 },
  VALUATION_OFFICER: { code: 'VALUATION_OFFICER', name: 'Valuation Officer', level: 2 },
  ARCHITECT_CONSULTANT: { code: 'ARCHITECT_CONSULTANT', name: 'Architect/Consultant', level: 2 },
} as const;

// Customer roles
export const CUSTOMER_ROLES = {
  ANONYMOUS_VISITOR: { code: 'ANONYMOUS_VISITOR', name: 'Anonymous Visitor', level: 5 },
  REGISTERED_LEAD: { code: 'REGISTERED_LEAD', name: 'Registered Lead', level: 4 },
  ACTIVE_PROSPECT: { code: 'ACTIVE_PROSPECT', name: 'Active Prospect', level: 3 },
  BOOKED_CUSTOMER: { code: 'BOOKED_CUSTOMER', name: 'Booked Customer', level: 2 },
  CONFIRMED_CUSTOMER: { code: 'CONFIRMED_CUSTOMER', name: 'Confirmed Customer', level: 1 },
  HANDOVER_CUSTOMER: { code: 'HANDOVER_CUSTOMER', name: 'Handover Customer', level: 1 },
  NRI_INVESTOR: { code: 'NRI_INVESTOR', name: 'NRI Investor', level: 1 },
  CO_APPLICANT: { code: 'CO_APPLICANT', name: 'Co-Applicant', level: 2 },
  REFERRAL_CUSTOMER: { code: 'REFERRAL_CUSTOMER', name: 'Referral Customer', level: 2 },
} as const;

// ============================================
// PERMISSION TYPES
// ============================================

export type PermissionAction = 
  | 'CREATE' 
  | 'READ' 
  | 'UPDATE' 
  | 'DELETE' 
  | 'APPROVE' 
  | 'REJECT'
  | 'EXPORT' 
  | 'IMPORT'
  | 'ASSIGN'
  | 'TRANSFER'
  | 'CANCEL'
  | 'REFUND'
  | 'CONFIGURE'
  | 'VIEW_ALL'
  | 'MANAGE_ALL';

export type PermissionScope = 'OWN' | 'TEAM' | 'DEPARTMENT' | 'PROJECT' | 'ALL';

export interface Permission {
  id: string;
  code: string;
  name: string;
  description?: string;
  module: string;
  action: PermissionAction;
  resource: string;
  scope: PermissionScope;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Module definitions for permissions
export const MODULES = {
  AUTH: 'auth',
  USERS: 'users',
  ROLES: 'roles',
  PERMISSIONS: 'permissions',
  LEADS: 'leads',
  CUSTOMERS: 'customers',
  PROJECTS: 'projects',
  PROPERTIES: 'properties',
  BOOKINGS: 'bookings',
  PAYMENTS: 'payments',
  COMMISSIONS: 'commissions',
  CONSTRUCTION: 'construction',
  REPORTS: 'reports',
  SETTINGS: 'settings',
  AUDIT: 'audit',
  INTEGRATIONS: 'integrations',
  NOTIFICATIONS: 'notifications',
  DOCUMENTS: 'documents',
} as const;

// Permission code structure: {module}.{resource}.{action}
export const PERMISSION_CODES = {
  // User Management
  USERS_VIEW_ALL: 'users.view_all',
  USERS_CREATE: 'users.create',
  USERS_UPDATE: 'users.update',
  USERS_DELETE: 'users.delete',
  USERS_ASSIGN_ROLE: 'users.assign_role',
  
  // Role Management
  ROLES_VIEW_ALL: 'roles.view_all',
  ROLES_CREATE: 'roles.create',
  ROLES_UPDATE: 'roles.update',
  ROLES_DELETE: 'roles.delete',
  ROLES_ASSIGN_PERMISSION: 'roles.assign_permission',
  
  // Lead Management
  LEADS_VIEW_ALL: 'leads.view_all',
  LEADS_VIEW_TEAM: 'leads.view_team',
  LEADS_VIEW_OWN: 'leads.view_own',
  LEADS_CREATE: 'leads.create',
  LEADS_UPDATE: 'leads.update',
  LEADS_DELETE: 'leads.delete',
  LEADS_ASSIGN: 'leads.assign',
  LEADS_TRANSFER: 'leads.transfer',
  LEADS_EXPORT: 'leads.export',
  LEADS_IMPORT: 'leads.import',
  
  // Customer Management
  CUSTOMERS_VIEW_ALL: 'customers.view_all',
  CUSTOMERS_VIEW_TEAM: 'customers.view_team',
  CUSTOMERS_VIEW_OWN: 'customers.view_own',
  CUSTOMERS_CREATE: 'customers.create',
  CUSTOMERS_UPDATE: 'customers.update',
  CUSTOMERS_DELETE: 'customers.delete',
  CUSTOMERS_KYC_VERIFY: 'customers.kyc_verify',
  
  // Project Management
  PROJECTS_VIEW_ALL: 'projects.view_all',
  PROJECTS_CREATE: 'projects.create',
  PROJECTS_UPDATE: 'projects.update',
  PROJECTS_DELETE: 'projects.delete',
  
  // Property/Unit Management
  PROPERTIES_VIEW_ALL: 'properties.view_all',
  PROPERTIES_CREATE: 'properties.create',
  PROPERTIES_UPDATE: 'properties.update',
  PROPERTIES_DELETE: 'properties.delete',
  PROPERTIES_BLOCK: 'properties.block',
  PROPERTIES_RELEASE: 'properties.release',
  
  // Booking Management
  BOOKINGS_VIEW_ALL: 'bookings.view_all',
  BOOKINGS_VIEW_TEAM: 'bookings.view_team',
  BOOKINGS_VIEW_OWN: 'bookings.view_own',
  BOOKINGS_CREATE: 'bookings.create',
  BOOKINGS_UPDATE: 'bookings.update',
  BOOKINGS_CANCEL: 'bookings.cancel',
  BOOKINGS_APPROVE: 'bookings.approve',
  BOOKINGS_TRANSFER: 'bookings.transfer',
  
  // Payment Management
  PAYMENTS_VIEW_ALL: 'payments.view_all',
  PAYMENTS_VIEW_TEAM: 'payments.view_team',
  PAYMENTS_CREATE: 'payments.create',
  PAYMENTS_UPDATE: 'payments.update',
  PAYMENTS_APPROVE: 'payments.approve',
  PAYMENTS_REFUND: 'payments.refund',
  
  // Commission Management
  COMMISSIONS_VIEW_ALL: 'commissions.view_all',
  COMMISSIONS_CREATE: 'commissions.create',
  COMMISSIONS_APPROVE: 'commissions.approve',
  COMMISSIONS_DISBURSE: 'commissions.disburse',
  COMMISSIONS_CLAWBACK: 'commissions.clawback',
  
  // Construction Management
  CONSTRUCTION_VIEW_ALL: 'construction.view_all',
  CONSTRUCTION_UPDATE: 'construction.update',
  CONSTRUCTION_MILESTONE_CREATE: 'construction.milestone_create',
  
  // Reports
  REPORTS_VIEW_ALL: 'reports.view_all',
  REPORTS_CREATE: 'reports.create',
  REPORTS_EXPORT: 'reports.export',
  
  // Settings
  SETTINGS_VIEW: 'settings.view',
  SETTINGS_UPDATE: 'settings.update',
  
  // Audit
  AUDIT_VIEW_ALL: 'audit.view_all',
  AUDIT_EXPORT: 'audit.export',
} as const;

// ============================================
// USER TYPES
// ============================================

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  avatar?: string;
  isActive: boolean;
  emailVerified?: Date;
  phoneVerified?: Date;
  lastLoginAt?: Date;
  twoFactorEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
  roles: UserRole[];
  currentRole?: Role;
  profile?: UserProfile;
  preferences?: UserPreferences;
}

export interface UserRole {
  id: string;
  roleId: string;
  role: Role;
  isPrimary: boolean;
  isActive: boolean;
  assignedAt: Date;
  expiresAt?: Date;
}

export interface UserProfile {
  id: string;
  salutation?: string;
  firstName?: string;
  lastName?: string;
  middleName?: string;
  dateOfBirth?: Date;
  gender?: string;
  nationality?: string;
  panNumber?: string;
  aadhaarNumber?: string;
}

export interface UserPreferences {
  language: string;
  timezone: string;
  dateFormat: string;
  timeFormat: string;
  currency: string;
  emailNotifications: boolean;
  smsNotifications: boolean;
  pushNotifications: boolean;
  theme: string;
}

// ============================================
// AUTHENTICATION TYPES
// ============================================

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
  deviceId?: string;
  deviceName?: string;
  twoFactorCode?: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data?: {
    user: User;
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    requiresTwoFactor?: boolean;
    requiresRoleSelection?: boolean;
    availableRoles?: Role[];
  };
  error?: AuthError;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  success: boolean;
  data?: {
    accessToken: string;
    expiresIn: number;
  };
  error?: AuthError;
}

export interface RoleSelectionRequest {
  roleId: string;
}

export interface AuthError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export const AUTH_ERROR_CODES = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  ACCOUNT_INACTIVE: 'ACCOUNT_INACTIVE',
  INVALID_TWO_FACTOR: 'INVALID_TWO_FACTOR',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  INVALID_TOKEN: 'INVALID_TOKEN',
  TOKEN_REVOKED: 'TOKEN_REVOKED',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  ROLE_NOT_ASSIGNED: 'ROLE_NOT_ASSIGNED',
} as const;

// ============================================
// PERMISSION CHECK TYPES
// ============================================

export interface PermissionCheckRequest {
  userId: string;
  roleId: string;
  permission: string;
  resourceOwnerId?: string;
  teamId?: string;
  projectId?: string;
}

export interface PermissionCheckResult {
  granted: boolean;
  reason?: string;
  scope?: PermissionScope;
  conditions?: Record<string, unknown>;
}

// ============================================
// AUDIT LOG TYPES
// ============================================

export interface AuditLogEntry {
  id: string;
  userId?: string;
  sessionId?: string;
  action: string;
  module: string;
  entityType: string;
  entityId?: string;
  oldValue?: string;
  newValue?: string;
  ipAddress?: string;
  userAgent?: string;
  statusCode?: number;
  errorMessage?: string;
  duration?: number;
  createdAt: Date;
}

export const AUDIT_ACTIONS = {
  // Authentication
  USER_LOGIN: 'user.login',
  USER_LOGOUT: 'user.logout',
  USER_LOGIN_FAILED: 'user.login_failed',
  USER_PASSWORD_RESET: 'user.password_reset',
  USER_TWO_FACTOR_ENABLED: 'user.two_factor_enabled',
  
  // User Management
  USER_CREATED: 'user.created',
  USER_UPDATED: 'user.updated',
  USER_DELETED: 'user.deleted',
  USER_ROLE_ASSIGNED: 'user.role_assigned',
  USER_ROLE_REMOVED: 'user.role_removed',
  
  // Role Management
  ROLE_CREATED: 'role.created',
  ROLE_UPDATED: 'role.updated',
  ROLE_DELETED: 'role.deleted',
  PERMISSION_GRANTED: 'permission.granted',
  PERMISSION_REVOKED: 'permission.revoked',
  
  // Business Actions
  LEAD_CREATED: 'lead.created',
  LEAD_UPDATED: 'lead.updated',
  LEAD_CONVERTED: 'lead.converted',
  BOOKING_CREATED: 'booking.created',
  BOOKING_APPROVED: 'booking.approved',
  BOOKING_CANCELLED: 'booking.cancelled',
  PAYMENT_RECEIVED: 'payment.received',
  PAYMENT_APPROVED: 'payment.approved',
} as const;

// ============================================
// DTO TYPES
// ============================================

export interface CreateUserDTO {
  email: string;
  password: string;
  name: string;
  phone?: string;
  roleIds: string[];
  sendInvite?: boolean;
}

export interface UpdateUserDTO {
  name?: string;
  phone?: string;
  avatar?: string;
  isActive?: boolean;
  roleIds?: string[];
}

export interface CreateRoleDTO {
  code: string;
  name: string;
  description?: string;
  type: RoleType;
  level: number;
  parentId?: string;
  permissionIds: string[];
}

export interface UpdateRoleDTO {
  name?: string;
  description?: string;
  isActive?: boolean;
  permissionIds?: string[];
}

export interface CreatePermissionDTO {
  code: string;
  name: string;
  description?: string;
  module: string;
  action: PermissionAction;
  resource: string;
  scope: PermissionScope;
}

export interface AssignRoleDTO {
  userId: string;
  roleId: string;
  isPrimary?: boolean;
  expiresAt?: Date;
}

export interface GrantPermissionDTO {
  roleId: string;
  permissionId: string;
  conditions?: Record<string, unknown>;
}
