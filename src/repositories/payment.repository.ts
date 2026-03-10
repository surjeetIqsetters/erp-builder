/**
 * ============================================
 * PAYMENT REPOSITORY
 * ============================================
 * 
 * Purpose: Data access layer for Payment entity
 * 
 * Features:
 * - CRUD operations for payments
 * - Payment tracking and reconciliation
 * - Due date management
 * - Statistics and aggregations
 * 
 * @module repositories/payment.repository
 */

import { Payment } from '@prisma/client';
import { BaseRepository, Filter, PaginatedResult, TransactionClient } from './base.repository';
import { logger } from '@/lib/core/logger';

// ============================================
// TYPES
// ============================================

/**
 * Payment with related entities
 */
export type PaymentWithRelations = Payment & {
  booking: {
    id: string;
    bookingNumber: string;
    customer: { id: string; name: string };
    property: { id: string; unitNumber: string };
  };
};

/**
 * Create payment DTO
 */
export interface CreatePaymentDTO {
  paymentNumber: string;
  bookingId: string;
  paymentType: string;
  installmentNumber?: number | null;
  dueAmount: number;
  paidAmount?: number;
  outstandingAmount: number;
  dueDate: Date;
  paidDate?: Date | null;
  paymentMethod?: string | null;
  transactionReference?: string | null;
  bankName?: string | null;
  chequeNumber?: string | null;
  chequeDate?: Date | null;
  status?: string;
  receiptNumber?: string | null;
  notes?: string | null;
}

/**
 * Update payment DTO
 */
export interface UpdatePaymentDTO {
  paidAmount?: number;
  outstandingAmount?: number;
  paidDate?: Date | null;
  paymentMethod?: string | null;
  transactionReference?: string | null;
  bankName?: string | null;
  chequeNumber?: string | null;
  chequeDate?: Date | null;
  status?: string;
  receiptNumber?: string | null;
  receiptGeneratedAt?: Date | null;
  approvedById?: string | null;
  approvedAt?: Date | null;
  lateFeeAmount?: number;
  lateFeeWaived?: number;
  notes?: string | null;
}

/**
 * Payment filter DTO
 */
export interface PaymentFilterDTO extends Filter<Payment> {
  bookingId?: string;
  paymentType?: string | string[];
  status?: string | string[];
  paymentMethod?: string;
  dueDateFrom?: Date;
  dueDateTo?: Date;
  paidDateFrom?: Date;
  paidDateTo?: Date;
  isOverdue?: boolean;
  minAmount?: number;
  maxAmount?: number;
}

/**
 * Payment statistics
 */
export interface PaymentStatistics {
  total: number;
  byStatus: Array<{ status: string; count: number }>;
  byPaymentType: Array<{ paymentType: string; count: number }>;
  totalDueAmount: number;
  totalPaidAmount: number;
  totalOutstanding: number;
  overdueCount: number;
  overdueAmount: number;
  collectionRate: number;
}

// ============================================
// PAYMENT REPOSITORY
// ============================================

/**
 * Payment Repository
 * Handles all data access operations for Payment entity
 */
export class PaymentRepository extends BaseRepository<Payment, CreatePaymentDTO, UpdatePaymentDTO> {
  constructor() {
    super('payment');
  }

  // ============================================
  // CUSTOM QUERIES
  // ============================================

  /**
   * Find payments by booking
   */
  async findByBooking(bookingId: string): Promise<Payment[]> {
    return this.findMany({ bookingId } as Filter<Payment>, {
      orderBy: { installmentNumber: 'asc' },
    });
  }

  /**
   * Find payments by status
   */
  async findByStatus(status: string): Promise<Payment[]> {
    return this.findMany({ status } as Filter<Payment>);
  }

  /**
   * Find overdue payments
   */
  async findOverdue(limit: number = 50): Promise<PaymentWithRelations[]> {
    try {
      return await this.model.findMany({
        where: {
          dueDate: { lt: new Date() },
          status: { in: ['PENDING', 'PARTIAL'] },
        },
        take: limit,
        orderBy: { dueDate: 'asc' },
        include: {
          booking: {
            select: {
              id: true,
              bookingNumber: true,
              customer: { select: { id: true, name: true } },
              property: { select: { id: true, unitNumber: true } },
            },
          },
        },
      });
    } catch (error) {
      logger.error('Error finding overdue payments', error as Error);
      throw error;
    }
  }

  /**
   * Find payments due this month
   */
  async findDueThisMonth(): Promise<Payment[]> {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    try {
      return await this.model.findMany({
        where: {
          dueDate: { gte: firstDay, lte: lastDay },
          status: { in: ['PENDING', 'PARTIAL'] },
        },
        orderBy: { dueDate: 'asc' },
      });
    } catch (error) {
      logger.error('Error finding payments due this month', error as Error);
      throw error;
    }
  }

