# Payment Management

## 📋 Overview

The Payment Management module handles all financial transactions related to bookings, including payment recording, receipt generation, late fee calculation, and collection tracking.

### Features
- Payment recording with multiple methods
- Receipt generation
- Late fee calculation
- Payment reminders
- Demand letter generation
- Collection tracking & analytics

---

## 🗄️ Database Schema

### Prisma Model: `Payment`

```prisma
model Payment {
  id                    String    @id @default(cuid())
  bookingId             String    @map("booking_id")
  
  // Payment Details
  paymentNumber         String    @unique @map("payment_number")
  paymentType           String    @map("payment_type") // BOOKING_AMOUNT, INSTALLMENT, MAINTENANCE, OTHER
  installmentNumber     Int       @map("installment_number")
  
  // Amount Details
  dueAmount             Float     @map("due_amount")
  dueDate               DateTime  @map("due_date")
  paidAmount            Float?    @map("paid_amount")
  paidDate              DateTime? @map("paid_date")
  outstandingAmount     Float     @map("outstanding_amount")
  
  // Status
  status                String    @default("PENDING") // PENDING, PARTIALLY_PAID, COMPLETED, CANCELLED
  
  // Payment Method
  paymentMethod         String?   @map("payment_method") // CASH, CHEQUE, NEFT, UPI, CARD
  transactionReference  String?   @map("transaction_reference")
  bankName              String?   @map("bank_name")
  chequeNumber          String?   @map("cheque_number")
  chequeDate            DateTime? @map("cheque_date")
  
  // Late Fee
  lateFeeAmount         Float     @default(0) @map("late_fee_amount")
  lateFeeWaived         Boolean   @default(false) @map("late_fee_waived")
  
  // Receipt
  receiptNumber         String?   @unique @map("receipt_number")
  receiptGeneratedAt    DateTime? @map("receipt_generated_at")
  
  // Notes
  notes                 String?
  
  // Approval (for large payments)
  requiresApproval      Boolean   @default(false) @map("requires_approval")
  approvedBy            String?   @map("approved_by")
  approvedAt            DateTime? @map("approved_at")
  
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  // Relations
  booking               Booking   @relation(fields: [bookingId], references: [id])
  
  @@index([bookingId])
  @@index([status])
  @@index([dueDate])
  @@map("payments")
}
```

### Prisma Model: `PaymentSchedule`

```prisma
model PaymentSchedule {
  id                    String    @id @default(cuid())
  bookingId             String    @map("booking_id")
  
  // Schedule Details
  installmentNumber     Int       @map("installment_number")
  description           String
  
  // Amount
  percentage            Float     // Percentage of total consideration
  amount                Float
  
  // Timing
  dueDate               DateTime  @map("due_date")
  milestoneBased        Boolean   @default(false) @map("milestone_based")
  milestone             String?   // e.g., "Foundation Complete", "Roof Casting"
  
  // Status
  status                String    @default("PENDING") // PENDING, DUE, PAID, OVERDUE
  
  // Collected
  collectedAmount       Float     @default(0) @map("collected_amount")
  collectedAt           DateTime? @map("collected_at")
  
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  // Relations
  booking               Booking   @relation(fields: [bookingId], references: [id])
  
  @@index([bookingId])
  @@map("payment_schedules")
}
```

### Prisma Model: `Receipt`

```prisma
model Receipt {
  id                    String    @id @default(cuid())
  paymentId             String    @map("payment_id")
  
  // Receipt Details
  receiptNumber         String    @unique @map("receipt_number")
  receiptDate           DateTime  @map("receipt_date")
  
  // Amount Details
  amount                Float
  paymentMethod         String    @map("payment_method")
  transactionReference  String?   @map("transaction_reference")
  
  // Customer Details
  customerName          String    @map("customer_name")
  customerPhone         String?   @map("customer_phone")
  customerEmail         String?   @map("customer_email")
  
  // Property Details
  propertyName          String    @map("property_name")
  projectName           String    @map("project_name")
  
  // Status
  isCancelled           Boolean   @default(false) @map("is_cancelled")
  cancelledAt           DateTime? @map("cancelled_at")
  cancelledReason       String?   @map("cancelled_reason")
  
  // Email
  emailSent             Boolean   @default(false) @map("email_sent")
  emailSentAt           DateTime? @map("email_sent_at")
  
  createdAt             DateTime  @default(now()) @map("created_at")
  
  // Relations
  payment               Payment   @relation(fields: [paymentId], references: [id])
  
  @@map("receipts")
}
```

