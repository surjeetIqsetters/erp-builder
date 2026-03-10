/**
 * ============================================
 * WARRANTIES API
 * ============================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { warrantyService, CreateWarrantyInput, WarrantyQueryInput } from '@/services/warranty.service';
import { optionalAuth, requireAuth } from '@/lib/auth/cookies';

// GET /api/warranties
export async function GET(request: NextRequest) {
  try {
    await optionalAuth(request);

    const searchParams = request.nextUrl.searchParams;
    
    const query: WarrantyQueryInput = {
      page: parseInt(searchParams.get('page') || '1'),
      limit: parseInt(searchParams.get('limit') || '20'),
      sortBy: searchParams.get('sortBy') || 'createdAt',
      sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc') || 'desc',
      bookingId: searchParams.get('bookingId') || undefined,
      propertyId: searchParams.get('propertyId') || undefined,
      customerId: searchParams.get('customerId') || undefined,
      type: searchParams.get('type')?.split(','),
      status: searchParams.get('status')?.split(','),
      expiringWithin: searchParams.get('expiringWithin') ? parseInt(searchParams.get('expiringWithin')!) : undefined,
    };

    const result = await warrantyService.getWarranties(query);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch warranties' }, { status: 500 });
  }
}

// POST /api/warranties
export async function POST(request: NextRequest) {
  try {
    await requireAuth(request);

    const body = await request.json();
    
    const input: CreateWarrantyInput = {
      bookingId: body.bookingId,
      propertyId: body.propertyId,
      customerId: body.customerId,
      type: body.type,
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
      coverage: body.coverage,
      terms: body.terms,
      provider: body.provider,
      providerContact: body.providerContact,
    };

    const warranty = await warrantyService.createWarranty(input);
    return NextResponse.json(warranty, { status: 201 });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('validation')) {
      return NextResponse.json({ error: 'Validation failed', message: (error as Error).message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create warranty' }, { status: 500 });
  }
}
