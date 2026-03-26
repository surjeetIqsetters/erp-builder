  /**
   * ============================================
   * BOOKING REPOSITORY
   * ============================================
   * 
   * Purpose: Data access layer for Booking operations
   * 
   * @module repositories/booking.repository
   */

  import { Booking, BookingStatus, Prisma } from '@prisma/client';
  import { db } from '@/lib/db';
  import { BaseRepository, PaginatedResult, PaginationParams, SortParams, TransactionClient } from './base.repository';

  // ============================================
  // TYPES
  // ============================================

  export interface BookingWithRelations extends Booking {
    customer?: {
      id: string;
      name: string;
      phone: string;
      email: string | null;
    };
    property?: {
      id: string;
      unitNumber: string;
      configuration: string;
      superArea: number;
      project: { id: string; name: string };
    };
    salesPerson?: {
      id: string;
      name: string;
    } | null;
    channelPartner?: {
      id: string;
      companyName: string;
      user: { name: string };
    } | null;
    paymentSchedules?: Array<{
      id: string;
      milestone: string;
      amount: number;
      dueDate: Date;
      status: string;
    }>;
    payments?: Array<{
      id: string;
      amount: number;
      paymentDate: Date;
      paymentMode: string;
    }>;
    _count?: {
      payments: number;
      documents: number;
    };
  }

  export interface CreateBookingDTO {
    id: string;
    bookingNumber: string;
    customerId: string;
    propertyId: string;
    projectId: string;
    salesPersonId?: string;
    channelPartnerId?: string;
    bookingAmount: number;
    agreementValue: number;
    bookingDate: Date;
    status: BookingStatus;
    paymentPlan: string;
    remarks?: string;
  }

  export interface UpdateBookingDTO {
    status?: BookingStatus;
    agreementValue?: number;
    bookingAmount?: number;
    agreementDate?: Date;
    salesPersonId?: string;
    channelPartnerId?: string;
    remarks?: string;
  }

  export interface BookingFilterDTO {
    status?: BookingStatus | BookingStatus[];
    projectId?: string | string[];
    customerId?: string;
    salesPersonId?: string;
    channelPartnerId?: string;
    dateFrom?: Date;
    dateTo?: Date;
    search?: string;
  }

  export interface BookingStatistics {
    total: number;
    byStatus: Record<BookingStatus, number>;
    totalValue: number;
    averageValue: number;
    thisMonth: number;
    thisMonthValue: number;
    byPaymentPlan: Array<{ plan: string; count: number; value: number }>;
  }

  // ============================================
  // BOOKING REPOSITORY CLASS
  // ============================================

  export class BookingRepository extends BaseRepository<Booking, CreateBookingDTO, UpdateBookingDTO> {
    constructor() {
      super('booking');
    }

    // ============================================
    // OVERRIDDEN METHODS
    // ============================================

    async create(data: CreateBookingDTO, tx?: TransactionClient): Promise<Booking> {
      const client = tx || db;
      return client.booking.create({ data });
    }

    async findById(id: string, tx?: TransactionClient): Promise<Booking | null> {
      const client = tx || db;
      return client.booking.findUnique({ where: { id } });
    }

    async findByIdWithRelations(id: string): Promise<BookingWithRelations | null> {
      return db.booking.findUnique({
        where: { id },
        include: {
          customer: {
            select: { id: true, name: true, phone: true, email: true },
          },
          property: {
            include: {
              project: { select: { id: true, name: true } },
            },
          },
          salesPerson: {
            select: { id: true, name: true },
          },
          channelPartner: {
            include: { user: { select: { name: true } } },
          },
          paymentSchedules: {
            select: {
              id: true,
              milestone: true,
              amount: true,
              dueDate: true,
              status: true,
            },
            orderBy: { dueDate: 'asc' },
          },
          payments: {
            select: {
              id: true,
              amount: true,
              paymentDate: true,
              paymentMode: true,
            },
            orderBy: { paymentDate: 'desc' },
          },
          _count: {
            select: { payments: true, documents: true },
          },
        },
      });
    }

    async update(id: string, data: UpdateBookingDTO, tx?: TransactionClient): Promise<Booking> {
      const client = tx || db;
      return client.booking.update({ where: { id }, data });
    }

    async delete(id: string, tx?: TransactionClient): Promise<void> {
      const client = tx || db;
      await client.booking.delete({ where: { id } });
    }

    async findMany(filter?: BookingFilterDTO): Promise<Booking[]> {
      const where = this.buildWhereClause(filter);
      return db.booking.findMany({ where });
    }

    async findWithFilter(
      filter: BookingFilterDTO,
      page: PaginationParams['page'] = 1,
      limit: PaginationParams['limit'] = 20,
      sortBy: SortParams['sortBy'] = 'createdAt',
      sortOrder: SortParams['sortOrder'] = 'desc'
    ): Promise<PaginatedResult<BookingWithRelations>> {
      const where = this.buildWhereClause(filter);
      const skip = (page - 1) * limit;

      const [data, total] = await Promise.all([
        db.booking.findMany({
          where,
          include: {
            customer: { select: { id: true, name: true, phone: true, email: true } },
            property: {
              include: { project: { select: { id: true, name: true } } },
            },
            salesPerson: { select: { id: true, name: true } },
            _count: { select: { payments: true } },
          },
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
        }),
        db.booking.count({ where }),
      ]);

      return {
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page * limit < total,
          hasPrev: page > 1,
        },
      };
    }

    // ============================================
    // CUSTOM QUERIES
    // ============================================

    /**
     * Find by booking number
     */
    async findByBookingNumber(bookingNumber: string): Promise<Booking | null> {
      return db.booking.findUnique({ where: { bookingNumber } });
    }

    /**
     * Find bookings by customer
     */
    async findByCustomer(customerId: string): Promise<Booking[]> {
      return db.booking.findMany({
        where: { customerId },
        include: {
          property: {
            include: { project: { select: { name: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    /**
     * Find bookings by property
     */
    async findByProperty(propertyId: string): Promise<Booking[]> {
      return db.booking.findMany({
        where: { propertyId },
        include: {
          customer: { select: { name: true, phone: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    /**
     * Find active booking for property
     */
    async findActiveByProperty(propertyId: string): Promise<Booking | null> {
      return db.booking.findFirst({
        where: {
          propertyId,
          status: { notIn: ['CANCELLED', 'REFUNDED'] },
        },
        include: {
          customer: { select: { name: true, phone: true } },
        },
      });
    }

    /**
     * Update booking status
     */
    async updateStatus(id: string, status: BookingStatus): Promise<Booking> {
      return db.booking.update({
        where: { id },
        data: { status },
      });
    }

    /**
     * Cancel booking
     */
    async cancelBooking(id: string, reason: string, cancelledBy: string): Promise<Booking> {
      return db.booking.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancellationReason: reason,
          cancelledBy,
        },
      });
    }

    /**
     * Get booking statistics
     */
    async getStatistics(projectId?: string): Promise<BookingStatistics> {
      const where = projectId ? { projectId } : {};

      const [total, byStatus, totalValue, thisMonth, byPaymentPlan] = await Promise.all([
        db.booking.count({ where }),
        db.booking.groupBy({
          by: ['status'],
          where,
          _count: true,
        }),
        db.booking.aggregate({
          where,
          _sum: { agreementValue: true },
          _avg: { agreementValue: true },
        }),
        db.booking.aggregate({
          where: {
            ...where,
            createdAt: {
              gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
            },
          },
          _count: true,
          _sum: { agreementValue: true },
        }),
        db.booking.groupBy({
          by: ['paymentPlan'],
          where,
          _count: true,
          _sum: { agreementValue: true },
        }),
      ]);

      const statusMap = byStatus.reduce((acc, item) => {
        acc[item.status] = item._count;
        return acc;
      }, {} as Record<BookingStatus, number>);

      return {
        total,
        byStatus: statusMap,
        totalValue: totalValue._sum.agreementValue || 0,
        averageValue: totalValue._avg.agreementValue || 0,
        thisMonth: thisMonth._count,
        thisMonthValue: thisMonth._sum.agreementValue || 0,
        byPaymentPlan: byPaymentPlan.map(p => ({
          plan: p.paymentPlan || 'Unknown',
          count: p._count,
          value: p._sum.agreementValue || 0,
        })),
      };
    }

    /**
     * Get bookings for channel partner
     */
    async findByChannelPartner(
      channelPartnerId: string,
      page: number = 1,
      limit: number = 20
    ): Promise<PaginatedResult<BookingWithRelations>> {
      const skip = (page - 1) * limit;

      const [data, total] = await Promise.all([
        db.booking.findMany({
          where: { channelPartnerId },
          include: {
            customer: { select: { name: true, phone: true } },
            property: {
              include: { project: { select: { name: true } } },
            },
          },
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
        }),
        db.booking.count({ where: { channelPartnerId } }),
      ]);

      return {
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page * limit < total,
          hasPrev: page > 1,
        },
      };
    }

    // ============================================
    // HELPER METHODS
    // ============================================

    private buildWhereClause(filter?: BookingFilterDTO): Prisma.BookingWhereInput {
      const where: Prisma.BookingWhereInput = {};

      if (filter?.status) {
        where.status = Array.isArray(filter.status)
          ? { in: filter.status }
          : filter.status;
      }

      if (filter?.projectId) {
        where.projectId = Array.isArray(filter.projectId)
          ? { in: filter.projectId }
          : filter.projectId;
      }

      if (filter?.customerId) {
        where.customerId = filter.customerId;
      }

      if (filter?.salesPersonId) {
        where.salesPersonId = filter.salesPersonId;
      }

      if (filter?.channelPartnerId) {
        where.channelPartnerId = filter.channelPartnerId;
      }

      if (filter?.dateFrom || filter?.dateTo) {
        where.createdAt = {
          ...(filter.dateFrom && { gte: filter.dateFrom }),
          ...(filter.dateTo && { lte: filter.dateTo }),
        };
      }

      if (filter?.search) {
        where.OR = [
          { bookingNumber: { contains: filter.search } },
          { customer: { name: { contains: filter.search, mode: 'insensitive' } } },
          { customer: { phone: { contains: filter.search } } },
        ];
      }

      return where;
    }
  }

  // ============================================
  // EXPORT SINGLETON
  // ============================================

  export const bookingRepository = new BookingRepository();
