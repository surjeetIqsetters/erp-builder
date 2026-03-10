/**
 * ============================================
 * SITE VISIT FEEDBACK API
 * ============================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth/cookies';

// POST /api/site-visits/[id]/feedback
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);

    const { id } = await params;
    const body = await request.json();

    // Validate visit exists
    const existingVisit = await db.siteVisit.findUnique({
      where: { id },
      include: { lead: true },
    });

    if (!existingVisit) {
      return NextResponse.json(
        { error: 'Site visit not found' },
        { status: 404 }
      );
    }

    // Create feedback activity
    const feedback = await db.leadActivity.create({
      data: {
        leadId: existingVisit.leadId,
        type: 'SITE_VISIT',
        subject: `Site Visit Feedback - ${existingVisit.lead?.name || 'Lead'}`,
        description: body.feedback,
        outcome: body.interested ? 'INTERESTED' : 'NOT_INTERESTED',
        nextAction: body.nextAction,
        nextActionDate: body.nextActionDate ? new Date(body.nextActionDate) : null,
        performedById: user.id,
      },
    });

    // Update lead status based on interest level
    if (body.interested && existingVisit.leadId) {
      await db.lead.update({
        where: { id: existingVisit.leadId },
        data: {
          status: body.interestLevel === 'HIGH' ? 'HOT' : body.interestLevel === 'MEDIUM' ? 'WARM' : 'INTERESTED',
          lastContactedAt: new Date(),
        },
      });
    }

    // Mark visit as completed
    await db.siteVisit.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        actualDate: new Date(),
        feedback: body.feedback,
        interested: body.interested,
        interestLevel: body.interestLevel,
      },
    });

    return NextResponse.json({ 
      success: true, 
      data: { 
        feedback,
        leadUpdated: body.interested,
      }
    });
  } catch (error) {
    console.error('Error submitting feedback:', error);
    return NextResponse.json(
      { error: 'Failed to submit feedback', message: (error as Error).message },
      { status: 500 }
    );
  }
}
