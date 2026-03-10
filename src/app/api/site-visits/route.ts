/**
 * ============================================
 * SITE VISITS API
 * ============================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { siteVisitService, CreateSiteVisitInput, SiteVisitQueryInput } from '@/services/site-visit.service';
import { optionalAuth, requireAuth } from '@/lib/auth/cookies';

// GET /api/site-visits
export async function GET(request: NextRequest) {
  try {
    const user = await optionalAuth(request);

    const searchParams = request.nextUrl.searchParams;
    
    const query: SiteVisitQueryInput = {
      page: parseInt(searchParams.get('page') || '1'),
      limit: parseInt(searchParams.get('limit') || '20'),
      sortBy: searchParams.get('sortBy') || 'scheduledDate',
      sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc') || 'asc',
      leadId: searchParams.get('leadId') || undefined,
      projectId: searchParams.get('projectId') || undefined,
      salesPersonId: searchParams.get('salesPersonId') || undefined,
      status: searchParams.get('status')?.split(','),
      dateFrom: searchParams.get('dateFrom') ? new Date(searchParams.get('dateFrom')!) : undefined,
      dateTo: searchParams.get('dateTo') ? new Date(searchParams.get('dateTo')!) : undefined,
    };

    const result = await siteVisitService.getVisits(query);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch site visits' }, { status: 500 });
  }
}

// POST /api/site-visits
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const body = await request.json();
    
    const input: CreateSiteVisitInput = {
      leadId: body.leadId,
      projectId: body.projectId,
      scheduledDate: new Date(body.scheduledDate),
      salesPersonId: body.salesPersonId,
      accompanyingPersonId: body.accompanyingPersonId,
      pickupRequired: body.pickupRequired,
      pickupLocation: body.pickupLocation,
      notes: body.notes,
    };

    const visit = await siteVisitService.scheduleVisit(input);
    return NextResponse.json(visit, { status: 201 });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('validation')) {
      return NextResponse.json({ error: 'Validation failed', message: (error as Error).message }, { status: 400 });
    }
    if ((error as Error).message?.includes('already has')) {
      return NextResponse.json({ error: (error as Error).message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to schedule site visit' }, { status: 500 });
  }
}