---

## 📦 Service Layer

### File: `src/services/payment.service.ts`

```typescript
import { Payment } from '@prisma/client';
import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { cache } from '@/lib/core/cache';
import { NotFoundError, BusinessRuleError, assertExists } from '@/lib/core/errors';

// ============================================
// TYPES
// ============================================

export interface RecordPaymentInput {
  bookingId: string;
  paymentId?: string;
  paymentType: 'BOOKING_AMOUNT' | 'INSTALLMENT' | 'MAINTENANCE' | 'OTHER';
  amount: number;
  paymentMethod: string;
  transactionReference?: string;
  bankName?: string;
  chequeNumber?: string;
  chequeDate?: Date;
  notes?: string;
}

export interface PaymentStatistics {
  totalPending: number;
  totalOverdue: number;
  totalCollected: number;
  collectionRate: number;
  overdueCount: number;
  averageCollectionDays: number;
}

export interface DemandLetter {
  bookingNumber: string;
  customerName: string;
  pendingAmount: number;
  overdueInstallments: Array<{
    installmentNumber: number;
    dueDate: Date;
    dueAmount: number;
    daysOverdue: number;
    lateFee: number;
  }>;
  totalPayable: number;
}

// ============================================
// CONFIGURATION
// ============================================

const PAYMENT_CONFIG = {
  LATE_FEE_RATE: 0.02,           // 2% per month
  GRACE_PERIOD_DAYS: 7,          // 7 days grace period
  MAX_LATE_FEE_PERCENTAGE: 24,   // 24% max per annum
  LARGE_PAYMENT_THRESHOLD: 1000000, // ₹10L requires approval
  REMINDER_DAYS_BEFORE: 7        // Send reminder 7 days before due
};

// ============================================
// PAYMENT SERVICE CLASS
// ============================================

export class PaymentService {
  private cachePrefix = 'payment';
  private cacheTTL = 300;

  /**
   * Record a payment
   */
  async recordPayment(input: RecordPaymentInput, userId?: string): Promise<Payment> {
    // Get booking details
    const booking = await db.booking.findUnique({
      where: { id: input.bookingId },
      include: { property: { include: { project: true } }, customer: true }
    });

    assertExists(booking, 'Booking', input.bookingId);

    // Find or create payment record
    let payment: Payment;

    if (input.paymentId) {
      payment = await db.payment.findUnique({ where: { id: input.paymentId } });
      assertExists(payment, 'Payment', input.paymentId);
    } else {
      payment = await db.payment.create({
        data: {
          paymentNumber: generatePaymentNumber(),
          bookingId: input.bookingId,
          paymentType: input.paymentType,
          installmentNumber: 0,
          dueAmount: input.amount,
          dueDate: new Date(),
          status: 'PENDING'
        }
      });
    }

    // Calculate late fee
    const lateFee = this.calculateLateFee(payment);

    // Check if approval needed
    const requiresApproval = input.amount >= PAYMENT_CONFIG.LARGE_PAYMENT_THRESHOLD;

    // Record payment in transaction
    const updatedPayment = await db.$transaction(async (tx) => {
      const updated = await tx.payment.update({
        where: { id: payment.id },
        data: {
          paidAmount: input.amount,
          outstandingAmount: payment.dueAmount - input.amount + lateFee,
          paidDate: new Date(),
          paymentMethod: input.paymentMethod,
          transactionReference: input.transactionReference,
          bankName: input.bankName,
          chequeNumber: input.chequeNumber,
          chequeDate: input.chequeDate,
          status: input.amount >= payment.dueAmount ? 'COMPLETED' : 'PARTIALLY_PAID',
          receiptNumber: generateReceiptNumber(),
          receiptGeneratedAt: new Date(),
          lateFeeAmount: lateFee,
          requiresApproval,
          notes: input.notes
        }
      });

      // Update booking collected amount
      await tx.booking.update({
        where: { id: input.bookingId },
        data: { totalCollected: { increment: input.amount } }
      });

      return updated;
    });

    // Emit event
    await eventBus.emit('payment.received', {
      paymentId: updatedPayment.id,
      bookingId: input.bookingId,
      amount: input.amount,
      receiptNumber: updatedPayment.receiptNumber
    });

    return updatedPayment;
  }

  /**
   * Calculate late fee for a payment
   */
  calculateLateFee(payment: Payment): number {
    if (payment.status === 'COMPLETED') return 0;

    const today = new Date();
    const dueDate = new Date(payment.dueDate);
    
    // Check grace period
    const graceDate = new Date(dueDate);
    graceDate.setDate(graceDate.getDate() + PAYMENT_CONFIG.GRACE_PERIOD_DAYS);
    
    if (today <= graceDate) return 0;

    const daysOverdue = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
    const monthsOverdue = Math.ceil(daysOverdue / 30);
    
    // Calculate late fee (capped at max)
    const lateFeePercentage = Math.min(
      monthsOverdue * (PAYMENT_CONFIG.LATE_FEE_RATE * 100),
      PAYMENT_CONFIG.MAX_LATE_FEE_PERCENTAGE
    );

    return Math.round((payment.outstandingAmount * lateFeePercentage) / 100);
  }

  /**
   * Get overdue payments
   */
  async getOverduePayments(daysOverdue?: number): Promise<Payment[]> {
    const cutoffDate = new Date();
    if (daysOverdue) {
      cutoffDate.setDate(cutoffDate.getDate() - daysOverdue);
    }

    return db.payment.findMany({
      where: {
        status: 'PENDING',
        dueDate: { lt: cutoffDate }
      },
      include: {
        booking: {
          include: {
            property: { include: { project: true } },
            customer: true
          }
        }
      },
      orderBy: { dueDate: 'asc' }
    });
  }

  /**
   * Get payment statistics
   */
  async getStatistics(projectId?: string): Promise<PaymentStatistics> {
    const where = projectId
      ? { booking: { property: { projectId } } }
      : {};

    const [pendingResult, collectedResult, overduePayments] = await Promise.all([
      db.payment.aggregate({
        where: { ...where, status: 'PENDING' },
        _sum: { dueAmount: true },
        _count: true
      }),
      db.payment.aggregate({
        where: { ...where, status: 'COMPLETED' },
        _sum: { paidAmount: true }
      }),
      db.payment.count({
        where: { ...where, status: 'PENDING', dueDate: { lt: new Date() } }
      })
    ]);

    const totalPending = pendingResult._sum.dueAmount || 0;
    const totalCollected = collectedResult._sum.paidAmount || 0;

    return {
      totalPending,
      totalOverdue: overduePayments,
      totalCollected,
      collectionRate: totalCollected / (totalCollected + totalPending) * 100 || 0,
      overdueCount: overduePayments,
      averageCollectionDays: 0 // Would calculate from payment history
    };
  }

  /**
   * Generate demand letter
   */
  async generateDemandLetter(bookingId: string): Promise<DemandLetter> {
    const booking = await db.booking.findUnique({
      where: { id: bookingId },
      include: {
        property: { include: { project: true } },
        customer: true,
        payments: {
          where: { status: 'PENDING', dueDate: { lt: new Date() } },
          orderBy: { dueDate: 'asc' }
        }
      }
    });

    assertExists(booking, 'Booking', bookingId);

    const overdueInstallments = booking.payments.map(p => ({
      installmentNumber: p.installmentNumber,
      dueDate: p.dueDate,
      dueAmount: p.dueAmount,
      daysOverdue: Math.ceil((Date.now() - p.dueDate.getTime()) / (1000 * 60 * 60 * 24)),
      lateFee: this.calculateLateFee(p)
    }));

    const totalPayable = overdueInstallments.reduce(
      (sum, i) => sum + i.dueAmount + i.lateFee, 0
    );

    return {
      bookingNumber: booking.bookingNumber,
      customerName: booking.customer.name,
      pendingAmount: totalPayable,
      overdueInstallments,
      totalPayable
    };
  }

  /**
   * Send payment reminders
   */
  async sendPaymentReminders(daysBeforeDue: number = 7): Promise<{ count: number }> {
    const reminderDate = new Date();
    reminderDate.setDate(reminderDate.getDate() + daysBeforeDue);

    const upcomingPayments = await db.payment.findMany({
      where: {
        status: 'PENDING',
        dueDate: { gte: new Date(), lte: reminderDate }
      },
      include: {
        booking: { include: { customer: true, property: { include: { project: true } } } }
      }
    });

    for (const payment of upcomingPayments) {
      await eventBus.emit('payment.reminder.sent', {
        paymentId: payment.id,
        bookingId: payment.bookingId,
        type: 'UPCOMING',
        daysRemaining: daysBeforeDue
      });
    }

    return { count: upcomingPayments.length };
  }

  /**
   * Apply late fees to overdue payments
   */
  async applyLateFees(): Promise<{ count: number; totalLateFees: number }> {
    const overduePayments = await this.getOverduePayments(PAYMENT_CONFIG.GRACE_PERIOD_DAYS);
    
    let count = 0;
    let totalLateFees = 0;

    for (const payment of overduePayments) {
      const lateFee = this.calculateLateFee(payment);
      
      if (lateFee > 0 && lateFee !== payment.lateFeeAmount) {
        await db.payment.update({
          where: { id: payment.id },
          data: { lateFeeAmount: lateFee, lateFeeWaived: false }
        });
        
        count++;
        totalLateFees += lateFee;
      }
    }

    return { count, totalLateFees };
  }

  /**
   * Get receipt details
   */
  async getReceipt(paymentId: string) {
    const payment = await this.getPaymentById(paymentId);

    if (!payment.receiptNumber) {
      throw new BusinessRuleError('Receipt not generated for this payment');
    }

    return {
      receiptNumber: payment.receiptNumber,
      receiptDate: payment.receiptGeneratedAt,
      paymentNumber: payment.paymentNumber,
      paymentMethod: payment.paymentMethod,
      amount: payment.paidAmount,
      transactionReference: payment.transactionReference,
      booking: payment.booking
    };
  }
}

export const paymentService = new PaymentService();
```

