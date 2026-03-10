/**
 * ============================================
 * CACHE MODULE
 * ============================================
 * 
 * Purpose: In-memory caching with TTL support
 * for performance optimization.
 * 
 * Features:
 * - In-memory caching with TTL
 * - Namespace support
 * - Cache statistics
 * - Automatic cleanup of expired items
 * - Memoization helpers
 * 
 * Usage:
 * ```typescript
 * import { cache } from '@/lib/core/cache';
 * 
 * // Set with TTL
 * await cache.set('user:123', userData, 3600); // 1 hour
 * 
 * // Get
 * const user = await cache.get<User>('user:123');
 * 
 * // Memoize
 * const result = await cache.memoize('expensive-op', async () => {
 *   return await expensiveOperation();
 * }, 300);
 * ```
 */

interface CacheEntry<T = unknown> {
  value: T;
  expiresAt: number;
  createdAt: number;
  hits: number;
}

interface CacheStats {
  hits: number;
  misses: number;
  keys: number;
  size: number;
  hitRate: number;
}

interface CacheConfig {
  defaultTTL: number; // seconds
  maxKeys: number;
  cleanupInterval: number; // seconds
}

/**
 * In-memory cache with TTL support
 */
class Cache {
  private static instance: Cache;
  private store: Map<string, CacheEntry> = new Map();
  private config: CacheConfig;
  private stats = { hits: 0, misses: 0 };
  private cleanupTimer?: NodeJS.Timeout;

