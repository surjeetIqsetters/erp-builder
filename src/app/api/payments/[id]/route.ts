import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

// GET /api/payments/[id] - Get a single payment with all related data
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const payment = await db.payment.findUnique({
      where: { id },
      include: {
        booking: {
          select: {
            id: true,
            bookingNumber: true,
            bookingDate: true,
            status: true,
            totalAmount: true,
            baseAmount: true,
            gstAmount: true,
            discountAmount: true,
            paymentPlanType: true,
            property: {
              select: {
                id: true,
                unitNumber: true,
                configuration: true,
                area: true,
                floorNumber: true,
                facing: true,
                type: true,
                tower: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
            customer: {
              select: {
                id: true,
                customerNumber: true,
                firstName: true,
                lastName: true,
                phone: true,
                email: true,
                kycStatus: true,
                address: true,
              },
            },
            project: {
              select: {
                id: true,
                name: true,
                code: true,
                location: true,
                city: true,
              },
            },
          },
        },
      },
    });

    if (!payment) {
      return NextResponse.json(
        { success: false, error: 'Payment not found' },
        { status: 404 }
      );
    }

    // Calculate payment statistics for this booking
    const bookingPayments = await db.payment.findMany({
      where: { bookingId: payment.bookingId },
      select: {
        id: true,
        dueAmount: true,
        paidAmount: true,
        outstandingAmount: true,
        status: true,
        dueDate: true,
        paidDate: true,
      },
      orderBy: { dueDate: 'asc' },
    });

    const totalDue = bookingPayments.reduce((sum, p) => sum + p.dueAmount, 0);
    const totalPaid = bookingPayments.reduce((sum, p) => sum + p.paidAmount, 0);
    const totalOutstanding = bookingPayments.reduce((sum, p) => sum + p.outstandingAmount, 0);
    const paidCount = bookingPayments.filter((p) => p.status === 'PAID').length;
    const pendingCount = bookingPayments.filter((p) => p.status === 'PENDING').length;
    const overdueCount = bookingPayments.filter((p) => p.status === 'OVERDUE').length;

    const paymentWithStats = {
      ...payment,
      bookingPaymentStats: {
        totalPayments: bookingPayments.length,
        paidCount,
        pendingCount,
        overdueCount,
        totalDue,
        totalPaid,
        totalOutstanding,
        paymentProgress: totalDue > 0 ? (totalPaid / totalDue) * 100 : 0,
      },
    };

    return NextResponse.json({ success: true, data: paymentWithStats });
  } catch (error) {
    console.error('Error fetching payment:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch payment' },
      { status: 500 }
    );
  }
}

// PUT /api/payments/[id] - Update a payment (handle status changes, approval workflow)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Get current payment state
    const currentPayment = await db.payment.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        dueAmount: true,
        paidAmount: true,
        outstandingAmount: true,
        dueDate: true,
        paymentNumber: true,
        bookingId: true,
      },
    });

    if (!currentPayment) {
      return NextResponse.json(
        { success: false, error: 'Payment not found' },
        { status: 404 }
      );
    }

    // Prepare update data
    const updateData: Record<string, unknown> = {};

    // Handle status changes
    if (body.status && currentPayment.status !== body.status) {
      // Status transition validation
      const validTransitions: Record<string, string[]> = {
        PENDING: ['PARTIAL', 'PAID', 'CANCELLED', 'OVERDUE'],
        PARTIAL: ['PAID', 'OVERDUE', 'CANCELLED'],
        OVERDUE: ['PARTIAL', 'PAID', 'CANCELLED'],
        PAID: ['REFUNDED'],
        CANCELLED: [],
        REFUNDED: [],
      };

      const allowedTransitions = validTransitions[currentPayment.status] || [];
      if (!allowedTransitions.includes(body.status)) {
        return NextResponse.json(
          {
            success: false,
            error: `Cannot transition from ${currentPayment.status} to ${body.status}`,
          },
          { status: 400 }
        );
      }

      updateData.status = body.status;

      // Handle specific status transitions
      if (body.status === 'PAID') {
        updateData.paidDate = body.paidDate ? new Date(body.paidDate) : new Date();
        updateData.outstandingAmount = 0;
        updateData.paidAmount = currentPayment.dueAmount;

        // Generate receipt number if not provided
        if (!body.receiptNumber) {
          const receiptCount = await db.payment.count({
            where: { receiptNumber: { not: null } },
          });
          updateData.receiptNumber = `RCP-${String(receiptCount + 1).padStart(6, '0')}`;
          updateData.receiptGeneratedAt = new Date();
        } else {
          updateData.receiptNumber = body.receiptNumber;
          updateData.receiptGeneratedAt = new Date();
        }
      }

      if (body.status === 'PARTIAL') {
        if (body.paidAmount === undefined || body.paidAmount <= 0) {
          return NextResponse.json(
            { success: false, error: 'Paid amount is required for partial payment' },
            { status: 400 }
          );
        }
        updateData.paidAmount = body.paidAmount;
        updateData.outstandingAmount = currentPayment.dueAmount - body.paidAmount;
        updateData.paidDate = body.paidDate ? new Date(body.paidDate) : new Date();
      }

      if (body.status === 'CANCELLED') {
        updateData.notes = body.cancellationReason
          ? `Cancelled: ${body.cancellationReason}`
          : 'Cancelled';
      }

      if (body.status === 'REFUNDED') {
        updateData.notes = body.refundReason
          ? `Refunded: ${body.refundReason}`
          : 'Refunded';
      }
    }

    // Handle approval workflow
    if (body.approvedById) {
      updateData.approvedById = body.approvedById;
      updateData.approvedAt = new Date();
    }

    // Handle payment method updates
    if (body.paymentMethod) {
      updateData.paymentMethod = body.paymentMethod;
    }
    if (body.transactionReference) {
      updateData.transactionReference = body.transactionReference;
    }
    if (body.bankName) {
      updateData.bankName = body.bankName;
    }
    if (body.chequeNumber) {
      updateData.chequeNumber = body.chequeNumber;
    }
    if (body.chequeDate) {
      updateData.chequeDate = new Date(body.chequeDate);
    }

    // Handle late fee
    if (body.lateFeeAmount !== undefined) {
      updateData.lateFeeAmount = body.lateFeeAmount;
    }
    if (body.lateFeeWaived !== undefined) {
      updateData.lateFeeWaived = body.lateFeeWaived;
    }

    // Handle notes
    if (body.notes !== undefined) {
      updateData.notes = body.notes;
    }

    // Handle paid amount directly (for partial payments)
    if (body.paidAmount !== undefined && !body.status) {
      updateData.paidAmount = body.paidAmount;
      updateData.outstandingAmount = currentPayment.dueAmount - body.paidAmount;

      // Auto-update status based on payment
      if (body.paidAmount >= currentPayment.dueAmount) {
        updateData.status = 'PAID';
        updateData.paidDate = body.paidDate ? new Date(body.paidDate) : new Date();
      } else if (body.paidAmount > 0) {
        updateData.status = 'PARTIAL';
        updateData.paidDate = body.paidDate ? new Date(body.paidDate) : new Date();
      }
    }

    // Handle due date update
    if (body.dueDate) {
      updateData.dueDate = new Date(body.dueDate);
    }

    // Update the payment
    const payment = await db.payment.update({
      where: { id },
      data: updateData,
      include: {
        booking: {
          include: {
            property: {
              select: {
                id: true,
                unitNumber: true,
                configuration: true,
              },
            },
            customer: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
                email: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: payment,
      message: 'Payment updated successfully',
    });
  } catch (error) {
    console.error('Error updating payment:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        return NextResponse.json(
          { success: false, error: 'Payment not found' },
          { status: 404 }
        );
      }
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update payment' },
      { status: 500 }
    );
  }
}

