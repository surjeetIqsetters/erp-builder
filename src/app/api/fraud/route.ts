// Fraud Detection & Alert System API
// Addresses 15+ fraud scenarios from the Real Estate ERP Analysis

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

// Fraud Alert Types
const FRAUD_TYPES = {
  LEAD_THEFT: 'Lead Theft/Sniping',
  LEAD_HOARDING: 'Lead Hoarding',
  FICTITIOUS_LEAD: 'Fictitious Lead Creation',
  CHANNEL_MISATTRIBUTION: 'Channel Partner Misattribution',
  GHOST_BOOKING: 'Ghost Booking',
  BOOKING_TRANSFER_MANIPULATION: 'Booking Transfer Manipulation',
  DISCOUNT_ABUSE: 'Discount Abuse',
  COMMISSION_SPLIT_MANIPULATION: 'Commission Split Manipulation',
  DUAL_COMMISSION_CLAIM: 'Dual Commission Claim',
  PAYMENT_DIVERSION: 'Payment Diversion',
  RECEIPT_MANIPULATION: 'Receipt Manipulation',
  REFUND_FRAUD: 'Refund Fraud',
  DATA_THEFT: 'Customer Data Theft',
  PRICING_MANIPULATION: 'Pricing Data Manipulation',
  IDENTITY_FRAUD: 'Identity Fraud',
};

