/**
 * ============================================
 * SEARCH BACKEND SERVICE
 * ============================================
 * 
 * Boring and fast search:
 * 1. Normalize query
 * 2. Hash query + user role
 * 3. Check Redis
 * 4. Query DB only if needed
 * 5. Return slim DTO
 */

import { db } from '@/lib/db';
import { redis } from '@/lib/redis';
import { Result, SearchQuery, SearchResults, SearchResultItem, SearchableEntity, RequestContext } from '@/lib/shared/interfaces';
import crypto from 'crypto';

// ============================================
// Types
// ============================================

interface SearchCacheEntry {
  results: SearchResultItem[];
  total: number;
  cachedAt: number;
}

interface SearchConfig {
  entities: SearchableEntity[];
  maxResults: number;
  cacheTTL: number;
  minQueryLength: number;
}

// ============================================
// Default Configuration
// ============================================

const DEFAULT_CONFIG: SearchConfig = {
  entities: ['leads', 'customers', 'properties', 'bookings', 'projects'],
  maxResults: 50,
  cacheTTL: 30, // 30 seconds
  minQueryLength: 2,
};

// ============================================
// Search Service
// ============================================

class SearchService {
  private config: SearchConfig;

  constructor(config: Partial<SearchConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Normalize search query for consistent caching
   */
  private normalizeQuery(query: string): string {
    return query
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/[^\w\s@.-]/g, '');
  }

  /**
   * Generate cache key from query and context
   */
  private getCacheKey(query: string, types: SearchableEntity[], role?: string): string {
    const normalized = this.normalizeQuery(query);
    const typesStr = types.sort().join(',');
    const roleStr = role || 'public';
    const hash = crypto
      .createHash('md5')
      .update(`${normalized}:${typesStr}:${roleStr}`)
      .digest('hex');
    return `search:${hash}`;
  }

  /**
   * Main search method
   */
  async search(query: SearchQuery, ctx: RequestContext): Promise<Result<SearchResults>> {
    try {
      // Validate query length
      if (query.term.length < this.config.minQueryLength) {
        return {
          success: true,
          data: {
            results: [],
            total: 0,
            page: query.page || 1,
            limit: query.limit || 20,
            queryHash: '',
          },
        };
      }

      const types = query.types || this.config.entities;
      const cacheKey = this.getCacheKey(query.term, types, ctx.userRole);

      // Check cache first
      const cached = await this.getFromCache(cacheKey);
      if (cached) {
        console.log('[Search] Cache hit for:', query.term);
        return {
          success: true,
          data: {
            ...cached,
            page: query.page || 1,
            limit: query.limit || 20,
            queryHash: cacheKey,
          },
        };
      }

      console.log('[Search] Cache miss, querying DB for:', query.term);

      // Query database
      const results = await this.queryDatabase(query.term, types, ctx);
      
      // Cache results
      await this.cacheResults(cacheKey, results);

      return {
        success: true,
        data: {
          ...results,
          page: query.page || 1,
          limit: query.limit || 20,
          queryHash: cacheKey,
        },
      };
    } catch (error) {
      console.error('[Search] Error:', error);
      return {
        success: false,
        error: {
          code: 'SEARCH_ERROR',
          message: 'Search operation failed',
          statusCode: 500,
        },
      };
    }
  }

  /**
   * Get cached results
   */
  private async getFromCache(key: string): Promise<Omit<SearchResults, 'page' | 'limit' | 'queryHash'> | null> {
    try {
      const cached = await redis.get(key);
      if (!cached) return null;

      const entry: SearchCacheEntry = JSON.parse(cached);
      
      // Check if cache is still valid
      if (Date.now() - entry.cachedAt > this.config.cacheTTL * 1000) {
        await redis.del(key);
        return null;
      }

      return {
        results: entry.results,
        total: entry.total,
      };
    } catch {
      return null;
    }
  }

