/**
 * ============================================
 * COMMISSION SERVICE
 * ============================================
 * 
 * Purpose: Business logic layer for Commission operations
 * 
 * Features:
 * - Multi-tier commission calculations
 * - TDS and GST handling
 * - Approval workflow
 * - Payout processing
 * - Clawback management
 * 
 * @module services/commission.service
 */

import { Commission, CommissionStatus, CommissionType } from '@prisma/client';
import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { 
  AppError, 
  NotFoundError, 
  ValidationError, 
  BusinessRuleError,
  assertExists 
} from '@/lib/core/errors';
import { formatCurrency, generateId, calculatePercentage } from '@/utils/common';

// ============================================
// TYPES
// ============================================

/**
 * Commission tier configuration
 */
export interface CommissionTier {
  id: string;
  name: string;
  percentage: number;
  slabMin?: number;
  slabMax?: number;
  position: number;
}

/**
 * Commission calculation input
 */
export interface CalculateCommissionInput {
  bookingId: string;
  bookingAmount: number;
  channelPartnerId: string;
  salesPersonId?: string;
  teamLeadId?: string;
  managerId?: string;
  projectId: string;
  propertyId: string;
  commissionType?: CommissionType;
  customPercentage?: number;
}

/**
 * Commission calculation result
 */
export interface CommissionCalculationResult {
  grossCommission: number;
  tiers: Array<{
    recipientId: string;
    recipientType: 'CHANNEL_PARTNER' | 'SALES_PERSON' | 'TEAM_LEAD' | 'MANAGER';
    percentage: number;
    amount: number;
    tds: number;
    netAmount: number;
  }>;
  totalTDS: number;
  gst: number;
  netPayable: number;
  breakdown: {
    baseCommission: number;
    incentives: number;
    adjustments: number;
  };
}

/**
 * Create commission input
 */
export interface CreateCommissionInput {
  bookingId: string;
  userId: string;
  amount: number;
  percentage: number;
  type: CommissionType;
  dueDate?: Date;
  remarks?: string;
}

/**
 * Update commission input
 */
export interface UpdateCommissionInput {
  amount?: number;
  percentage?: number;
  status?: CommissionStatus;
  paidDate?: Date;
  transactionRef?: string;
  remarks?: string;
}

/**
 * Commission filter
 */
export interface CommissionFilter {
  status?: CommissionStatus | CommissionStatus[];
  type?: CommissionType | CommissionType[];
  userId?: string | string[];
  projectId?: string | string[];
  dateFrom?: Date;
  dateTo?: Date;
  minAmount?: number;
  maxAmount?: number;
}

/**
 * Commission statistics
 */
export interface CommissionStatistics {
  totalCommissions: number;
  totalAmount: number;
  totalPaid: number;
  totalPending: number;
  totalTDS: number;
  byStatus: Record<CommissionStatus, number>;
  byType: Record<CommissionType, number>;
  averageCommission: number;
  topEarners: Array<{
    userId: string;
    userName: string;
    totalAmount: number;
    commissionCount: number;
  }>;
}

/**
 * Approval workflow result
 */
export interface ApprovalResult {
  commission: Commission;
  previousStatus: CommissionStatus;
  approvedBy: string;
  approvedAt: Date;
  nextAction?: string;
}

/**
 * Clawback input
 */
export interface ClawbackInput {
  bookingId: string;
  reason: string;
  percentage: number; // Percentage to clawback
  cancellationDate: Date;
}

// ============================================
// COMMISSION TIERS CONFIGURATION
// ============================================

const DEFAULT_COMMISSION_TIERS: CommissionTier[] = [
  { id: 'tier-1', name: 'Sales Person', percentage: 1.0, position: 1 },
  { id: 'tier-2', name: 'Team Lead', percentage: 0.5, position: 2 },
  { id: 'tier-3', name: 'Manager', percentage: 0.25, position: 3 },
  { id: 'tier-4', name: 'Channel Partner', percentage: 2.0, position: 4 },
];

// TDS Rates (India)
const TDS_RATES = {
  RESIDENT_INDIVIDUAL: 0.10, // 10%
  RESIDENT_COMPANY: 0.10, // 10%
  NON_RESIDENT: 0.20, // 20% for non-residents
  PAN_NOT_AVAILABLE: 0.20, // 20% if PAN not available
};

// GST Rate
const GST_RATE = 0.18; // 18%

