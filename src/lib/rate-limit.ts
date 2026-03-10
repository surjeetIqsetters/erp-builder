/**
 * ============================================
 * RATE LIMITING SERVICE
 * ============================================
 * 
 * Redis-based rate limiting for API protection
 * Supports multiple strategies and user-based limits
 */

import { redis } from './redis';

// Rate limit configurations
export const RATE_LIMITS = {
  // Authentication endpoints - stricter limits
  AUTH_LOGIN: { requests: 5, window: 60 }, // 5 requests per minute
  AUTH_REGISTER: { requests: 3, window: 3600 }, // 3 requests per hour
  AUTH_PASSWORD_RESET: { requests: 3, window: 3600 }, // 3 requests per hour
  
  // API endpoints - standard limits
  API_STANDARD: { requests: 100, window: 60 }, // 100 requests per minute
  API_BURST: { requests: 300, window: 60 }, // 300 requests per minute (burst)
  
  // CRUD operations
  READ: { requests: 200, window: 60 }, // 200 reads per minute
  WRITE: { requests: 50, window: 60 }, // 50 writes per minute
  DELETE: { requests: 20, window: 60 }, // 20 deletes per minute
  
  // Export/Import - expensive operations
  EXPORT: { requests: 10, window: 60 }, // 10 exports per minute
  IMPORT: { requests: 5, window: 60 }, // 5 imports per minute
  
  // Webhooks
  WEBHOOK: { requests: 1000, window: 60 }, // 1000 webhooks per minute
} as const;

export type RateLimitType = keyof typeof RATE_LIMITS;

interface RateLimitConfig {
  requests: number;
  window: number; // seconds
  keyPrefix?: string;
  skipFailedRequests?: boolean;
}

interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: Date;
  retryAfter?: number;
}

/**
 * Rate Limiter Service
 */
export class RateLimiter {
  /**
   * Check rate limit using sliding window algorithm
   */
  static async checkLimit(
    key: string,
    config: RateLimitConfig
  ): Promise<RateLimitResult> {
    const { requests, window } = config;
    const now = Date.now();
    const windowStart = now - window * 1000;
    const redisKey = `ratelimit:${key}`;

    try {
      // Use Redis transaction for atomic operation
      const multi = redis.multi();
      
      // Remove old entries outside the window
      multi.zremrangebyscore(redisKey, 0, windowStart);
      
      // Count current entries
      multi.zcard(redisKey);
      
      // Add current request
      multi.zadd(redisKey, now, `${now}:${Math.random().toString(36).substr(2, 9)}`);
      
      // Set expiry
      multi.expire(redisKey, window);
      
      const results = await multi.exec();
      
      const count = results?.[1]?.[1] as number || 0;
      const remaining = Math.max(0, requests - count - 1);
      const resetAt = new Date(now + window * 1000);
      
      const allowed = count < requests;
      
      return {
        allowed,
        limit: requests,
        remaining,
        resetAt,
        retryAfter: allowed ? undefined : Math.ceil(window - (now - windowStart) / 1000),
      };
    } catch (error) {
      console.error('Rate limit check error:', error);
      // On error, allow the request (fail open)
      return {
        allowed: true,
        limit: requests,
        remaining: requests,
        resetAt: new Date(now + window * 1000),
      };
    }
  }

  /**
   * Fixed window rate limiting (simpler, but can have edge cases)
   */
  static async checkFixedWindow(
    key: string,
    config: RateLimitConfig
  ): Promise<RateLimitResult> {
    const { requests, window } = config;
    const now = Date.now();
    const windowKey = Math.floor(now / (window * 1000));
    const redisKey = `ratelimit:fixed:${key}:${windowKey}`;

    try {
      const multi = redis.multi();
      multi.incr(redisKey);
      multi.expire(redisKey, window);
      
      const results = await multi.exec();
      const count = results?.[0]?.[1] as number || 1;
      
      const remaining = Math.max(0, requests - count);
      const resetAt = new Date((windowKey + 1) * window * 1000);
      
      const allowed = count <= requests;
      
      return {
        allowed,
        limit: requests,
        remaining,
        resetAt,
        retryAfter: allowed ? undefined : Math.ceil((resetAt.getTime() - now) / 1000),
      };
    } catch (error) {
      console.error('Rate limit check error:', error);
      return {
        allowed: true,
        limit: requests,
        remaining: requests,
        resetAt: new Date(now + window * 1000),
      };
    }
  }

  /**
   * Token bucket algorithm (allows bursting)
   */
  static async checkTokenBucket(
    key: string,
    config: RateLimitConfig & { refillRate: number }
  ): Promise<RateLimitResult> {
    const { requests, refillRate } = config;
    const redisKey = `ratelimit:bucket:${key}`;
    const now = Date.now();

    try {
      const data = await redis.hgetall(redisKey);
      let tokens = parseFloat(data?.tokens || String(requests));
      let lastRefill = parseInt(data?.lastRefill || String(now));

      // Calculate tokens to add based on time passed
      const timePassed = (now - lastRefill) / 1000;
      const tokensToAdd = timePassed * refillRate;
      tokens = Math.min(requests, tokens + tokensToAdd);

      const allowed = tokens >= 1;
      
      if (allowed) {
        tokens -= 1;
      }

      // Update bucket
      await redis.hmset(redisKey, {
        tokens: tokens.toString(),
        lastRefill: now.toString(),
      });
      await redis.expire(redisKey, Math.ceil(requests / refillRate) + 60);

      return {
        allowed,
        limit: requests,
        remaining: Math.floor(tokens),
        resetAt: new Date(now + Math.ceil((requests - tokens) / refillRate) * 1000),
      };
    } catch (error) {
      console.error('Token bucket error:', error);
      return {
        allowed: true,
        limit: requests,
        remaining: requests,
        resetAt: new Date(now + 60000),
      };
    }
  }

  /**
   * Reset rate limit for a key
   */
  static async reset(key: string): Promise<void> {
    try {
      const pattern = `ratelimit:*:${key}*`;
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      console.error('Rate limit reset error:', error);
    }
  }

  /**
   * Get rate limit status without incrementing
   */
  static async getStatus(
    key: string,
    config: RateLimitConfig
  ): Promise<RateLimitResult> {
    const { requests, window } = config;
    const now = Date.now();
    const windowStart = now - window * 1000;
    const redisKey = `ratelimit:${key}`;

    try {
      await redis.zremrangebyscore(redisKey, 0, windowStart);
      const count = await redis.zcard(redisKey);
      
      return {
        allowed: count < requests,
        limit: requests,
        remaining: Math.max(0, requests - count),
        resetAt: new Date(now + window * 1000),
      };
    } catch (error) {
      console.error('Rate limit status error:', error);
      return {
        allowed: true,
        limit: requests,
        remaining: requests,
        resetAt: new Date(now + window * 1000),
      };
    }
  }
}

/**
 * Create rate limit key from request
 */
export function createRateLimitKey(
  identifier: string,
  endpoint: string,
  method: string
): string {
  return `${identifier}:${endpoint}:${method}`;
}

/**
 * Rate limit headers for response
 */
export function getRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    'X-RateLimit-Limit': result.limit.toString(),
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': result.resetAt.toISOString(),
    ...(result.retryAfter ? { 'Retry-After': result.retryAfter.toString() } : {}),
  };
}

export default RateLimiter;
