/**
 * ============================================
 * TOKEN BUCKET RATE LIMITER
 * ============================================
 * 
 * Per-IP, Per-User, Per-Endpoint rate limiting.
 * Falls back to in-memory when Redis is unavailable.
 */

import { Errors, AppErrorClass } from '@/lib/shared/errors';

// ============================================
// Types
// ============================================

export interface RateLimitConfig {
  tokensPerInterval: number;  // Tokens added per interval
  interval: number;           // Interval in milliseconds
  maxTokens: number;          // Maximum bucket capacity
  tokensPerRequest?: number;  // Tokens consumed per request (default: 1)
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  reset: number;  // Unix timestamp in seconds
  retryAfter?: number;
}

export interface RateLimitHeaders {
  'X-RateLimit-Limit': string;
  'X-RateLimit-Remaining': string;
  'X-RateLimit-Reset': string;
  'Retry-After'?: string;
}

// ============================================
// Rate Limit Configurations
// ============================================

export const RATE_LIMIT_CONFIGS = {
  // Strict limits for sensitive operations
  AUTH: { tokensPerInterval: 5, interval: 60_000, maxTokens: 5 },
  WRITE: { tokensPerInterval: 30, interval: 60_000, maxTokens: 30 },
  DELETE: { tokensPerInterval: 10, interval: 60_000, maxTokens: 10 },
  
  // Moderate limits for API calls
  API_STANDARD: { tokensPerInterval: 100, interval: 60_000, maxTokens: 100 },
  API_SEARCH: { tokensPerInterval: 30, interval: 60_000, maxTokens: 30 },
  API_EXPORT: { tokensPerInterval: 5, interval: 60_000, maxTokens: 5 },
  
  // Relaxed limits for read operations
  READ: { tokensPerInterval: 200, interval: 60_000, maxTokens: 200 },
  ANALYTICS: { tokensPerInterval: 20, interval: 60_000, maxTokens: 20 },
  
  // WebSocket
  WEBSOCKET: { tokensPerInterval: 50, interval: 60_000, maxTokens: 50 },
} as const;

// ============================================
// In-Memory Token Bucket
// ============================================

interface Bucket {
  tokens: number;
  lastRefill: number;
}

class InMemoryRateLimiter {
  private buckets: Map<string, Bucket> = new Map();
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    // Cleanup old buckets every minute
    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      for (const [key, bucket] of this.buckets.entries()) {
        // Remove buckets older than 5 minutes
        if (now - bucket.lastRefill > 5 * 60 * 1000) {
          this.buckets.delete(key);
        }
      }
    }, 60_000);
  }

  private getKey(identifier: string, endpoint: string): string {
    return `${identifier}:${endpoint}`;
  }

  async consume(
    identifier: string,
    endpoint: string,
    config: RateLimitConfig,
    tokens: number = 1
  ): Promise<RateLimitResult> {
    const key = this.getKey(identifier, endpoint);
    const now = Date.now();
    const tokensPerRequest = config.tokensPerRequest ?? tokens;

    // Get or create bucket
    let bucket = this.buckets.get(key);
    
    if (!bucket) {
      bucket = {
        tokens: config.maxTokens,
        lastRefill: now,
      };
      this.buckets.set(key, bucket);
    }

    // Calculate tokens to add since last refill
    const elapsed = now - bucket.lastRefill;
    const intervals = elapsed / config.interval;
    const tokensToAdd = Math.floor(intervals * config.tokensPerInterval);

    // Refill tokens (up to max)
    if (tokensToAdd > 0) {
      bucket.tokens = Math.min(bucket.tokens + tokensToAdd, config.maxTokens);
      bucket.lastRefill = now;
    }

    // Check if we have enough tokens
    let allowed = false;
    let remaining = bucket.tokens;

    if (bucket.tokens >= tokensPerRequest) {
      bucket.tokens -= tokensPerRequest;
      allowed = true;
      remaining = bucket.tokens;
    }

    // Calculate reset time
    const tokensToFull = config.maxTokens - bucket.tokens;
    const intervalsToFull = tokensToFull / config.tokensPerInterval;
    const resetTime = Math.ceil((now + intervalsToFull * config.interval) / 1000);

    return {
      allowed,
      remaining,
      limit: config.maxTokens,
      reset: resetTime,
      retryAfter: allowed ? undefined : Math.ceil(config.interval / 1000),
    };
  }
}

// ============================================
// Redis Rate Limiter (with fallback)
// ============================================

class TokenBucketLimiter {
  private inMemoryLimiter = new InMemoryRateLimiter();
  private useRedis = false;

  constructor() {
    // Try to import Redis and check connection
    this.initRedis();
  }

  private async initRedis() {
    try {
      const { redis } = await import('@/lib/redis');
      
      // Test connection
      await redis.ping();
      this.useRedis = true;
      console.log('✅ Rate limiter using Redis');
      
      // Listen for Redis errors
      redis.on('error', () => {
        this.useRedis = false;
      });
      
      redis.on('close', () => {
        this.useRedis = false;
      });
    } catch {
      console.log('⚠️ Rate limiter using in-memory fallback (Redis unavailable)');
      this.useRedis = false;
    }
  }