// Status transitions
const VALID_STATUS_TRANSITIONS: Record<CommissionStatus, CommissionStatus[]> = {
  PENDING: ['APPROVED', 'ON_HOLD', 'CANCELLED'],
  APPROVED: ['PROCESSING', 'ON_HOLD', 'CANCELLED'],
  PROCESSING: ['PAID', 'FAILED', 'ON_HOLD'],
  PAID: [], // Terminal state
  ON_HOLD: ['PENDING', 'APPROVED', 'CANCELLED'],
  FAILED: ['PROCESSING', 'CANCELLED'],
  CANCELLED: [], // Terminal state
};

// ============================================
// COMMISSION SERVICE CLASS
// ============================================

/**
 * Commission Service
 * Handles all business logic for Commission operations
 */
export class CommissionService {
  private cachePrefix = 'commission';
  private cacheTTL = 300; // 5 minutes

  // ============================================
  // CALCULATION METHODS
  // ============================================

  /**
   * Calculate commission for a booking
   * 
   * Business Rules:
   * 1. Calculate base commission percentage based on project/type
   * 2. Distribute across tiers (sales person, team lead, manager, channel partner)
   * 3. Apply TDS based on recipient type
   * 4. Calculate GST
   * 5. Return detailed breakdown
   */
  async calculateCommission(input: CalculateCommissionInput): Promise<CommissionCalculationResult> {
    const {
      bookingAmount,
      channelPartnerId,
      salesPersonId,
      teamLeadId,
      managerId,
      customPercentage,
    } = input;

    // Get project commission configuration or use defaults
    const commissionConfig = await this.getCommissionConfig(input.projectId);
    const basePercentage = customPercentage || commissionConfig.defaultPercentage || 2.0;

    // Calculate gross commission
    const grossCommission = calculatePercentage(bookingAmount, basePercentage);

    // Distribute across tiers
    const tiers: CommissionCalculationResult['tiers'] = [];
    let totalTDS = 0;

    // Channel Partner commission
    if (channelPartnerId) {
      const cpTier = DEFAULT_COMMISSION_TIERS.find(t => t.name === 'Channel Partner')!;
      const amount = calculatePercentage(bookingAmount, cpTier.percentage);
      const tds = await this.calculateTDS(channelPartnerId, amount);
      totalTDS += tds;

      tiers.push({
        recipientId: channelPartnerId,
        recipientType: 'CHANNEL_PARTNER',
        percentage: cpTier.percentage,
        amount,
        tds,
        netAmount: amount - tds,
      });
    }

    // Sales Person commission
    if (salesPersonId) {
      const spTier = DEFAULT_COMMISSION_TIERS.find(t => t.name === 'Sales Person')!;
      const amount = calculatePercentage(bookingAmount, spTier.percentage);
      const tds = await this.calculateTDS(salesPersonId, amount);
      totalTDS += tds;

      tiers.push({
        recipientId: salesPersonId,
        recipientType: 'SALES_PERSON',
        percentage: spTier.percentage,
        amount,
        tds,
        netAmount: amount - tds,
      });
    }

    // Team Lead commission
    if (teamLeadId) {
      const tlTier = DEFAULT_COMMISSION_TIERS.find(t => t.name === 'Team Lead')!;
      const amount = calculatePercentage(bookingAmount, tlTier.percentage);
      const tds = await this.calculateTDS(teamLeadId, amount);
      totalTDS += tds;

      tiers.push({
        recipientId: teamLeadId,
        recipientType: 'TEAM_LEAD',
        percentage: tlTier.percentage,
        amount,
        tds,
        netAmount: amount - tds,
      });
    }

    // Manager commission
    if (managerId) {
      const mgrTier = DEFAULT_COMMISSION_TIERS.find(t => t.name === 'Manager')!;
      const amount = calculatePercentage(bookingAmount, mgrTier.percentage);
      const tds = await this.calculateTDS(managerId, amount);
      totalTDS += tds;

      tiers.push({
        recipientId: managerId,
        recipientType: 'MANAGER',
        percentage: mgrTier.percentage,
        amount,
        tds,
        netAmount: amount - tds,
      });
    }

    // Calculate GST on total commission
    const gst = calculatePercentage(grossCommission, GST_RATE);

    return {
      grossCommission,
      tiers,
      totalTDS,
      gst,
      netPayable: grossCommission - totalTDS + gst,
      breakdown: {
        baseCommission: grossCommission,
        incentives: 0,
        adjustments: 0,
      },
    };
  }

