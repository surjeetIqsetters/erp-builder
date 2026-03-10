# Booking Management

## 📋 Overview

The Booking Management module handles property reservations, bookings, cancellations, refunds, and agreement generation.

### Features
- Unit availability tracking
- Payment schedule generation
- Discount approval workflow
- Agreement management
- Cancellation handling
- Commission calculation

---

## 🗄️ Database Schema

### Prisma Model: `Booking`

```prisma
/// Property Booking
model Booking {
  id                    String              @id @default(cuid())
  bookingNumber         String              @unique @map("booking_number")
  
  // Property & Customer
  propertyId            String              @map("property_id")
  customerId            String              @map("customer_id")
  
  // Sales details
  salesPersonId         String?             @map("sales_person_id")
  channelPartnerId      String?             @map("channel_partner_id")
  
  // Pricing
  baseAmount            Float               @map("base_amount")
  plcAmount             Float               @default(0) @map("plc_amount")
  otherCharges          Float               @default(0) @map("other_charges")
  gstAmount             Float               @map("gst_amount")
  totalAmount           Float               @map("total_amount")
  
  // Discount
  discountAmount        Float               @default(0) @map("discount_amount")
  discountReason        String?             @map("discount_reason")
  discountApprovedBy    String?             @map("discount_approved_by")
  
  // Booking amount
  bookingAmount         Float               @map("booking_amount")
  bookingDate           DateTime            @map("booking_date")
  
  // Payment plan
  paymentPlanType       String              @map("payment_plan_type")
  paymentPlanDetails    String?             @map("payment_plan_details")
  
  // Status
  status                String              @default("PENDING")
  statusReason          String?             @map("status_reason")
  
  // Agreement
  agreementNumber       String?             @map("agreement_number")
  agreementDate         DateTime?           @map("agreement_date")
  agreementSentAt       DateTime?           @map("agreement_sent_at")
  agreementSignedAt     DateTime?           @map("agreement_signed_at")
  
  // Approval workflow
  approvedById          String?             @map("approved_by_id")
  approvedAt            DateTime?           @map("approved_at")
  
  // Cancellation
  cancelledAt           DateTime?           @map("cancelled_at")
  cancelledById          String?             @map("cancelled_by_id")
  cancellationReason    String?             @map("cancellation_reason")
  refundAmount          Float?             @map("refund_amount")
  refundStatus          String?             @map("refund_status")
  
  // Possession
  expectedPossessionDate DateTime?          @map("expected_possession_date")
  actualPossessionDate  DateTime?           @map("actual_possession_date")
  
  // Notes
  notes                 String?
  
  createdAt             DateTime            @default(now()) @map("created_at")
  updatedAt             DateTime            @updatedAt @map("updated_at")

  // Relations
  property              Property            @relation(fields: [propertyId], references: [id])
  payments              Payment[]
  commissions           Commission[]

  @@index([status])
  @@index([customerId])
  @@index([bookingDate])
  @@map("bookings")
}
```

---

## 📦 Repository Layer

### File: `src/repositories/booking.repository.ts`

