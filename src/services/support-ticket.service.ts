/**
 * ============================================
 * SUPPORT TICKET SERVICE
 * ============================================
 * 
 * Purpose: Business logic layer for SupportTicket operations
 * 
 * Features:
 * - Ticket lifecycle management
 * - SLA tracking
 * - Assignment and escalation
 * - Resolution tracking
 * 
 * @module services/support-ticket.service
 */

import { SupportTicket } from '@prisma/client';
import { 
  supportTicketRepository, 
  SupportTicketRepository, 
  SupportTicketWithRelations, 
  CreateSupportTicketDTO, 
  UpdateSupportTicketDTO, 
  SupportTicketFilterDTO,
  SupportTicketStatistics 
} from '@/repositories/support-ticket.repository';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { NotFoundError, ValidationError, BusinessRuleError, assertExists } from '@/lib/core/errors';

// ============================================
// TYPES
// ============================================

export interface CreateTicketInput {
  customerId?: string | null;
  subject: string;
  description: string;
  category: string;
  priority: string;
  source: string;
  assignedToId?: string | null;
  bookingId?: string | null;
  projectId?: string | null;
  dueDate?: Date | null;
  tags?: string[];
}

export interface UpdateTicketInput {
  subject?: string;
  description?: string;
  category?: string;
  priority?: string;
  assignedToId?: string | null;
  dueDate?: Date | null;
  tags?: string[];
}

export interface TicketQueryInput {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  category?: string | string[];
  priority?: string | string[];
  status?: string | string[];
  assignedToId?: string | string[];
  customerId?: string;
  projectId?: string;
  isOverdue?: boolean;
  search?: string;
}

export interface PaginatedTickets {
  data: SupportTicketWithRelations[];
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
// TICKET CATEGORIES & PRIORITIES
// ============================================

export const TICKET_CATEGORIES = {
  COMPLAINT: 'Complaint',
  INQUIRY: 'Inquiry',
  REQUEST: 'Request',
  FEEDBACK: 'Feedback',
  TECHNICAL: 'Technical Support',
  BILLING: 'Billing',
  DOCUMENT: 'Document Request',
  OTHER: 'Other',
} as const;

export const TICKET_PRIORITIES = {
  CRITICAL: 'Critical',
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
} as const;

export const TICKET_STATUSES = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  PENDING: 'Pending',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  REOPENED: 'Reopened',
} as const;

export const TICKET_SOURCES = {
  PHONE: 'Phone',
  EMAIL: 'Email',
  WEBSITE: 'Website',
  WALK_IN: 'Walk-in',
  WHATSAPP: 'WhatsApp',
  PORTAL: 'Customer Portal',
} as const;

// SLA Configuration (in hours)
const SLA_CONFIG = {
  CRITICAL: 4,
  HIGH: 8,
  MEDIUM: 24,
  LOW: 48,
};

// ============================================
// SUPPORT TICKET SERVICE CLASS
// ============================================

export class SupportTicketService {
  private repository: SupportTicketRepository;
  private cachePrefix = 'supportTicket';
  private cacheTTL = 300; // 5 minutes

  constructor(repository: SupportTicketRepository = supportTicketRepository) {
    this.repository = repository;
  }

  // ============================================
  // CREATE OPERATIONS
  // ============================================

  /**
   * Create a new support ticket
   */
  async createTicket(input: CreateTicketInput): Promise<SupportTicket> {
    // Generate ticket number
    const ticketNumber = await this.generateTicketNumber();

    // Calculate due date based on priority
    const dueDate = input.dueDate || this.calculateDueDate(input.priority);

    const ticket = await this.repository.create({
      ...input,
      ticketNumber,
      status: 'OPEN',
      dueDate,
    });

    // Emit event
    await eventBus.emit('ticket.created', {
      ticketId: ticket.id,
      ticketNumber: ticket.ticketNumber,
      subject: ticket.subject,
      priority: ticket.priority,
    });

    logger.info('Support ticket created', { ticketId: ticket.id, ticketNumber });

    return ticket;
  }

  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get ticket by ID
   */
  async getTicketById(id: string): Promise<SupportTicketWithRelations> {
    const cacheKey = `${this.cachePrefix}:${id}`;
    const cached = await cache.get<SupportTicketWithRelations>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const ticket = await this.repository.findByIdWithRelations(id);
    assertExists(ticket, 'SupportTicket', id);

    await cache.set(cacheKey, ticket, this.cacheTTL);

    return ticket;
  }

  /**
   * Get tickets with filtering and pagination
   */
  async getTickets(query: TicketQueryInput): Promise<PaginatedTickets> {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = query;

    const filter: SupportTicketFilterDTO = {
      category: query.category,
      priority: query.priority,
      status: query.status,
      assignedToId: query.assignedToId,
      customerId: query.customerId,
      projectId: query.projectId,
      isOverdue: query.isOverdue,
      search: query.search,
    };

    // Remove undefined values
    Object.keys(filter).forEach(key => {
      if (filter[key as keyof SupportTicketFilterDTO] === undefined) {
        delete filter[key as keyof SupportTicketFilterDTO];
      }
    });

    return this.repository.findWithFilter(filter, page, limit, sortBy, sortOrder);
  }

