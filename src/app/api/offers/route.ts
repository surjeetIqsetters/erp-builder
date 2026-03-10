/**
 * Offers API Route
 * 
 * Architecture Decision Record (ADR):
 * - RESTful API design with proper HTTP methods
 * - Authentication required for all endpoints
 * - Role-based access control for write operations
 * - Comprehensive error handling with appropriate status codes
 * - Pagination support for list endpoints
 */

import { NextRequest, NextResponse } from 'next/server';
import { offerService, OfferFilters, CreateOfferInput } from '@/services/offer.service';
import { requireAuth, optionalAuth } from '@/lib/auth/cookies';

/**
 * GET /api/offers
 * List all offers with optional filters
 * 
 * Query params:
 * - status: Filter by status
 * - type: Filter by type
 * - category: Filter by category
 * - projectId: Filter by project
 * - active: Get only active offers
 * - search: Search by name/code
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20)
 */
export async function GET(request: NextRequest) {
  try {
    // Optional auth - public offers visible to all
    const user = await optionalAuth();
    
    const { searchParams } = new URL(request.url);
    
    const filters: OfferFilters = {};
    
    if (searchParams.get('status')) {
      filters.status = searchParams.get('status')!;
    }
    
    if (searchParams.get('type')) {
      filters.type = searchParams.get('type')!;
    }
    
    if (searchParams.get('category')) {
      filters.category = searchParams.get('category')!;
    }
    
    if (searchParams.get('projectId')) {
      filters.projectId = searchParams.get('projectId')!;
    }
    
    if (searchParams.get('active') === 'true') {
      filters.active = true;
    }
    
    if (searchParams.get('search')) {
      filters.search = searchParams.get('search')!;
    }
    
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    
    // If requesting active offers for public display, use cached endpoint
    if (filters.active && !user) {
      const offers = await offerService.getActiveOffers(filters.projectId);
      return NextResponse.json({
        success: true,
        data: offers,
      });
    }
    
    const result = await offerService.getOffers(filters, page, limit);
    
    return NextResponse.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching offers:', error);
    return NextResponse.json(
      { success: false, error: { message: 'Failed to fetch offers' } },
      { status: 500 }
    );
  }
}

/**
 * POST /api/offers
 * Create a new offer
 * 
 * Requires: SALES_MANAGER, FINANCE_MANAGER, SUPER_ADMIN, or PLATFORM_OWNER role
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    
    // Check permissions
    const allowedRoles = ['SALES_MANAGER', 'FINANCE_MANAGER', 'SUPER_ADMIN', 'PLATFORM_OWNER'];
    const userRole = user.currentRole?.code?.toUpperCase();
    
    if (!allowedRoles.includes(userRole || '')) {
      return NextResponse.json(
        { success: false, error: { message: 'Insufficient permissions to create offers' } },
        { status: 403 }
      );
    }
    
    const body = await request.json();
    
    // Validate required fields
    const requiredFields = ['offerCode', 'name', 'type', 'category', 'discountType', 'discountValue', 'startDate', 'endDate'];
    const missingFields = requiredFields.filter(field => !body[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { success: false, error: { message: `Missing required fields: ${missingFields.join(', ')}` } },
        { status: 400 }
      );
    }
    
    // Validate offer code format
    if (!/^[A-Z0-9_]{3,20}$/.test(body.offerCode)) {
      return NextResponse.json(
        { success: false, error: { message: 'Offer code must be 3-20 uppercase letters, numbers, or underscores' } },
        { status: 400 }
      );
    }
    
    const input: CreateOfferInput = {
      offerCode: body.offerCode.toUpperCase(),
      name: body.name,
      description: body.description,
      type: body.type,
      category: body.category,
      discountType: body.discountType,
      discountValue: parseFloat(body.discountValue),
      maxDiscountAmount: body.maxDiscountAmount ? parseFloat(body.maxDiscountAmount) : undefined,
      minBookingAmount: body.minBookingAmount ? parseFloat(body.minBookingAmount) : undefined,
      projectIds: body.projectIds,
      propertyIds: body.propertyIds,
      propertyTypes: body.propertyTypes,
      customerSegments: body.customerSegments,
      channelPartnerOnly: body.channelPartnerOnly,
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
      isLimitedTime: body.isLimitedTime,
      maxUsage: body.maxUsage ? parseInt(body.maxUsage) : undefined,
      maxUsagePerCustomer: body.maxUsagePerCustomer ? parseInt(body.maxUsagePerCustomer) : undefined,
      isStackable: body.isStackable,
      stackableWith: body.stackableWith,
      freebies: body.freebies,
      cashbackAmount: body.cashbackAmount ? parseFloat(body.cashbackAmount) : undefined,
      cashbackType: body.cashbackType,
      cashbackValue: body.cashbackValue ? parseFloat(body.cashbackValue) : undefined,
      termsAndConditions: body.termsAndConditions,
      disclaimer: body.disclaimer,
      bannerImage: body.bannerImage,
      bannerText: body.bannerText,
      showOnWebsite: body.showOnWebsite,
      showOnPortal: body.showOnPortal,
      highlightColor: body.highlightColor,
      priority: body.priority ? parseInt(body.priority) : undefined,
      requiresApproval: body.requiresApproval,
      createdById: user.id,
    };
    
    const offer = await offerService.createOffer(input);
    
    return NextResponse.json({
      success: true,
      data: offer,
      message: 'Offer created successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating offer:', error);
    
    if (error.message.includes('already exists')) {
      return NextResponse.json(
        { success: false, error: { message: error.message } },
        { status: 409 }
      );
    }
    
    if (error.message.includes('must be after') || error.message.includes('must be greater')) {
      return NextResponse.json(
        { success: false, error: { message: error.message } },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { success: false, error: { message: 'Failed to create offer' } },
      { status: 500 }
    );
  }
}
