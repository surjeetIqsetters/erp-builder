// Super Admin Tenants API
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword } from '@/lib/auth/password';

// GET - List all tenants
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const planId = searchParams.get('planId') || '';

    const skip = (page - 1) * limit;

    const where: any = {};
    
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { slug: { contains: search } },
      ];
    }
    
    if (status) {
      where.status = status;
    }

    if (planId) {
      where.subscription = { planId };
    }

    const [tenants, total] = await Promise.all([
      db.tenant.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          subscription: {
            include: { plan: true },
          },
          _count: {
            select: { users: true },
          },
        },
      }),
      db.tenant.count({ where }),
    ]);

    // Get usage stats for each tenant
    const tenantIds = tenants.map(t => t.id);
    const usageStats = await db.tenantUsage.groupBy({
      by: ['tenantId'],
      where: { tenantId: { in: tenantIds } },
      _sum: {
        propertyCount: true,
        projectCount: true,
        leadCount: true,
        customerCount: true,
      },
    });

    const usageMap = new Map(usageStats.map(u => [u.tenantId, u]));

    return NextResponse.json({
      success: true,
      data: {
        tenants: tenants.map(t => ({
          id: t.id,
          name: t.name,
          slug: t.slug,
          email: t.email,
          phone: t.phone,
          logo: t.logo,
          status: t.status,
          isActive: t.isActive,
          plan: t.subscription?.plan?.name || 'No Plan',
          planId: t.subscription?.planId,
          mrr: t.subscription?.finalAmount || 0,
          subscriptionStatus: t.subscription?.status,
          users: t._count.users,
          properties: usageMap.get(t.id)?._sum.propertyCount || 0,
          projects: usageMap.get(t.id)?._sum.projectCount || 0,
          trialEndsAt: t.trialEndsAt,
          createdAt: t.createdAt,
        })),
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Error fetching tenants:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch tenants' },
      { status: 500 }
    );
  }
}

// POST - Create new tenant with admin user
export async function POST(request: NextRequest) {
  try {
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
      adminName,
      adminEmail,
      adminPassword,
      customLimits,
    } = body;

    // Validate required fields
    if (!name || !slug || !email || !adminName || !adminEmail || !adminPassword) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Check if slug already exists
    const existingSlug = await db.tenant.findUnique({
      where: { slug },
    });

    if (existingSlug) {
      return NextResponse.json(
        { success: false, error: 'Slug already exists' },
        { status: 400 }
      );
    }

    // Check if admin email already exists
    const existingUser = await db.user.findUnique({
      where: { email: adminEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'Admin email already registered' },
        { status: 400 }
      );
    }

    // Get plan details
    let plan = null;
    if (planId) {
      plan = await db.subscriptionPlan.findUnique({
        where: { id: planId },
      });
    }

    // Calculate subscription amount
    let baseAmount = 0;
    let finalAmount = 0;
    if (plan) {
      baseAmount = billingCycle === 'YEARLY' ? plan.priceYearly : plan.priceMonthly;
      finalAmount = baseAmount;
    }

    // Set trial end date (14 days from now)
    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + 14);

    // Create tenant with admin user and subscription
    const hashedPassword = await hashPassword(adminPassword);

    const result = await db.$transaction(async (tx) => {
      // Create tenant
      const tenant = await tx.tenant.create({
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
          maxUsers: customLimits?.maxUsers || plan?.maxUsers || 10,
          maxProjects: customLimits?.maxProjects || plan?.maxProjects || 5,
          maxProperties: customLimits?.maxProperties || plan?.maxProperties || 100,
          maxStorageMB: customLimits?.maxStorageMB || plan?.maxStorageMB || 1000,
        },
      });

      // Create admin user
      const adminUser = await tx.user.create({
        data: {
          email: adminEmail,
          passwordHash: hashedPassword,
          name: adminName,
          phone: phone,
          isActive: true,
          emailVerified: new Date(),
        },
      });

      // Create user-tenant relationship
      await tx.userTenant.create({
        data: {
          userId: adminUser.id,
          tenantId: tenant.id,
          role: 'OWNER',
          isPrimary: true,
        },
      });

      // Create user profile
      await tx.userProfile.create({
        data: {
          userId: adminUser.id,
          firstName: adminName.split(' ')[0],
          lastName: adminName.split(' ').slice(1).join(' '),
        },
      });

      // Create user preferences
      await tx.userPreference.create({
        data: {
          userId: adminUser.id,
        },
      });

      // Create subscription if plan selected
      if (plan) {
        const startDate = new Date();
        const endDate = new Date();
        if (billingCycle === 'YEARLY') {
          endDate.setFullYear(endDate.getFullYear() + 1);
        } else {
          endDate.setMonth(endDate.getMonth() + 1);
        }

        await tx.subscription.create({
          data: {
            tenantId: tenant.id,
            planId: plan.id,
            billingCycle,
            startDate,
            endDate,
            baseAmount,
            finalAmount,
            status: 'ACTIVE',
            autoRenew: true,
          },
        });
      }

      // Create default tenant settings
      await tx.tenantSetting.createMany({
        data: [
          { tenantId: tenant.id, key: 'timezone', value: 'Asia/Kolkata', category: 'general' },
          { tenantId: tenant.id, key: 'currency', value: 'INR', category: 'general' },
          { tenantId: tenant.id, key: 'dateFormat', value: 'DD/MM/YYYY', category: 'general' },
          { tenantId: tenant.id, key: 'emailNotifications', value: 'true', category: 'notifications' },
          { tenantId: tenant.id, key: 'smsNotifications', value: 'true', category: 'notifications' },
        ],
      });

      return tenant;
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: 'Tenant created successfully',
    });
  } catch (error) {
    console.error('Error creating tenant:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create tenant' },
      { status: 500 }
    );
  }
}
