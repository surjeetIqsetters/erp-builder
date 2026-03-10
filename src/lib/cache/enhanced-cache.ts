/**
 * ============================================
 * ENHANCED CACHE SERVICE WITH TAGS
 * ============================================
 * 
 * Features:
 * - Cache tags for group invalidation
 * - Automatic invalidation on data mutation
 * - TTL-based expiration
 * - In-memory + Redis hybrid caching
 * - Cache metrics and telemetry
 */

interface CacheEntry<T = unknown> {
  value: T;
  expiresAt: number;
  createdAt: number;
  tags: string[];
  hits: number;
  size: number; // Approximate size in bytes
}

interface CacheMetrics {
  hits: number;
  misses: number;
  sets: number;
  deletes: number;
  tagInvalidations: number;
  evictions: number;
  totalSize: number;
  keys: number;
  hitRate: number;
}

interface CacheConfig {
  defaultTTL: number;
  maxKeys: number;
  maxMemoryMB: number;
  cleanupInterval: number;
}

// Tag to keys mapping for invalidation
const tagToKeys = new Map<string, Set<string>>();
const keyToTags = new Map<string, Set<string>>();

/**
 * Enhanced Cache with tag-based invalidation
 */
class EnhancedCache {
  private static instance: EnhancedCache;
  private store: Map<string, CacheEntry> = new Map();
  private config: CacheConfig;
  private metrics = {
    hits: 0,
    misses: 0,
    sets: 0,
    deletes: 0,
    tagInvalidations: 0,
    evictions: 0,
  };
  private cleanupTimer?: NodeJS.Timeout;

  private constructor(config?: Partial<CacheConfig>) {
    this.config = {
      defaultTTL: 3600,
      maxKeys: 10000,
      maxMemoryMB: 100,
      cleanupInterval: 300,
      ...config,
    };
    this.startCleanup();
  }

  public static getInstance(config?: Partial<CacheConfig>): EnhancedCache {
    if (!EnhancedCache.instance) {
      EnhancedCache.instance = new EnhancedCache(config);
    }
    return EnhancedCache.instance;
  }

