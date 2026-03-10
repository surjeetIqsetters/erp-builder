import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/handovers - List all handovers
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (status && status !== 'all') {
      where.status = status;
    }

    const [handovers, total] = await Promise.all([
      db.handover.findMany({
        where,
        include: {
          booking: {
            include: {
              property: {
                include: {
                  project: { select: { id: true, name: true } },
                  tower: { select: { id: true, name: true } },
                },
              },
              customer: { select: { id: true, name: true, phone: true, email: true } },
            },
          },
        },
        orderBy: { scheduledDate: 'asc' },
        skip,
        take: limit,
      }),
      db.handover.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: handovers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching handovers:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch handovers' },
      { status: 500 }
    );
  }
}

// POST /api/handovers - Create new handover
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      bookingId,
      scheduledDate,
      notes,
    } = body;

    // Get booking details
    const booking = await db.booking.findUnique({
      where: { id: bookingId },
      include: {
        property: true,
        customer: true,
      },
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, message: 'Booking not found' },
        { status: 404 }
      );
    }

    // Check if handover already exists
    const existingHandover = await db.handover.findFirst({
      where: { bookingId },
    });

    if (existingHandover) {
      return NextResponse.json(
        { success: false, message: 'Handover already exists for this booking' },
        { status: 400 }
      );
    }

    // Create handover
    const handover = await db.handover.create({
      data: {
        bookingId,
        customerId: booking.customerId,
        propertyId: booking.propertyId,
        scheduledDate: new Date(scheduledDate),
        status: 'SCHEDULED',
        inspectionStatus: 'PENDING',
        documentsStatus: 'PENDING',
        paymentsStatus: booking.totalAmount > 0 ? 'PENDING' : 'COMPLETE',
        pendingAmount: 0, // Calculate from outstanding payments
        keysHandedOver: false,
        possessionCertificateIssued: false,
        notes,
      },
      include: {
        booking: {
          include: {
            property: {
              include: {
                project: { select: { id: true, name: true } },
              },
            },
            customer: { select: { id: true, name: true, phone: true } },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: handover,
      message: 'Handover scheduled successfully',
    });
  } catch (error) {
    console.error('Error creating handover:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create handover' },
      { status: 500 }
    );
  }
}
