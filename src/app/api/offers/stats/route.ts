/**
 * Offers Stats API Route
 * 
 * Returns aggregated statistics for offers and discounts
 */

import { NextResponse } from 'next/server';
import { offerService } from '@/services/offer.service';
import { optionalAuth } from '@/lib/auth/cookies';

/**
 * GET /api/offers/stats
 * Get offer statistics
 */
export async function GET() {
  try {
    const stats = await offerService.getOfferStats();
    
    return NextResponse.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Error fetching offer stats:', error);
    return NextResponse.json(
      { success: false, error: { message: 'Failed to fetch offer statistics' } },
      { status: 500 }
    );
  }
}
