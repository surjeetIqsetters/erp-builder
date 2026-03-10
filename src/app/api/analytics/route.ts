/**
 * ============================================
 * ANALYTICS API ROUTES
 * ============================================
 * 
 * Protected with:
 * - Query optimization
 * - Throttling for heavy queries
 * - Caching
 * - Rate limiting headers
 */

import { NextRequest, NextResponse } from 'next/server';
import { AnalyticsService } from '@/lib/analytics/service';
import { CacheService, CACHE_PREFIXES, CACHE_TTL } from '@/lib/redis';
import { queryOptimizer } from '@/lib/query-optimizer';
import { RateLimiter, RATE_LIMITS, getRateLimitHeaders } from '@/lib/rate-limit';

// ============================================
// Helper to get client identifier
// ============================================
function getClientId(request: NextRequest): string {
  return (
    request.headers.get('x-user-id') ||
    request.headers.get('x-forwarded-for') ||
    request.headers.get('x-real-ip') ||
    'anonymous'
  );
}

// ============================================
// Helper to check rate limit
// ============================================
async function checkRateLimit(request: NextRequest): Promise<{ allowed: boolean; headers: Record<string, string> }> {
  const clientId = getClientId(request);
  const result = await RateLimiter.checkLimit(
    `${clientId}:analytics`,
    RATE_LIMITS.READ
  );
  
  return {
    allowed: result.allowed,
    headers: getRateLimitHeaders(result),
  };
}

// ============================================
// GET /api/analytics - Full Dashboard Analytics
// ============================================
export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Rate limit check
    const { allowed, headers: rateLimitHeaders } = await checkRateLimit(request);
    
    if (!allowed) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Too many requests. Please wait before fetching analytics again.',
          code: 'RATE_LIMITED',
        },
        { 
          status: 429,
          headers: rateLimitHeaders,
        }
      );
    }
    
    const { searchParams } = new URL(request.url);
    const endpoint = searchParams.get('type') || 'dashboard';
    
    // Minimum cache TTL for analytics (prevents hammering)
    const minCacheTTL = endpoint === 'dashboard' ? CACHE_TTL.MEDIUM : CACHE_TTL.SHORT;
    
    // Check cache first
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}${endpoint}`;
    const cached = await CacheService.get(cacheKey);
    
    if (cached) {
      const response = NextResponse.json({ 
        success: true, 
        data: cached, 
        cached: true,
        queryTime: Date.now() - startTime,
      });
      
      // Add rate limit headers
      Object.entries(rateLimitHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      response.headers.set('X-Cache', 'HIT');
      
      return response;
    }
    
    let data: unknown;
    
    // Execute with query protection
    switch (endpoint) {
      case 'kpi':
        data = await AnalyticsService.getKPISummary({
          projectId: searchParams.get('projectId') || undefined,
          salesPersonId: searchParams.get('salesPersonId') || undefined,
          startDate: searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : undefined,
          endDate: searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : undefined,
        });
        break;
        
      case 'revenue-trend':
        data = await AnalyticsService.getRevenueTrend(
          { projectId: searchParams.get('projectId') || undefined },
          parseInt(searchParams.get('months') || '12')
        );
        break;
        
      case 'lead-funnel':
        data = await AnalyticsService.getLeadFunnel();
        break;
        
      case 'sales-performance':
        data = await AnalyticsService.getSalesPerformance({
          startDate: searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : undefined,
          endDate: searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : undefined,
        });
        break;
        
      case 'projects':
        data = await AnalyticsService.getProjectAnalytics(searchParams.get('projectId') || undefined);
        break;
        
      case 'payments':
        data = await AnalyticsService.getPaymentAnalytics({
          projectId: searchParams.get('projectId') || undefined,
          startDate: searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : undefined,
          endDate: searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : undefined,
        });
        break;
        
      case 'predictive':
        data = await AnalyticsService.getPredictiveInsights();
        break;
        
      case 'dashboard':
      default:
        // Return all analytics combined - but with staggered queries to prevent DB overload
        const dashboardCacheKey = `${CACHE_PREFIXES.ANALYTICS}dashboard`;
        const dashboardCached = await CacheService.get(dashboardCacheKey);
        
        if (dashboardCached) {
          const response = NextResponse.json({ 
            success: true, 
            data: dashboardCached, 
            cached: true,
            queryTime: Date.now() - startTime,
          });
          Object.entries(rateLimitHeaders).forEach(([key, value]) => {
            response.headers.set(key, value);
          });
          response.headers.set('X-Cache', 'HIT');
          return response;
        }
        
        // Fetch data sequentially to prevent DB overload (instead of Promise.all)
        // This is intentional to protect the database
        const kpi = await AnalyticsService.getKPISummary();
        
        // Small delay between heavy queries
        await new Promise(resolve => setTimeout(resolve, 50));
        
        const revenueTrend = await AnalyticsService.getRevenueTrend({}, 12);
        
        await new Promise(resolve => setTimeout(resolve, 50));
        
        const leadFunnel = await AnalyticsService.getLeadFunnel();
        
        await new Promise(resolve => setTimeout(resolve, 50));
        
        const salesPerformance = await AnalyticsService.getSalesPerformance();
        
        await new Promise(resolve => setTimeout(resolve, 50));
        
        const projectAnalytics = await AnalyticsService.getProjectAnalytics();
        
        await new Promise(resolve => setTimeout(resolve, 50));
        
        const paymentAnalytics = await AnalyticsService.getPaymentAnalytics();
        
        await new Promise(resolve => setTimeout(resolve, 50));
        
        const insights = await AnalyticsService.getPredictiveInsights();
        
        data = {
          kpi,
          revenueTrend,
          leadFunnel,
          salesPerformance,
          projectAnalytics,
          paymentAnalytics,
          insights,
          lastUpdated: new Date().toISOString(),
        };
        
        await CacheService.set(dashboardCacheKey, data, CACHE_TTL.MEDIUM);
        break;
    }
    
    // Cache individual endpoints
    if (endpoint !== 'dashboard') {
      await CacheService.set(cacheKey, data, minCacheTTL);
    }
    
    // Build response with headers
    const response = NextResponse.json({ 
      success: true, 
      data,
      queryTime: Date.now() - startTime,
    });
    
    // Add protection headers
    Object.entries(rateLimitHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    response.headers.set('X-Cache', 'MISS');
    response.headers.set('X-Query-Time', `${Date.now() - startTime}ms`);
    
    return response;
    
  } catch (error) {
    console.error('Analytics API error:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch analytics data',
        queryTime: Date.now() - startTime,
      },
      { status: 500 }
    );
  }
}
