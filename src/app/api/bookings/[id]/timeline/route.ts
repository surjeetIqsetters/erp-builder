import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Timeline event types
type TimelineEventType = 
  | 'BOOKING_CREATED'
  | 'STATUS_CHANGE'
  | 'PAYMENT_RECEIVED'
  | 'PAYMENT_OVERDUE'
  | 'AGREEMENT_SENT'
  | 'AGREEMENT_SIGNED'
  | 'POSSESSION_UPDATED'
  | 'DISCOUNT_APPROVED'
  | 'BOOKING_CANCELLED'
  | 'REFUND_PROCESSED';

interface TimelineEvent {
  id: string;
  type: TimelineEventType;
  title: string;
  description: string;
  timestamp: Date;
  amount?: number;
  metadata?: Record<string, unknown>;
  icon?: string;
  color?: string;
}

interface PaymentMilestone {
  id: string;
  name: string;
  dueAmount: number;
  paidAmount: number;
  dueDate: Date | null;
  paidDate: Date | null;
  status: string;
  installmentNumber?: number;
}

// GET /api/bookings/[id]/timeline - Get booking timeline events
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Fetch booking with all related data
    const booking = await db.booking.findUnique({
      where: { id },
      include: {
        property: {
          select: {
            id: true,
            unitNumber: true,
            configuration: true,
            project: {
              select: { id: true, name: true }
            }
          }
        },
        payments: {
          select: {
            id: true,
            paymentNumber: true,
            paymentType: true,
            installmentNumber: true,
            dueAmount: true,
            paidAmount: true,
            outstandingAmount: true,
            dueDate: true,
            paidDate: true,
            status: true,
            paymentMethod: true,
            createdAt: true,
          },
          orderBy: { dueDate: 'asc' }
        },
      },
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Fetch audit logs for this booking
    const auditLogs = await db.auditLog.findMany({
      where: {
        entityType: 'Booking',
        entityId: id,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    // Build timeline events
    const events: TimelineEvent[] = [];

    // 1. Booking Created Event
    events.push({
      id: `booking-created-${id}`,
      type: 'BOOKING_CREATED',
      title: 'Booking Created',
      description: `Booking ${booking.bookingNumber} was created for unit ${booking.property?.unitNumber || 'N/A'}`,
      timestamp: booking.createdAt,
      metadata: {
        bookingNumber: booking.bookingNumber,
        totalAmount: booking.totalAmount,
        paymentPlanType: booking.paymentPlanType,
      },
      icon: 'check-circle',
      color: 'blue',
    });

    // 2. Status Changes (derived from audit logs)
    const statusChanges = auditLogs.filter(log => 
      log.action.includes('status') || log.action.includes('confirm') || log.action.includes('approve')
    );
    
    for (const log of statusChanges) {
      let oldStatus = '';
      let newStatus = '';
      try {
        if (log.oldValue) {
          const oldData = JSON.parse(log.oldValue);
          oldStatus = oldData.status || '';
        }
        if (log.newValue) {
          const newData = JSON.parse(log.newValue);
          newStatus = newData.status || '';
        }
      } catch {
        // Ignore parse errors
      }

      if (oldStatus && newStatus && oldStatus !== newStatus) {
        events.push({
          id: `status-change-${log.id}`,
          type: 'STATUS_CHANGE',
          title: 'Status Changed',
          description: `Status changed from ${formatStatus(oldStatus)} to ${formatStatus(newStatus)}`,
          timestamp: log.createdAt,
          metadata: { oldStatus, newStatus },
          icon: 'refresh',
          color: 'purple',
        });
      }
    }

    // 3. Payment Events
    if (booking.payments && booking.payments.length > 0) {
      for (const payment of booking.payments) {
        // Payment received
        if (payment.paidAmount > 0 && payment.paidDate) {
          events.push({
            id: `payment-received-${payment.id}`,
            type: 'PAYMENT_RECEIVED',
            title: 'Payment Received',
            description: `${payment.paymentType.replace('_', ' ')} payment of ${formatCurrency(payment.paidAmount)} received`,
            timestamp: payment.paidDate,
            amount: payment.paidAmount,
            metadata: {
              paymentNumber: payment.paymentNumber,
              paymentType: payment.paymentType,
              paymentMethod: payment.paymentMethod,
            },
            icon: 'dollar-sign',
            color: 'green',
          });
        }

        // Payment overdue
        if (payment.status === 'OVERDUE' && payment.dueDate) {
          events.push({
            id: `payment-overdue-${payment.id}`,
            type: 'PAYMENT_OVERDUE',
            title: 'Payment Overdue',
            description: `${payment.paymentType.replace('_', ' ')} payment of ${formatCurrency(payment.outstandingAmount)} is overdue since ${formatDate(payment.dueDate)}`,
            timestamp: new Date(payment.dueDate),
            amount: payment.outstandingAmount,
            metadata: {
              paymentNumber: payment.paymentNumber,
              dueAmount: payment.dueAmount,
              outstandingAmount: payment.outstandingAmount,
            },
            icon: 'alert-triangle',
            color: 'red',
          });
        }
      }
    }

    // 4. Agreement Events
    if (booking.agreementSentAt) {
      events.push({
        id: `agreement-sent-${id}`,
        type: 'AGREEMENT_SENT',
        title: 'Agreement Sent',
        description: `Agreement ${booking.agreementNumber || ''} was sent to customer`,
        timestamp: booking.agreementSentAt,
        metadata: {
          agreementNumber: booking.agreementNumber,
        },
        icon: 'file-signature',
        color: 'orange',
      });
    }

    if (booking.agreementSignedAt) {
      events.push({
        id: `agreement-signed-${id}`,
        type: 'AGREEMENT_SIGNED',
        title: 'Agreement Signed',
        description: `Agreement ${booking.agreementNumber || ''} was signed by customer`,
        timestamp: booking.agreementSignedAt,
        metadata: {
          agreementNumber: booking.agreementNumber,
        },
        icon: 'file-signature',
        color: 'orange',
      });
    }

    // 5. Possession Events
    if (booking.expectedPossessionDate) {
      events.push({
        id: `possession-expected-${id}`,
        type: 'POSSESSION_UPDATED',
        title: 'Expected Possession Date',
        description: `Expected possession date set to ${formatDate(booking.expectedPossessionDate)}`,
        timestamp: booking.expectedPossessionDate,
        metadata: {
          expectedPossessionDate: booking.expectedPossessionDate,
        },
        icon: 'key',
        color: 'cyan',
      });
    }

    if (booking.actualPossessionDate) {
      events.push({
        id: `possession-actual-${id}`,
        type: 'POSSESSION_UPDATED',
        title: 'Possession Completed',
        description: `Possession completed on ${formatDate(booking.actualPossessionDate)}`,
        timestamp: booking.actualPossessionDate,
        metadata: {
          actualPossessionDate: booking.actualPossessionDate,
        },
        icon: 'key',
        color: 'cyan',
      });
    }

    // 6. Discount Approved Event
    if (booking.discountAmount > 0 && booking.discountApprovedBy) {
      events.push({
        id: `discount-approved-${id}`,
        type: 'DISCOUNT_APPROVED',
        title: 'Discount Approved',
        description: `Discount of ${formatCurrency(booking.discountAmount)} approved${booking.discountReason ? ` (${booking.discountReason})` : ''}`,
        timestamp: booking.updatedAt,
        amount: booking.discountAmount,
        metadata: {
          discountAmount: booking.discountAmount,
          discountReason: booking.discountReason,
          approvedBy: booking.discountApprovedBy,
        },
        icon: 'percent',
        color: 'green',
      });
    }

    // 7. Cancellation Event
    if (booking.cancelledAt) {
      events.push({
        id: `booking-cancelled-${id}`,
        type: 'BOOKING_CANCELLED',
        title: 'Booking Cancelled',
        description: `Booking was cancelled${booking.cancellationReason ? `: ${booking.cancellationReason}` : ''}`,
        timestamp: booking.cancelledAt,
        metadata: {
          cancellationReason: booking.cancellationReason,
          refundAmount: booking.refundAmount,
          refundStatus: booking.refundStatus,
        },
        icon: 'x-circle',
        color: 'red',
      });
    }

    // 8. Refund Event
    if (booking.refundAmount && booking.refundStatus === 'COMPLETED') {
      events.push({
        id: `refund-processed-${id}`,
        type: 'REFUND_PROCESSED',
        title: 'Refund Processed',
        description: `Refund of ${formatCurrency(booking.refundAmount)} has been processed`,
        timestamp: booking.updatedAt,
        amount: booking.refundAmount,
        metadata: {
          refundAmount: booking.refundAmount,
        },
        icon: 'wallet',
        color: 'gray',
      });
    }

    // Sort events by timestamp (newest first)
    events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Build payment milestones for the schedule section
    const paymentMilestones: PaymentMilestone[] = (booking.payments || []).map(payment => ({
      id: payment.id,
      name: `${payment.paymentType.replace('_', ' ')}${payment.installmentNumber ? ` #${payment.installmentNumber}` : ''}`,
      dueAmount: payment.dueAmount,
      paidAmount: payment.paidAmount,
      dueDate: payment.dueDate,
      paidDate: payment.paidDate,
      status: payment.status,
      installmentNumber: payment.installmentNumber || undefined,
    }));

    // Calculate payment progress
    const totalDue = (booking.payments || []).reduce((sum, p) => sum + p.dueAmount, 0);
    const totalPaid = (booking.payments || []).reduce((sum, p) => sum + p.paidAmount, 0);
    const paymentProgress = totalDue > 0 ? (totalPaid / totalDue) * 100 : 0;
    const overduePayments = (booking.payments || []).filter(p => p.status === 'OVERDUE').length;

    return NextResponse.json({
      success: true,
      data: {
        events,
        paymentMilestones,
        paymentSummary: {
          totalDue,
          totalPaid,
          totalOutstanding: totalDue - totalPaid,
          paymentProgress,
          overduePayments,
          totalMilestones: paymentMilestones.length,
          paidMilestones: paymentMilestones.filter(m => m.status === 'PAID').length,
        },
        bookingInfo: {
          id: booking.id,
          bookingNumber: booking.bookingNumber,
          status: booking.status,
          totalAmount: booking.totalAmount,
          paymentPlanType: booking.paymentPlanType,
        },
      },
    });
  } catch (error) {
    console.error('Error fetching booking timeline:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch booking timeline' },
      { status: 500 }
    );
  }
}

// Helper functions
function formatCurrency(amount: number | null | undefined): string {
  if (!amount && amount !== 0) return '-';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '-';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
}

function formatStatus(status: string): string {
  const statusMap: Record<string, string> = {
    'BLOCKED': 'Blocked',
    'PENDING': 'Pending',
    'CONFIRMED': 'Confirmed',
    'AGREEMENT_SENT': 'Agreement Sent',
    'AGREEMENT_SIGNED': 'Agreement Signed',
    'CANCELLED': 'Cancelled',
    'REFUNDED': 'Refunded',
  };
  return statusMap[status] || status;
}
