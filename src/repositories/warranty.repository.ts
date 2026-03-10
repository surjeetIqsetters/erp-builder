/**
 * ============================================
 * WARRANTY REPOSITORY
 * ============================================
 * 
 * Purpose: Data access layer for Warranty and WarrantyClaim entities
 * 
 * Features:
 * - CRUD operations for warranties
 * - Warranty claim management
 * - Expiry tracking
 * - Statistics and aggregations
 * 
 * @module repositories/warranty.repository
 */

import { Warranty, WarrantyClaim } from '@prisma/client';
import { BaseRepository, Filter, PaginatedResult, TransactionClient } from './base.repository';
import { logger } from '@/lib/core/logger';

// ============================================
// TYPES
// ============================================

/**
 * Warranty with related entities
 */
export type WarrantyWithRelations = Warranty & {
  booking?: { id: string; bookingNumber: string } | null;
  property?: { id: string; unitNumber: string } | null;
  customer?: { id: string; name: string } | null;
  claims?: WarrantyClaim[];
};

/**
 * Create warranty DTO
 */
export interface CreateWarrantyDTO {
  warrantyNumber: string;
  bookingId: string;
  propertyId?: string | null;
  customerId?: string | null;
  type: string;
  startDate: Date;
  endDate: Date;
  status?: string;
  coverage: string;
  terms?: string | null;
  provider?: string | null;
  providerContact?: string | null;
}

/**
 * Update warranty DTO
 */
export interface UpdateWarrantyDTO {
  endDate?: Date;
  status?: string;
  coverage?: string;
  terms?: string | null;
  provider?: string | null;
  providerContact?: string | null;
}

/**
 * Warranty filter DTO
 */
export interface WarrantyFilterDTO extends Filter<Warranty> {
  bookingId?: string;
  propertyId?: string;
  customerId?: string;
  type?: string | string[];
  status?: string | string[];
  provider?: string;
  expiringWithin?: number; // days
}

/**
 * Create warranty claim DTO
 */
export interface CreateWarrantyClaimDTO {
  warrantyId: string;
  claimNumber: string;
  issueType: string;
  description: string;
  reportedById?: string | null;
  priority?: string;
  status?: string;
}

/**
 * Update warranty claim DTO
 */
export interface UpdateWarrantyClaimDTO {
  status?: string;
  resolution?: string | null;
  resolvedAt?: Date | null;
  resolvedById?: string | null;
  notes?: string | null;
}

/**
 * Warranty statistics
 */
export interface WarrantyStatistics {
  total: number;
  active: number;
  expired: number;
  expiringSoon: number;
  byType: Array<{ type: string; count: number }>;
  totalClaims: number;
  pendingClaims: number;
}

// ============================================
// WARRANTY REPOSITORY
// ============================================

/**
 * Warranty Repository
 * Handles all data access operations for Warranty entity
 */
export class WarrantyRepository extends BaseRepository<Warranty, CreateWarrantyDTO, UpdateWarrantyDTO> {
  constructor() {
    super('warranty');
  }

  // ============================================
  // CUSTOM QUERIES
  // ============================================

  /**
   * Find warranties by booking
   */
  async findByBooking(bookingId: string): Promise<Warranty[]> {
    return this.findMany({ bookingId } as Filter<Warranty>);
  }

  /**
   * Find warranties by property
   */
  async findByProperty(propertyId: string): Promise<Warranty[]> {
    return this.findMany({ propertyId } as Filter<Warranty>);
  }

  /**
   * Find active warranties
   */
  async findActive(): Promise<Warranty[]> {
    return this.findMany({
      status: 'ACTIVE',
      endDate: { gte: new Date() },
    } as Filter<Warranty>);
  }

  /**
   * Find expiring warranties
   */
  async findExpiring(days: number = 30, limit: number = 50): Promise<WarrantyWithRelations[]> {
    const now = new Date();
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + days);

