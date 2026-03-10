/**
 * ============================================
 * PROPERTY SERVICE
 * ============================================
 * 
 * Purpose: Business logic layer for Property/Unit operations
 * 
 * Features:
 * - Property availability management
 * - Property blocking with auto-release
 * - Price calculation with schemes
 * - Inventory tracking
 * - Bulk operations
 * 
 * @module services/property.service
 */

import { Property, PropertyStatus, PropertyType } from '@prisma/client';
import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { 
  AppError, 
  NotFoundError, 
  ValidationError, 
  BusinessRuleError,
  ConflictError,
  assertExists 
} from '@/lib/core/errors';
import { formatCurrency, generateId, calculatePercentage } from '@/utils/common';

// ============================================
// TYPES
// ============================================

/**
 * Property creation input
 */
export interface CreatePropertyInput {
  projectId: string;
  towerId?: string | null;
  floorId?: string | null;
  unitNumber: string;
  propertyType: PropertyType;
  configuration: string;
  superArea: number;
  carpetArea: number;
  builtUpArea?: number | null;
  balconyArea?: number | null;
  terraceArea?: number | null;
  basePrice: number;
  floorRise?: number;
  plcCharges?: number;
  otherCharges?: number;
  facing?: string | null;
  view?: string | null;
  possessionDate?: Date | null;
  remarks?: string | null;
}

/**
 * Property update input
 */
export interface UpdatePropertyInput extends Partial<CreatePropertyInput> {
  status?: PropertyStatus;
  soldPrice?: number | null;
  soldDate?: Date | null;
}

/**
 * Property filter
 */
export interface PropertyFilter {
  status?: PropertyStatus | PropertyStatus[];
  propertyType?: PropertyType | PropertyType[];
  projectId?: string | string[];
  towerId?: string | string[];
  configuration?: string | string[];
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  floor?: number | number[];
  facing?: string | string[];
  search?: string;
}

/**
 * Block property input
 */
export interface BlockPropertyInput {
  blockedFor: string; // Customer ID
  blockedBy: string; // User ID
  reason?: string;
  validUntil: Date;
  bookingId?: string;
}

/**
 * Price calculation input
 */
export interface PriceCalculationInput {
  propertyId: string;
  schemeId?: string;
  discounts?: Array<{
    type: 'PERCENTAGE' | 'AMOUNT';
    value: number;
    reason: string;
  }>;
}

/**
 * Price calculation result
 */
export interface PriceCalculationResult {
  basePrice: number;
  floorRise: number;
  plcCharges: number;
  otherCharges: number;
  gst: number;
  stampDuty: number;
  registration: number;
  legalCharges: number;
  maintenanceDeposit: number;
  societyCharges: number;
  discounts: number;
  grandTotal: number;
  breakdown: Array<{
    component: string;
    amount: number;
    percentage?: number;
  }>;
}

/**
 * Property statistics
 */
export interface PropertyStatistics {
  totalUnits: number;
  available: number;
  blocked: number;
  booked: number;
  sold: number;
  totalArea: number;
  totalValue: number;
  averagePrice: number;
  averagePricePerSqFt: number;
  byConfiguration: Array<{
    configuration: string;
    count: number;
    available: number;
    averagePrice: number;
  }>;
  byTower: Array<{
    towerId: string;
    towerName: string;
    total: number;
    available: number;
  }>;
  inventoryVelocity: {
    bookingsThisMonth: number;
    avgDaysToBook: number;
  };
}

/**
 * Property with relations
 */
export interface PropertyWithRelations extends Property {
  project?: {
    id: string;
    name: string;
    location: string;
  };
  tower?: {
    id: string;
    name: string;
    floors: number;
  } | null;
  floor?: {
    id: string;
    floorNumber: number;
  } | null;
  bookings?: Array<{
    id: string;
    status: string;
    customer: { name: string; phone: string };
  }>;
  currentBlock?: {
    id: string;
    blockedFor: string;
    validUntil: Date;
    reason: string | null;
    customer: { name: string };
  } | null;
}

// ============================================
// CHARGES CONFIGURATION
// ============================================

