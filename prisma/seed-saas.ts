// ============================================
// SaaS Seed Script
// Multi-tenant platform setup
// ============================================

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Subscription Plans
const SUBSCRIPTION_PLANS = [
  {
    name: 'Starter',
    code: 'STARTER',
    description: 'Perfect for small builders starting out',
    priceMonthly: 4999,
    priceYearly: 49990,
    features: [
      'Up to 10 users',
      'Up to 3 projects',
      'Up to 100 properties',
      'Lead management',
      'Basic reports',
      'Email support'
    ],
    maxUsers: 10,
    maxProjects: 3,
    maxProperties: 100,
    maxStorageMB: 500,
    supportLevel: 'EMAIL',
    slaHours: 48,
    sortOrder: 1
  },
  {
    name: 'Professional',
    code: 'PROFESSIONAL',
    description: 'For growing real estate businesses',
    priceMonthly: 14999,
    priceYearly: 149990,
    features: [
      'Up to 50 users',
      'Up to 10 projects',
      'Up to 1000 properties',
      'Advanced lead management',
      'Construction tracking',
      'Commission management',
      'Custom reports',
      'Priority support',
      'API access'
    ],
    maxUsers: 50,
    maxProjects: 10,
    maxProperties: 1000,
    maxStorageMB: 5000,
    supportLevel: 'PRIORITY',
    slaHours: 24,
    sortOrder: 2
  },
  {
    name: 'Enterprise',
    code: 'ENTERPRISE',
    description: 'For large real estate organizations',
    priceMonthly: 49999,
    priceYearly: 499990,
    features: [
      'Unlimited users',
      'Unlimited projects',
      'Unlimited properties',
      'All Professional features',
      'Multi-project analytics',
      'White-labeling',
      'Custom integrations',
      'Dedicated account manager',
      '24/7 phone support',
      'Custom training'
    ],
    maxUsers: 999999,
    maxProjects: 999999,
    maxProperties: 999999,
    maxStorageMB: 50000,
    supportLevel: 'DEDICATED',
    slaHours: 4,
    sortOrder: 3
  },
  {
    name: 'Custom',
    code: 'CUSTOM',
    description: 'Tailored solutions for unique needs',
    priceMonthly: 0,
    priceYearly: 0,
    features: [
      'Custom user limits',
      'Custom project limits',
      'Custom property limits',
      'All Enterprise features',
      'On-premise deployment option',
      'Custom SLA',
      'Dedicated infrastructure'
    ],
    maxUsers: 999999,
    maxProjects: 999999,
    maxProperties: 999999,
    maxStorageMB: 999999,
    supportLevel: 'DEDICATED',
    slaHours: 1,
    sortOrder: 4
  }
];

// Demo Tenants
const DEMO_TENANTS = [
  {
    name: 'ABC Builders Pvt Ltd',
    slug: 'abc-builders',
    email: 'admin@abcbuilders.com',
    phone: '+91-9876543210',
    city: 'Mumbai',
    state: 'Maharashtra',
    gstNumber: '27AABCA1234A1Z5',
    panNumber: 'AABCA1234A',
    industry: 'Real Estate',
    companySize: 'MEDIUM',
    planCode: 'PROFESSIONAL',
    billingCycle: 'YEARLY'
  },
  {
    name: 'XYZ Constructions',
    slug: 'xyz-constructions',
    email: 'info@xyzconstructions.com',
    phone: '+91-9876543211',
    city: 'Pune',
    state: 'Maharashtra',
    gstNumber: '27AABCX5678B1Z2',
    panNumber: 'AABCX5678B',
    industry: 'Construction',
    companySize: 'SMALL',
    planCode: 'STARTER',
    billingCycle: 'MONTHLY'
  },
  {
    name: 'Dream Home Developers',
    slug: 'dream-home',
    email: 'sales@dreamhome.com',
    phone: '+91-9876543212',
    city: 'Bangalore',
    state: 'Karnataka',
    gstNumber: '29AABCD9012C1Z3',
    panNumber: 'AABCD9012C',
    industry: 'Real Estate',
    companySize: 'LARGE',
    planCode: 'ENTERPRISE',
    billingCycle: 'YEARLY'
  },
  {
    name: 'Green Valley Projects',
    slug: 'green-valley',
    email: 'contact@greenvalley.in',
    phone: '+91-9876543213',
    city: 'Hyderabad',
    state: 'Telangana',
    gstNumber: '36AABCG3456D1Z4',
    panNumber: 'AABCG3456D',
    industry: 'Real Estate',
    companySize: 'MEDIUM',
    planCode: 'PROFESSIONAL',
    billingCycle: 'MONTHLY'
  },
  {
    name: 'Sunrise Properties',
    slug: 'sunrise-properties',
    email: 'info@sunriseproperties.com',
    phone: '+91-9876543214',
    city: 'Chennai',
    state: 'Tamil Nadu',
    gstNumber: '33AABCS7890E1Z5',
    panNumber: 'AABCS7890E',
    industry: 'Property Development',
    companySize: 'STARTUP',
    status: 'TRIAL',
    planCode: null
  }
];

