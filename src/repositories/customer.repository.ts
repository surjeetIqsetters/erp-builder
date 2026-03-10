/**
 * ============================================
 * CUSTOMER REPOSITORY
 * ============================================
 * 
 * Purpose: Data access layer for Customer operations
 * 
 * @module repositories/customer.repository
 */

import { Customer, CustomerStatus, Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { BaseRepository, PaginatedResult, PaginationParams, SortParams, TransactionClient } from './base.repository';

// ============================================
// TYPES
// ============================================

export interface CustomerWithRelations extends Customer {
  coApplicants?: Array<{
    id: string;
    name: string;
    relationship: string;
    phone: string;
    isPrimary: boolean;
  }>;
  nominees?: Array<{
    id: string;
    name: string;
    relationship: string;
    percentage: number | null;
  }>;
  kycDocuments?: Array<{
    id: string;
    type: string;
    documentNumber: string;
    status: string;
  }>;
  bookings?: Array<{
    id: string;
    bookingNumber: string;
    status: string;
    agreementValue: number;
    property: {
      unitNumber: string;
      configuration: string;
      project: { name: string };
    };
  }>;
  _count?: {
    bookings: number;
    kycDocuments: number;
  };
}

export interface CreateCustomerDTO {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  alternatePhone?: string | null;
  panNumber?: string | null;
  aadhaarNumber?: string | null;
  gstNumber?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  occupation?: string | null;
  companyName?: string | null;
  annualIncome?: number | null;
  dateOfBirth?: Date | null;
  status?: CustomerStatus;
  leadId?: string | null;
  projectId?: string | null;
  tags?: string[];
  communicationPreferences?: Record<string, unknown>;
}

export interface UpdateCustomerDTO {
  name?: string;
  phone?: string;
  email?: string | null;
  alternatePhone?: string | null;
  panNumber?: string | null;
  aadhaarNumber?: string | null;
  gstNumber?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  occupation?: string | null;
  companyName?: string | null;
  annualIncome?: number | null;
  dateOfBirth?: Date | null;
  status?: CustomerStatus;
  tags?: string[];
  communicationPreferences?: Record<string, unknown>;
}

export interface CustomerFilterDTO {
  status?: CustomerStatus | CustomerStatus[];
  projectId?: string | string[];
  city?: string | string[];
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
  hasBooking?: boolean;
  kycStatus?: string;
}

export interface CustomerStatistics {
  total: number;
  active: number;
  newThisMonth: number;
  withBookings: number;
  withCompleteKYC: number;
  byCity: Array<{ city: string; count: number }>;
  byStatus: Record<CustomerStatus, number>;
  averagePropertyValue: number;
}

// ============================================
// CUSTOMER REPOSITORY CLASS
// ============================================

export class CustomerRepository extends BaseRepository<Customer, CreateCustomerDTO, UpdateCustomerDTO> {
  constructor() {
    super('customer');
  }

  // ============================================
  // OVERRIDDEN METHODS
  // ============================================

  async create(data: CreateCustomerDTO, tx?: TransactionClient): Promise<Customer> {
    const client = tx || db;
    return client.customer.create({ data });
  }

  async findById(id: string, tx?: TransactionClient): Promise<Customer | null> {
    const client = tx || db;
    return client.customer.findUnique({ where: { id } });
  }

  async findByIdWithRelations(id: string): Promise<CustomerWithRelations | null> {
    return db.customer.findUnique({
      where: { id },
      include: {
        coApplicants: {
          select: {
            id: true,
            name: true,
            relationship: true,
            phone: true,
            isPrimary: true,
          },
        },
        nominees: {
          select: {
            id: true,
            name: true,
            relationship: true,
            percentage: true,
          },
        },
        kycDocuments: {
          select: {
            id: true,
            type: true,
            documentNumber: true,
            status: true,
          },
        },
        bookings: {
          where: { status: { not: 'CANCELLED' } },
          select: {
            id: true,
            bookingNumber: true,
            status: true,
            agreementValue: true,
            property: {
              select: {
                unitNumber: true,
                configuration: true,
                project: { select: { name: true } },
              },
            },
          },
        },
        _count: {
          select: { bookings: true, kycDocuments: true },
        },
      },
    });
  }

  async update(id: string, data: UpdateCustomerDTO, tx?: TransactionClient): Promise<Customer> {
    const client = tx || db;
    return client.customer.update({ where: { id }, data });
  }

  async delete(id: string, tx?: TransactionClient): Promise<void> {
    const client = tx || db;
    await client.customer.delete({ where: { id } });
  }

  async findMany(filter?: CustomerFilterDTO): Promise<Customer[]> {
    const where = this.buildWhereClause(filter);
    return db.customer.findMany({ where });
  }

  async findWithFilter(
    filter: CustomerFilterDTO,
    page: PaginationParams['page'] = 1,
    limit: PaginationParams['limit'] = 20,
    sortBy: SortParams['sortBy'] = 'createdAt',
    sortOrder: SortParams['sortOrder'] = 'desc'
  ): Promise<PaginatedResult<CustomerWithRelations>> {
    const where = this.buildWhereClause(filter);
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      db.customer.findMany({
        where,
        include: {
          _count: { select: { bookings: true } },
        },
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      db.customer.count({ where }),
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
   * Find by phone number
   */
  async findByPhone(phone: string): Promise<Customer | null> {
    return db.customer.findFirst({
      where: {
        OR: [
          { phone },
          { alternatePhone: phone },
        ],
      },
    });
  }

  /**
   * Find by email
   */
  async findByEmail(email: string): Promise<Customer | null> {
    return db.customer.findUnique({
      where: { email },
    });
  }

  /**
   * Find by PAN number
   */
  async findByPAN(panNumber: string): Promise<Customer | null> {
    return db.customer.findFirst({
      where: { panNumber: panNumber.toUpperCase() },
    });
  }

  /**
   * Search customers
   */
  async search(query: string, limit: number = 10): Promise<Customer[]> {
    return db.customer.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query } },
          { email: { contains: query, mode: 'insensitive' } },
          { panNumber: { contains: query.toUpperCase() } },
        ],
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get customers with incomplete KYC
   */
  async getPendingKYC(limit: number = 50): Promise<Customer[]> {
    return db.customer.findMany({
      where: {
        kycStatus: 'PENDING',
        status: 'ACTIVE',
      },
      take: limit,
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Get customer statistics
   */
  async getStatistics(projectId?: string): Promise<CustomerStatistics> {
    const where = projectId ? { projectId } : {};

    const [total, active, newThisMonth, withBookings, withCompleteKYC] = await Promise.all([
      db.customer.count({ where }),
      db.customer.count({ where: { ...where, status: 'ACTIVE' } }),
      db.customer.count({
        where: {
          ...where,
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      }),
      db.customer.count({
        where: { ...where, bookings: { some: {} } },
      }),
      db.customer.count({
        where: { ...where, kycStatus: 'VERIFIED' },
      }),
    ]);

    // By city
    const byCity = await db.customer.groupBy({
      by: ['city'],
      where,
      _count: true,
      orderBy: { _count: { city: 'desc' } },
      take: 10,
    });

    // By status
    const byStatusData = await db.customer.groupBy({
      by: ['status'],
      where,
      _count: true,
    });

    const byStatus = byStatusData.reduce((acc, item) => {
      acc[item.status] = item._count;
      return acc;
    }, {} as Record<CustomerStatus, number>);

    // Average property value
    const bookings = await db.booking.findMany({
      where: projectId ? { projectId } : {},
      select: { agreementValue: true },
    });

    const avgPropertyValue = bookings.length > 0
      ? bookings.reduce((sum, b) => sum + (b.agreementValue || 0), 0) / bookings.length
      : 0;

    return {
      total,
      active,
      newThisMonth,
      withBookings,
      withCompleteKYC,
      byCity: byCity.map(c => ({ city: c.city || 'Unknown', count: c._count })),
      byStatus,
      averagePropertyValue: avgPropertyValue,
    };
  }

  /**
   * Update KYC status
   */
  async updateKYCStatus(id: string, status: string): Promise<Customer> {
    return db.customer.update({
      where: { id },
      data: {
        kycStatus: status as Customer['kycStatus'],
        ...(status === 'VERIFIED' && { kycVerifiedAt: new Date() }),
      },
    });
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  private buildWhereClause(filter?: CustomerFilterDTO): Prisma.CustomerWhereInput {
    const where: Prisma.CustomerWhereInput = {};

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

    if (filter?.city) {
      where.city = Array.isArray(filter.city)
        ? { in: filter.city }
        : filter.city;
    }

    if (filter?.dateFrom || filter?.dateTo) {
      where.createdAt = {
        ...(filter.dateFrom && { gte: filter.dateFrom }),
        ...(filter.dateTo && { lte: filter.dateTo }),
      };
    }

    if (filter?.hasBooking !== undefined) {
      where.bookings = filter.hasBooking ? { some: {} } : { none: {} };
    }

    if (filter?.kycStatus) {
      where.kycStatus = filter.kycStatus as Customer['kycStatus'];
    }

    if (filter?.search) {
      where.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { phone: { contains: filter.search } },
        { email: { contains: filter.search, mode: 'insensitive' } },
        { panNumber: { contains: filter.search.toUpperCase() } },
      ];
    }

    return where;
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const customerRepository = new CustomerRepository();
