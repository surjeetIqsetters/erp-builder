import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/bookings - List bookings with filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const customerId = searchParams.get('customerId');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    const where: Record<string, unknown> = {};

    if (status && status !== 'all') {
      where.status = status;
    }

    if (customerId) {
      where.customerId = customerId;
    }

    // Get bookings with related data
    const [bookings, total] = await Promise.all([
      db.booking.findMany({
        where,
        include: {
          property: {
            select: {
              id: true,
              unitNumber: true,
              configuration: true,
              area: true,
              project: { select: { id: true, name: true } }
            }
          },
          payments: {
            where: { status: 'PAID' },
            select: { paidAmount: true }
          },
          commissions: {
            select: {
              id: true,
              netCommission: true,
              status: true
            }
          },
          _count: {
            select: { payments: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.booking.count({ where })
    ]);

    // Calculate payment progress for each booking
    const bookingsWithProgress = bookings.map(booking => {
      const paidAmount = booking.payments.reduce((sum, p) => sum + p.paidAmount, 0);
      const pendingAmount = booking.totalAmount - paidAmount;
      const paymentProgress = booking.totalAmount > 0 ? (paidAmount / booking.totalAmount) * 100 : 0;

      return {
        ...booking,
        paidAmount,
        pendingAmount,
        paymentProgress,
      };
    });

    return NextResponse.json({
      success: true,
      data: bookingsWithProgress,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch bookings' },
      { status: 500 }
    );
  }
}

// POST /api/bookings - Create new booking
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Generate booking number
    const count = await db.booking.count();
    const bookingNumber = `BK${String(count + 1).padStart(6, '0')}`;

    // Get property details
    const property = await db.property.findUnique({
      where: { id: body.propertyId },
      include: { project: true }
    });

    if (!property) {
      return NextResponse.json(
        { success: false, error: 'Property not found' },
        { status: 404 }
      );
    }

    // Check if property is available
    if (property.status !== 'AVAILABLE') {
      return NextResponse.json(
        { success: false, error: 'Property is not available for booking' },
        { status: 400 }
      );
    }

    // Calculate amounts
    const baseAmount = body.baseAmount || property.totalAmount;
    const plcAmount = body.plcAmount || 0;
    const otherCharges = body.otherCharges || 0;
    const gstPercentage = body.gstPercentage || 5;
    const gstAmount = (baseAmount + plcAmount + otherCharges) * (gstPercentage / 100);
    const totalAmount = baseAmount + plcAmount + otherCharges + gstAmount;
    const discountAmount = body.discountAmount || 0;
    const bookingAmount = body.bookingAmount || totalAmount * 0.1;

    // Create booking
    const booking = await db.booking.create({
      data: {
        bookingNumber,
        propertyId: body.propertyId,
        customerId: body.customerId,
        salesPersonId: body.salesPersonId,
        channelPartnerId: body.channelPartnerId,
        baseAmount,
        plcAmount,
        otherCharges,
        gstAmount,
        totalAmount: totalAmount - discountAmount,
        discountAmount,
        discountReason: body.discountReason,
        bookingAmount,
        bookingDate: new Date(),
        paymentPlanType: body.paymentPlanType || 'CONSTRUCTION_LINKED',
        paymentPlanDetails: body.paymentPlanDetails,
        status: 'PENDING',
        notes: body.notes,
      },
      include: {
        property: {
          include: { project: true }
        }
      }
    });

    // Update property status
    await db.property.update({
      where: { id: body.propertyId },
      data: { status: 'BOOKED' }
    });

    // Create commission if channel partner is assigned
    if (body.channelPartnerId) {
      const commissionRate = body.commissionRate || 2; // Default 2%
      const grossCommission = (totalAmount - discountAmount) * (commissionRate / 100);
      const tdsAmount = grossCommission * 0.1; // 10% TDS
      
      await db.commission.create({
        data: {
          bookingId: booking.id,
          partnerId: body.channelPartnerId,
          commissionType: 'PERCENTAGE',
          commissionRate,
          commissionBase: totalAmount - discountAmount,
          grossCommission,
          tdsAmount,
          netCommission: grossCommission - tdsAmount,
          payableAmount: grossCommission - tdsAmount,
          status: 'PENDING',
          triggerMilestone: 'BOOKING',
        }
      });
    }

    // Create initial payment schedule entry
    await db.payment.create({
      data: {
        paymentNumber: `PAY${String(count + 1).padStart(6, '0')}-1`,
        bookingId: booking.id,
        paymentType: 'BOOKING_AMOUNT',
        installmentNumber: 1,
        dueAmount: bookingAmount,
        paidAmount: 0,
        outstandingAmount: bookingAmount,
        dueDate: new Date(),
        status: 'PENDING',
      }
    });

    return NextResponse.json({
      success: true,
      data: booking,
      message: 'Booking created successfully'
    });
  } catch (error) {
    console.error('Error creating booking:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create booking' },
      { status: 500 }
    );
  }
}
