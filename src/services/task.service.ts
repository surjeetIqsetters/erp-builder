/**
 * ============================================
 * TASK SERVICE
 * ============================================
 * 
 * Purpose: Business logic layer for Task operations
 * 
 * Features:
 * - Task lifecycle management
 * - Assignment and tracking
 * - Due date management
 * - Notification triggers
 * 
 * @module services/task.service
 */

import { Task } from '@prisma/client';
import { 
  taskRepository, 
  TaskRepository, 
  TaskWithRelations, 
  CreateTaskDTO, 
  UpdateTaskDTO, 
  TaskFilterDTO,
  TaskStatistics 
} from '@/repositories/task.repository';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { NotFoundError, ValidationError, BusinessRuleError, assertExists } from '@/lib/core/errors';

// ============================================
// TYPES
// ============================================

export interface CreateTaskInput {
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
  estimatedHours?: number | null;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  type?: string;
  priority?: string;
  status?: string;
  assignedToId?: string | null;
  dueDate?: Date | null;
  estimatedHours?: number | null;
  actualHours?: number | null;
  tags?: string[];
}

export interface TaskQueryInput {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  type?: string | string[];
  priority?: string | string[];
  status?: string | string[];
  assignedToId?: string | string[];
  projectId?: string;
  bookingId?: string;
  leadId?: string;
  customerId?: string;
  isOverdue?: boolean;
  search?: string;
}

export interface PaginatedTasks {
  data: TaskWithRelations[];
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
// TASK TYPES & PRIORITIES
// ============================================

export const TASK_TYPES = {
  FOLLOW_UP: 'Follow Up',
  SITE_VISIT: 'Site Visit',
  CALL: 'Call',
  MEETING: 'Meeting',
  DOCUMENT: 'Document Collection',
  PAYMENT: 'Payment Follow Up',
  AGREEMENT: 'Agreement',
  HANDOVER: 'Handover',
  COMPLAINT: 'Complaint Resolution',
  OTHER: 'Other',
} as const;

export const TASK_PRIORITIES = {
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
} as const;

export const TASK_STATUSES = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  REOPENED: 'Reopened',
} as const;

// ============================================
// TASK SERVICE CLASS
// ============================================

export class TaskService {
  private repository: TaskRepository;
  private cachePrefix = 'task';
  private cacheTTL = 300; // 5 minutes

  constructor(repository: TaskRepository = taskRepository) {
    this.repository = repository;
  }

  // ============================================
  // CREATE OPERATIONS
  // ============================================

  /**
   * Create a new task
   */
  async createTask(input: CreateTaskInput, userId?: string): Promise<Task> {
    // Validate due date
    if (input.dueDate && new Date(input.dueDate) < new Date()) {
      throw new ValidationError('Due date cannot be in the past', { dueDate: input.dueDate });
    }

    const task = await this.repository.create({
      ...input,
      status: input.status || 'PENDING',
      assignedById: userId || input.assignedById,
    });

    // Emit event
    await eventBus.emit('task.created', {
      taskId: task.id,
      title: task.title,
      assignedTo: task.assignedToId,
      dueDate: task.dueDate,
    });

    logger.info('Task created', { taskId: task.id, title: task.title });

    return task;
  }

  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get task by ID
   */
  async getTaskById(id: string): Promise<TaskWithRelations> {
    const cacheKey = `${this.cachePrefix}:${id}`;
    const cached = await cache.get<TaskWithRelations>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const task = await this.repository.findByIdWithRelations(id);
    assertExists(task, 'Task', id);

    await cache.set(cacheKey, task, this.cacheTTL);

    return task;
  }

  /**
   * Get tasks with filtering and pagination
   */
  async getTasks(query: TaskQueryInput): Promise<PaginatedTasks> {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = query;

    const filter: TaskFilterDTO = {
      type: query.type,
      priority: query.priority,
      status: query.status,
      assignedToId: query.assignedToId,
      projectId: query.projectId,
      bookingId: query.bookingId,
      leadId: query.leadId,
      customerId: query.customerId,
      isOverdue: query.isOverdue,
      search: query.search,
    };

    // Remove undefined values
    Object.keys(filter).forEach(key => {
      if (filter[key as keyof TaskFilterDTO] === undefined) {
        delete filter[key as keyof TaskFilterDTO];
      }
    });

    return this.repository.findWithFilter(filter, page, limit, sortBy, sortOrder);
  }

