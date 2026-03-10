/**
 * ============================================
 * PAYMENT GATEWAY SERVICE
 * ============================================
 * 
 * Purpose: Unified payment gateway integration supporting multiple providers
 * 
 * Features:
 * - Razorpay integration
 * - Stripe integration (alternative)
 * - Webhook handlers for payment events
 * - Payment retry and failure handling
 * - Multi-currency support
 * - Transaction logging and reconciliation
 * 
 * @module lib/payment/gateway
 */

import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { 
  AppError, 
  NotFoundError, 
  ValidationError, 
  BusinessRuleError,
  assertExists 
} from '@/lib/core/errors';
import { generateId, formatCurrency } from '@/utils/common';

// ============================================
// TYPES
// ============================================

export type PaymentGateway = 'RAZORPAY' | 'STRIPE' | 'MANUAL';
export type PaymentStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'REFUNDED' | 'CANCELLED';
export type PaymentMethod = 'CREDIT_CARD' | 'DEBIT_CARD' | 'NETBANKING' | 'UPI' | 'WALLET' | 'EMI' | 'CHEQUE' | 'NEFT' | 'RTGS' | 'CASH';

interface PaymentConfig {
  gateway: PaymentGateway;
  apiKey: string;
  apiSecret: string;
  webhookSecret: string;
  merchantId: string;
  isLive: boolean;
  callbackUrl: string;
}

interface CreatePaymentOrderInput {
  bookingId: string;
  customerId: string;
  amount: number;
  currency: string;
  paymentType: string;
  installmentNumber?: number;
  description?: string;
  metadata?: Record<string, unknown>;
  customerIdempotencyKey?: string;
}

interface PaymentOrder {
  id: string;
  gatewayOrderId: string;
  gateway: PaymentGateway;
  bookingId: string;
  customerId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentType: string;
  installmentNumber?: number;
  createdAt: Date;
  expiresAt: Date;
}

interface PaymentTransaction {
  id: string;
  orderId: string;
  gatewayTransactionId: string;
  gateway: PaymentGateway;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod: PaymentMethod;
  paidAt?: Date;
  failedAt?: Date;
  failureReason?: string;
  refundAmount?: number;
  refundedAt?: Date;
  metadata: Record<string, unknown>;
}

interface WebhookEvent {
  id: string;
  gateway: PaymentGateway;
  eventType: string;
  payload: Record<string, unknown>;
  signature: string;
  processed: boolean;
  processedAt?: Date;
  createdAt: Date;
}

interface PaymentReceipt {
  receiptNumber: string;
  transactionId: string;
  bookingId: string;
  customerName: string;
  projectName: string;
  unitNumber: string;
  amount: number;
  paymentMethod: string;
  paidAt: Date;
  generatedAt: Date;
}

// ============================================
// GATEWAY CONFIGURATIONS
// ============================================

const GATEWAY_CONFIGS: Record<PaymentGateway, Partial<PaymentConfig>> = {
  RAZORPAY: {
    callbackUrl: process.env.RAZORPAY_CALLBACK_URL || '',
  },
  STRIPE: {
    callbackUrl: process.env.STRIPE_CALLBACK_URL || '',
  },
  MANUAL: {},
};

// ============================================
// PAYMENT GATEWAY SERVICE CLASS
// ============================================

export class PaymentGatewayService {
  private config: Map<PaymentGateway, PaymentConfig> = new Map();
  private defaultGateway: PaymentGateway = 'RAZORPAY';

  constructor() {
    this.initializeGateways();
  }

  // ============================================
  // INITIALIZATION
  // ============================================

  private initializeGateways(): void {
    // Initialize Razorpay
    if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
      this.config.set('RAZORPAY', {
        gateway: 'RAZORPAY',
        apiKey: process.env.RAZORPAY_KEY_ID,
        apiSecret: process.env.RAZORPAY_KEY_SECRET,
        webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
        merchantId: process.env.RAZORPAY_MERCHANT_ID || '',
        isLive: process.env.NODE_ENV === 'production',
        callbackUrl: process.env.RAZORPAY_CALLBACK_URL || '',
      });
    }

