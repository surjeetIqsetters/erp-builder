import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

// GET /api/platform/plans - List all subscription plans
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    
    if (user.roleCode !== 'PLATFORM_OWNER' && user.roleCode !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const plans = await db.subscriptionPlan.findMany({
      include: {
        _count: {
          select: { subscriptions: true }
        }
      },
      orderBy: { sortOrder: 'asc' }
    });

    return NextResponse.json({
      plans: plans.map(p => ({
        id: p.id,
        name: p.name,
        code: p.code,
        description: p.description,
        priceMonthly: p.priceMonthly,
        priceYearly: p.priceYearly,
        currency: p.currency,
        features: p.features,
        maxUsers: p.maxUsers,
        maxProjects: p.maxProjects,
        maxProperties: p.maxProperties,
        maxStorageMB: p.maxStorageMB,
        modules: p.modules,
        supportLevel: p.supportLevel,
        slaHours: p.slaHours,
        isActive: p.isActive,
        sortOrder: p.sortOrder,
        subscribers: p._count.subscriptions
      }))
    });
  } catch (error) {
    console.error('Get plans error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/platform/plans - Create new subscription plan
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    
    if (user.roleCode !== 'PLATFORM_OWNER') {
      return NextResponse.json({ error: 'Only Platform Owner can create plans' }, { status: 403 });
    }

    const body = await request.json();
    const {
      name,
      code,
      description,
      priceMonthly,
      priceYearly,
      currency,
      features,
      maxUsers,
      maxProjects,
      maxProperties,
      maxStorageMB,
      modules,
      supportLevel,
      slaHours,
      sortOrder
    } = body;

    // Validate required fields
    if (!name || !code || priceMonthly === undefined || priceYearly === undefined) {
      return NextResponse.json({ 
        error: 'Name, code, and pricing are required' 
      }, { status: 400 });
    }

    // Check if code already exists
    const existing = await db.subscriptionPlan.findUnique({
      where: { code }
    });
    if (existing) {
      return NextResponse.json({ error: 'Plan code already exists' }, { status: 400 });
    }

    const plan = await db.subscriptionPlan.create({
      data: {
        name,
        code,
        description,
        priceMonthly,
        priceYearly,
        currency: currency || 'INR',
        features: typeof features === 'object' ? JSON.stringify(features) : features,
        maxUsers: maxUsers || 10,
        maxProjects: maxProjects || 5,
        maxProperties: maxProperties || 100,
        maxStorageMB: maxStorageMB || 1000,
        modules,
        supportLevel: supportLevel || 'EMAIL',
        slaHours: slaHours || 48,
        sortOrder: sortOrder || 0
      }
    });

    return NextResponse.json({ 
      message: 'Plan created successfully',
      plan 
    }, { status: 201 });
  } catch (error) {
    console.error('Create plan error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH /api/platform/plans - Update subscription plan
export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    
    if (user.roleCode !== 'PLATFORM_OWNER') {
      return NextResponse.json({ error: 'Only Platform Owner can update plans' }, { status: 403 });
    }

    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json({ error: 'Plan ID is required' }, { status: 400 });
    }

    // Check plan exists
    const existing = await db.subscriptionPlan.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
    }

    // Prepare update data
    const data: Record<string, unknown> = {};
    if (updateData.name) data.name = updateData.name;
    if (updateData.description !== undefined) data.description = updateData.description;
    if (updateData.priceMonthly !== undefined) data.priceMonthly = updateData.priceMonthly;
    if (updateData.priceYearly !== undefined) data.priceYearly = updateData.priceYearly;
    if (updateData.features) data.features = typeof updateData.features === 'object' ? JSON.stringify(updateData.features) : updateData.features;
    if (updateData.maxUsers !== undefined) data.maxUsers = updateData.maxUsers;
    if (updateData.maxProjects !== undefined) data.maxProjects = updateData.maxProjects;
    if (updateData.maxProperties !== undefined) data.maxProperties = updateData.maxProperties;
    if (updateData.maxStorageMB !== undefined) data.maxStorageMB = updateData.maxStorageMB;
    if (updateData.modules !== undefined) data.modules = updateData.modules;
    if (updateData.supportLevel) data.supportLevel = updateData.supportLevel;
    if (updateData.slaHours !== undefined) data.slaHours = updateData.slaHours;
    if (updateData.isActive !== undefined) data.isActive = updateData.isActive;
    if (updateData.sortOrder !== undefined) data.sortOrder = updateData.sortOrder;

    const plan = await db.subscriptionPlan.update({
      where: { id },
      data
    });

    return NextResponse.json({ 
      message: 'Plan updated successfully',
      plan 
    });
  } catch (error) {
    console.error('Update plan error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
