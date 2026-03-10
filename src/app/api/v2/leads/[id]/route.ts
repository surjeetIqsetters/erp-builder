/**
 * Enhanced Lead Detail API with Full Middleware Integration
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { withAPI, API_PRESETS, AuthenticatedRequest } from '@/lib/api/middleware';
import { CacheService, CACHE_PREFIXES, CACHE_TTL } from '@/lib/redis';
import { Prisma } from '@prisma/client';

// ============================================
// GET /api/v2/leads/[id] - Get single lead
// ============================================
export const GET = withAPI({
  ...API_PRESETS.READ,
  permissions: ['leads.view_own', 'leads.view_team', 'leads.view_all'],
  auditModule: 'leads',
  cache: true,
  cacheTTL: CACHE_TTL.MEDIUM,
})(async (request: AuthenticatedRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const user = request.user;
  
  const lead = await db.lead.findUnique({
    where: { id },
    include: {
      project: { select: { id: true, name: true, code: true, location: true } },
      property: { 
        select: { 
          id: true, 
          unitNumber: true, 
          configuration: true, 
          area: true,
          tower: { select: { name: true } },
        } 
      },
      activities: {
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      },
      siteVisits: {
        include: {
          project: { select: { id: true, name: true } },
        },
        orderBy: { scheduledDate: 'desc' },
        take: 10,
      },
    },
  });
  
  if (!lead) {
    return NextResponse.json(
      { success: false, error: 'Lead not found' },
      { status: 404 }
    );
  }
  
  // Check ownership for non-admin users
  if (!user.permissions.includes('leads.view_all')) {
    const canView = 
      lead.assignedToId === user.id ||
      user.permissions.includes('leads.view_team');
    
    if (!canView) {
      return NextResponse.json(
        { success: false, error: 'Access denied to this lead' },
        { status: 403 }
      );
    }
  }
  
  return NextResponse.json({ success: true, data: lead });
});

// ============================================
// PUT /api/v2/leads/[id] - Update lead
// ============================================
export const PUT = withAPI({
  ...API_PRESETS.WRITE,
  permissions: ['leads.update', 'leads.update_own'],
  auditModule: 'leads',
})(async (request: AuthenticatedRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const body = await request.json();
  const user = request.user;
  
  // Get current lead state
  const currentLead = await db.lead.findUnique({
    where: { id },
    select: { id: true, status: true, assignedToId: true },
  });
  
  if (!currentLead) {
    return NextResponse.json(
      { success: false, error: 'Lead not found' },
      { status: 404 }
    );
  }
  
  // Check ownership for update_own permission
  if (!user.permissions.includes('leads.update') && 
      user.permissions.includes('leads.update_own') &&
      currentLead.assignedToId !== user.id) {
    return NextResponse.json(
      { success: false, error: 'Can only update own leads' },
      { status: 403 }
    );
  }
  
  // Prepare update data
  const updateData: Record<string, unknown> = { ...body };
  
  // Handle status change
  if (body.status && currentLead.status !== body.status) {
    // Log status change activity
    await db.leadActivity.create({
      data: {
        leadId: id,
        type: 'STATUS_CHANGE',
        subject: `Status changed from ${currentLead.status} to ${body.status}`,
        oldStatus: currentLead.status,
        newStatus: body.status,
        performedById: user.id,
      },
    });
    
    // Handle conversion to customer
    if (body.status === 'BOOKED') {
      updateData.convertedAt = new Date();
    }
  }
  
  // Handle assignment
  if (body.assignedToId && body.assignedToId !== currentLead.assignedToId) {
    updateData.assignedById = user.id;
    updateData.assignedAt = new Date();
    
    await db.leadActivity.create({
      data: {
        leadId: id,
        type: 'ASSIGNMENT',
        subject: `Lead reassigned`,
        performedById: user.id,
      },
    });
  }
  
  // Update lead
  const lead = await db.lead.update({
    where: { id },
    data: updateData,
    include: {
      project: { select: { id: true, name: true } },
    },
  });
  
  // Invalidate cache
  await CacheService.del(`${CACHE_PREFIXES.LEAD}${id}`);
  await CacheService.delPattern(`${CACHE_PREFIXES.LEAD}list:*`);
  
  return NextResponse.json({
    success: true,
    data: lead,
    message: 'Lead updated successfully',
  });
});

// ============================================
// DELETE /api/v2/leads/[id] - Delete lead
// ============================================
export const DELETE = withAPI({
  ...API_PRESETS.DELETE,
  permissions: ['leads.delete'],
  auditModule: 'leads',
})(async (request: AuthenticatedRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  
  // Check if lead exists and can be deleted
  const lead = await db.lead.findUnique({
    where: { id },
    select: { id: true, status: true, _count: { select: { siteVisits: true } } },
  });
  
  if (!lead) {
    return NextResponse.json(
      { success: false, error: 'Lead not found' },
      { status: 404 }
    );
  }
  
  // Prevent deletion of converted leads
  if (lead.status === 'BOOKED' || lead.status === 'CONVERTED') {
    return NextResponse.json(
      { success: false, error: 'Cannot delete converted leads' },
      { status: 400 }
    );
  }
  
  // Delete related records first
  await db.leadActivity.deleteMany({ where: { leadId: id } });
  await db.siteVisit.deleteMany({ where: { leadId: id } });
  
  // Delete lead
  await db.lead.delete({ where: { id } });
  
  // Invalidate cache
  await CacheService.del(`${CACHE_PREFIXES.LEAD}${id}`);
  await CacheService.delPattern(`${CACHE_PREFIXES.LEAD}list:*`);
  
  return NextResponse.json({
    success: true,
    message: 'Lead deleted successfully',
  });
});
