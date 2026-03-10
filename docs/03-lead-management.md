# Lead Management

## 📋 Overview

The Lead Management module handles the complete lifecycle of sales leads from creation to conversion.

### Features
- Lead capture and scoring
- Lead assignment and distribution
- Activity tracking
- Follow-up management
- Site visit scheduling
- Lead conversion to customer

---

## 🗄️ Database Schema

### Prisma Model: `Lead`

```prisma
/// Sales Lead
model Lead {
  id                    String              @id @default(cuid())
  
  // Contact details
  name                  String
  email                 String?
  phone                 String
  alternatePhone        String?             @map("alternate_phone")
  
  // Lead details
  source                String              // Website, Walk-in, Referral, Channel Partner
  subSource             String?             @map("sub_source")
  campaign              String?
  
  // Requirements
  interestedIn          String?             @map("interested_in")
  propertyType          String?             @map("property_type")
  budgetMin             Float?              @map("budget_min")
  budgetMax             Float?              @map("budget_max")
  preferredLocation     String?             @map("preferred_location")
  preferredSize         String?             @map("preferred_size")
  preferredProjects     String?             @map("preferred_projects") // JSON array
  
  // Status
  status                String              @default("NEW")
  stage                 String              @default("PROSPECT")
  priority              String              @default("MEDIUM")
  
  // Assignment
  assignedToId          String?             @map("assigned_to_id")
  assignedById          String?             @map("assigned_by_id")
  assignedAt            DateTime?           @map("assigned_at")
  
  // Project interest
  projectId             String?             @map("project_id")
  propertyId            String?             @map("property_id")
  
  // Channel Partner
  channelPartnerId      String?             @map("channel_partner_id")
  
  // Notes
  notes                 String?
  tags                  String?             // JSON array
  
  // Follow-up
  nextFollowUp         DateTime?            @map("next_follow_up")
  lastContactedAt      DateTime?            @map("last_contacted_at")
  
  // Conversion
  convertedToCustomerId String?             @map("converted_to_customer_id")
  convertedAt           DateTime?           @map("converted_at")
  
  // Scoring
  score                 Int                 @default(0)
  
  createdAt             DateTime            @default(now()) @map("created_at")
  updatedAt             DateTime            @updatedAt @map("updated_at")

  // Relations
  project               Project?            @relation(fields: [projectId], references: [id])
  activities            LeadActivity[]
  siteVisits            SiteVisit[]

  @@index([status])
  @@index([assignedToId])
  @@index([phone])
  @@map("leads")
}
```

### Prisma Model: `LeadActivity`

```prisma
/// Lead Activity/Interaction
model LeadActivity {
  id                    String              @id @default(cuid())
  leadId                String              @map("lead_id")
  
  // Activity details
  type                  String              // CALL, EMAIL, SMS, WHATSAPP, MEETING, SITE_VISIT
  subject               String
  description           String?
  
  // Outcome
  outcome               String?
  nextAction            String?             @map("next_action")
  nextActionDate        DateTime?           @map("next_action_date")
  
  // Metadata
  performedById         String?             @map("performed_by_id")
  duration              Int?                // in seconds (for calls)
  
  createdAt             DateTime            @default(now()) @map("created_at")

  // Relations
  lead                  Lead                @relation(fields: [leadId], references: [id], onDelete: Cascade)

  @@index([leadId])
  @@index([type])
  @@map("lead_activities")
}
```

---

## 📦 Repository Layer

### File: `src/repositories/lead.repository.ts`

