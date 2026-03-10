/**
 * Enhanced Leads API with Full Middleware Integration
 * 
 * Features:
 * - Authentication
 * - RBAC Permissions
 * - Rate Limiting
 * - Caching
 * - Audit Logging
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { withAPI, API_PRESETS, AuthenticatedRequest } from '@/lib/api/middleware';
import { CacheService, CACHE_PREFIXES, CACHE_TTL } from '@/lib/redis';

// ============================================
// GET /api/v2/leads - List leads with caching
// ============================================
export const GET = withAPI({
  ...API_PRESETS.READ,
  permissions: ['leads.view_own', 'leads.view_team', 'leads.view_all'],
  auditModule: 'leads',
  cache: true,
  cacheTTL: CACHE_TTL.SHORT,
  cacheKey: (req: NextRequest) => {
    const url = new URL(req.url);
    return `${CACHE_PREFIXES.LEAD}list:${url.search}`;
  },
})(async (request: AuthenticatedRequest) => {
  const searchParams = request.nextUrl.searchParams;
  const user = request.user;
  
  // Pagination
  const page = parseInt(searchParams.get('page') || '1');
  const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100);
  const skip = (page - 1) * limit;
  
  // Filters
  const status = searchParams.get('status');
  const source = searchParams.get('source');
  const projectId = searchParams.get('projectId');
  const priority = searchParams.get('priority');
  const search = searchParams.get('search');
  const dateFrom = searchParams.get('dateFrom');
  const dateTo = searchParams.get('dateTo');
  
  // Build where clause
  const where: Record<string, unknown> = {};
  
  // Apply scope-based access control
  if (!user.permissions.includes('leads.view_all')) {
    if (user.permissions.includes('leads.view_team')) {
      // TODO: Implement team-based filtering
      where.assignedToId = user.id; // Simplified for now
    } else {
      where.assignedToId = user.id;
    }
  }
  
  if (status && status !== 'all') where.status = status;
  if (source && source !== 'all') where.source = source;
  if (projectId) where.projectId = projectId;
  if (priority && priority !== 'all') where.priority = priority;
  
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
      { phone: { contains: search } },
    ];
  }
  
  if (dateFrom || dateTo) {
    where.createdAt = {
      ...(dateFrom && { gte: new Date(dateFrom) }),
      ...(dateTo && { lte: new Date(dateTo) }),
    };
  }
  
  // Execute query
  const [leads, total] = await Promise.all([
    db.lead.findMany({
      where,
      include: {
        project: { select: { id: true, name: true, code: true } },
        property: { select: { id: true, unitNumber: true, configuration: true } },
        activities: {
          take: 1,
          orderBy: { createdAt: 'desc' },
          select: { type: true, createdAt: true },
        },
        _count: { select: { activities: true, siteVisits: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    db.lead.count({ where }),
  ]);
  
  return NextResponse.json({
    success: true,
    data: leads,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// ============================================
// POST /api/v2/leads - Create lead
// ============================================
export const POST = withAPI({
  ...API_PRESETS.WRITE,
  permissions: ['leads.create'],
  auditModule: 'leads',
})(async (request: AuthenticatedRequest) => {
  const body = await request.json();
  const user = request.user;
  
  // Generate lead number
  const lastLead = await db.lead.findFirst({
    orderBy: { createdAt: 'desc' },
    select: { id: true },
  });
  
  const leadCount = await db.lead.count();
  const leadNumber = `LD${String(leadCount + 1).padStart(6, '0')}`;
  
  // Create lead
  const lead = await db.lead.create({
    data: {
      name: body.name,
      email: body.email,
      phone: body.phone,
      alternatePhone: body.alternatePhone,
      source: body.source,
      subSource: body.subSource,
      campaign: body.campaign,
      interestedIn: body.interestedIn,
      propertyType: body.propertyType,
      budgetMin: body.budgetMin ? parseFloat(body.budgetMin) : null,
      budgetMax: body.budgetMax ? parseFloat(body.budgetMax) : null,
      preferredLocation: body.preferredLocation,
      preferredSize: body.preferredSize,
      preferredProjects: body.preferredProjects,
      status: 'NEW',
      stage: 'PROSPECT',
      priority: body.priority || 'MEDIUM',
      projectId: body.projectId,
      propertyId: body.propertyId,
      assignedToId: body.assignedToId || user.id,
      assignedById: user.id,
      assignedAt: new Date(),
      notes: body.notes,
      tags: body.tags ? JSON.stringify(body.tags) : null,
    },
    include: {
      project: { select: { id: true, name: true } },
    },
  });
  
  // Create initial activity
  await db.leadActivity.create({
    data: {
      leadId: lead.id,
      type: 'NOTE',
      subject: 'Lead Created',
      description: 'New lead created in the system',
      performedById: user.id,
    },
  });
  
  // Invalidate cache
  await CacheService.delPattern(`${CACHE_PREFIXES.LEAD}list:*`);
  
  return NextResponse.json({
    success: true,
    data: lead,
    message: 'Lead created successfully',
  }, { status: 201 });
});
