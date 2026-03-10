/**
 * ============================================
 * COMPREHENSIVE API MIDDLEWARE
 * ============================================
 * 
 * Unified middleware combining:
 * - Authentication
 * - RBAC Permissions
 * - Rate Limiting
 * - Caching
 * - Audit Logging
 */

import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { verifyAccessToken, extractBearerToken } from '@/lib/auth/jwt';
import { db } from '@/lib/db';
import { RateLimiter, RATE_LIMITS, getRateLimitHeaders, RateLimitResult } from '@/lib/rate-limit';
import { CacheService, CACHE_TTL } from '@/lib/redis';
import { checkPermission } from '@/lib/permissions/service';

// ============================================
// Types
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

export interface AuthenticatedRequest extends NextRequest {
  user: AuthenticatedUser;
}

export interface APIConfig {
  // Authentication
  requireAuth?: boolean;
  
  // Permissions
  permissions?: string | string[];
  requireAll?: boolean;
  roles?: string[];
  
  // Rate limiting
  rateLimit?: keyof typeof RATE_LIMITS;
  customRateLimit?: { requests: number; window: number };
  
  // Caching
  cache?: boolean;
  cacheTTL?: number;
  cacheKey?: string | ((req: NextRequest) => string);
  
  // Audit
  auditLog?: boolean;
  auditModule?: string;
  
  // Ownership
  checkOwnership?: boolean;
  getResourceOwnerId?: (req: NextRequest) => Promise<string | undefined>;
}

export interface APIResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ============================================
// Authentication Helper
// ============================================

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function authenticateRequest(request: NextRequest): Promise<AuthenticatedUser | null> {
  try {
    const authHeader = request.headers.get('authorization');
    const token = extractBearerToken(authHeader);
    
    if (!token) return null;
    
    const payload = verifyAccessToken(token);
    if (!payload) return null;
    
    // Verify session is still active
    const session = await db.session.findUnique({
      where: { tokenHash: hashToken(token) },
    });
    
    if (!session || session.expiresAt < new Date()) return null;
    
    // Update session activity
    await db.session.update({
      where: { id: session.id },
      data: { lastActivityAt: new Date() },
    });
    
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
  } catch {
    return null;
  }
}

// ============================================
// Permission Checker
// ============================================

async function checkUserPermissions(
  user: AuthenticatedUser,
  config: APIConfig
): Promise<{ granted: boolean; reason?: string }> {
  // Check role restrictions
  if (config.roles && config.roles.length > 0) {
    if (!config.roles.includes(user.roleCode)) {
      return { granted: false, reason: 'Insufficient role privileges' };
    }
  }
  
  // Check permissions
  if (config.permissions) {
    const permissionsToCheck = Array.isArray(config.permissions)
      ? config.permissions
      : [config.permissions];
    
    if (config.requireAll) {
      // User needs ALL permissions
      for (const permission of permissionsToCheck) {
        const hasPermission = user.permissions.includes(permission) ||
          (await checkPermission({
            userId: user.id,
            roleId: user.roleId,
            permission,
          })).granted;
        
        if (!hasPermission) {
          return { granted: false, reason: `Missing permission: ${permission}` };
        }
      }
    } else {
      // User needs ANY permission
      let hasAnyPermission = false;
      for (const permission of permissionsToCheck) {
        const hasPermission = user.permissions.includes(permission) ||
          (await checkPermission({
            userId: user.id,
            roleId: user.roleId,
            permission,
          })).granted;
        
        if (hasPermission) {
          hasAnyPermission = true;
          break;
        }
      }
      
      if (!hasAnyPermission) {
        return { granted: false, reason: 'Permission denied' };
      }
    }
  }
  
  return { granted: true };
}

// ============================================
// Rate Limit Checker
// ============================================

async function checkRateLimit(
  request: NextRequest,
  user: AuthenticatedUser | null,
  config: APIConfig
): Promise<RateLimitResult> {
  const identifier = user?.id || request.headers.get('x-forwarded-for') || 'anonymous';
  const endpoint = new URL(request.url).pathname;
  const key = `${identifier}:${endpoint}:${request.method}`;
  
  const limitConfig = config.customRateLimit || 
    (config.rateLimit ? RATE_LIMITS[config.rateLimit] : RATE_LIMITS.API_STANDARD);
  
  return RateLimiter.checkLimit(key, limitConfig);
}

// ============================================
// Audit Logger
// ============================================

async function logAudit(
  request: NextRequest,
  user: AuthenticatedUser | null,
  config: APIConfig,
  statusCode: number,
  duration: number
): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        userId: user?.id,
        sessionId: user?.sessionId,
        action: `${request.method} ${new URL(request.url).pathname}`,
        module: config.auditModule || 'api',
        entityType: 'API',
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
        userAgent: request.headers.get('user-agent'),
        requestMethod: request.method,
        requestPath: new URL(request.url).pathname,
        statusCode,
        duration,
      },
    });
  } catch (error) {
    console.error('Audit log error:', error);
  }
}

// ============================================
// Main API Middleware Factory
// ============================================