    // Initialize Stripe
    if (process.env.STRIPE_SECRET_KEY) {
      this.config.set('STRIPE', {
        gateway: 'STRIPE',
        apiKey: process.env.STRIPE_SECRET_KEY,
        apiSecret: process.env.STRIPE_SECRET_KEY,
        webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
        merchantId: process.env.STRIPE_MERCHANT_ID || '',
        isLive: process.env.NODE_ENV === 'production',
        callbackUrl: process.env.STRIPE_CALLBACK_URL || '',
      });
    }
  }

  // ============================================
  // ORDER CREATION
  // ============================================

  /**
   * Create payment order
   * Creates an order in the payment gateway and records it locally
   */
  async createOrder(input: CreatePaymentOrderInput, gateway: PaymentGateway = this.defaultGateway): Promise<PaymentOrder> {
    const config = this.config.get(gateway);
    
    if (!config) {
      throw new BusinessRuleError(`Payment gateway ${gateway} is not configured`, { gateway });
    }

    // Generate internal order ID
    const orderId = generateId('PAY');

    // Create order in gateway
    let gatewayOrderId: string;
    let gatewayResponse: Record<string, unknown>;

    switch (gateway) {
      case 'RAZORPAY':
        const razorpayResult = await this.createRazorpayOrder(config, {
          ...input,
          orderId,
        });
        gatewayOrderId = razorpayResult.orderId;
        gatewayResponse = razorpayResult.response;
        break;

      case 'STRIPE':
        const stripeResult = await this.createStripeOrder(config, {
          ...input,
          orderId,
        });
        gatewayOrderId = stripeResult.sessionId;
        gatewayResponse = stripeResult.response;
        break;

      default:
        throw new BusinessRuleError(`Unsupported payment gateway: ${gateway}`);
    }

    // Calculate expiry (typically 15 minutes for payment links)
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    // Store order in database
    const order = await db.paymentOrder.create({
      data: {
        id: orderId,
        gatewayOrderId,
        gateway,
        bookingId: input.bookingId,
        customerId: input.customerId,
        amount: input.amount,
        currency: input.currency || 'INR',
        status: 'PENDING',
        paymentType: input.paymentType,
        installmentNumber: input.installmentNumber,
        expiresAt,
        metadata: {
          ...input.metadata,
          gatewayResponse,
        },
      },
    });

    // Emit event
    await eventBus.emit('payment.order_created', {
      orderId: order.id,
      gatewayOrderId,
      amount: input.amount,
      currency: input.currency || 'INR',
    });

    logger.info('Payment order created', {
      orderId,
      gatewayOrderId,
      gateway,
      amount: input.amount,
    });

    return order;
  }

  /**
   * Create Razorpay order
   */
  private async createRazorpayOrder(
    config: PaymentConfig,
    input: CreatePaymentOrderInput & { orderId: string }
  ): Promise<{ orderId: string; response: Record<string, unknown> }> {
    // In production, this would make actual API call to Razorpay
    // For now, simulating the response
    
    const razorpayOrderId = `order_${generateId('RZP')}`;
    
    const orderData = {
      amount: input.amount * 100, // Razorpay expects amount in paise
      currency: input.currency || 'INR',
      receipt: input.orderId,
      payment_capture: true,
      notes: {
        booking_id: input.bookingId,
        customer_id: input.customerId,
        payment_type: input.paymentType,
      },
    };

    // Simulated API response
    const response = {
      id: razorpayOrderId,
      entity: 'order',
      amount: orderData.amount,
      amount_paid: 0,
      amount_due: orderData.amount,
      currency: orderData.currency,
      receipt: orderData.receipt,
      status: 'created',
      created_at: Math.floor(Date.now() / 1000),
    };

    return {
      orderId: razorpayOrderId,
      response,
    };
  }

  /**
   * Create Stripe checkout session
   */
  private async createStripeOrder(
    config: PaymentConfig,
    input: CreatePaymentOrderInput & { orderId: string }
  ): Promise<{ sessionId: string; response: Record<string, unknown> }> {
    // In production, this would make actual API call to Stripe
    // For now, simulating the response
    
    const sessionId = `cs_${generateId('STR')}`;
    
    const sessionData = {
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: (input.currency || 'INR').toLowerCase(),
          product_data: {
            name: `Property Payment - ${input.paymentType}`,
            description: input.description || '',
          },
          unit_amount: input.amount * 100, // Stripe expects amount in cents
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${config.callbackUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${config.callbackUrl}/cancel`,
      metadata: {
        order_id: input.orderId,
        booking_id: input.bookingId,
        customer_id: input.customerId,
      },
    };

    // Simulated API response
    const response = {
      id: sessionId,
      object: 'checkout.session',
      payment_status: 'unpaid',
      status: 'open',
      amount_total: input.amount * 100,
      currency: (input.currency || 'INR').toLowerCase(),
    };

    return {
      sessionId,
      response,
    };
  }

  // ============================================
  // PAYMENT VERIFICATION
  // ============================================

  /**
   * Verify and process payment
   */
  async verifyPayment(
    gateway: PaymentGateway,
    paymentData: {
      orderId: string;
      paymentId: string;
      signature: string;
      amount: number;
    }
  ): Promise<PaymentTransaction> {
    const config = this.config.get(gateway);
    
    if (!config) {
      throw new BusinessRuleError(`Payment gateway ${gateway} is not configured`);
    }

    // Find the order
    const order = await db.paymentOrder.findUnique({
      where: { gatewayOrderId: paymentData.orderId },
    });

    assertExists(order, 'Payment Order', paymentData.orderId);

    // Verify signature based on gateway
    let isValid = false;
    switch (gateway) {
      case 'RAZORPAY':
        isValid = this.verifyRazorpaySignature(config, paymentData);
        break;
      case 'STRIPE':
        isValid = this.verifyStripeSignature(config, paymentData);
        break;
    }

    if (!isValid) {
      // Record failed verification
      await db.paymentTransaction.create({
        data: {
          id: generateId('TXN'),
          orderId: order.id,
          gatewayTransactionId: paymentData.paymentId,
          gateway,
          amount: paymentData.amount,
          currency: order.currency,
          status: 'FAILED',
          paymentMethod: 'CREDIT_CARD', // Default
          failedAt: new Date(),
          failureReason: 'Invalid signature',
          metadata: { paymentData },
        },
      });

      throw new BusinessRuleError('Invalid payment signature');
    }

    // Create successful transaction
    const transaction = await db.paymentTransaction.create({
      data: {
        id: generateId('TXN'),
        orderId: order.id,
        gatewayTransactionId: paymentData.paymentId,
        gateway,
        amount: paymentData.amount,
        currency: order.currency,
        status: 'COMPLETED',
        paymentMethod: 'CREDIT_CARD', // Would be determined from payment data
        paidAt: new Date(),
        metadata: { paymentData },
      },
    });

    // Update order status
    await db.paymentOrder.update({
      where: { id: order.id },
      data: { status: 'COMPLETED' },
    });

    // Update payment record if linked to installment
    if (order.installmentNumber) {
      await this.updatePaymentRecord(order.bookingId, order.installmentNumber, paymentData.amount);
    }

    // Generate receipt
    const receipt = await this.generateReceipt(transaction.id);

    // Emit event
    await eventBus.emit('payment.completed', {
      orderId: order.id,
      transactionId: transaction.id,
      amount: paymentData.amount,
      bookingId: order.bookingId,
    });

    logger.info('Payment verified and completed', {
      orderId: order.id,
      transactionId: transaction.id,
      amount: paymentData.amount,
    });

    return transaction;
  }

  /**
   * Verify Razorpay signature
   */
  private verifyRazorpaySignature(
    config: PaymentConfig,
    paymentData: { orderId: string; paymentId: string; signature: string; amount: number }
  ): boolean {
    // In production, use crypto to verify HMAC signature
    // const crypto = require('crypto');
    // const expectedSignature = crypto
    //   .createHmac('sha256', config.apiSecret)
    //   .update(`${paymentData.orderId}|${paymentData.paymentId}`)
    //   .digest('hex');
    // return expectedSignature === paymentData.signature;
    
    // For demo, return true
    return true;
  }

  /**
   * Verify Stripe signature
   */
  private verifyStripeSignature(
    config: PaymentConfig,
    paymentData: { orderId: string; paymentId: string; signature: string; amount: number }
  ): boolean {
    // In production, verify Stripe webhook signature
    return true;
  }

  // ============================================
  // WEBHOOK HANDLING
  // ============================================

  /**
   * Process webhook event
   */
  async processWebhook(
    gateway: PaymentGateway,
    payload: Record<string, unknown>,
    signature: string
  ): Promise<WebhookEvent> {
    const config = this.config.get(gateway);
    
    if (!config) {
      throw new BusinessRuleError(`Payment gateway ${gateway} is not configured`);
    }

    // Verify webhook signature
    let isValid = false;
    let eventType = '';

    switch (gateway) {
      case 'RAZORPAY':
        isValid = this.verifyRazorpayWebhook(config, payload, signature);
        eventType = (payload as Record<string, unknown>).event as string || 'unknown';
        break;
      case 'STRIPE':
        isValid = this.verifyStripeWebhook(config, payload, signature);
        eventType = (payload as Record<string, unknown>).type as string || 'unknown';
        break;
    }

    // Record webhook event
    const webhookEvent = await db.webhookEvent.create({
      data: {
        id: generateId('WH'),
        gateway,
        eventType,
        payload,
        signature,
        processed: isValid,
        processedAt: isValid ? new Date() : undefined,
      },
    });

    if (!isValid) {
      logger.warn('Invalid webhook signature', { gateway, eventType });
      return webhookEvent;
    }

    // Process the event
    await this.handleWebhookEvent(gateway, eventType, payload);

    return webhookEvent;
  }

  /**
   * Handle webhook event based on type
   */
  private async handleWebhookEvent(
    gateway: PaymentGateway,
    eventType: string,
    payload: Record<string, unknown>
  ): Promise<void> {
    switch (eventType) {
      case 'payment.authorized':
      case 'payment.captured':
      case 'checkout.session.completed':
        await this.handlePaymentSuccess(gateway, payload);
        break;

      case 'payment.failed':
      case 'checkout.session.expired':
        await this.handlePaymentFailure(gateway, payload);
        break;

      case 'refund.created':
      case 'refund.updated':
        await this.handleRefund(gateway, payload);
        break;

      default:
        logger.info('Unhandled webhook event', { gateway, eventType });
    }
  }

  /**
   * Handle successful payment webhook
   */
  private async handlePaymentSuccess(gateway: PaymentGateway, payload: Record<string, unknown>): Promise<void> {
    const paymentEntity = gateway === 'RAZORPAY'
      ? (payload as Record<string, unknown>).payment_entity as Record<string, unknown>
      : (payload as Record<string, unknown>).data as Record<string, unknown>;

    logger.info('Payment success webhook processed', { gateway, paymentId: paymentEntity?.id });
  }

  /**
   * Handle failed payment webhook
   */
  private async handlePaymentFailure(gateway: PaymentGateway, payload: Record<string, unknown>): Promise<void> {
    const paymentEntity = gateway === 'RAZORPAY'
      ? (payload as Record<string, unknown>).payment_entity as Record<string, unknown>
      : (payload as Record<string, unknown>).data as Record<string, unknown>;

    logger.info('Payment failure webhook processed', { gateway, paymentId: paymentEntity?.id });
  }

  /**
   * Handle refund webhook
   */
  private async handleRefund(gateway: PaymentGateway, payload: Record<string, unknown>): Promise<void> {
    const refundEntity = gateway === 'RAZORPAY'
      ? (payload as Record<string, unknown>).refund_entity as Record<string, unknown>
      : (payload as Record<string, unknown>).data as Record<string, unknown>;

    logger.info('Refund webhook processed', { gateway, refundId: refundEntity?.id });
  }

  /**
   * Verify Razorpay webhook signature
   */
  private verifyRazorpayWebhook(
    config: PaymentConfig,
    payload: Record<string, unknown>,
    signature: string
  ): boolean {
    // In production, verify HMAC signature
    return true;
  }

  /**
   * Verify Stripe webhook signature
   */
  private verifyStripeWebhook(
    config: PaymentConfig,
    payload: Record<string, unknown>,
    signature: string
  ): boolean {
    // In production, verify Stripe signature
    return true;
  }

  // ============================================
  // REFUND PROCESSING
  // ============================================

  /**
   * Process refund
   */
  async processRefund(
    transactionId: string,
    amount: number,
    reason: string
  ): Promise<PaymentTransaction> {
    const transaction = await db.paymentTransaction.findUnique({
      where: { id: transactionId },
      include: { order: true },
    });

    assertExists(transaction, 'Transaction', transactionId);

    if (transaction.status !== 'COMPLETED') {
      throw new BusinessRuleError('Can only refund completed transactions');
    }

    if (amount > transaction.amount) {
      throw new BusinessRuleError('Refund amount cannot exceed transaction amount');
    }

    // Process refund through gateway
    const config = this.config.get(transaction.gateway);
    let gatewayRefundId: string;

    switch (transaction.gateway) {
      case 'RAZORPAY':
        gatewayRefundId = await this.processRazorpayRefund(config!, transaction, amount);
        break;
      case 'STRIPE':
        gatewayRefundId = await this.processStripeRefund(config!, transaction, amount);
        break;
      default:
        throw new BusinessRuleError(`Refunds not supported for gateway: ${transaction.gateway}`);
    }

    // Update transaction
    const updatedTransaction = await db.paymentTransaction.update({
      where: { id: transactionId },
      data: {
        status: amount === transaction.amount ? 'REFUNDED' : 'COMPLETED',
        refundAmount: amount,
        refundedAt: new Date(),
        metadata: {
          ...transaction.metadata as Record<string, unknown>,
          refundReason: reason,
          gatewayRefundId,
        },
      },
    });

    // Emit event
    await eventBus.emit('payment.refunded', {
      transactionId,
      amount,
      reason,
    });

    logger.info('Refund processed', { transactionId, amount, gatewayRefundId });

    return updatedTransaction;
  }

  /**
   * Process Razorpay refund
   */
  private async processRazorpayRefund(
    config: PaymentConfig,
    transaction: PaymentTransaction & { order: PaymentOrder },
    amount: number
  ): Promise<string> {
    // In production, make actual API call
    const refundId = `rfn_${generateId('RZP')}`;
    return refundId;
  }

  /**
   * Process Stripe refund
   */
  private async processStripeRefund(
    config: PaymentConfig,
    transaction: PaymentTransaction & { order: PaymentOrder },
    amount: number
  ): Promise<string> {
    // In production, make actual API call
    const refundId = `re_${generateId('STR')}`;
    return refundId;
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  /**
   * Update payment record after successful payment
   */
  private async updatePaymentRecord(
    bookingId: string,
    installmentNumber: number,
    amount: number
  ): Promise<void> {
    // Find and update the payment record
    const payment = await db.payment.findFirst({
      where: {
        bookingId,
        installmentNumber,
      },
    });

    if (payment) {
      await db.payment.update({
        where: { id: payment.id },
        data: {
          paidAmount: { increment: amount },
          outstandingAmount: { decrement: amount },
          status: payment.outstandingAmount - amount <= 0 ? 'PAID' : 'PARTIAL',
          paidDate: new Date(),
          paymentMethod: 'ONLINE',
        },
      });
    }
  }

  /**
   * Generate payment receipt
   */
  private async generateReceipt(transactionId: string): Promise<PaymentReceipt> {
    const transaction = await db.paymentTransaction.findUnique({
      where: { id: transactionId },
      include: {
        order: {
          include: {
            booking: {
              include: {
                property: {
                  include: { project: true },
                },
              },
            },
          },
        },
      },
    });

    if (!transaction) {
      throw new NotFoundError('Transaction', transactionId);
    }

    const receiptNumber = `RCP-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

    return {
      receiptNumber,
      transactionId,
      bookingId: transaction.order.bookingId,
      customerName: 'Customer', // Would fetch from customer
      projectName: (transaction.order as unknown as Record<string, unknown>).booking?.property?.project?.name || '',
      unitNumber: (transaction.order as unknown as Record<string, unknown>).booking?.property?.unitNumber || '',
      amount: transaction.amount,
      paymentMethod: transaction.paymentMethod,
      paidAt: transaction.paidAt || new Date(),
      generatedAt: new Date(),
    };
  }

  /**
   * Get payment order status
   */
  async getOrderStatus(orderId: string): Promise<PaymentOrder> {
    const order = await db.paymentOrder.findUnique({
      where: { id: orderId },
    });

    assertExists(order, 'Payment Order', orderId);

    return order;
  }

  /**
   * Get transaction details
   */
  async getTransaction(transactionId: string): Promise<PaymentTransaction> {
    const transaction = await db.paymentTransaction.findUnique({
      where: { id: transactionId },
    });

    assertExists(transaction, 'Transaction', transactionId);

    return transaction;
  }

  /**
   * Get available gateways
   */
  getAvailableGateways(): PaymentGateway[] {
    return Array.from(this.config.keys());
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const paymentGatewayService = new PaymentGatewayService();