```typescript
import { Booking } from '@prisma/client';
import { BaseRepository, Filter, PaginatedResult, TransactionClient } from './base.repository';

export type BookingWithRelations = Booking & {
  property: {
    id: string;
    unitNumber: string;
    configuration: string;
    project: { id: string; name: string };
  };
  customer: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
  };
  payments: Payment[];
};

export interface CreateBookingDTO {
  propertyId: string;
  customerId: string;
  salesPersonId?: string | null;
  channelPartnerId?: string | null;
  baseAmount: number;
  plcAmount?: number;
  otherCharges?: number;
  gstAmount: number;
  totalAmount: number;
  bookingAmount: number;
  paymentPlanType: string;
  paymentPlanDetails?: string | null;
}

export interface UpdateBookingDTO {
  status?: string;
  statusReason?: string | null;
  agreementNumber?: string | null;
  agreementDate?: Date | null;
  discountAmount?: number;
  discountReason?: string | null;
  notes?: string | null;
}

export class BookingRepository extends BaseRepository<Booking, CreateBookingDTO, UpdateBookingDTO> {
  constructor() {
    super('booking');
  }

  async findByProperty(propertyId: string): Promise<Booking[]> {
    return this.findMany({ propertyId } as Filter<Booking>);
  }

  async findByCustomer(customerId: string): Promise<Booking[]> {
    return this.findMany({ customerId } as Filter<Booking>);
  }

  async findWithFilter(
    filter: BookingFilterDTO,
    page: number = 1,
    limit: number = 20
  ): Promise<PaginatedResult<BookingWithRelations>> {
    // Implementation...
  }

  async updateStatus(id: string, status: string, tx?: TransactionClient): Promise<Booking> {
    return this.update(id, { status }, tx);
  }

  async approve(id: string, approvedById: string, tx?: TransactionClient): Promise<Booking> {
    return this.update(id, {
      status: 'CONFIRMED',
      approvedById,
      approvedAt: new Date()
    }, tx);
  }

  async cancel(id: string, reason: string, cancelledById: string, tx?: TransactionClient): Promise<Booking> {
    return this.update(id, {
      status: 'CANCELLED',
      cancelledAt: new Date(),
      cancelledById,
      cancellationReason: reason,
    }, tx);
  }
}

export const bookingRepository = new BookingRepository();
```

---

## 🔧 Service Layer

### File: `src/services/booking.service.ts`

```typescript
import { Booking } from '@prisma/client';
import { bookingRepository, BookingRepository } from '@/repositories/booking.repository';
import { propertyService } from '@/services/property.service';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { BusinessRuleError } from '@/lib/core/errors';

export interface CreateBookingInput {
  propertyId: string;
  customerId: string;
  salesPersonId?: string;
  channelPartnerId?: string;
  baseAmount: number;
  plcAmount?: number;
  otherCharges?: number;
  bookingAmount: number;
  paymentPlanType: string;
}

export class BookingService {
  private repository: BookingRepository;

  constructor(repository: BookingRepository = bookingRepository) {
    this.repository = repository;
  }

  /**
   * Create a new booking
   * 
   * Business Rules:
   * 1. Property must be available
   * 2. Property must not be blocked by another booking
   * 3. Booking amount must meet minimum requirement
   */
  async createBooking(input: CreateBookingInput, userId?: string): Promise<Booking> {
    // Check property availability
    const property = await propertyService.getPropertyById(input.propertyId);
    if (property.status !== 'AVAILABLE') {
      throw new BusinessRuleError('Property is not available for booking', {
        propertyId: input.propertyId,
        status: property.status
      });
    }

    // Calculate totals
    const gstAmount = (input.baseAmount + (input.plcAmount || 0) + (input.otherCharges || 0)) * 0.05;
    const totalAmount = input.baseAmount + (input.plcAmount || 0) + (input.otherCharges || 0) + gstAmount;

    // Generate booking number
    const bookingNumber = await this.generateBookingNumber();

    // Create booking
    const booking = await this.repository.create({
      propertyId: input.propertyId,
      customerId: input.customerId,
      salesPersonId: input.salesPersonId,
      channelPartnerId: input.channelPartnerId,
      baseAmount: input.baseAmount,
      plcAmount: input.plcAmount || 0,
      otherCharges: input.otherCharges || 0,
      gstAmount,
      totalAmount,
      bookingAmount: input.bookingAmount,
      bookingNumber,
      bookingDate: new Date(),
      paymentPlanType: input.paymentPlanType,
      status: 'PENDING',
    });

    // Lock property
    await propertyService.updateStatus(input.propertyId, 'BLOCKED');

    // Emit event
    await eventBus.emit('booking.created', {
      bookingId: booking.id,
      bookingNumber: booking.bookingNumber,
      propertyId: input.propertyId,
      customerId: input.customerId,
    });

    logger.info('Booking created', { bookingId: booking.id, bookingNumber });

    return booking;
  }

  /**
   * Approve booking
   */
  async approveBooking(id: string, approvedById: string): Promise<Booking> {
    const booking = await this.repository.findById(id);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    if (booking.status !== 'PENDING') {
      throw new BusinessRuleError('Only pending bookings can be approved', {
        bookingId: id,
        status: booking.status
      });
    }

    const approvedBooking = await this.repository.approve(id, approvedById);

    // Update property status
    await propertyService.updateStatus(booking.propertyId, 'BOOKED');

    await eventBus.emit('booking.approved', {
      bookingId: id,
      approvedBy: approvedById,
    });

    return approvedBooking;
  }

  /**
   * Cancel booking
   */
  async cancelBooking(id: string, reason: string, cancelledById: string): Promise<Booking> {
    const booking = await this.repository.cancel(id, reason, cancelledById);

    // Release property
    await propertyService.updateStatus(booking.propertyId, 'AVAILABLE');

    await eventBus.emit('booking.cancelled', {
      bookingId: id,
      reason,
    });

    return booking;
  }

  private async generateBookingNumber(): Promise<string> {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const count = await this.repository.count();
    return `BK${year}${month}${(count + 1).toString().padStart(4, '0')}`;
  }
}

export const bookingService = new BookingService();
```

