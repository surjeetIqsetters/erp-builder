/**
 * ============================================
 * LEAD SERVICE
 * ============================================
 * 
 * Purpose: Business logic layer for Lead operations
 * 
 * Features:
 * - Lead lifecycle management
 * - Lead scoring
 * - Activity tracking
 * - Event emission
 * - Caching
 * - Notification triggers
 * 
 * @module services/lead.service
 */

import { Lead } from '@prisma/client';
import { leadRepository, LeadRepository, LeadWithRelations, CreateLeadDTO, UpdateLeadDTO, LeadFilterDTO, LeadStatistics } from '@/repositories/lead.repository';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { 
  AppError, 
  NotFoundError, 
  ValidationError, 
  BusinessRuleError,
  DuplicateEntryError,
  assertExists 
} from '@/lib/core/errors';
import { validate, schemas } from '@/lib/core/validation';
import { TransactionClient } from '@/repositories/base.repository';

// ============================================
// TYPES
// ============================================

/**
 * Lead creation input with business rules
 */
export interface CreateLeadInput {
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
  priority?: string;
}

/**
 * Lead update input
 */
export interface UpdateLeadInput extends Partial<CreateLeadInput> {
  status?: string;
  stage?: string;
  assignedToId?: string | null;
}

/**
 * Lead activity input
 */
export interface AddActivityInput {
  type: string;
  description: string;
  outcome?: string;
  nextAction?: string;
}

/**
 * Lead filter input
 */
export interface LeadQueryInput {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  status?: string | string[];
  stage?: string | string[];
  priority?: string | string[];
  source?: string | string[];
  projectId?: string | string[];
  assignedToId?: string | string[];
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

/**
 * Lead scoring result
 */
export interface LeadScore {
  score: number;
  factors: Array<{
    factor: string;
    points: number;
    description: string;
  }>;
  recommendation: 'HOT' | 'WARM' | 'COLD';
}

/**
 * Paginated lead result
 */
export interface PaginatedLeads {
  data: LeadWithRelations[];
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
// LEAD SCORING FACTORS
// ============================================

const SCORING_FACTORS = {
  BUDGET_SPECIFIED: { points: 15, description: 'Budget range specified' },
  PROPERTY_TYPE_SPECIFIED: { points: 10, description: 'Property type specified' },
  PROJECT_SPECIFIED: { points: 15, description: 'Project interest specified' },
  EMAIL_PROVIDED: { points: 10, description: 'Email address provided' },
  SITE_VISIT_DONE: { points: 25, description: 'Site visit completed' },
  HIGH_PRIORITY: { points: 20, description: 'High priority lead' },
  RECENT_ACTIVITY: { points: 15, description: 'Activity in last 7 days' },
  SOURCE_QUALITY: {
    REFERRAL: { points: 25, description: 'Referral source (high quality)' },
    WALK_IN: { points: 20, description: 'Walk-in source' },
    WEBSITE: { points: 10, description: 'Website source' },
    FACEBOOK: { points: 5, description: 'Facebook source' },
    DEFAULT: { points: 5, description: 'Other source' },
  },
};

// ============================================
// STATUS TRANSITIONS
// ============================================

const VALID_TRANSITIONS: Record<string, string[]> = {
  NEW: ['CONTACTED', 'INTERESTED', 'LOST', 'INACTIVE'],
  CONTACTED: ['INTERESTED', 'SITE_VISIT', 'LOST', 'INACTIVE'],
  INTERESTED: ['SITE_VISIT', 'NEGOTIATION', 'LOST', 'INACTIVE'],
  SITE_VISIT: ['NEGOTIATION', 'INTERESTED', 'LOST', 'INACTIVE'],
  NEGOTIATION: ['BOOKED', 'LOST', 'INACTIVE'],
  BOOKED: [], // Terminal state
  LOST: ['NEW', 'CONTACTED'], // Can reactivate
  INACTIVE: ['NEW', 'CONTACTED'], // Can reactivate
};

// ============================================
// LEAD SERVICE CLASS
// ============================================

/**
 * Lead Service
 * Handles all business logic for Lead operations
 */
export class LeadService {
  private repository: LeadRepository;
  private cachePrefix = 'lead';
  private cacheTTL = 300; // 5 minutes