```typescript
import { Lead, LeadActivity } from '@prisma/client';
import { BaseRepository, Filter, PaginatedResult, TransactionClient } from './base.repository';
import { logger } from '@/lib/core/logger';

// ============================================
// TYPES
// ============================================

export type LeadWithRelations = Lead & {
  project?: { id: string; name: string } | null;
  property?: { id: string; unitNumber: string } | null;
  channelPartner?: { id: string; name: string } | null;
  assignedTo?: { id: string; name: string } | null;
  activities?: LeadActivity[];
  siteVisits?: SiteVisit[];
};

export interface CreateLeadDTO {
  name: string;
  email?: string | null;
  phone: string;
  source: string;
  subSource?: string | null;
  campaign?: string | null;
  propertyType?: string | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  preferredLocation?: string | null;
  projectId?: string | null;
  propertyId?: string | null;
  channelPartnerId?: string | null;
  assignedToId?: string | null;
  priority: string;
  status?: string;
  stage?: string;
}

export interface UpdateLeadDTO {
  name?: string;
  email?: string | null;
  phone?: string;
  status?: string;
  stage?: string;
  priority?: string;
  assignedToId?: string | null;
  score?: number;
  convertedToCustomerId?: string | null;
  convertedAt?: Date | null;
}

export interface LeadFilterDTO extends Filter<Lead> {
  search?: string;
  status?: string | string[];
  stage?: string | string[];
  priority?: string | string[];
  source?: string | string[];
  projectId?: string | string[];
  assignedToId?: string | string[];
  dateFrom?: Date;
  dateTo?: Date;
}

// ============================================
// LEAD REPOSITORY
// ============================================

export class LeadRepository extends BaseRepository<Lead, CreateLeadDTO, UpdateLeadDTO> {
  constructor() {
    super('lead');
  }

  /**
   * Find lead by phone number
   */
  async findByPhone(phone: string): Promise<Lead | null> {
    return this.findOne({ phone } as Filter<Lead>);
  }

  /**
   * Find lead by email
   */
  async findByEmail(email: string): Promise<Lead | null> {
    return this.findOne({ email } as Filter<Lead>);
  }

  /**
   * Find leads by assignee
   */
  async findByAssignee(assignedToId: string, status?: string): Promise<Lead[]> {
    const filter: Filter<Lead> = { assignedToId };
    if (status) filter.status = status;
    return this.findMany(filter);
  }

  /**
   * Find unassigned leads
   */
  async findUnassigned(): Promise<Lead[]> {
    return this.findMany({ assignedToId: null } as Filter<Lead>);
  }

  /**
   * Find leads with advanced filtering and pagination
   */
  async findWithFilter(
    filter: LeadFilterDTO,
    page: number = 1,
    limit: number = 20,
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<PaginatedResult<LeadWithRelations>> {
    const where: Record<string, unknown> = {};

    // Apply filters
    if (filter.status) {
      where.status = Array.isArray(filter.status) 
        ? { in: filter.status }
        : filter.status;
    }

    if (filter.stage) {
      where.stage = Array.isArray(filter.stage)
        ? { in: filter.stage }
        : filter.stage;
    }

    if (filter.priority) {
      where.priority = Array.isArray(filter.priority)
        ? { in: filter.priority }
        : filter.priority;
    }

    if (filter.assignedToId) {
      where.assignedToId = Array.isArray(filter.assignedToId)
        ? { in: filter.assignedToId }
        : filter.assignedToId;
    }

    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { email: { contains: filter.search, mode: 'insensitive' } },
        { phone: { contains: filter.search } },
      ];
    }

    return this.findManyPaginated(
      where as Filter<Lead>, 
      { page, limit }, 
      { sortBy, sortOrder },
      {
        include: {
          project: { select: { id: true, name: true } },
          property: { select: { id: true, unitNumber: true } },
          assignedTo: { select: { id: true, name: true } },
        },
      }
    ) as Promise<PaginatedResult<LeadWithRelations>>;
  }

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
    if (stage) updateData.stage = stage;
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
   * Add activity to lead
   */
  async addActivity(
    data: { leadId: string; type: string; description: string; performedById?: string },
    tx?: TransactionClient
  ): Promise<LeadActivity> {
    const client = tx || this.db;
    
    return client.leadActivity.create({
      data: {
        leadId: data.leadId,
        type: data.type,
        subject: data.type,
        description: data.description,
        performedById: data.performedById,
      },
    });
  }

  /**
   * Get lead statistics
   */
  async getStatistics(projectId?: string): Promise<LeadStatistics> {
    const where = projectId ? { projectId } : {};

    const [total, byStatus, bySource, converted] = await Promise.all([
      this.model.count({ where }),
      this.model.groupBy({ by: ['status'], where, _count: true }),
      this.model.groupBy({ by: ['source'], where, _count: true }),
      this.model.count({ where: { ...where, convertedToCustomerId: { not: null } } }),
    ]);

    return {
      total,
      byStatus: byStatus.map(s => ({ status: s.status, count: s._count })),
      bySource: bySource.map(s => ({ source: s.source, count: s._count })),
      conversionRate: total > 0 ? (converted / total) * 100 : 0,
    };
  }
}

// Export singleton
export const leadRepository = new LeadRepository();
```

