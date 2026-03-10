// ============================================
// ROLE-BASED ACCESS CONTROL HOOK
// Uses comprehensive role configuration
// ============================================

import { useMemo } from 'react';
import { 
  ALL_ROLES, 
  hasPermission as checkPermission, 
  type RoleDefinition
} from '@/config/roles';

// ============================================
// TYPES
// ============================================

export interface RoleAccessResult {
  // Permission checks
  canAccessPage: (pageId: string) => boolean;
  canPerformAction: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasAllPermissions: (permissions: string[]) => boolean;
  
  // Navigation helpers
  getPrimaryPages: () => string[];
  getSecondaryPages: () => string[];
  getHiddenPages: () => string[];
  
  // Filter helpers for arrays
  filteredPages: <T extends { id: string }>(pages: T[]) => T[];
  filteredDashboards: <T extends { id: string }>(dashboards: T[]) => T[];
  
  // Role info
  role: RoleDefinition | undefined;
  roleCode: string;
  roleLevel: number;
  roleType: string;
  department: string;
  
  // Role category checks
  isInternal: boolean;
  isPartner: boolean;
  isCustomer: boolean;
  
  // Authority checks
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isManager: boolean;
  isExecutive: boolean;
  
  // Department checks
  isSales: boolean;
  isFinance: boolean;
  isLegal: boolean;
  isConstruction: boolean;
  
  // Relationships
  managedRoles: string[];
  reportsTo: string | undefined;
  collaboratesWith: string[];
  
  // User flow
  defaultLandingPage: string;
  onboardingPages: string[];
}

// ============================================
// HOOK
// ============================================

export function useRoleAccess(
  roleCode: string | undefined,
  userPermissions: string[] = []
): RoleAccessResult {
  const role = roleCode ? ALL_ROLES[roleCode] : undefined;
  
  // Basic role info from the role definition
  const roleLevel = role?.level || 99;
  const roleType = role?.category || '';
  const department = role?.department || '';
  
  // Role category checks
  const isInternal = roleType === 'INTERNAL';
  const isPartner = roleType === 'EXTERNAL_PARTNER';
  const isCustomer = roleType === 'CUSTOMER';
  
  // Authority checks
  const isSuperAdmin = roleCode === 'SUPER_ADMIN';
  const isAdmin = isSuperAdmin || roleCode === 'ADMIN' || roleCode === 'CRM_ADMIN';
  const isManager = roleLevel <= 4;
  const isExecutive = roleLevel <= 2;
  
  // Department checks
  const isSales = department === 'SALES';
  const isFinance = department === 'FINANCE';
  const isLegal = department === 'LEGAL';
  const isConstruction = department === 'CONSTRUCTION';
  
  // Relationships
  const managedRoles = role?.relationships.manages || [];
  const reportsTo = role?.relationships.reportsTo;
  const collaboratesWith = role?.relationships.collaboratesWith || [];
  
  // User flow
  const defaultLandingPage = role?.userFlow.defaultLandingPage || 'dashboard';
  const onboardingPages = role?.userFlow.onboardingPages || [];
  
  // ==========================================
  // PERMISSION CHECKS
  // ==========================================
  
  const canPerformAction = useMemo(() => {
    return (permission: string): boolean => {
      if (isSuperAdmin) return true;
      return userPermissions.includes(permission);
    };
  }, [userPermissions, isSuperAdmin]);
  
  const hasAnyPermission = useMemo(() => {
    return (permissions: string[]): boolean => {
      if (isSuperAdmin) return true;
      return permissions.some(p => userPermissions.includes(p));
    };
  }, [userPermissions, isSuperAdmin]);
  
  const hasAllPermissions = useMemo(() => {
    return (permissions: string[]): boolean => {
      if (isSuperAdmin) return true;
      return permissions.every(p => userPermissions.includes(p));
    };
  }, [userPermissions, isSuperAdmin]);
  
  // ==========================================
  // PAGE ACCESS
  // ==========================================
  
  const canAccessPage = useMemo(() => {
    return (pageId: string): boolean => {
      if (!role) return true; // Default allow if no role configured
      if (isSuperAdmin) return true;
      
      // Check if page is in hidden pages
      if (role.navigation.hiddenPages.includes(pageId)) return false;
      
      // Check if page is in primary or secondary pages
      if (role.navigation.primaryPages.includes(pageId)) return true;
      if (role.navigation.secondaryPages.includes(pageId)) return true;
      
      // Default deny
      return false;
    };
  }, [role, isSuperAdmin]);
  
  // ==========================================
  // FILTER HELPERS
  // ==========================================
  
  const filteredPages = useMemo(() => {
    return <T extends { id: string }>(pages: T[]): T[] => {
      if (!role) return pages; // Return all if no role
      if (isSuperAdmin) return pages;
      return pages.filter(page => canAccessPage(page.id));
    };
  }, [role, isSuperAdmin, canAccessPage]);
  
  const filteredDashboards = useMemo(() => {
    return <T extends { id: string }>(dashboards: T[]): T[] => {
      if (!role) return dashboards; // Return all if no role
      if (isSuperAdmin) return dashboards;
      return dashboards.filter(dashboard => canAccessPage(dashboard.id));
    };
  }, [role, isSuperAdmin, canAccessPage]);
  
  // ==========================================
  // NAVIGATION HELPERS
  // ==========================================
  
  const getPrimaryPages = useMemo(() => {
    return (): string[] => {
      return role?.navigation.primaryPages || [];
    };
  }, [role]);
  
  const getSecondaryPages = useMemo(() => {
    return (): string[] => {
      return role?.navigation.secondaryPages || [];
    };
  }, [role]);
  
  const getHiddenPages = useMemo(() => {
    return (): string[] => {
      return role?.navigation.hiddenPages || [];
    };
  }, [role]);
  
  return {
    // Permission checks
    canAccessPage,
    canPerformAction,
    hasAnyPermission,
    hasAllPermissions,
    
    // Navigation helpers
    getPrimaryPages,
    getSecondaryPages,
    getHiddenPages,
    
    // Filter helpers
    filteredPages,
    filteredDashboards,
    
    // Role info
    role,
    roleCode: roleCode || '',
    roleLevel,
    roleType,
    department,
    
    // Role category checks
    isInternal,
    isPartner,
    isCustomer,
    
    // Authority checks
    isSuperAdmin,
    isAdmin,
    isManager,
    isExecutive,
    
    // Department checks
    isSales,
    isFinance,
    isLegal,
    isConstruction,
    
    // Relationships
    managedRoles,
    reportsTo,
    collaboratesWith,
    
    // User flow
    defaultLandingPage,
    onboardingPages,
  };
}

export default useRoleAccess;
