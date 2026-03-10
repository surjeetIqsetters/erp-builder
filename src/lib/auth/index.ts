// ============================================
// AUTHENTICATION LIBRARY
// Main exports for authentication utilities
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken, extractTokenFromCookie, hashToken } from './jwt';
import { db } from '@/lib/db';

// Re-export from submodules
export * from './jwt';
export * from './cookies';
export * from './password';

// Types
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  roleId: string;
  roleCode: string;
  roleType: string;
  permissions: string[];
  sessionId: string;
}

// Global request context for storing current request
let currentRequest: NextRequest | null = null;

/**
 * Set the current request context (called by middleware)
 */
export function setCurrentRequest(request: NextRequest): void {
  currentRequest = request;
}

/**
 * Get the current authenticated user from request
 * Uses HttpOnly cookies for authentication
 */
export async function getAuthUser(request: NextRequest): Promise<AuthUser | null> {
  try {
    // Get token from cookie
    const cookieHeader = request.headers.get('cookie') || '';
    const token = extractTokenFromCookie(cookieHeader, 'access_token');
    
    if (!token) {
      return null;
    }
    
    // Verify token
    const payload = verifyAccessToken(token);
    
    if (!payload) {
      return null;
    }
    
    // Verify session is still active
    const session = await db.session.findUnique({
      where: { tokenHash: hashToken(token) },
    });
    
    if (!session || session.expiresAt < new Date()) {
      return null;
    }
    
    return {
      id: payload.userId,
      email: payload.email,
      name: payload.name,
      roleId: payload.roleId,
      roleCode: payload.roleCode,
      roleType: payload.roleType,
      permissions: payload.permissions,
      sessionId: payload.sessionId,
    };
  } catch (error) {
    console.error('getAuthUser error:', error);
    return null;
  }
}

/**
 * Require authentication middleware for API routes
 * Returns the authenticated user or throws an error
 * Can be called with or without request parameter
 */
export async function requireAuth(request?: NextRequest): Promise<AuthUser> {
  // Use provided request or fall back to current context
  const req = request || currentRequest;
  
  if (!req) {
    throw new Error('Authentication required - no request context');
  }
  
  const user = await getAuthUser(req);
  
  if (!user) {
    throw new Error('Authentication required');
  }
  
  // Update session activity
  try {
    await db.session.update({
      where: { id: user.sessionId },
      data: { lastActivityAt: new Date() },
    });
  } catch {
    // Ignore update errors
  }
  
  return user;
}

/**
 * Require specific role for API routes
 */
export async function requireRole(
  request: NextRequest, 
  allowedRoles: string[]
): Promise<AuthUser> {
  const user = await requireAuth(request);
  
  if (!allowedRoles.includes(user.roleCode)) {
    throw new Error('Insufficient permissions');
  }
  
  return user;
}

/**
 * Require specific permission for API routes
 */
export async function requirePermission(
  request: NextRequest,
  permission: string
): Promise<AuthUser> {
  const user = await requireAuth(request);
  
  // Check if user has wildcard permission (all permissions)
  if (user.permissions.includes('*')) {
    return user;
  }
  
  if (!user.permissions.includes(permission)) {
    throw new Error('Insufficient permissions');
  }
  
  return user;
}

/**
 * Create unauthorized response
 */
export function unauthorizedResponse(message: string = 'Authentication required'): NextResponse {
  return NextResponse.json(
    { success: false, error: message },
    { status: 401 }
  );
}

/**
 * Create forbidden response
 */
export function forbiddenResponse(message: string = 'Insufficient permissions'): NextResponse {
  return NextResponse.json(
    { success: false, error: message },
    { status: 403 }
  );
}
