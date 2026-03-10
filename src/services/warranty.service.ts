/**
 * ============================================
 * WARRANTY SERVICE
 * ============================================
 * 
 * Purpose: Business logic layer for Warranty operations
 * 
 * Features:
 * - Warranty lifecycle management
 * - Claim management
 * - Expiry tracking
 * - Notifications
 * 
 * @module services/warranty.service
 */

import { Warranty, WarrantyClaim } from '@prisma/client';
import { 
  warrantyRepository, 
  WarrantyRepository, 
  WarrantyWithRelations, 
  CreateWarrantyDTO, 
  UpdateWarrantyDTO, 
  WarrantyFilterDTO,
  CreateWarrantyClaimDTO,
  UpdateWarrantyClaimDTO,
  WarrantyStatistics 
} from '@/repositories/warranty.repository';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { NotFoundError, ValidationError, BusinessRuleError, DuplicateEntryError, assertExists } from '@/lib/core/errors';

// ============================================
// TYPES
// ============================================

export interface CreateWarrantyInput {
  bookingId: string;
  propertyId?: string | null;
  customerId?: string | null;
  type: string;
  startDate: Date;
  endDate: Date;
  coverage: string;
  terms?: string | null;
  provider?: string | null;
  providerContact?: string | null;
}

export interface UpdateWarrantyInput {
  endDate?: Date;
  coverage?: string;
  terms?: string | null;
  provider?: string | null;
  providerContact?: string | null;
}

export interface WarrantyQueryInput {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  bookingId?: string;
  propertyId?: string;
  customerId?: string;
  type?: string | string[];
  status?: string | string[];
  expiringWithin?: number;
}

export interface CreateClaimInput {
  warrantyId: string;
  issueType: string;
  description: string;
  reportedById?: string | null;
  priority?: string;
}

export interface UpdateClaimInput {
  status?: string;
  resolution?: string | null;
  notes?: string | null;
}

export interface PaginatedWarranties {
  data: WarrantyWithRelations[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// ============================================
// WARRANTY TYPES & STATUSES
// ============================================

export const WARRANTY_TYPES = {
  STRUCTURAL: 'Structural Warranty',
  EQUIPMENT: 'Equipment Warranty',
  FINISHES: 'Finishes & Fittings',
  PLUMBING: 'Plumbing',
  ELECTRICAL: 'Electrical',
  HVAC: 'HVAC',
  ROOFING: 'Roofing',
  COMPREHENSIVE: 'Comprehensive',
} as const;

export const WARRANTY_STATUSES = {
  ACTIVE: 'Active',
  EXPIRED: 'Expired',
  CLAIMED: 'Claimed',
  CANCELLED: 'Cancelled',
} as const;

export const CLAIM_STATUSES = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
} as const;

// ============================================
// WARRANTY SERVICE CLASS
// ============================================

export class WarrantyService {
  private repository: WarrantyRepository;
  private cachePrefix = 'warranty';
  private cacheTTL = 600; // 10 minutes

  constructor(repository: WarrantyRepository = warrantyRepository) {
    this.repository = repository;
  }

  // ============================================
  // CREATE OPERATIONS
  // ============================================

  /**
   * Create a new warranty
   */
  async createWarranty(input: CreateWarrantyInput): Promise<Warranty> {
    // Validate dates
    if (new Date(input.endDate) <= new Date(input.startDate)) {
      throw new ValidationError('End date must be after start date', { 
        startDate: input.startDate, 
        endDate: input.endDate 
      });
    }

    // Generate warranty number
    const warrantyNumber = await this.generateWarrantyNumber();

    const warranty = await this.repository.create({
      ...input,
      warrantyNumber,
      status: 'ACTIVE',
    });

    // Emit event
    await eventBus.emit('warranty.created', {
      warrantyId: warranty.id,
      warrantyNumber: warranty.warrantyNumber,
      bookingId: input.bookingId,
      endDate: input.endDate,
    });

    logger.info('Warranty created', { warrantyId: warranty.id, warrantyNumber });

    return warranty;
  }

  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get warranty by ID
   */
  async getWarrantyById(id: string): Promise<WarrantyWithRelations> {
    const cacheKey = `${this.cachePrefix}:${id}`;
    const cached = await cache.get<WarrantyWithRelations>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const warranty = await this.repository.findById(id);
    assertExists(warranty, 'Warranty', id);

    await cache.set(cacheKey, warranty as WarrantyWithRelations, this.cacheTTL);

    return warranty as WarrantyWithRelations;
  }