  /**
   * Find payments with advanced filtering
   */
  async findWithFilter(
    filter: PaymentFilterDTO,
    page: number = 1,
    limit: number = 20,
    sortBy: string = 'dueDate',
    sortOrder: 'asc' | 'desc' = 'asc'
  ): Promise<PaginatedResult<PaymentWithRelations>> {
    const where: Record<string, unknown> = {};

    // Entity filters
    if (filter.bookingId) where.bookingId = filter.bookingId;
    if (filter.paymentMethod) where.paymentMethod = filter.paymentMethod;

    // Type filter
    if (filter.paymentType) {
      where.paymentType = Array.isArray(filter.paymentType)
        ? { in: filter.paymentType }
        : filter.paymentType;
    }

    // Status filter
    if (filter.status) {
      where.status = Array.isArray(filter.status) ? { in: filter.status } : filter.status;
    }

    // Due date range filter
    if (filter.dueDateFrom || filter.dueDateTo) {
      where.dueDate = {};
      if (filter.dueDateFrom) (where.dueDate as Record<string, unknown>).gte = filter.dueDateFrom;
      if (filter.dueDateTo) (where.dueDate as Record<string, unknown>).lte = filter.dueDateTo;
    }

    // Paid date range filter
    if (filter.paidDateFrom || filter.paidDateTo) {
      where.paidDate = {};
      if (filter.paidDateFrom) (where.paidDate as Record<string, unknown>).gte = filter.paidDateFrom;
      if (filter.paidDateTo) (where.paidDate as Record<string, unknown>).lte = filter.paidDateTo;
    }

    // Overdue filter
    if (filter.isOverdue === true) {
      where.dueDate = { lt: new Date() };
      where.status = { in: ['PENDING', 'PARTIAL'] };
    }

    // Amount range filter
    if (filter.minAmount !== undefined || filter.maxAmount !== undefined) {
      where.dueAmount = {};
      if (filter.minAmount !== undefined) (where.dueAmount as Record<string, unknown>).gte = filter.minAmount;
      if (filter.maxAmount !== undefined) (where.dueAmount as Record<string, unknown>).lte = filter.maxAmount;
    }

    return this.findManyPaginated(where as Filter<Payment>, { page, limit }, { sortBy, sortOrder }, {
      include: {
        booking: {
          select: {
            id: true,
            bookingNumber: true,
            customer: { select: { id: true, name: true } },
            property: { select: { id: true, unitNumber: true } },
          },
        },
      },
    }) as Promise<PaginatedResult<PaymentWithRelations>>;
  }

  /**
   * Get payment with relations
   */
  async findByIdWithRelations(id: string): Promise<PaymentWithRelations | null> {
    try {
      return await this.model.findUnique({
        where: { id },
        include: {
          booking: {
            select: {
              id: true,
              bookingNumber: true,
              customer: { select: { id: true, name: true } },
              property: { select: { id: true, unitNumber: true } },
            },
          },
        },
      });
    } catch (error) {
      logger.error('Error finding payment with relations', error as Error, { id });
      throw error;
    }
  }

  // ============================================
  // PAYMENT PROCESSING
  // ============================================

  /**
   * Record payment
   */
  async recordPayment(
    id: string,
    amount: number,
    paymentMethod: string,
    transactionReference: string,
    tx?: TransactionClient
  ): Promise<Payment> {
    const payment = await this.findById(id);
    if (!payment) throw new Error('Payment not found');

    const newPaidAmount = payment.paidAmount + amount;
    const newOutstanding = payment.dueAmount - newPaidAmount;
    const newStatus = newOutstanding <= 0 ? 'PAID' : 'PARTIAL';

    return this.update(id, {
      paidAmount: newPaidAmount,
      outstandingAmount: Math.max(0, newOutstanding),
      paidDate: new Date(),
      paymentMethod,
      transactionReference,
      status: newStatus,
    }, tx);
  }

  /**
   * Generate receipt
   */
  async generateReceipt(id: string, receiptNumber: string, tx?: TransactionClient): Promise<Payment> {
    return this.update(id, {
      receiptNumber,
      receiptGeneratedAt: new Date(),
    }, tx);
  }

  /**
   * Approve payment
   */
  async approve(id: string, approvedById: string, tx?: TransactionClient): Promise<Payment> {
    return this.update(id, {
      approvedById,
      approvedAt: new Date(),
      status: 'PAID',
    }, tx);
  }

  // ============================================
  // STATISTICS
  // ============================================

  /**
   * Get payment statistics
   */
  async getStatistics(bookingId?: string): Promise<PaymentStatistics> {
    try {
      const where = bookingId ? { bookingId } : {};

      const [total, byStatus, byPaymentType, aggregations, overdue] = await Promise.all([
        this.model.count({ where }),
        this.model.groupBy({
          by: ['status'],
          where,
          _count: true,
        }),
        this.model.groupBy({
          by: ['paymentType'],
          where,
          _count: true,
        }),
        this.model.aggregate({
          where,
          _sum: {
            dueAmount: true,
            paidAmount: true,
            outstandingAmount: true,
          },
        }),
        this.model.aggregate({
          where: {
            ...where,
            dueDate: { lt: new Date() },
            status: { in: ['PENDING', 'PARTIAL'] },
          },
          _count: true,
          _sum: { outstandingAmount: true },
        }),
      ]);

      const totalDueAmount = (aggregations._sum.dueAmount as number) || 0;
      const totalPaidAmount = (aggregations._sum.paidAmount as number) || 0;

      return {
        total,
        byStatus: byStatus.map((s: { status: string; _count: number }) => ({ status: s.status, count: s._count })),
        byPaymentType: byPaymentType.map((t: { paymentType: string; _count: number }) => ({
          paymentType: t.paymentType,
          count: t._count,
        })),
        totalDueAmount,
        totalPaidAmount,
        totalOutstanding: (aggregations._sum.outstandingAmount as number) || 0,
        overdueCount: overdue._count,
        overdueAmount: (overdue._sum.outstandingAmount as number) || 0,
        collectionRate: totalDueAmount > 0 ? (totalPaidAmount / totalDueAmount) * 100 : 0,
      };
    } catch (error) {
      logger.error('Error getting payment statistics', error as Error);
      throw error;
    }
  }

  // ============================================
  // BULK OPERATIONS
  // ============================================

  /**
   * Bulk update status
   */
  async bulkUpdateStatus(ids: string[], status: string): Promise<number> {
    return this.updateMany(
      { id: { in: ids } } as Filter<Payment>,
      { status } as Partial<UpdatePaymentDTO>
    );
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const paymentRepository = new PaymentRepository();
