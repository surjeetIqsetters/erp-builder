# Support Ticket System

## 📋 Overview

The Support Ticket System provides comprehensive customer support management with ticket tracking, escalation, and resolution workflows.

### Features
- Ticket creation and tracking
- Priority and status management
- Assignment and escalation
- SLA tracking
- Knowledge base integration
- Customer communication history

---

## 🗄️ Database Schema

### Prisma Model: `SupportTicket`

```prisma
model SupportTicket {
  id                    String    @id @default(cuid())
  
  // Ticket Details
  ticketNumber          String    @unique @map("ticket_number")
  subject               String
  description           String
  category              String    // GENERAL, PAYMENT, DOCUMENTATION, COMPLAINT, TECHNICAL
  
  // References
  customerId            String?   @map("customer_id")
  bookingId             String?   @map("booking_id")
  propertyId            String?   @map("property_id")
  
  // Assignment
  assignedToId          String?   @map("assigned_to_id")
  assignedById          String?   @map("assigned_by_id")
  assignedAt            DateTime? @map("assigned_at")
  
  // Status
  status                String    @default("OPEN") // OPEN, IN_PROGRESS, WAITING_CUSTOMER, WAITING_INTERNAL, RESOLVED, CLOSED
  priority              String    @default("MEDIUM") // LOW, MEDIUM, HIGH, URGENT
  
  // SLA
  slaDueDate            DateTime? @map("sla_due_date")
  slaBreached           Boolean   @default(false) @map("sla_breached")
  firstResponseAt       DateTime? @map("first_response_at")
  
  // Resolution
  resolution            String?
  resolvedAt            DateTime? @map("resolved_at")
  resolvedById          String?   @map("resolved_by_id")
  closedAt              DateTime? @map("closed_at")
  
  // Escalation
  escalated             Boolean   @default(false)
  escalatedToId         String?   @map("escalated_to_id")
  escalatedAt           DateTime? @map("escalated_at")
  escalationReason      String?   @map("escalation_reason")
  
  // Customer Satisfaction
  satisfactionRating    Int?      @map("satisfaction_rating") // 1-5
  satisfactionFeedback  String?   @map("satisfaction_feedback")
  
  // Timestamps
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  // Relations
  customer              Customer? @relation(fields: [customerId], references: [id])
  booking               Booking?  @relation(fields: [bookingId], references: [id])
  property              Property? @relation(fields: [propertyId], references: [id])
  assignedTo            User?     @relation(fields: [assignedToId], references: [id])
  responses             TicketResponse[]
  
  @@index([status])
  @@index([customerId])
  @@index([assignedToId])
  @@map("support_tickets")
}
```

### Prisma Model: `TicketResponse`

```prisma
model TicketResponse {
  id                    String    @id @default(cuid())
  ticketId              String    @map("ticket_id")
  userId                String?   @map("user_id")     // Support agent
  customerId            String?   @map("customer_id") // Customer response
  
  // Response Details
  message               String
  isInternal            Boolean   @default(false) @map("is_internal") // Internal note
  
  // Attachments
  attachments           String?   // JSON array
  
  createdAt             DateTime  @default(now()) @map("created_at")
  
  // Relations
  ticket                SupportTicket @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  
  @@map("ticket_responses")
}
```

---

## 📦 Service Layer

### File: `src/services/support-ticket.service.ts`

