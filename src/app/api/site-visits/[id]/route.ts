// app/api/site-visits/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth/cookies';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { id } = await params;
    const body = await request.json();

    const updated = await db.siteVisit.update({
      where: { id },
      data: {
        status: body.status,
        actualDate: body.actualDate ? new Date(body.actualDate) : null,
        updatedAt: new Date(),
      },
      include: {
        lead: true,
        project: true,
        salesPerson: true,
      }
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error('Error updating visit:', error);
    return NextResponse.json(
      { error: 'Failed to update visit' },
      { status: 500 }
    );
  }
}