export function withAPI<T = unknown>(config: APIConfig = {}) {
  return function (
    handler: (req: AuthenticatedRequest) => Promise<NextResponse<APIResponse<T>>>
  ) {
    return async (request: NextRequest): Promise<NextResponse<APIResponse<T>>> => {
      const startTime = Date.now();
      let user: AuthenticatedUser | null = null;
      
      try {
        // 1. Authentication
        if (config.requireAuth !== false) {
          user = await authenticateRequest(request);
          
          if (!user) {
            return NextResponse.json(
              { success: false, error: 'Authentication required', code: 'AUTH_REQUIRED' },
              { status: 401 }
            );
          }
        } else {
          user = await authenticateRequest(request);
        }
        
        // 2. Rate Limiting
        const rateLimitResult = await checkRateLimit(request, user, config);
        
        if (!rateLimitResult.allowed) {
          return NextResponse.json(
            { 
              success: false, 
              error: 'Too many requests', 
              code: 'RATE_LIMITED',
              retryAfter: rateLimitResult.retryAfter,
            },
            { 
              status: 429,
              headers: getRateLimitHeaders(rateLimitResult),
            }
          );
        }
        
        // 3. Permission Check
        if (user && (config.permissions || config.roles)) {
          const permCheck = await checkUserPermissions(user, config);
          
          if (!permCheck.granted) {
            return NextResponse.json(
              { 
                success: false, 
                error: permCheck.reason || 'Permission denied',
                code: 'PERMISSION_DENIED',
              },
              { status: 403 }
            );
          }
        }
        
        // 4. Caching (for GET requests)
        if (config.cache && request.method === 'GET') {
          const cacheKey = typeof config.cacheKey === 'function'
            ? config.cacheKey(request)
            : config.cacheKey || `api:${new URL(request.url).pathname}:${request.url}`;
          
          const cached = await CacheService.get<APIResponse<T>>(cacheKey);
          if (cached) {
            return NextResponse.json(cached, {
              headers: {
                ...getRateLimitHeaders(rateLimitResult),
                'X-Cache': 'HIT',
              },
            });
          }
        }
        
        // 5. Execute Handler
        const authenticatedRequest = request as AuthenticatedRequest;
        if (user) {
          authenticatedRequest.user = user;
        }
        
        const response = await handler(authenticatedRequest);
        
        // 6. Cache Response (for successful GET)
        if (config.cache && request.method === 'GET' && response.status === 200) {
          const cacheKey = typeof config.cacheKey === 'function'
            ? config.cacheKey(request)
            : config.cacheKey || `api:${new URL(request.url).pathname}:${request.url}`;
          
          const responseBody = await response.clone().json();
          await CacheService.set(cacheKey, responseBody, config.cacheTTL || CACHE_TTL.MEDIUM);
        }
        
        // 7. Audit Log
        if (config.auditLog) {
          const duration = Date.now() - startTime;
          await logAudit(request, user, config, response.status, duration);
        }
        
        // Add rate limit headers to response
        const headers = getRateLimitHeaders(rateLimitResult);
        Object.entries(headers).forEach(([key, value]) => {
          response.headers.set(key, value);
        });
        
        return response;
        
      } catch (error) {
        console.error('API middleware error:', error);
        const duration = Date.now() - startTime;
        
        if (config.auditLog) {
          await logAudit(request, user, config, 500, duration);
        }
        
        return NextResponse.json(
          { success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' },
          { status: 500 }
        );
      }
    };
  };
}

// ============================================
// Convenience Wrappers
// ============================================

export const withAuth = <T = unknown>() => withAPI<T>({ requireAuth: true });

export const withPermission = <T = unknown>(permissions: string | string[], requireAll = false) =>
  withAPI<T>({ requireAuth: true, permissions, requireAll });

export const withRole = <T = unknown>(roles: string[]) =>
  withAPI<T>({ requireAuth: true, roles });

export const withRateLimit = <T = unknown>(rateLimit: keyof typeof RATE_LIMITS) =>
  withAPI<T>({ rateLimit });

export const withCache = <T = unknown>(ttl = CACHE_TTL.MEDIUM) =>
  withAPI<T>({ cache: true, cacheTTL: ttl });

export const withAudit = <T = unknown>(module: string) =>
  withAPI<T>({ auditLog: true, auditModule: module });

// ============================================
// Full Configuration Presets
// ============================================

export const API_PRESETS = {
  // Public endpoints (no auth required)
  PUBLIC: {
    requireAuth: false,
    rateLimit: 'API_STANDARD' as const,
    cache: true,
    cacheTTL: CACHE_TTL.SHORT,
  },
  
  // Standard authenticated endpoint
  AUTHENTICATED: {
    requireAuth: true,
    rateLimit: 'API_STANDARD' as const,
    auditLog: true,
  },
  
  // Read operations (cached)
  READ: {
    requireAuth: true,
    rateLimit: 'READ' as const,
    cache: true,
    cacheTTL: CACHE_TTL.MEDIUM,
    auditLog: true,
  },
  
  // Write operations (no cache, stricter rate limit)
  WRITE: {
    requireAuth: true,
    rateLimit: 'WRITE' as const,
    cache: false,
    auditLog: true,
  },
  
  // Delete operations (strictest rate limit)
  DELETE: {
    requireAuth: true,
    rateLimit: 'DELETE' as const,
    cache: false,
    auditLog: true,
  },
  
  // Admin endpoints
  ADMIN: {
    requireAuth: true,
    roles: ['SUPER_ADMIN', 'MANAGING_DIRECTOR'],
    rateLimit: 'API_STANDARD' as const,
    auditLog: true,
  },
  
  // Export operations (expensive)
  EXPORT: {
    requireAuth: true,
    rateLimit: 'EXPORT' as const,
    auditLog: true,
  },
} as const;

export default withAPI;
