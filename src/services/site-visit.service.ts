/**
 * ============================================
 * SITE VISIT SERVICE
 * ============================================
 * 
 * Purpose: Business logic layer for SiteVisit operations
 * 
 * Features:
 * - Site visit scheduling
 * - Visit tracking
 * - Feedback collection
 * - Notification triggers
 * 
 * @module services/site-visit.service
 */

import { SiteVisit } from '@prisma/client';
import { 
  siteVisitRepository, 
  SiteVisitRepository, 
  SiteVisitWithRelations, 
  CreateSiteVisitDTO, 
  UpdateSiteVisitDTO, 
  SiteVisitFilterDTO,
  SiteVisitStatistics 
} from '@/repositories/site-visit.repository';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { NotFoundError, ValidationError, BusinessRuleError, assertExists } from '@/lib/core/errors';

// ============================================
// TYPES
// ============================================

export interface CreateSiteVisitInput {
  leadId: string;
  projectId: string;
  scheduledDate: Date;
  salesPersonId?: string | null;
  accompanyingPersonId?: string | null;
  pickupRequired?: boolean;
  pickupLocation?: string | null;
  notes?: string | null;
}

export interface UpdateSiteVisitInput {
  scheduledDate?: Date;
  salesPersonId?: string | null;
  accompanyingPersonId?: string | null;
  pickupRequired?: boolean;
  pickupLocation?: string | null;
  notes?: string | null;
}

export interface CompleteSiteVisitInput {
  feedback: string;
  interested: boolean;
  interestLevel: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface SiteVisitQueryInput {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  leadId?: string;
  projectId?: string;
  salesPersonId?: string;
  status?: string | string[];
  dateFrom?: Date;
  dateTo?: Date;
}

export interface PaginatedSiteVisits {
  data: SiteVisitWithRelations[];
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
// SITE VISIT STATUSES
// ============================================

export const SITE_VISIT_STATUSES = {
  SCHEDULED: 'Scheduled',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  NO_SHOW: 'No Show',
  RESCHEDULED: 'Rescheduled',
} as const;

// ============================================
// SITE VISIT SERVICE CLASS
// ============================================

export class SiteVisitService {
  private repository: SiteVisitRepository;
  private cachePrefix = 'siteVisit';
  private cacheTTL = 300; // 5 minutes

  constructor(repository: SiteVisitRepository = siteVisitRepository) {
    this.repository = repository;
  }

  // ============================================
  // CREATE OPERATIONS
  // ============================================

  /**
   * Schedule a new site visit
   */
  async scheduleVisit(input: CreateSiteVisitInput): Promise<SiteVisit> {
    // Validate scheduled date
    if (new Date(input.scheduledDate) < new Date()) {
      throw new ValidationError('Scheduled date cannot be in the past', { scheduledDate: input.scheduledDate });
    }

    // Check if lead already has a scheduled visit for this project
    const existingVisits = await this.repository.findByLead(input.leadId);
    const conflictVisit = existingVisits.find(
      v => v.projectId === input.projectId && v.status === 'SCHEDULED'
    );
    
    if (conflictVisit) {
      throw new BusinessRuleError('Lead already has a scheduled visit for this project', { 
        leadId: input.leadId, 
        projectId: input.projectId 
      });
    }

    const visit = await this.repository.create({
      ...input,
      status: 'SCHEDULED',
      pickupRequired: input.pickupRequired ?? false,
    });

    // Emit event
    await eventBus.emit('site_visit.scheduled', {
      visitId: visit.id,
      leadId: input.leadId,
      projectId: input.projectId,
      scheduledDate: input.scheduledDate,
    });

    logger.info('Site visit scheduled', { visitId: visit.id, leadId: input.leadId });

    return visit;
  }

  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get site visit by ID
   */
  async getVisitById(id: string): Promise<SiteVisitWithRelations> {
    const cacheKey = `${this.cachePrefix}:${id}`;
    const cached = await cache.get<SiteVisitWithRelations>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const visit = await this.repository.findByIdWithRelations(id);
    assertExists(visit, 'SiteVisit', id);

    await cache.set(cacheKey, visit, this.cacheTTL);

    return visit;
  }

  /**
   * Get site visits with filtering and pagination
   */
  async getVisits(query: SiteVisitQueryInput): Promise<PaginatedSiteVisits> {
    const { page = 1, limit = 20, sortBy = 'scheduledDate', sortOrder = 'asc' } = query;

    const filter: SiteVisitFilterDTO = {
      leadId: query.leadId,
      projectId: query.projectId,
      salesPersonId: query.salesPersonId,
      status: query.status,
      dateFrom: query.dateFrom,
      dateTo: query.dateTo,
    };

    // Remove undefined values
    Object.keys(filter).forEach(key => {
      if (filter[key as keyof SiteVisitFilterDTO] === undefined) {
        delete filter[key as keyof SiteVisitFilterDTO];
      }
    });

    return this.repository.findWithFilter(filter, page, limit, sortBy, sortOrder);
  }

