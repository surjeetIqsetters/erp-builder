/**
 * ============================================
 * PROPERTY REPOSITORY
 * ============================================
 * 
 * Purpose: Data access layer for Property/Unit operations
 * 
 * @module repositories/property.repository
 */

import { Property, PropertyStatus, PropertyType, Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { BaseRepository, PaginatedResult, PaginationParams, SortParams, TransactionClient } from './base.repository';

// ============================================
// TYPES
// ============================================

export interface PropertyWithRelations extends Property {
  project?: {
    id: string;
    name: string;
    location: string;
    city: string;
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
  } | null;
  _count?: {
    bookings: number;
  };
}

export interface CreatePropertyDTO {
  id: string;
  projectId: string;
  towerId?: string;
  floorId?: string;
  unitNumber: string;
  propertyType: PropertyType;
  configuration: string;
  superArea: number;
  carpetArea: number;
  builtUpArea?: number;
  balconyArea?: number;
  terraceArea?: number;
  basePrice: number;
  totalPrice: number;
  floorRise?: number;
  plcCharges?: number;
  otherCharges?: number;
  facing?: string;
  view?: string;
  status?: PropertyStatus;
  possessionDate?: Date;
}

export interface UpdatePropertyDTO {
  status?: PropertyStatus;
  basePrice?: number;
  totalPrice?: number;
  floorRise?: number;
  plcCharges?: number;
  otherCharges?: number;
  facing?: string;
  view?: string;
  possessionDate?: Date;
  soldPrice?: number;
  soldDate?: Date;
  remarks?: string;
}

export interface PropertyFilterDTO {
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

export interface PropertyStatistics {
  total: number;
  available: number;
  blocked: number;
  booked: number;
  sold: number;
  totalArea: number;
  totalValue: number;
  availableValue: number;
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
}

// ============================================
// PROPERTY REPOSITORY CLASS
// ============================================

export class PropertyRepository extends BaseRepository<Property, CreatePropertyDTO, UpdatePropertyDTO> {
  constructor() {
    super('property');
  }

  // ============================================
  // OVERRIDDEN METHODS
  // ============================================

  async create(data: CreatePropertyDTO, tx?: TransactionClient): Promise<Property> {
    const client = tx || db;
    return client.property.create({ data });
  }

  async findById(id: string, tx?: TransactionClient): Promise<Property | null> {
    const client = tx || db;
    return client.property.findUnique({ where: { id } });
  }

  async findByIdWithRelations(id: string): Promise<PropertyWithRelations | null> {
    return db.property.findUnique({
      where: { id },
      include: {
        project: {
          select: { id: true, name: true, location: true, city: true },
        },
        tower: {
          select: { id: true, name: true, floors: true },
        },
        floor: {
          select: { id: true, floorNumber: true },
        },
        bookings: {
          where: { status: { not: 'CANCELLED' } },
          select: {
            id: true,
            status: true,
            customer: { select: { name: true, phone: true } },
          },
        },
        blocks: {
          where: {
            releasedAt: null,
            validUntil: { gte: new Date() },
          },
          select: {
            id: true,
            blockedFor: true,
            validUntil: true,
            reason: true,
          },
          take: 1,
        },
        _count: {
          select: { bookings: true },
        },
      },
    });
  }

  async update(id: string, data: UpdatePropertyDTO, tx?: TransactionClient): Promise<Property> {
    const client = tx || db;
    return client.property.update({ where: { id }, data });
  }

  async delete(id: string, tx?: TransactionClient): Promise<void> {
    const client = tx || db;
    await client.property.delete({ where: { id } });
  }

  async findMany(filter?: PropertyFilterDTO): Promise<Property[]> {
    const where = this.buildWhereClause(filter);
    return db.property.findMany({ where });
  }

  async findWithFilter(
    filter: PropertyFilterDTO,
    page: PaginationParams['page'] = 1,
    limit: PaginationParams['limit'] = 20,
    sortBy: SortParams['sortBy'] = 'unitNumber',
    sortOrder: SortParams['sortOrder'] = 'asc'
  ): Promise<PaginatedResult<PropertyWithRelations>> {
    const where = this.buildWhereClause(filter);
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      db.property.findMany({
        where,
        include: {
          project: { select: { id: true, name: true } },
          tower: { select: { id: true, name: true } },
          floor: { select: { id: true, floorNumber: true } },
          _count: { select: { bookings: true } },
        },
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      db.property.count({ where }),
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
   * Find by unit number in project
   */
  async findByUnitNumber(projectId: string, unitNumber: string, towerId?: string): Promise<Property | null> {
    return db.property.findFirst({
      where: {
        projectId,
        unitNumber,
        towerId: towerId || null,
      },
    });
  }

  /**
   * Get available properties
   */
  async getAvailable(projectId?: string, limit?: number): Promise<Property[]> {
    const where: Prisma.PropertyWhereInput = { status: 'AVAILABLE' };
    if (projectId) where.projectId = projectId;

    return db.property.findMany({
      where,
      take: limit,
      orderBy: { unitNumber: 'asc' },
    });
  }

  /**
   * Get blocked properties
   */
  async getBlocked(projectId?: string): Promise<Property[]> {
    const where: Prisma.PropertyWhereInput = { status: 'BLOCKED' };
    if (projectId) where.projectId = projectId;

    return db.property.findMany({
      where,
      include: {
        blocks: {
          where: { releasedAt: null },
          include: { customer: { select: { name: true } } },
        },
      },
    });
  }

  /**
   * Get properties by tower
   */
  async findByTower(towerId: string): Promise<Property[]> {
    return db.property.findMany({
      where: { towerId },
      orderBy: { unitNumber: 'asc' },
    });
  }

  /**
   * Get properties by configuration
   */
  async findByConfiguration(projectId: string, configuration: string): Promise<Property[]> {
    return db.property.findMany({
      where: { projectId, configuration },
      orderBy: { totalPrice: 'asc' },
    });
  }

  /**
   * Update property status
   */
  async updateStatus(id: string, status: PropertyStatus): Promise<Property> {
    return db.property.update({
      where: { id },
      data: { status },
    });
  }

  /**
   * Bulk update status
   */
  async bulkUpdateStatus(ids: string[], status: PropertyStatus): Promise<number> {
    const result = await db.property.updateMany({
      where: { id: { in: ids } },
      data: { status },
    });
    return result.count;
  }

  /**
   * Get property statistics
   */
  async getStatistics(projectId?: string): Promise<PropertyStatistics> {
    const where = projectId ? { projectId } : {};

    const [total, available, blocked, booked, sold, aggregations] = await Promise.all([
      db.property.count({ where }),
      db.property.count({ where: { ...where, status: 'AVAILABLE' } }),
      db.property.count({ where: { ...where, status: 'BLOCKED' } }),
      db.property.count({ where: { ...where, status: 'BOOKED' } }),
      db.property.count({ where: { ...where, status: 'SOLD' } }),
      db.property.aggregate({
        where,
        _sum: { superArea: true, totalPrice: true },
        _avg: { totalPrice: true },
      }),
    ]);

    const totalArea = aggregations._sum.superArea || 0;
    const totalValue = aggregations._sum.totalPrice || 0;
    const avgPrice = aggregations._avg.totalPrice || 0;
    const avgPricePerSqFt = totalArea > 0 ? totalValue / totalArea : 0;

    // Available value
    const availableAgg = await db.property.aggregate({
      where: { ...where, status: 'AVAILABLE' },
      _sum: { totalPrice: true },
    });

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

    // By tower
    const towers = projectId
      ? await db.tower.findMany({ where: { projectId } })
      : [];

    const byTower = await Promise.all(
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

    return {
      total,
      available,
      blocked,
      booked,
      sold,
      totalArea,
      totalValue,
      availableValue: availableAgg._sum.totalPrice || 0,
      averagePrice: avgPrice,
      averagePricePerSqFt: avgPricePerSqFt,
      byConfiguration,
      byTower,
    };
  }

  /**
   * Search properties
   */
  async search(query: string, limit: number = 10): Promise<Property[]> {
    return db.property.findMany({
      where: {
        OR: [
          { unitNumber: { contains: query, mode: 'insensitive' } },
          { configuration: { contains: query, mode: 'insensitive' } },
          { project: { name: { contains: query, mode: 'insensitive' } } },
        ],
      },
      include: {
        project: { select: { name: true } },
        tower: { select: { name: true } },
      },
      take: limit,
    });
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  private buildWhereClause(filter?: PropertyFilterDTO): Prisma.PropertyWhereInput {
    const where: Prisma.PropertyWhereInput = {};

    if (filter?.status) {
      where.status = Array.isArray(filter.status)
        ? { in: filter.status }
        : filter.status;
    }

    if (filter?.propertyType) {
      where.propertyType = Array.isArray(filter.propertyType)
        ? { in: filter.propertyType }
        : filter.propertyType;
    }

    if (filter?.projectId) {
      where.projectId = Array.isArray(filter.projectId)
        ? { in: filter.projectId }
        : filter.projectId;
    }

    if (filter?.towerId) {
      where.towerId = Array.isArray(filter.towerId)
        ? { in: filter.towerId }
        : filter.towerId;
    }

    if (filter?.configuration) {
      where.configuration = Array.isArray(filter.configuration)
        ? { in: filter.configuration }
        : filter.configuration;
    }

    if (filter?.minPrice || filter?.maxPrice) {
      where.totalPrice = {
        ...(filter.minPrice && { gte: filter.minPrice }),
        ...(filter.maxPrice && { lte: filter.maxPrice }),
      };
    }

    if (filter?.minArea || filter?.maxArea) {
      where.superArea = {
        ...(filter.minArea && { gte: filter.minArea }),
        ...(filter.maxArea && { lte: filter.maxArea }),
      };
    }

    if (filter?.facing) {
      where.facing = Array.isArray(filter.facing)
        ? { in: filter.facing }
        : filter.facing;
    }

    if (filter?.search) {
      where.OR = [
        { unitNumber: { contains: filter.search, mode: 'insensitive' } },
        { configuration: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    return where;
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const propertyRepository = new PropertyRepository();
