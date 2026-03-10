// Cancellation & Refund Processing API
// RERA Compliant - Max 2% cancellation charges, 45-day refund timeline

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

const success = (data: unknown, message?: string) => NextResponse.json({
  success: true,
  message,
  data,
});

const error = (message: string, code?: string, status = 400) => NextResponse.json({
  success: false,
  error: { code: code || 'ERROR', message },
}, { status });

// RERA Constants
const MAX_CANCELLATION_CHARGES_PERCENT = 2; // Max 2% as per RERA
const REFUND_TIMELINE_DAYS = 45; // Must refund within 45 days

// Cancellation reasons
const CANCELLATION_REASONS = {
  CUSTOMER_REQUEST: 'Customer Request',
  FINANCIAL_CONSTRAINTS: 'Financial Constraints',
  ALTERNATIVE_PURCHASE: 'Alternative Purchase',
  PROJECT_DELAY: 'Project Delay',
  SPECIFICATION_CHANGE: 'Specification Change',
  PAYMENT_DEFAULT: 'Payment Default',
  DOCUMENTATION_FAILURE: 'Documentation Failure',
  MUTUAL_AGREEMENT: 'Mutual Agreement',
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');
  const bookingId = searchParams.get('bookingId');
  const status = searchParams.get('status');

  try {
    switch (action) {
      case 'calculate': {
        // Calculate refund amount for a booking
        if (!bookingId) return error('Booking ID required');

        const booking = await db.booking.findUnique({
          where: { id: bookingId },
          include: {
            property: { include: { project: true } },
            payments: { where: { status: { in: ['PAID', 'PARTIAL'] } } },
          },
        });

        if (!booking) return error('Booking not found', 'NOT_FOUND', 404);
        if (booking.status === 'CANCELLED') return error('Booking already cancelled');

        // Calculate total paid amount
        const totalPaid = booking.payments.reduce((sum, p) => sum + p.paidAmount, 0);
        
        // Calculate cancellation charges (max 2% as per RERA)
        const maxCancellationCharges = (booking.totalAmount * MAX_CANCELLATION_CHARGES_PERCENT) / 100;
        
        // Calculate refund amount
        const refundAmount = Math.max(0, totalPaid - maxCancellationCharges);

        // Calculate refund deadline
        const refundDeadline = new Date();
        refundDeadline.setDate(refundDeadline.getDate() + REFUND_TIMELINE_DAYS);

        return success({
          booking: {
            id: booking.id,
            bookingNumber: booking.bookingNumber,
            totalAmount: booking.totalAmount,
            status: booking.status,
          },
          paymentSummary: {
            totalPaid,
            paymentCount: booking.payments.length,
          },
          cancellationCalculation: {
            maxCancellationChargesPercent: MAX_CANCELLATION_CHARGES_PERCENT,
            maxCancellationCharges,
            refundAmount,
            refundDeadline: refundDeadline.toISOString(),
            refundTimelineDays: REFUND_TIMELINE_DAYS,
          },
          property: booking.property,
        });
      }

      case 'pending-refunds': {
        // Get all pending refunds
        const cancelledBookings = await db.booking.findMany({
          where: {
            status: 'CANCELLED',
            refundStatus: { not: 'COMPLETED' },
          },
          include: {
            property: { include: { project: { select: { name: true } } } },
          },
          orderBy: { cancelledAt: 'asc' },
        });

        // Check for overdue refunds (past 45 days)
        const now = new Date();
        const overdue = cancelledBookings.filter(b => {
          if (!b.cancelledAt) return false;
          const deadline = new Date(b.cancelledAt);
          deadline.setDate(deadline.getDate() + REFUND_TIMELINE_DAYS);
          return now > deadline && b.refundStatus !== 'COMPLETED';
        });

        return success({
          total: cancelledBookings.length,
          overdue: overdue.length,
          refunds: cancelledBookings.map(b => ({
            id: b.id,
            bookingNumber: b.bookingNumber,
            cancelledAt: b.cancelledAt,
            refundAmount: b.refundAmount,
            refundStatus: b.refundStatus,
            project: b.property?.project?.name,
            unitNumber: b.property?.unitNumber,
            isOverdue: overdue.some(o => o.id === b.id),
          })),
        });
      }

      default: {
        // List all cancellations
        const filters: Record<string, string | null> = {};
        if (status) filters.status = status;

        const bookings = await db.booking.findMany({
          where: { status: 'CANCELLED', ...filters },
          include: {
            property: {
              include: {
                project: { select: { name: true } },
              },
            },
          },
          orderBy: { cancelledAt: 'desc' },
          take: 50,
        });

        return success(bookings);
      }
    }
  } catch (err) {
    console.error('Cancellation API Error:', err);
    return error('Internal server error', 'SERVER_ERROR', 500);
  }
}