```typescript
import { SupportTicket } from '@prisma/client';
import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { NotFoundError, BusinessRuleError, assertExists } from '@/lib/core/errors';

// SLA Configuration by Priority
const SLA_HOURS = {
  URGENT: 4,
  HIGH: 8,
  MEDIUM: 24,
  LOW: 48
};

export interface CreateTicketInput {
  subject: string;
  description: string;
  category: string;
  customerId?: string;
  bookingId?: string;
  propertyId?: string;
  priority?: string;
}

export class SupportTicketService {
  /**
   * Create a new support ticket
   */
  async createTicket(input: CreateTicketInput, userId?: string): Promise<SupportTicket> {
    const ticketNumber = await this.generateTicketNumber();
    
    // Calculate SLA due date
    const slaDueDate = new Date();
    slaDueDate.setHours(
      slaDueDate.getHours() + SLA_HOURS[input.priority || 'MEDIUM']
    );

    const ticket = await db.supportTicket.create({
      data: {
        id: generateId('TKT'),
        ticketNumber,
        subject: input.subject,
        description: input.description,
        category: input.category,
        customerId: input.customerId,
        bookingId: input.bookingId,
        propertyId: input.propertyId,
        priority: input.priority || 'MEDIUM',
        slaDueDate,
        status: 'OPEN'
      }
    });

    await eventBus.emit('ticket.created', { ticketId: ticket.id, ticketNumber });
    
    return ticket;
  }

  /**
   * Assign ticket to agent
   */
  async assignTicket(ticketId: string, agentId: string, assignedBy: string): Promise<SupportTicket> {
    const ticket = await db.supportTicket.findUnique({ where: { id: ticketId } });
    assertExists(ticket, 'Ticket', ticketId);

    return db.supportTicket.update({
      where: { id: ticketId },
      data: {
        assignedToId: agentId,
        assignedById: assignedBy,
        assignedAt: new Date(),
        status: 'IN_PROGRESS'
      }
    });
  }

  /**
   * Add response to ticket
   */
  async addResponse(
    ticketId: string,
    message: string,
    options: {
      userId?: string;
      customerId?: string;
      isInternal?: boolean;
      attachments?: string[];
    }
  ): Promise<TicketResponse> {
    const ticket = await db.supportTicket.findUnique({ where: { id: ticketId } });
    assertExists(ticket, 'Ticket', ticketId);

    const response = await db.ticketResponse.create({
      data: {
        ticketId,
        message,
        userId: options.userId,
        customerId: options.customerId,
        isInternal: options.isInternal || false,
        attachments: options.attachments ? JSON.stringify(options.attachments) : null
      }
    });

    // Update ticket status and first response time
    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    
    if (!options.isInternal && !ticket.firstResponseAt) {
      updateData.firstResponseAt = new Date();
      updateData.status = 'WAITING_CUSTOMER';
    }

    await db.supportTicket.update({
      where: { id: ticketId },
      data: updateData
    });

    await eventBus.emit('ticket.response.added', { ticketId, responseId: response.id });

    return response;
  }

  /**
   * Resolve ticket
   */
  async resolveTicket(
    ticketId: string,
    resolution: string,
    resolvedBy: string
  ): Promise<SupportTicket> {
    const ticket = await db.supportTicket.findUnique({ where: { id: ticketId } });
    assertExists(ticket, 'Ticket', ticketId);

    return db.supportTicket.update({
      where: { id: ticketId },
      data: {
        status: 'RESOLVED',
        resolution,
        resolvedAt: new Date(),
        resolvedById: resolvedBy
      }
    });
  }

  /**
   * Escalate ticket
   */
  async escalateTicket(
    ticketId: string,
    escalateToId: string,
    reason: string
  ): Promise<SupportTicket> {
    const ticket = await db.supportTicket.findUnique({ where: { id: ticketId } });
    assertExists(ticket, 'Ticket', ticketId);

    const updated = await db.supportTicket.update({
      where: { id: ticketId },
      data: {
        escalated: true,
        escalatedToId: escalateToId,
        escalatedAt: new Date(),
        escalationReason: reason,
        priority: 'HIGH',
        status: 'IN_PROGRESS',
        assignedToId: escalateToId
      }
    });

    await eventBus.emit('ticket.escalated', { ticketId, escalateToId, reason });

    return updated;
  }

  /**
   * Get tickets with filtering
   */
  async getTickets(
    filter: {
      status?: string[];
      priority?: string[];
      assignedToId?: string;
      customerId?: string;
      category?: string[];
    },
    page: number = 1,
    limit: number = 20
  ) {
    const where: Record<string, unknown> = {};

    if (filter.status) where.status = { in: filter.status };
    if (filter.priority) where.priority = { in: filter.priority };
    if (filter.assignedToId) where.assignedToId = filter.assignedToId;
    if (filter.customerId) where.customerId = filter.customerId;
    if (filter.category) where.category = { in: filter.category };

    const [data, total] = await Promise.all([
      db.supportTicket.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true, phone: true } },
          assignedTo: { select: { id: true, name: true } },
          responses: { take: 1, orderBy: { createdAt: 'desc' } }
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [
          { priority: 'desc' },
          { createdAt: 'desc' }
        ]
      }),
      db.supportTicket.count({ where })
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  /**
   * Check and update SLA breaches
   */
  async checkSLABreaches(): Promise<{ breached: number }> {
    const now = new Date();
    
    const ticketsAtRisk = await db.supportTicket.findMany({
      where: {
        status: { notIn: ['RESOLVED', 'CLOSED'] },
        slaBreached: false,
        slaDueDate: { lt: now }
      }
    });

    for (const ticket of ticketsAtRisk) {
      await db.supportTicket.update({
        where: { id: ticket.id },
        data: { slaBreached: true }
      });

      await eventBus.emit('ticket.sla.breached', { ticketId: ticket.id });
    }

    return { breached: ticketsAtRisk.length };
  }

  /**
   * Get ticket statistics
   */
  async getStatistics(): Promise<TicketStatistics> {
    const [total, open, inProgress, resolved, slaBreached] = await Promise.all([
      db.supportTicket.count(),
      db.supportTicket.count({ where: { status: 'OPEN' } }),
      db.supportTicket.count({ where: { status: 'IN_PROGRESS' } }),
      db.supportTicket.count({ where: { status: 'RESOLVED' } }),
      db.supportTicket.count({ where: { slaBreached: true } })
    ]);

    // Calculate average resolution time
    const resolvedTickets = await db.supportTicket.findMany({
      where: { status: 'RESOLVED', resolvedAt: { not: null } },
      select: { createdAt: true, resolvedAt: true }
    });

    const avgResolutionMs = resolvedTickets.reduce((sum, t) => {
      return sum + (t.resolvedAt!.getTime() - t.createdAt.getTime());
    }, 0) / (resolvedTickets.length || 1);

    return {
      total,
      open,
      inProgress,
      resolved,
      slaBreached,
      averageResolutionHours: avgResolutionMs / (1000 * 60 * 60)
    };
  }

  private async generateTicketNumber(): Promise<string> {
    const count = await db.supportTicket.count({
      where: {
        createdAt: {
          gte: new Date(new Date().setHours(0, 0, 0, 0))
        }
      }
    });
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `TKT-${date}-${(count + 1).toString().padStart(4, '0')}`;
  }
}

export const supportTicketService = new SupportTicketService();
```