    try {
      return await this.model.findMany({
        where: {
          endDate: { gte: now, lte: futureDate },
          status: 'ACTIVE',
        },
        take: limit,
        orderBy: { endDate: 'asc' },
        include: {
          booking: { select: { id: true, bookingNumber: true } },
          property: { select: { id: true, unitNumber: true } },
          customer: { select: { id: true, name: true } },
        },
      });
    } catch (error) {
      logger.error('Error finding expiring warranties', error as Error);
      throw error;
    }
  }

  /**
   * Find expired warranties
   */
  async findExpired(): Promise<Warranty[]> {
    return this.findMany({
      endDate: { lt: new Date() },
      status: 'ACTIVE',
    } as Filter<Warranty>);
  }

  /**
   * Find warranties with advanced filtering
   */
  async findWithFilter(
    filter: WarrantyFilterDTO,
    page: number = 1,
    limit: number = 20,
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<PaginatedResult<WarrantyWithRelations>> {
    const where: Record<string, unknown> = {};

    // Entity filters
    if (filter.bookingId) where.bookingId = filter.bookingId;
    if (filter.propertyId) where.propertyId = filter.propertyId;
    if (filter.customerId) where.customerId = filter.customerId;
    if (filter.provider) where.provider = filter.provider;

    // Type filter
    if (filter.type) {
      where.type = Array.isArray(filter.type) ? { in: filter.type } : filter.type;
    }

    // Status filter
    if (filter.status) {
      where.status = Array.isArray(filter.status) ? { in: filter.status } : filter.status;
    }

    // Expiring within filter
    if (filter.expiringWithin) {
      const now = new Date();
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + filter.expiringWithin);
      where.endDate = { gte: now, lte: futureDate };
      where.status = 'ACTIVE';
    }

    return this.findManyPaginated(where as Filter<Warranty>, { page, limit }, { sortBy, sortOrder }, {
      include: {
        booking: { select: { id: true, bookingNumber: true } },
        property: { select: { id: true, unitNumber: true } },
        customer: { select: { id: true, name: true } },
      },
    }) as Promise<PaginatedResult<WarrantyWithRelations>>;
  }

  // ============================================
  // STATUS MANAGEMENT
  // ============================================

  /**
   * Mark warranty as expired
   */
  async markExpired(id: string, tx?: TransactionClient): Promise<Warranty> {
    return this.update(id, { status: 'EXPIRED' }, tx);
  }

  /**
   * Extend warranty
   */
  async extend(id: string, newEndDate: Date, tx?: TransactionClient): Promise<Warranty> {
    return this.update(id, { endDate: newEndDate }, tx);
  }

  // ============================================
  // WARRANTY CLAIMS
  // ============================================

  /**
   * Create warranty claim
   */
  async createClaim(data: CreateWarrantyClaimDTO, tx?: TransactionClient): Promise<WarrantyClaim> {
    const client = tx || this.db;
    
    try {
      const claim = await client.warrantyClaim.create({
        data: {
          warrantyId: data.warrantyId,
          claimNumber: data.claimNumber,
          issueType: data.issueType,
          description: data.description,
          reportedById: data.reportedById,
          priority: data.priority || 'MEDIUM',
          status: data.status || 'PENDING',
        },
      });

      logger.debug('Created warranty claim', { claimId: claim.id, warrantyId: data.warrantyId });
      return claim;
    } catch (error) {
      logger.error('Error creating warranty claim', error as Error, { warrantyId: data.warrantyId });
      throw error;
    }
  }

  /**
   * Update warranty claim
   */
  async updateClaim(id: string, data: UpdateWarrantyClaimDTO, tx?: TransactionClient): Promise<WarrantyClaim> {
    const client = tx || this.db;
    
    try {
      return await client.warrantyClaim.update({
        where: { id },
        data,
      });
    } catch (error) {
      logger.error('Error updating warranty claim', error as Error, { id });
      throw error;
    }
  }

  /**
   * Find claims by warranty
   */
  async findClaimsByWarranty(warrantyId: string): Promise<WarrantyClaim[]> {
    try {
      return await this.db.warrantyClaim.findMany({
        where: { warrantyId },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      logger.error('Error finding warranty claims', error as Error, { warrantyId });
      throw error;
    }
  }

  // ============================================
  // STATISTICS
  // ============================================

  /**
   * Get warranty statistics
   */
  async getStatistics(): Promise<WarrantyStatistics> {
    try {
      const now = new Date();
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

      const [total, active, expired, expiringSoon, byType, totalClaims, pendingClaims] = await Promise.all([
        this.model.count(),
        this.model.count({ where: { status: 'ACTIVE', endDate: { gte: now } } }),
        this.model.count({ where: { status: 'EXPIRED' } }),
        this.model.count({
          where: {
            status: 'ACTIVE',
            endDate: { gte: now, lte: thirtyDaysFromNow },
          },
        }),
        this.model.groupBy({
          by: ['type'],
          _count: true,
        }),
        this.db.warrantyClaim.count(),
        this.db.warrantyClaim.count({ where: { status: 'PENDING' } }),
      ]);

      return {
        total,
        active,
        expired,
        expiringSoon,
        byType: byType.map((t: { type: string; _count: number }) => ({ type: t.type, count: t._count })),
        totalClaims,
        pendingClaims,
      };
    } catch (error) {
      logger.error('Error getting warranty statistics', error as Error);
      throw error;
    }
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const warrantyRepository = new WarrantyRepository();