async function main() {
  console.log('Starting SaaS seed...\n');

  // 1. Create Subscription Plans
  console.log('Creating subscription plans...');
  
  for (const plan of SUBSCRIPTION_PLANS) {
    const existing = await prisma.subscriptionPlan.findUnique({
      where: { code: plan.code }
    });

    if (existing) {
      await prisma.subscriptionPlan.update({
        where: { id: existing.id },
        data: {
          name: plan.name,
          description: plan.description,
          priceMonthly: plan.priceMonthly,
          priceYearly: plan.priceYearly,
          features: JSON.stringify(plan.features),
          maxUsers: plan.maxUsers,
          maxProjects: plan.maxProjects,
          maxProperties: plan.maxProperties,
          maxStorageMB: plan.maxStorageMB,
          supportLevel: plan.supportLevel,
          slaHours: plan.slaHours,
          sortOrder: plan.sortOrder
        }
      });
      console.log(`  Updated: ${plan.name}`);
    } else {
      await prisma.subscriptionPlan.create({
        data: {
          ...plan,
          features: JSON.stringify(plan.features)
        }
      });
      console.log(`  Created: ${plan.name}`);
    }
  }
  console.log('');

  // Get plan map
  const planMap: Record<string, string> = {};
  const plans = await prisma.subscriptionPlan.findMany();
  plans.forEach(p => { planMap[p.code] = p.id; });

  // 2. Create Demo Tenants
  console.log('Creating demo tenants...');
  
  for (const tenant of DEMO_TENANTS) {
    const existing = await prisma.tenant.findUnique({
      where: { slug: tenant.slug }
    });

    if (existing) {
      console.log(`  Already exists: ${tenant.name}`);
      continue;
    }

    // Create tenant
    const newTenant = await prisma.tenant.create({
      data: {
        name: tenant.name,
        slug: tenant.slug,
        email: tenant.email,
        phone: tenant.phone,
        city: tenant.city,
        state: tenant.state,
        gstNumber: tenant.gstNumber,
        panNumber: tenant.panNumber,
        industry: tenant.industry,
        companySize: tenant.companySize,
        status: tenant.status || 'ACTIVE',
        trialEndsAt: tenant.status === 'TRIAL' ? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) : null
      }
    });

    // Create subscription if plan specified
    if (tenant.planCode && planMap[tenant.planCode]) {
      const plan = plans.find(p => p.code === tenant.planCode);
      if (!plan) continue;

      const startDate = new Date();
      const endDate = new Date();
      if (tenant.billingCycle === 'YEARLY') {
        endDate.setFullYear(endDate.getFullYear() + 1);
      } else {
        endDate.setMonth(endDate.getMonth() + 1);
      }

      const baseAmount = tenant.billingCycle === 'YEARLY' ? plan.priceYearly : plan.priceMonthly;

      await prisma.subscription.create({
        data: {
          tenantId: newTenant.id,
          planId: planMap[tenant.planCode],
          billingCycle: tenant.billingCycle,
          startDate,
          endDate,
          baseAmount,
          finalAmount: baseAmount,
          status: tenant.status === 'TRIAL' ? 'TRIAL' : 'ACTIVE'
        }
      });
    }

    console.log(`  Created: ${tenant.name} (${tenant.planCode || 'Trial'})`);
  }
  console.log('');

  // 3. Create some usage data for demo tenants
  console.log('Creating usage data...');
  
  const allTenants = await prisma.tenant.findMany();
  
  for (const tenant of allTenants) {
    // Check if usage exists for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const existingUsage = await prisma.tenantUsage.findFirst({
      where: { tenantId: tenant.id, date: today }
    });

    if (!existingUsage) {
      await prisma.tenantUsage.create({
        data: {
          tenantId: tenant.id,
          date: today,
          activeUsers: Math.floor(Math.random() * 20) + 5,
          totalLogins: Math.floor(Math.random() * 100) + 20,
          leadCount: Math.floor(Math.random() * 500) + 100,
          customerCount: Math.floor(Math.random() * 200) + 50,
          propertyCount: Math.floor(Math.random() * 300) + 100,
          projectCount: Math.floor(Math.random() * 5) + 1,
          bookingCount: Math.floor(Math.random() * 50) + 10,
          storageUsedMB: Math.floor(Math.random() * 500) + 100
        }
      });
    }
  }
  console.log('Usage data created\n');

  console.log('========================================');
  console.log('SaaS Seed Complete!');
  console.log('========================================');
  console.log(`Plans: ${SUBSCRIPTION_PLANS.length}`);
  console.log(`Tenants: ${DEMO_TENANTS.length}`);
  console.log('========================================\n');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
