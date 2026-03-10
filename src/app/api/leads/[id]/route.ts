import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/leads/[id] - Get a single lead
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const lead = await db.lead.findUnique({
      where: { id },
      include: {
        project: true,
        assignedTo: true,
        channelPartner: true,
        activities: {
          include: {
            user: {
              select: { id: true, name: true, email: true },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        followUps: {
          orderBy: { scheduledAt: 'asc' },
          take: 10,
        },
        siteVisits: {
          include: {
            project: {
              select: { id: true, name: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!lead) {
      return NextResponse.json(
        { success: false, error: 'Lead not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: lead });
  } catch (error) {
    console.error('Error fetching lead:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch lead' },
      { status: 500 }
    );
  }
}

// PUT /api/leads/[id] - Update a lead
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    // Get current lead for activity logging
    const currentLead = await db.lead.findUnique({
      where: { id },
      select: { status: true },
    });
    
    const lead = await db.lead.update({
      where: { id },
      data: {
        ...body,
        lastContactDate: body.lastContactDate ? new Date(body.lastContactDate) : new Date(),
      },
    });

    // Log activity if status changed
    if (body.status && currentLead?.status !== body.status) {
      await db.leadActivity.create({
        data: {
          leadId: id,
          userId: body.updatedById || 'system',
          type: 'STATUS_CHANGE',
          description: `Status changed from ${currentLead?.status} to ${body.status}`,
          oldStatus: currentLead?.status,
          newStatus: body.status,
        },
      });
    }

    return NextResponse.json({ success: true, data: lead });
  } catch (error) {
    console.error('Error updating lead:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update lead' },
      { status: 500 }
    );
  }
}

// DELETE /api/leads/[id] - Delete a lead
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    await db.lead.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting lead:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete lead' },
      { status: 500 }
    );
  }
}
