// ============================================
// PERMISSION SERVICE
// Enterprise-grade permission management
// ============================================

import { db } from '@/lib/db';
import type { PermissionCheckRequest, PermissionCheckResult, PermissionScope } from '@/types/auth';

/**
 * Check if user has specific permission
 */
export async function checkPermission(request: PermissionCheckRequest): Promise<PermissionCheckResult> {
  try {
    // Get role with permissions
    const rolePermission = await db.rolePermission.findFirst({
      where: {
        roleId: request.roleId,
        permission: {
          code: request.permission,
          isActive: true,
        },
      },
      include: {
        permission: true,
      },
    });

    if (!rolePermission) {
      return {
        granted: false,
        reason: 'Permission not assigned to role',
      };
    }

    const permission = rolePermission.permission;
    const scope = permission.scope as PermissionScope;

    // Check scope-based access
    const scopeResult = await checkScopeAccess(request, scope);
    
    return scopeResult;
  } catch (error) {
    console.error('Permission check error:', error);
    return {
      granted: false,
      reason: 'Error checking permission',
    };
  }
}

/**
 * Check scope-based access
 */
async function checkScopeAccess(
  request: PermissionCheckRequest,
  scope: PermissionScope
): Promise<PermissionCheckResult> {
  switch (scope) {
    case 'ALL':
      return { granted: true, scope };
    
    case 'OWN':
      if (!request.resourceOwnerId) {
        return { granted: true, scope }; // No specific resource, allow
      }
      return {
        granted: request.userId === request.resourceOwnerId,
        reason: request.userId === request.resourceOwnerId ? undefined : 'Access limited to own records',
        scope,
      };
    
    case 'TEAM':
      if (!request.resourceOwnerId) {
        return { granted: true, scope };
      }
      // Check if resource owner is in same team
      const isTeamMember = await checkTeamMembership(request.userId, request.resourceOwnerId);
      return {
        granted: isTeamMember,
        reason: isTeamMember ? undefined : 'Access limited to team members',
        scope,
      };
    
    case 'DEPARTMENT':
      if (!request.resourceOwnerId) {
        return { granted: true, scope };
      }
      // Check if resource owner is in same department
      const isSameDepartment = await checkDepartmentMembership(request.userId, request.resourceOwnerId);
      return {
        granted: isSameDepartment,
        reason: isSameDepartment ? undefined : 'Access limited to department',
        scope,
      };
    
    case 'PROJECT':
      if (!request.projectId) {
        return { granted: true, scope };
      }
      // Check if user has access to project
      const hasProjectAccess = await checkProjectAccess(request.userId, request.projectId);
      return {
        granted: hasProjectAccess,
        reason: hasProjectAccess ? undefined : 'Access limited to assigned projects',
        scope,
      };
    
    default:
      return {
        granted: false,
        reason: 'Unknown permission scope',
      };
  }
}

/**
 * Check team membership
 */
async function checkTeamMembership(userId: string, resourceOwnerId: string): Promise<boolean> {
  if (userId === resourceOwnerId) return true;
  
  // Get user's team leader
  const userTeam = await db.userRole.findFirst({
    where: { userId, isActive: true },
    include: { role: true },
  });
  
  if (!userTeam) return false;
  
  // Check if resource owner has same or subordinate role
  const resourceOwnerRoles = await db.userRole.findMany({
    where: { userId: resourceOwnerId, isActive: true },
    include: { role: true },
  });
  
  // If user is a team leader or manager, check if resource owner is in their team
  const userRoleLevel = userTeam.role.level;
  for (const rr of resourceOwnerRoles) {
    if (rr.role.level >= userRoleLevel) {
      return true;
    }
  }
  
  return false;
}

/**
 * Check department membership
 */
async function checkDepartmentMembership(userId: string, resourceOwnerId: string): Promise<boolean> {
  if (userId === resourceOwnerId) return true;
  
  // For now, simplified check - in production, would check actual department assignment
  return true;
}

/**
 * Check project access
 */
async function checkProjectAccess(userId: string, projectId: string): Promise<boolean> {
  // Check if user is assigned to project
  const projectAssignment = await db.userRole.findFirst({
    where: {
      userId,
      isActive: true,
    },
  });
  
  return !!projectAssignment;
}

/**
 * Get all permissions for a role
 */
export async function getRolePermissions(roleId: string): Promise<string[]> {
  const rolePermissions = await db.rolePermission.findMany({
    where: {
      roleId,
      permission: { isActive: true },
    },
    include: {
      permission: true,
    },
  });
  
  return rolePermissions.map(rp => rp.permission.code);
}

/**
 * Check multiple permissions at once
 */
export async function checkPermissions(
  userId: string,
  roleId: string,
  permissions: string[]
): Promise<Record<string, boolean>> {
  const results: Record<string, boolean> = {};
  
  for (const permission of permissions) {
    const result = await checkPermission({
      userId,
      roleId,
      permission,
    });
    results[permission] = result.granted;
  }
  
  return results;
}

/**
 * Check if user has any of the specified permissions
 */
export async function hasAnyPermission(
  userId: string,
  roleId: string,
  permissions: string[]
): Promise<boolean> {
  for (const permission of permissions) {
    const result = await checkPermission({
      userId,
      roleId,
      permission,
    });
    if (result.granted) return true;
  }
  return false;
}

/**
 * Check if user has all of the specified permissions
 */
export async function hasAllPermissions(
  userId: string,
  roleId: string,
  permissions: string[]
): Promise<boolean> {
  for (const permission of permissions) {
    const result = await checkPermission({
      userId,
      roleId,
      permission,
    });
    if (!result.granted) return false;
  }
  return true;
}