const CHARGES_CONFIG = {
  GST_RATE: 0.05, // 5% for under-construction properties
  GST_RATE_READY: 0.00, // 0% for ready-to-move
  STAMP_DUTY: 0.06, // 6% (varies by state)
  REGISTRATION: 0.01, // 1%
  LEGAL_CHARGES: 25000, // Fixed
  MAINTENANCE_DEPOSIT: 36, // Per sq ft
  SOCIETY_CHARGES: 100, // Per sq ft
  FLOOR_RISE_PER_FLOOR: 50, // Per sq ft per floor
  AUTO_RELEASE_HOURS: 72, // Hours before auto-release of block
};

// ============================================
// STATUS TRANSITIONS
// ============================================

const VALID_STATUS_TRANSITIONS: Record<PropertyStatus, PropertyStatus[]> = {
  AVAILABLE: ['BLOCKED', 'BOOKED', 'SOLD', 'ON_HOLD'],
  BLOCKED: ['AVAILABLE', 'BOOKED', 'SOLD'],
  BOOKED: ['SOLD', 'AVAILABLE'], // Available on cancellation
  SOLD: [], // Terminal state
  ON_HOLD: ['AVAILABLE', 'BLOCKED', 'BOOKED'],
  NOT_RELEASED: ['AVAILABLE'],
};

// ============================================
// PROPERTY SERVICE CLASS
// ============================================

/**
 * Property Service
 * Handles all business logic for Property operations
 */
export class PropertyService {
  private cachePrefix = 'property';
  private cacheTTL = 300; // 5 minutes

  // ============================================
  // CREATE OPERATIONS
  // ============================================

  /**
   * Create a new property
   */
  async createProperty(input: CreatePropertyInput): Promise<Property> {
    const { projectId, towerId, unitNumber } = input;

    // Check for duplicate unit number in same project/tower
    const existing = await db.property.findFirst({
      where: { projectId, towerId: towerId || null, unitNumber },
    });

    if (existing) {
      throw new ConflictError(`Unit ${unitNumber} already exists`, { projectId, towerId, unitNumber });
    }

    // Calculate total price
    const totalPrice = this.calculateTotalPrice(input);

    const property = await db.property.create({
      data: {
        id: generateId('PROP'),
        ...input,
        totalPrice,
        status: 'AVAILABLE',
      },
    });

    // Emit event
    await eventBus.emit('property.created', {
      propertyId: property.id,
      unitNumber: property.unitNumber,
      projectId: property.projectId,
    });

    logger.info('Property created', { propertyId: property.id, unitNumber });

    return property;
  }

