import { NextRequest, NextResponse } from 'next/server';

// GET /api/finance/overdue - Get overdue accounts
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    // Mock overdue accounts data
    const accounts = [
      {
        id: 'OA-001',
        customerId: 'CUST-001',
        customerName: 'Rajesh Kumar',
        phone: '+91-9876543210',
        email: 'rajesh.kumar@email.com',
        projectName: 'Prestige Lakeside',
        unitNumber: 'A-1204',
        amount: 2500000,
        dueDate: '2024-01-15',
        daysOverdue: 60,
        lastPaymentDate: '2024-01-15',
        lastPaymentAmount: 500000,
        status: 'CRITICAL',
        assignedTo: 'Collections Executive',
      },
      {
        id: 'OA-002',
        customerId: 'CUST-002',
        customerName: 'Priya Patel',
        phone: '+91-9876543211',
        email: 'priya.patel@email.com',
        projectName: 'Brigade Gateway',
        unitNumber: 'B-803',
        amount: 1200000,
        dueDate: '2024-02-01',
        daysOverdue: 42,
        lastPaymentDate: '2024-02-01',
        lastPaymentAmount: 300000,
        status: 'CRITICAL',
        assignedTo: 'Collections Executive',
      },
      {
        id: 'OA-003',
        customerId: 'CUST-003',
        customerName: 'Suresh Reddy',
        phone: '+91-9876543212',
        email: 'suresh.reddy@email.com',
        projectName: 'Urban Heights',
        unitNumber: 'C-1502',
        amount: 800000,
        dueDate: '2024-02-15',
        daysOverdue: 28,
        lastPaymentDate: '2024-02-15',
        lastPaymentAmount: 200000,
        status: 'OVERDUE',
        assignedTo: 'Collections Executive',
      },
      {
        id: 'OA-004',
        customerId: 'CUST-004',
        customerName: 'Meena Kumari',
        phone: '+91-9876543213',
        email: 'meena.kumari@email.com',
        projectName: 'Prestige Lakeside',
        unitNumber: 'D-901',
        amount: 3500000,
        dueDate: '2024-01-01',
        daysOverdue: 74,
        lastPaymentDate: '2023-12-20',
        lastPaymentAmount: 750000,
        status: 'CRITICAL',
        assignedTo: 'Collections Manager',
      },
    ];

    // Calculate stats
    const stats = {
      totalOverdue: accounts.reduce((sum, acc) => sum + acc.amount, 0),
      totalAccounts: accounts.length,
      criticalAccounts: accounts.filter(a => a.status === 'CRITICAL').length,
      overdueAccounts: accounts.filter(a => a.status === 'OVERDUE').length,
    };

    return NextResponse.json({
      success: true,
      data: {
        accounts,
        stats,
        pagination: {
          page,
          limit,
          total: accounts.length,
          totalPages: Math.ceil(accounts.length / limit),
        },
      },
    });
  } catch (error) {
    console.error('Error fetching overdue accounts:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch overdue accounts' },
      { status: 500 }
    );
  }
}
