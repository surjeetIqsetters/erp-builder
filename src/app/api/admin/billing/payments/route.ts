import { NextRequest, NextResponse } from 'next/server';

// GET /api/admin/billing/payments - Get all payments
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    // Mock payments data
    const payments = [
      {
        id: 'PAY-001',
        paymentNumber: 'PAY-2024-0001',
        invoiceId: 'INV-001',
        tenantName: 'Prestige Builders',
        tenantId: 'TEN-001',
        amount: 150000,
        method: 'BANK_TRANSFER',
        status: 'SUCCESS',
        transactionId: 'TXN-2024-ABC123',
        paymentMethod: 'Bank Transfer',
        createdAt: '2024-03-14T10:30:00Z',
      },
      {
        id: 'PAY-002',
        paymentNumber: 'PAY-2024-0002',
        invoiceId: 'INV-004',
        tenantName: 'Sobha Developers',
        tenantId: 'TEN-003',
        amount: 80000,
        method: 'UPI',
        status: 'SUCCESS',
        transactionId: 'TXN-2024-DEF456',
        paymentMethod: 'UPI',
        createdAt: '2024-03-12T14:20:00Z',
      },
      {
        id: 'PAY-003',
        paymentNumber: 'PAY-2024-0003',
        invoiceId: 'INV-005',
        tenantName: 'Brigade Enterprises',
        tenantId: 'TEN-002',
        amount: 200000,
        method: 'CARD',
        status: 'PENDING',
        transactionId: 'TXN-2024-GHI789',
        paymentMethod: 'Credit Card',
        createdAt: '2024-03-15T09:15:00Z',
      },
      {
        id: 'PAY-004',
        paymentNumber: 'PAY-2024-0004',
        invoiceId: 'INV-006',
        tenantName: 'Prestige Builders',
        tenantId: 'TEN-001',
        amount: 50000,
        method: 'BANK_TRANSFER',
        status: 'REFUNDED',
        transactionId: 'TXN-2024-JKL012',
        paymentMethod: 'Bank Transfer',
        createdAt: '2024-03-10T11:45:00Z',
      },
      {
        id: 'PAY-005',
        paymentNumber: 'PAY-2024-0005',
        invoiceId: 'INV-007',
        tenantName: 'Godrej Properties',
        tenantId: 'TEN-004',
        amount: 120000,
        method: 'UPI',
        status: 'FAILED',
        transactionId: 'TXN-2024-MNO345',
        paymentMethod: 'UPI',
        createdAt: '2024-03-08T16:30:00Z',
      },
    ];

    // Filter by status if provided
    let filteredPayments = payments;
    if (status && status !== 'all') {
      filteredPayments = payments.filter(p => p.status === status);
    }

    return NextResponse.json({
      success: true,
      data: {
        payments: filteredPayments,
        pagination: {
          page,
          limit,
          total: filteredPayments.length,
          totalPages: Math.ceil(filteredPayments.length / limit),
        },
      },
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch payments' },
      { status: 500 }
    );
  }
}
