/**
 * Payment Initiation API
 * 
 * Handles payment initiation with redirect flow to payment gateway
 * Creates payment order and returns checkout URL for redirect
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth/cookies';

// Generate unique order ID
function generateOrderId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `PAY${timestamp}${random}`.toUpperCase();
}

// Generate idempotency key from request
function generateIdempotencyKey(body: any): string {
  const data = `${body.bookingId}-${body.amount}-${Date.now()}`;
  return Buffer.from(data).toString('base64').substring(0, 32);
}

/**
 * POST /api/payments/initiate
 * Initiate a payment and get redirect URL
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();

    const {
      bookingId,
      amount,
      currency = 'INR',
      gateway = 'razorpay',
      customerEmail,
      customerPhone,
      customerName,
      metadata = {},
    } = body;

    // Validation
    if (!amount || amount <= 0) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid amount' } },
        { status: 400 }
      );
    }

    if (!bookingId && !customerEmail) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Booking ID or customer email required' } },
        { status: 400 }
      );
    }

    // Validate gateway
    const supportedGateways = ['razorpay', 'paytm', 'phonepe'];
    if (!supportedGateways.includes(gateway.toLowerCase())) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Unsupported payment gateway' } },
        { status: 400 }
      );
    }

    // Check for idempotency - prevent duplicate orders
    const idempotencyKey = generateIdempotencyKey(body);
    const existingOrder = await db.paymentGatewayTransaction.findFirst({
      where: { 
        idempotencyKey,
        createdAt: { gte: new Date(Date.now() - 5 * 60 * 1000) } // 5 minutes
      }
    });

    if (existingOrder) {
      return NextResponse.json({
        success: true,
        data: {
          paymentId: existingOrder.transactionId,
          gatewayOrderId: existingOrder.gatewayOrderId,
          gatewaySession: {
            id: existingOrder.gatewayOrderId,
            checkoutUrl: `${process.env.NEXT_PUBLIC_APP_URL}/payment/checkout/${existingOrder.transactionId}`,
            expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
          },
        },
        message: 'Returning existing order (idempotent)',
      });
    }

    // Generate internal order ID
    const internalOrderId = generateOrderId();

    // Create checkout session
    let checkoutData: any = {
      amount: amount * 100, // Convert to smallest unit (paise)
      currency,
      receipt: internalOrderId,
      notes: {
        bookingId,
        userId: user.id,
        ...metadata,
      },
    };

    // Simulate gateway order creation based on gateway
    let gatewayOrderId: string;
    let gatewaySession: any;

    switch (gateway.toLowerCase()) {
      case 'razorpay':
        gatewayOrderId = `order_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        gatewaySession = {
          id: gatewayOrderId,
          checkoutUrl: `${process.env.NEXT_PUBLIC_APP_URL}/payment/checkout/${internalOrderId}`,
          gateway: 'razorpay',
          key: process.env.RAZORPAY_KEY_ID || 'rzp_test_demo',
          amount: checkoutData.amount,
          currency,
          name: 'Real Estate ERP',
          description: `Payment for Booking ${bookingId || 'N/A'}`,
          prefill: {
            name: customerName || user.name,
            email: customerEmail || user.email,
            contact: customerPhone || '',
          },
          theme: {
            color: '#0066cc',
          },
          handler: {
            url: `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/gateway/webhook`,
          },
        };
        break;

      case 'paytm':
        gatewayOrderId = `PAYTM_${Date.now()}`;
        gatewaySession = {
          id: gatewayOrderId,
          checkoutUrl: `${process.env.NEXT_PUBLIC_APP_URL}/payment/checkout/${internalOrderId}`,
          gateway: 'paytm',
          orderId: gatewayOrderId,
          txnAmount: amount,
          currency,
          customerId: user.id,
          callbackUrl: `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/gateway/webhook`,
        };
        break;

      case 'phonepe':
        gatewayOrderId = `PHONEPE_${Date.now()}`;
        gatewaySession = {
          id: gatewayOrderId,
          checkoutUrl: `${process.env.NEXT_PUBLIC_APP_URL}/payment/checkout/${internalOrderId}`,
          gateway: 'phonepe',
          merchantOrderId: gatewayOrderId,
          amount: checkoutData.amount,
          callbackUrl: `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/gateway/webhook`,
        };
        break;

      default:
        return NextResponse.json(
          { success: false, error: { code: 'GATEWAY_ERROR', message: 'Gateway configuration failed' } },
          { status: 500 }
        );
    }

    // Create transaction record
    const transaction = await db.paymentGatewayTransaction.create({
      data: {
        transactionId: internalOrderId,
        orderId: internalOrderId,
        bookingId,
        customerId: user.id,
        amount,
        currency,
        gateway: gateway.toUpperCase(),
        gatewayOrderId,
        status: 'PENDING',
        idempotencyKey,
        checkoutData: JSON.stringify(gatewaySession),
        metadata: JSON.stringify(metadata),
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        paymentId: transaction.transactionId,
        gatewayOrderId,
        gatewaySession,
      },
    }, { status: 201 });

  } catch (error) {
    console.error('Payment Initiation Error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to initiate payment' } },
      { status: 500 }
    );
  }
}

/**
 * GET /api/payments/initiate
 * Get supported gateways and configuration
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const gateway = searchParams.get('gateway');

    // Return gateway configuration
    const gateways = {
      razorpay: {
        name: 'Razorpay',
        enabled: !!process.env.RAZORPAY_KEY_ID,
        supportedMethods: ['upi', 'card', 'netbanking', 'wallet'],
        supportedCurrencies: ['INR'],
        feePercentage: 2.0,
      },
      paytm: {
        name: 'PayTM',
        enabled: !!process.env.PAYTM_MERCHANT_ID,
        supportedMethods: ['upi', 'card', 'netbanking', 'wallet'],
        supportedCurrencies: ['INR'],
        feePercentage: 1.99,
      },
      phonepe: {
        name: 'PhonePe',
        enabled: !!process.env.PHONEPE_MERCHANT_ID,
        supportedMethods: ['upi'],
        supportedCurrencies: ['INR'],
        feePercentage: 1.9,
      },
    };

    if (gateway && gateways[gateway.toLowerCase()]) {
      return NextResponse.json({
        success: true,
        data: gateways[gateway.toLowerCase()],
      });
    }

    return NextResponse.json({
      success: true,
      data: gateways,
    });

  } catch (error) {
    console.error('Gateway Config Error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to get gateway configuration' } },
      { status: 500 }
    );
  }
}