  private constructor(config?: Partial<CacheConfig>) {
    this.config = {
      defaultTTL: 3600, // 1 hour default
      maxKeys: 10000,
      cleanupInterval: 300, // 5 minutes
      ...config,
    };

    this.startCleanup();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(config?: Partial<CacheConfig>): Cache {
    if (!Cache.instance) {
      Cache.instance = new Cache(config);
    }
    return Cache.instance;
  }

  /**
   * Start automatic cleanup of expired items
   */
  private startCleanup(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanup();
    }, this.config.cleanupInterval * 1000);
  }

  /**
   * Remove expired entries
   */
  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.store) {
      if (entry.expiresAt < now) {
        this.store.delete(key);
      }
    }
  }

  /**
   * Generate namespaced key
   */
  private buildKey(namespace: string, key: string): string {
    return namespace ? `${namespace}:${key}` : key;
  }

  /**
   * Set a value in cache
   * 
   * @param key - Cache key
   * @param value - Value to cache
   * @param ttl - Time to live in seconds
   * @param namespace - Optional namespace
   */
  async set<T>(
    key: string,
    value: T,
    ttl: number = this.config.defaultTTL,
    namespace?: string
  ): Promise<void> {
    const fullKey = this.buildKey(namespace || '', key);
    
    // Enforce max keys limit
    if (this.store.size >= this.config.maxKeys && !this.store.has(fullKey)) {
      // Remove oldest entry
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(fullKey, {
      value,
      expiresAt: Date.now() + ttl * 1000,
      createdAt: Date.now(),
      hits: 0,
    });
  }

  /**
   * Get a value from cache
   * 
   * @param key - Cache key
   * @param namespace - Optional namespace
   * @returns Cached value or null if not found/expired
   */
  async get<T>(key: string, namespace?: string): Promise<T | null> {
    const fullKey = this.buildKey(namespace || '', key);
    const entry = this.store.get(fullKey) as CacheEntry<T> | undefined;

    if (!entry) {
      this.stats.misses++;
      return null;
    }

    // Check if expired
    if (entry.expiresAt < Date.now()) {
      this.store.delete(fullKey);
      this.stats.misses++;
      return null;
    }

    entry.hits++;
    this.stats.hits++;
    return entry.value;
  }

  /**
   * Check if key exists and is not expired
   */
  async has(key: string, namespace?: string): Promise<boolean> {
    const fullKey = this.buildKey(namespace || '', key);
    const entry = this.store.get(fullKey);

    if (!entry) return false;
    if (entry.expiresAt < Date.now()) {
      this.store.delete(fullKey);
      return false;
    }

    return true;
  }

  /**
   * Delete a key from cache
   */
  async delete(key: string, namespace?: string): Promise<boolean> {
    const fullKey = this.buildKey(namespace || '', key);
    return this.store.delete(fullKey);
  }

  /**
   * Clear all keys or keys in a namespace
   */
  async clear(namespace?: string): Promise<void> {
    if (namespace) {
      for (const key of this.store.keys()) {
        if (key.startsWith(namespace + ':')) {
          this.store.delete(key);
        }
      }
    } else {
      this.store.clear();
    }
  }

  /**
   * Get or set - memoization helper
   * 
   * @param key - Cache key
   * @param factory - Function to create value if not cached
   * @param ttl - Time to live in seconds
   * @param namespace - Optional namespace
   */
  async memoize<T>(
    key: string,
    factory: () => Promise<T>,
    ttl: number = this.config.defaultTTL,
    namespace?: string
  ): Promise<T> {
    const cached = await this.get<T>(key, namespace);
    if (cached !== null) {
      return cached;
    }

    const value = await factory();
    await this.set(key, value, ttl, namespace);
    return value;
  }

  /**
   * Get multiple values at once
   */
  async mget<T>(keys: string[], namespace?: string): Promise<Map<string, T | null>> {
    const result = new Map<string, T | null>();
    for (const key of keys) {
      result.set(key, await this.get<T>(key, namespace));
    }
    return result;
  }

  /**
   * Set multiple values at once
   */
  async mset<T>(
    entries: Array<{ key: string; value: T }>,
    ttl: number = this.config.defaultTTL,
    namespace?: string
  ): Promise<void> {
    for (const { key, value } of entries) {
      await this.set(key, value, ttl, namespace);
    }
  }

  /**
   * Increment a numeric value
   */
  async increment(key: string, by: number = 1, namespace?: string): Promise<number> {
    const current = await this.get<number>(key, namespace) || 0;
    const newValue = current + by;
    await this.set(key, newValue, this.config.defaultTTL, namespace);
    return newValue;
  }

  /**
   * Decrement a numeric value
   */
  async decrement(key: string, by: number = 1, namespace?: string): Promise<number> {
    return this.increment(key, -by, namespace);
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    const total = this.stats.hits + this.stats.misses;
    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      keys: this.store.size,
      size: this.store.size,
      hitRate: total > 0 ? (this.stats.hits / total) * 100 : 0,
    };
  }

  /**
   * Reset statistics
   */
  resetStats(): void {
    this.stats = { hits: 0, misses: 0 };
  }

  /**
   * Get all keys matching pattern
   */
  keys(pattern?: string, namespace?: string): string[] {
    const prefix = namespace ? `${namespace}:` : '';
    const allKeys = Array.from(this.store.keys());
    
    if (!pattern) {
      return allKeys.filter(k => prefix ? k.startsWith(prefix) : true);
    }

    const regex = new RegExp(pattern.replace(/\*/g, '.*'));
    return allKeys.filter(k => {
      const matchesPattern = regex.test(k);
      const matchesNamespace = prefix ? k.startsWith(prefix) : true;
      return matchesPattern && matchesNamespace;
    });
  }

  /**
   * Get TTL remaining for a key
   */
  async ttl(key: string, namespace?: string): Promise<number> {
    const fullKey = this.buildKey(namespace || '', key);
    const entry = this.store.get(fullKey);

    if (!entry) return -2; // Key does not exist
    if (entry.expiresAt < Date.now()) return -1; // Key expired

    return Math.floor((entry.expiresAt - Date.now()) / 1000);
  }

  /**
   * Update TTL for an existing key
   */
  async expire(key: string, ttl: number, namespace?: string): Promise<boolean> {
    const fullKey = this.buildKey(namespace || '', key);
    const entry = this.store.get(fullKey);

    if (!entry) return false;
    if (entry.expiresAt < Date.now()) {
      this.store.delete(fullKey);
      return false;
    }

    entry.expiresAt = Date.now() + ttl * 1000;
    return true;
  }

  /**
   * Stop cleanup timer
   */
  stop(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
    }
  }
}

// Export singleton instance
export const cache = Cache.getInstance();

// Export class for testing
export { Cache };
export type { CacheEntry, CacheStats, CacheConfig };

/**
 * Cache decorator for method results
 */
export function Cached(ttl: number = 3600, namespace?: string) {
  return function (
    target: unknown,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: unknown[]) {
      const cacheKey = `${propertyKey}:${JSON.stringify(args)}`;
      const instance = Cache.getInstance();

      return instance.memoize(
        cacheKey,
        () => originalMethod.apply(this, args),
        ttl,
        namespace
      );
    };

    return descriptor;
  };
}
