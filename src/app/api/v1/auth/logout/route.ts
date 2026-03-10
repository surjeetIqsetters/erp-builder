// ============================================
// AUTH API ROUTES - LOGOUT
// Enterprise-grade session termination
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAccessToken, extractBearerToken, hashToken } from '@/lib/auth/jwt';
import { logAuthEvent } from '@/lib/audit/service';

export async function POST(request: NextRequest) {
  try {
    // Get access token
    const authHeader = request.headers.get('authorization');
    const accessToken = extractBearerToken(authHeader);
    
    if (accessToken) {
      const payload = verifyAccessToken(accessToken);
      
      if (payload) {
        // Invalidate session
        await db.session.updateMany({
          where: {
            id: payload.sessionId,
            userId: payload.userId,
          },
          data: {
            expiresAt: new Date(), // Expire immediately
          },
        });
        
        // Revoke all refresh tokens for this session
        await db.refreshToken.updateMany({
          where: { userId: payload.userId },
          data: {
            isRevoked: true,
            revokedAt: new Date(),
            revokedReason: 'User logout',
          },
        });
        
        // Log logout event
        await logAuthEvent('logout', {
          userId: payload.userId,
          sessionId: payload.sessionId,
        });
      }
    }
    
    // Accept logout from all sessions option
    const body = await request.json().catch(() => ({}));
    
    if (body.allSessions) {
      // Get user from token and invalidate all sessions
      const payload = accessToken ? verifyAccessToken(accessToken) : null;
      
      if (payload) {
        await db.session.deleteMany({
          where: { userId: payload.userId },
        });
        
        await db.refreshToken.updateMany({
          where: { userId: payload.userId },
          data: {
            isRevoked: true,
            revokedAt: new Date(),
            revokedReason: 'Logout all sessions',
          },
        });
      }
    }
    
    return NextResponse.json({
      success: true,
      message: 'Logged out successfully',
    }, { status: 200 });
    
  } catch (error) {
    console.error('Logout error:', error);
    
    // Still return success even if there's an error
    return NextResponse.json({
      success: true,
      message: 'Logged out',
    }, { status: 200 });
  }
}
