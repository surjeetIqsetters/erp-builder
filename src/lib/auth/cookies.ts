/**
 * ============================================
 * AUTH COOKIE HELPER
 * ============================================
 * 
 * Server-side utility for reading auth tokens from HttpOnly cookies.
 * Use this in API routes to authenticate requests.
 */

import { NextRequest } from 'next/server';
import { verifyAccessToken, extractBearerToken } from '@/lib/auth/jwt';
import { db } from '@/lib/db';
import { TokenPayload, RequestContext, Result } from '@/lib/shared/interfaces';
import { Errors, ErrorCodes } from '@/lib/shared/errors';
import crypto from 'crypto';

// ============================================
// Cookie Names
// ============================================

export const AUTH_COOKIES = {
  accessToken: 'erp_access_token',
  refreshToken: 'erp_refresh_token',
} as const;

// ============================================
// Token Extraction
// ============================================

/**
 * Get access token from request (cookie or header)
 */
export function getAccessToken(request: NextRequest): string | null {
  // Try cookie first (preferred)
  const cookieToken = request.cookies.get(AUTH_COOKIES.accessToken)?.value;
  if (cookieToken) return cookieToken;
  
  // Fallback to Authorization header for API clients
  const authHeader = request.headers.get('authorization');
  return extractBearerToken(authHeader);
}

/**
 * Get refresh token from request (cookie only)
 */
export function getRefreshToken(request: NextRequest): string | null {
  return request.cookies.get(AUTH_COOKIES.refreshToken)?.value || null;
}

/**
 * Hash token for database lookup
 */
function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// ============================================
// Authentication
// ============================================

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  roleId: string;
  roleCode: string;
  roleType: string;
  permissions: string[];
  sessionId: string;
}

/**
 * Authenticate request and get user context
 */
export async function authenticateRequest(
  request: NextRequest
): Promise<Result<AuthenticatedUser>> {
  try {
    const token = getAccessToken(request);
    
    if (!token) {
      return {
        success: false,
        error: Errors.authRequired(),
      };
    }
    
    // Verify token
    const payload = verifyAccessToken(token);
    
    if (!payload) {
      return {
        success: false,
        error: Errors.tokenExpired(),
      };
    }
    
    // Verify session is still active
    const session = await db.session.findUnique({
      where: {
        id: payload.sessionId,
        tokenHash: hashToken(token),
      },
    });
    
    if (!session || session.expiresAt < new Date()) {
      return {
        success: false,
        error: Errors.sessionExpired(),
      };
    }
    
    // Update session activity
    await db.session.update({
      where: { id: session.id },
      data: { lastActivityAt: new Date() },
    }).catch(() => {});
    
    return {
      success: true,
      data: {
        id: payload.userId,
        email: payload.email,
        name: payload.name,
        roleId: payload.roleId,
        roleCode: payload.roleCode,
        roleType: payload.roleType,
        permissions: payload.permissions,
        sessionId: payload.sessionId,
      },
    };
  } catch (error) {
    console.error('[Auth] Authentication error:', error);
    return {
      success: false,
      error: Errors.internal('Authentication failed'),
    };
  }
}

/**
 * Get request context for logging and auditing
 */
export function getRequestContext(
  request: NextRequest,
  user?: AuthenticatedUser
): RequestContext {
  return {
    userId: user?.id,
    userRole: user?.roleCode,
    sessionId: user?.sessionId,
    ipAddress: request.headers.get('x-forwarded-for')?.split(',')[0] ||
               request.headers.get('x-real-ip') ||
               undefined,
    userAgent: request.headers.get('user-agent') || undefined,
  };
}

// ============================================
// Authentication Middleware Helper
// ============================================

/**
 * Require authentication - throws error if not authenticated
 * Use in API routes that require auth
 */
export async function requireAuth(
  request: NextRequest
): Promise<AuthenticatedUser> {
  const result = await authenticateRequest(request);
  
  if (!result.success) {
    throw result.error;
  }
  
  return result.data;
}

/**
 * Optional authentication - returns user if authenticated, null otherwise
 * Use in API routes that work with or without auth
 */
export async function optionalAuth(
  request: NextRequest
): Promise<AuthenticatedUser | null> {
  const result = await authenticateRequest(request);
  return result.success ? result.data : null;
}

// ============================================
// Permission Checking
// ============================================

/**
 * Check if user has a specific permission
 */
export function hasPermission(user: AuthenticatedUser, permission: string): boolean {
  return user.permissions.includes(permission);
}

/**
 * Check if user has any of the specified permissions
 */
export function hasAnyPermission(user: AuthenticatedUser, permissions: string[]): boolean {
  return permissions.some(p => user.permissions.includes(p));
}

/**
 * Check if user has all of the specified permissions
 */
export function hasAllPermissions(user: AuthenticatedUser, permissions: string[]): boolean {
  return permissions.every(p => user.permissions.includes(p));
}

/**
 * Check if user has a specific role
 */
export function hasRole(user: AuthenticatedUser, roleCode: string): boolean {
  return user.roleCode === roleCode;
}

/**
 * Check if user has any of the specified roles
 */
export function hasAnyRole(user: AuthenticatedUser, roleCodes: string[]): boolean {
  return roleCodes.includes(user.roleCode);
}

// ============================================
// Cookie Management
// ============================================

import { NextResponse } from 'next/server';

const COOKIE_CONFIG = {
  accessToken: {
    name: AUTH_COOKIES.accessToken,
    maxAge: 15 * 60, // 15 minutes
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  },
  refreshToken: {
    name: AUTH_COOKIES.refreshToken,
    maxAge: 7 * 24 * 60 * 60, // 7 days
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  },
};

/**
 * Set auth cookies on response
 */
export function setAuthCookies(
  response: NextResponse,
  accessToken: string,
  refreshToken: string,
  rememberMe: boolean = false
): void {
  response.cookies.set({
    name: COOKIE_CONFIG.accessToken.name,
    value: accessToken,
    maxAge: rememberMe ? COOKIE_CONFIG.accessToken.maxAge * 4 : COOKIE_CONFIG.accessToken.maxAge,
    httpOnly: COOKIE_CONFIG.accessToken.httpOnly,
    secure: COOKIE_CONFIG.accessToken.secure,
    sameSite: COOKIE_CONFIG.accessToken.sameSite,
    path: COOKIE_CONFIG.accessToken.path,
  });
  
  response.cookies.set({
    name: COOKIE_CONFIG.refreshToken.name,
    value: refreshToken,
    maxAge: rememberMe ? COOKIE_CONFIG.refreshToken.maxAge * 4 : COOKIE_CONFIG.refreshToken.maxAge,
    httpOnly: COOKIE_CONFIG.refreshToken.httpOnly,
    secure: COOKIE_CONFIG.refreshToken.secure,
    sameSite: COOKIE_CONFIG.refreshToken.sameSite,
    path: COOKIE_CONFIG.refreshToken.path,
  });
}

/**
 * Clear auth cookies on response (logout)
 */
export function clearAuthCookies(response: NextResponse): void {
  response.cookies.delete(AUTH_COOKIES.accessToken);
  response.cookies.delete(AUTH_COOKIES.refreshToken);
}
