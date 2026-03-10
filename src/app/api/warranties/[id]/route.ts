/**
 * ============================================
 * SINGLE WARRANTY API
 * ============================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { warrantyService } from '@/services/warranty.service';
import { requireAuth } from '@/lib/auth/cookies';

// GET /api/warranties/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);

    const { id } = await params;
    const warranty = await warrantyService.getWarrantyById(id);
    
    return NextResponse.json(warranty);
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('not found')) {
      return NextResponse.json({ error: 'Warranty not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to fetch warranty' }, { status: 500 });
  }
}

// PUT /api/warranties/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);

    const { id } = await params;
    const body = await request.json();
    
    const warranty = await warrantyService.updateWarranty(id, {
      endDate: body.endDate ? new Date(body.endDate) : undefined,
      coverage: body.coverage,
      terms: body.terms,
      provider: body.provider,
      providerContact: body.providerContact,
    });
    
    return NextResponse.json(warranty);
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('not found')) {
      return NextResponse.json({ error: 'Warranty not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to update warranty' }, { status: 500 });
  }
}

// DELETE /api/warranties/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);

    const { id } = await params;
    await warrantyService.deleteWarranty(id);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('not found')) {
      return NextResponse.json({ error: 'Warranty not found' }, { status: 404 });
    }
    if ((error as Error).message?.includes('Cannot delete')) {
      return NextResponse.json({ error: (error as Error).message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to delete warranty' }, { status: 500 });
  }
}

// PATCH /api/warranties/[id]
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);

    const { id } = await params;
    const body = await request.json();
    const { action, data } = body;

    let result;

    switch (action) {
      case 'extend':
        result = await warrantyService.extendWarranty(id, new Date(data.newEndDate));
        break;
      case 'createClaim':
        result = await warrantyService.createClaim({
          warrantyId: id,
          issueType: data.issueType,
          description: data.description,
          reportedById: user.id,
          priority: data.priority,
        });
        break;
      case 'getClaims':
        result = await warrantyService.getClaimsByWarranty(id);
        return NextResponse.json({ claims: result });
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Failed to perform action', message: (error as Error).message }, { status: 500 });
  }
}
