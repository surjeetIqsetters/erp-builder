/**
 * ============================================
 * LEAD REPOSITORY
 * ============================================
 * 
 * Purpose: Data access layer for Lead entity
 * 
 * Features:
 * - CRUD operations
 * - Custom queries for lead-specific operations
 * - Statistics and aggregations
 * - Bulk operations
 * 
 * @module repositories/lead.repository
 */

import { Lead, LeadActivity, LeadFollowUp, SiteVisit } from '@prisma/client';
import { BaseRepository, Filter, PaginatedResult, TransactionClient } from './base.repository';
import { logger } from '@/lib/core/logger';

// ============================================
// TYPES
// ============================================

/**
 * Lead with related entities
 */
export type LeadWithRelations = Lead & {
  project?: { id: string; name: string } | null;
  property?: { id: string; unitNumber: string } | null;
  channelPartner?: { id: string; name: string } | null;
  assignedTo?: { id: string; name: string } | null;
  activities?: LeadActivity[];
  followUps?: LeadFollowUp[];
  siteVisits?: SiteVisit[];
};

/**
 * Create lead DTO
 */
export interface CreateLeadDTO {
  name: string;
  email?: string | null;
  phone: string;
  alternatePhone?: string | null;
  source: string;
  subSource?: string | null;
  campaign?: string | null;
  propertyType?: string | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  preferredLocation?: string | null;
  preferredSize?: string | null;
  notes?: string | null;
  tags?: string[];
  projectId?: string | null;
  propertyId?: string | null;
  channelPartnerId?: string | null;
  assignedToId?: string | null;
  priority: string;
  status?: string;
  stage?: string;
}

/**
 * Update lead DTO
 */
export interface UpdateLeadDTO {
  name?: string;
  email?: string | null;
  phone?: string;
  alternatePhone?: string | null;
  source?: string;
  subSource?: string | null;
  campaign?: string | null;
  propertyType?: string | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  preferredLocation?: string | null;
  preferredSize?: string | null;
  notes?: string | null;
  tags?: string[];
  projectId?: string | null;
  propertyId?: string | null;
  channelPartnerId?: string | null;
  assignedToId?: string | null;
  priority?: string;
  status?: string;
  stage?: string;
  score?: number;
  convertedToCustomerId?: string | null;
  convertedAt?: Date | null;
}

/**
 * Lead filter DTO
 */
export interface LeadFilterDTO extends Filter<Lead> {
  search?: string;
  status?: string | string[];
  stage?: string | string[];
  priority?: string | string[];
  source?: string | string[];
  projectId?: string | string[];
  assignedToId?: string | string[];
  channelPartnerId?: string | string[];
  dateFrom?: Date;
  dateTo?: Date;
  budgetMin?: number;
  budgetMax?: number;
  hasBudget?: boolean;
  hasEmail?: boolean;
  isConverted?: boolean;
}

/**
 * Lead statistics
 */
export interface LeadStatistics {
  total: number;
  byStatus: Array<{ status: string; count: number }>;
  bySource: Array<{ source: string; count: number }>;
  byPriority: Array<{ priority: string; count: number }>;
  byStage: Array<{ stage: string; count: number }>;
  conversionRate: number;
  avgResponseTime: number;
}

/**
 * Activity DTO
 */
export interface CreateActivityDTO {
  leadId: string;
  type: string;
  description: string;
  outcome?: string;
  nextAction?: string;
  performedById?: string;
}

// ============================================
// LEAD REPOSITORY
// ============================================

/**
 * Lead Repository
 * Handles all data access operations for Lead entity
 */
export class LeadRepository extends BaseRepository<Lead, CreateLeadDTO, UpdateLeadDTO> {
  constructor() {
    super('lead');
  }

  // ============================================
  // CUSTOM QUERIES
  // ============================================

  /**
   * Find lead by email
   */
  async findByEmail(email: string): Promise<Lead | null> {
    return this.findOne({ email } as Filter<Lead>);
  }

  /**
   * Find lead by phone
   */
  async findByPhone(phone: string): Promise<Lead | null> {
    return this.findOne({ phone } as Filter<Lead>);
  }

  /**
   * Find leads by project
   */
  async findByProject(projectId: string, options?: { include?: Record<string, boolean> }): Promise<Lead[]> {
    return this.findMany({ projectId } as Filter<Lead>, options);
  }

  /**
   * Find leads assigned to user
   */
  async findByAssignee(assignedToId: string, options?: { status?: string }): Promise<Lead[]> {
    const filter: Filter<Lead> = { assignedToId };
    if (options?.status) {
      filter.status = options.status;
    }
    return this.findMany(filter);
  }

  /**
   * Find unassigned leads
   */
  async findUnassigned(): Promise<Lead[]> {
    return this.findMany({ assignedToId: null } as Filter<Lead>);
  }

