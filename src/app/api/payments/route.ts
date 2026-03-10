import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/payments - List payments with filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const paymentType = searchParams.get('paymentType');
    const bookingId = searchParams.get('bookingId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    const where: Record<string, unknown> = {};

    if (status && status !== 'all') {
      where.status = status;
    }

    if (paymentType && paymentType !== 'all') {
      where.paymentType = paymentType;
    }

    if (bookingId) {
      where.bookingId = bookingId;
    }

    if (startDate && endDate) {
      where.dueDate = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }

    const [payments, total] = await Promise.all([
      db.payment.findMany({
        where,
        include: {
          booking: {
            select: {
              id: true,
              bookingNumber: true,
              customerId: true,
              property: {
                select: {
                  unitNumber: true,
                  configuration: true,
                  project: { select: { id: true, name: true } }
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.payment.count({ where })
    ]);

    // Calculate summary stats
    const stats = await db.payment.aggregate({
      where,
      _sum: {
        dueAmount: true,
        paidAmount: true,
        outstandingAmount: true,
      },
      _count: {
        id: true,
      }
    });

    const statusStats = await db.payment.groupBy({
      by: ['status'],
      where,
      _sum: {
        dueAmount: true,
        paidAmount: true,
      },
      _count: {
        id: true,
      }
    });

    return NextResponse.json({
      success: true,
      data: payments,
      stats: {
        totalDue: stats._sum.dueAmount || 0,
        totalPaid: stats._sum.paidAmount || 0,
        totalOutstanding: stats._sum.outstandingAmount || 0,
        count: stats._count.id || 0,
        byStatus: statusStats.reduce((acc, s) => {
          acc[s.status] = { 
            due: s._sum.dueAmount || 0, 
            paid: s._sum.paidAmount || 0, 
            count: s._count.id 
          };
          return acc;
        }, {} as Record<string, { due: number; paid: number; count: number }>)
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch payments' },
      { status: 500 }
    );
  }
}

// POST /api/payments - Record new payment
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Verify booking exists
    const booking = await db.booking.findUnique({
      where: { id: body.bookingId }
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Generate payment number
    const count = await db.payment.count();
    const paymentNumber = `PAY${String(count + 1).padStart(6, '0')}`;
    const receiptNumber = `RCP${String(count + 1).padStart(6, '0')}`;

    const paidAmount = body.paidAmount || 0;
    const dueAmount = body.dueAmount || paidAmount;

    const payment = await db.payment.create({
      data: {
        paymentNumber,
        bookingId: body.bookingId,
        paymentType: body.paymentType || 'INSTALLMENT',
        installmentNumber: body.installmentNumber,
        dueAmount,
        paidAmount,
        outstandingAmount: dueAmount - paidAmount,
        dueDate: body.dueDate ? new Date(body.dueDate) : new Date(),
        paidDate: paidAmount > 0 ? new Date() : null,
        paymentMethod: body.paymentMethod,
        transactionReference: body.transactionReference,
        bankName: body.bankName,
        chequeNumber: body.chequeNumber,
        chequeDate: body.chequeDate ? new Date(body.chequeDate) : null,
        status: paidAmount >= dueAmount ? 'PAID' : paidAmount > 0 ? 'PARTIAL' : 'PENDING',
        receiptNumber,
        receiptGeneratedAt: paidAmount > 0 ? new Date() : null,
        notes: body.notes,
      },
      include: {
        booking: {
          include: {
            property: { include: { project: true } }
          }
        }
      }
    });

    // Update booking paid amount
    if (paidAmount > 0) {
      const allPayments = await db.payment.findMany({
        where: { bookingId: body.bookingId, status: 'PAID' }
      });
      const totalPaid = allPayments.reduce((sum, p) => sum + p.paidAmount, 0);
      
      // Check if booking is fully paid
      if (totalPaid >= booking.totalAmount) {
        await db.booking.update({
          where: { id: body.bookingId },
          data: { status: 'CONFIRMED' }
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: payment,
      message: 'Payment recorded successfully'
    });
  } catch (error) {
    console.error('Error recording payment:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to record payment' },
      { status: 500 }
    );
  }
}