---

## 🌐 API Routes

### File: `src/app/api/payments/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { paymentService } from '@/services/payment.service';
import { requireAuth, requirePermission } from '@/lib/auth/cookies';

// GET /api/payments - List payments
export async function GET(request: NextRequest) {
  const user = await requireAuth(request);
  
  const searchParams = request.nextUrl.searchParams;
  
  const filter = {
    bookingId: searchParams.get('bookingId'),
    status: searchParams.get('status')?.split(','),
    dateFrom: searchParams.get('dateFrom') ? new Date(searchParams.get('dateFrom')!) : undefined,
    dateTo: searchParams.get('dateTo') ? new Date(searchParams.get('dateTo')!) : undefined,
    overdue: searchParams.get('overdue') === 'true'
  };
  
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  
  const result = await paymentService.getPayments(filter, page, limit);
  
  return NextResponse.json(result);
}

// POST /api/payments - Record payment
export async function POST(request: NextRequest) {
  const user = await requirePermission(request, 'PAYMENT_RECORD');
  
  const body = await request.json();
  const payment = await paymentService.recordPayment(body, user.id);
  
  return NextResponse.json(payment, { status: 201 });
}
```

### File: `src/app/api/payments/[id]/route.ts`

```typescript
// GET /api/payments/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAuth(request);
  const { id } = await params;
  
  const payment = await paymentService.getPaymentById(id);
  return NextResponse.json(payment);
}
```

### File: `src/app/api/payments/gateway/route.ts`

```typescript
// Payment Gateway Integration
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { amount, bookingId, customerId, returnUrl } = body;
  
  // Initialize payment with gateway (Razorpay/PayU)
  const gatewayOrder = await initializeGatewayPayment({
    amount,
    referenceId: bookingId,
    customerId,
    returnUrl
  });
  
  return NextResponse.json({
    orderId: gatewayOrder.id,
    amount: gatewayOrder.amount,
    currency: 'INR',
    key: process.env.RAZORPAY_KEY_ID
  });
}
```

---

## 🖥️ Frontend Components

### Payment Management Component

```tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const STATUS_COLORS = {
  PENDING: 'bg-yellow-500',
  PARTIALLY_PAID: 'bg-orange-500',
  COMPLETED: 'bg-green-500',
  CANCELLED: 'bg-red-500'
};