  /**
   * Find leads with advanced filtering
   */
  async findWithFilter(
    filter: LeadFilterDTO,
    page: number = 1,
    limit: number = 20,
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<PaginatedResult<LeadWithRelations>> {
    const where: Record<string, unknown> = {};

    // Status filter
    if (filter.status) {
      where.status = Array.isArray(filter.status) 
        ? { in: filter.status }
        : filter.status;
    }

    // Stage filter
    if (filter.stage) {
      where.stage = Array.isArray(filter.stage)
        ? { in: filter.stage }
        : filter.stage;
    }

    // Priority filter
    if (filter.priority) {
      where.priority = Array.isArray(filter.priority)
        ? { in: filter.priority }
        : filter.priority;
    }

    // Source filter
    if (filter.source) {
      where.source = Array.isArray(filter.source)
        ? { in: filter.source }
        : filter.source;
    }

    // Project filter
    if (filter.projectId) {
      where.projectId = Array.isArray(filter.projectId)
        ? { in: filter.projectId }
        : filter.projectId;
    }

    // Assignee filter
    if (filter.assignedToId) {
      where.assignedToId = Array.isArray(filter.assignedToId)
        ? { in: filter.assignedToId }
        : filter.assignedToId;
    }

    // Channel partner filter
    if (filter.channelPartnerId) {
      where.channelPartnerId = Array.isArray(filter.channelPartnerId)
        ? { in: filter.channelPartnerId }
        : filter.channelPartnerId;
    }

    // Date range filter
    if (filter.dateFrom || filter.dateTo) {
      where.createdAt = {};
      if (filter.dateFrom) {
        (where.createdAt as Record<string, unknown>).gte = filter.dateFrom;
      }
      if (filter.dateTo) {
        (where.createdAt as Record<string, unknown>).lte = filter.dateTo;
      }
    }

    // Budget range filter
    if (filter.budgetMin !== undefined || filter.budgetMax !== undefined) {
      where.OR = [
        {
          budgetMin: filter.budgetMax !== undefined ? { lte: filter.budgetMax } : undefined,
          budgetMax: filter.budgetMin !== undefined ? { gte: filter.budgetMin } : undefined,
        },
      ].filter(Boolean);
    }

    // Has email filter
    if (filter.hasEmail === true) {
      where.email = { not: null, not: '' };
    }

    // Is converted filter
    if (filter.isConverted !== undefined) {
      where.convertedToCustomerId = filter.isConverted ? { not: null } : null;
    }

    // Search filter
    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { email: { contains: filter.search, mode: 'insensitive' } },
        { phone: { contains: filter.search } },
        { notes: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    return this.findManyPaginated(where as Filter<Lead>, { page, limit }, { sortBy, sortOrder }, {
      include: {
        project: { select: { id: true, name: true } },
        property: { select: { id: true, unitNumber: true } },
        channelPartner: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true } },
      },
    }) as Promise<PaginatedResult<LeadWithRelations>>;
  }

  /**
   * Get lead with all relations
   */
  async findByIdWithRelations(id: string): Promise<LeadWithRelations | null> {
    try {
      return await this.model.findUnique({
        where: { id },
        include: {
          project: { select: { id: true, name: true } },
          property: { select: { id: true, unitNumber: true } },
          channelPartner: { select: { id: true, name: true } },
          assignedTo: { select: { id: true, name: true } },
          activities: {
            take: 20,
            orderBy: { createdAt: 'desc' },
            include: {
              performedBy: { select: { id: true, name: true } },
            },
          },
          followUps: {
            take: 10,
            orderBy: { scheduledAt: 'asc' },
            where: { status: 'PENDING' },
          },
          siteVisits: {
            take: 10,
            orderBy: { scheduledAt: 'desc' },
            include: {
              property: { select: { id: true, unitNumber: true } },
            },
          },
        },
      });
    } catch (error) {
      logger.error('Error finding lead with relations', error as Error, { id });
      throw error;
    }
  }

  // ============================================
  // STATUS MANAGEMENT
  // ============================================

  /**
   * Update lead status
   */
  async updateStatus(
    id: string, 
    status: string, 
    stage?: string,
    tx?: TransactionClient
  ): Promise<Lead> {
    const updateData: UpdateLeadDTO = { status };
    if (stage) {
      updateData.stage = stage;
    }
    return this.update(id, updateData, tx);
  }

  /**
   * Assign lead to user
   */
  async assign(
    id: string, 
    assignedToId: string,
    tx?: TransactionClient
  ): Promise<Lead> {
    return this.update(id, { assignedToId }, tx);
  }

  /**
   * Convert lead to customer
   */
  async convert(
    id: string, 
    customerId: string,
    tx?: TransactionClient
  ): Promise<Lead> {
    return this.update(id, {
      convertedToCustomerId: customerId,
      convertedAt: new Date(),
      status: 'BOOKED',
      stage: 'BOOKED',
    }, tx);
  }

  /**
   * Mark lead as lost
   */
  async markLost(id: string, reason?: string, tx?: TransactionClient): Promise<Lead> {
    return this.update(id, {
      status: 'LOST',
      stage: 'LOST',
      notes: reason,
    }, tx);
  }

  // ============================================
  // ACTIVITIES
  // ============================================

