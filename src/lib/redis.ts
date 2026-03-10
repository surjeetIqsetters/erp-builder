/**
 * Redis Configuration
 * Caching and session management
 * Falls back gracefully when Redis is unavailable
 */

import Redis from 'ioredis';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

// Track Redis availability
let isRedisAvailable = false;
let hasLoggedUnavailable = false;

// Create Redis client for general use with graceful fallback
export const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: 1,
  retryDelayOnFailover: 1000,
  lazyConnect: true,
  keepAlive: 10000,
  connectTimeout: 5000,
  commandTimeout: 3000,
  retryStrategy: (times) => {
    // Stop retrying after 3 attempts
    if (times > 3) {
      if (!hasLoggedUnavailable) {
        console.log('⚠️ Redis unavailable - using in-memory fallbacks');
        hasLoggedUnavailable = true;
      }
      return null; // Stop retrying
    }
    return Math.min(times * 1000, 3000);
  },
});

// Create Redis client for BullMQ (requires maxRetriesPerRequest: null)
export const redisForQueue = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
  lazyConnect: true,
  keepAlive: 10000,
  connectTimeout: 5000,
  retryStrategy: (times) => {
    if (times > 3) {
      return null;
    }
    return Math.min(times * 1000, 3000);
  },
});

// Handle connection events
redis.on('connect', () => {
  isRedisAvailable = true;
  console.log('✅ Redis connected');
});

redis.on('ready', () => {
  isRedisAvailable = true;
});

redis.on('error', () => {
  isRedisAvailable = false;
  // Silently handle error - we're using in-memory fallback
});

redis.on('close', () => {
  isRedisAvailable = false;
});

// Also silence errors for the queue client
redisForQueue.on('error', () => {
  // Silently handle error
});

redisForQueue.on('close', () => {
  // Silently handle close
});

// Export function to check if Redis is available
export function isRedisConnected(): boolean {
  return isRedisAvailable;
}

// Cache key prefixes
export const CACHE_PREFIXES = {
  USER: 'user:',
  ROLE: 'role:',
  PERMISSION: 'permission:',
  SESSION: 'session:',
  DASHBOARD: 'dashboard:',
  ANALYTICS: 'analytics:',
  PROPERTY: 'property:',
  PROJECT: 'project:',
  LEAD: 'lead:',
  BOOKING: 'booking:',
  VENDOR: 'vendor:',
  API_RESPONSE: 'api:',
} as const;

// Default TTL values (in seconds)
export const CACHE_TTL = {
  SHORT: 60,           // 1 minute
  MEDIUM: 300,         // 5 minutes
  LONG: 3600,          // 1 hour
  VERY_LONG: 86400,    // 24 hours
  SESSION: 604800,     // 7 days
} as const;

// In-memory cache fallback
const memoryCache = new Map<string, { value: any; expires: number }>();

// Cleanup expired entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of memoryCache.entries()) {
    if (entry.expires < now) {
      memoryCache.delete(key);
    }
  }
}, 60000);

/**
 * Cache utility functions with in-memory fallback
 */
export class CacheService {
  /**
   * Get value from cache
   */
  static async get<T>(key: string): Promise<T | null> {
    // Try in-memory cache first
    const memEntry = memoryCache.get(key);
    if (memEntry) {
      if (memEntry.expires > Date.now()) {
        return memEntry.value as T;
      }
      memoryCache.delete(key);
    }

    // Try Redis if available
    if (!isRedisAvailable) {
      return null;
    }

    try {
      const data = await redis.get(key);
      if (!data) return null;
      return JSON.parse(data) as T;
    } catch {
      return null;
    }
  }

