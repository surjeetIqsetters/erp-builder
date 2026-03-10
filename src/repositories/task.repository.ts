/**
 * ============================================
 * TASK REPOSITORY
 * ============================================
 * 
 * Purpose: Data access layer for Task entity
 * 
 * Features:
 * - CRUD operations for tasks
 * - Task assignment and tracking
 * - Task filtering and search
 * - Statistics and aggregations
 * 
 * @module repositories/task.repository
 */

import { Task } from '@prisma/client';
import { BaseRepository, Filter, PaginatedResult, TransactionClient } from './base.repository';
import { logger } from '@/lib/core/logger';

// ============================================
// TYPES
// ============================================

/**
 * Task with related entities
 */
export type TaskWithRelations = Task & {
  assignedTo?: { id: string; name: string } | null;
  assignedBy?: { id: string; name: string } | null;
};

/**
 * Create task DTO
 */
export interface CreateTaskDTO {
  title: string;
  description?: string | null;
  type: string;
  priority: string;
  status?: string;
  assignedToId?: string | null;
  assignedById?: string | null;
  projectId?: string | null;
  bookingId?: string | null;
  leadId?: string | null;
  customerId?: string | null;
  dueDate?: Date | null;
  startDate?: Date | null;
  completedAt?: Date | null;
  estimatedHours?: number | null;
  actualHours?: number | null;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * Update task DTO
 */
export interface UpdateTaskDTO {
  title?: string;
  description?: string | null;
  type?: string;
  priority?: string;
  status?: string;
  assignedToId?: string | null;
  dueDate?: Date | null;
  startDate?: Date | null;
  completedAt?: Date | null;
  estimatedHours?: number | null;
  actualHours?: number | null;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * Task filter DTO
 */
export interface TaskFilterDTO extends Filter<Task> {
  search?: string;
  type?: string | string[];
  priority?: string | string[];
  status?: string | string[];
  assignedToId?: string | string[];
  assignedById?: string;
  projectId?: string;
  bookingId?: string;
  leadId?: string;
  customerId?: string;
  dueDateFrom?: Date;
  dueDateTo?: Date;
  isOverdue?: boolean;
}

/**
 * Task statistics
 */
export interface TaskStatistics {
  total: number;
  byStatus: Array<{ status: string; count: number }>;
  byPriority: Array<{ priority: string; count: number }>;
  byType: Array<{ type: string; count: number }>;
  overdueCount: number;
  completedThisWeek: number;
  completionRate: number;
}

// ============================================
// TASK REPOSITORY
// ============================================

/**
 * Task Repository
 * Handles all data access operations for Task entity
 */
export class TaskRepository extends BaseRepository<Task, CreateTaskDTO, UpdateTaskDTO> {
  constructor() {
    super('task');
  }

  // ============================================
  // CUSTOM QUERIES
  // ============================================

  /**
   * Find tasks by assignee
   */
  async findByAssignee(assignedToId: string, status?: string): Promise<Task[]> {
    const filter: Filter<Task> = { assignedToId };
    if (status) filter.status = status;
    return this.findMany(filter);
  }

  /**
   * Find tasks by project
   */
  async findByProject(projectId: string): Promise<Task[]> {
    return this.findMany({ projectId } as Filter<Task>);
  }

  /**
   * Find tasks by booking
   */
  async findByBooking(bookingId: string): Promise<Task[]> {
    return this.findMany({ bookingId } as Filter<Task>);
  }

  /**
   * Find tasks by lead
   */
  async findByLead(leadId: string): Promise<Task[]> {
    return this.findMany({ leadId } as Filter<Task>);
  }

  /**
   * Find overdue tasks
   */
  async findOverdue(limit: number = 50): Promise<Task[]> {
    try {
      return await this.model.findMany({
        where: {
          dueDate: { lt: new Date() },
          status: { notIn: ['COMPLETED', 'CANCELLED'] },
        },
        take: limit,
        orderBy: { dueDate: 'asc' },
        include: {
          assignedTo: { select: { id: true, name: true } },
        },
      });
    } catch (error) {
      logger.error('Error finding overdue tasks', error as Error);
      throw error;
    }
  }

  /**
   * Find tasks due today
   */
  async findDueToday(): Promise<Task[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    try {
      return await this.model.findMany({
        where: {
          dueDate: { gte: today, lt: tomorrow },
          status: { notIn: ['COMPLETED', 'CANCELLED'] },
        },
        orderBy: { dueDate: 'asc' },
      });
    } catch (error) {
      logger.error('Error finding tasks due today', error as Error);
      throw error;
    }
  }

  /**
   * Find tasks due this week
   */
  async findDueThisWeek(): Promise<Task[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);

    try {
      return await this.model.findMany({
        where: {
          dueDate: { gte: today, lt: nextWeek },
          status: { notIn: ['COMPLETED', 'CANCELLED'] },
        },
        orderBy: { dueDate: 'asc' },
      });
    } catch (error) {
      logger.error('Error finding tasks due this week', error as Error);
      throw error;
    }
  }

