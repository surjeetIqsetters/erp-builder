import { NextRequest, NextResponse } from 'next/server';

// GET /api/admin/subscriptions - Get all subscriptions
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    // Mock subscriptions data
    const subscriptions = [
      {
        id: 'SUB-001',
        tenantName: 'Prestige Builders',
        plan: 'Enterprise',
        status: 'ACTIVE',
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        amount: 150000,
        billingCycle: 'MONTHLY',
        autoRenew: true,
      },
      {
        id: 'SUB-002',
        tenantName: 'Brigade Enterprises',
        plan: 'Professional',
        status: 'ACTIVE',
        startDate: '2024-02-01',
        endDate: '2025-01-31',
        amount: 100000,
        billingCycle: 'MONTHLY',
        autoRenew: true,
      },
      {
        id: 'SUB-003',
        tenantName: 'Sobha Developers',
        plan: 'Basic',
        status: 'PAST_DUE',
        startDate: '2023-06-01',
        endDate: '2024-05-31',
        amount: 50000,
        billingCycle: 'MONTHLY',
        autoRenew: false,
      },
      {
        id: 'SUB-004',
        tenantName: 'Godrej Properties',
        plan: 'Enterprise',
        status: 'CANCELLED',
        startDate: '2023-01-01',
        endDate: '2024-01-15',
        amount: 150000,
        billingCycle: 'ANNUAL',
        autoRenew: false,
      },
    ];

    // Filter by status if provided
    let filteredSubscriptions = subscriptions;
    if (status && status !== 'all') {
      filteredSubscriptions = subscriptions.filter(s => s.status === status);
    }

    return NextResponse.json({
      success: true,
      data: {
        subscriptions: filteredSubscriptions,
        pagination: {
          page,
          limit,
          total: filteredSubscriptions.length,
          totalPages: Math.ceil(filteredSubscriptions.length / limit),
        },
      },
    });
  } catch (error) {
    console.error('Error fetching subscriptions:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch subscriptions' },
      { status: 500 }
    );
  }
}