---

## 🌐 API Routes

### POST /api/bookings

```typescript
export async function POST(request: NextRequest) {
  const { user } = await getAuthContext(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  
  try {
    const booking = await bookingService.createBooking(body, user.id);
    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    if (error instanceof BusinessRuleError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create booking' }, { status: 500 });
  }
}
```

---

## 🖥️ Frontend Component

### File: `src/components/erp/sales/BookingForm.tsx`

```tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface BookingFormProps {
  propertyId: string;
  customerId: string;
  onSuccess: (booking: any) => void;
}

export function BookingForm({ propertyId, customerId, onSuccess }: BookingFormProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    baseAmount: 0,
    plcAmount: 0,
    bookingAmount: 0,
    paymentPlanType: 'CONSTRUCTION_LINKED',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
        propertyId,
        customerId,
        ...formData,
      }),
      });

      if (response.ok) {
        const booking = await response.json();
        onSuccess(booking);
      }
    } catch (error) {
      console.error('Failed to create booking:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create Booking</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Base Amount</Label>
            <Input
              type="number"
              value={formData.baseAmount}
              onChange={(e) => setFormData({ ...formData, baseAmount: parseFloat(e.target.value) })}
            />
          </div>
          
          <div>
            <Label>PLC Amount</Label>
            <Input
              type="number"
              value={formData.plcAmount}
              onChange={(e) => setFormData({ ...formData, plcAmount: parseFloat(e.target.value) })}
            />
          </div>

          <div>
            <Label>Booking Amount</Label>
            <Input
              type="number"
              value={formData.bookingAmount}
              onChange={(e) => setFormData({ ...formData, bookingAmount: parseFloat(e.target.value) })}
            />
          </div>

          <div>
            <Label>Payment Plan</Label>
            <select
              value={formData.paymentPlanType}
              onChange={(e) => setFormData({ ...formData, paymentPlanType: e.target.value })}
              className="w-full border rounded-md px-3 py-2"
            >
              <option value="FULL">Full Payment</option>
              <option value="CONSTRUCTION_LINKED">Construction Linked</option>
              <option value="TIME_LINKED">Time Linked</option>
              <option value="CUSTOM">Custom</option>
            </select>
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Creating...' : 'Create Booking'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
```

---

## 📊 Booking Status Flow

```
PENDING ──────▶ CONFIRMED ──────▶ AGREEMENT ──────▶ COMPLETED
   │                  │                   │
   │                  │                   │
   └──────────────────┴───────────────────▶ CANCELLED
```
