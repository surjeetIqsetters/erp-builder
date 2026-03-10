/**
 * ============================================
 * BOOKING SERVICE
 * ============================================
 * 
 * Purpose: Business logic for booking management
 * 
 * Features:
 * - Booking creation with unit blocking
 * - Quotation generation
 * - Payment plan calculation
 * - Discount approval workflow
 * - Agreement generation
 * 
 * @module services/booking.service
 */

import { Booking, Property } from '@prisma/client';
import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { 
  NotFoundError, 
  ValidationError, 
  BusinessRuleError,
  ConflictError,
  assertExists 
} from '@/lib/core/errors';
import { 
  formatCurrency, 
  calculateEMI, 
  generateBookingNumber,
  getDaysBetween 
} from '@/utils/common';

// ============================================
// TYPES
// ============================================

export interface CreateBookingInput {
  propertyId: string;
  customerId: string;
  salesPersonId?: string;
  channelPartnerId?: string;
  baseAmount: number;
  plcAmount?: number;
  otherCharges?: number;
  discountAmount?: number;
  discountReason?: string;
  paymentPlanType: 'CLP' | 'PLP' | 'TIME_LINKED' | 'CUSTOM';
  paymentPlanDetails?: Record<string, unknown>;
  bookingAmount: number;
  expectedPossessionDate: Date;
  notes?: string;
}

export interface UpdateBookingInput {
  discountAmount?: number;
  discountReason?: string;
  paymentPlanType?: string;
  paymentPlanDetails?: Record<string, unknown>;
  notes?: string;
  expectedPossessionDate?: Date;
}

export interface PaymentSchedule {
  installmentNumber: number;
  dueAmount: number;
  dueDate: Date;
  description: string;
  percentage: number;
}

export interface QuotationDetails {
  bookingNumber: string;
  property: {
    unitNumber: string;
    configuration: string;
    area: number;
    project: { name: string; location: string };
  };
  customer: { name: string; email: string; phone: string };
  pricing: {
    baseAmount: number;
    plcAmount: number;
    otherCharges: number;
    subtotal: number;
    gstAmount: number;
    discountAmount: number;
    totalAmount: number;
  };
  paymentPlan: PaymentSchedule[];
  termsAndConditions: string[];
  validity: Date;
}

export interface BookingFilter {
  status?: string | string[];
  customerId?: string;
  salesPersonId?: string;
  projectId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  search?: string;
}

export interface BookingStatistics {
  total: number;
  byStatus: Array<{ status: string; count: number }>;
  totalRevenue: number;
  averageBookingValue: number;
  conversionRate: number;
}

// ============================================
// BOOKING SERVICE CLASS
// ============================================

export class BookingService {
  private cachePrefix = 'booking';
  private cacheTTL = 300;

  // ============================================
  // CREATE BOOKING
  // ============================================