  /**
   * Find tasks with advanced filtering
   */
  async findWithFilter(
    filter: TaskFilterDTO,
    page: number = 1,
    limit: number = 20,
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<PaginatedResult<TaskWithRelations>> {
    const where: Record<string, unknown> = {};

    // Type filter
    if (filter.type) {
      where.type = Array.isArray(filter.type) ? { in: filter.type } : filter.type;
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

    // Related entity filters
    if (filter.assignedById) where.assignedById = filter.assignedById;
    if (filter.projectId) where.projectId = filter.projectId;
    if (filter.bookingId) where.bookingId = filter.bookingId;
    if (filter.leadId) where.leadId = filter.leadId;
    if (filter.customerId) where.customerId = filter.customerId;

    // Due date range filter
    if (filter.dueDateFrom || filter.dueDateTo) {
      where.dueDate = {};
      if (filter.dueDateFrom) (where.dueDate as Record<string, unknown>).gte = filter.dueDateFrom;
      if (filter.dueDateTo) (where.dueDate as Record<string, unknown>).lte = filter.dueDateTo;
    }

    // Overdue filter
    if (filter.isOverdue === true) {
      where.dueDate = { lt: new Date() };
      where.status = { notIn: ['COMPLETED', 'CANCELLED'] };
    }

    // Search filter
    if (filter.search) {
      where.OR = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    return this.findManyPaginated(where as Filter<Task>, { page, limit }, { sortBy, sortOrder }, {
      include: {
        assignedTo: { select: { id: true, name: true } },
        assignedBy: { select: { id: true, name: true } },
      },
    }) as Promise<PaginatedResult<TaskWithRelations>>;
  }

  /**
   * Get task with relations
   */
  async findByIdWithRelations(id: string): Promise<TaskWithRelations | null> {
    try {
      return await this.model.findUnique({
        where: { id },
        include: {
          assignedTo: { select: { id: true, name: true } },
          assignedBy: { select: { id: true, name: true } },
        },
      });
    } catch (error) {
      logger.error('Error finding task with relations', error as Error, { id });
      throw error;
    }
  }

  // ============================================
  // STATUS MANAGEMENT
  // ============================================

  /**
   * Update task status
   */
  async updateStatus(id: string, status: string, tx?: TransactionClient): Promise<Task> {
    const updateData: UpdateTaskDTO = { status };
    if (status === 'COMPLETED') {
      updateData.completedAt = new Date();
    }
    return this.update(id, updateData, tx);
  }

  /**
   * Assign task to user
   */
  async assign(id: string, assignedToId: string, assignedById?: string, tx?: TransactionClient): Promise<Task> {
    const updateData: UpdateTaskDTO = { assignedToId };
    if (assignedById) updateData.assignedById = assignedById;
    return this.update(id, updateData, tx);
  }

  /**
   * Mark task as complete
   */
  async complete(id: string, actualHours?: number, tx?: TransactionClient): Promise<Task> {
    const updateData: UpdateTaskDTO = {
      status: 'COMPLETED',
      completedAt: new Date(),
    };
    if (actualHours) updateData.actualHours = actualHours;
    return this.update(id, updateData, tx);
  }

  /**
   * Reopen task
   */
  async reopen(id: string, tx?: TransactionClient): Promise<Task> {
    return this.update(id, { status: 'REOPENED', completedAt: null }, tx);
  }

  // ============================================
  // STATISTICS
  // ============================================

  /**
   * Get task statistics
   */
  async getStatistics(assignedToId?: string): Promise<TaskStatistics> {
    try {
      const where = assignedToId ? { assignedToId } : {};

      const [total, byStatus, byPriority, byType, overdueCount, completedThisWeek] = await Promise.all([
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
          by: ['type'],
          where,
          _count: true,
        }),
        this.model.count({
          where: {
            ...where,
            dueDate: { lt: new Date() },
            status: { notIn: ['COMPLETED', 'CANCELLED'] },
          },
        }),
        this.model.count({
          where: {
            ...where,
            status: 'COMPLETED',
            completedAt: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            },
          },
        }),
      ]);

      const completed = byStatus.find((s: { status: string }) => s.status === 'COMPLETED')?._count || 0;

      return {
        total,
        byStatus: byStatus.map((s: { status: string; _count: number }) => ({ status: s.status, count: s._count })),
        byPriority: byPriority.map((p: { priority: string; _count: number }) => ({ priority: p.priority, count: p._count })),
        byType: byType.map((t: { type: string; _count: number }) => ({ type: t.type, count: t._count })),
        overdueCount,
        completedThisWeek,
        completionRate: total > 0 ? (completed / total) * 100 : 0,
      };
    } catch (error) {
      logger.error('Error getting task statistics', error as Error);
      throw error;
    }
  }

  /**
   * Get workload by user
   */
  async getWorkloadByUser(): Promise<Array<{ userId: string; userName: string; taskCount: number; overdueCount: number }>> {
    try {
      const result = await this.model.groupBy({
        by: ['assignedToId'],
        where: { status: { notIn: ['COMPLETED', 'CANCELLED'] } },
        _count: true,
      });

      return result.map((r: { assignedToId: string | null; _count: number }) => ({
        userId: r.assignedToId || '',
        userName: '',
        taskCount: r._count,
        overdueCount: 0,
      }));
    } catch (error) {
      logger.error('Error getting workload by user', error as Error);
      throw error;
    }
  }

  // ============================================
  // BULK OPERATIONS
  // ============================================

  /**
   * Bulk assign tasks
   */
  async bulkAssign(ids: string[], assignedToId: string): Promise<number> {
    return this.updateMany(
      { id: { in: ids } } as Filter<Task>,
      { assignedToId } as Partial<UpdateTaskDTO>
    );
  }

  /**
   * Bulk update status
   */
  async bulkUpdateStatus(ids: string[], status: string): Promise<number> {
    const updateData: Partial<UpdateTaskDTO> = { status };
    if (status === 'COMPLETED') {
      (updateData as Record<string, unknown>).completedAt = new Date();
    }
    return this.updateMany({ id: { in: ids } } as Filter<Task>, updateData);
  }

  /**
   * Bulk update priority
   */
  async bulkUpdatePriority(ids: string[], priority: string): Promise<number> {
    return this.updateMany(
      { id: { in: ids } } as Filter<Task>,
      { priority } as Partial<UpdateTaskDTO>
    );
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const taskRepository = new TaskRepository();
