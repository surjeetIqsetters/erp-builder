/**
 * API Route: Lead Assignment Operations
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');

    // Get workload stats for sales team
    const users = await db.user.findMany({
      where: { isActive: true },
      include: {
        leads: {
          where: { status: { notIn: ['BOOKED', 'LOST', 'JUNK'] } },
          select: { id: true, status: true, stage: true, nextFollowUp: true },
        },
      },
    });

    const workloadStats = users.map(user => ({
      userId: user.id,
      userName: user.name,
      totalLeads: user.leads.length,
      newLeads: user.leads.filter((l: { status: string }) => l.status === 'NEW').length,
      hotLeads: user.leads.filter((l: { stage: string }) => l.stage === 'HOT').length,
      followUpsToday: user.leads.filter(
        (l: { nextFollowUp: Date | null }) => l.nextFollowUp && new Date(l.nextFollowUp).toDateString() === new Date().toDateString()
      ).length,
    }));

    return NextResponse.json({ success: true, data: workloadStats });
  } catch (error) {
    console.error('Error fetching workload:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch workload stats' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { leadId, assignedToId, assignedById, strategy } = body;

    // Update lead assignment
    const lead = await db.lead.update({
      where: { id: leadId },
      data: {
        assignedToId,
        assignedById,
        assignedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        leadId,
        assignedToId,
        assignmentType: 'MANUAL',
        assignedAt: new Date(),
      },
      message: 'Lead assigned successfully',
    });
  } catch (error) {
    console.error('Error assigning lead:', error);
    return NextResponse.json({ success: false, error: 'Failed to assign lead' }, { status: 500 });
  }
}
