// Super Admin Stats API
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    // Get tenant stats
    const totalTenants = await db.tenant.count();
    const activeTenants = await db.tenant.count({ where: { status: 'ACTIVE' } });
    const trialTenants = await db.tenant.count({ where: { status: 'TRIAL' } });
    const suspendedTenants = await db.tenant.count({ where: { status: 'SUSPENDED' } });
    const cancelledTenants = await db.tenant.count({ where: { status: 'CANCELLED' } });

    // Get subscription stats
    const activeSubscriptions = await db.subscription.count({ where: { status: 'ACTIVE' } });
    const pastDueSubscriptions = await db.subscription.count({ where: { status: 'PAST_DUE' } });

    // Calculate MRR (Monthly Recurring Revenue)
    const subscriptions = await db.subscription.findMany({
      where: { status: 'ACTIVE' },
      include: { plan: true },
    });

    let mrr = 0;
    subscriptions.forEach(sub => {
      if (sub.billingCycle === 'YEARLY') {
        mrr += sub.finalAmount / 12;
      } else {
        mrr += sub.finalAmount;
      }
    });

    // Get payment stats
    const totalPayments = await db.tenantPayment.aggregate({
      where: { status: 'COMPLETED' },
      _sum: { amount: true },
    });

    const paymentsThisMonth = await db.tenantPayment.aggregate({
      where: {
        status: 'COMPLETED',
        paidAt: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        },
      },
      _sum: { amount: true },
    });

    // Get usage stats
    const totalUsers = await db.userTenant.count({ where: { isActive: true } });
    
    const latestUsage = await db.tenantUsage.findMany({
      where: { date: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
    });

    const totalProperties = latestUsage.reduce((sum, u) => sum + u.propertyCount, 0);
    const totalProjects = latestUsage.reduce((sum, u) => sum + u.projectCount, 0);
    const storageUsedMB = latestUsage.reduce((sum, u) => sum + u.storageUsedMB, 0);

    // Get recent tenants
    const recentTenants = await db.tenant.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        subscription: { include: { plan: true } },
        _count: { select: { users: true } },
      },
    });

    // Get recent payments
    const recentPayments = await db.tenantPayment.findMany({
      take: 5,
      where: { status: 'COMPLETED' },
      orderBy: { paidAt: 'desc' },
      include: { tenant: { select: { name: true, email: true } } },
    });

    // Revenue by month (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    const monthlyPayments = await db.tenantPayment.findMany({
      where: {
        status: 'COMPLETED',
        paidAt: { gte: sixMonthsAgo },
      },
    });

    const revenueByMonth: Record<string, number> = {};
    monthlyPayments.forEach(payment => {
      if (payment.paidAt) {
        const monthKey = payment.paidAt.toISOString().slice(0, 7);
        revenueByMonth[monthKey] = (revenueByMonth[monthKey] || 0) + payment.amount;
      }
    });

    const revenueChart = Object.entries(revenueByMonth)
      .map(([month, revenue]) => ({ month, revenue }))
      .sort((a, b) => a.month.localeCompare(b.month));

    // Tenants by plan
    const tenantsByPlan = await db.subscription.groupBy({
      by: ['planId'],
      where: { status: 'ACTIVE' },
      _count: { id: true },
    });

    const planNames = await db.subscriptionPlan.findMany({
      select: { id: true, name: true },
    });

    const tenantDistribution = tenantsByPlan.map(item => ({
      name: planNames.find(p => p.id === item.planId)?.name || 'Unknown',
      count: item._count.id,
    }));

    return NextResponse.json({
      success: true,
      data: {
        tenants: {
          total: totalTenants,
          active: activeTenants,
          trial: trialTenants,
          suspended: suspendedTenants,
          cancelled: cancelledTenants,
        },
        subscriptions: {
          active: activeSubscriptions,
          pastDue: pastDueSubscriptions,
        },
        revenue: {
          mrr,
          arr: mrr * 12,
          totalRevenue: totalPayments._sum.amount || 0,
          thisMonth: paymentsThisMonth._sum.amount || 0,
          chart: revenueChart,
        },
        usage: {
          totalUsers,
          totalProperties,
          totalProjects,
          storageUsedMB,
        },
        distribution: tenantDistribution,
        recentTenants: recentTenants.map(t => ({
          id: t.id,
          name: t.name,
          email: t.email,
          status: t.status,
          plan: t.subscription?.plan?.name || 'No Plan',
          users: t._count.users,
          createdAt: t.createdAt,
        })),
        recentPayments: recentPayments.map(p => ({
          id: p.id,
          paymentNumber: p.paymentNumber,
          amount: p.amount,
          tenant: p.tenant?.name,
          paidAt: p.paidAt,
        })),
      },
    });
  } catch (error) {
    console.error('Error fetching super admin stats:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}