  /**
   * Set value in cache
   */
  static async set(key: string, value: any, ttl: number = CACHE_TTL.MEDIUM): Promise<boolean> {
    // Always set in memory cache as backup
    memoryCache.set(key, {
      value,
      expires: Date.now() + ttl * 1000,
    });

    // Try Redis if available
    if (!isRedisAvailable) {
      return true;
    }

    try {
      await redis.setex(key, ttl, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Delete key from cache
   */
  static async del(key: string): Promise<boolean> {
    // Delete from memory cache
    memoryCache.delete(key);

    // Try Redis if available
    if (!isRedisAvailable) {
      return true;
    }

    try {
      await redis.del(key);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Delete multiple keys matching pattern
   */
  static async delPattern(pattern: string): Promise<number> {
    // For memory cache, delete matching keys
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    let count = 0;
    for (const key of memoryCache.keys()) {
      if (regex.test(key)) {
        memoryCache.delete(key);
        count++;
      }
    }

    // Try Redis if available
    if (!isRedisAvailable) {
      return count;
    }

    try {
      const keys = await redis.keys(pattern);
      if (keys.length === 0) return count;
      await redis.del(...keys);
      return keys.length;
    } catch {
      return count;
    }
  }

  /**
   * Get or set cache (cache-aside pattern)
   */
  static async getOrSet<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl: number = CACHE_TTL.MEDIUM
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const data = await fetcher();
    await this.set(key, data, ttl);
    return data;
  }

  /**
   * Increment counter
   */
  static async incr(key: string, ttl?: number): Promise<number> {
    if (!isRedisAvailable) {
      // Use memory cache for counting
      const entry = memoryCache.get(key);
      const current = (entry?.value || 0) + 1;
      memoryCache.set(key, {
        value: current,
        expires: Date.now() + (ttl || 3600) * 1000,
      });
      return current;
    }

    try {
      const result = await redis.incr(key);
      if (ttl && result === 1) {
        await redis.expire(key, ttl);
      }
      return result;
    } catch {
      return 0;
    }
  }

  /**
   * Add to set
   */
  static async sadd(key: string, ...members: string[]): Promise<number> {
    if (!isRedisAvailable) return 0;
    
    try {
      return await redis.sadd(key, ...members);
    } catch {
      return 0;
    }
  }

  /**
   * Get set members
   */
  static async smembers(key: string): Promise<string[]> {
    if (!isRedisAvailable) return [];
    
    try {
      return await redis.smembers(key);
    } catch {
      return [];
    }
  }

  /**
   * Add to sorted set
   */
  static async zadd(key: string, score: number, member: string): Promise<number> {
    if (!isRedisAvailable) return 0;
    
    try {
      return await redis.zadd(key, score, member);
    } catch {
      return 0;
    }
  }

  /**
   * Get sorted set range
   */
  static async zrange(key: string, start: number, stop: number, withScores = false): Promise<string[]> {
    if (!isRedisAvailable) return [];
    
    try {
      if (withScores) {
        return await redis.zrange(key, start, stop, 'WITHSCORES');
      }
      return await redis.zrange(key, start, stop);
    } catch {
      return [];
    }
  }

  /**
   * Publish message to channel
   */
  static async publish(channel: string, message: any): Promise<number> {
    if (!isRedisAvailable) return 0;
    
    try {
      return await redis.publish(channel, JSON.stringify(message));
    } catch {
      return 0;
    }
  }

  /**
   * Subscribe to channel
   */
  static async subscribe(channel: string, callback: (message: any) => void): Promise<void> {
    if (!isRedisAvailable) return;
    
    const subscriber = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      retryStrategy: () => null,
    });
    
    try {
      await subscriber.subscribe(channel);
      subscriber.on('message', (ch, message) => {
        if (ch === channel) {
          try {
            callback(JSON.parse(message));
          } catch {
            // Ignore parse errors
          }
        }
      });
    } catch {
      // Ignore subscription errors
    }
  }

  /**
   * Health check
   */
  static async healthCheck(): Promise<boolean> {
    if (!isRedisAvailable) return false;
    
    try {
      const result = await redis.ping();
      return result === 'PONG';
    } catch {
      return false;
    }
  }
}

export default redis;
