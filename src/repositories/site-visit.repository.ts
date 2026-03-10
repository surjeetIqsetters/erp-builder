/**
 * ============================================
 * SITE VISIT REPOSITORY
 * ============================================
 * 
 * Purpose: Data access layer for SiteVisit entity
 * 
 * Features:
 * - CRUD operations for site visits
 * - Scheduling and rescheduling
 * - Visit tracking and feedback
 * - Statistics and aggregations
 * 
 * @module repositories/site-visit.repository
 */

import { SiteVisit } from '@prisma/client';
import { BaseRepository, Filter, PaginatedResult, TransactionClient } from './base.repository';
import { logger } from '@/lib/core/logger';

// ============================================
// TYPES
// ============================================

/**
 * Site visit with related entities
 */
export type SiteVisitWithRelations = SiteVisit & {
  lead: { id: string; name: string; phone: string };
  project: { id: string; name: string; location: string };
  salesPerson?: { id: string; name: string } | null;
  accompanyingPerson?: { id: string; name: string } | null;
};

/**
 * Create site visit DTO
 */
export interface CreateSiteVisitDTO {
  leadId: string;
  projectId: string;
  scheduledDate: Date;
  status?: string;
  salesPersonId?: string | null;
  accompanyingPersonId?: string | null;
  pickupRequired?: boolean;
  pickupLocation?: string | null;
  notes?: string | null;
}

/**
 * Update site visit DTO
 */
export interface UpdateSiteVisitDTO {
  scheduledDate?: Date;
  actualDate?: Date | null;
  status?: string;
  salesPersonId?: string | null;
  accompanyingPersonId?: string | null;
  pickupRequired?: boolean;
  pickupLocation?: string | null;
  feedback?: string | null;
  interested?: boolean | null;
  interestLevel?: string | null;
  notes?: string | null;
}

/**
 * Site visit filter DTO
 */
export interface SiteVisitFilterDTO extends Filter<SiteVisit> {
  leadId?: string;
  projectId?: string;
  salesPersonId?: string;
  status?: string | string[];
  dateFrom?: Date;
  dateTo?: Date;
  interestLevel?: string;
}

/**
 * Site visit statistics
 */
export interface SiteVisitStatistics {
  total: number;
  byStatus: Array<{ status: string; count: number }>;
  byInterestLevel: Array<{ interestLevel: string; count: number }>;
  upcomingCount: number;
  completedToday: number;
  conversionRate: number;
  noShowRate: number;
}

// ============================================
// SITE VISIT REPOSITORY
// ============================================

/**
 * Site Visit Repository
 * Handles all data access operations for SiteVisit entity
 */
export class SiteVisitRepository extends BaseRepository<SiteVisit, CreateSiteVisitDTO, UpdateSiteVisitDTO> {
  constructor() {
    super('siteVisit');
  }

  // ============================================
  // CUSTOM QUERIES
  // ============================================

  /**
   * Find site visits by lead
   */
  async findByLead(leadId: string): Promise<SiteVisit[]> {
    return this.findMany({ leadId } as Filter<SiteVisit>);
  }

  /**
   * Find site visits by project
   */
  async findByProject(projectId: string): Promise<SiteVisit[]> {
    return this.findMany({ projectId } as Filter<SiteVisit>);
  }

  /**
   * Find site visits by sales person
   */
  async findBySalesPerson(salesPersonId: string): Promise<SiteVisit[]> {
    return this.findMany({ salesPersonId } as Filter<SiteVisit>);
  }

  /**
   * Find upcoming site visits
   */
  async findUpcoming(days: number = 7, limit: number = 50): Promise<SiteVisitWithRelations[]> {
    const now = new Date();
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + days);

