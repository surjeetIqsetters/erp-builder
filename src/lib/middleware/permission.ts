// ============================================
// PERMISSION MIDDLEWARE
// Enterprise-grade RBAC enforcement
// ============================================

import { NextResponse } from 'next/server';
import type { AuthenticatedRequest } from './auth';
import { checkPermission } from '@/lib/permissions/service';

/**
 * Permission requirement options
 */
export interface PermissionOptions {
  // Single permission or array (user needs ANY of them)
  permissions?: string | string[];
  // User needs ALL permissions
  allPermissions?: string[];
  // Specific roles allowed
  roles?: string[];
  // Check function for custom logic
  customCheck?: (req: AuthenticatedRequest) => Promise<boolean>;
  // Resource owner check
  checkOwnership?: boolean;
  // Get owner ID from params
  getResourceOwnerId?: (req: AuthenticatedRequest) => Promise<string | undefined>;
}

/**
 * Permission middleware
 * Enforces role-based access control
 */
export function withPermission(
  options: PermissionOptions
): (request: AuthenticatedRequest, handler: (req: AuthenticatedRequest) => Promise<NextResponse>) => Promise<NextResponse> {
  return async (request: AuthenticatedRequest, handler: (req: AuthenticatedRequest) => Promise<NextResponse>) => {
    const user = request.user;
    
    if (!user) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Authentication required',
          code: 'AUTH_REQUIRED'
        },
        { status: 401 }
      );
    }
    
    // Check role restrictions
    if (options.roles && options.roles.length > 0) {
      if (!options.roles.includes(user.roleCode)) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Insufficient role privileges',
            code: 'ROLE_DENIED',
            requiredRoles: options.roles
          },
          { status: 403 }
        );
      }
    }
    
    // Check single permission
    if (options.permissions) {
      const permissionsToCheck = Array.isArray(options.permissions) 
        ? options.permissions 
        : [options.permissions];
      
      let hasPermission = false;
      
      for (const permission of permissionsToCheck) {
        // Check if user's token includes this permission
        if (user.permissions.includes(permission)) {
          hasPermission = true;
          break;
        }
        
        // Double-check with database
        const result = await checkPermission({
          userId: user.id,
          roleId: user.roleId,
          permission,
        });
        
        if (result.granted) {
          hasPermission = true;
          break;
        }
      }
      
      if (!hasPermission) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Permission denied',
            code: 'PERMISSION_DENIED',
            requiredPermissions: permissionsToCheck
          },
          { status: 403 }
        );
      }
    }
    
    // Check all permissions required
    if (options.allPermissions && options.allPermissions.length > 0) {
      for (const permission of options.allPermissions) {
        if (!user.permissions.includes(permission)) {
          const result = await checkPermission({
            userId: user.id,
            roleId: user.roleId,
            permission,
          });
          
          if (!result.granted) {
            return NextResponse.json(
              { 
                success: false, 
                error: `Permission denied: ${permission}`,
                code: 'PERMISSION_DENIED'
              },
              { status: 403 }
            );
          }
        }
      }
    }
    
    // Check ownership if required
    if (options.checkOwnership && options.getResourceOwnerId) {
      const resourceOwnerId = await options.getResourceOwnerId(request);
      
      if (resourceOwnerId && resourceOwnerId !== user.id) {
        // Check if user has team/department level access
        const hasAllAccess = user.permissions.some(p => 
          p.includes('.view_all') || p.includes('.manage_all')
        );
        
        if (!hasAllAccess) {
          return NextResponse.json(
            { 
              success: false, 
              error: 'Access denied to this resource',
              code: 'RESOURCE_ACCESS_DENIED'
            },
            { status: 403 }
          );
        }
      }
    }
    
    // Custom check
    if (options.customCheck) {
      const customResult = await options.customCheck(request);
      
      if (!customResult) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Access denied',
            code: 'CUSTOM_CHECK_FAILED'
          },
          { status: 403 }
        );
      }
    }
    
    return handler(request);
  };
}

/**
 * Common permission sets
 */
export const PERMISSION_SETS = {
  // Lead management
  LEADS_READ: { permissions: ['leads.view_own', 'leads.view_team', 'leads.view_all'] },
  LEADS_WRITE: { permissions: ['leads.create', 'leads.update'] },
  LEADS_MANAGE: { permissions: ['leads.manage_all'] },
  
  // Customer management
  CUSTOMERS_READ: { permissions: ['customers.view_own', 'customers.view_team', 'customers.view_all'] },
  CUSTOMERS_WRITE: { permissions: ['customers.create', 'customers.update'] },
  CUSTOMERS_KYC: { permissions: ['customers.kyc_verify'] },
  
  // Booking management
  BOOKINGS_READ: { permissions: ['bookings.view_own', 'bookings.view_team', 'bookings.view_all'] },
  BOOKINGS_CREATE: { permissions: ['bookings.create'] },
  BOOKINGS_APPROVE: { permissions: ['bookings.approve'] },
  BOOKINGS_CANCEL: { permissions: ['bookings.cancel'] },
  
  // Payment management
  PAYMENTS_READ: { permissions: ['payments.view_team', 'payments.view_all'] },
  PAYMENTS_CREATE: { permissions: ['payments.create'] },
  PAYMENTS_APPROVE: { permissions: ['payments.approve'] },
  PAYMENTS_REFUND: { permissions: ['payments.refund'] },
  
  // Admin
  ADMIN_ACCESS: { roles: ['SUPER_ADMIN', 'MANAGING_DIRECTOR'] },
  USER_MANAGE: { permissions: ['users.create', 'users.update', 'users.delete'] },
  ROLE_MANAGE: { permissions: ['roles.create', 'roles.update', 'roles.delete'] },
} as const;