---

## 🌐 API Routes

```typescript
// GET /api/support-tickets
export async function GET(request: NextRequest) {
  const user = await requireAuth(request);
  
  const filter = {
    status: searchParams.get('status')?.split(','),
    priority: searchParams.get('priority')?.split(','),
    assignedToId: searchParams.get('assignedToId'),
    customerId: searchParams.get('customerId')
  };
  
  const result = await supportTicketService.getTickets(filter, page, limit);
  return NextResponse.json(result);
}

// POST /api/support-tickets
export async function POST(request: NextRequest) {
  const user = await requireAuth(request);
  const body = await request.json();
  
  const ticket = await supportTicketService.createTicket(body, user.id);
  return NextResponse.json(ticket, { status: 201 });
}
```

---

## 📊 Support Dashboard

```tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

const STATUS_COLORS = {
  OPEN: 'bg-red-500',
  IN_PROGRESS: 'bg-blue-500',
  WAITING_CUSTOMER: 'bg-yellow-500',
  WAITING_INTERNAL: 'bg-orange-500',
  RESOLVED: 'bg-green-500',
  CLOSED: 'bg-gray-500'
};

const PRIORITY_COLORS = {
  LOW: 'bg-gray-100 text-gray-700',
  MEDIUM: 'bg-blue-100 text-blue-700',
  HIGH: 'bg-orange-100 text-orange-700',
  URGENT: 'bg-red-100 text-red-700'
};

export default function SupportDashboard() {
  const [tickets, setTickets] = useState([]);
  const [statistics, setStatistics] = useState(null);

  useEffect(() => {
    fetchTickets();
    fetchStatistics();
  }, []);

  return (
    <div className="space-y-6 p-6">
      {/* Statistics */}
      <div className="grid grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Total Tickets</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{statistics?.total || 0}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Open</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-red-600">{statistics?.open || 0}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">In Progress</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-blue-600">{statistics?.inProgress || 0}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Resolved</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-green-600">{statistics?.resolved || 0}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">SLA Breached</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-red-600">{statistics?.slaBreached || 0}</div></CardContent>
        </Card>
      </div>

      {/* Ticket List */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Active Tickets</CardTitle>
            <Button>Create Ticket</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {tickets.map((ticket: any) => (
              <div key={ticket.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono">{ticket.ticketNumber}</span>
                      <Badge className={PRIORITY_COLORS[ticket.priority]}>{ticket.priority}</Badge>
                    </div>
                    <h3 className="font-medium mt-1">{ticket.subject}</h3>
                    <p className="text-sm text-gray-500">{ticket.customer?.name}</p>
                  </div>
                  <Badge className={STATUS_COLORS[ticket.status]}>{ticket.status}</Badge>
                </div>
                <div className="mt-2 flex justify-between items-center text-sm">
                  <span className="text-gray-500">
                    Created: {new Date(ticket.createdAt).toLocaleDateString()}
                  </span>
                  {ticket.slaDueDate && (
                    <span className={ticket.slaBreached ? 'text-red-600' : ''}>
                      SLA: {new Date(ticket.slaDueDate).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

---

## 📊 SLA Configuration

| Priority | Response Time | Resolution Time |
|----------|--------------|-----------------|
| URGENT | 1 hour | 4 hours |
| HIGH | 2 hours | 8 hours |
| MEDIUM | 4 hours | 24 hours |
| LOW | 8 hours | 48 hours |

---

## 📝 Usage Examples

### Create Ticket

```typescript
const ticket = await supportTicketService.createTicket({
  subject: 'Payment not reflected',
  description: 'Customer made payment 3 days ago but not showing in system',
  category: 'PAYMENT',
  customerId: 'cust_123',
  bookingId: 'booking_456',
  priority: 'HIGH'
});
```

### Add Response

```typescript
await supportTicketService.addResponse(
  'ticket_123',
  'We have verified the payment. It will be reflected within 24 hours.',
  { userId: 'agent_456', isInternal: false }
);
```

### Resolve Ticket

```typescript
await supportTicketService.resolveTicket(
  'ticket_123',
  'Payment reflected in system. Sent confirmation to customer.',
  'agent_456'
);
```