  private getKey(identifier: string, endpoint: string): string {
    return `ratelimit:${identifier}:${endpoint}`;
  }

  async consume(
    identifier: string,
    endpoint: string,
    config: RateLimitConfig,
    tokens: number = 1
  ): Promise<RateLimitResult> {
    // Always use in-memory if Redis is not available
    if (!this.useRedis) {
      return this.inMemoryLimiter.consume(identifier, endpoint, config, tokens);
    }

    // Try Redis with fallback to in-memory
    try {
      const { redis } = await import('@/lib/redis');
      
      const key = this.getKey(identifier, endpoint);
      const now = Date.now();
      const tokensPerRequest = config.tokensPerRequest ?? tokens;
      
      // Lua script for atomic token bucket operation
      const luaScript = `
        local key = KEYS[1]
        local now = tonumber(ARGV[1])
        local tokensPerInterval = tonumber(ARGV[2])
        local interval = tonumber(ARGV[3])
        local maxTokens = tonumber(ARGV[4])
        local tokensNeeded = tonumber(ARGV[5])
        
        local bucket = redis.call('HMGET', key, 'tokens', 'lastRefill')
        local currentTokens = tonumber(bucket[1]) or maxTokens
        local lastRefill = tonumber(bucket[2]) or now
        
        local elapsed = now - lastRefill
        local intervals = elapsed / interval
        local tokensToAdd = math.floor(intervals * tokensPerInterval)
        
        currentTokens = math.min(currentTokens + tokensToAdd, maxTokens)
        
        if tokensToAdd > 0 then
          lastRefill = now
        end
        
        local allowed = 0
        local remaining = currentTokens
        
        if currentTokens >= tokensNeeded then
          currentTokens = currentTokens - tokensNeeded
          allowed = 1
          remaining = currentTokens
        end
        
        redis.call('HMSET', key, 'tokens', currentTokens, 'lastRefill', lastRefill)
        redis.call('PEXPIRE', key, interval * 2)
        
        local tokensToFull = maxTokens - currentTokens
        local intervalsToFull = tokensToFull / tokensPerInterval
        local resetTime = math.ceil(now + (intervalsToFull * interval))
        
        return {allowed, remaining, maxTokens, resetTime}
      `;

      const result = await redis.eval(
        luaScript,
        1,
        key,
        now.toString(),
        config.tokensPerInterval.toString(),
        config.interval.toString(),
        config.maxTokens.toString(),
        tokensPerRequest.toString()
      ) as [number, number, number, number];

      const [allowed, remaining, limit, reset] = result;

      return {
        allowed: allowed === 1,
        remaining,
        limit,
        reset: Math.floor(reset / 1000),
        retryAfter: allowed === 1 ? undefined : Math.ceil(config.interval / 1000),
      };
    } catch (error) {
      // Fallback to in-memory
      return this.inMemoryLimiter.consume(identifier, endpoint, config, tokens);
    }
  }

  /**
   * Get rate limit headers for response
   */
  getHeaders(result: RateLimitResult): RateLimitHeaders {
    const headers: RateLimitHeaders = {
      'X-RateLimit-Limit': result.limit.toString(),
      'X-RateLimit-Remaining': result.remaining.toString(),
      'X-RateLimit-Reset': result.reset.toString(),
    };

    if (!result.allowed && result.retryAfter) {
      headers['Retry-After'] = result.retryAfter.toString();
    }

    return headers;
  }

  /**
   * Create rate limit error
   */
  createError(result: RateLimitResult): AppErrorClass {
    return Errors.rateLimited(result.retryAfter || 60, 'api');
  }
}

// ============================================
// Convenience Functions
// ============================================

export const rateLimiter = new TokenBucketLimiter();

/**
 * Rate limit middleware helper
 */
export async function checkRateLimit(
  identifier: string,
  endpoint: string,
  configName: keyof typeof RATE_LIMIT_CONFIGS = 'API_STANDARD'
): Promise<RateLimitResult> {
  const config = RATE_LIMIT_CONFIGS[configName];
  return rateLimiter.consume(identifier, endpoint, config);
}

/**
 * Get client identifier for rate limiting
 * Uses user ID if authenticated, otherwise IP address
 */
export function getRateLimitIdentifier(
  userId?: string,
  ip?: string
): string {
  if (userId) return `user:${userId}`;
  if (ip) return `ip:${ip}`;
  return 'ip:anonymous';
}

/**
 * Combined rate limit check with error throw
 */
export async function enforceRateLimit(
  identifier: string,
  endpoint: string,
  configName: keyof typeof RATE_LIMIT_CONFIGS = 'API_STANDARD'
): Promise<{ headers: RateLimitHeaders }> {
  const result = await checkRateLimit(identifier, endpoint, configName);
  const headers = rateLimiter.getHeaders(result);

  if (!result.allowed) {
    throw rateLimiter.createError(result);
  }

  return { headers };
}

export default rateLimiter;
