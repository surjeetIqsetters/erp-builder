// ============================================
// AUTHENTICATION MIDDLEWARE
// Enterprise-grade request authentication
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { verifyAccessToken, extractBearerToken } from '@/lib/auth/jwt';
import { db } from '@/lib/db';

export interface AuthenticatedRequest extends NextRequest {
  user: {
    id: string;
    email: string;
    name: string;
    roleId: string;
    roleCode: string;
    roleType: string;
    permissions: string[];
    sessionId: string;
  };
}

/**
 * Hash token for lookup
 */
function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Authentication middleware
 * Verifies JWT token and attaches user to request
 */
export async function withAuth(
  request: NextRequest,
  handler: (req: AuthenticatedRequest) => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    // Extract token
    const authHeader = request.headers.get('authorization');
    const token = extractBearerToken(authHeader);
    
    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    // Verify token
    const payload = verifyAccessToken(token);
    
    if (!payload) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired token' },
        { status: 401 }
      );
    }
    
    // Verify session is still active
    const session = await db.session.findUnique({
      where: { tokenHash: hashToken(token) },
    });
    
    if (!session || session.expiresAt < new Date()) {
      return NextResponse.json(
        { success: false, error: 'Session expired' },
        { status: 401 }
      );
    }
    
    // Update session activity
    await db.session.update({
      where: { id: session.id },
      data: { lastActivityAt: new Date() },
    });
    
    // Attach user to request
    const authenticatedRequest = request as AuthenticatedRequest;
    authenticatedRequest.user = {
      id: payload.userId,
      email: payload.email,
      name: payload.name,
      roleId: payload.roleId,
      roleCode: payload.roleCode,
      roleType: payload.roleType,
      permissions: payload.permissions,
      sessionId: payload.sessionId,
    };
    
    return handler(authenticatedRequest);
  } catch (error) {
    console.error('Auth middleware error:', error);
    return NextResponse.json(
      { success: false, error: 'Authentication failed' },
      { status: 401 }
    );
  }
}

/**
 * Optional authentication middleware
 * Attaches user if token present, but doesn't require it
 */
export async function withOptionalAuth(
  request: NextRequest,
  handler: (req: AuthenticatedRequest) => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    const authHeader = request.headers.get('authorization');
    const token = extractBearerToken(authHeader);
    
    if (token) {
      const payload = verifyAccessToken(token);
      
      if (payload) {
        const authenticatedRequest = request as AuthenticatedRequest;
        authenticatedRequest.user = {
          id: payload.userId,
          email: payload.email,
          name: payload.name,
          roleId: payload.roleId,
          roleCode: payload.roleCode,
          roleType: payload.roleType,
          permissions: payload.permissions,
          sessionId: payload.sessionId,
        };
        return handler(authenticatedRequest);
      }
    }
    
    return handler(request as AuthenticatedRequest);
  } catch {
    return handler(request as AuthenticatedRequest);
  }
}