  /**
   * Calculate TDS for a recipient
   */
  async calculateTDS(userId: string, amount: number): Promise<number> {
    // Get user details to determine TDS rate
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { panNumber: true, isResident: true },
    });

    let tdsRate = TDS_RATES.RESIDENT_INDIVIDUAL;

    if (!user) {
      tdsRate = TDS_RATES.PAN_NOT_AVAILABLE;
    } else if (user.isResident === false) {
      tdsRate = TDS_RATES.NON_RESIDENT;
    } else if (!user.panNumber) {
      tdsRate = TDS_RATES.PAN_NOT_AVAILABLE;
    }

    return calculatePercentage(amount, tdsRate);
  }

  // ============================================
  // CREATE OPERATIONS
  // ============================================

  /**
   * Create commission record
   */
  async createCommission(input: CreateCommissionInput, createdBy?: string): Promise<Commission> {
    const { bookingId, userId, amount, percentage, type, dueDate, remarks } = input;

    // Check if commission already exists for this booking/user
    const existing = await db.commission.findFirst({
      where: { bookingId, userId },
    });

    if (existing) {
      throw new BusinessRuleError('Commission already exists for this booking and user', {
        bookingId,
        userId,
      });
    }

    // Calculate TDS
    const tdsAmount = await this.calculateTDS(userId, amount);
    const gstAmount = calculatePercentage(amount, GST_RATE);

    const commission = await db.commission.create({
      data: {
        id: generateId('COMM'),
        bookingId,
        userId,
        amount,
        percentage,
        tdsAmount,
        gstAmount,
        netAmount: amount - tdsAmount + gstAmount,
        type,
        status: 'PENDING',
        dueDate: dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days default
        remarks,
      },
    });

    // Emit event
    await eventBus.emit('commission.created', {
      commissionId: commission.id,
      bookingId,
      userId,
      amount,
    });

    logger.info('Commission created', {
      commissionId: commission.id,
      bookingId,
      userId,
      amount,
    });

    return commission;
  }

  /**
   * Create commissions for entire booking based on calculation
   */
  async createCommissionsForBooking(
    input: CalculateCommissionInput,
    calculation: CommissionCalculationResult
  ): Promise<Commission[]> {
    const commissions: Commission[] = [];

    for (const tier of calculation.tiers) {
      const commission = await this.createCommission({
        bookingId: input.bookingId,
        userId: tier.recipientId,
        amount: tier.amount,
        percentage: tier.percentage,
        type: input.commissionType || 'SALES',
      });
      commissions.push(commission);
    }

    return commissions;
  }

  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get commission by ID
   */
  async getCommissionById(id: string): Promise<Commission> {
    const cacheKey = `${this.cachePrefix}:${id}`;
    const cached = await cache.get<Commission>(cacheKey);

    if (cached) {
      return cached;
    }

    const commission = await db.commission.findUnique({
      where: { id },
      include: {
        booking: {
          include: {
            property: true,
            customer: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
          },
        },
      },
    });

    assertExists(commission, 'Commission', id);

    await cache.set(cacheKey, commission, this.cacheTTL);

    return commission;
  }

  /**
   * Get commissions by booking ID
   */
  async getCommissionsByBooking(bookingId: string): Promise<Commission[]> {
    return db.commission.findMany({
      where: { bookingId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get commissions for a user (channel partner or employee)
   */
  async getUserCommissions(
    userId: string,
    filter?: CommissionFilter,
    page: number = 1,
    limit: number = 20
  ): Promise<{ data: Commission[]; total: number }> {
    const where: Record<string, unknown> = { userId };

    if (filter?.status) {
      where.status = Array.isArray(filter.status)
        ? { in: filter.status }
        : filter.status;
    }

    if (filter?.dateFrom || filter?.dateTo) {
      where.createdAt = {
        ...(filter.dateFrom && { gte: filter.dateFrom }),
        ...(filter.dateTo && { lte: filter.dateTo }),
      };
    }

    const [data, total] = await Promise.all([
      db.commission.findMany({
        where,
        include: {
          booking: {
            include: {
              property: true,
              project: true,
            },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.commission.count({ where }),
    ]);

    return { data, total };
  }

  /**
   * Get commission statistics
   */
  async getStatistics(projectId?: string, dateFrom?: Date, dateTo?: Date): Promise<CommissionStatistics> {
    const cacheKey = `commission:stats:${projectId || 'all'}:${dateFrom?.getTime() || 0}:${dateTo?.getTime() || 0}`;

    return cache.memoize(
      cacheKey,
      async () => {
        const where: Record<string, unknown> = {};

        if (projectId) {
          where.booking = { projectId };
        }

        if (dateFrom || dateTo) {
          where.createdAt = {
            ...(dateFrom && { gte: dateFrom }),
            ...(dateTo && { lte: dateTo }),
          };
        }

        const commissions = await db.commission.findMany({
          where,
          include: {
            user: {
              select: { id: true, name: true },
            },
          },
        });

        // Calculate statistics
        const totalAmount = commissions.reduce((sum, c) => sum + c.amount, 0);
        const totalPaid = commissions
          .filter(c => c.status === 'PAID')
          .reduce((sum, c) => sum + c.amount, 0);
        const totalPending = commissions
          .filter(c => c.status === 'PENDING' || c.status === 'APPROVED')
          .reduce((sum, c) => sum + c.amount, 0);
        const totalTDS = commissions.reduce((sum, c) => sum + (c.tdsAmount || 0), 0);

        // Group by status
        const byStatus = commissions.reduce((acc, c) => {
          acc[c.status] = (acc[c.status] || 0) + 1;
          return acc;
        }, {} as Record<CommissionStatus, number>);

        // Group by type
        const byType = commissions.reduce((acc, c) => {
          acc[c.type] = (acc[c.type] || 0) + 1;
          return acc;
        }, {} as Record<CommissionType, number>);

        // Top earners
        const earnerMap = new Map<string, { userName: string; totalAmount: number; count: number }>();
        commissions.forEach(c => {
          const existing = earnerMap.get(c.userId) || {
            userName: c.user?.name || 'Unknown',
            totalAmount: 0,
            count: 0,
          };
          existing.totalAmount += c.amount;
          existing.count += 1;
          earnerMap.set(c.userId, existing);
        });

        const topEarners = Array.from(earnerMap.entries())
          .map(([userId, data]) => ({
            userId,
            userName: data.userName,
            totalAmount: data.totalAmount,
            commissionCount: data.count,
          }))
          .sort((a, b) => b.totalAmount - a.totalAmount)
          .slice(0, 10);

        return {
          totalCommissions: commissions.length,
          totalAmount,
          totalPaid,
          totalPending,
          totalTDS,
          byStatus,
          byType,
          averageCommission: commissions.length > 0 ? totalAmount / commissions.length : 0,
          topEarners,
        };
      },
      60 // 1 minute cache
    );
  }

  // ============================================
  // UPDATE OPERATIONS
  // ============================================

  /**
   * Update commission status
   */
  async updateStatus(
    id: string,
    status: CommissionStatus,
    userId?: string,
    remarks?: string
  ): Promise<Commission> {
    const existing = await db.commission.findUnique({ where: { id } });
    assertExists(existing, 'Commission', id);

    // Validate transition
    if (!VALID_STATUS_TRANSITIONS[existing.status].includes(status)) {
      throw new BusinessRuleError(
        `Cannot transition from ${existing.status} to ${status}`,
        { fromStatus: existing.status, toStatus: status }
      );
    }

    const commission = await db.commission.update({
      where: { id },
      data: {
        status,
        remarks: remarks || existing.remarks,
        ...(status === 'PAID' && { paidDate: new Date() }),
        updatedAt: new Date(),
      },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);

    // Emit event
    await eventBus.emit('commission.updated', {
      commissionId: id,
      previousStatus: existing.status,
      newStatus: status,
      updatedBy: userId,
    });

    logger.info('Commission status updated', {
      commissionId: id,
      previousStatus: existing.status,
      newStatus: status,
    });

    return commission;
  }

  /**
   * Approve commission
   */
  async approveCommission(id: string, approvedBy: string, remarks?: string): Promise<ApprovalResult> {
    const existing = await db.commission.findUnique({ where: { id } });
    assertExists(existing, 'Commission', id);

    if (existing.status !== 'PENDING') {
      throw new BusinessRuleError('Only pending commissions can be approved', {
        currentStatus: existing.status,
      });
    }

    const commission = await this.updateStatus(id, 'APPROVED', approvedBy, remarks);

    return {
      commission,
      previousStatus: existing.status,
      approvedBy,
      approvedAt: new Date(),
      nextAction: 'Ready for processing',
    };
  }

  /**
   * Process payout
   */
  async processPayout(
    id: string,
    transactionRef: string,
    processedBy: string
  ): Promise<Commission> {
    const existing = await db.commission.findUnique({ where: { id } });
    assertExists(existing, 'Commission', id);

    if (existing.status !== 'PROCESSING') {
      throw new BusinessRuleError('Commission must be in PROCESSING status for payout', {
        currentStatus: existing.status,
      });
    }

    const commission = await db.commission.update({
      where: { id },
      data: {
        status: 'PAID',
        transactionRef,
        paidDate: new Date(),
        updatedAt: new Date(),
      },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);

    // Emit event
    await eventBus.emit('commission.paid', {
      commissionId: id,
      amount: commission.amount,
      transactionRef,
      paidTo: commission.userId,
    });

    logger.info('Commission paid', {
      commissionId: id,
      amount: commission.amount,
      transactionRef,
    });

    return commission;
  }

  /**
   * Put commission on hold
   */
  async holdCommission(id: string, reason: string, userId: string): Promise<Commission> {
    const existing = await db.commission.findUnique({ where: { id } });
    assertExists(existing, 'Commission', id);

    if (!['PENDING', 'APPROVED', 'PROCESSING'].includes(existing.status)) {
      throw new BusinessRuleError('Cannot hold commission in current status', {
        currentStatus: existing.status,
      });
    }

    return this.updateStatus(id, 'ON_HOLD', userId, `On hold: ${reason}`);
  }

  /**
   * Release hold on commission
   */
  async releaseHold(id: string, userId: string): Promise<Commission> {
    const existing = await db.commission.findUnique({ where: { id } });
    assertExists(existing, 'Commission', id);

    if (existing.status !== 'ON_HOLD') {
      throw new BusinessRuleError('Commission is not on hold', {
        currentStatus: existing.status,
      });
    }

    // Return to previous status based on context
    const newStatus = existing.remarks?.includes('APPROVED') ? 'APPROVED' : 'PENDING';
    return this.updateStatus(id, newStatus, userId, 'Hold released');
  }

  // ============================================
  // CLAWBACK OPERATIONS
  // ============================================

  /**
   * Apply clawback for cancelled booking
   * 
   * Business Rules (RERA Compliance):
   * 1. If cancelled before agreement: Full clawback
   * 2. If cancelled after agreement: Partial clawback based on cancellation stage
   * 3. For paid commissions: Create negative commission record
   */
  async applyClawback(input: ClawbackInput): Promise<Commission[]> {
    const { bookingId, reason, percentage, cancellationDate } = input;

    // Get all commissions for this booking
    const commissions = await db.commission.findMany({
      where: { bookingId, status: { not: 'CANCELLED' } },
    });

    if (commissions.length === 0) {
      logger.info('No commissions found for clawback', { bookingId });
      return [];
    }

    const clawbackCommissions: Commission[] = [];

    for (const commission of commissions) {
      // Calculate clawback amount
      const clawbackAmount = calculatePercentage(commission.amount, percentage);

      if (commission.status === 'PAID') {
        // Create negative commission record for clawback
        const clawbackRecord = await db.commission.create({
          data: {
            id: generateId('CLAW'),
            bookingId,
            userId: commission.userId,
            amount: -clawbackAmount,
            percentage: -commission.percentage,
            tdsAmount: -calculatePercentage(clawbackAmount, 10), // Reverse TDS
            gstAmount: -calculatePercentage(clawbackAmount, GST_RATE),
            netAmount: -clawbackAmount,
            type: commission.type,
            status: 'PENDING',
            remarks: `Clawback: ${reason}`,
          },
        });

        clawbackCommissions.push(clawbackRecord);

        // Emit clawback event
        await eventBus.emit('commission.clawback', {
          originalCommissionId: commission.id,
          clawbackCommissionId: clawbackRecord.id,
          userId: commission.userId,
          amount: clawbackAmount,
          reason,
        });
      } else {
        // Cancel unpaid commissions
        await this.updateStatus(commission.id, 'CANCELLED', undefined, `Cancelled: ${reason}`);
      }

      logger.info('Clawback applied', {
        originalCommissionId: commission.id,
        clawbackAmount,
        reason,
      });
    }

    return clawbackCommissions;
  }

  // ============================================
  // PRIVATE HELPER METHODS
  // ============================================

  /**
   * Get commission configuration for a project
   */
  private async getCommissionConfig(projectId: string): Promise<{
    defaultPercentage: number;
    tiers: CommissionTier[];
  }> {
    const project = await db.project.findUnique({
      where: { id: projectId },
      select: { commissionPercentage: true },
    });

    return {
      defaultPercentage: project?.commissionPercentage || 2.0,
      tiers: DEFAULT_COMMISSION_TIERS,
    };
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const commissionService = new CommissionService();