    try {
      return await this.model.findMany({
        where: {
          scheduledDate: { gte: now, lte: futureDate },
          status: 'SCHEDULED',
        },
        take: limit,
        orderBy: { scheduledDate: 'asc' },
        include: {
          lead: { select: { id: true, name: true, phone: true } },
          project: { select: { id: true, name: true, location: true } },
          salesPerson: { select: { id: true, name: true } },
          accompanyingPerson: { select: { id: true, name: true } },
        },
      });
    } catch (error) {
      logger.error('Error finding upcoming site visits', error as Error);
      throw error;
    }
  }

  /**
   * Find today's site visits
   */
  async findToday(): Promise<SiteVisitWithRelations[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    try {
      return await this.model.findMany({
        where: {
          scheduledDate: { gte: today, lt: tomorrow },
        },
        orderBy: { scheduledDate: 'asc' },
        include: {
          lead: { select: { id: true, name: true, phone: true } },
          project: { select: { id: true, name: true, location: true } },
          salesPerson: { select: { id: true, name: true } },
        },
      });
    } catch (error) {
      logger.error('Error finding today site visits', error as Error);
      throw error;
    }
  }

  /**
   * Find site visits requiring pickup
   */
  async findRequiringPickup(date?: Date): Promise<SiteVisit[]> {
    const where: Record<string, unknown> = {
      pickupRequired: true,
      status: 'SCHEDULED',
    };

    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(startOfDay);
      endOfDay.setDate(endOfDay.getDate() + 1);
      where.scheduledDate = { gte: startOfDay, lt: endOfDay };
    }

    return this.findMany(where as Filter<SiteVisit>);
  }

  /**
   * Find site visits with advanced filtering
   */
  async findWithFilter(
    filter: SiteVisitFilterDTO,
    page: number = 1,
    limit: number = 20,
    sortBy: string = 'scheduledDate',
    sortOrder: 'asc' | 'desc' = 'asc'
  ): Promise<PaginatedResult<SiteVisitWithRelations>> {
    const where: Record<string, unknown> = {};

    // Entity filters
    if (filter.leadId) where.leadId = filter.leadId;
    if (filter.projectId) where.projectId = filter.projectId;
    if (filter.salesPersonId) where.salesPersonId = filter.salesPersonId;

    // Status filter
    if (filter.status) {
      where.status = Array.isArray(filter.status) ? { in: filter.status } : filter.status;
    }

    // Interest level filter
    if (filter.interestLevel) where.interestLevel = filter.interestLevel;

    // Date range filter
    if (filter.dateFrom || filter.dateTo) {
      where.scheduledDate = {};
      if (filter.dateFrom) (where.scheduledDate as Record<string, unknown>).gte = filter.dateFrom;
      if (filter.dateTo) (where.scheduledDate as Record<string, unknown>).lte = filter.dateTo;
    }

    return this.findManyPaginated(where as Filter<SiteVisit>, { page, limit }, { sortBy, sortOrder }, {
      include: {
        lead: { select: { id: true, name: true, phone: true } },
        project: { select: { id: true, name: true, location: true } },
        salesPerson: { select: { id: true, name: true } },
        accompanyingPerson: { select: { id: true, name: true } },
      },
    }) as Promise<PaginatedResult<SiteVisitWithRelations>>;
  }

  /**
   * Get site visit with relations
   */
  async findByIdWithRelations(id: string): Promise<SiteVisitWithRelations | null> {
    try {
      return await this.model.findUnique({
        where: { id },
        include: {
          lead: { select: { id: true, name: true, phone: true } },
          project: { select: { id: true, name: true, location: true } },
          salesPerson: { select: { id: true, name: true } },
          accompanyingPerson: { select: { id: true, name: true } },
        },
      });
    } catch (error) {
      logger.error('Error finding site visit with relations', error as Error, { id });
      throw error;
    }
  }

  // ============================================
  // STATUS MANAGEMENT
  // ============================================

  /**
   * Mark site visit as completed
   */
  async complete(
    id: string,
    feedback: string,
    interested: boolean,
    interestLevel: string,
    tx?: TransactionClient
  ): Promise<SiteVisit> {
    return this.update(id, {
      status: 'COMPLETED',
      actualDate: new Date(),
      feedback,
      interested,
      interestLevel,
    }, tx);
  }

  /**
   * Mark site visit as no-show
   */
  async markNoShow(id: string, tx?: TransactionClient): Promise<SiteVisit> {
    return this.update(id, { status: 'NO_SHOW' }, tx);
  }

  /**
   * Cancel site visit
   */
  async cancel(id: string, reason?: string, tx?: TransactionClient): Promise<SiteVisit> {
    return this.update(id, {
      status: 'CANCELLED',
      notes: reason,
    }, tx);
  }

  /**
   * Reschedule site visit
   */
  async reschedule(id: string, newDate: Date, tx?: TransactionClient): Promise<SiteVisit> {
    return this.update(id, {
      scheduledDate: newDate,
      status: 'SCHEDULED',
    }, tx);
  }

  // ============================================
  // STATISTICS
  // ============================================

  /**
   * Get site visit statistics
   */
  async getStatistics(projectId?: string): Promise<SiteVisitStatistics> {
    try {
      const where = projectId ? { projectId } : {};
      const now = new Date();
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const [total, byStatus, byInterestLevel, upcomingCount, completedToday, completed, noShows] = await Promise.all([
        this.model.count({ where }),
        this.model.groupBy({
          by: ['status'],
          where,
          _count: true,
        }),
        this.model.groupBy({
          by: ['interestLevel'],
          where: { ...where, interestLevel: { not: null } },
          _count: true,
        }),
        this.model.count({
          where: { ...where, scheduledDate: { gte: now }, status: 'SCHEDULED' },
        }),
        this.model.count({
          where: {
            ...where,
            scheduledDate: { gte: today, lt: tomorrow },
            status: 'COMPLETED',
          },
        }),
        this.model.count({
          where: { ...where, status: 'COMPLETED', interested: true },
        }),
        this.model.count({
          where: { ...where, status: 'NO_SHOW' },
        }),
      ]);

      const totalCompleted = byStatus.find((s: { status: string }) => s.status === 'COMPLETED')?._count || 0;

      return {
        total,
        byStatus: byStatus.map((s: { status: string; _count: number }) => ({ status: s.status, count: s._count })),
        byInterestLevel: byInterestLevel.map((i: { interestLevel: string | null; _count: number }) => ({
          interestLevel: i.interestLevel || 'UNKNOWN',
          count: i._count,
        })),
        upcomingCount,
        completedToday,
        conversionRate: totalCompleted > 0 ? (completed / totalCompleted) * 100 : 0,
        noShowRate: total > 0 ? (noShows / total) * 100 : 0,
      };
    } catch (error) {
      logger.error('Error getting site visit statistics', error as Error);
      throw error;
    }
  }

  // ============================================
  // BULK OPERATIONS
  // ============================================

  /**
   * Bulk assign sales person
   */
  async bulkAssignSalesPerson(ids: string[], salesPersonId: string): Promise<number> {
    return this.updateMany(
      { id: { in: ids } } as Filter<SiteVisit>,
      { salesPersonId } as Partial<UpdateSiteVisitDTO>
    );
  }

  /**
   * Bulk cancel
   */
  async bulkCancel(ids: string[], reason?: string): Promise<number> {
    return this.updateMany(
      { id: { in: ids } } as Filter<SiteVisit>,
      { status: 'CANCELLED', notes: reason } as Partial<UpdateSiteVisitDTO>
    );
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const siteVisitRepository = new SiteVisitRepository();
