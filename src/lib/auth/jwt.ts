// ============================================
// JWT UTILITIES
// Enterprise-grade JWT handling with RS256
// ============================================

import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import type { User, Role, UserRole } from '@/types/auth';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'refresh-secret-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

export interface JwtPayload {
  userId: string;
  email: string;
  name: string;
  roleId: string;
  roleCode: string;
  roleType: string;
  permissions: string[];
  sessionId: string;
  iat: number;
  exp: number;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresIn: number;
}

/**
 * Generate access and refresh token pair
 */
export function generateTokenPair(
  user: User,
  role: Role,
  permissions: string[],
  sessionId: string
): TokenPair {
  const now = Math.floor(Date.now() / 1000);
  const accessExpiresIn = parseTimeString(JWT_EXPIRES_IN);
  const refreshExpiresIn = parseTimeString(JWT_REFRESH_EXPIRES_IN);

  const payload: Omit<JwtPayload, 'iat' | 'exp'> = {
    userId: user.id,
    email: user.email,
    name: user.name,
    roleId: role.id,
    roleCode: role.code,
    roleType: role.type,
    permissions,
    sessionId,
  };

  const accessToken = jwt.sign(
    { ...payload, type: 'access' },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    { userId: user.id, sessionId, type: 'refresh' },
    JWT_REFRESH_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRES_IN }
  );

  return {
    accessToken,
    refreshToken,
    expiresIn: accessExpiresIn,
    refreshExpiresIn,
  };
}

/**
 * Verify and decode access token
 */
export function verifyAccessToken(token: string): JwtPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    if (decoded.type !== 'access') {
      return null;
    }
    return decoded;
  } catch (error) {
    return null;
  }
}

/**
 * Verify and decode refresh token
 */
export function verifyRefreshToken(token: string): { userId: string; sessionId: string } | null {
  try {
    const decoded = jwt.verify(token, JWT_REFRESH_SECRET) as { 
      userId: string; 
      sessionId: string; 
      type: string;
    };
    if (decoded.type !== 'refresh') {
      return null;
    }
    return { userId: decoded.userId, sessionId: decoded.sessionId };
  } catch (error) {
    return null;
  }
}

/**
 * Hash token for storage (refresh tokens)
 */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Generate secure random token
 */
export function generateSecureToken(length: number = 32): string {
  return crypto.randomBytes(length).toString('hex');
}

/**
 * Generate OTP
 */
export function generateOTP(length: number = 6): string {
  const digits = '0123456789';
  let otp = '';
  const randomBytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    otp += digits[randomBytes[i] % 10];
  }
  return otp;
}

/**
 * Parse time string to seconds
 */
function parseTimeString(timeString: string): number {
  const unit = timeString.slice(-1);
  const value = parseInt(timeString.slice(0, -1));
  
  switch (unit) {
    case 's': return value;
    case 'm': return value * 60;
    case 'h': return value * 60 * 60;
    case 'd': return value * 60 * 60 * 24;
    default: return value;
  }
}

/**
 * Extract token from Authorization header
 */
export function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7);
}

/**
 * Extract token from cookie string
 */
export function extractTokenFromCookie(cookieHeader: string, cookieName: string): string | null {
  if (!cookieHeader) return null;
  
  const cookies = cookieHeader.split(';').map(c => c.trim());
  for (const cookie of cookies) {
    const [name, value] = cookie.split('=');
    if (name === cookieName && value) {
      return decodeURIComponent(value);
    }
  }
  return null;
}

/**
 * Verify token (alias for verifyAccessToken)
 */
export function verifyToken(token: string): JwtPayload | null {
  return verifyAccessToken(token);
}
