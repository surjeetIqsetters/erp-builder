/**
 * ============================================
 * SINGLE SITE VISIT API
 * ============================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { siteVisitService, CompleteSiteVisitInput } from '@/services/site-visit.service';
import { requireAuth } from '@/lib/auth/cookies';

// GET /api/site-visits/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);

    const { id } = await params;
    const visit = await siteVisitService.getVisitById(id);
    
    return NextResponse.json(visit);
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('not found')) {
      return NextResponse.json({ error: 'Site visit not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to fetch site visit' }, { status: 500 });
  }
}

// PUT /api/site-visits/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);

    const { id } = await params;
    const body = await request.json();
    
    const visit = await siteVisitService.updateVisit(id, {
      scheduledDate: body.scheduledDate ? new Date(body.scheduledDate) : undefined,
      salesPersonId: body.salesPersonId,
      accompanyingPersonId: body.accompanyingPersonId,
      pickupRequired: body.pickupRequired,
      pickupLocation: body.pickupLocation,
      notes: body.notes,
    });
    
    return NextResponse.json(visit);
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('not found')) {
      return NextResponse.json({ error: 'Site visit not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to update site visit' }, { status: 500 });
  }
}

// DELETE /api/site-visits/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);

    const { id } = await params;
    await siteVisitService.deleteVisit(id);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('not found')) {
      return NextResponse.json({ error: 'Site visit not found' }, { status: 404 });
    }
    if ((error as Error).message?.includes('Cannot delete')) {
      return NextResponse.json({ error: (error as Error).message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to delete site visit' }, { status: 500 });
  }
}

// PATCH /api/site-visits/[id]
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);

    const { id } = await params;
    const body = await request.json();
    const { action, data } = body;

    let visit;

    switch (action) {
      case 'reschedule':
        visit = await siteVisitService.rescheduleVisit(id, new Date(data.newDate));
        break;
      case 'complete':
        const completeInput: CompleteSiteVisitInput = {
          feedback: data.feedback,
          interested: data.interested,
          interestLevel: data.interestLevel,
        };
        visit = await siteVisitService.completeVisit(id, completeInput);
        break;
      case 'noShow':
        visit = await siteVisitService.markNoShow(id);
        break;
      case 'cancel':
        visit = await siteVisitService.cancelVisit(id, data?.reason);
        break;
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    return NextResponse.json(visit);
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Failed to perform action', message: (error as Error).message }, { status: 500 });
  }
}