---

## 🔧 Service Layer

### File: `src/services/lead.service.ts`

```typescript
import { Lead } from '@prisma/client';
import { leadRepository, LeadRepository, LeadWithRelations, CreateLeadDTO, UpdateLeadDTO, LeadFilterDTO } from '@/repositories/lead.repository';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { NotFoundError, ValidationError, BusinessRuleError, DuplicateEntryError, assertExists } from '@/lib/core/errors';

// ============================================
// TYPES
// ============================================

export interface CreateLeadInput {
  name: string;
  email?: string | null;
  phone: string;
  source: string;
  subSource?: string | null;
  propertyType?: string | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  preferredLocation?: string | null;
  projectId?: string | null;
  channelPartnerId?: string | null;
  priority?: string;
  notes?: string | null;
}

export interface UpdateLeadInput extends Partial<CreateLeadInput> {
  status?: string;
  stage?: string;
  assignedToId?: string | null;
}

export interface LeadQueryInput {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  status?: string | string[];
  stage?: string | string[];
  priority?: string | string[];
  assignedToId?: string | string[];
  search?: string;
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
    REFERRAL: { points: 25 },
    WALK_IN: { points: 20 },
    WEBSITE: { points: 10 },
    DEFAULT: { points: 5 },
  },
};

// ============================================
// STATUS TRANSITIONS
// ============================================

const VALID_TRANSITIONS: Record<string, string[]> = {
  NEW: ['CONTACTED', 'INTERESTED', 'LOST'],
  CONTACTED: ['INTERESTED', 'SITE_VISIT', 'LOST'],
  INTERESTED: ['SITE_VISIT', 'NEGOTIATION', 'LOST'],
  SITE_VISIT: ['NEGOTIATION', 'INTERESTED', 'LOST'],
  NEGOTIATION: ['BOOKED', 'LOST'],
  BOOKED: [],
  LOST: ['NEW', 'CONTACTED'],
};

// ============================================
// LEAD SERVICE
// ============================================

export class LeadService {
  private repository: LeadRepository;
  private cachePrefix = 'lead';
  private cacheTTL = 300;

  constructor(repository: LeadRepository = leadRepository) {
    this.repository = repository;
  }

  /**
   * Create a new lead
   * 
   * Business Rules:
   * 1. Validate lead data
   * 2. Check for duplicates (phone/email)
   * 3. Calculate initial lead score
   * 4. Emit lead.created event
   */
  async createLead(input: CreateLeadInput, userId?: string): Promise<Lead> {
    // Check for duplicates
    await this.checkForDuplicates(input.phone, input.email || undefined);

    // Calculate initial score
    const initialScore = this.calculateInitialScore(input);

    // Create lead
    const lead = await this.repository.create({
      ...input,
      status: 'NEW',
      stage: 'NEW',
      priority: input.priority || 'MEDIUM',
      score: initialScore.score,
    });

    // Add creation activity
    await this.repository.addActivity({
      leadId: lead.id,
      type: 'CREATED',
      description: `Lead created from ${input.source}`,
      performedById: userId,
    });

    // Emit event
    await eventBus.emit('lead.created', {
      leadId: lead.id,
      name: lead.name,
      phone: lead.phone,
    });

    logger.info('Lead created', { leadId: lead.id, source: input.source });

    return lead;
  }

  /**
   * Get lead by ID
   */
  async getLeadById(id: string): Promise<LeadWithRelations> {
    const cacheKey = `${this.cachePrefix}:${id}`;
    const cached = await cache.get<LeadWithRelations>(cacheKey);
    
    if (cached) return cached;

    const lead = await this.repository.findByIdWithRelations(id);
    assertExists(lead, 'Lead', id);

    await cache.set(cacheKey, lead, this.cacheTTL);
    return lead;
  }

  /**
   * Get leads with filtering and pagination
   */
  async getLeads(query: LeadQueryInput) {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = query;

    const filter: LeadFilterDTO = {
      status: query.status,
      stage: query.stage,
      priority: query.priority,
      assignedToId: query.assignedToId,
      search: query.search,
    };

    return this.repository.findWithFilter(filter, page, limit, sortBy, sortOrder);
  }

  /**
   * Update lead
   */
  async updateLead(id: string, input: UpdateLeadInput, userId?: string): Promise<Lead> {
    const existingLead = await this.repository.findById(id);
    assertExists(existingLead, 'Lead', id);

    // Check status transition
    if (input.status && input.status !== existingLead.status) {
      this.validateStatusTransition(existingLead.status, input.status);
    }

    const lead = await this.repository.update(id, input);

    // Add activity for significant changes
    if (input.status || input.assignedToId) {
      await this.repository.addActivity({
        leadId: id,
        type: 'UPDATED',
        description: `Lead updated`,
        performedById: userId,
      });
    }

    await cache.delete(`${this.cachePrefix}:${id}`);
    await eventBus.emit('lead.updated', { leadId: id, changes: input });

    return lead;
  }

  /**
   * Assign lead to user
   */
  async assignLead(id: string, assignedToId: string, assignedBy?: string): Promise<Lead> {
    const lead = await this.repository.assign(id, assignedToId);

    await this.repository.addActivity({
      leadId: id,
      type: 'ASSIGNED',
      description: `Lead assigned`,
      performedById: assignedBy,
    });

    await eventBus.emit('lead.assigned', { leadId: id, assignedTo: assignedToId });
    await cache.delete(`${this.cachePrefix}:${id}`);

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

    await this.repository.addActivity({
      leadId: id,
      type: 'CONVERTED',
      description: `Lead converted to customer`,
      performedById: userId,
    });

    await eventBus.emit('lead.converted', { leadId: id, customerId });
    await cache.delete(`${this.cachePrefix}:${id}`);

    return lead;
  }

  /**
   * Delete lead
   */
  async deleteLead(id: string, userId?: string): Promise<void> {
    const lead = await this.repository.findById(id);
    assertExists(lead, 'Lead', id);

    if (lead.status === 'BOOKED') {
      throw new BusinessRuleError('Cannot delete a converted lead', { leadId: id });
    }

    await this.repository.delete(id);
    await cache.delete(`${this.cachePrefix}:${id}`);
  }

  // ============================================
  // PRIVATE METHODS
  // ============================================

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

  private validateStatusTransition(fromStatus: string, toStatus: string): void {
    const allowedTransitions = VALID_TRANSITIONS[fromStatus];
    if (!allowedTransitions || !allowedTransitions.includes(toStatus)) {
      throw new BusinessRuleError(
        `Cannot transition from ${fromStatus} to ${toStatus}`,
        { fromStatus, toStatus }
      );
    }
  }

  private calculateInitialScore(data: CreateLeadInput): { score: number; recommendation: string } {
    let score = 0;

    if (data.budgetMin && data.budgetMax) score += SCORING_FACTORS.BUDGET_SPECIFIED.points;
    if (data.propertyType) score += SCORING_FACTORS.PROPERTY_TYPE_SPECIFIED.points;
    if (data.projectId) score += SCORING_FACTORS.PROJECT_SPECIFIED.points;
    if (data.email) score += SCORING_FACTORS.EMAIL_PROVIDED.points;
    if (data.priority === 'HIGH') score += SCORING_FACTORS.HIGH_PRIORITY.points;

    const sourceScore = SCORING_FACTORS.SOURCE_QUALITY[data.source as keyof typeof SCORING_FACTORS.SOURCE_QUALITY] 
      || SCORING_FACTORS.SOURCE_QUALITY.DEFAULT;
    score += sourceScore.points;

    return {
      score,
      recommendation: score >= 50 ? 'HOT' : score >= 30 ? 'WARM' : 'COLD',
    };
  }
}

export const leadService = new LeadService();
```

