/**
 * ============================================
 * SUPPORT TICKET REPOSITORY
 * ============================================
 * 
 * Purpose: Data access layer for SupportTicket entity
 * 
 * Features:
 * - CRUD operations for support tickets
 * - Ticket assignment and escalation
 * - SLA tracking
 * - Statistics and aggregations
 * 
 * @module repositories/support-ticket.repository
 */

import { SupportTicket } from '@prisma/client';
import { BaseRepository, Filter, PaginatedResult, TransactionClient } from './base.repository';
import { logger } from '@/lib/core/logger';

// ============================================
// TYPES
// ============================================

/**
 * Support ticket with related entities
 */
export type SupportTicketWithRelations = SupportTicket & {
  customer?: { id: string; name: string; phone: string } | null;
  assignedTo?: { id: string; name: string } | null;
  booking?: { id: string; bookingNumber: string } | null;
  project?: { id: string; name: string } | null;
};

/**
 * Create support ticket DTO
 */
export interface CreateSupportTicketDTO {
  ticketNumber: string;
  customerId?: string | null;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status?: string;
  source: string;
  assignedToId?: string | null;
  bookingId?: string | null;
  projectId?: string | null;
  dueDate?: Date | null;
  tags?: string[];
}

/**
 * Update support ticket DTO
 */
export interface UpdateSupportTicketDTO {
  subject?: string;
  description?: string;
  category?: string;
  priority?: string;
  status?: string;
  assignedToId?: string | null;
  dueDate?: Date | null;
  resolution?: string | null;
  resolvedAt?: Date | null;
  resolvedById?: string | null;
  closedAt?: Date | null;
  closedById?: string | null;
  satisfactionRating?: number | null;
  satisfactionFeedback?: string | null;
  tags?: string[];
}

/**
 * Support ticket filter DTO
 */
export interface SupportTicketFilterDTO extends Filter<SupportTicket> {
  search?: string;
  category?: string | string[];
  priority?: string | string[];
  status?: string | string[];
  assignedToId?: string | string[];
  customerId?: string;
  projectId?: string;
  bookingId?: string;
  source?: string;
  dateFrom?: Date;
  dateTo?: Date;
  isOverdue?: boolean;
}

/**
 * Support ticket statistics
 */
export interface SupportTicketStatistics {
  total: number;
  byStatus: Array<{ status: string; count: number }>;
  byPriority: Array<{ priority: string; count: number }>;
  byCategory: Array<{ category: string; count: number }>;
  openCount: number;
  resolvedToday: number;
  avgResolutionTime: number;
  satisfactionAvg: number;
}

// ============================================
// SUPPORT TICKET REPOSITORY
// ============================================

/**
 * Support Ticket Repository
 * Handles all data access operations for SupportTicket entity
 */
export class SupportTicketRepository extends BaseRepository<SupportTicket, CreateSupportTicketDTO, UpdateSupportTicketDTO> {
  constructor() {
    super('supportTicket');
  }

  // ============================================
  // CUSTOM QUERIES
  // ============================================

  /**
   * Find tickets by customer
   */
  async findByCustomer(customerId: string): Promise<SupportTicket[]> {
    return this.findMany({ customerId } as Filter<SupportTicket>);
  }

  /**
   * Find tickets by assignee
   */
  async findByAssignee(assignedToId: string, status?: string): Promise<SupportTicket[]> {
    const filter: Filter<SupportTicket> = { assignedToId };
    if (status) filter.status = status;
    return this.findMany(filter);
  }

  /**
   * Find open tickets
   */
  async findOpen(): Promise<SupportTicket[]> {
    return this.findMany({
      status: { in: ['OPEN', 'IN_PROGRESS', 'PENDING'] },
    } as Filter<SupportTicket>);
  }

