import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

// GET /api/platform/stats - Platform dashboard statistics
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    
    // Check if user is platform owner
    if (user.roleCode !== 'PLATFORM_OWNER' && user.roleCode !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Get tenant statistics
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

    // Calculate statistics
    const totalTenants = tenants.length;
    const activeTenants = tenants.filter(t => t.status === 'ACTIVE').length;
    const trialTenants = tenants.filter(t => t.status === 'TRIAL').length;
    const suspendedTenants = tenants.filter(t => t.status === 'SUSPENDED').length;

    // Calculate MRR (Monthly Recurring Revenue)
    let mrr = 0;
    tenants.forEach(tenant => {
      if (tenant.subscription && tenant.subscription.status === 'ACTIVE') {
        const amount = tenant.subscription.billingCycle === 'YEARLY'
          ? tenant.subscription.finalAmount / 12
          : tenant.subscription.finalAmount;
        mrr += amount;
      }
    });

    // Total users across all tenants
    const totalUsers = tenants.reduce((sum, t) => sum + t._count.users, 0);

    // Get subscription plan distribution
    const plans = await db.subscriptionPlan.findMany({
      include: {
        _count: { select: { subscriptions: true } }
      }
    });

    // Recent tenants (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentTenants = tenants.filter(t => new Date(t.createdAt) >= thirtyDaysAgo).length;

    // Get monthly revenue for last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    const payments = await db.tenantPayment.findMany({
      where: {
        status: 'COMPLETED',
        paidAt: { gte: sixMonthsAgo }
      }
    });

    // Group payments by month
    const monthlyRevenue: Record<string, number> = {};
    payments.forEach(payment => {
      if (payment.paidAt) {
        const monthKey = payment.paidAt.toISOString().slice(0, 7); // YYYY-MM
        monthlyRevenue[monthKey] = (monthlyRevenue[monthKey] || 0) + payment.amount;
      }
    });

    // Get resource usage across all tenants
    const usageStats = await db.tenantUsage.groupBy({
      by: ['tenantId'],
      _sum: {
        leadCount: true,
        customerCount: true,
        propertyCount: true,
        bookingCount: true
      }
    });

    const totalLeads = usageStats.reduce((sum, u) => sum + (u._sum.leadCount || 0), 0);
    const totalCustomers = usageStats.reduce((sum, u) => sum + (u._sum.customerCount || 0), 0);
    const totalProperties = usageStats.reduce((sum, u) => sum + (u._sum.propertyCount || 0), 0);
    const totalBookings = usageStats.reduce((sum, u) => sum + (u._sum.bookingCount || 0), 0);

    return NextResponse.json({
      tenants: {
        total: totalTenants,
        active: activeTenants,
        trial: trialTenants,
        suspended: suspendedTenants,
        recent: recentTenants
      },
      revenue: {
        mrr,
        monthlyRevenue
      },
      users: {
        total: totalUsers
      },
      resources: {
        leads: totalLeads,
        customers: totalCustomers,
        properties: totalProperties,
        bookings: totalBookings
      },
      plans: plans.map(p => ({
        id: p.id,
        name: p.name,
        code: p.code,
        priceMonthly: p.priceMonthly,
        subscribers: p._count.subscriptions
      }))
    });
  } catch (error) {
    console.error('Platform stats error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