  /**
   * Create a new booking
   * 
   * Business Rules:
   * 1. Property must be available
   * 2. Block property for 7 days initially
   * 3. Generate booking number
   * 4. Calculate payment schedule
   * 5. Emit booking.created event
   */
  async createBooking(input: CreateBookingInput, userId?: string): Promise<Booking> {
    // Validate property exists and is available
    const property = await this.validatePropertyForBooking(input.propertyId);

    // Check for conflicts
    await this.checkBookingConflicts(input.propertyId, input.customerId);

    // Calculate total amounts
    const { baseAmount, plcAmount = 0, otherCharges = 0, discountAmount = 0 } = input;
    const subtotal = baseAmount + plcAmount + otherCharges;
    const gstAmount = this.calculateGST(subtotal);
    const totalAmount = subtotal + gstAmount - discountAmount;

    // Validate discount if provided
    if (discountAmount > 0) {
      await this.validateDiscount(property, discountAmount, userId);
    }

    // Generate booking number
    const bookingNumber = generateBookingNumber();

    // Generate payment schedule
    const paymentSchedule = this.generatePaymentSchedule(
      totalAmount,
      input.paymentPlanType,
      input.paymentPlanDetails
    );

    // Execute in transaction
    const booking = await db.$transaction(async (tx) => {
      // Create booking
      const newBooking = await tx.booking.create({
        data: {
          bookingNumber,
          propertyId: input.propertyId,
          customerId: input.customerId,
          salesPersonId: input.salesPersonId,
          channelPartnerId: input.channelPartnerId,
          baseAmount,
          plcAmount,
          otherCharges,
          gstAmount,
          totalAmount,
          discountAmount,
          discountReason: input.discountReason,
          bookingAmount: input.bookingAmount,
          bookingDate: new Date(),
          paymentPlanType: input.paymentPlanType,
          paymentPlanDetails: input.paymentPlanDetails,
          status: 'PENDING',
          expectedPossessionDate: input.expectedPossessionDate,
          notes: input.notes,
        },
        include: {
          property: { include: { project: true } },
          customer: true,
        },
      });

      // Update property status to blocked
      await tx.property.update({
        where: { id: input.propertyId },
        data: {
          status: 'BLOCKED',
        },
      });

      // Create payment records from schedule
      for (const schedule of paymentSchedule) {
        await tx.payment.create({
          data: {
            bookingId: newBooking.id,
            paymentType: schedule.description.includes('Booking') ? 'BOOKING_AMOUNT' : 'INSTALLMENT',
            installmentNumber: schedule.installmentNumber,
            dueAmount: schedule.dueAmount,
            outstandingAmount: schedule.dueAmount,
            dueDate: schedule.dueDate,
            status: 'PENDING',
          },
        });
      }

      return newBooking;
    });

    // Emit event
    await eventBus.emit('booking.created', {
      bookingId: booking.id,
      propertyId: input.propertyId,
      customerId: input.customerId,
      bookingNumber,
    });

    logger.info('Booking created', { 
      bookingId: booking.id, 
      bookingNumber,
      propertyId: input.propertyId,
      totalAmount 
    });

    return booking;
  }

  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get booking by ID
   */
  async getBookingById(id: string): Promise<Booking> {
    const cacheKey = `${this.cachePrefix}:${id}`;
    const cached = await cache.get<Booking>(cacheKey);
    
    if (cached) return cached;

    const booking = await db.booking.findUnique({
      where: { id },
      include: {
        property: {
          include: {
            project: true,
            tower: true,
          },
        },
        customer: true,
        salesPerson: { select: { id: true, name: true, email: true } },
        channelPartner: { select: { id: true, name: true } },
        payments: {
          orderBy: { dueDate: 'asc' },
        },
      },
    });

    assertExists(booking, 'Booking', id);

    await cache.set(cacheKey, booking, this.cacheTTL);

    return booking;
  }

  /**
   * Get booking by booking number
   */
  async getBookingByNumber(bookingNumber: string): Promise<Booking> {
    const booking = await db.booking.findUnique({
      where: { bookingNumber },
      include: {
        property: { include: { project: true } },
        customer: true,
      },
    });

    assertExists(booking, 'Booking', bookingNumber);

    return booking;
  }