  /**
   * Find overdue tickets
   */
  async findOverdue(limit: number = 50): Promise<SupportTicketWithRelations[]> {
    try {
      return await this.model.findMany({
        where: {
          dueDate: { lt: new Date() },
          status: { in: ['OPEN', 'IN_PROGRESS', 'PENDING'] },
        },
        take: limit,
        orderBy: { dueDate: 'asc' },
        include: {
          customer: { select: { id: true, name: true, phone: true } },
          assignedTo: { select: { id: true, name: true } },
        },
      });
    } catch (error) {
      logger.error('Error finding overdue tickets', error as Error);
      throw error;
    }
  }

  /**
   * Find tickets with advanced filtering
   */
  async findWithFilter(
    filter: SupportTicketFilterDTO,
    page: number = 1,
    limit: number = 20,
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<PaginatedResult<SupportTicketWithRelations>> {
    const where: Record<string, unknown> = {};

    // Category filter
    if (filter.category) {
      where.category = Array.isArray(filter.category) ? { in: filter.category } : filter.category;
    }

    // Priority filter
    if (filter.priority) {
      where.priority = Array.isArray(filter.priority) ? { in: filter.priority } : filter.priority;
    }

    // Status filter
    if (filter.status) {
      where.status = Array.isArray(filter.status) ? { in: filter.status } : filter.status;
    }

    // Assignee filter
    if (filter.assignedToId) {
      where.assignedToId = Array.isArray(filter.assignedToId)
        ? { in: filter.assignedToId }
        : filter.assignedToId;
    }

    // Entity filters
    if (filter.customerId) where.customerId = filter.customerId;
    if (filter.projectId) where.projectId = filter.projectId;
    if (filter.bookingId) where.bookingId = filter.bookingId;
    if (filter.source) where.source = filter.source;

    // Date range filter
    if (filter.dateFrom || filter.dateTo) {
      where.createdAt = {};
      if (filter.dateFrom) (where.createdAt as Record<string, unknown>).gte = filter.dateFrom;
      if (filter.dateTo) (where.createdAt as Record<string, unknown>).lte = filter.dateTo;
    }

    // Overdue filter
    if (filter.isOverdue === true) {
      where.dueDate = { lt: new Date() };
      where.status = { in: ['OPEN', 'IN_PROGRESS', 'PENDING'] };
    }

    // Search filter
    if (filter.search) {
      where.OR = [
        { ticketNumber: { contains: filter.search, mode: 'insensitive' } },
        { subject: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    return this.findManyPaginated(where as Filter<SupportTicket>, { page, limit }, { sortBy, sortOrder }, {
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        assignedTo: { select: { id: true, name: true } },
        booking: { select: { id: true, bookingNumber: true } },
        project: { select: { id: true, name: true } },
      },
    }) as Promise<PaginatedResult<SupportTicketWithRelations>>;
  }

  /**
   * Get ticket with relations
   */
  async findByIdWithRelations(id: string): Promise<SupportTicketWithRelations | null> {
    try {
      return await this.model.findUnique({
        where: { id },
        include: {
          customer: { select: { id: true, name: true, phone: true } },
          assignedTo: { select: { id: true, name: true } },
          booking: { select: { id: true, bookingNumber: true } },
          project: { select: { id: true, name: true } },
        },
      });
    } catch (error) {
      logger.error('Error finding ticket with relations', error as Error, { id });
      throw error;
    }
  }

  // ============================================
  // STATUS MANAGEMENT
  // ============================================

  /**
   * Update ticket status
   */
  async updateStatus(id: string, status: string, tx?: TransactionClient): Promise<SupportTicket> {
    const updateData: UpdateSupportTicketDTO = { status };
    return this.update(id, updateData, tx);
  }

  /**
   * Assign ticket
   */
  async assign(id: string, assignedToId: string, tx?: TransactionClient): Promise<SupportTicket> {
    return this.update(id, { assignedToId }, tx);
  }

  /**
   * Resolve ticket
   */
  async resolve(id: string, resolution: string, resolvedById: string, tx?: TransactionClient): Promise<SupportTicket> {
    return this.update(id, {
      status: 'RESOLVED',
      resolution,
      resolvedAt: new Date(),
      resolvedById,
    }, tx);
  }

  /**
   * Close ticket
   */
  async close(id: string, closedById: string, satisfactionRating?: number, tx?: TransactionClient): Promise<SupportTicket> {
    const updateData: UpdateSupportTicketDTO = {
      status: 'CLOSED',
      closedAt: new Date(),
      closedById,
    };
    if (satisfactionRating !== undefined) {
      updateData.satisfactionRating = satisfactionRating;
    }
    return this.update(id, updateData, tx);
  }

  /**
   * Reopen ticket
   */
  async reopen(id: string, reason?: string, tx?: TransactionClient): Promise<SupportTicket> {
    return this.update(id, {
      status: 'REOPENED',
      resolution: null,
      resolvedAt: null,
    }, tx);
  }

  // ============================================
  // STATISTICS
  // ============================================

  /**
   * Get ticket statistics
   */
  async getStatistics(assignedToId?: string): Promise<SupportTicketStatistics> {
    try {
      const where = assignedToId ? { assignedToId } : {};
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [total, byStatus, byPriority, byCategory, openCount, resolvedToday, resolvedTickets] = await Promise.all([
        this.model.count({ where }),
        this.model.groupBy({
          by: ['status'],
          where,
          _count: true,
        }),
        this.model.groupBy({
          by: ['priority'],
          where,
          _count: true,
        }),
        this.model.groupBy({
          by: ['category'],
          where,
          _count: true,
        }),
        this.model.count({
          where: { ...where, status: { in: ['OPEN', 'IN_PROGRESS', 'PENDING'] } },
        }),
        this.model.count({
          where: {
            ...where,
            status: 'RESOLVED',
            resolvedAt: { gte: today },
          },
        }),
        this.model.findMany({
          where: { ...where, status: 'RESOLVED', resolvedAt: { not: null }, createdAt: { not: null } },
          select: { createdAt: true, resolvedAt: true },
        }),
      ]);

      // Calculate average resolution time in hours
      let totalResolutionTime = 0;
      let resolutionCount = 0;
      for (const ticket of resolvedTickets) {
        if (ticket.resolvedAt && ticket.createdAt) {
          const diff = new Date(ticket.resolvedAt).getTime() - new Date(ticket.createdAt).getTime();
          totalResolutionTime += diff / (1000 * 60 * 60); // Convert to hours
          resolutionCount++;
        }
      }

      return {
        total,
        byStatus: byStatus.map((s: { status: string; _count: number }) => ({ status: s.status, count: s._count })),
        byPriority: byPriority.map((p: { priority: string; _count: number }) => ({ priority: p.priority, count: p._count })),
        byCategory: byCategory.map((c: { category: string; _count: number }) => ({ category: c.category, count: c._count })),
        openCount,
        resolvedToday,
        avgResolutionTime: resolutionCount > 0 ? totalResolutionTime / resolutionCount : 0,
        satisfactionAvg: 0, // Would need to calculate from ratings
      };
    } catch (error) {
      logger.error('Error getting ticket statistics', error as Error);
      throw error;
    }
  }

  // ============================================
  // BULK OPERATIONS
  // ============================================

  /**
   * Bulk assign tickets
   */
  async bulkAssign(ids: string[], assignedToId: string): Promise<number> {
    return this.updateMany(
      { id: { in: ids } } as Filter<SupportTicket>,
      { assignedToId } as Partial<UpdateSupportTicketDTO>
    );
  }

  /**
   * Bulk update status
   */
  async bulkUpdateStatus(ids: string[], status: string): Promise<number> {
    return this.updateMany(
      { id: { in: ids } } as Filter<SupportTicket>,
      { status } as Partial<UpdateSupportTicketDTO>
    );
  }

  /**
   * Bulk update priority
   */
  async bulkUpdatePriority(ids: string[], priority: string): Promise<number> {
    return this.updateMany(
      { id: { in: ids } } as Filter<SupportTicket>,
      { priority } as Partial<UpdateSupportTicketDTO>
    );
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const supportTicketRepository = new SupportTicketRepository();
