// Super Admin Subscription Plans API
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET - List all subscription plans
export async function GET(request: NextRequest) {
  try {
    const plans = await db.subscriptionPlan.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: {
          select: { subscriptions: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: plans.map(p => ({
        id: p.id,
        name: p.name,
        code: p.code,
        description: p.description,
        priceMonthly: p.priceMonthly,
        priceYearly: p.priceYearly,
        currency: p.currency,
        features: JSON.parse(p.features || '[]'),
        maxUsers: p.maxUsers,
        maxProjects: p.maxProjects,
        maxProperties: p.maxProperties,
        maxStorageMB: p.maxStorageMB,
        modules: p.modules ? JSON.parse(p.modules) : [],
        supportLevel: p.supportLevel,
        slaHours: p.slaHours,
        isActive: p.isActive,
        sortOrder: p.sortOrder,
        subscribers: p._count.subscriptions,
        createdAt: p.createdAt,
      })),
    });
  } catch (error) {
    console.error('Error fetching plans:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch plans' },
      { status: 500 }
    );
  }
}

// POST - Create new subscription plan
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      name,
      code,
      description,
      priceMonthly,
      priceYearly,
      currency = 'INR',
      features,
      maxUsers,
      maxProjects,
      maxProperties,
      maxStorageMB,
      modules,
      supportLevel = 'EMAIL',
      slaHours = 48,
      sortOrder = 0,
    } = body;

    // Check if code already exists
    const existing = await db.subscriptionPlan.findUnique({
      where: { code },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: 'Plan code already exists' },
        { status: 400 }
      );
    }

    const plan = await db.subscriptionPlan.create({
      data: {
        name,
        code,
        description,
        priceMonthly,
        priceYearly,
        currency,
        features: JSON.stringify(features || []),
        maxUsers,
        maxProjects,
        maxProperties,
        maxStorageMB,
        modules: modules ? JSON.stringify(modules) : null,
        supportLevel,
        slaHours,
        sortOrder,
      },
    });

    return NextResponse.json({
      success: true,
      data: plan,
      message: 'Plan created successfully',
    });
  } catch (error) {
    console.error('Error creating plan:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create plan' },
      { status: 500 }
    );
  }
}