---

## 🌐 API Routes

### File: `src/app/api/leads/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { leadService, CreateLeadInput, LeadQueryInput } from '@/services/lead.service';
import { getAuthContext } from '@/lib/auth/cookies';

// GET /api/leads - List leads with filtering
export async function GET(request: NextRequest) {
  try {
    const { user } = await getAuthContext(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    
    const query: LeadQueryInput = {
      page: parseInt(searchParams.get('page') || '1'),
      limit: parseInt(searchParams.get('limit') || '20'),
      sortBy: searchParams.get('sortBy') || 'createdAt',
      sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc') || 'desc',
      status: searchParams.get('status')?.split(','),
      stage: searchParams.get('stage')?.split(','),
      priority: searchParams.get('priority')?.split(','),
      assignedToId: searchParams.get('assignedToId')?.split(','),
      search: searchParams.get('search') || undefined,
    };

    const result = await leadService.getLeads(query);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching leads:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leads' },
      { status: 500 }
    );
  }
}

// POST /api/leads - Create new lead
export async function POST(request: NextRequest) {
  try {
    const { user } = await getAuthContext(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    
    const input: CreateLeadInput = {
      name: body.name,
      email: body.email,
      phone: body.phone,
      source: body.source,
      subSource: body.subSource,
      propertyType: body.propertyType,
      budgetMin: body.budgetMin,
      budgetMax: body.budgetMax,
      preferredLocation: body.preferredLocation,
      projectId: body.projectId,
      channelPartnerId: body.channelPartnerId,
      priority: body.priority,
      notes: body.notes,
    };

    const lead = await leadService.createLead(input, user.id);
    return NextResponse.json(lead, { status: 201 });
  } catch (error) {
    if ((error as Error).message.includes('duplicate')) {
      return NextResponse.json({ error: (error as Error).message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create lead' }, { status: 500 });
  }
}

// PUT /api/leads - Bulk update
export async function PUT(request: NextRequest) {
  try {
    const { user } = await getAuthContext(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { ids, action, data } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'Lead IDs required' }, { status: 400 });
    }

    let result: number;

    switch (action) {
      case 'assign':
        result = await leadService.bulkAssign(ids, data.assignedToId);
        break;
      case 'updateStatus':
        result = await leadService.bulkUpdateStatus(ids, data.status);
        break;
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    return NextResponse.json({ success: true, count: result });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to perform bulk operation' }, { status: 500 });
  }
}
```

### File: `src/app/api/leads/[id]/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { leadService } from '@/services/lead.service';
import { getAuthContext } from '@/lib/auth/cookies';

// GET /api/leads/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await getAuthContext(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const lead = await leadService.getLeadById(id);
    return NextResponse.json(lead);
  } catch (error) {
    if ((error as Error).message.includes('not found')) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to fetch lead' }, { status: 500 });
  }
}

// PUT /api/leads/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await getAuthContext(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await request.json();
    
    const lead = await leadService.updateLead(id, body, user.id);
    return NextResponse.json(lead);
  } catch (error) {
    if ((error as Error).message.includes('not found')) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to update lead' }, { status: 500 });
  }
}

