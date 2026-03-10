/**
 * ============================================
 * QUERY OPTIMIZER & DATABASE PROTECTION
 * ============================================
 * 
 * Protects database from analytics overload:
 * - Query caching with smart invalidation
 * - Query batching and deduplication
 * - Connection pool management
 * - Heavy query throttling
 * - Read replica support (future)
 */

import { db } from '@/lib/db';
import { CacheService, CACHE_TTL } from '@/lib/redis';
import { Prisma } from '@prisma/client';

// ============================================
// Types
// ============================================

interface QueryOptions {
  cacheKey?: string;
  cacheTTL?: number;
  priority?: 'high' | 'normal' | 'low';
  timeout?: number;
  retryCount?: number;
}

interface BatchedQuery {
  id: string;
  query: () => Promise<unknown>;
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  options: QueryOptions;
}

interface QueryMetrics {
  totalQueries: number;
  cachedQueries: number;
  batchedQueries: number;
  failedQueries: number;
  avgQueryTime: number;
}

// ============================================
// Query Optimizer Class
// ============================================

class QueryOptimizer {
  private static instance: QueryOptimizer;
  private queryQueue: BatchedQuery[] = [];
  private isProcessing = false;
  private metrics: QueryMetrics = {
    totalQueries: 0,
    cachedQueries: 0,
    batchedQueries: 0,
    failedQueries: 0,
    avgQueryTime: 0,
  };
  private queryTimes: number[] = [];
  private activeConnections = 0;
  private maxConnections = 10;
  private pendingQueries = new Map<string, Promise<unknown>>();

  private constructor() {
    // Start batch processing interval
    setInterval(() => this.processBatch(), 50); // Process every 50ms
  }

  static getInstance(): QueryOptimizer {
    if (!QueryOptimizer.instance) {
      QueryOptimizer.instance = new QueryOptimizer();
    }
    return QueryOptimizer.instance;
  }

  /**
   * Execute a query with caching and protection
   */
  async execute<T>(
    queryFn: () => Promise<T>,
    options: QueryOptions = {}
  ): Promise<T> {
    const {
      cacheKey,
      cacheTTL = CACHE_TTL.MEDIUM,
      priority = 'normal',
      timeout = 30000,
    } = options;

    this.metrics.totalQueries++;

    // 1. Check cache first
    if (cacheKey) {
      const cached = await CacheService.get<T>(cacheKey);
      if (cached !== null) {
        this.metrics.cachedQueries++;
        return cached;
      }
    }

    // 2. Check for duplicate in-flight queries
    if (cacheKey && this.pendingQueries.has(cacheKey)) {
      return this.pendingQueries.get(cacheKey) as Promise<T>;
    }

    // 3. Create query promise
    const queryPromise = this.executeWithProtection(queryFn, timeout, priority);

    // 4. Store pending query for deduplication
    if (cacheKey) {
      this.pendingQueries.set(cacheKey, queryPromise);
    }

    try {
      const result = await queryPromise;

      // 5. Cache the result
      if (cacheKey && result !== null && result !== undefined) {
        await CacheService.set(cacheKey, result, cacheTTL);
      }

      return result;
    } finally {
      if (cacheKey) {
        this.pendingQueries.delete(cacheKey);
      }
    }
  }

  /**
   * Execute with timeout and error handling
   */
  private async executeWithProtection<T>(
    queryFn: () => Promise<T>,
    timeout: number,
    priority: string
  ): Promise<T> {
    // Check connection limit
    while (this.activeConnections >= this.maxConnections) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    this.activeConnections++;
    const startTime = Date.now();

    try {
      // Execute with timeout
      const result = await Promise.race([
        queryFn(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Query timeout')), timeout)
        ),
      ]);

      // Track metrics
      const queryTime = Date.now() - startTime;
      this.queryTimes.push(queryTime);
      if (this.queryTimes.length > 100) this.queryTimes.shift();
      this.metrics.avgQueryTime =
        this.queryTimes.reduce((a, b) => a + b, 0) / this.queryTimes.length;

      return result;
    } catch (error) {
      this.metrics.failedQueries++;
      throw error;
    } finally {
      this.activeConnections--;
    }
  }