const PAYMENT_METHODS = ['CASH', 'CHEQUE', 'NEFT', 'UPI', 'CARD'];

export default function PaymentManagement() {
  const [payments, setPayments] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [isRecordOpen, setIsRecordOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);

  useEffect(() => {
    fetchPayments();
    fetchStatistics();
  }, []);

  const fetchPayments = async () => {
    const response = await fetch('/api/payments?status=PENDING,PARTIALLY_PAID');
    const data = await response.json();
    setPayments(data.data || []);
  };

  const fetchStatistics = async () => {
    const response = await fetch('/api/payments/statistics');
    const data = await response.json();
    setStatistics(data);
  };

  const recordPayment = async (data: any) => {
    await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    fetchPayments();
    fetchStatistics();
    setIsRecordOpen(false);
  };

  return (
    <div className="space-y-6 p-6">
      {/* Statistics */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Total Collected</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              ₹{statistics?.totalCollected?.toLocaleString() || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              ₹{statistics?.totalPending?.toLocaleString() || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Overdue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              ₹{statistics?.totalOverdue?.toLocaleString() || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Collection Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {statistics?.collectionRate?.toFixed(1) || 0}%
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Payments</CardTitle>
            <Button onClick={() => setIsRecordOpen(true)}>Record Payment</Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Payment #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Property</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Due Amount</TableHead>
                <TableHead>Paid Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment: any) => (
                <TableRow key={payment.id}>
                  <TableCell>{payment.paymentNumber}</TableCell>
                  <TableCell>{payment.booking?.customer?.name}</TableCell>
                  <TableCell>{payment.booking?.property?.unitNumber}</TableCell>
                  <TableCell>{new Date(payment.dueDate).toLocaleDateString()}</TableCell>
                  <TableCell>₹{payment.dueAmount?.toLocaleString()}</TableCell>
                  <TableCell>₹{payment.paidAmount?.toLocaleString() || 0}</TableCell>
                  <TableCell>
                    <Badge className={STATUS_COLORS[payment.status]}>
                      {payment.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button 
                      size="sm" 
                      onClick={() => { setSelectedPayment(payment); setIsRecordOpen(true); }}
                    >
                      Pay
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Record Payment Dialog */}
      <Dialog open={isRecordOpen} onOpenChange={setIsRecordOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
          </DialogHeader>
          <RecordPaymentForm 
            payment={selectedPayment}
            onSubmit={recordPayment}
            onCancel={() => setIsRecordOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RecordPaymentForm({ payment, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    amount: payment?.outstandingAmount || '',
    paymentMethod: 'NEFT',
    transactionReference: '',
    bankName: '',
    chequeNumber: '',
    notes: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      amount: parseFloat(formData.amount),
      bookingId: payment?.bookingId
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Amount</label>
        <Input
          type="number"
          value={formData.amount}
          onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Payment Method</label>
        <Select value={formData.paymentMethod} onValueChange={(v) => setFormData({ ...formData, paymentMethod: v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {formData.paymentMethod === 'CHEQUE' && (
        <>
          <div>
            <label className="block text-sm font-medium mb-1">Bank Name</label>
            <Input value={formData.bankName} onChange={(e) => setFormData({ ...formData, bankName: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Cheque Number</label>
            <Input value={formData.chequeNumber} onChange={(e) => setFormData({ ...formData, chequeNumber: e.target.value })} />
          </div>
        </>
      )}
      <div>
        <label className="block text-sm font-medium mb-1">Transaction Reference</label>
        <Input value={formData.transactionReference} onChange={(e) => setFormData({ ...formData, transactionReference: e.target.value })} />
      </div>
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit">Record Payment</Button>
      </div>
    </form>
  );
}
```

---

## 💰 Late Fee Calculation

```
Late Fee = Outstanding Amount × Late Fee Rate × Months Overdue

Where:
- Late Fee Rate = 2% per month
- Grace Period = 7 days
- Maximum Late Fee = 24% per annum

Example:
- Outstanding: ₹5,00,000
- Due Date: 45 days ago
- Grace Period: 7 days
- Days Overdue: 38 days
- Months Overdue: 2 months
- Late Fee = 5,00,000 × 2% × 2 = ₹20,000
```

---

## 📝 Usage Examples

### Record a Payment

```typescript
// Record NEFT payment
const payment = await paymentService.recordPayment({
  bookingId: 'booking_123',
  paymentType: 'INSTALLMENT',
  amount: 500000,
  paymentMethod: 'NEFT',
  transactionReference: 'UTR123456789',
  notes: 'Third installment payment'
});
```

### Generate Demand Letter

```typescript
// Get demand letter for overdue booking
const demandLetter = await paymentService.generateDemandLetter('booking_123');

console.log(demandLetter);
// {
//   bookingNumber: 'BK-2025-001',
//   customerName: 'John Doe',
//   pendingAmount: 1500000,
//   overdueInstallments: [...],
//   totalPayable: 1520000
// }
```

### Apply Late Fees

```typescript
// Run daily late fee calculation
const result = await paymentService.applyLateFees();
// { count: 15, totalLateFees: 125000 }
```
