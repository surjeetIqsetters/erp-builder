/**
 * Payment Gateway API
 * 
 * Handles payment order creation, verification, and transaction management
 * Supports: Razorpay, PayTM, PhonePe, Stripe
 * 
 * Architecture:
 * - Problem: Customers need to make payments online via multiple payment methods
 * - Users: End Customers, Finance Managers
 * - Data: PaymentGatewayTransaction model
 * - Security: Idempotency keys, webhook signature verification, rate limiting
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth, optionalAuth } from '@/lib/auth/cookies';

// Generate unique transaction ID
function generateTransactionId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `TXN${timestamp}${random}`.toUpperCase();
}

// Generate unique order ID
function generateOrderId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 6);
  return `ORD${timestamp}${random}`.toUpperCase();
}

/**
 * GET /api/payments/gateway
 * List all payment gateway transactions with filters
 */
export async function GET(request: NextRequest) {
  try {
    const user = await optionalAuth();
    
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status');
    const gateway = searchParams.get('gateway');
    const bookingId = searchParams.get('bookingId');
    const customerId = searchParams.get('customerId');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    const where: Record<string, unknown> = {};
    
    if (status) where.status = status;
    if (gateway) where.gateway = gateway;
    if (bookingId) where.bookingId = bookingId;
    if (customerId) where.customerId = customerId;

    const [transactions, total] = await Promise.all([
      db.paymentGatewayTransaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      db.paymentGatewayTransaction.count({ where }),
    ]);

    // Calculate summary stats
    const stats = await db.paymentGatewayTransaction.aggregate({
      where,
      _sum: {
        amount: true,
        gatewayFee: true,
        netAmount: true,
      },
      _count: {
        id: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        transactions,
        total,
        stats: {
          totalAmount: stats._sum.amount || 0,
          totalFees: stats._sum.gatewayFee || 0,
          netAmount: stats._sum.netAmount || 0,
          count: stats._count.id,
        },
      },
    });
  } catch (error) {
    console.error('Payment Gateway GET Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch transactions' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/payments/gateway
 * Create a new payment order
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();

    const {
      amount,
      currency = 'INR',
      gateway = 'RAZORPAY',
      bookingId,
      paymentScheduleId,
      customerId,
      customerEmail,
      customerPhone,
      customerName,
      notes,
    } = body;

    // Validation
    if (!amount || amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid amount' },
        { status: 400 }
      );
    }

    if (!customerId && !bookingId) {
      return NextResponse.json(
        { success: false, error: 'Customer ID or Booking ID is required' },
        { status: 400 }
      );
    }

    // Generate IDs
    const transactionId = generateTransactionId();
    const orderId = generateOrderId();

    // In production, this would call the actual payment gateway API
    // For now, we simulate the gateway response
    let gatewayOrderId: string | null = null;
    let gatewayResponse: Record<string, unknown> = {};

    switch (gateway) {
      case 'RAZORPAY':
        // Simulated Razorpay order creation
        gatewayOrderId = `order_${Date.now()}`;
        gatewayResponse = {
          id: gatewayOrderId,
          entity: 'order',
          amount: amount * 100, // Razorpay uses paise
          currency,
          status: 'created',
        };
        break;

      case 'PAYTM':
        gatewayOrderId = `PAYTM_${Date.now()}`;
        gatewayResponse = {
          orderId: gatewayOrderId,
          txnAmount: amount,
          currency,
        };
        break;

      case 'PHONEPE':
        gatewayOrderId = `PHONEPE_${Date.now()}`;
        gatewayResponse = {
          merchantOrderId: gatewayOrderId,
          amount: amount * 100, // PhonePe uses paise
        };
        break;

      case 'STRIPE':
        gatewayOrderId = `cs_${Date.now()}`;
        gatewayResponse = {
          id: gatewayOrderId,
          object: 'checkout.session',
          amount_total: amount * 100,
          currency: currency.toLowerCase(),
        };
        break;

      default:
        return NextResponse.json(
          { success: false, error: 'Unsupported payment gateway' },
          { status: 400 }
        );
    }

    // Create transaction record
    const transaction = await db.paymentGatewayTransaction.create({
      data: {
        transactionId,
        orderId,
        bookingId,
        paymentScheduleId,
        customerId,
        amount,
        currency,
        gateway,
        gatewayOrderId,
        status: 'PENDING',
        notes: notes ? JSON.stringify(notes) : null,
      },
    });

    // Prepare gateway-specific checkout data
    const checkoutData = {
      transactionId,
      orderId,
      gatewayOrderId,
      amount,
      currency,
      gateway,
      // Gateway-specific configurations
      ...(gateway === 'RAZORPAY' && {
        key: process.env.RAZORPAY_KEY_ID || 'rzp_test_123456',
        name: 'Real Estate ERP',
        description: `Payment for Booking ${bookingId || 'N/A'}`,
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: customerPhone,
        },
        theme: {
          color: '#3399cc',
        },
      }),
    };

    return NextResponse.json({
      success: true,
      data: {
        transaction,
        checkoutData,
        gatewayResponse,
      },
    });
  } catch (error) {
    console.error('Payment Gateway POST Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create payment order' },
      { status: 500 }
    );
  }
}