  /**
   * Add query to batch queue
   */
  addToBatch<T>(
    queryFn: () => Promise<T>,
    options: QueryOptions = {}
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queryQueue.push({
        id: Math.random().toString(36).substr(2, 9),
        query: queryFn,
        resolve: resolve as (value: unknown) => void,
        reject,
        options,
      });
      this.metrics.batchedQueries++;
    });
  }

  /**
   * Process batched queries
   */
  private async processBatch(): Promise<void> {
    if (this.isProcessing || this.queryQueue.length === 0) return;

    this.isProcessing = true;

    try {
      // Get batch of queries (max 5 at a time)
      const batch = this.queryQueue.splice(0, 5);

      // Execute in parallel
      await Promise.allSettled(
        batch.map(async (item) => {
          try {
            const result = await this.execute(item.query as () => Promise<unknown>, item.options);
            item.resolve(result);
          } catch (error) {
            item.reject(error instanceof Error ? error : new Error('Query failed'));
          }
        })
      );
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Get query metrics
   */
  getMetrics(): QueryMetrics & { activeConnections: number; queueSize: number } {
    return {
      ...this.metrics,
      activeConnections: this.activeConnections,
      queueSize: this.queryQueue.length,
      cacheHitRate: this.metrics.totalQueries > 0
        ? (this.metrics.cachedQueries / this.metrics.totalQueries) * 100
        : 0,
    };
  }

  /**
   * Clear all caches for a specific pattern
   */
  async invalidateCache(pattern: string): Promise<void> {
    await CacheService.delPattern(pattern);
  }
}

// ============================================
// Analytics Query Throttler
// ============================================

class AnalyticsThrottler {
  private static instance: AnalyticsThrottler;
  private lastRunTimes: Map<string, number> = new Map();
  private minInterval: number; // Minimum time between heavy analytics queries
  private pendingRequests: Map<string, Promise<unknown>> = new Map();

  private constructor(minIntervalMs: number = 5000) {
    this.minInterval = minIntervalMs;
  }

  static getInstance(): AnalyticsThrottler {
    if (!AnalyticsThrottler.instance) {
      AnalyticsThrottler.instance = new AnalyticsThrottler(5000); // 5 second minimum between analytics
    }
    return AnalyticsThrottler.instance;
  }

  /**
   * Execute analytics query with throttling
   */
  async executeThrottled<T>(
    key: string,
    queryFn: () => Promise<T>,
    options: { force?: boolean; cacheTTL?: number } = {}
  ): Promise<T> {
    const { force = false, cacheTTL = CACHE_TTL.LONG } = options;
    const cacheKey = `analytics:${key}`;
    const now = Date.now();
    const lastRun = this.lastRunTimes.get(key) || 0;

    // Check if there's a pending request for the same key
    if (this.pendingRequests.has(key)) {
      return this.pendingRequests.get(key) as Promise<T>;
    }

    // Check cache first
    const cached = await CacheService.get<T>(cacheKey);
    if (cached !== null) {
      return cached;
    }

    // Check throttle
    if (!force && now - lastRun < this.minInterval) {
      // Return cached data or wait
      const waitTime = this.minInterval - (now - lastRun);
      console.log(`[AnalyticsThrottler] Throttling ${key}, wait ${waitTime}ms`);

      // For throttled requests, try to return stale cache
      const staleCache = await CacheService.get<T>(cacheKey);
      if (staleCache !== null) {
        return staleCache;
      }

      // Wait and retry
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }

    // Execute query
    const promise = this.executeQuery(queryFn, cacheKey, cacheTTL);
    this.pendingRequests.set(key, promise);

    try {
      const result = await promise;
      this.lastRunTimes.set(key, Date.now());
      return result;
    } finally {
      this.pendingRequests.delete(key);
    }
  }

  private async executeQuery<T>(
    queryFn: () => Promise<T>,
    cacheKey: string,
    cacheTTL: number
  ): Promise<T> {
    const result = await queryFn();
    await CacheService.set(cacheKey, result, cacheTTL);
    return result;
  }
}

// ============================================
// Optimized Analytics Queries
// ============================================

export const OptimizedQueries = {
  /**
   * Get dashboard KPIs with caching
   */
  async getDashboardKPIs(): Promise<{
    totalRevenue: number;
    totalBookings: number;
    totalLeads: number;
    totalProperties: number;
    availableUnits: number;
    bookedUnits: number;
  }> {
    const optimizer = QueryOptimizer.getInstance();
    const throttler = AnalyticsThrottler.getInstance();

    return throttler.executeThrottled('dashboard-kpis', async () => {
      // Use a single aggregation query instead of multiple queries
      const [bookingStats, leadCount, propertyStats] = await Promise.all([
        db.booking.aggregate({
          _sum: { totalAmount: true },
          _count: true,
        }),
        db.lead.count(),
        db.property.groupBy({
          by: ['status'],
          _count: true,
        }),
      ]);

      const availableUnits = propertyStats.find(p => p.status === 'AVAILABLE')?._count || 0;
      const bookedUnits = propertyStats.find(p => p.status === 'BOOKED')?._count || 0;

      return {
        totalRevenue: bookingStats._sum.totalAmount || 0,
        totalBookings: bookingStats._count,
        totalLeads: leadCount,
        totalProperties: propertyStats.reduce((sum, p) => sum + p._count, 0),
        availableUnits,
        bookedUnits,
      };
    }, { cacheTTL: CACHE_TTL.SHORT });
  },

  /**
   * Get revenue trend with optimized query
   */
  async getRevenueTrend(months: number = 12): Promise<{ date: string; value: number }[]> {
    const throttler = AnalyticsThrottler.getInstance();

    return throttler.executeThrottled(`revenue-trend-${months}`, async () => {
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - months);
      startDate.setDate(1);

      // Single query with grouping by month
      const bookings = await db.$queryRaw<Array<{ month: Date; total: bigint }>>`
        SELECT 
          DATE(booking_date, 'start of month') as month,
          SUM(total_amount) as total
        FROM bookings
        WHERE booking_date >= ${startDate}
        GROUP BY DATE(booking_date, 'start of month')
        ORDER BY month ASC
      `;

      return bookings.map(b => ({
        date: new Date(b.month).toISOString().split('T')[0],
        value: Number(b.total),
      }));
    }, { cacheTTL: CACHE_TTL.LONG });
  },

  /**
   * Search with optimized query and pagination
   */
  async searchEntities<T>(
    entity: 'lead' | 'customer' | 'property' | 'booking',
    searchQuery: string,
    options: { limit?: number; offset?: number; filters?: Record<string, unknown> } = {}
  ): Promise<{ data: T[]; total: number }> {
    const { limit = 20, offset = 0, filters = {} } = options;
    const optimizer = QueryOptimizer.getInstance();

    const cacheKey = `search:${entity}:${searchQuery}:${JSON.stringify(filters)}:${offset}:${limit}`;

    return optimizer.execute(async () => {
      const searchFields: Record<string, string[]> = {
        lead: ['name', 'email', 'phone'],
        customer: ['firstName', 'lastName', 'email', 'phone'],
        property: ['unitNumber', 'configuration'],
        booking: ['bookingNumber'],
      };

      const fields = searchFields[entity];
      const where: Record<string, unknown> = {
        OR: fields.map(field => ({
          [field]: { contains: searchQuery },
        })),
        ...filters,
      };

      // @ts-ignore - Dynamic model access
      const [data, total] = await Promise.all([
        db[entity].findMany({
          where,
          take: limit,
          skip: offset,
          orderBy: { createdAt: 'desc' },
        }),
        db[entity].count({ where }),
      ]);

      return { data: data as T[], total };
    }, { cacheKey, cacheTTL: CACHE_TTL.SHORT });
  },

  /**
   * Get paginated results with cursor-based pagination for large datasets
   */
  async getPaginated<T>(
    entity: string,
    options: {
      cursor?: string;
      take?: number;
      where?: Record<string, unknown>;
      orderBy?: Record<string, 'asc' | 'desc'>;
    } = {}
  ): Promise<{ data: T[]; nextCursor: string | null; hasMore: boolean }> {
    const { cursor, take = 50, where = {}, orderBy = { createdAt: 'desc' } } = options;
    const optimizer = QueryOptimizer.getInstance();

    const cacheKey = `paginated:${entity}:${cursor || 'start'}:${take}:${JSON.stringify(where)}`;

    return optimizer.execute(async () => {
      // @ts-ignore - Dynamic model access
      const data = await db[entity].findMany({
        where,
        take: take + 1, // Take one extra to check for more
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        orderBy,
      });

      const hasMore = data.length > take;
      const results = hasMore ? data.slice(0, take) : data;
      const nextCursor = hasMore ? results[results.length - 1]?.id : null;

      return {
        data: results as T[],
        nextCursor,
        hasMore,
      };
    }, { cacheKey, cacheTTL: CACHE_TTL.SHORT });
  },
};

// ============================================
// Export Instances
// ============================================

export const queryOptimizer = QueryOptimizer.getInstance();
export const analyticsThrottler = AnalyticsThrottler.getInstance();

export default QueryOptimizer;