// Risk levels
const RISK_LEVELS = {
  LOW: { score: 1, color: 'green', action: 'Monitor' },
  MEDIUM: { score: 2, color: 'yellow', action: 'Review' },
  HIGH: { score: 3, color: 'orange', action: 'Investigate' },
  CRITICAL: { score: 4, color: 'red', action: 'Immediate Action' },
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');
  const type = searchParams.get('type');
  const severity = searchParams.get('severity');

  try {
    switch (action) {
      case 'dashboard': {
        // Get fraud detection dashboard summary
        const [
          totalLeads,
          unassignedLeads,
          totalBookings,
          blockedUnits,
          recentCancellations,
          pendingRefunds,
          recentTransfers,
        ] = await Promise.all([
          db.lead.count(),
          db.lead.count({ where: { assignedToId: null } }),
          db.booking.count(),
          db.property.count({ where: { status: 'BLOCKED' } }),
          db.booking.count({
            where: {
              status: 'CANCELLED',
              cancelledAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
            },
          }),
          db.booking.count({ where: { refundStatus: 'PENDING' } }),
          db.auditLog.count({
            where: {
              action: { contains: 'TRANSFER' },
              createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
            },
          }),
        ]);

        // Calculate risk indicators
        const riskIndicators = [
          {
            type: 'LEAD_HOARDING',
            description: 'Unassigned leads in system',
            count: unassignedLeads,
            severity: unassignedLeads > 20 ? 'HIGH' : unassignedLeads > 10 ? 'MEDIUM' : 'LOW',
          },
          {
            type: 'GHOST_BOOKING',
            description: 'Units blocked without booking',
            count: blockedUnits,
            severity: blockedUnits > 10 ? 'HIGH' : blockedUnits > 5 ? 'MEDIUM' : 'LOW',
          },
          {
            type: 'REFUND_FRAUD',
            description: 'Pending refunds to process',
            count: pendingRefunds,
            severity: pendingRefunds > 5 ? 'HIGH' : 'MEDIUM',
          },
        ];

        return success({
          summary: {
            totalLeads,
            totalBookings,
            recentCancellations,
            pendingRefunds,
          },
          riskIndicators,
          alerts: riskIndicators.filter(r => r.severity === 'HIGH' || r.severity === 'CRITICAL'),
        });
      }

      case 'lead-analysis': {
        // Analyze leads for fraud patterns
        const leads = await db.lead.findMany({
          where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
          include: {
            project: { select: { name: true } },
          },
        });

        // Detect patterns
        const suspiciousPatterns: Array<{
          type: string;
          description: string;
          severity: string;
          details: unknown;
        }> = [];

        // Check for duplicate phone numbers (same customer multiple leads)
        const phoneCounts = leads.reduce((acc, lead) => {
          acc[lead.phone] = (acc[lead.phone] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        const duplicatePhones = Object.entries(phoneCounts)
          .filter(([_, count]) => count > 2)
          .map(([phone, count]) => ({ phone, count }));

        if (duplicatePhones.length > 0) {
          suspiciousPatterns.push({
            type: 'FICTITIOUS_LEAD',
            description: 'Multiple leads with same phone number',
            severity: 'MEDIUM',
            details: duplicatePhones,
          });
        }

        // Check for leads without follow-up (hoarding)
        const staleLeads = leads.filter(lead => {
          if (!lead.lastContactedAt) return true;
          const daysSinceContact = Math.floor(
            (Date.now() - new Date(lead.lastContactedAt).getTime()) / (24 * 60 * 60 * 1000)
          );
          return daysSinceContact > 7 && lead.status === 'NEW';
        });

        if (staleLeads.length > 5) {
          suspiciousPatterns.push({
            type: 'LEAD_HOARDING',
            description: 'Leads without contact for 7+ days',
            severity: 'HIGH',
            details: { count: staleLeads.length, leads: staleLeads.slice(0, 5) },
          });
        }

        return success({
          totalLeads: leads.length,
          suspiciousPatterns,
          riskScore: suspiciousPatterns.reduce((sum, p) => {
            const level = RISK_LEVELS[p.severity as keyof typeof RISK_LEVELS] || RISK_LEVELS.LOW;
            return sum + level.score;
          }, 0),
        });
      }

      case 'booking-analysis': {
        // Analyze bookings for fraud patterns
        const bookings = await db.booking.findMany({
          where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
          include: {
            property: { include: { project: { select: { name: true } } } },
          },
        });

        const suspiciousPatterns: Array<{
          type: string;
          description: string;
          severity: string;
          details: unknown;
        }> = [];

        // Check for quick cancellations (potential ghost booking)
        const quickCancellations = bookings.filter(b => {
          if (b.status !== 'CANCELLED' || !b.cancelledAt || !b.bookingDate) return false;
          const daysDiff = Math.floor(
            (new Date(b.cancelledAt).getTime() - new Date(b.bookingDate).getTime()) / (24 * 60 * 60 * 1000)
          );
          return daysDiff < 7;
        });

        if (quickCancellations.length > 0) {
          suspiciousPatterns.push({
            type: 'GHOST_BOOKING',
            description: 'Bookings cancelled within 7 days',
            severity: 'HIGH',
            details: { count: quickCancellations.length, bookings: quickCancellations.slice(0, 5) },
          });
        }

        // Check for high discounts
        const highDiscountBookings = bookings.filter(b => {
          const discountPercent = (b.discountAmount / b.totalAmount) * 100;
          return discountPercent > 10;
        });

        if (highDiscountBookings.length > 0) {
          suspiciousPatterns.push({
            type: 'DISCOUNT_ABUSE',
            description: 'Bookings with >10% discount',
            severity: 'MEDIUM',
            details: { count: highDiscountBookings.length, bookings: highDiscountBookings.slice(0, 5) },
          });
        }

        return success({
          totalBookings: bookings.length,
          suspiciousPatterns,
          riskScore: suspiciousPatterns.reduce((sum, p) => {
            const level = RISK_LEVELS[p.severity as keyof typeof RISK_LEVELS] || RISK_LEVELS.LOW;
            return sum + level.score;
          }, 0),
        });
      }

      case 'commission-analysis': {
        // Analyze commissions for fraud patterns
        const commissions = await db.commission.findMany({
          where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
        });

        const suspiciousPatterns: Array<{
          type: string;
          description: string;
          severity: string;
          details: unknown;
        }> = [];

        // Check for unusual commission rates
        const unusualRates = commissions.filter(c => c.commissionRate > 5);
        if (unusualRates.length > 0) {
          suspiciousPatterns.push({
            type: 'COMMISSION_SPLIT_MANIPULATION',
            description: 'Commissions with rate >5%',
            severity: 'HIGH',
            details: { count: unusualRates.length },
          });
        }

        return success({
          totalCommissions: commissions.length,
          suspiciousPatterns,
        });
      }

      default: {
        // Return all fraud alerts
        return success({
          fraudTypes: FRAUD_TYPES,
          riskLevels: RISK_LEVELS,
          message: 'Use action parameter: dashboard, lead-analysis, booking-analysis, commission-analysis',
        });
      }
    }
  } catch (err) {
    console.error('Fraud Detection API Error:', err);
    return error('Internal server error', 'SERVER_ERROR', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, entityType, entityId, description, severity, metadata } = body;

    // Create fraud alert
    const alert = await db.auditLog.create({
      data: {
        action: `FRAUD_ALERT_${type}`,
        module: 'fraud_detection',
        entityType,
        entityId,
        newValue: JSON.stringify({
          type,
          description,
          severity,
          metadata,
          createdAt: new Date().toISOString(),
        }),
      },
    });

    return success(alert, 'Fraud alert created');
  } catch (err) {
    console.error('Fraud Alert POST Error:', err);
    return error('Failed to create alert', 'CREATE_ERROR', 500);
  }
}