// DELETE /api/leads/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await getAuthContext(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    await leadService.deleteLead(id, user.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    if ((error as Error).message.includes('not found')) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to delete lead' }, { status: 500 });
  }
}

// PATCH /api/leads/[id] - Status changes, assignment
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await getAuthContext(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await request.json();
    const { action, data } = body;

    let lead;

    switch (action) {
      case 'assign':
        lead = await leadService.assignLead(id, data.assignedToId, user.id);
        break;
      case 'convert':
        lead = await leadService.convertToCustomer(id, data.customerId, user.id);
        break;
      case 'markLost':
        lead = await leadService.markAsLost(id, data.reason, user.id);
        break;
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    return NextResponse.json(lead);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to perform action' }, { status: 500 });
  }
}
```

---

## 🖥️ Frontend Components

### File: `src/components/erp/sales/SalesExecutivePortal.tsx`

```tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from '@/components/ui/table';
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger 
} from '@/components/ui/dialog';
import { 
  Phone, Mail, Calendar, User, Plus, Search, Filter 
} from 'lucide-react';

// Types
interface Lead {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  status: string;
  stage: string;
  priority: string;
  score: number;
  source: string;
  createdAt: string;
  project?: { name: string } | null;
  assignedTo?: { name: string } | null;
}

// Status Badge Component
const StatusBadge = ({ status }: { status: string }) => {
  const colors: Record<string, string> = {
    NEW: 'bg-blue-500',
    CONTACTED: 'bg-yellow-500',
    INTERESTED: 'bg-green-500',
    SITE_VISIT: 'bg-purple-500',
    NEGOTIATION: 'bg-orange-500',
    BOOKED: 'bg-emerald-500',
    LOST: 'bg-red-500',
  };
  
  return (
    <Badge className={`${colors[status] || 'bg-gray-500'} text-white`}>
      {status}
    </Badge>
  );
};