  /**
   * Add activity to lead
   */
  async addActivity(data: CreateActivityDTO, tx?: TransactionClient): Promise<LeadActivity> {
    const client = tx || this.db;
    
    try {
      const activity = await client.leadActivity.create({
        data: {
          leadId: data.leadId,
          type: data.type,
          description: data.description,
          outcome: data.outcome,
          nextAction: data.nextAction,
          performedById: data.performedById,
        },
      });

      logger.debug('Added lead activity', { leadId: data.leadId, type: data.type });
      return activity;
    } catch (error) {
      logger.error('Error adding lead activity', error as Error, { leadId: data.leadId });
      throw error;
    }
  }

  /**
   * Get lead activities
   */
  async getActivities(leadId: string, limit: number = 20): Promise<LeadActivity[]> {
    try {
      return await this.db.leadActivity.findMany({
        where: { leadId },
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          performedBy: { select: { id: true, name: true } },
        },
      });
    } catch (error) {
      logger.error('Error getting lead activities', error as Error, { leadId });
      throw error;
    }
  }

  // ============================================
  // STATISTICS
  // ============================================

  /**
   * Get lead statistics
   */
  async getStatistics(projectId?: string): Promise<LeadStatistics> {
    try {
      const where = projectId ? { projectId } : {};

      const [total, byStatus, bySource, byPriority, byStage, converted] = await Promise.all([
        this.model.count({ where }),
        this.model.groupBy({
          by: ['status'],
          where,
          _count: true,
        }),
        this.model.groupBy({
          by: ['source'],
          where,
          _count: true,
        }),
        this.model.groupBy({
          by: ['priority'],
          where,
          _count: true,
        }),
        this.model.groupBy({
          by: ['stage'],
          where,
          _count: true,
        }),
        this.model.count({
          where: { ...where, convertedToCustomerId: { not: null } },
        }),
      ]);

      return {
        total,
        byStatus: byStatus.map((s: { status: string; _count: number }) => ({ status: s.status, count: s._count })),
        bySource: bySource.map((s: { source: string; _count: number }) => ({ source: s.source, count: s._count })),
        byPriority: byPriority.map((p: { priority: string; _count: number }) => ({ priority: p.priority, count: p._count })),
        byStage: byStage.map((s: { stage: string; _count: number }) => ({ stage: s.stage, count: s._count })),
        conversionRate: total > 0 ? (converted / total) * 100 : 0,
        avgResponseTime: 0, // Would need to calculate from activity timestamps
      };
    } catch (error) {
      logger.error('Error getting lead statistics', error as Error);
      throw error;
    }
  }

  /**
   * Get leads count by status
   */
  async countByStatus(status: string, projectId?: string): Promise<number> {
    const where: Record<string, unknown> = { status };
    if (projectId) {
      where.projectId = projectId;
    }
    return this.count(where as Filter<Lead>);
  }

  /**
   * Get hot leads (high priority, recent activity)
   */
  async getHotLeads(limit: number = 10): Promise<Lead[]> {
    try {
      return await this.model.findMany({
        where: {
          priority: 'HIGH',
          status: { notIn: ['BOOKED', 'LOST'] },
        },
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          project: { select: { id: true, name: true } },
        },
      });
    } catch (error) {
      logger.error('Error getting hot leads', error as Error);
      throw error;
    }
  }

  /**
   * Get stale leads (no activity in X days)
   */
  async getStaleLeads(days: number = 7, limit: number = 50): Promise<Lead[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    try {
      return await this.model.findMany({
        where: {
          lastContactedAt: { lt: cutoffDate },
          status: { notIn: ['BOOKED', 'LOST'] },
        },
        take: limit,
        orderBy: { lastContactedAt: 'asc' },
      });
    } catch (error) {
      logger.error('Error getting stale leads', error as Error, { days });
      throw error;
    }
  }

  // ============================================
  // BULK OPERATIONS
  // ============================================

  /**
   * Bulk assign leads
   */
  async bulkAssign(leadIds: string[], assignedToId: string): Promise<number> {
    return this.updateMany(
      { id: { in: leadIds } } as Filter<Lead>,
      { assignedToId } as Partial<UpdateLeadDTO>
    );
  }

  /**
   * Bulk update status
   */
  async bulkUpdateStatus(leadIds: string[], status: string): Promise<number> {
    return this.updateMany(
      { id: { in: leadIds } } as Filter<Lead>,
      { status } as Partial<UpdateLeadDTO>
    );
  }

  /**
   * Bulk add tags
   */
  async bulkAddTags(leadIds: string[], tags: string[]): Promise<number> {
    // This would require a more complex query
    // For now, we'll iterate (not ideal for production)
    let count = 0;
    for (const id of leadIds) {
      const lead = await this.findById(id);
      if (lead) {
        const existingTags = (lead as { tags?: string[] }).tags || [];
        const newTags = [...new Set([...existingTags, ...tags])];
        await this.update(id, { tags: newTags } as UpdateLeadDTO);
        count++;
      }
    }
    return count;
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const leadRepository = new LeadRepository();