  constructor(repository: LeadRepository = leadRepository) {
    this.repository = repository;
  }

  // ============================================
  // CREATE OPERATIONS
  // ============================================

  /**
   * Create a new lead
   * 
   * Business Rules:
   * 1. Validate lead data
   * 2. Check for duplicates (phone/email)
   * 3. Calculate initial lead score
   * 4. Emit lead.created event
   * 5. Send welcome communication
   */
  async createLead(input: CreateLeadInput, userId?: string): Promise<Lead> {
    // Validate input
    const validation = validate(input, schemas.createLead);
    if (!validation.success) {
      throw ValidationError.fromZodError(validation.errors!);
    }

    const data = validation.data!;

    // Check for duplicates
    await this.checkForDuplicates(data.phone, data.email || undefined);

    // Calculate initial score
    const initialScore = this.calculateInitialScore(data);

    // Create lead
    const lead = await this.repository.create({
      ...data,
      status: 'NEW',
      stage: 'NEW',
      priority: data.priority || 'MEDIUM',
      score: initialScore.score,
    });

    // Add creation activity
    await this.repository.addActivity({
      leadId: lead.id,
      type: 'CREATED',
      description: `Lead created from ${data.source}`,
      performedById: userId,
    });

    // Emit event
    await eventBus.emit('lead.created', {
      leadId: lead.id,
      name: lead.name,
      email: lead.email || undefined,
      phone: lead.phone,
    });

    logger.info('Lead created', { leadId: lead.id, source: data.source });

    return lead;
  }

  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get lead by ID
   */
  async getLeadById(id: string, includeRelations: boolean = false): Promise<LeadWithRelations> {
    // Try cache first
    const cacheKey = `${this.cachePrefix}:${id}`;
    const cached = await cache.get<LeadWithRelations>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const lead = includeRelations
      ? await this.repository.findByIdWithRelations(id)
      : await this.repository.findById(id);

    assertExists(lead, 'Lead', id);

    // Cache the result
    await cache.set(cacheKey, lead, this.cacheTTL);

    return lead as LeadWithRelations;
  }

  /**
   * Get leads with filtering and pagination
   */
  async getLeads(query: LeadQueryInput): Promise<PaginatedLeads> {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = query;

    const filter: LeadFilterDTO = {
      status: query.status,
      stage: query.stage,
      priority: query.priority,
      source: query.source,
      projectId: query.projectId,
      assignedToId: query.assignedToId,
      search: query.search,
      dateFrom: query.dateFrom,
      dateTo: query.dateTo,
    };

    // Remove undefined values
    Object.keys(filter).forEach(key => {
      if (filter[key as keyof LeadFilterDTO] === undefined) {
        delete filter[key as keyof LeadFilterDTO];
      }
    });

    return this.repository.findWithFilter(filter, page, limit, sortBy, sortOrder);
  }

  /**
   * Get lead statistics
   */
  async getStatistics(projectId?: string): Promise<LeadStatistics> {
    const cacheKey = `lead:stats:${projectId || 'all'}`;
    
    return cache.memoize(
      cacheKey,
      () => this.repository.getStatistics(projectId),
      60 // 1 minute cache
    );
  }

  /**
   * Get hot leads
   */
  async getHotLeads(limit: number = 10): Promise<Lead[]> {
    return this.repository.getHotLeads(limit);
  }

  /**
   * Get stale leads needing follow-up
   */
  async getStaleLeads(days: number = 7): Promise<Lead[]> {
    return this.repository.getStaleLeads(days);
  }

  // ============================================
  // UPDATE OPERATIONS
  // ============================================

