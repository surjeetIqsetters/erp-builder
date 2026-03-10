/**
 * ============================================
 * PROJECT REPOSITORY
 * ============================================
 * 
 * Purpose: Data access layer for Project entity
 * 
 * Features:
 * - CRUD operations for projects
 * - Project hierarchy (towers, units)
 * - Project statistics
 * - Availability tracking
 * 
 * @module repositories/project.repository
 */

import { Project, Tower, Property } from '@prisma/client';
import { BaseRepository, Filter, PaginatedResult, TransactionClient } from './base.repository';
import { logger } from '@/lib/core/logger';

// ============================================
// TYPES
// ============================================

/**
 * Project with related entities
 */
export type ProjectWithRelations = Project & {
  towers?: Tower[];
  _count?: {
    towers: number;
    properties: number;
    leads: number;
  };
};

/**
 * Create project DTO
 */
export interface CreateProjectDTO {
  name: string;
  code: string;
  description?: string | null;
  type: string;
  status?: string;
  reraNumber?: string | null;
  reraWebsite?: string | null;
  totalArea: number;
  totalUnits: number;
  totalFloors: number;
  startDate?: Date | null;
  expectedCompletion?: Date | null;
  location: string;
  city: string;
  state: string;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  amenities?: string | null;
  specifications?: string | null;
  brochure?: string | null;
  videoUrl?: string | null;
  virtualTourUrl?: string | null;
  developerName: string;
  priceRangeMin: number;
  priceRangeMax: number;
}

/**
 * Update project DTO
 */
export interface UpdateProjectDTO {
  name?: string;
  description?: string | null;
  status?: string;
  reraNumber?: string | null;
  reraWebsite?: string | null;
  totalArea?: number;
  totalUnits?: number;
  totalFloors?: number;
  startDate?: Date | null;
  expectedCompletion?: Date | null;
  actualCompletion?: Date | null;
  amenities?: string | null;
  specifications?: string | null;
  brochure?: string | null;
  videoUrl?: string | null;
  virtualTourUrl?: string | null;
  priceRangeMin?: number;
  priceRangeMax?: number;
}

/**
 * Project filter DTO
 */
export interface ProjectFilterDTO extends Filter<Project> {
  search?: string;
  type?: string | string[];
  status?: string | string[];
  city?: string;
  state?: string;
  priceMin?: number;
  priceMax?: number;
}

/**
 * Project statistics
 */
export interface ProjectStatistics {
  total: number;
  byStatus: Array<{ status: string; count: number }>;
  byType: Array<{ type: string; count: number }>;
  byCity: Array<{ city: string; count: number }>;
  totalUnits: number;
  availableUnits: number;
  bookedUnits: number;
}

// ============================================
// PROJECT REPOSITORY
// ============================================

/**
 * Project Repository
 * Handles all data access operations for Project entity
 */
export class ProjectRepository extends BaseRepository<Project, CreateProjectDTO, UpdateProjectDTO> {
  constructor() {
    super('project');
  }

  // ============================================
  // CUSTOM QUERIES
  // ============================================

  /**
   * Find project by code
   */
  async findByCode(code: string): Promise<Project | null> {
    return this.findOne({ code } as Filter<Project>);
  }

  /**
   * Find projects by status
   */
  async findByStatus(status: string): Promise<Project[]> {
    return this.findMany({ status } as Filter<Project>);
  }

  /**
   * Find projects by city
   */
  async findByCity(city: string): Promise<Project[]> {
    return this.findMany({ city } as Filter<Project>);
  }

  /**
   * Find active projects
   */
  async findActive(): Promise<Project[]> {
    return this.findMany({
      status: { in: ['LAUNCHED', 'UNDER_CONSTRUCTION', 'READY_TO_MOVE'] },
    } as Filter<Project>);
  }