  /**
   * Get tasks by assignee
   */
  async getTasksByAssignee(assignedToId: string, status?: string): Promise<Task[]> {
    return this.repository.findByAssignee(assignedToId, status);
  }

  /**
   * Get overdue tasks
   */
  async getOverdueTasks(): Promise<TaskWithRelations[]> {
    return this.repository.findOverdue();
  }

  /**
   * Get tasks due today
   */
  async getTasksDueToday(): Promise<Task[]> {
    return this.repository.findDueToday();
  }

  /**
   * Get tasks due this week
   */
  async getTasksDueThisWeek(): Promise<Task[]> {
    return this.repository.findDueThisWeek();
  }

  /**
   * Get task statistics
   */
  async getStatistics(assignedToId?: string): Promise<TaskStatistics> {
    const cacheKey = `task:stats:${assignedToId || 'all'}`;
    
    return cache.memoize(
      cacheKey,
      () => this.repository.getStatistics(assignedToId),
      60 // 1 minute cache
    );
  }

  /**
   * Get workload by user
   */
  async getWorkloadByUser(): Promise<Array<{ userId: string; userName: string; taskCount: number; overdueCount: number }>> {
    return this.repository.getWorkloadByUser();
  }

  // ============================================
  // UPDATE OPERATIONS
  // ============================================

  /**
   * Update task
   */
  async updateTask(id: string, input: UpdateTaskInput): Promise<Task> {
    const task = await this.repository.findById(id);
    assertExists(task, 'Task', id);

    const updated = await this.repository.update(id, input);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('task.updated', {
      taskId: id,
      changes: input,
    });

    logger.info('Task updated', { taskId: id });

    return updated;
  }

  /**
   * Update task status
   */
  async updateStatus(id: string, status: string): Promise<Task> {
    const task = await this.repository.updateStatus(id, status);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('task.status_changed', {
      taskId: id,
      status,
    });

    logger.info('Task status updated', { taskId: id, status });

    return task;
  }

  /**
   * Assign task to user
   */
  async assignTask(id: string, assignedToId: string, assignedById?: string): Promise<Task> {
    const task = await this.repository.assign(id, assignedToId, assignedById);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('task.assigned', {
      taskId: id,
      assignedTo: assignedToId,
      assignedBy: assignedById,
    });

    logger.info('Task assigned', { taskId: id, assignedToId });

    return task;
  }

  /**
   * Complete task
   */
  async completeTask(id: string, actualHours?: number): Promise<Task> {
    const task = await this.repository.complete(id, actualHours);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('task.completed', {
      taskId: id,
      actualHours,
    });

    logger.info('Task completed', { taskId: id });

    return task;
  }

  /**
   * Reopen task
   */
  async reopenTask(id: string): Promise<Task> {
    const task = await this.repository.reopen(id);

    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Task reopened', { taskId: id });

    return task;
  }

  // ============================================
  // DELETE OPERATIONS
  // ============================================

  /**
   * Delete task
   */
  async deleteTask(id: string): Promise<void> {
    const task = await this.repository.findById(id);
    assertExists(task, 'Task', id);

    await this.repository.delete(id);

    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Task deleted', { taskId: id });
  }

  // ============================================
  // BULK OPERATIONS
  // ============================================

  /**
   * Bulk assign tasks
   */
  async bulkAssign(ids: string[], assignedToId: string): Promise<number> {
    const count = await this.repository.bulkAssign(ids, assignedToId);

    await Promise.all(
      ids.map(id => cache.delete(`${this.cachePrefix}:${id}`))
    );

    logger.info('Bulk assign completed', { count, assignedToId });

    return count;
  }

  /**
   * Bulk update status
   */
  async bulkUpdateStatus(ids: string[], status: string): Promise<number> {
    const count = await this.repository.bulkUpdateStatus(ids, status);

    await Promise.all(
      ids.map(id => cache.delete(`${this.cachePrefix}:${id}`))
    );

    logger.info('Bulk status update completed', { count, status });

    return count;
  }

  /**
   * Bulk update priority
   */
  async bulkUpdatePriority(ids: string[], priority: string): Promise<number> {
    const count = await this.repository.bulkUpdatePriority(ids, priority);

    await Promise.all(
      ids.map(id => cache.delete(`${this.cachePrefix}:${id}`))
    );

    logger.info('Bulk priority update completed', { count, priority });

    return count;
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const taskService = new TaskService();
export type { CreateTaskInput, UpdateTaskInput, TaskQueryInput, PaginatedTasks };
