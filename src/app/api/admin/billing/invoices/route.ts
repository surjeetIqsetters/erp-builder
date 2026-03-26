import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/admin/billing/invoices - Get all billing invoices
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    // Mock invoices data (in production, this would query the database)
    const invoices = [
      {
        id: 'INV-001',
        invoiceNumber: 'INV-2024-0001',
        tenantName: 'Prestige Builders',
        tenantId: 'TEN-001',
        amount: 150000,
        status: 'PAID',
        dueDate: '2024-03-15',
        invoiceDate: '2024-02-15',
        paidAt: '2024-03-14',
        periodStart: '2024-02-01',
        periodEnd: '2024-02-29',
        items: [
          { description: 'Basic Plan - Monthly', amount: 50000 },
          { description: 'Additional Users (20)', amount: 40000 },
          { description: 'Premium Support', amount: 60000 },
        ],
      },
      {
        id: 'INV-002',
        invoiceNumber: 'INV-2024-0002',
        tenantName: 'Brigade Enterprises',
        tenantId: 'TEN-002',
        amount: 250000,
        status: 'PENDING',
        dueDate: '2024-04-15',
        invoiceDate: '2024-03-15',
        periodStart: '2024-03-01',
        periodEnd: '2024-03-31',
        items: [
          { description: 'Enterprise Plan - Monthly', amount: 150000 },
          { description: 'Additional Modules', amount: 50000 },
          { description: 'Custom Integrations', amount: 50000 },
        ],
      },
      {
        id: 'INV-003',
        invoiceNumber: 'INV-2024-0003',
        tenantName: 'Sobha Developers',
        tenantId: 'TEN-003',
        amount: 180000,
        status: 'OVERDUE',
        dueDate: '2024-02-28',
        invoiceDate: '2024-01-28',
        periodStart: '2024-01-01',
        periodEnd: '2024-01-31',
        items: [
          { description: 'Professional Plan - Monthly', amount: 100000 },
          { description: 'Additional Storage', amount: 30000 },
          { description: 'SMS Gateway', amount: 50000 },
        ],
      },
    ];

    // Filter by status if provided
    let filteredInvoices = invoices;
    if (status && status !== 'all') {
      filteredInvoices = invoices.filter(inv => inv.status === status);
    }

    // Calculate stats
    const stats = {
      totalRevenue: invoices.reduce((sum, inv) => sum + inv.amount, 0),
      monthlyRevenue: invoices.filter(inv => inv.status === 'PAID').reduce((sum, inv) => sum + inv.amount, 0),
      invoicesPaid: invoices.filter(inv => inv.status === 'PAID').length,
      invoicesPending: invoices.filter(inv => inv.status === 'PENDING').length,
      invoicesOverdue: invoices.filter(inv => inv.status === 'OVERDUE').length,
      pendingAmount: invoices.filter(inv => inv.status === 'PENDING').reduce((sum, inv) => sum + inv.amount, 0),
      overdueAmount: invoices.filter(inv => inv.status === 'OVERDUE').reduce((sum, inv) => sum + inv.amount, 0),
      collectedThisMonth: invoices.filter(inv => inv.status === 'PAID').reduce((sum, inv) => sum + inv.amount, 0),
      failedPayments: 0,
      refundedAmount: 0,
      totalInvoices: invoices.length,
    };

    return NextResponse.json({
      success: true,
      data: {
        invoices: filteredInvoices,
        stats,
        pagination: {
          page,
          limit,
          total: filteredInvoices.length,
          totalPages: Math.ceil(filteredInvoices.length / limit),
        },
      },
    });
  } catch (error) {
    console.error('Error fetching invoices:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch invoices' },
      { status: 500 }
    );
  }
}