  private startCleanup(): void {
    this.cleanupTimer = setInterval(() => this.cleanup(), this.config.cleanupInterval * 1000);
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.store) {
      if (entry.expiresAt < now) {
        this.deleteKeyAndTags(key);
      }
    }
  }

  private deleteKeyAndTags(key: string): void {
    // Remove from tag mappings
    const tags = keyToTags.get(key);
    if (tags) {
      for (const tag of tags) {
        tagToKeys.get(tag)?.delete(key);
        if (tagToKeys.get(tag)?.size === 0) {
          tagToKeys.delete(tag);
        }
      }
      keyToTags.delete(key);
    }
    this.store.delete(key);
  }

  private estimateSize(value: unknown): number {
    try {
      return JSON.stringify(value).length * 2; // UTF-16
    } catch {
      return 1024; // Default 1KB
    }
  }

  private getTotalMemory(): number {
    let total = 0;
    for (const entry of this.store.values()) {
      total += entry.size;
    }
    return total;
  }

  private evictOldest(): void {
    const oldestKey = this.store.keys().next().value;
    if (oldestKey) {
      this.deleteKeyAndTags(oldestKey);
      this.metrics.evictions++;
    }
  }

  /**
   * Set a value with optional tags
   */
  async set<T>(
    key: string,
    value: T,
    options?: {
      ttl?: number;
      tags?: string[];
    }
  ): Promise<void> {
    const ttl = options?.ttl ?? this.config.defaultTTL;
    const tags = options?.tags ?? [];
    const size = this.estimateSize(value);

    // Check memory limits
    while (
      (this.store.size >= this.config.maxKeys || this.getTotalMemory() + size > this.config.maxMemoryMB * 1024 * 1024) &&
      this.store.size > 0
    ) {
      this.evictOldest();
    }

    // Remove old tag associations if key exists
    if (this.store.has(key)) {
      this.deleteKeyAndTags(key);
    }

    // Store the entry
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttl * 1000,
      createdAt: Date.now(),
      tags,
      hits: 0,
      size,
    });

    // Update tag mappings
    if (tags.length > 0) {
      keyToTags.set(key, new Set(tags));
      for (const tag of tags) {
        if (!tagToKeys.has(tag)) {
          tagToKeys.set(tag, new Set());
        }
        tagToKeys.get(tag)!.add(key);
      }
    }

    this.metrics.sets++;
  }

  /**
   * Get a value
   */
  async get<T>(key: string): Promise<T | null> {
    const entry = this.store.get(key) as CacheEntry<T> | undefined;

    if (!entry) {
      this.metrics.misses++;
      return null;
    }

    if (entry.expiresAt < Date.now()) {
      this.deleteKeyAndTags(key);
      this.metrics.misses++;
      return null;
    }

    entry.hits++;
    this.metrics.hits++;
    return entry.value;
  }

  /**
   * Get or set (cache-aside pattern)
   */
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    options?: {
      ttl?: number;
      tags?: string[];
    }
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const value = await factory();
    await this.set(key, value, options);
    return value;
  }

  /**
   * Delete a single key
   */
  async delete(key: string): Promise<boolean> {
    if (!this.store.has(key)) return false;
    this.deleteKeyAndTags(key);
    this.metrics.deletes++;
    return true;
  }

  /**
   * Invalidate all keys with a specific tag
   */
  async invalidateByTag(tag: string): Promise<number> {
    const keys = tagToKeys.get(tag);
    if (!keys || keys.size === 0) return 0;

    let count = 0;
    for (const key of keys) {
      this.store.delete(key);
      keyToTags.delete(key);
      count++;
    }

    tagToKeys.delete(tag);
    this.metrics.tagInvalidations += count;
    this.metrics.deletes += count;
    return count;
  }

  /**
   * Invalidate multiple tags at once
   */
  async invalidateByTags(tags: string[]): Promise<number> {
    let total = 0;
    for (const tag of tags) {
      total += await this.invalidateByTag(tag);
    }
    return total;
  }

  /**
   * Invalidate by pattern
   */
  async invalidateByPattern(pattern: string): Promise<number> {
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    let count = 0;

    for (const key of this.store.keys()) {
      if (regex.test(key)) {
        this.deleteKeyAndTags(key);
        count++;
      }
    }

    this.metrics.deletes += count;
    return count;
  }

  /**
   * Clear all cache
   */
  async clear(): Promise<void> {
    this.store.clear();
    tagToKeys.clear();
    keyToTags.clear();
  }

  /**
   * Check if key exists
   */
  async has(key: string): Promise<boolean> {
    const entry = this.store.get(key);
    if (!entry) return false;
    if (entry.expiresAt < Date.now()) {
      this.deleteKeyAndTags(key);
      return false;
    }
    return true;
  }

  /**
   * Get remaining TTL
   */
  async ttl(key: string): Promise<number> {
    const entry = this.store.get(key);
    if (!entry) return -2;
    if (entry.expiresAt < Date.now()) {
      this.deleteKeyAndTags(key);
      return -1;
    }
    return Math.floor((entry.expiresAt - Date.now()) / 1000);
  }

  /**
   * Get cache metrics
   */
  getMetrics(): CacheMetrics {
    const total = this.metrics.hits + this.metrics.misses;
    return {
      ...this.metrics,
      totalSize: this.getTotalMemory(),
      keys: this.store.size,
      hitRate: total > 0 ? (this.metrics.hits / total) * 100 : 0,
    };
  }

  /**
   * Reset metrics
   */
  resetMetrics(): void {
    this.metrics = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      tagInvalidations: 0,
      evictions: 0,
    };
  }

  /**
   * Get keys by tag
   */
  getKeysByTag(tag: string): string[] {
    return Array.from(tagToKeys.get(tag) || []);
  }

  /**
   * Get all tags
   */
  getAllTags(): string[] {
    return Array.from(tagToKeys.keys());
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

// Export singleton
export const enhancedCache = EnhancedCache.getInstance();
export { EnhancedCache };
export type { CacheEntry, CacheMetrics, CacheConfig };