// Priority Badge Component
const PriorityBadge = ({ priority }: { priority: string }) => {
  const colors: Record<string, string> = {
    HIGH: 'bg-red-100 text-red-700 border-red-300',
    MEDIUM: 'bg-yellow-100 text-yellow-700 border-yellow-300',
    LOW: 'bg-green-100 text-green-700 border-green-300',
  };
  
  return (
    <Badge variant="outline" className={colors[priority] || ''}>
      {priority}
    </Badge>
  );
};

// Main Portal Component
export default function SalesExecutivePortal() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Fetch leads
  const fetchLeads = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);
      
      const response = await fetch(`/api/leads?${params.toString()}`);
      const data = await response.json();
      setLeads(data.data || []);
    } catch (error) {
      console.error('Failed to fetch leads:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [search, statusFilter]);

  // Update lead status
  const updateStatus = async (id: string, status: string) => {
    try {
      await fetch(`/api/leads/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      fetchLeads();
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Leads</h1>
          <p className="text-gray-500">Manage your assigned leads</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              Add Lead
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Lead</DialogTitle>
            </DialogHeader>
            {/* Lead Form would go here */}
            <LeadForm onSuccess={() => { setIsCreateOpen(false); fetchLeads(); }} />
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Total Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{leads.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">New</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {leads.filter(l => l.status === 'NEW').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Hot Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {leads.filter(l => l.priority === 'HIGH').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Converted</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {leads.filter(l => l.status === 'BOOKED').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search leads..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border rounded-md px-3 py-2"
            >
              <option value="">All Status</option>
              <option value="NEW">New</option>
              <option value="CONTACTED">Contacted</option>
              <option value="INTERESTED">Interested</option>
              <option value="SITE_VISIT">Site Visit</option>
              <option value="NEGOTIATION">Negotiation</option>
              <option value="BOOKED">Booked</option>
              <option value="LOST">Lost</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Leads Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : leads.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    No leads found
                  </TableCell>
                </TableRow>
              ) : (
                leads.map((lead) => (
                  <TableRow key={lead.id}>
                    <TableCell className="font-medium">{lead.name}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {lead.phone}
                        </span>
                        {lead.email && (
                          <span className="flex items-center gap-1 text-sm text-gray-500">
                            <Mail className="h-3 w-3" />
                            {lead.email}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={lead.status} />
                    </TableCell>
                    <TableCell>
                      <PriorityBadge priority={lead.priority} />
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{lead.score}</Badge>
                    </TableCell>
                    <TableCell>{lead.source}</TableCell>
                    <TableCell>{lead.project?.name || '-'}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">
                          <Calendar className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="outline">
                          <Phone className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// Lead Form Component
function LeadForm({ onSuccess }: { onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    source: 'WEBSITE',
    propertyType: '',
    budgetMin: '',
    budgetMax: '',
    priority: 'MEDIUM',
    notes: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          budgetMin: formData.budgetMin ? parseFloat(formData.budgetMin) : null,
          budgetMax: formData.budgetMax ? parseFloat(formData.budgetMax) : null,
        }),
      });
      
      if (response.ok) {
        onSuccess();
      }
    } catch (error) {
      console.error('Failed to create lead:', error);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Name *</label>
          <Input
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Phone *</label>
          <Input
            required
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <Input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Source</label>
          <select
            value={formData.source}
            onChange={(e) => setFormData({ ...formData, source: e.target.value })}
            className="w-full border rounded-md px-3 py-2"
          >
            <option value="WEBSITE">Website</option>
            <option value="WALK_IN">Walk-in</option>
            <option value="REFERRAL">Referral</option>
            <option value="CHANNEL_PARTNER">Channel Partner</option>
            <option value="SOCIAL_MEDIA">Social Media</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Property Type</label>
          <select
            value={formData.propertyType}
            onChange={(e) => setFormData({ ...formData, propertyType: e.target.value })}
            className="w-full border rounded-md px-3 py-2"
          >
            <option value="">Select</option>
            <option value="1BHK">1 BHK</option>
            <option value="2BHK">2 BHK</option>
            <option value="3BHK">3 BHK</option>
            <option value="4BHK">4 BHK</option>
            <option value="VILLA">Villa</option>
            <option value="PLOT">Plot</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Priority</label>
          <select
            value={formData.priority}
            onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
            className="w-full border rounded-md px-3 py-2"
          >
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>
      </div>
      
      <div>
        <label className="block text-sm font-medium mb-1">Notes</label>
        <textarea
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          className="w-full border rounded-md px-3 py-2"
          rows={3}
        />
      </div>
      
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline">Cancel</Button>
        <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
          Create Lead
        </Button>
      </div>
    </form>
  );
}
```

---

## 📊 Lead Status Flow

```
NEW ──────▶ CONTACTED ──────▶ INTERESTED ──────▶ SITE_VISIT ──────▶ NEGOTIATION ──────▶ BOOKED
  │             │                 │                  │                   │
  │             │                 │                  │                   │
  └─────────────┴─────────────────┴──────────────────┴───────────────────┴──────▶ LOST
```

---

## 🎯 Lead Scoring

| Factor | Points | Description |
|--------|--------|-------------|
| Budget Specified | 15 | Lead has provided budget range |
| Property Type | 10 | Lead knows what they want |
| Project Interest | 15 | Lead interested in specific project |
| Email Provided | 10 | Lead has shared email |
| Referral Source | 25 | Referred by existing customer |
| Walk-in | 20 | Visited sales office |
| High Priority | 20 | Marked as high priority |
| Recent Activity | 15 | Activity in last 7 days |
| Site Visit Done | 25 | Completed site visit |

### Score Interpretation
- **70+**: HOT - Immediate follow-up required
- **40-69**: WARM - Regular follow-up
- **0-39**: COLD - Nurture campaign
