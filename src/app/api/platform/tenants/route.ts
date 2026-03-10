import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

// GET /api/platform/tenants - List all tenants
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    
    if (user.roleCode !== 'PLATFORM_OWNER' && user.roleCode !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    // Build where clause
    const where: Record<string, unknown> = {};
    if (status && ['TRIAL', 'ACTIVE', 'SUSPENDED', 'CANCELLED'].includes(status)) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } }
      ];
    }

    const [tenants, total] = await Promise.all([
      db.tenant.findMany({
        where,
        include: {
          subscription: {
            include: { plan: true }
          },
          _count: {
            select: { users: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      db.tenant.count({ where })
    ]);

    return NextResponse.json({
      tenants: tenants.map(t => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        email: t.email,
        phone: t.phone,
        logo: t.logo,
        status: t.status,
        isActive: t.isActive,
        companySize: t.companySize,
        maxUsers: t.maxUsers,
        maxProjects: t.maxProjects,
        trialEndsAt: t.trialEndsAt,
        createdAt: t.createdAt,
        usersCount: t._count.users,
        subscription: t.subscription ? {
          id: t.subscription.id,
          planName: t.subscription.plan.name,
          billingCycle: t.subscription.billingCycle,
          status: t.subscription.status,
          finalAmount: t.subscription.finalAmount,
          endDate: t.subscription.endDate
        } : null
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get tenants error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/platform/tenants - Create new tenant
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    
    if (user.roleCode !== 'PLATFORM_OWNER' && user.roleCode !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = await request.json();
    const {
      name,
      slug,
      email,
      phone,
      address,
      city,
      state,
      country,
      pincode,
      gstNumber,
      panNumber,
      industry,
      companySize,
      planId,
      billingCycle = 'MONTHLY',
      trialDays = 14
    } = body;

    // Validate required fields
    if (!name || !slug || !email) {
      return NextResponse.json({ 
        error: 'Name, slug, and email are required' 
      }, { status: 400 });
    }

    // Check if slug already exists
    const existingSlug = await db.tenant.findUnique({
      where: { slug }
    });
    if (existingSlug) {
      return NextResponse.json({ error: 'Slug already exists' }, { status: 400 });
    }

    // Check if email already exists
    const existingEmail = await db.tenant.findFirst({
      where: { email }
    });
    if (existingEmail) {
      return NextResponse.json({ error: 'Email already exists' }, { status: 400 });
    }

    // Get plan details if provided
    let plan = null;
    if (planId) {
      plan = await db.subscriptionPlan.findUnique({
        where: { id: planId }
      });
    }

    // Create tenant with optional trial
    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + trialDays);

    const tenant = await db.tenant.create({
      data: {
        name,
        slug,
        email,
        phone,
        address,
        city,
        state,
        country: country || 'India',
        pincode,
        gstNumber,
        panNumber,
        industry,
        companySize,
        status: 'TRIAL',
        trialEndsAt,
        maxUsers: plan?.maxUsers || 10,
        maxProjects: plan?.maxProjects || 5,
        maxProperties: plan?.maxProperties || 100,
        maxStorageMB: plan?.maxStorageMB || 1000
      }
    });

    // Create subscription if plan provided
    if (plan) {
      const startDate = new Date();
      const endDate = new Date();
      if (billingCycle === 'YEARLY') {
        endDate.setFullYear(endDate.getFullYear() + 1);
      } else {
        endDate.setMonth(endDate.getMonth() + 1);
      }

      await db.subscription.create({
        data: {
          tenantId: tenant.id,
          planId: plan.id,
          billingCycle,
          startDate,
          endDate,
          baseAmount: billingCycle === 'YEARLY' ? plan.priceYearly : plan.priceMonthly,
          finalAmount: billingCycle === 'YEARLY' ? plan.priceYearly : plan.priceMonthly,
          status: 'TRIAL',
          trialUsed: true
        }
      });
    }

    return NextResponse.json({ 
      message: 'Tenant created successfully',
      tenant 
    }, { status: 201 });
  } catch (error) {
    console.error('Create tenant error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
