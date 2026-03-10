import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/leads - Get all leads
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const source = searchParams.get('source');
    const projectId = searchParams.get('projectId');
    const assignedToId = searchParams.get('assignedToId');
    const priority = searchParams.get('priority');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (source) where.source = source;
    if (projectId) where.projectId = projectId;
    if (assignedToId) where.assignedToId = assignedToId;
    if (priority) where.priority = priority;
    if (search) {
      where.OR = [
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
        { leadNumber: { contains: search } },
      ];
    }
    
    const [leads, total] = await Promise.all([
      db.lead.findMany({
        where,
        include: {
          project: {
            select: { id: true, name: true, code: true },
          },
          assignedTo: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.lead.count({ where }),
    ]);

    return NextResponse.json({ 
      success: true, 
      data: leads,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      }
    });
  } catch (error) {
    console.error('Error fetching leads:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch leads' },
      { status: 500 }
    );
  }
}

// POST /api/leads - Create a new lead
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Generate lead number
    const lastLead = await db.lead.findFirst({
      orderBy: { leadNumber: 'desc' },
    });
    const leadNumber = lastLead 
      ? `LD${String(parseInt(lastLead.leadNumber.replace('LD', '')) + 1).padStart(5, '0')}`
      : 'LD00001';
    
    const lead = await db.lead.create({
      data: {
        leadNumber,
        firstName: body.firstName,
        lastName: body.lastName,
        email: body.email,
        phone: body.phone,
        alternatePhone: body.alternatePhone,
        source: body.source,
        sourceDetail: body.sourceDetail,
        campaign: body.campaign,
        status: 'NEW',
        priority: body.priority || 'MEDIUM',
        rating: body.rating,
        budgetMin: body.budgetMin,
        budgetMax: body.budgetMax,
        preferredLocation: body.preferredLocation,
        preferredConfiguration: body.preferredConfiguration,
        preferredSizeMin: body.preferredSizeMin,
        preferredSizeMax: body.preferredSizeMax,
        purpose: body.purpose,
        timeline: body.timeline,
        profession: body.profession,
        companyName: body.companyName,
        annualIncome: body.annualIncome,
        address: body.address,
        city: body.city,
        state: body.state,
        pincode: body.pincode,
        notes: body.notes,
        projectId: body.projectId,
        assignedToId: body.assignedToId,
        channelId: body.channelId,
        firstContactDate: new Date(),
      },
    });

    // Create activity
    await db.leadActivity.create({
      data: {
        leadId: lead.id,
        userId: body.createdById || 'system',
        type: 'CREATED',
        description: 'Lead created',
        newStatus: 'NEW',
      },
    });

    return NextResponse.json({ success: true, data: lead });
  } catch (error) {
    console.error('Error creating lead:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create lead' },
      { status: 500 }
    );
  }
}