  /**
   * Get upcoming visits
   */
  async getUpcomingVisits(days: number = 7): Promise<SiteVisitWithRelations[]> {
    return this.repository.findUpcoming(days);
  }

  /**
   * Get today's visits
   */
  async getTodayVisits(): Promise<SiteVisitWithRelations[]> {
    return this.repository.findToday();
  }

  /**
   * Get visits requiring pickup
   */
  async getVisitsRequiringPickup(date?: Date): Promise<SiteVisit[]> {
    return this.repository.findRequiringPickup(date);
  }

  /**
   * Get visits by lead
   */
  async getVisitsByLead(leadId: string): Promise<SiteVisit[]> {
    return this.repository.findByLead(leadId);
  }

  /**
   * Get statistics
   */
  async getStatistics(projectId?: string): Promise<SiteVisitStatistics> {
    const cacheKey = `siteVisit:stats:${projectId || 'all'}`;
    
    return cache.memoize(
      cacheKey,
      () => this.repository.getStatistics(projectId),
      60 // 1 minute cache
    );
  }

  // ============================================
  // UPDATE OPERATIONS
  // ============================================

  /**
   * Update site visit
   */
  async updateVisit(id: string, input: UpdateSiteVisitInput): Promise<SiteVisit> {
    const visit = await this.repository.findById(id);
    assertExists(visit, 'SiteVisit', id);

    if (visit.status !== 'SCHEDULED') {
      throw new BusinessRuleError('Can only update scheduled visits', { visitId: id, status: visit.status });
    }

    const updated = await this.repository.update(id, input);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('site_visit.updated', {
      visitId: id,
      changes: input,
    });

    logger.info('Site visit updated', { visitId: id });

    return updated;
  }

  /**
   * Reschedule visit
   */
  async rescheduleVisit(id: string, newDate: Date): Promise<SiteVisit> {
    if (newDate < new Date()) {
      throw new ValidationError('New date cannot be in the past', { newDate });
    }

    const visit = await this.repository.reschedule(id, newDate);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('site_visit.rescheduled', {
      visitId: id,
      newDate,
    });

    logger.info('Site visit rescheduled', { visitId: id, newDate });

    return visit;
  }

  /**
   * Complete visit with feedback
   */
  async completeVisit(id: string, input: CompleteSiteVisitInput): Promise<SiteVisit> {
    const visit = await this.repository.findById(id);
    assertExists(visit, 'SiteVisit', id);

    if (visit.status !== 'SCHEDULED') {
      throw new BusinessRuleError('Can only complete scheduled visits', { visitId: id, status: visit.status });
    }

    const completed = await this.repository.complete(
      id,
      input.feedback,
      input.interested,
      input.interestLevel
    );

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('site_visit.completed', {
      visitId: id,
      feedback: input.feedback,
      interested: input.interested,
      interestLevel: input.interestLevel,
    });

    logger.info('Site visit completed', { visitId: id, interested: input.interested });

    return completed;
  }

  /**
   * Mark as no-show
   */
  async markNoShow(id: string): Promise<SiteVisit> {
    const visit = await this.repository.markNoShow(id);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('site_visit.no_show', { visitId: id });

    logger.info('Site visit marked as no-show', { visitId: id });

    return visit;
  }

  /**
   * Cancel visit
   */
  async cancelVisit(id: string, reason?: string): Promise<SiteVisit> {
    const visit = await this.repository.cancel(id, reason);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('site_visit.cancelled', { visitId: id, reason });

    logger.info('Site visit cancelled', { visitId: id, reason });

    return visit;
  }

  // ============================================
  // DELETE OPERATIONS
  // ============================================

  /**
   * Delete visit
   */
  async deleteVisit(id: string): Promise<void> {
    const visit = await this.repository.findById(id);
    assertExists(visit, 'SiteVisit', id);

    if (visit.status === 'COMPLETED') {
      throw new BusinessRuleError('Cannot delete completed visits', { visitId: id });
    }

    await this.repository.delete(id);

    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Site visit deleted', { visitId: id });
  }

  // ============================================
  // BULK OPERATIONS
  // ============================================

  /**
   * Bulk assign sales person
   */
  async bulkAssignSalesPerson(ids: string[], salesPersonId: string): Promise<number> {
    const count = await this.repository.bulkAssignSalesPerson(ids, salesPersonId);

    await Promise.all(
      ids.map(id => cache.delete(`${this.cachePrefix}:${id}`))
    );

    logger.info('Bulk assign sales person completed', { count, salesPersonId });

    return count;
  }

  /**
   * Bulk cancel
   */
  async bulkCancel(ids: string[], reason?: string): Promise<number> {
    const count = await this.repository.bulkCancel(ids, reason);

    await Promise.all(
      ids.map(id => cache.delete(`${this.cachePrefix}:${id}`))
    );

    logger.info('Bulk cancel completed', { count });

    return count;
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const siteVisitService = new SiteVisitService();
export type { 
  CreateSiteVisitInput, 
  UpdateSiteVisitInput, 
  CompleteSiteVisitInput, 
  SiteVisitQueryInput, 
  PaginatedSiteVisits 
};