export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  try {
    const body = await request.json();

    switch (action) {
      case 'initiate': {
        // Initiate cancellation process
        const { bookingId, reason, cancelledById, notes } = body;

        const booking = await db.booking.findUnique({
          where: { id: bookingId },
          include: {
            property: true,
            payments: { where: { status: { in: ['PAID', 'PARTIAL'] } } },
          },
        });

        if (!booking) return error('Booking not found', 'NOT_FOUND', 404);
        if (booking.status === 'CANCELLED') return error('Booking already cancelled');

        // Calculate refund
        const totalPaid = booking.payments.reduce((sum, p) => sum + p.paidAmount, 0);
        const maxCancellationCharges = (booking.totalAmount * MAX_CANCELLATION_CHARGES_PERCENT) / 100;
        const refundAmount = Math.max(0, totalPaid - maxCancellationCharges);

        // Update booking status
        const updatedBooking = await db.booking.update({
          where: { id: bookingId },
          data: {
            status: 'CANCELLED',
            cancelledAt: new Date(),
            cancelledById,
            cancellationReason: reason,
            refundAmount,
            refundStatus: 'PENDING',
          },
        });

        // Update property status back to available
        await db.property.update({
          where: { id: booking.propertyId },
          data: { status: 'AVAILABLE' },
        });

        // Create audit log
        await db.auditLog.create({
          data: {
            action: 'BOOKING_CANCELLED',
            module: 'bookings',
            entityType: 'Booking',
            entityId: bookingId,
            newValue: JSON.stringify({
              reason,
              refundAmount,
              totalPaid,
              cancellationCharges: maxCancellationCharges,
            }),
          },
        });

        return success({
          booking: updatedBooking,
          refundDetails: {
            totalPaid,
            cancellationCharges: maxCancellationCharges,
            refundAmount,
            refundDeadline: new Date(Date.now() + REFUND_TIMELINE_DAYS * 24 * 60 * 60 * 1000).toISOString(),
          },
        }, 'Cancellation initiated successfully');
      }

      case 'process-refund': {
        // Process refund payment
        const { bookingId, refundReference, processedById } = body;

        const booking = await db.booking.findUnique({
          where: { id: bookingId },
        });

        if (!booking) return error('Booking not found', 'NOT_FOUND', 404);
        if (booking.refundStatus === 'COMPLETED') return error('Refund already processed');

        const updatedBooking = await db.booking.update({
          where: { id: bookingId },
          data: {
            refundStatus: 'COMPLETED',
            status: 'REFUNDED',
          },
        });

        // Create audit log
        await db.auditLog.create({
          data: {
            action: 'REFUND_PROCESSED',
            module: 'payments',
            entityType: 'Booking',
            entityId: bookingId,
            newValue: JSON.stringify({
              refundAmount: booking.refundAmount,
              refundReference,
              processedBy: processedById,
            }),
          },
        });

        return success(updatedBooking, 'Refund processed successfully');
      }

      default:
        return error('Invalid action', 'INVALID_ACTION');
    }
  } catch (err) {
    console.error('Cancellation POST Error:', err);
    return error('Failed to process request', 'PROCESS_ERROR', 500);
  }
}
