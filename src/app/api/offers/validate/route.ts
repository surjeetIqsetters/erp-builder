/**
 * Offer Validation API Route
 * 
 * Validates if an offer can be applied to a booking/quotation
 */

import { NextRequest, NextResponse } from 'next/server';
import { offerService, ApplyOfferInput } from '@/services/offer.service';
import { requireAuth } from '@/lib/auth/cookies';

/**
 * POST /api/offers/validate
 * Validate an offer for a booking/quotation
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    
    const body = await request.json();
    
    // Validate required fields
    const requiredFields = ['offerCode', 'bookingAmount', 'customerId'];
    const missingFields = requiredFields.filter(field => !body[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { success: false, error: { message: `Missing required fields: ${missingFields.join(', ')}` } },
        { status: 400 }
      );
    }
    
    const input: ApplyOfferInput = {
      offerCode: body.offerCode.toUpperCase(),
      referenceType: body.referenceType || 'BOOKING',
      referenceId: body.referenceId || 'temp',
      customerId: body.customerId,
      propertyId: body.propertyId,
      projectId: body.projectId,
      bookingAmount: parseFloat(body.bookingAmount),
    };
    
    const result = await offerService.validateOffer(input);
    
    return NextResponse.json({
      success: true,
      data: {
        valid: result.valid,
        offer: result.offer ? {
          id: result.offer.id,
          name: result.offer.name,
          offerCode: result.offer.offerCode,
          type: result.offer.type,
          discountType: result.offer.discountType,
          discountValue: result.offer.discountValue,
        } : null,
        discountAmount: result.discountAmount,
        error: result.error,
        warnings: result.warnings,
      },
    });
  } catch (error) {
    console.error('Error validating offer:', error);
    return NextResponse.json(
      { success: false, error: { message: 'Failed to validate offer' } },
      { status: 500 }
    );
  }
}