  /**
   * Find projects with advanced filtering
   */
  async findWithFilter(
    filter: ProjectFilterDTO,
    page: number = 1,
    limit: number = 20,
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<PaginatedResult<ProjectWithRelations>> {
    const where: Record<string, unknown> = {};

    // Type filter
    if (filter.type) {
      where.type = Array.isArray(filter.type) ? { in: filter.type } : filter.type;
    }

    // Status filter
    if (filter.status) {
      where.status = Array.isArray(filter.status) ? { in: filter.status } : filter.status;
    }

    // Location filters
    if (filter.city) where.city = filter.city;
    if (filter.state) where.state = filter.state;

    // Price range filter
    if (filter.priceMin !== undefined || filter.priceMax !== undefined) {
      where.AND = [];
      if (filter.priceMin !== undefined) {
        (where.AND as Record<string, unknown>[]).push({ priceRangeMax: { gte: filter.priceMin } });
      }
      if (filter.priceMax !== undefined) {
        (where.AND as Record<string, unknown>[]).push({ priceRangeMin: { lte: filter.priceMax } });
      }
    }

    // Search filter
    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { code: { contains: filter.search, mode: 'insensitive' } },
        { location: { contains: filter.search, mode: 'insensitive' } },
        { developerName: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    return this.findManyPaginated(where as Filter<Project>, { page, limit }, { sortBy, sortOrder }, {
      include: {
        _count: {
          select: {
            towers: true,
            properties: true,
            leads: true,
          },
        },
      },
    }) as Promise<PaginatedResult<ProjectWithRelations>>;
  }

  /**
   * Get project with towers and properties
   */
  async findByIdWithDetails(id: string): Promise<ProjectWithRelations | null> {
    try {
      return await this.model.findUnique({
        where: { id },
        include: {
          towers: {
            include: {
              _count: {
                select: { properties: true },
              },
            },
          },
          _count: {
            select: {
              towers: true,
              properties: true,
              leads: true,
            },
          },
        },
      });
    } catch (error) {
      logger.error('Error finding project with details', error as Error, { id });
      throw error;
    }
  }

  /**
   * Get project availability
   */
  async getAvailability(id: string): Promise<{
    total: number;
    available: number;
    booked: number;
    blocked: number;
    sold: number;
    reserved: number;
    byConfiguration: Array<{ configuration: string; total: number; available: number }>;
  }> {
    try {
      const properties = await this.db.property.findMany({
        where: { projectId: id },
        select: { configuration: true, status: true },
      });

      const total = properties.length;
      const available = properties.filter((p) => p.status === 'AVAILABLE').length;
      const booked = properties.filter((p) => p.status === 'BOOKED').length;
      const blocked = properties.filter((p) => p.status === 'BLOCKED').length;
      const sold = properties.filter((p) => p.status === 'SOLD').length;
      const reserved = properties.filter((p) => p.status === 'RESERVED').length;

      // Group by configuration
      const configMap = new Map<string, { total: number; available: number }>();
      for (const p of properties) {
        const config = p.configuration || 'UNKNOWN';
        if (!configMap.has(config)) {
          configMap.set(config, { total: 0, available: 0 });
        }
        const stats = configMap.get(config)!;
        stats.total++;
        if (p.status === 'AVAILABLE') stats.available++;
      }

      const byConfiguration = Array.from(configMap.entries()).map(([configuration, stats]) => ({
        configuration,
        total: stats.total,
        available: stats.available,
      }));

      return { total, available, booked, blocked, sold, reserved, byConfiguration };
    } catch (error) {
      logger.error('Error getting project availability', error as Error, { id });
      throw error;
    }
  }

  // ============================================
  // STATUS MANAGEMENT
  // ============================================

  /**
   * Update project status
   */
  async updateStatus(id: string, status: string, tx?: TransactionClient): Promise<Project> {
    const updateData: UpdateProjectDTO = { status };
    if (status === 'COMPLETED') {
      updateData.actualCompletion = new Date();
    }
    return this.update(id, updateData, tx);
  }

  // ============================================
  // STATISTICS
  // ============================================

  /**
   * Get project statistics
   */
  async getStatistics(): Promise<ProjectStatistics> {
    try {
      const [total, byStatus, byType, byCity, totalUnits, availableUnits, bookedUnits] = await Promise.all([
        this.model.count(),
        this.model.groupBy({
          by: ['status'],
          _count: true,
        }),
        this.model.groupBy({
          by: ['type'],
          _count: true,
        }),
        this.model.groupBy({
          by: ['city'],
          _count: true,
        }),
        this.model.aggregate({
          _sum: { totalUnits: true },
        }),
        this.db.property.count({ where: { status: 'AVAILABLE' } }),
        this.db.property.count({ where: { status: 'BOOKED' } }),
      ]);

      return {
        total,
        byStatus: byStatus.map((s: { status: string; _count: number }) => ({ status: s.status, count: s._count })),
        byType: byType.map((t: { type: string; _count: number }) => ({ type: t.type, count: t._count })),
        byCity: byCity.map((c: { city: string; _count: number }) => ({ city: c.city, count: c._count })),
        totalUnits: (totalUnits._sum.totalUnits as number) || 0,
        availableUnits,
        bookedUnits,
      };
    } catch (error) {
      logger.error('Error getting project statistics', error as Error);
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
      { id: { in: ids } } as Filter<Project>,
      { status } as Partial<UpdateProjectDTO>
    );
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const projectRepository = new ProjectRepository();
