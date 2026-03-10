// Commission Management API
// Handles commission calculations, approvals, and disbursements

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

// Commission rates by stakeholder type
const COMMISSION_RATES = {
  SALES_EXECUTIVE: { min: 0.5, max: 1.5, default: 1.0 },
  TEAM_LEADER: { min: 0.1, max: 0.2, default: 0.15 },
  SALES_MANAGER: { min: 0.05, max: 0.1, default: 0.08 },
  CHANNEL_PARTNER: { min: 2.0, max: 5.0, default: 3.0 },
  MASTER_CHANNEL_PARTNER: { min: 0.5, max: 1.0, default: 0.75 },
  REFERRAL_PARTNER: { min: 0.25, max: 0.5, default: 0.35 },
};

// Commission trigger milestones
const COMMISSION_TRIGGERS = {
  BOOKING: 'Booking Confirmation',
  AGREEMENT: 'Agreement Signed',
  PAYMENT_25: '25% Payment Received',
  PAYMENT_50: '50% Payment Received',
  PAYMENT_75: '75% Payment Received',
  POSSESSION: 'Possession Handover',
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');
  const bookingId = searchParams.get('bookingId');
  const partnerId = searchParams.get('partnerId');
  const status = searchParams.get('status');

  try {
    switch (action) {
      case 'summary': {
        // Get commission summary statistics
        const [
          totalCommissions,
          pendingCommissions,
          paidCommissions,
          totalAmount,
          pendingAmount,
          paidAmount,
        ] = await Promise.all([
          db.commission.count(),
          db.commission.count({ where: { status: 'PENDING' } }),
          db.commission.count({ where: { status: 'PAID' } }),
          db.commission.aggregate({ _sum: { netCommission: true } }),
          db.commission.aggregate({ where: { status: 'PENDING' }, _sum: { netCommission: true } }),
          db.commission.aggregate({ where: { status: 'PAID' }, _sum: { netCommission: true } }),
        ]);

        return success({
          total: totalCommissions,
          pending: pendingCommissions,
          paid: paidCommissions,
          totalAmount: totalAmount._sum.netCommission || 0,
          pendingAmount: pendingAmount._sum.netCommission || 0,
          paidAmount: paidAmount._sum.netCommission || 0,
        });
      }

      case 'byPartner': {
        // Get commissions grouped by channel partner
        if (!partnerId) return error('Partner ID required');

        const commissions = await db.commission.findMany({
          where: { partnerId },
          include: {
            booking: {
              include: {
                property: {
                  include: {
                    project: { select: { name: true } },
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        });

        const summary = {
          total: commissions.length,
          totalCommission: commissions.reduce((sum, c) => sum + c.netCommission, 0),
          paidCommission: commissions.filter(c => c.status === 'PAID').reduce((sum, c) => sum + c.netCommission, 0),
          pendingCommission: commissions.filter(c => c.status === 'PENDING').reduce((sum, c) => sum + c.netCommission, 0),
        };

        return success({ commissions, summary });
      }

      case 'calculate': {
        // Calculate commission for a booking
        if (!bookingId) return error('Booking ID required');

        const booking = await db.booking.findUnique({
          where: { id: bookingId },
          include: {
            property: { include: { project: true } },
          },
        });

        if (!booking) return error('Booking not found', 'NOT_FOUND', 404);

        // Calculate commissions for each stakeholder
        const commissionBreakdown: Array<{
          role: string;
          recipientId: string;
          rate: number;
          baseAmount: number;
          grossCommission: number;
          tdsAmount: number;
          netCommission: number;
        }> = [];

        // Channel Partner Commission (if exists)
        if (booking.channelPartnerId) {
          const rate = COMMISSION_RATES.CHANNEL_PARTNER.default;
          const grossCommission = (booking.totalAmount * rate) / 100;
          const tdsAmount = grossCommission * 0.1; // 10% TDS
          commissionBreakdown.push({
            role: 'CHANNEL_PARTNER',
            recipientId: booking.channelPartnerId,
            rate,
            baseAmount: booking.totalAmount,
            grossCommission,
            tdsAmount,
            netCommission: grossCommission - tdsAmount,
          });
        }

        // Sales Executive Commission
        if (booking.salesPersonId) {
          const rate = COMMISSION_RATES.SALES_EXECUTIVE.default;
          const grossCommission = (booking.totalAmount * rate) / 100;
          const tdsAmount = grossCommission * 0.1;
          commissionBreakdown.push({
            role: 'SALES_EXECUTIVE',
            recipientId: booking.salesPersonId,
            rate,
            baseAmount: booking.totalAmount,
            grossCommission,
            tdsAmount,
            netCommission: grossCommission - tdsAmount,
          });
        }

        return success({
          booking: {
            id: booking.id,
            bookingNumber: booking.bookingNumber,
            totalAmount: booking.totalAmount,
            property: booking.property,
          },
          commissionBreakdown,
          totalCommission: commissionBreakdown.reduce((sum, c) => sum + c.netCommission, 0),
        });
      }

      default: {
        // List all commissions with filters
        const filters: Record<string, string | null> = {};
        if (status) filters.status = status;
        if (partnerId) filters.partnerId = partnerId;
        if (bookingId) filters.bookingId = bookingId;

        const commissions = await db.commission.findMany({
          where: filters,
          include: {
            booking: {
              include: {
                property: {
                  include: {
                    project: { select: { name: true } },
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 50,
        });

        return success(commissions);
      }
    }
  } catch (err) {
    console.error('Commission API Error:', err);
    return error('Internal server error', 'SERVER_ERROR', 500);
  }
}

export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  try {
    const body = await request.json();

    switch (action) {
      case 'approve': {
        // Approve commission for disbursement
        const { commissionId, approvedById } = body;
        
        const commission = await db.commission.update({
          where: { id: commissionId },
          data: {
            status: 'APPROVED',
            approvedById,
            approvedAt: new Date(),
          },
        });

        return success(commission, 'Commission approved successfully');
      }

      case 'disburse': {
        // Record commission payment
        const { commissionId, paymentReference, paidAmount } = body;

        const commission = await db.commission.update({
          where: { id: commissionId },
          data: {
            status: 'PAID',
            paidAmount,
            paidAt: new Date(),
            paymentReference,
          },
        });

        return success(commission, 'Commission disbursed successfully');
      }

      case 'create': {
        // Create commission record
        const {
          bookingId,
          partnerId,
          commissionType,
          commissionRate,
          commissionBase,
          grossCommission,
          tdsAmount,
          netCommission,
          triggerMilestone,
        } = body;

        const commission = await db.commission.create({
          data: {
            bookingId,
            partnerId,
            commissionType: commissionType || 'PERCENTAGE',
            commissionRate,
            commissionBase,
            grossCommission,
            tdsAmount: tdsAmount || 0,
            otherDeductions: 0,
            netCommission,
            payableAmount: netCommission,
            paidAmount: 0,
            status: 'PENDING',
            triggerMilestone,
          },
        });

        return success(commission, 'Commission created successfully');
      }

      default:
        return error('Invalid action', 'INVALID_ACTION');
    }
  } catch (err) {
    console.error('Commission POST Error:', err);
    return error('Failed to process request', 'PROCESS_ERROR', 500);
  }
}

// Clawback commission on cancellation
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { commissionId, reason, clawbackAmount } = body;

    const commission = await db.commission.update({
      where: { id: commissionId },
      data: {
        status: 'ON_HOLD',
        notes: `Clawback initiated: ${reason}. Amount: ${clawbackAmount}`,
        updatedAt: new Date(),
      },
    });

    return success(commission, 'Commission clawback initiated');
  } catch (err) {
    console.error('Commission PUT Error:', err);
    return error('Failed to update commission', 'UPDATE_ERROR', 500);
  }
}
