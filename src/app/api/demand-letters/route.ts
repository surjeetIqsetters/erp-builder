import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/demand-letters - List demand letters with filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customerId');
    const bookingId = searchParams.get('bookingId');
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    const where: Record<string, unknown> = {};

    if (customerId) {
      where.customerId = customerId;
    }

    if (bookingId) {
      where.bookingId = bookingId;
    }

    if (status && status !== 'all') {
      where.status = status;
    }

    const [letters, total] = await Promise.all([
      db.demandLetter.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.demandLetter.count({ where }),
    ]);

    // Calculate stats
    const stats = await db.demandLetter.aggregate({
      where,
      _sum: {
        totalOutstanding: true,
        amountReceivedAfter: true,
      },
      _count: {
        id: true,
      },
    });

    const statusStats = await db.demandLetter.groupBy({
      by: ['status'],
      where,
      _sum: {
        totalOutstanding: true,
      },
      _count: {
        id: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: letters,
      stats: {
        totalOutstanding: stats._sum.totalOutstanding || 0,
        totalRecovered: stats._sum.amountReceivedAfter || 0,
        count: stats._count.id || 0,
        byStatus: statusStats.reduce((acc, s) => {
          acc[s.status] = {
            outstanding: s._sum.totalOutstanding || 0,
            count: s._count.id,
          };
          return acc;
        }, {} as Record<string, { outstanding: number; count: number }>),
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching demand letters:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch demand letters' },
      { status: 500 }
    );
  }
}

// POST /api/demand-letters - Create a new demand letter
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Verify booking exists
    const booking = await db.booking.findUnique({
      where: { id: body.bookingId },
      include: {
        property: {
          include: { project: true },
        },
      },
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Generate letter number
    const count = await db.demandLetter.count();
    const letterNumber = `DL${String(count + 1).padStart(6, '0')}`;

    const letter = await db.demandLetter.create({
      data: {
        letterNumber,
        bookingId: body.bookingId,
        customerId: body.customerId,
        templateType: body.templateType || 'FRIENDLY',
        subject: body.subject,
        content: body.content,
        totalOutstanding: body.totalOutstanding || 0,
        overduePaymentIds: body.overduePaymentIds 
          ? JSON.stringify(body.overduePaymentIds) 
          : null,
        sentVia: body.sentVia,
        sentAt: body.status === 'SENT' ? new Date() : null,
        scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null,
        status: body.status || 'DRAFT',
        additionalNotes: body.additionalNotes,
        createdById: body.createdById,
      },
    });

    return NextResponse.json({
      success: true,
      data: letter,
      message: 'Demand letter created successfully',
    });
  } catch (error) {
    console.error('Error creating demand letter:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create demand letter' },
      { status: 500 }
    );
  }
}