  /**
   * Cache search results
   */
  private async cacheResults(
    key: string,
    results: Omit<SearchResults, 'page' | 'limit' | 'queryHash'>
  ): Promise<void> {
    try {
      const entry: SearchCacheEntry = {
        results: results.results,
        total: results.total,
        cachedAt: Date.now(),
      };
      await redis.setex(key, this.config.cacheTTL, JSON.stringify(entry));
    } catch (error) {
      console.error('[Search] Cache write error:', error);
    }
  }

  /**
   * Query database for each entity type
   */
  private async queryDatabase(
    term: string,
    types: SearchableEntity[],
    ctx: RequestContext
  ): Promise<Omit<SearchResults, 'page' | 'limit' | 'queryHash'>> {
    const normalized = this.normalizeQuery(term);
    const searchPattern = `%${normalized}%`;
    
    const results: SearchResultItem[] = [];
    
    // Run searches in parallel
    const searchPromises = types.map(type => this.searchEntity(type, searchPattern, ctx));
    const searchResults = await Promise.all(searchPromises);
    
    // Combine and flatten results
    for (const entityResults of searchResults) {
      results.push(...entityResults);
    }

    // Sort by relevance (exact match first, then partial)
    results.sort((a, b) => {
      const aExact = a.title.toLowerCase().includes(normalized) ? 0 : 1;
      const bExact = b.title.toLowerCase().includes(normalized) ? 0 : 1;
      return aExact - bExact;
    });

    // Limit results
    const limited = results.slice(0, this.config.maxResults);

    return {
      results: limited,
      total: results.length,
    };
  }

  /**
   * Search specific entity type
   */
  private async searchEntity(
    type: SearchableEntity,
    pattern: string,
    ctx: RequestContext
  ): Promise<SearchResultItem[]> {
    try {
      switch (type) {
        case 'leads':
          return await this.searchLeads(pattern, ctx);
        case 'customers':
          return await this.searchCustomers(pattern, ctx);
        case 'properties':
          return await this.searchProperties(pattern, ctx);
        case 'bookings':
          return await this.searchBookings(pattern, ctx);
        case 'projects':
          return await this.searchProjects(pattern, ctx);
        default:
          return [];
      }
    } catch (error) {
      console.error(`[Search] Error searching ${type}:`, error);
      return [];
    }
  }

