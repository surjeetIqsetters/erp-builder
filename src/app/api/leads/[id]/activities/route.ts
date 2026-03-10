import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/leads/[id]/activities - Get all activities for a lead
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Check if lead exists
    const lead = await db.lead.findUnique({
      where: { id },
      select: { id: true },
    });
    
    if (!lead) {
      return NextResponse.json(
        { success: false, error: 'Lead not found' },
        { status: 404 }
      );
    }
    
    // Get all activities for this lead
    const activities = await db.leadActivity.findMany({
      where: { leadId: id },
      orderBy: { createdAt: 'desc' },
    });
    
    // Get user info for performedById
    const userIds = activities
      .filter(a => a.performedById)
      .map(a => a.performedById as string);
    
    const uniqueUserIds = [...new Set(userIds)];
    
    let users: { id: string; name: string; email: string }[] = [];
    if (uniqueUserIds.length > 0) {
      users = await db.user.findMany({
        where: { id: { in: uniqueUserIds } },
        select: { id: true, name: true, email: true },
      });
    }
    
    const userMap = new Map(users.map(u => [u.id, u]));
    
    // Map activities with user info
    const activitiesWithUser = activities.map(activity => ({
      ...activity,
      performedBy: activity.performedById ? userMap.get(activity.performedById) || null : null,
    }));
    
    return NextResponse.json({ 
      success: true, 
      data: activitiesWithUser,
      count: activities.length 
    });
  } catch (error) {
    console.error('Error fetching lead activities:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch activities' },
      { status: 500 }
    );
  }
}

// POST /api/leads/[id]/activities - Create a new activity for a lead
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    // Check if lead exists
    const lead = await db.lead.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    
    if (!lead) {
      return NextResponse.json(
        { success: false, error: 'Lead not found' },
        { status: 404 }
      );
    }
    
    // Validate required fields
    if (!body.type || !body.subject) {
      return NextResponse.json(
        { success: false, error: 'Type and subject are required' },
        { status: 400 }
      );
    }
    
    // Validate activity type
    const validTypes = ['CALL', 'EMAIL', 'SMS', 'WHATSAPP', 'MEETING', 'SITE_VISIT', 'NOTE'];
    if (!validTypes.includes(body.type)) {
      return NextResponse.json(
        { success: false, error: `Invalid activity type. Must be one of: ${validTypes.join(', ')}` },
        { status: 400 }
      );
    }
    
    // Create the activity
    const activity = await db.leadActivity.create({
      data: {
        leadId: id,
        type: body.type,
        subject: body.subject,
        description: body.description || null,
        outcome: body.outcome || null,
        nextAction: body.nextAction || null,
        nextActionDate: body.nextActionDate ? new Date(body.nextActionDate) : null,
        performedById: body.performedById || null,
        duration: body.duration ? parseInt(body.duration) : null,
      },
    });
    
    // Update lead's lastContactedAt timestamp
    await db.lead.update({
      where: { id },
      data: { lastContactedAt: new Date() },
    });
    
    // Get user info if performedById is provided
    let performedBy = null;
    if (activity.performedById) {
      performedBy = await db.user.findUnique({
        where: { id: activity.performedById },
        select: { id: true, name: true, email: true },
      });
    }
    
    return NextResponse.json({ 
      success: true, 
      data: { ...activity, performedBy } 
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating lead activity:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create activity' },
      { status: 500 }
    );
  }
}