  /**
   * Update lead
   */
  async updateLead(id: string, input: UpdateLeadInput, userId?: string): Promise<Lead> {
    // Validate input
    const validation = validate(input, schemas.updateLead);
    if (!validation.success) {
      throw ValidationError.fromZodError(validation.errors!);
    }

    const data = validation.data!;
    const existingLead = await this.repository.findById(id);
    
    assertExists(existingLead, 'Lead', id);

    // Check status transition if status is being changed
    if (data.status && data.status !== existingLead.status) {
      this.validateStatusTransition(existingLead.status, data.status);
    }

    // Update lead
    const lead = await this.repository.update(id, data);

    // Add activity for significant changes
    if (data.status || data.assignedToId) {
      const changes: string[] = [];
      if (data.status) changes.push(`status changed to ${data.status}`);
      if (data.assignedToId) changes.push('reassigned');

      await this.repository.addActivity({
        leadId: id,
        type: 'UPDATED',
        description: `Lead updated: ${changes.join(', ')}`,
        performedById: userId,
      });
    }

    // Emit event
    await eventBus.emit('lead.updated', {
      leadId: id,
      changes: data,
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Lead updated', { leadId: id });

    return lead;
  }

  /**
   * Update lead status
   */
  async updateStatus(id: string, status: string, stage?: string, userId?: string): Promise<Lead> {
    const existingLead = await this.repository.findById(id);
    assertExists(existingLead, 'Lead', id);

    // Validate transition
    this.validateStatusTransition(existingLead.status, status);

    const lead = await this.repository.updateStatus(id, status, stage);

    // Add activity
    await this.repository.addActivity({
      leadId: id,
      type: 'STATUS_CHANGE',
      description: `Status changed from ${existingLead.status} to ${status}`,
      performedById: userId,
    });

    // Emit event
    await eventBus.emit('lead.updated', {
      leadId: id,
      changes: { status, stage },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);

    return lead;
  }

  /**
   * Assign lead to user
   */
  async assignLead(id: string, assignedToId: string, assignedBy?: string): Promise<Lead> {
    const lead = await this.repository.assign(id, assignedToId);

    // Add activity
    await this.repository.addActivity({
      leadId: id,
      type: 'ASSIGNED',
      description: `Lead assigned`,
      performedById: assignedBy,
    });

    // Emit event
    await eventBus.emit('lead.assigned', {
      leadId: id,
      assignedTo: assignedToId,
      assignedBy: assignedBy || 'system',
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Lead assigned', { leadId: id, assignedToId });

    return lead;
  }

  /**
   * Convert lead to customer
   */
  async convertToCustomer(id: string, customerId: string, userId?: string): Promise<Lead> {
    const existingLead = await this.repository.findById(id);
    assertExists(existingLead, 'Lead', id);

    if (existingLead.status === 'BOOKED') {
      throw new BusinessRuleError('Lead is already converted', { leadId: id });
    }

    const lead = await this.repository.convert(id, customerId);

    // Add activity
    await this.repository.addActivity({
      leadId: id,
      type: 'CONVERTED',
      description: `Lead converted to customer`,
      performedById: userId,
    });

    // Emit event
    await eventBus.emit('lead.converted', {
      leadId: id,
      customerId,
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Lead converted', { leadId: id, customerId });

    return lead;
  }

  /**
   * Mark lead as lost
   */
  async markAsLost(id: string, reason: string, userId?: string): Promise<Lead> {
    const lead = await this.repository.markLost(id, reason);

    // Add activity
    await this.repository.addActivity({
      leadId: id,
      type: 'LOST',
      description: `Lead marked as lost: ${reason}`,
      performedById: userId,
    });

    // Emit event
    await eventBus.emit('lead.lost', {
      leadId: id,
      reason,
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Lead marked as lost', { leadId: id, reason });

    return lead;
  }

  // ============================================
  // DELETE OPERATIONS
  // ============================================

  /**
   * Delete lead (soft delete by marking as inactive)
   */
  async deleteLead(id: string, userId?: string): Promise<void> {
    const lead = await this.repository.findById(id);
    assertExists(lead, 'Lead', id);

    // Check if lead can be deleted
    if (lead.status === 'BOOKED') {
      throw new BusinessRuleError('Cannot delete a converted lead', { leadId: id });
    }

    await this.repository.delete(id);

    // Add activity before deletion would have been ideal
    // But since it's deleted, we just log

    logger.info('Lead deleted', { leadId: id, deletedBy: userId });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);
  }

  // ============================================
  // ACTIVITY OPERATIONS
  // ============================================

  /**
   * Add activity to lead
   */
  async addActivity(leadId: string, input: AddActivityInput, userId?: string): Promise<void> {
    const lead = await this.repository.findById(leadId);
    assertExists(lead, 'Lead', leadId);

    await this.repository.addActivity({
      leadId,
      type: input.type,
      description: input.description,
      outcome: input.outcome,
      nextAction: input.nextAction,
      performedById: userId,
    });

    // Update lastContactedAt if it's a contact activity
    if (['CALL', 'EMAIL', 'WHATSAPP', 'MEETING'].includes(input.type)) {
      await this.repository.update(leadId, {
        lastContactedAt: new Date(),
      } as UpdateLeadDTO);
    }

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${leadId}`);
  }

  /**
   * Get lead activities
   */
  async getActivities(leadId: string, limit: number = 20) {
    return this.repository.getActivities(leadId, limit);
  }

  // ============================================
  // SCORING
  // ============================================

  /**
   * Calculate lead score
   */
  async calculateScore(id: string): Promise<LeadScore> {
    const lead = await this.repository.findByIdWithRelations(id);
    assertExists(lead, 'Lead', id);

    return this.calculateLeadScore(lead);
  }

  /**
   * Recalculate score for a lead
   */
  async recalculateScore(id: string): Promise<Lead> {
    const lead = await this.repository.findByIdWithRelations(id);
    assertExists(lead, 'Lead', id);

    const score = this.calculateLeadScore(lead);

    return this.repository.update(id, { score: score.score } as UpdateLeadDTO);
  }

  // ============================================
  // BULK OPERATIONS
  // ============================================

  /**
   * Bulk assign leads
   */
  async bulkAssign(leadIds: string[], assignedToId: string): Promise<number> {
    const count = await this.repository.bulkAssign(leadIds, assignedToId);

    // Invalidate cache for all leads
    await Promise.all(
      leadIds.map(id => cache.delete(`${this.cachePrefix}:${id}`))
    );

    logger.info('Bulk assign completed', { count, assignedToId });

    return count;
  }

  /**
   * Bulk update status
   */
  async bulkUpdateStatus(leadIds: string[], status: string): Promise<number> {
    const count = await this.repository.bulkUpdateStatus(leadIds, status);

    // Invalidate cache for all leads
    await Promise.all(
      leadIds.map(id => cache.delete(`${this.cachePrefix}:${id}`))
    );

    logger.info('Bulk status update completed', { count, status });

    return count;
  }

  // ============================================
  // PRIVATE HELPER METHODS
  // ============================================

  /**
   * Check for duplicate leads
   */
  private async checkForDuplicates(phone: string, email?: string): Promise<void> {
    const existingByPhone = await this.repository.findByPhone(phone);
    if (existingByPhone) {
      throw new DuplicateEntryError('phone', phone);
    }

    if (email) {
      const existingByEmail = await this.repository.findByEmail(email);
      if (existingByEmail) {
        throw new DuplicateEntryError('email', email);
      }
    }
  }

  /**
   * Validate status transition
   */
  private validateStatusTransition(fromStatus: string, toStatus: string): void {
    const allowedTransitions = VALID_TRANSITIONS[fromStatus];
    
    if (!allowedTransitions || !allowedTransitions.includes(toStatus)) {
      throw new BusinessRuleError(
        `Cannot transition from ${fromStatus} to ${toStatus}`,
        { fromStatus, toStatus, allowedTransitions }
      );
    }
  }

  /**
   * Calculate initial score for new lead
   */
  private calculateInitialScore(data: CreateLeadInput): LeadScore {
    const factors: LeadScore['factors'] = [];
    let score = 0;

    // Budget specified
    if (data.budgetMin && data.budgetMax) {
      score += SCORING_FACTORS.BUDGET_SPECIFIED.points;
      factors.push({
        factor: 'BUDGET_SPECIFIED',
        points: SCORING_FACTORS.BUDGET_SPECIFIED.points,
        description: SCORING_FACTORS.BUDGET_SPECIFIED.description,
      });
    }

    // Property type specified
    if (data.propertyType) {
      score += SCORING_FACTORS.PROPERTY_TYPE_SPECIFIED.points;
      factors.push({
        factor: 'PROPERTY_TYPE_SPECIFIED',
        points: SCORING_FACTORS.PROPERTY_TYPE_SPECIFIED.points,
        description: SCORING_FACTORS.PROPERTY_TYPE_SPECIFIED.description,
      });
    }

    // Project specified
    if (data.projectId) {
      score += SCORING_FACTORS.PROJECT_SPECIFIED.points;
      factors.push({
        factor: 'PROJECT_SPECIFIED',
        points: SCORING_FACTORS.PROJECT_SPECIFIED.points,
        description: SCORING_FACTORS.PROJECT_SPECIFIED.description,
      });
    }

    // Email provided
    if (data.email) {
      score += SCORING_FACTORS.EMAIL_PROVIDED.points;
      factors.push({
        factor: 'EMAIL_PROVIDED',
        points: SCORING_FACTORS.EMAIL_PROVIDED.points,
        description: SCORING_FACTORS.EMAIL_PROVIDED.description,
      });
    }

    // Source quality
    const sourceScore = SCORING_FACTORS.SOURCE_QUALITY[data.source as keyof typeof SCORING_FACTORS.SOURCE_QUALITY] 
      || SCORING_FACTORS.SOURCE_QUALITY.DEFAULT;
    score += sourceScore.points;
    factors.push({
      factor: 'SOURCE_QUALITY',
      points: sourceScore.points,
      description: sourceScore.description,
    });

    // High priority
    if (data.priority === 'HIGH') {
      score += SCORING_FACTORS.HIGH_PRIORITY.points;
      factors.push({
        factor: 'HIGH_PRIORITY',
        points: SCORING_FACTORS.HIGH_PRIORITY.points,
        description: SCORING_FACTORS.HIGH_PRIORITY.description,
      });
    }

    return {
      score,
      factors,
      recommendation: score >= 50 ? 'HOT' : score >= 30 ? 'WARM' : 'COLD',
    };
  }

  /**
   * Calculate full lead score including activities
   */
  private calculateLeadScore(lead: LeadWithRelations): LeadScore {
    const factors: LeadScore['factors'] = [];
    let score = lead.score || 0;

    // Recent activity check
    const lastActivity = lead.activities?.[0];
    if (lastActivity) {
      const daysSinceActivity = Math.floor(
        (Date.now() - new Date(lastActivity.createdAt).getTime()) / (1000 * 60 * 60 * 24)
      );
      
      if (daysSinceActivity <= 7) {
        score += SCORING_FACTORS.RECENT_ACTIVITY.points;
        factors.push({
          factor: 'RECENT_ACTIVITY',
          points: SCORING_FACTORS.RECENT_ACTIVITY.points,
          description: SCORING_FACTORS.RECENT_ACTIVITY.description,
        });
      }
    }

    // Site visit done
    if (lead.siteVisits && lead.siteVisits.length > 0) {
      const completedVisits = lead.siteVisits.filter(sv => sv.status === 'COMPLETED');
      if (completedVisits.length > 0) {
        score += SCORING_FACTORS.SITE_VISIT_DONE.points;
        factors.push({
          factor: 'SITE_VISIT_DONE',
          points: SCORING_FACTORS.SITE_VISIT_DONE.points,
          description: SCORING_FACTORS.SITE_VISIT_DONE.description,
        });
      }
    }

    return {
      score,
      factors,
      recommendation: score >= 70 ? 'HOT' : score >= 40 ? 'WARM' : 'COLD',
    };
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const leadService = new LeadService();
export type { 
  CreateLeadInput, 
  UpdateLeadInput, 
  LeadQueryInput, 
  LeadScore, 
  PaginatedLeads,
  AddActivityInput 
};
