/**
 * ============================================
 * SEARCH API - BORING AND FAST
 * ============================================
 * 
 * 1. Normalize query
 * 2. Hash query + user role
 * 3. Check Redis
 * 4. Query DB only if needed
 * 5. Return slim DTO
 */

import { NextRequest, NextResponse } from 'next/server';
import { searchService } from '@/lib/shared/search-service';
import { 
  SearchSchema, 
  enforceRateLimit, 
  getRateLimitIdentifier,
  Errors,
  ErrorCodes,
  handleError,
} from '@/lib/shared';
import { optionalAuth, getRequestContext } from '@/lib/auth/cookies';
import { AnalyticsQueue } from '@/lib/shared/analytics-queue';

// ============================================
// GET /api/search - Global Search
// ============================================

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Get query parameters
    const { searchParams } = new URL(request.url);
    
    // Parse and validate input
    const parseResult = SearchSchema.safeParse({
      q: searchParams.get('q'),
      types: searchParams.get('types')?.split(','),
      page: searchParams.get('page'),
      limit: searchParams.get('limit'),
    });
    
    if (!parseResult.success) {
      return NextResponse.json({
        success: false,
        error: {
          code: ErrorCodes.VALIDATION_ERROR.code,
          message: 'Invalid search parameters',
          details: parseResult.error.flatten(),
        },
      }, { status: 400 });
    }
    
    const { q, types, page, limit } = parseResult.data;
    
    // Get user context (optional)
    const user = await optionalAuth(request);
    const ctx = getRequestContext(request, user || undefined);
    
    // Rate limiting
    const identifier = getRateLimitIdentifier(user?.id, ctx.ipAddress);
    
    try {
      await enforceRateLimit(identifier, 'search', 'API_SEARCH');
    } catch (error: any) {
      return NextResponse.json({
        success: false,
        error: {
          code: ErrorCodes.SEARCH_RATE_LIMITED.code,
          message: 'Search rate limit exceeded. Please slow down.',
          retryAfter: error.retryAfter || 60,
        },
      }, { 
        status: 429,
        headers: {
          'Retry-After': (error.retryAfter || 60).toString(),
        },
      });
    }
    
    // Execute search
    const result = await searchService.search(
      { term: q, types, page, limit },
      ctx
    );
    
    if (!result.success) {
      const error = handleError(result.error);
      return NextResponse.json({
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      }, { status: error.statusCode });
    }
    
    // Record search for analytics (fire and forget)
    AnalyticsQueue.trackSearch(q, result.data.total, user?.id).catch(() => {});
    
    // Record search for suggestions
    searchService.recordSearch(q, user?.id).catch(() => {});
    
    const queryTime = Date.now() - startTime;
    
    // Build response with proper headers
    const response = NextResponse.json({
      success: true,
      data: result.data,
      meta: {
        query: q,
        queryTime,
        cached: result.data.queryHash ? true : false,
      },
    });
    
    // Add cache headers
    response.headers.set('X-Query-Time', `${queryTime}ms`);
    response.headers.set('X-Cache', result.data.queryHash ? 'HIT' : 'MISS');
    
    return response;
    
  } catch (error) {
    console.error('[Search API] Error:', error);
    const appError = handleError(error);
    
    return NextResponse.json({
      success: false,
      error: {
        code: appError.code,
        message: appError.message,
      },
    }, { status: appError.statusCode });
  }
}

// ============================================
// GET /api/search/suggestions - Autocomplete
// ============================================

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query } = body;
    
    if (!query || query.length < 2) {
      return NextResponse.json({
        success: true,
        data: [],
      });
    }
    
    const user = await optionalAuth(request);
    const suggestions = await searchService.getSuggestions(query, {
      userId: user?.id,
      userRole: user?.roleCode,
    } as any);
    
    return NextResponse.json({
      success: true,
      data: suggestions,
    });
    
  } catch (error) {
    return NextResponse.json({
      success: true,
      data: [],
    });
  }
}