  /**
   * Get bookings with filtering
   */
  async getBookings(
    filter: BookingFilter,
    page: number = 1,
    limit: number = 20
  ) {
    const where: Record<string, unknown> = {};

    if (filter.status) {
      where.status = Array.isArray(filter.status) 
        ? { in: filter.status }
        : filter.status;
    }

    if (filter.customerId) where.customerId = filter.customerId;
    if (filter.salesPersonId) where.salesPersonId = filter.salesPersonId;

    if (filter.dateFrom || filter.dateTo) {
      where.bookingDate = {};
      if (filter.dateFrom) (where.bookingDate as Record<string, unknown>).gte = filter.dateFrom;
      if (filter.dateTo) (where.bookingDate as Record<string, unknown>).lte = filter.dateTo;
    }

    if (filter.search) {
      where.OR = [
        { bookingNumber: { contains: filter.search } },
        { customer: { name: { contains: filter.search, mode: 'insensitive' } } },
        { property: { unitNumber: { contains: filter.search } } },
      ];
    }

    if (filter.projectId) {
      where.property = { projectId: filter.projectId };
    }

    const [bookings, total] = await Promise.all([
      db.booking.findMany({
        where,
        include: {
          property: {
            include: {
              project: { select: { id: true, name: true } },
            },
          },
          customer: { select: { id: true, name: true, phone: true } },
          salesPerson: { select: { id: true, name: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { bookingDate: 'desc' },
      }),
      db.booking.count({ where }),
    ]);

    return {
      data: bookings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get booking statistics
   */
  async getStatistics(projectId?: string): Promise<BookingStatistics> {
    const where = projectId 
      ? { property: { projectId } } 
      : {};

    const [total, byStatus, revenueResult] = await Promise.all([
      db.booking.count({ where }),
      db.booking.groupBy({
        by: ['status'],
        where,
        _count: true,
      }),
      db.booking.aggregate({
        where,
        _sum: { totalAmount: true },
        _avg: { totalAmount: true },
      }),
    ]);

    // Get total leads for conversion rate
    const totalLeads = await db.lead.count({
      where: projectId ? { projectId } : {},
    });

    return {
      total,
      byStatus: byStatus.map(s => ({ status: s.status, count: s._count })),
      totalRevenue: revenueResult._sum.totalAmount || 0,
      averageBookingValue: revenueResult._avg.totalAmount || 0,
      conversionRate: totalLeads > 0 ? (total / totalLeads) * 100 : 0,
    };
  }

  // ============================================
  // UPDATE OPERATIONS
  // ============================================

  /**
   * Confirm booking
   */
  async confirmBooking(id: string, approvedBy: string): Promise<Booking> {
    const booking = await this.getBookingById(id);

    if (booking.status !== 'PENDING') {
      throw new BusinessRuleError('Only pending bookings can be confirmed');
    }

    const updatedBooking = await db.$transaction(async (tx) => {
      const updated = await tx.booking.update({
        where: { id },
        data: {
          status: 'CONFIRMED',
          approvedById: approvedBy,
          approvedAt: new Date(),
        },
      });

      // Update property status to booked
      await tx.property.update({
        where: { id: booking.propertyId },
        data: { status: 'BOOKED' },
      });

      return updated;
    });

    await eventBus.emit('booking.confirmed', {
      bookingId: id,
      propertyId: booking.propertyId,
      confirmedBy: approvedBy,
    });

    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Booking confirmed', { bookingId: id });

    return updatedBooking;
  }

  /**
   * Cancel booking
   */
  async cancelBooking(
    id: string, 
    reason: string, 
    cancelledBy: string
  ): Promise<{ booking: Booking; refundAmount: number }> {
    const booking = await this.getBookingById(id);

    if (booking.status === 'CANCELLED') {
      throw new BusinessRuleError('Booking is already cancelled');
    }

    // Calculate refund (RERA compliant - max 2% deduction)
    const refundAmount = this.calculateRefund(booking);

    const updatedBooking = await db.$transaction(async (tx) => {
      const updated = await tx.booking.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancelledById: cancelledBy,
          cancellationReason: reason,
          refundAmount,
          refundStatus: 'PENDING',
        },
      });

      // Release property
      await tx.property.update({
        where: { id: booking.propertyId },
        data: { status: 'AVAILABLE' },
      });

      // Update pending payments
      await tx.payment.updateMany({
        where: { 
          bookingId: id, 
          status: 'PENDING' 
        },
        data: { status: 'CANCELLED' },
      });

      return updated;
    });

    await eventBus.emit('booking.cancelled', {
      bookingId: id,
      propertyId: booking.propertyId,
      reason,
      refundAmount,
    });

    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Booking cancelled', { bookingId: id, refundAmount });

    return { booking: updatedBooking, refundAmount };
  }

  /**
   * Generate agreement
   */
  async generateAgreement(id: string): Promise<{ agreementNumber: string; agreementDate: Date }> {
    const booking = await this.getBookingById(id);

    if (booking.status !== 'CONFIRMED') {
      throw new BusinessRuleError('Agreement can only be generated for confirmed bookings');
    }

    const agreementNumber = `AGR${Date.now()}`;
    const agreementDate = new Date();

    const updated = await db.booking.update({
      where: { id },
      data: {
        agreementNumber,
        agreementDate,
        agreementSentAt: new Date(),
      },
    });

    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Agreement generated', { bookingId: id, agreementNumber });

    return { agreementNumber, agreementDate };
  }

  // ============================================
  // QUOTATION GENERATION
  // ============================================

  /**
   * Generate quotation for booking
   */
  async generateQuotation(id: string): Promise<QuotationDetails> {
    const booking = await this.getBookingById(id);

    const property = booking.property as Property & { 
      project: { name: string; location?: string } 
    };

    const paymentSchedule = await this.getPaymentSchedule(id);

    return {
      bookingNumber: booking.bookingNumber,
      property: {
        unitNumber: property.unitNumber,
        configuration: property.configuration,
        area: property.area,
        project: {
          name: property.project.name,
          location: property.project.location || '',
        },
      },
      customer: {
        name: (booking.customer as { name: string; email?: string; phone?: string }).name,
        email: (booking.customer as { email?: string }).email || '',
        phone: (booking.customer as { phone?: string }).phone || '',
      },
      pricing: {
        baseAmount: booking.baseAmount,
        plcAmount: booking.plcAmount,
        otherCharges: booking.otherCharges,
        subtotal: booking.baseAmount + booking.plcAmount + booking.otherCharges,
        gstAmount: booking.gstAmount,
        discountAmount: booking.discountAmount,
        totalAmount: booking.totalAmount,
      },
      paymentPlan: paymentSchedule,
      termsAndConditions: this.getDefaultTermsAndConditions(),
      validity: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    };
  }

  // ============================================
  // PAYMENT SCHEDULE
  // ============================================

  /**
   * Get payment schedule for booking
   */
  async getPaymentSchedule(bookingId: string): Promise<PaymentSchedule[]> {
    const payments = await db.payment.findMany({
      where: { bookingId },
      orderBy: { installmentNumber: 'asc' },
    });

    return payments.map(p => ({
      installmentNumber: p.installmentNumber,
      dueAmount: p.dueAmount,
      dueDate: p.dueDate,
      description: p.paymentType === 'BOOKING_AMOUNT' ? 'Booking Amount' : `Installment ${p.installmentNumber}`,
      percentage: 0, // Would calculate based on total
    }));
  }

  // ============================================
  // PRIVATE HELPER METHODS
  // ============================================

  /**
   * Validate property for booking
   */
  private async validatePropertyForBooking(propertyId: string): Promise<Property> {
    const property = await db.property.findUnique({
      where: { id: propertyId },
      include: { project: true },
    });

    assertExists(property, 'Property', propertyId);

    if (property.status !== 'AVAILABLE') {
      throw new ConflictError(
        `Property is not available for booking. Current status: ${property.status}`,
        { propertyId, status: property.status }
      );
    }

    return property;
  }

  /**
   * Check for booking conflicts
   */
  private async checkBookingConflicts(propertyId: string, customerId: string): Promise<void> {
    // Check if customer already has a booking for this property
    const existingBooking = await db.booking.findFirst({
      where: {
        propertyId,
        customerId,
        status: { notIn: ['CANCELLED'] },
      },
    });

    if (existingBooking) {
      throw new ConflictError('Customer already has a booking for this property', {
        propertyId,
        customerId,
        existingBookingId: existingBooking.id,
      });
    }
  }

  /**
   * Validate discount amount
   */
  private async validateDiscount(
    property: Property,
    discountAmount: number,
    userId?: string
  ): Promise<void> {
    const maxDiscountPercentage = 5; // 5% max discount without approval
    const discountPercentage = (discountAmount / property.totalAmount) * 100;

    if (discountPercentage > maxDiscountPercentage && !userId) {
      throw new BusinessRuleError(
        `Discount exceeds ${maxDiscountPercentage}% and requires manager approval`,
        { discountPercentage, maxDiscountPercentage }
      );
    }
  }

  /**
   * Calculate GST
   */
  private calculateGST(amount: number): number {
    const gstRate = 0.18; // 18% GST
    return Math.round(amount * gstRate);
  }

  /**
   * Generate payment schedule based on plan type
   */
  private generatePaymentSchedule(
    totalAmount: number,
    planType: string,
    customDetails?: Record<string, unknown>
  ): PaymentSchedule[] {
    const schedules: PaymentSchedule[] = [];
    const now = new Date();

    switch (planType) {
      case 'CLP': // Construction Linked Plan
        return this.generateCLPSchedule(totalAmount, now);
      
      case 'PLP': // Possession Linked Plan
        return this.generatePLPSchedule(totalAmount, now);
      
      case 'TIME_LINKED':
        return this.generateTimeLinkedSchedule(totalAmount, now);
      
      case 'CUSTOM':
        return customDetails ? this.generateCustomSchedule(totalAmount, customDetails) : [];
      
      default:
        return this.generateCLPSchedule(totalAmount, now);
    }
  }

  /**
   * Generate CLP schedule
   */
  private generateCLPSchedule(totalAmount: number, startDate: Date): PaymentSchedule[] {
    const milestones = [
      { percentage: 10, description: 'Booking Amount', months: 0 },
      { percentage: 10, description: 'On excavation', months: 3 },
      { percentage: 10, description: 'On plinth', months: 6 },
      { percentage: 10, description: 'On 1st floor slab', months: 9 },
      { percentage: 10, description: 'On 3rd floor slab', months: 12 },
      { percentage: 10, description: 'On 5th floor slab', months: 15 },
      { percentage: 10, description: 'On brick work', months: 18 },
      { percentage: 10, description: 'On plastering', months: 21 },
      { percentage: 10, description: 'On flooring', months: 24 },
      { percentage: 5, description: 'On possession', months: 30 },
      { percentage: 5, description: 'Final payment', months: 33 },
    ];

    return milestones.map((m, i) => {
      const dueDate = new Date(startDate);
      dueDate.setMonth(dueDate.getMonth() + m.months);
      
      return {
        installmentNumber: i + 1,
        dueAmount: Math.round((totalAmount * m.percentage) / 100),
        dueDate,
        description: m.description,
        percentage: m.percentage,
      };
    });
  }

  /**
   * Generate PLP schedule
   */
  private generatePLPSchedule(totalAmount: number, startDate: Date): PaymentSchedule[] {
    const milestones = [
      { percentage: 20, description: 'Booking Amount', months: 0 },
      { percentage: 20, description: 'Within 90 days', months: 3 },
      { percentage: 20, description: 'Within 180 days', months: 6 },
      { percentage: 20, description: 'Within 270 days', months: 9 },
      { percentage: 20, description: 'On possession', months: 24 },
    ];

    return milestones.map((m, i) => {
      const dueDate = new Date(startDate);
      dueDate.setMonth(dueDate.getMonth() + m.months);
      
      return {
        installmentNumber: i + 1,
        dueAmount: Math.round((totalAmount * m.percentage) / 100),
        dueDate,
        description: m.description,
        percentage: m.percentage,
      };
    });
  }

  /**
   * Generate time-linked schedule
   */
  private generateTimeLinkedSchedule(totalAmount: number, startDate: Date): PaymentSchedule[] {
    const schedules: PaymentSchedule[] = [];
    const totalInstallments = 12;
    const monthlyAmount = Math.round(totalAmount / totalInstallments);

    for (let i = 0; i < totalInstallments; i++) {
      const dueDate = new Date(startDate);
      dueDate.setMonth(dueDate.getMonth() + i);
      
      schedules.push({
        installmentNumber: i + 1,
        dueAmount: i === totalInstallments - 1 
          ? totalAmount - (monthlyAmount * (totalInstallments - 1))
          : monthlyAmount,
        dueDate,
        description: i === 0 ? 'Booking Amount' : `Installment ${i + 1}`,
        percentage: Math.round(100 / totalInstallments),
      });
    }

    return schedules;
  }

  /**
   * Generate custom schedule
   */
  private generateCustomSchedule(
    totalAmount: number,
    details: Record<string, unknown>
  ): PaymentSchedule[] {
    // Would parse custom details and generate schedule
    return [];
  }

  /**
   * Calculate refund amount (RERA compliant)
   */
  private calculateRefund(booking: Booking): number {
    const paidAmount = booking.bookingAmount; // Would calculate from actual payments
    const daysSinceBooking = getDaysBetween(booking.bookingDate, new Date());
    
    // RERA: Max 2% deduction
    const maxDeductionPercentage = 2;
    const maxDeduction = (booking.totalAmount * maxDeductionPercentage) / 100;
    
    // Deduction based on time elapsed
    let deductionRate = 0;
    if (daysSinceBooking <= 30) {
      deductionRate = 0; // Full refund within 30 days
    } else if (daysSinceBooking <= 90) {
      deductionRate = 1; // 1% deduction
    } else {
      deductionRate = 2; // 2% deduction
    }

    const deduction = Math.min(
      (booking.totalAmount * deductionRate) / 100,
      maxDeduction
    );

    return Math.max(0, paidAmount - deduction);
  }

  /**
   * Get default terms and conditions
   */
  private getDefaultTermsAndConditions(): string[] {
    return [
      'This quotation is valid for 7 days from the date of issue.',
      'Booking amount is non-refundable after 30 days except as per RERA guidelines.',
      'GST @ 18% will be applicable on the total amount.',
      'Stamp duty and registration charges are not included in this quotation.',
      'Possession will be handed over as per the agreed date subject to completion of all payments.',
      'Maintenance charges will be applicable from the date of possession.',
      'The builder reserves the right to modify the specifications without prior notice.',
      'All disputes are subject to jurisdiction of the local courts.',
    ];
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const bookingService = new BookingService();
