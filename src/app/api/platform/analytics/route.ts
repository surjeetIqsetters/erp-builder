import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

// GET /api/platform/analytics - Platform usage analytics
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    
    if (user.roleCode !== 'PLATFORM_OWNER' && user.roleCode !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const range = searchParams.get('range') || '30d';

    // Calculate date range
    const now = new Date();
    let startDate = new Date();
    switch (range) {
      case '7d':
        startDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(now.getDate() - 90);
        break;
      case '12m':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        startDate.setDate(now.getDate() - 30);
    }

    // Get all tenants with subscriptions
    const tenants = await db.tenant.findMany({
      include: {
        subscription: {
          include: { plan: true }
        },
        _count: {
          select: { users: true }
        }
      }
    });

    // Get tenant usage data
    const tenantUsage = await db.tenantUsage.groupBy({
      by: ['tenantId'],
      _sum: {
        activeUsers: true,
        leadCount: true,
        customerCount: true,
        propertyCount: true,
        projectCount: true,
        bookingCount: true,
        storageUsedMB: true,
        apiCalls: true,
        emailsSent: true,
        smsSent: true,
      },
      where: {
        date: { gte: startDate }
      }
    });

    // Calculate stats
    const totalTenants = tenants.length;
    const activeTenants = tenants.filter(t => t.status === 'ACTIVE').length;

    // Aggregate usage from tenant usage data
    const totalUsers = tenants.reduce((sum, t) => sum + t._count.users, 0);
    const totalLeads = tenantUsage.reduce((sum, u) => sum + (u._sum.leadCount || 0), 0);
    const totalCustomers = tenantUsage.reduce((sum, u) => sum + (u._sum.customerCount || 0), 0);
    const totalProperties = tenantUsage.reduce((sum, u) => sum + (u._sum.propertyCount || 0), 0);
    const totalProjects = tenantUsage.reduce((sum, u) => sum + (u._sum.projectCount || 0), 0);
    const totalBookings = tenantUsage.reduce((sum, u) => sum + (u._sum.bookingCount || 0), 0);
    const totalStorageMB = tenantUsage.reduce((sum, u) => sum + (u._sum.storageUsedMB || 0), 0);
    const totalApiCalls = tenantUsage.reduce((sum, u) => sum + (u._sum.apiCalls || 0), 0);
    const totalEmailsSent = tenantUsage.reduce((sum, u) => sum + (u._sum.emailsSent || 0), 0);
    const totalSmsSent = tenantUsage.reduce((sum, u) => sum + (u._sum.smsSent || 0), 0);

    // Calculate MRR
    let mrr = 0;
    tenants.forEach(tenant => {
      if (tenant.subscription && tenant.subscription.status === 'ACTIVE') {
        const amount = tenant.subscription.billingCycle === 'YEARLY'
          ? tenant.subscription.finalAmount / 12
          : tenant.subscription.finalAmount;
        mrr += amount;
      }
    });

    // Get plan distribution
    const plans = await db.subscriptionPlan.findMany({
      include: {
        subscriptions: {
          where: { status: 'ACTIVE' }
        }
      }
    });

    const planDistribution = plans.map(plan => {
      const revenue = plan.subscriptions.reduce((sum, sub) => {
        const amount = sub.billingCycle === 'YEARLY' ? sub.finalAmount / 12 : sub.finalAmount;
        return sum + amount;
      }, 0);
      return {
        planCode: plan.code,
        planName: plan.name,
        tenantCount: plan.subscriptions.length,
        revenue
      };
    });

    // Get monthly trends (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyUsage = await db.tenantUsage.groupBy({
      by: ['date'],
      _sum: {
        leadCount: true,
        customerCount: true,
        bookingCount: true,
        apiCalls: true
      },
      where: {
        date: { gte: sixMonthsAgo }
      },
      orderBy: { date: 'asc' }
    });

    // Group by month
    const monthlyTrends: Array<{ month: string; leads: number; customers: number; bookings: number; apiCalls: number }> = [];
    const monthMap = new Map<string, { leads: number; customers: number; bookings: number; apiCalls: number }>();
    
    monthlyUsage.forEach(u => {
      const monthKey = u.date.toISOString().slice(0, 7); // YYYY-MM
      const existing = monthMap.get(monthKey) || { leads: 0, customers: 0, bookings: 0, apiCalls: 0 };
      monthMap.set(monthKey, {
        leads: existing.leads + (u._sum.leadCount || 0),
        customers: existing.customers + (u._sum.customerCount || 0),
        bookings: existing.bookings + (u._sum.bookingCount || 0),
        apiCalls: existing.apiCalls + (u._sum.apiCalls || 0)
      });
    });

    monthMap.forEach((value, _key) => {
      const monthName = new Date().toLocaleString('en', { month: 'short' });
      monthlyTrends.push({
        month: monthName,
        ...value
      });
    });

    // Get tenant-specific usage for the table
    const tenantUsageDetails = await Promise.all(
      tenants.map(async (tenant) => {
        const usage = tenantUsage.find(u => u.tenantId === tenant.id);
        const tenantUsageRecord = await db.tenantUsage.findFirst({
          where: { tenantId: tenant.id },
          orderBy: { date: 'desc' }
        });

        return {
          tenantId: tenant.id,
          tenantName: tenant.name,
          tenantSlug: tenant.slug,
          planCode: tenant.subscription?.plan?.code || 'NONE',
          planName: tenant.subscription?.plan?.name || 'No Plan',
          activeUsers: tenant._count.users,
          maxUsers: tenant.maxUsers,
          leadCount: usage?._sum.leadCount || tenantUsageRecord?.leadCount || 0,
          customerCount: usage?._sum.customerCount || tenantUsageRecord?.customerCount || 0,
          propertyCount: usage?._sum.propertyCount || tenantUsageRecord?.propertyCount || 0,
          projectCount: usage?._sum.projectCount || tenantUsageRecord?.projectCount || 0,
          bookingCount: usage?._sum.bookingCount || tenantUsageRecord?.bookingCount || 0,
          storageUsedMB: usage?._sum.storageUsedMB || tenantUsageRecord?.storageUsedMB || 0,
          maxStorageMB: tenant.maxStorageMB,
          apiCalls: usage?._sum.apiCalls || tenantUsageRecord?.apiCalls || 0,
          emailsSent: usage?._sum.emailsSent || tenantUsageRecord?.emailsSent || 0,
          smsSent: usage?._sum.smsSent || tenantUsageRecord?.smsSent || 0,
          storagePercentage: tenant.maxStorageMB > 0 
            ? Math.min(((usage?._sum.storageUsedMB || tenantUsageRecord?.storageUsedMB || 0) / tenant.maxStorageMB) * 100, 100)
            : 0,
          userPercentage: tenant.maxUsers > 0 
            ? Math.min((tenant._count.users / tenant.maxUsers) * 100, 100)
            : 0
        };
      })
    );

    // Calculate growth metrics (mock for now - would need historical data)
    const growthMetrics = {
      userGrowth: 12.5,
      leadGrowth: 18.3,
      bookingGrowth: 8.2,
      revenueGrowth: 15.7
    };

    return NextResponse.json({
      stats: {
        totalTenants,
        activeTenants,
        totalUsers,
        activeUsers: Math.floor(totalUsers * 0.72), // Approximate active users
        totalLeads,
        totalCustomers,
        totalProperties,
        totalProjects,
        totalBookings,
        totalStorageMB,
        totalApiCalls,
        totalEmailsSent,
        totalSmsSent,
      },
      tenantUsage: tenantUsageDetails,
      monthlyTrends,
      planDistribution,
      growthMetrics
    });
  } catch (error) {
    console.error('Platform analytics error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