  /**
   * Bulk create properties (for importing inventory)
   */
  async bulkCreateProperties(properties: CreatePropertyInput[]): Promise<{ created: number; errors: Array<{ row: number; error: string }> }> {
    const results = { created: 0, errors: [] as Array<{ row: number; error: string }> };

    for (let i = 0; i < properties.length; i++) {
      try {
        await this.createProperty(properties[i]);
        results.created++;
      } catch (error) {
        results.errors.push({
          row: i + 1,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    logger.info('Bulk property creation completed', {
      total: properties.length,
      created: results.created,
      errors: results.errors.length,
    });

    return results;
  }

  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get property by ID
   */
  async getPropertyById(id: string, includeRelations: boolean = false): Promise<PropertyWithRelations> {
    const cacheKey = `${this.cachePrefix}:${id}:${includeRelations}`;
    const cached = await cache.get<PropertyWithRelations>(cacheKey);

    if (cached) {
      return cached;
    }

    const property = includeRelations
      ? await db.property.findUnique({
          where: { id },
          include: {
            project: { select: { id: true, name: true, location: true } },
            tower: { select: { id: true, name: true, floors: true } },
            floor: { select: { id: true, floorNumber: true } },
            bookings: {
              where: { status: { not: 'CANCELLED' } },
              select: {
                id: true,
                status: true,
                customer: { select: { name: true, phone: true } },
              },
            },
            blocks: {
              where: { releasedAt: null, validUntil: { gte: new Date() } },
              select: {
                id: true,
                blockedFor: true,
                validUntil: true,
                reason: true,
                customer: { select: { name: true } },
              },
              take: 1,
            },
          },
        })
      : await db.property.findUnique({ where: { id } });

    assertExists(property, 'Property', id);

    await cache.set(cacheKey, property as PropertyWithRelations, this.cacheTTL);

    return property as PropertyWithRelations;
  }

  /**
   * Search properties with filters
   */
  async searchProperties(
    filter: PropertyFilter,
    page: number = 1,
    limit: number = 20,
    sortBy: string = 'unitNumber',
    sortOrder: 'asc' | 'desc' = 'asc'
  ): Promise<{ data: Property[]; total: number }> {
    const where: Record<string, unknown> = {};

    if (filter.status) {
      where.status = Array.isArray(filter.status)
        ? { in: filter.status }
        : filter.status;
    }

    if (filter.propertyType) {
      where.propertyType = Array.isArray(filter.propertyType)
        ? { in: filter.propertyType }
        : filter.propertyType;
    }

    if (filter.projectId) {
      where.projectId = Array.isArray(filter.projectId)
        ? { in: filter.projectId }
        : filter.projectId;
    }

    if (filter.towerId) {
      where.towerId = Array.isArray(filter.towerId)
        ? { in: filter.towerId }
        : filter.towerId;
    }

    if (filter.configuration) {
      where.configuration = Array.isArray(filter.configuration)
        ? { in: filter.configuration }
        : filter.configuration;
    }

    if (filter.minPrice || filter.maxPrice) {
      where.totalPrice = {
        ...(filter.minPrice && { gte: filter.minPrice }),
        ...(filter.maxPrice && { lte: filter.maxPrice }),
      };
    }

    if (filter.minArea || filter.maxArea) {
      where.superArea = {
        ...(filter.minArea && { gte: filter.minArea }),
        ...(filter.maxArea && { lte: filter.maxArea }),
      };
    }

    if (filter.facing) {
      where.facing = Array.isArray(filter.facing)
        ? { in: filter.facing }
        : filter.facing;
    }

    if (filter.search) {
      where.OR = [
        { unitNumber: { contains: filter.search, mode: 'insensitive' } },
        { configuration: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      db.property.findMany({
        where,
        include: {
          project: { select: { id: true, name: true } },
          tower: { select: { id: true, name: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      db.property.count({ where }),
    ]);

    return { data, total };
  }

  /**
   * Get available properties
   */
  async getAvailableProperties(projectId?: string, limit?: number): Promise<Property[]> {
    const where: Record<string, unknown> = { status: 'AVAILABLE' };
    if (projectId) where.projectId = projectId;

    return db.property.findMany({
      where,
      take: limit,
      orderBy: { unitNumber: 'asc' },
    });
  }

  /**
   * Get property statistics
   */
  async getStatistics(projectId?: string): Promise<PropertyStatistics> {
    const cacheKey = `property:stats:${projectId || 'all'}`;

    return cache.memoize(
      cacheKey,
      async () => {
        const where = projectId ? { projectId } : {};

        const [total, available, blocked, booked, sold] = await Promise.all([
          db.property.count({ where }),
          db.property.count({ where: { ...where, status: 'AVAILABLE' } }),
          db.property.count({ where: { ...where, status: 'BLOCKED' } }),
          db.property.count({ where: { ...where, status: 'BOOKED' } }),
          db.property.count({ where: { ...where, status: 'SOLD' } }),
        ]);

        // Aggregations
        const aggregations = await db.property.aggregate({
          where,
          _sum: { superArea: true, totalPrice: true },
          _avg: { totalPrice: true },
        });

        // Calculate average price per sq ft
        const totalArea = aggregations._sum.superArea || 0;
        const totalValue = aggregations._sum.totalPrice || 0;
        const avgPrice = aggregations._avg.totalPrice || 0;
        const avgPricePerSqFt = totalArea > 0 ? totalValue / totalArea : 0;

        // By configuration
        const byConfig = await db.property.groupBy({
          by: ['configuration'],
          where,
          _count: true,
          _avg: { totalPrice: true },
        });

        const byConfiguration = await Promise.all(
          byConfig.map(async (item) => {
            const availableCount = await db.property.count({
              where: { ...where, configuration: item.configuration, status: 'AVAILABLE' },
            });
            return {
              configuration: item.configuration,
              count: item._count,
              available: availableCount,
              averagePrice: item._avg.totalPrice || 0,
            };
          })
        );

        // By tower (if project specified)
        let byTower: PropertyStatistics['byTower'] = [];
        if (projectId) {
          const towers = await db.tower.findMany({
            where: { projectId },
            select: { id: true, name: true },
          });

          byTower = await Promise.all(
            towers.map(async (tower) => {
              const [towerTotal, towerAvailable] = await Promise.all([
                db.property.count({ where: { towerId: tower.id } }),
                db.property.count({ where: { towerId: tower.id, status: 'AVAILABLE' } }),
              ]);
              return {
                towerId: tower.id,
                towerName: tower.name,
                total: towerTotal,
                available: towerAvailable,
              };
            })
          );
        }

        // Inventory velocity
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const bookingsThisMonth = await db.booking.count({
          where: {
            ...(projectId && { projectId }),
            createdAt: { gte: thirtyDaysAgo },
          },
        });

        // Average days to book (simplified)
        const avgDaysToBook = 45; // Would need actual calculation

        return {
          totalUnits: total,
          available,
          blocked,
          booked,
          sold,
          totalArea,
          totalValue,
          averagePrice: avgPrice,
          averagePricePerSqFt,
          byConfiguration,
          byTower,
          inventoryVelocity: {
            bookingsThisMonth,
            avgDaysToBook,
          },
        };
      },
      60
    );
  }

  // ============================================
  // UPDATE OPERATIONS
  // ============================================

  /**
   * Update property
   */
  async updateProperty(id: string, input: UpdatePropertyInput): Promise<Property> {
    const existing = await db.property.findUnique({ where: { id } });
    assertExists(existing, 'Property', id);

    // Validate status transition
    if (input.status && input.status !== existing.status) {
      this.validateStatusTransition(existing.status, input.status);
    }

    // Recalculate total price if price components changed
    let totalPrice = existing.totalPrice;
    if (input.basePrice || input.floorRise || input.plcCharges || input.otherCharges) {
      totalPrice = this.calculateTotalPrice({
        ...existing,
        ...input,
      } as CreatePropertyInput);
    }

    const property = await db.property.update({
      where: { id },
      data: {
        ...input,
        totalPrice,
        updatedAt: new Date(),
      },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);

    // Emit event
    await eventBus.emit('property.updated', {
      propertyId: id,
      changes: input,
    });

    logger.info('Property updated', { propertyId: id });

    return property;
  }

  /**
   * Update property status
   */
  async updateStatus(id: string, status: PropertyStatus, userId?: string): Promise<Property> {
    return this.updateProperty(id, { status });
  }

  // ============================================
  // BLOCKING OPERATIONS
  // ============================================

  /**
   * Block property
   * 
   * Business Rules:
   * 1. Property must be AVAILABLE
   * 2. Cannot block for more than 72 hours without booking
   * 3. Auto-release after expiry
   */
  async blockProperty(id: string, input: BlockPropertyInput): Promise<Property> {
    const property = await db.property.findUnique({ where: { id } });
    assertExists(property, 'Property', id);

    if (property.status !== 'AVAILABLE') {
      throw new BusinessRuleError('Property is not available for blocking', {
        currentStatus: property.status,
      });
    }

    // Create block record
    const block = await db.propertyBlock.create({
      data: {
        id: generateId('BLK'),
        propertyId: id,
        blockedFor: input.blockedFor,
        blockedBy: input.blockedBy,
        reason: input.reason,
        validUntil: input.validUntil,
        bookingId: input.bookingId,
      },
    });

    // Update property status
    const updatedProperty = await this.updateStatus(id, 'BLOCKED');

    // Emit event
    await eventBus.emit('property.blocked', {
      propertyId: id,
      blockId: block.id,
      blockedFor: input.blockedFor,
      validUntil: input.validUntil,
    });

    logger.info('Property blocked', {
      propertyId: id,
      blockId: block.id,
      blockedFor: input.blockedFor,
    });

    return updatedProperty;
  }

  /**
   * Release blocked property
   */
  async releaseBlock(id: string, releasedBy: string, reason?: string): Promise<Property> {
    const property = await db.property.findUnique({ where: { id } });
    assertExists(property, 'Property', id);

    if (property.status !== 'BLOCKED') {
      throw new BusinessRuleError('Property is not blocked', { currentStatus: property.status });
    }

    // Find active block
    const activeBlock = await db.propertyBlock.findFirst({
      where: { propertyId: id, releasedAt: null },
    });

    if (activeBlock) {
      await db.propertyBlock.update({
        where: { id: activeBlock.id },
        data: {
          releasedAt: new Date(),
          releasedBy,
          releaseReason: reason,
        },
      });
    }

    // Update property status
    const updatedProperty = await this.updateStatus(id, 'AVAILABLE');

    // Emit event
    await eventBus.emit('property.released', {
      propertyId: id,
      releasedBy,
      reason,
    });

    logger.info('Property block released', { propertyId: id, reason });

    return updatedProperty;
  }

  /**
   * Convert blocked property to booked
   */
  async bookProperty(id: string, bookingId: string): Promise<Property> {
    const property = await db.property.findUnique({ where: { id } });
    assertExists(property, 'Property', id);

    if (!['AVAILABLE', 'BLOCKED'].includes(property.status)) {
      throw new BusinessRuleError('Property cannot be booked', { currentStatus: property.status });
    }

    // Update any active block with booking ID
    await db.propertyBlock.updateMany({
      where: { propertyId: id, releasedAt: null },
      data: { bookingId },
    });

    const updatedProperty = await this.updateStatus(id, 'BOOKED');

    // Emit event
    await eventBus.emit('property.booked', {
      propertyId: id,
      bookingId,
    });

    logger.info('Property booked', { propertyId: id, bookingId });

    return updatedProperty;
  }

  /**
   * Mark property as sold
   */
  async sellProperty(id: string, soldPrice: number, soldDate?: Date): Promise<Property> {
    const property = await db.property.findUnique({ where: { id } });
    assertExists(property, 'Property', id);

    if (!['BOOKED'].includes(property.status)) {
      throw new BusinessRuleError('Property must be booked before sale', { currentStatus: property.status });
    }

    const updatedProperty = await this.updateProperty(id, {
      status: 'SOLD',
      soldPrice,
      soldDate: soldDate || new Date(),
    });

    // Emit event
    await eventBus.emit('property.sold', {
      propertyId: id,
      soldPrice,
      soldDate,
    });

    logger.info('Property sold', { propertyId: id, soldPrice });

    return updatedProperty;
  }

  // ============================================
  // PRICE CALCULATION
  // ============================================

  /**
   * Calculate comprehensive price breakdown
   */
  async calculatePrice(input: PriceCalculationInput): Promise<PriceCalculationResult> {
    const property = await this.getPropertyById(input.propertyId);
    
    // Base calculation
    const basePrice = property.totalPrice;
    
    // Floor rise calculation
    const floorRise = property.floor?.floorNumber
      ? property.superArea * CHARGES_CONFIG.FLOOR_RISE_PER_FLOOR * property.floor.floorNumber
      : 0;

    // PLC Charges
    const plcCharges = (property.plcCharges || 0) * property.superArea;

    // Other charges
    const otherCharges = property.otherCharges || 0;

    // Subtotal before taxes
    const subtotal = basePrice + floorRise + plcCharges + otherCharges;

    // GST (check if ready to move)
    const isReady = property.possessionDate && property.possessionDate <= new Date();
    const gst = subtotal * (isReady ? CHARGES_CONFIG.GST_RATE_READY : CHARGES_CONFIG.GST_RATE);

    // Stamp duty
    const stampDuty = subtotal * CHARGES_CONFIG.STAMP_DUTY;

    // Registration
    const registration = subtotal * CHARGES_CONFIG.REGISTRATION;

    // Fixed charges
    const legalCharges = CHARGES_CONFIG.LEGAL_CHARGES;
    const maintenanceDeposit = property.superArea * CHARGES_CONFIG.MAINTENANCE_DEPOSIT;
    const societyCharges = property.superArea * CHARGES_CONFIG.SOCIETY_CHARGES;

    // Apply discounts
    let totalDiscount = 0;
    if (input.discounts) {
      for (const discount of input.discounts) {
        if (discount.type === 'PERCENTAGE') {
          totalDiscount += subtotal * (discount.value / 100);
        } else {
          totalDiscount += discount.value;
        }
      }
    }

    // Grand total
    const grandTotal = subtotal + gst + stampDuty + registration + legalCharges +
      maintenanceDeposit + societyCharges - totalDiscount;

    return {
      basePrice,
      floorRise,
      plcCharges,
      otherCharges,
      gst,
      stampDuty,
      registration,
      legalCharges,
      maintenanceDeposit,
      societyCharges,
      discounts: totalDiscount,
      grandTotal,
      breakdown: [
        { component: 'Base Price', amount: basePrice },
        { component: 'Floor Rise', amount: floorRise },
        { component: 'PLC Charges', amount: plcCharges },
        { component: 'Other Charges', amount: otherCharges },
        { component: 'Subtotal', amount: subtotal },
        { component: 'GST', amount: gst, percentage: isReady ? 0 : 5 },
        { component: 'Stamp Duty', amount: stampDuty, percentage: 6 },
        { component: 'Registration', amount: registration, percentage: 1 },
        { component: 'Legal Charges', amount: legalCharges },
        { component: 'Maintenance Deposit', amount: maintenanceDeposit },
        { component: 'Society Charges', amount: societyCharges },
        ...(totalDiscount > 0 ? [{ component: 'Discounts', amount: -totalDiscount }] : []),
        { component: 'Grand Total', amount: grandTotal },
      ],
    };
  }

  // ============================================
  // BULK OPERATIONS
  // ============================================

  /**
   * Bulk update property status
   */
  async bulkUpdateStatus(propertyIds: string[], status: PropertyStatus): Promise<number> {
    const result = await db.property.updateMany({
      where: { id: { in: propertyIds } },
      data: { status, updatedAt: new Date() },
    });

    // Invalidate cache
    await Promise.all(
      propertyIds.map(id => cache.delete(`${this.cachePrefix}:${id}`))
    );

    logger.info('Bulk status update completed', { count: result.count, status });

    return result.count;
  }

  /**
   * Bulk update prices (percentage or amount)
   */
  async bulkUpdatePrices(
    propertyIds: string[],
    update: { type: 'PERCENTAGE' | 'AMOUNT'; value: number }
  ): Promise<number> {
    const properties = await db.property.findMany({
      where: { id: { in: propertyIds } },
      select: { id: true, basePrice: true },
    });

    let updatedCount = 0;
    for (const property of properties) {
      const newBasePrice = update.type === 'PERCENTAGE'
        ? property.basePrice * (1 + update.value / 100)
        : property.basePrice + update.value;

      await db.property.update({
        where: { id: property.id },
        data: {
          basePrice: newBasePrice,
          updatedAt: new Date(),
        },
      });

      // Recalculate total price
      await this.recalculateTotalPrice(property.id);
      updatedCount++;
    }

    // Invalidate cache
    await Promise.all(
      propertyIds.map(id => cache.delete(`${this.cachePrefix}:${id}`))
    );

    logger.info('Bulk price update completed', { count: updatedCount });

    return updatedCount;
  }

  // ============================================
  // AUTO-RELEASE SCHEDULER
  // ============================================

  /**
   * Auto-release expired blocks
   */
  async autoReleaseExpiredBlocks(): Promise<number> {
    const expiredBlocks = await db.propertyBlock.findMany({
      where: {
        releasedAt: null,
        validUntil: { lt: new Date() },
      },
    });

    let releasedCount = 0;
    for (const block of expiredBlocks) {
      try {
        await this.releaseBlock(block.propertyId, 'SYSTEM', 'Auto-release: Block expired');
        releasedCount++;
      } catch (error) {
        logger.error('Failed to auto-release block', { blockId: block.id, error });
      }
    }

    logger.info('Auto-release completed', { releasedCount });

    return releasedCount;
  }

  // ============================================
  // PRIVATE HELPER METHODS
  // ============================================

  /**
   * Calculate total price from input
   */
  private calculateTotalPrice(input: CreatePropertyInput): number {
    const floorRise = input.floorRise || 0;
    const plcCharges = (input.plcCharges || 0) * input.superArea;
    const otherCharges = input.otherCharges || 0;

    return input.basePrice + floorRise + plcCharges + otherCharges;
  }

  /**
   * Validate status transition
   */
  private validateStatusTransition(fromStatus: PropertyStatus, toStatus: PropertyStatus): void {
    const allowedTransitions = VALID_STATUS_TRANSITIONS[fromStatus];

    if (!allowedTransitions || !allowedTransitions.includes(toStatus)) {
      throw new BusinessRuleError(
        `Cannot transition property from ${fromStatus} to ${toStatus}`,
        { fromStatus, toStatus, allowedTransitions }
      );
    }
  }

  /**
   * Recalculate total price after update
   */
  private async recalculateTotalPrice(propertyId: string): Promise<void> {
    const property = await db.property.findUnique({ where: { id: propertyId } });
    if (!property) return;

    const totalPrice = this.calculateTotalPrice({
      basePrice: property.basePrice,
      floorRise: property.floorRise || 0,
      plcCharges: property.plcCharges || 0,
      otherCharges: property.otherCharges || 0,
    } as CreatePropertyInput);

    await db.property.update({
      where: { id: propertyId },
      data: { totalPrice },
    });
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const propertyService = new PropertyService();
