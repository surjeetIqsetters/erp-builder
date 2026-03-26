/**
 * Payment Status API
 * 
 * Get payment status for polling after redirect
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/payments/[id]/status
 * Get payment status for a given payment ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Payment ID is required' } },
        { status: 400 }
      );
    }

    // Find the transaction
    const transaction = await db.paymentGatewayTransaction.findFirst({
      where: {
        OR: [
          { transactionId: id },
          { gatewayOrderId: id },
          { id },
        ],
      },
      include: {
        // Include linked payment if exists
      },
    });

    if (!transaction) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Payment not found' } },
        { status: 404 }
      );
    }

    // Map internal status to client-friendly status
    let status: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';
    switch (transaction.status) {
      case 'PENDING':
        status = 'pending';
        break;
      case 'PROCESSING':
        status = 'processing';
        break;
      case 'COMPLETED':
        status = 'completed';
        break;
      case 'FAILED':
        status = 'failed';
        break;
      case 'REFUNDED':
      case 'PARTIAL_REFUND':
        status = 'refunded';
        break;
      default:
        status = 'pending';
    }

    // Generate receipt URL if completed
    let receiptUrl: string | undefined;
    if (status === 'completed') {
      receiptUrl = `/api/payments/${transaction.transactionId}/receipt`;
    }

    return NextResponse.json({
      success: true,
      data: {
        paymentId: transaction.transactionId,
        status,
        amount: transaction.amount,
        currency: transaction.currency,
        gateway: transaction.gateway.toLowerCase(),
        gatewayRef: transaction.gatewayPaymentId,
        completedAt: transaction.completedAt?.toISOString(),
        failedAt: transaction.failedAt?.toISOString(),
        failureReason: transaction.failureReason,
        receiptUrl,
        metadata: transaction.metadata ? JSON.parse(transaction.metadata) : {},
      },
    });

  } catch (error) {
    console.error('Payment Status Error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to get payment status' } },
      { status: 500 }
    );
  }
}

/**
 * GET /api/payments/[id]/receipt
 * Generate and return payment receipt PDF
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Find the transaction
    const transaction = await db.paymentGatewayTransaction.findFirst({
      where: {
        OR: [
          { transactionId: id },
          { gatewayOrderId: id },
          { id },
        ],
      },
    });

    if (!transaction) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Payment not found' } },
        { status: 404 }
      );
    }

    if (transaction.status !== 'COMPLETED') {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_STATUS', message: 'Receipt can only be generated for completed payments' } },
        { status: 400 }
      );
    }

    // Get booking details if linked
    let booking: any = null;
    let customer: any = null;
    let property: any = null;

    if (transaction.bookingId) {
      booking = await db.booking.findUnique({
        where: { id: transaction.bookingId },
        include: {
          customer: true,
          property: {
            include: {
              project: true,
            },
          },
        },
      });

      if (booking) {
        customer = booking.customer;
        property = booking.property;
      }
    }

    // In production, this would generate a PDF
    // For now, return receipt data
    const receipt = {
      receiptNumber: `RCP${transaction.transactionId}`,
      date: transaction.completedAt?.toISOString() || new Date().toISOString(),
      payment: {
        transactionId: transaction.transactionId,
        gatewayPaymentId: transaction.gatewayPaymentId,
        amount: transaction.amount,
        currency: transaction.currency,
        gateway: transaction.gateway,
        paymentMethod: transaction.paymentMethod,
      },
      customer: customer ? {
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
      } : null,
      booking: booking ? {
        bookingNumber: booking.bookingNumber,
        property: property ? {
          projectName: property.project?.name,
          unitNumber: property.unitNumber,
          configuration: property.configuration,
        } : null,
      } : null,
      company: {
        name: process.env.COMPANY_NAME || 'Real Estate ERP',
        address: process.env.COMPANY_ADDRESS || 'India',
        gstin: process.env.COMPANY_GSTIN || '',
      },
    };

    return NextResponse.json({
      success: true,
      data: receipt,
    });

  } catch (error) {
    console.error('Payment Receipt Error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to generate receipt' } },
      { status: 500 }
    );
  }
}