  private async searchLeads(pattern: string, ctx: RequestContext): Promise<SearchResultItem[]> {
    const leads = await db.lead.findMany({
      where: {
        OR: [
          { name: { contains: pattern.replace(/%/g, ''), mode: 'insensitive' } },
          { email: { contains: pattern.replace(/%/g, ''), mode: 'insensitive' } },
          { phone: { contains: pattern.replace(/%/g, ''), mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        priority: true,
        project: { select: { name: true } },
      },
      take: 10,
    });

    return leads.map(lead => ({
      id: lead.id,
      type: 'leads' as const,
      title: lead.name,
      subtitle: lead.email || lead.phone,
      data: {
        status: lead.status,
        priority: lead.priority,
        project: lead.project?.name,
      },
    }));
  }

  private async searchCustomers(pattern: string, ctx: RequestContext): Promise<SearchResultItem[]> {
    const customers = await db.customer.findMany({
      where: {
        OR: [
          { name: { contains: pattern.replace(/%/g, ''), mode: 'insensitive' } },
          { email: { contains: pattern.replace(/%/g, ''), mode: 'insensitive' } },
          { phone: { contains: pattern.replace(/%/g, ''), mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        type: true,
      },
      take: 10,
    });

    return customers.map(customer => ({
      id: customer.id,
      type: 'customers' as const,
      title: customer.name,
      subtitle: customer.email || customer.phone,
      data: {
        type: customer.type,
      },
    }));
  }

  private async searchProperties(pattern: string, ctx: RequestContext): Promise<SearchResultItem[]> {
    const properties = await db.property.findMany({
      where: {
        OR: [
          { unitNumber: { contains: pattern.replace(/%/g, ''), mode: 'insensitive' } },
          { configuration: { contains: pattern.replace(/%/g, ''), mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        unitNumber: true,
        configuration: true,
        status: true,
        totalAmount: true,
        project: { select: { name: true } },
        tower: { select: { name: true } },
      },
      take: 10,
    });

    return properties.map(property => ({
      id: property.id,
      type: 'properties' as const,
      title: `${property.unitNumber} - ${property.configuration}`,
      subtitle: `${property.project?.name} ${property.tower ? `- ${property.tower.name}` : ''}`,
      data: {
        status: property.status,
        price: property.totalAmount,
      },
    }));
  }

  private async searchBookings(pattern: string, ctx: RequestContext): Promise<SearchResultItem[]> {
    const bookings = await db.booking.findMany({
      where: {
        OR: [
          { bookingNumber: { contains: pattern.replace(/%/g, ''), mode: 'insensitive' } },
          { agreementNumber: { contains: pattern.replace(/%/g, ''), mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        bookingNumber: true,
        status: true,
        totalAmount: true,
        property: {
          select: {
            unitNumber: true,
            project: { select: { name: true } },
          },
        },
      },
      take: 10,
    });

    return bookings.map(booking => ({
      id: booking.id,
      type: 'bookings' as const,
      title: `Booking ${booking.bookingNumber}`,
      subtitle: `${booking.property?.unitNumber} - ${booking.property?.project?.name}`,
      data: {
        status: booking.status,
        amount: booking.totalAmount,
      },
    }));
  }

  private async searchProjects(pattern: string, ctx: RequestContext): Promise<SearchResultItem[]> {
    const projects = await db.project.findMany({
      where: {
        OR: [
          { name: { contains: pattern.replace(/%/g, ''), mode: 'insensitive' } },
          { code: { contains: pattern.replace(/%/g, ''), mode: 'insensitive' } },
          { location: { contains: pattern.replace(/%/g, ''), mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        name: true,
        code: true,
        status: true,
        city: true,
      },
      take: 10,
    });

    return projects.map(project => ({
      id: project.id,
      type: 'projects' as const,
      title: project.name,
      subtitle: `${project.code} - ${project.city}`,
      data: {
        status: project.status,
      },
    }));
  }

  /**
   * Get search suggestions (autocomplete)
   */
  async getSuggestions(query: string, ctx: RequestContext): Promise<string[]> {
    if (query.length < 2) return [];

    const normalized = this.normalizeQuery(query);
    const cacheKey = `suggestions:${normalized}`;

    // Check cache
    const cached = await redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    // Get suggestions from recent searches
    const recentSearches = await redis.zrangebyscore(
      `recent_searches:${ctx.userId || 'anonymous'}`,
      Date.now() - 7 * 24 * 60 * 60 * 1000, // Last 7 days
      '+inf',
      'WITHSCORES'
    );

    const suggestions: string[] = [];
    for (let i = 0; i < recentSearches.length; i += 2) {
      const term = recentSearches[i];
      if (term.toLowerCase().startsWith(normalized)) {
        suggestions.push(term);
      }
    }

    // Cache suggestions
    await redis.setex(cacheKey, 60, JSON.stringify(suggestions.slice(0, 5)));

    return suggestions.slice(0, 5);
  }

  /**
   * Record search for suggestions
   */
  async recordSearch(query: string, userId?: string): Promise<void> {
    const key = `recent_searches:${userId || 'anonymous'}`;
    await redis.zadd(key, Date.now(), query);
    await redis.expire(key, 7 * 24 * 60 * 60); // 7 days
  }

  /**
   * Invalidate search cache for specific entity
   */
  async invalidateCache(entityType?: SearchableEntity): Promise<void> {
    try {
      const pattern = entityType ? `search:*${entityType}*` : 'search:*';
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
        console.log(`[Search] Invalidated ${keys.length} cache keys`);
      }
    } catch (error) {
      console.error('[Search] Cache invalidation error:', error);
    }
  }
}

// Export singleton
export const searchService = new SearchService();
export default searchService;
