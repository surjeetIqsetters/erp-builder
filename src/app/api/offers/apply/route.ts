/**
 * Offer Apply API Route
 * 
 * Apply an offer to a booking/quotation
 */

import { NextRequest, NextResponse } from 'next/server';
import { offerService, ApplyOfferInput } from '@/services/offer.service';
import { requireAuth } from '@/lib/auth/cookies';

/**
 * POST /api/offers/apply
 * Apply an offer to a booking/quotation
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    
    const body = await request.json();
    
    // Validate required fields
    const requiredFields = ['offerCode', 'referenceType', 'referenceId', 'customerId', 'bookingAmount'];
    const missingFields = requiredFields.filter(field => !body[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { success: false, error: { message: `Missing required fields: ${missingFields.join(', ')}` } },
        { status: 400 }
      );
    }
    
    // Validate referenceType
    if (!['BOOKING', 'QUOTATION'].includes(body.referenceType)) {
      return NextResponse.json(
        { success: false, error: { message: 'referenceType must be BOOKING or QUOTATION' } },
        { status: 400 }
      );
    }
    
    const input: ApplyOfferInput = {
      offerCode: body.offerCode.toUpperCase(),
      referenceType: body.referenceType,
      referenceId: body.referenceId,
      customerId: body.customerId,
      propertyId: body.propertyId,
      projectId: body.projectId,
      bookingAmount: parseFloat(body.bookingAmount),
      appliedById: user.id,
    };
    
    const result = await offerService.applyOffer(input);
    
    return NextResponse.json({
      success: true,
      data: {
        usage: result.usage,
        discountAmount: result.discountAmount,
        warnings: result.warnings,
      },
      message: 'Offer applied successfully',
    });
  } catch (error: any) {
    console.error('Error applying offer:', error);
    
    if (error.message.includes('Invalid offer') || 
        error.message.includes('already used') ||
        error.message.includes('already applied') ||
        error.message.includes('Minimum booking') ||
        error.message.includes('not applicable')) {
      return NextResponse.json(
        { success: false, error: { message: error.message } },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { success: false, error: { message: 'Failed to apply offer' } },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/offers/apply
 * Remove an applied offer from a booking/quotation
 */
export async function DELETE(request: NextRequest) {
  try {
    const user = await requireAuth();
    
    const { searchParams } = new URL(request.url);
    const referenceType = searchParams.get('referenceType');
    const referenceId = searchParams.get('referenceId');
    
    if (!referenceType || !referenceId) {
      return NextResponse.json(
        { success: false, error: { message: 'referenceType and referenceId are required' } },
        { status: 400 }
      );
    }
    
    const result = await offerService.removeOffer(referenceType, referenceId);
    
    return NextResponse.json({
      success: true,
      message: 'Offer removed successfully',
    });
  } catch (error: any) {
    console.error('Error removing offer:', error);
    
    if (error.message === 'No active offer found') {
      return NextResponse.json(
        { success: false, error: { message: error.message } },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { success: false, error: { message: 'Failed to remove offer' } },
      { status: 500 }
    );
  }
}
