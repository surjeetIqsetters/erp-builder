import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/support-tickets - List all support tickets
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const category = searchParams.get('category');
    const priority = searchParams.get('priority');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (status && status !== 'all') {
      where.status = status;
    }
    if (category && category !== 'all') {
      where.category = category;
    }
    if (priority && priority !== 'all') {
      where.priority = priority;
    }

    const [tickets, total] = await Promise.all([
      db.supportTicket.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true, phone: true, email: true } },
          property: {
            include: {
              project: { select: { id: true, name: true } },
            },
          },
          assignedTo: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.supportTicket.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: tickets,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching support tickets:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch support tickets' },
      { status: 500 }
    );
  }
}

// POST /api/support-tickets - Create new support ticket
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      customerId,
      propertyId,
      category,
      priority,
      subject,
      description,
    } = body;

    // Generate ticket number
    const ticketCount = await db.supportTicket.count();
    const ticketNumber = `TKT-${String(ticketCount + 1).padStart(6, '0')}`;

    const ticket = await db.supportTicket.create({
      data: {
        ticketNumber,
        customerId,
        propertyId,
        category: category || 'QUERY',
        priority: priority || 'MEDIUM',
        status: 'OPEN',
        subject,
        description,
      },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        property: {
          include: {
            project: { select: { id: true, name: true } },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: ticket,
      message: 'Support ticket created successfully',
    });
  } catch (error) {
    console.error('Error creating support ticket:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create support ticket' },
      { status: 500 }
    );
  }
}