// PATCH /api/payments/[id] - Record a payment (partial update for recording payments)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const currentPayment = await db.payment.findUnique({
      where: { id },
      include: {
        booking: {
          include: {
            property: {
              include: {
                project: { select: { id: true, name: true } }
              }
            }
          }
        }
      }
    });

    if (!currentPayment) {
      return NextResponse.json(
        { success: false, error: 'Payment not found' },
        { status: 404 }
      );
    }

    const paidAmount = body.paidAmount || 0;
    const newPaidAmount = currentPayment.paidAmount + paidAmount;
    const newOutstandingAmount = currentPayment.dueAmount - newPaidAmount;

    // Determine new status
    let newStatus = currentPayment.status;
    if (newOutstandingAmount <= 0) {
      newStatus = 'PAID';
    } else if (newPaidAmount > 0) {
      newStatus = 'PARTIAL';
    }

    // Generate receipt number if needed
    let receiptNumber = currentPayment.receiptNumber;
    if (body.generateReceipt && !receiptNumber) {
      const receiptCount = await db.payment.count({
        where: { receiptNumber: { not: null } }
      });
      receiptNumber = `RCP${String(receiptCount + 1).padStart(8, '0')}`;
    }

    const updateData: Record<string, unknown> = {
      paidAmount: newPaidAmount,
      outstandingAmount: Math.max(0, newOutstandingAmount),
      status: newStatus,
      paymentMethod: body.paymentMethod || currentPayment.paymentMethod,
      transactionReference: body.transactionReference || currentPayment.transactionReference,
      bankName: body.bankName || currentPayment.bankName,
      chequeNumber: body.chequeNumber || currentPayment.chequeNumber,
      notes: body.notes || currentPayment.notes,
    };

    if (body.chequeDate) {
      updateData.chequeDate = new Date(body.chequeDate);
    }

    if (newStatus === 'PAID' || paidAmount > 0) {
      updateData.paidDate = body.paidDate ? new Date(body.paidDate) : new Date();
    }

    if (receiptNumber && body.generateReceipt) {
      updateData.receiptNumber = receiptNumber;
      updateData.receiptGeneratedAt = new Date();
    }

    const updatedPayment = await db.payment.update({
      where: { id },
      data: updateData,
      include: {
        booking: {
          include: {
            property: {
              include: {
                project: { select: { id: true, name: true } }
              }
            }
          }
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: updatedPayment,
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

// DELETE /api/payments/[id] - Delete a payment (only if status is PENDING)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Get payment details
    const payment = await db.payment.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        paymentNumber: true,
        bookingId: true,
        paidAmount: true,
      },
    });

    if (!payment) {
      return NextResponse.json(
        { success: false, error: 'Payment not found' },
        { status: 404 }
      );
    }

    // Only allow deletion of pending payments with no paid amount
    if (payment.status !== 'PENDING') {
      return NextResponse.json(
        {
          success: false,
          error: 'Cannot delete payment. Only pending payments can be deleted.',
        },
        { status: 400 }
      );
    }

    if (payment.paidAmount > 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Cannot delete payment with existing paid amount. Please process a refund instead.',
        },
        { status: 400 }
      );
    }

    // Delete the payment
    await db.payment.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Payment deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting payment:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        return NextResponse.json(
          { success: false, error: 'Payment not found' },
          { status: 404 }
        );
      }
    }
    return NextResponse.json(
      { success: false, error: 'Failed to delete payment' },
      { status: 500 }
    );
  }
}