  /**
   * Get warranties with filtering and pagination
   */
  async getWarranties(query: WarrantyQueryInput): Promise<PaginatedWarranties> {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = query;

    const filter: WarrantyFilterDTO = {
      bookingId: query.bookingId,
      propertyId: query.propertyId,
      customerId: query.customerId,
      type: query.type,
      status: query.status,
      expiringWithin: query.expiringWithin,
    };

    // Remove undefined values
    Object.keys(filter).forEach(key => {
      if (filter[key as keyof WarrantyFilterDTO] === undefined) {
        delete filter[key as keyof WarrantyFilterDTO];
      }
    });

    return this.repository.findWithFilter(filter, page, limit, sortBy, sortOrder);
  }

  /**
   * Get warranties by booking
   */
  async getWarrantiesByBooking(bookingId: string): Promise<Warranty[]> {
    return this.repository.findByBooking(bookingId);
  }

  /**
   * Get warranties by property
   */
  async getWarrantiesByProperty(propertyId: string): Promise<Warranty[]> {
    return this.repository.findByProperty(propertyId);
  }

  /**
   * Get active warranties
   */
  async getActiveWarranties(): Promise<Warranty[]> {
    return this.repository.findActive();
  }

  /**
   * Get expiring warranties
   */
  async getExpiringWarranties(days: number = 30): Promise<WarrantyWithRelations[]> {
    return this.repository.findExpiring(days);
  }

  /**
   * Get statistics
   */
  async getStatistics(): Promise<WarrantyStatistics> {
    const cacheKey = 'warranty:stats';
    
    return cache.memoize(
      cacheKey,
      () => this.repository.getStatistics(),
      300 // 5 minutes
    );
  }

  // ============================================
  // UPDATE OPERATIONS
  // ============================================

  /**
   * Update warranty
   */
  async updateWarranty(id: string, input: UpdateWarrantyInput): Promise<Warranty> {
    const warranty = await this.repository.findById(id);
    assertExists(warranty, 'Warranty', id);

    const updated = await this.repository.update(id, input);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('warranty.updated', {
      warrantyId: id,
      changes: input,
    });

    logger.info('Warranty updated', { warrantyId: id });

    return updated;
  }

  /**
   * Extend warranty
   */
  async extendWarranty(id: string, newEndDate: Date): Promise<Warranty> {
    const warranty = await this.repository.findById(id);
    assertExists(warranty, 'Warranty', id);

    if (newEndDate <= warranty.endDate) {
      throw new ValidationError('New end date must be after current end date', { 
        currentEndDate: warranty.endDate, 
        newEndDate 
      });
    }

    const updated = await this.repository.extend(id, newEndDate);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('warranty.extended', {
      warrantyId: id,
      newEndDate,
    });

    logger.info('Warranty extended', { warrantyId: id, newEndDate });

    return updated;
  }

  // ============================================
  // DELETE OPERATIONS
  // ============================================

  /**
   * Delete warranty (only if no claims)
   */
  async deleteWarranty(id: string): Promise<void> {
    const warranty = await this.repository.findById(id);
    assertExists(warranty, 'Warranty', id);

    const claims = await this.repository.findClaimsByWarranty(id);
    if (claims.length > 0) {
      throw new BusinessRuleError('Cannot delete warranty with existing claims', { warrantyId: id });
    }

    await this.repository.delete(id);

    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Warranty deleted', { warrantyId: id });
  }