  /**
   * Get tickets by customer
   */
  async getTicketsByCustomer(customerId: string): Promise<SupportTicket[]> {
    return this.repository.findByCustomer(customerId);
  }

  /**
   * Get tickets by assignee
   */
  async getTicketsByAssignee(assignedToId: string, status?: string): Promise<SupportTicket[]> {
    return this.repository.findByAssignee(assignedToId, status);
  }

  /**
   * Get overdue tickets
   */
  async getOverdueTickets(): Promise<SupportTicketWithRelations[]> {
    return this.repository.findOverdue();
  }

  /**
   * Get open tickets
   */
  async getOpenTickets(): Promise<SupportTicket[]> {
    return this.repository.findOpen();
  }

  /**
   * Get statistics
   */
  async getStatistics(assignedToId?: string): Promise<SupportTicketStatistics> {
    const cacheKey = `ticket:stats:${assignedToId || 'all'}`;
    
    return cache.memoize(
      cacheKey,
      () => this.repository.getStatistics(assignedToId),
      60 // 1 minute
    );
  }

  // ============================================
  // UPDATE OPERATIONS
  // ============================================

  /**
   * Update ticket
   */
  async updateTicket(id: string, input: UpdateTicketInput): Promise<SupportTicket> {
    const ticket = await this.repository.findById(id);
    assertExists(ticket, 'SupportTicket', id);

    const updated = await this.repository.update(id, input);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('ticket.updated', {
      ticketId: id,
      changes: input,
    });

    logger.info('Ticket updated', { ticketId: id });

    return updated;
  }

  /**
   * Update ticket status
   */
  async updateStatus(id: string, status: string): Promise<SupportTicket> {
    const ticket = await this.repository.updateStatus(id, status);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('ticket.status_changed', {
      ticketId: id,
      status,
    });

    logger.info('Ticket status updated', { ticketId: id, status });

    return ticket;
  }

  /**
   * Assign ticket
   */
  async assignTicket(id: string, assignedToId: string): Promise<SupportTicket> {
    const ticket = await this.repository.assign(id, assignedToId);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('ticket.assigned', {
      ticketId: id,
      assignedTo: assignedToId,
    });

    logger.info('Ticket assigned', { ticketId: id, assignedToId });

    return ticket;
  }

  /**
   * Resolve ticket
   */
  async resolveTicket(id: string, resolution: string, resolvedById: string): Promise<SupportTicket> {
    const ticket = await this.repository.resolve(id, resolution, resolvedById);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('ticket.resolved', {
      ticketId: id,
      resolution,
    });

    logger.info('Ticket resolved', { ticketId: id });

    return ticket;
  }

  /**
   * Close ticket
   */
  async closeTicket(id: string, closedById: string, satisfactionRating?: number): Promise<SupportTicket> {
    const ticket = await this.repository.close(id, closedById, satisfactionRating);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('ticket.closed', {
      ticketId: id,
      satisfactionRating,
    });

    logger.info('Ticket closed', { ticketId: id, satisfactionRating });

    return ticket;
  }

  /**
   * Reopen ticket
   */
  async reopenTicket(id: string, reason?: string): Promise<SupportTicket> {
    const ticket = await this.repository.reopen(id, reason);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('ticket.reopened', {
      ticketId: id,
      reason,
    });

    logger.info('Ticket reopened', { ticketId: id });

    return ticket;
  }

  // ============================================
  // DELETE OPERATIONS
  // ============================================

  /**
   * Delete ticket (only if closed)
   */
  async deleteTicket(id: string): Promise<void> {
    const ticket = await this.repository.findById(id);
    assertExists(ticket, 'SupportTicket', id);

    if (ticket.status !== 'CLOSED') {
      throw new BusinessRuleError('Can only delete closed tickets', { ticketId: id, status: ticket.status });
    }

    await this.repository.delete(id);

    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Ticket deleted', { ticketId: id });
  }

  // ============================================
  // BULK OPERATIONS
  // ============================================

  /**
   * Bulk assign tickets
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

  // ============================================
  // PRIVATE HELPER METHODS
  // ============================================

  /**
   * Generate unique ticket number
   */
  private async generateTicketNumber(): Promise<string> {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const count = await this.repository.count({
      createdAt: {
        gte: new Date(date.getFullYear(), date.getMonth(), 1),
      },
    } as SupportTicketFilterDTO);
    
    return `TKT${year}${month}${(count + 1).toString().padStart(4, '0')}`;
  }

  /**
   * Calculate due date based on priority
   */
  private calculateDueDate(priority: string): Date {
    const slaHours = SLA_CONFIG[priority as keyof typeof SLA_CONFIG] || SLA_CONFIG.MEDIUM;
    const dueDate = new Date();
    dueDate.setHours(dueDate.getHours() + slaHours);
    return dueDate;
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const supportTicketService = new SupportTicketService();
export type { CreateTicketInput, UpdateTicketInput, TicketQueryInput, PaginatedTickets };
