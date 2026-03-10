/**
 * Cache Invalidation API
 * POST /api/cache/invalidate
 * 
 * Invalidates cache by tags or patterns
 */

import { NextRequest, NextResponse } from 'next/server';
import { enhancedCache } from '@/lib/cache';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tags, pattern, key } = body;

    let invalidated = 0;

    if (key) {
      // Invalidate single key
      await enhancedCache.delete(key);
      invalidated = 1;
    } else if (tags && Array.isArray(tags)) {
      // Invalidate by tags
      invalidated = await enhancedCache.invalidateByTags(tags);
    } else if (pattern) {
      // Invalidate by pattern
      invalidated = await enhancedCache.invalidateByPattern(pattern);
    } else {
      return NextResponse.json(
        { success: false, error: 'Provide key, tags, or pattern' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { invalidated },
    });
  } catch (error) {
    console.error('Cache invalidation error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to invalidate cache' },
      { status: 500 }
    );
  }
}

export async function GET() {
  const metrics = enhancedCache.getMetrics();
  const tags = enhancedCache.getAllTags();
  
  return NextResponse.json({
    success: true,
    data: {
      metrics,
      tags,
    },
  });
}