  // ============================================
  // WARRANTY CLAIMS
  // ============================================

  /**
   * Create warranty claim
   */
  async createClaim(input: CreateClaimInput): Promise<WarrantyClaim> {
    const warranty = await this.repository.findById(input.warrantyId);
    assertExists(warranty, 'Warranty', input.warrantyId);

    // Check if warranty is active
    if (warranty.status !== 'ACTIVE') {
      throw new BusinessRuleError('Cannot create claim on inactive warranty', { 
        warrantyId: input.warrantyId, 
        status: warranty.status 
      });
    }

    // Check if warranty has expired
    if (new Date() > warranty.endDate) {
      throw new BusinessRuleError('Cannot create claim on expired warranty', { 
        warrantyId: input.warrantyId, 
        endDate: warranty.endDate 
      });
    }

    // Generate claim number
    const claimNumber = await this.generateClaimNumber();

    const claim = await this.repository.createClaim({
      ...input,
      claimNumber,
      status: 'PENDING',
      priority: input.priority || 'MEDIUM',
    });

    // Emit event
    await eventBus.emit('warranty.claim_created', {
      claimId: claim.id,
      claimNumber: claim.claimNumber,
      warrantyId: input.warrantyId,
    });

    logger.info('Warranty claim created', { claimId: claim.id, claimNumber });

    return claim;
  }

  /**
   * Update claim status
   */
  async updateClaim(id: string, input: UpdateClaimInput): Promise<WarrantyClaim> {
    const claim = await this.repository.updateClaim(id, input);

    await eventBus.emit('warranty.claim_updated', {
      claimId: id,
      changes: input,
    });

    logger.info('Warranty claim updated', { claimId: id });

    return claim;
  }

  /**
   * Resolve claim
   */
  async resolveClaim(id: string, resolution: string, resolvedById: string): Promise<WarrantyClaim> {
    const claim = await this.repository.updateClaim(id, {
      status: 'RESOLVED',
      resolution,
      resolvedAt: new Date(),
      resolvedById,
    });

    await eventBus.emit('warranty.claim_resolved', {
      claimId: id,
      resolution,
    });

    logger.info('Warranty claim resolved', { claimId: id });

    return claim;
  }

  /**
   * Get claims by warranty
   */
  async getClaimsByWarranty(warrantyId: string): Promise<WarrantyClaim[]> {
    return this.repository.findClaimsByWarranty(warrantyId);
  }

  // ============================================
  // MAINTENANCE
  // ============================================

  /**
   * Check and update expired warranties
   */
  async checkExpiredWarranties(): Promise<number> {
    const expired = await this.repository.findExpired();
    
    let count = 0;
    for (const warranty of expired) {
      await this.repository.markExpired(warranty.id);
      await cache.delete(`${this.cachePrefix}:${warranty.id}`);
      count++;
    }

    if (count > 0) {
      logger.info('Expired warranties updated', { count });
    }

    return count;
  }

  // ============================================
  // PRIVATE HELPER METHODS
  // ============================================

  /**
   * Generate unique warranty number
   */
  private async generateWarrantyNumber(): Promise<string> {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const count = await this.repository.count();
    return `WAR${year}${(count + 1).toString().padStart(5, '0')}`;
  }

  /**
   * Generate unique claim number
   */
  private async generateClaimNumber(): Promise<string> {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const count = await this.repository.count();
    return `CLM${year}${(count + 1).toString().padStart(5, '0')}`;
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const warrantyService = new WarrantyService();
export type { 
  CreateWarrantyInput, 
  UpdateWarrantyInput, 
  WarrantyQueryInput, 
  CreateClaimInput,
  UpdateClaimInput,
  PaginatedWarranties 
};
