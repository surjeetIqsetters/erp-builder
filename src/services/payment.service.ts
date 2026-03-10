/**
 * ============================================
// PAYMENT SERVICE
 * ============================================
 * 
 * Purpose: Business logic for payment management
 * 
 * Features:
 * - Payment recording
 * - Receipt generation
 * - Late fee calculation
 * - Payment reminders
 * - Collection tracking
 * 
 * @module services/payment.service
 */

import { Payment, Booking } from '@prisma/client';
import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { 
  NotFoundError, 
  ValidationError, 
  BusinessRuleError,
  assertExists 
} from '@/lib/core/errors';
import { 
  formatCurrency, 
  formatDate, 
  generateReceiptNumber,
  generatePaymentNumber,
  getDaysBetween,
  calculatePercentage 
} from '@/utils/common';

// ============================================
// TYPES
// ============================================

export interface RecordPaymentInput {
  bookingId: string;
  paymentId?: string; // For existing scheduled payment
  paymentType: 'BOOKING_AMOUNT' | 'INSTALLMENT' | 'MAINTENANCE' | 'OTHER';
  amount: number;
  paymentMethod: string;
  transactionReference?: string;
  bankName?: string;
  chequeNumber?: string;
  chequeDate?: Date;
  notes?: string;
}

export interface PaymentFilter {
  bookingId?: string;
  status?: string | string[];
  dateFrom?: Date;
  dateTo?: Date;
  overdue?: boolean;
}

export interface PaymentStatistics {
  totalPending: number;
  totalOverdue: number;
  totalCollected: number;
  collectionRate: number;
  overdueCount: number;
  averageCollectionDays: number;
}

export interface DemandLetter {
  bookingNumber: string;
  customerName: string;
  customerAddress: string;
  propertyName: string;
  pendingAmount: number;
  overdueInstallments: Array<{
    installmentNumber: number;
    dueDate: Date;
    dueAmount: number;
    daysOverdue: number;
    lateFee: number;
  }>;
  totalPayable: number;
  generatedAt: Date;
}

// ============================================
// PAYMENT SERVICE CLASS
// ============================================

export class PaymentService {
  private cachePrefix = 'payment';
  private cacheTTL = 300;

  // Late fee configuration
  private readonly LATE_FEE_RATE = 0.02; // 2% per month
  private readonly GRACE_PERIOD_DAYS = 7;
  private readonly MAX_LATE_FEE_PERCENTAGE = 24; // 24% max per annum

  // ============================================
  // RECORD PAYMENT
  // ============================================

