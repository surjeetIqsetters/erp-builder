import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

// GET /api/platform/billing - Platform billing data
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    
    if (user.roleCode !== 'PLATFORM_OWNER' && user.roleCode !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    // Get all invoices with tenant info
    const whereClause: Record<string, unknown> = {};
    if (status && ['DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED'].includes(status)) {
      whereClause.status = status;
    }

    const invoices = await db.tenantInvoice.findMany({
      where: whereClause,
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slug: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    // Get all payments
    const payments = await db.tenantPayment.findMany({
      include: {
        tenant: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    // Calculate stats
    const tenants = await db.tenant.findMany({
      include: {
        subscription: {
          include: { plan: true }
        }
      }
    });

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

    const arr = mrr * 12;

    // Calculate total revenue
    const completedPayments = await db.tenantPayment.findMany({
      where: { status: 'COMPLETED' }
    });
    const totalRevenue = completedPayments.reduce((sum, p) => sum + p.amount, 0);

    // Calculate pending invoices
    const pendingInvoices = await db.tenantInvoice.findMany({
      where: { status: { in: ['SENT', 'DRAFT'] } }
    });
    const pendingAmount = pendingInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);

    // Calculate overdue invoices
    const overdueInvoices = await db.tenantInvoice.findMany({
      where: { 
        status: 'OVERDUE',
        dueDate: { lt: new Date() }
      }
    });
    const overdueAmount = overdueInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);

    // Calculate this month's collection
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const thisMonthPayments = await db.tenantPayment.findMany({
      where: {
        status: 'COMPLETED',
        paidAt: { gte: startOfMonth }
      }
    });
    const collectedThisMonth = thisMonthPayments.reduce((sum, p) => sum + p.amount, 0);

    // Calculate last month's collection
    const startOfLastMonth = new Date(startOfMonth);
    startOfLastMonth.setMonth(startOfLastMonth.getMonth() - 1);
    
    const lastMonthPayments = await db.tenantPayment.findMany({
      where: {
        status: 'COMPLETED',
        paidAt: { gte: startOfLastMonth, lt: startOfMonth }
      }
    });
    const lastMonthCollection = lastMonthPayments.reduce((sum, p) => sum + p.amount, 0);

    // Calculate collection rate
    const totalInvoiceAmount = await db.tenantInvoice.aggregate({
      _sum: { totalAmount: true },
      where: { status: { notIn: ['DRAFT', 'CANCELLED'] } }
    });
    const totalPaidAmount = await db.tenantPayment.aggregate({
      _sum: { amount: true },
      where: { status: 'COMPLETED' }
    });
    const collectionRate = totalInvoiceAmount._sum.totalAmount 
      ? (totalPaidAmount._sum.amount || 0) / totalInvoiceAmount._sum.totalAmount * 100 
      : 0;

    // Get plan revenue distribution
    const plans = await db.subscriptionPlan.findMany({
      include: {
        subscriptions: {
          where: { status: 'ACTIVE' }
        }
      }
    });

    const planRevenue = plans.map(plan => {
      const planMrr = plan.subscriptions.reduce((sum, sub) => {
        const amount = sub.billingCycle === 'YEARLY' ? sub.finalAmount / 12 : sub.finalAmount;
        return sum + amount;
      }, 0);
      return {
        planCode: plan.code,
        planName: plan.name,
        subscribers: plan.subscriptions.length,
        mrr: planMrr,
        percentage: mrr > 0 ? (planMrr / mrr) * 100 : 0
      };
    });

    // Format invoices for response
    const formattedInvoices = invoices.map(inv => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      tenantId: inv.tenantId,
      tenantName: inv.tenant.name,
      tenantSlug: inv.tenant.slug,
      invoiceDate: inv.invoiceDate,
      dueDate: inv.dueDate,
      periodStart: inv.periodStart,
      periodEnd: inv.periodEnd,
      subtotal: inv.subtotal,
      taxAmount: inv.taxAmount,
      discountAmount: inv.discountAmount,
      totalAmount: inv.totalAmount,
      status: inv.status,
      lineItems: JSON.parse(inv.lineItems),
      paidAt: inv.paidAt,
      paymentReference: inv.paymentReference,
      pdfUrl: inv.pdfUrl,
      sentAt: inv.sentAt
    }));

    // Format payments for response
    const formattedPayments = payments.map(pay => ({
      id: pay.id,
      paymentNumber: pay.paymentNumber,
      tenantId: pay.tenantId,
      tenantName: pay.tenant.name,
      amount: pay.amount,
      paymentMethod: pay.paymentMethod,
      transactionId: pay.transactionId,
      gateway: pay.gateway,
      status: pay.status,
      paidAt: pay.paidAt,
      failedAt: pay.failedAt,
      refundedAt: pay.refundedAt
    }));

    // Payment gateway status (mock - would be from actual gateway integration)
    const paymentGatewayStatus = [
      { name: 'Razorpay', status: 'ACTIVE', lastTransaction: '2 mins ago' },
      { name: 'Stripe', status: 'ACTIVE', lastTransaction: '1 hour ago' },
    ];

    return NextResponse.json({
      stats: {
        mrr,
        arr,
        totalRevenue,
        pendingInvoices: pendingInvoices.length,
        pendingAmount,
        overdueInvoices: overdueInvoices.length,
        overdueAmount,
        collectedThisMonth,
        lastMonthCollection,
        collectionRate
      },
      invoices: formattedInvoices,
      payments: formattedPayments,
      planRevenue,
      paymentGatewayStatus
    });
  } catch (error) {
    console.error('Platform billing error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
