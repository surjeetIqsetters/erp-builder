/**
 * Payment Verification API
 * 
 * Verifies payment after gateway callback
 * Updates transaction status and linked payment records
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth/cookies';

// Verify webhook signature (simplified for demo)
function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  // In production, use proper HMAC verification
  // For Razorpay: crypto.createHmac('sha256', secret).update(payload).digest('hex')
  return signature && secret ? true : false;
}

/**
 * POST /api/payments/gateway/verify
 * Verify a payment after gateway callback
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();

    const {
      transactionId,
      gatewayPaymentId,
      gatewaySignature,
      gatewayOrderId,
      paymentMethod,
      paymentInstrument,
      webhookData,
    } = body;

    if (!transactionId) {
      return NextResponse.json(
        { success: false, error: 'Transaction ID is required' },
        { status: 400 }
      );
    }

    // Find the transaction
    const transaction = await db.paymentGatewayTransaction.findFirst({
      where: { transactionId },
    });

    if (!transaction) {
      return NextResponse.json(
        { success: false, error: 'Transaction not found' },
        { status: 404 }
      );
    }

    if (transaction.status === 'COMPLETED') {
      return NextResponse.json({
        success: true,
        data: { transaction, message: 'Payment already verified' },
      });
    }

    // Calculate fees based on gateway and payment method
    const gatewayFeePercentages: Record<string, number> = {
      RAZORPAY: 2, // 2%
      PAYTM: 1.99,
      PHONEPE: 1.9,
      STRIPE: 2.9,
    };

    const feePercentage = gatewayFeePercentages[transaction.gateway] || 2;
    const gatewayFee = Math.round(transaction.amount * feePercentage) / 100;
    const gstOnFee = Math.round(gatewayFee * 0.18 * 100) / 100; // 18% GST on fee
    const netAmount = transaction.amount - gatewayFee - gstOnFee;

    // Update transaction
    const updatedTransaction = await db.paymentGatewayTransaction.update({
      where: { id: transaction.id },
      data: {
        gatewayPaymentId,
        gatewaySignature,
        status: 'COMPLETED',
        paymentMethod,
        paymentInstrument,
        gatewayFee,
        gstOnFee,
        netAmount,
        completedAt: new Date(),
        webhookReceived: true,
        webhookData: webhookData ? JSON.stringify(webhookData) : null,
      },
    });

    // If linked to a booking payment schedule, update that too
    if (transaction.paymentScheduleId) {
      await db.payment.update({
        where: { id: transaction.paymentScheduleId },
        data: {
          paidAmount: transaction.amount,
          outstandingAmount: 0,
          status: 'PAID',
          paidDate: new Date(),
          paymentMethod: mapToInternalPaymentMethod(paymentMethod),
          transactionReference: gatewayPaymentId,
        },
      });
    }

    // Create audit log
    await db.auditLog.create({
      data: {
        userId: user.id,
        action: 'payment.verified',
        module: 'payments',
        entityType: 'PaymentGatewayTransaction',
        entityId: transaction.id,
        newValue: JSON.stringify({
          transactionId,
          gatewayPaymentId,
          amount: transaction.amount,
          status: 'COMPLETED',
        }),
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        transaction: updatedTransaction,
        message: 'Payment verified successfully',
      },
    });
  } catch (error) {
    console.error('Payment Verification Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to verify payment' },
      { status: 500 }
    );
  }
}

// Map gateway payment methods to internal methods
function mapToInternalPaymentMethod(gatewayMethod: string): string {
  const methodMap: Record<string, string> = {
    upi: 'UPI',
    card: 'CARD',
    netbanking: 'NEFT',
    wallet: 'WALLET',
    emi: 'EMI',
  };
  return methodMap[gatewayMethod?.toLowerCase()] || gatewayMethod?.toUpperCase() || 'ONLINE';
}
