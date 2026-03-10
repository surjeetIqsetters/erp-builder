/**
 * Single Offer API Route
 * 
 * Handles GET, PUT, DELETE for individual offers
 */

import { NextRequest, NextResponse } from 'next/server';
import { offerService } from '@/services/offer.service';
import { requireAuth, optionalAuth } from '@/lib/auth/cookies';

interface RouteParams {
  params: { id: string };
}

/**
 * GET /api/offers/[id]
 * Get a single offer by ID or code
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await optionalAuth();
    
    const offer = await offerService.getOffer(params.id);
    
    if (!offer) {
      return NextResponse.json(
        { success: false, error: { message: 'Offer not found' } },
        { status: 404 }
      );
    }
    
    // Check if user can view this offer
    if (offer.status !== 'ACTIVE' && !user) {
      return NextResponse.json(
        { success: false, error: { message: 'Offer not found' } },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: offer,
    });
  } catch (error) {
    console.error('Error fetching offer:', error);
    return NextResponse.json(
      { success: false, error: { message: 'Failed to fetch offer' } },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/offers/[id]
 * Update an offer
 * 
 * Requires: SALES_MANAGER, FINANCE_MANAGER, SUPER_ADMIN, or PLATFORM_OWNER role
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth();
    
    // Check permissions
    const allowedRoles = ['SALES_MANAGER', 'FINANCE_MANAGER', 'SUPER_ADMIN', 'PLATFORM_OWNER'];
    const userRole = user.currentRole?.code?.toUpperCase();
    
    if (!allowedRoles.includes(userRole || '')) {
      return NextResponse.json(
        { success: false, error: { message: 'Insufficient permissions to update offers' } },
        { status: 403 }
      );
    }
    
    const body = await request.json();
    
    // Prepare update data
    const updateData: any = {};
    
    if (body.name) updateData.name = body.name;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.type) updateData.type = body.type;
    if (body.category) updateData.category = body.category;
    if (body.discountType) updateData.discountType = body.discountType;
    if (body.discountValue) updateData.discountValue = parseFloat(body.discountValue);
    if (body.maxDiscountAmount !== undefined) updateData.maxDiscountAmount = parseFloat(body.maxDiscountAmount);
    if (body.minBookingAmount !== undefined) updateData.minBookingAmount = parseFloat(body.minBookingAmount);
    if (body.projectIds) updateData.projectIds = body.projectIds;
    if (body.propertyIds) updateData.propertyIds = body.propertyIds;
    if (body.propertyTypes) updateData.propertyTypes = body.propertyTypes;
    if (body.customerSegments) updateData.customerSegments = body.customerSegments;
    if (body.channelPartnerOnly !== undefined) updateData.channelPartnerOnly = body.channelPartnerOnly;
    if (body.startDate) updateData.startDate = new Date(body.startDate);
    if (body.endDate) updateData.endDate = new Date(body.endDate);
    if (body.isLimitedTime !== undefined) updateData.isLimitedTime = body.isLimitedTime;
    if (body.maxUsage !== undefined) updateData.maxUsage = parseInt(body.maxUsage);
    if (body.maxUsagePerCustomer) updateData.maxUsagePerCustomer = parseInt(body.maxUsagePerCustomer);
    if (body.isStackable !== undefined) updateData.isStackable = body.isStackable;
    if (body.stackableWith) updateData.stackableWith = body.stackableWith;
    if (body.freebies) updateData.freebies = body.freebies;
    if (body.termsAndConditions) updateData.termsAndConditions = body.termsAndConditions;
    if (body.disclaimer) updateData.disclaimer = body.disclaimer;
    if (body.bannerImage) updateData.bannerImage = body.bannerImage;
    if (body.bannerText) updateData.bannerText = body.bannerText;
    if (body.showOnWebsite !== undefined) updateData.showOnWebsite = body.showOnWebsite;
    if (body.showOnPortal !== undefined) updateData.showOnPortal = body.showOnPortal;
    if (body.highlightColor) updateData.highlightColor = body.highlightColor;
    if (body.priority !== undefined) updateData.priority = parseInt(body.priority);
    if (body.requiresApproval !== undefined) updateData.requiresApproval = body.requiresApproval;
    if (body.status) updateData.status = body.status;
    
    const offer = await offerService.updateOffer(params.id, updateData);
    
    return NextResponse.json({
      success: true,
      data: offer,
      message: 'Offer updated successfully',
    });
  } catch (error: any) {
    console.error('Error updating offer:', error);
    
    if (error.message === 'Offer not found') {
      return NextResponse.json(
        { success: false, error: { message: error.message } },
        { status: 404 }
      );
    }
    
    if (error.message.includes('Cannot modify discount')) {
      return NextResponse.json(
        { success: false, error: { message: error.message } },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { success: false, error: { message: 'Failed to update offer' } },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/offers/[id]
 * Delete an offer (soft delete for used offers)
 * 
 * Requires: SALES_MANAGER, FINANCE_MANAGER, SUPER_ADMIN, or PLATFORM_OWNER role
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth();
    
    // Check permissions
    const allowedRoles = ['SALES_MANAGER', 'FINANCE_MANAGER', 'SUPER_ADMIN', 'PLATFORM_OWNER'];
    const userRole = user.currentRole?.code?.toUpperCase();
    
    if (!allowedRoles.includes(userRole || '')) {
      return NextResponse.json(
        { success: false, error: { message: 'Insufficient permissions to delete offers' } },
        { status: 403 }
      );
    }
    
    const result = await offerService.deleteOffer(params.id);
    
    return NextResponse.json({
      success: true,
      message: result.message,
    });
  } catch (error: any) {
    console.error('Error deleting offer:', error);
    
    if (error.message === 'Offer not found') {
      return NextResponse.json(
        { success: false, error: { message: error.message } },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { success: false, error: { message: 'Failed to delete offer' } },
      { status: 500 }
    );
  }
}