  /**
   * Record a payment
   * 
   * Business Rules:
   * 1. Validate payment amount
   * 2. Update payment record
   * 3. Generate receipt
   * 4. Emit payment received event
   */
  async recordPayment(input: RecordPaymentInput, userId?: string): Promise<Payment> {
    // Get booking details
    const booking = await db.booking.findUnique({
      where: { id: input.bookingId },
      include: {
        property: { include: { project: true } },
        customer: true,
      },
    });

    assertExists(booking, 'Booking', input.bookingId);

    // Find or create payment record
    let payment: Payment;
    
    if (input.paymentId) {
      payment = await db.payment.findUnique({
        where: { id: input.paymentId },
      });
      assertExists(payment, 'Payment', input.paymentId);
    } else {
      // Create new payment record
      payment = await db.payment.create({
        data: {
          paymentNumber: generatePaymentNumber(),
          bookingId: input.bookingId,
          paymentType: input.paymentType,
          installmentNumber: 0,
          dueAmount: input.amount,
          dueDate: new Date(),
          status: 'PENDING',
        },
      });
    }

    // Calculate late fee if applicable
    const lateFee = this.calculateLateFee(payment);
    const totalAmount = input.amount;

    // Record payment
    const updatedPayment = await db.$transaction(async (tx) => {
      const updated = await tx.payment.update({
        where: { id: payment.id },
        data: {
          paidAmount: totalAmount,
          outstandingAmount: payment.dueAmount - totalAmount + lateFee,
          paidDate: new Date(),
          paymentMethod: input.paymentMethod,
          transactionReference: input.transactionReference,
          bankName: input.bankName,
          chequeNumber: input.chequeNumber,
          chequeDate: input.chequeDate,
          status: totalAmount >= payment.dueAmount ? 'COMPLETED' : 'PARTIALLY_PAID',
          receiptNumber: generateReceiptNumber(),
          receiptGeneratedAt: new Date(),
          lateFeeAmount: lateFee,
          notes: input.notes,
        },
      });

      // Update booking collection amount
      await tx.booking.update({
        where: { id: input.bookingId },
        data: {
          // Would track total collected
        },
      });

      return updated;
    });

    // Emit event
    await eventBus.emit('payment.received', {
      paymentId: updatedPayment.id,
      bookingId: input.bookingId,
      amount: totalAmount,
      receiptNumber: updatedPayment.receiptNumber,
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:booking:${input.bookingId}`);
    await cache.delete(`booking:${input.bookingId}`);

    logger.info('Payment recorded', {
      paymentId: updatedPayment.id,
      bookingId: input.bookingId,
      amount: totalAmount,
      receiptNumber: updatedPayment.receiptNumber,
    });

    return updatedPayment;
  }

  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get payment by ID
   */
  async getPaymentById(id: string): Promise<Payment> {
    const payment = await db.payment.findUnique({
      where: { id },
      include: {
        booking: {
          include: {
            property: { include: { project: true } },
            customer: true,
          },
        },
      },
    });

    assertExists(payment, 'Payment', id);

    return payment;
  }

  /**
   * Get payments by booking
   */
  async getPaymentsByBooking(bookingId: string): Promise<Payment[]> {
    return db.payment.findMany({
      where: { bookingId },
      orderBy: { dueDate: 'asc' },
    });
  }

  /**
   * Get payments with filtering
   */
  async getPayments(filter: PaymentFilter, page: number = 1, limit: number = 20) {
    const where: Record<string, unknown> = {};

    if (filter.bookingId) where.bookingId = filter.bookingId;
    
    if (filter.status) {
      where.status = Array.isArray(filter.status)
        ? { in: filter.status }
        : filter.status;
    }

    if (filter.dateFrom || filter.dateTo) {
      where.dueDate = {};
      if (filter.dateFrom) (where.dueDate as Record<string, unknown>).gte = filter.dateFrom;
      if (filter.dateTo) (where.dueDate as Record<string, unknown>).lte = filter.dateTo;
    }

    if (filter.overdue) {
      where.status = 'PENDING';
      where.dueDate = { lt: new Date() };
    }

    const [payments, total] = await Promise.all([
      db.payment.findMany({
        where,
        include: {
          booking: {
            include: {
              property: { include: { project: { select: { name: true } } } },
              customer: { select: { id: true, name: true, phone: true } },
            },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { dueDate: 'asc' },
      }),
      db.payment.count({ where }),
    ]);

    return {
      data: payments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get payment statistics
   */
  async getStatistics(projectId?: string): Promise<PaymentStatistics> {
    const where = projectId
      ? { booking: { property: { projectId } } }
      : {};

    const [pendingResult, collectedResult, overduePayments] = await Promise.all([
      db.payment.aggregate({
        where: { ...where, status: 'PENDING' },
        _sum: { dueAmount: true },
        _count: true,
      }),
      db.payment.aggregate({
        where: { ...where, status: 'COMPLETED' },
        _sum: { paidAmount: true },
      }),
      db.payment.findMany({
        where: {
          ...where,
          status: 'PENDING',
          dueDate: { lt: new Date() },
        },
        select: { dueAmount: true, dueDate: true },
      }),
    ]);

    const totalPending = pendingResult._sum.dueAmount || 0;
    const totalCollected = collectedResult._sum.paidAmount || 0;
    const totalOverdue = overduePayments.reduce((sum, p) => sum + p.dueAmount, 0);

    return {
      totalPending,
      totalOverdue,
      totalCollected,
      collectionRate: calculatePercentage(totalCollected, totalCollected + totalPending),
      overdueCount: overduePayments.length,
      averageCollectionDays: 0, // Would calculate from payment history
    };
  }

  // ============================================
  // OVERDUE MANAGEMENT
  // ============================================

  /**
   * Get overdue payments
   */
  async getOverduePayments(daysOverdue?: number): Promise<Payment[]> {
    const cutoffDate = new Date();
    if (daysOverdue) {
      cutoffDate.setDate(cutoffDate.getDate() - daysOverdue);
    }

    return db.payment.findMany({
      where: {
        status: 'PENDING',
        dueDate: { lt: cutoffDate },
      },
      include: {
        booking: {
          include: {
            property: { include: { project: true } },
            customer: true,
          },
        },
      },
      orderBy: { dueDate: 'asc' },
    });
  }

  /**
   * Calculate late fee for payment
   */
  calculateLateFee(payment: Payment): number {
    if (payment.status === 'COMPLETED') return 0;

    const today = new Date();
    const dueDate = new Date(payment.dueDate);
    
    // Check grace period
    const graceDate = new Date(dueDate);
    graceDate.setDate(graceDate.getDate() + this.GRACE_PERIOD_DAYS);
    
    if (today <= graceDate) return 0;

    const daysOverdue = getDaysBetween(dueDate, today);
    const monthsOverdue = Math.ceil(daysOverdue / 30);
    
    // Calculate late fee (capped at max percentage)
    const lateFeePercentage = Math.min(
      monthsOverdue * (this.LATE_FEE_RATE * 100),
      this.MAX_LATE_FEE_PERCENTAGE
    );

    return Math.round((payment.outstandingAmount * lateFeePercentage) / 100);
  }

  /**
   * Apply late fees to overdue payments
   */
  async applyLateFees(): Promise<{ count: number; totalLateFees: number }> {
    const overduePayments = await this.getOverduePayments(this.GRACE_PERIOD_DAYS);
    
    let count = 0;
    let totalLateFees = 0;

    for (const payment of overduePayments) {
      const lateFee = this.calculateLateFee(payment);
      
      if (lateFee > 0 && lateFee !== payment.lateFeeAmount) {
        await db.payment.update({
          where: { id: payment.id },
          data: {
            lateFeeAmount: lateFee,
            lateFeeWaived: false,
          },
        });
        
        count++;
        totalLateFees += lateFee;
      }
    }

    logger.info('Late fees applied', { count, totalLateFees });

    return { count, totalLateFees };
  }

  /**
   * Generate demand letter
   */
  async generateDemandLetter(bookingId: string): Promise<DemandLetter> {
    const booking = await db.booking.findUnique({
      where: { id: bookingId },
      include: {
        property: { include: { project: true } },
        customer: true,
        payments: {
          where: {
            status: 'PENDING',
            dueDate: { lt: new Date() },
          },
          orderBy: { dueDate: 'asc' },
        },
      },
    });

    assertExists(booking, 'Booking', bookingId);

    const overdueInstallments = booking.payments.map(p => ({
      installmentNumber: p.installmentNumber,
      dueDate: p.dueDate,
      dueAmount: p.dueAmount,
      daysOverdue: getDaysBetween(p.dueDate, new Date()),
      lateFee: this.calculateLateFee(p),
    }));

    const totalPayable = overdueInstallments.reduce(
      (sum, i) => sum + i.dueAmount + i.lateFee,
      0
    );

    return {
      bookingNumber: booking.bookingNumber,
      customerName: (booking.customer as { name: string }).name,
      customerAddress: '', // Would get from customer profile
      propertyName: `${(booking.property as { unitNumber: string }).unitNumber} - ${(booking.property as { project: { name: string } }).project.name}`,
      pendingAmount: totalPayable,
      overdueInstallments,
      totalPayable,
      generatedAt: new Date(),
    };
  }

  // ============================================
  // REMINDERS
  // ============================================

  /**
   * Send payment reminders
   */
  async sendPaymentReminders(daysBeforeDue: number = 7): Promise<{ count: number }> {
    const reminderDate = new Date();
    reminderDate.setDate(reminderDate.getDate() + daysBeforeDue);

    const upcomingPayments = await db.payment.findMany({
      where: {
        status: 'PENDING',
        dueDate: {
          gte: new Date(),
          lte: reminderDate,
        },
      },
      include: {
        booking: {
          include: {
            customer: true,
            property: { include: { project: true } },
          },
        },
      },
    });

    for (const payment of upcomingPayments) {
      await eventBus.emit('payment.reminder.sent', {
        paymentId: payment.id,
        bookingId: payment.bookingId,
        type: 'UPCOMING',
        daysRemaining: daysBeforeDue,
      });
    }

    logger.info('Payment reminders sent', { count: upcomingPayments.length });

    return { count: upcomingPayments.length };
  }

  /**
   * Send overdue notifications
   */
  async sendOverdueNotifications(): Promise<{ count: number }> {
    const overduePayments = await this.getOverduePayments();

    for (const payment of overduePayments) {
      await eventBus.emit('payment.overdue', {
        paymentId: payment.id,
        daysOverdue: getDaysBetween(payment.dueDate, new Date()),
      });
    }

    logger.info('Overdue notifications sent', { count: overduePayments.length });

    return { count: overduePayments.length };
  }

  // ============================================
  // RECEIPT OPERATIONS
  // ============================================

  /**
   * Get receipt details
   */
  async getReceipt(paymentId: string) {
    const payment = await this.getPaymentById(paymentId);

    if (!payment.receiptNumber) {
      throw new BusinessRuleError('Receipt not generated for this payment');
    }

    return {
      receiptNumber: payment.receiptNumber,
      receiptDate: payment.receiptGeneratedAt,
      paymentNumber: payment.paymentNumber,
      paymentMethod: payment.paymentMethod,
      amount: payment.paidAmount,
      transactionReference: payment.transactionReference,
      booking: payment.booking,
    };
  }

  /**
   * Regenerate receipt
   */
  async regenerateReceipt(paymentId: string): Promise<Payment> {
    const payment = await db.payment.update({
      where: { id: paymentId },
      data: {
        receiptNumber: generateReceiptNumber(),
        receiptGeneratedAt: new Date(),
      },
    });

    logger.info('Receipt regenerated', { paymentId, receiptNumber: payment.receiptNumber });

    return payment;
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const paymentService = new PaymentService();
export type { RecordPaymentInput, PaymentFilter, PaymentStatistics, DemandLetter };
