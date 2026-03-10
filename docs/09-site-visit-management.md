# Site Visit Management

## 📋 Overview

The Site Visit Management module handles scheduling and tracking of property site visits for leads and customers.

### Features
- Site visit scheduling
- Visit confirmation workflow
- Feedback collection
- Calendar integration
- Visit reminders
- Visit analytics

---

## 🗄️ Database Schema

### Prisma Model: `SiteVisit`

```prisma
model SiteVisit {
  id                    String    @id @default(cuid())
  
  // References
  leadId                String    @map("lead_id")
  propertyId            String?   @map("property_id")
  projectId             String?   @map("project_id")
  
  // Scheduling
  scheduledDate         DateTime  @map("scheduled_date")
  scheduledTime         String?   @map("scheduled_time")
  duration              Int?      // in minutes
  
  // Assignment
  assignedToId          String?   @map("assigned_to_id")  // Sales Executive
  assignedById          String?   @map("assigned_by_id")
  
  // Status
  status                String    @default("SCHEDULED") // SCHEDULED, CONFIRMED, COMPLETED, CANCELLED, NO_SHOW
  
  // Visit Details
  visitType             String    @map("visit_type") // INDIVIDUAL, GROUP, VIRTUAL
  numberOfVisitors      Int?      @map("number_of_visitors")
  transportation        String?   // SELF, COMPANY_PROVIDED, PICKUP_REQUIRED
  
  // Pickup Details
  pickupAddress         String?   @map("pickup_address")
  pickupTime            DateTime? @map("pickup_time")
  
  // Feedback
  feedback              String?
  interestLevel         String?   @map("interest_level") // HIGH, MEDIUM, LOW
  likedProperties       String?   @map("liked_properties")   // JSON array
  concerns              String?
  nextAction            String?   @map("next_action")
  nextActionDate        DateTime? @map("next_action_date")
  
  // Completion
  completedAt           DateTime? @map("completed_at")
  cancelledAt           DateTime? @map("cancelled_at")
  cancellationReason    String?   @map("cancellation_reason")
  
  // Reminders
  reminderSentAt        DateTime? @map("reminder_sent_at")
  confirmationSentAt    DateTime? @map("confirmation_sent_at")
  
  // Notes
  notes                 String?
  
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  // Relations
  lead                  Lead      @relation(fields: [leadId], references: [id])
  property              Property? @relation(fields: [propertyId], references: [id])
  project               Project?  @relation(fields: [projectId], references: [id])
  assignedTo            User?     @relation(fields: [assignedToId], references: [id])
  
  @@index([leadId])
  @@index([scheduledDate])
  @@index([status])
  @@map("site_visits")
}
```

---

## 📦 Service Layer

### File: `src/services/site-visit.service.ts`

```typescript
import { SiteVisit } from '@prisma/client';
import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { NotFoundError, BusinessRuleError, assertExists } from '@/lib/core/errors';

export interface ScheduleVisitInput {
  leadId: string;
  propertyId?: string;
  projectId?: string;
  scheduledDate: Date;
  scheduledTime?: string;
  duration?: number;
  assignedToId?: string;
  visitType: string;
  numberOfVisitors?: number;
  transportation?: string;
  pickupAddress?: string;
  notes?: string;
}

export class SiteVisitService {
  /**
   * Schedule a site visit
   */
  async scheduleVisit(input: ScheduleVisitInput, userId: string): Promise<SiteVisit> {
    // Verify lead exists
    const lead = await db.lead.findUnique({ where: { id: input.leadId } });
    assertExists(lead, 'Lead', input.leadId);

    // Check for conflicts
    if (input.assignedToId) {
      const conflicts = await this.checkConflicts(
        input.assignedToId,
        input.scheduledDate,
        input.duration || 60
      );
      
      if (conflicts.length > 0) {
        throw new BusinessRuleError('Schedule conflict detected', { conflicts });
      }
    }

    const visit = await db.siteVisit.create({
      data: {
        id: generateId('SV'),
        leadId: input.leadId,
        propertyId: input.propertyId,
        projectId: input.projectId,
        scheduledDate: input.scheduledDate,
        scheduledTime: input.scheduledTime,
        duration: input.duration || 60,
        assignedToId: input.assignedToId,
        assignedById: userId,
        visitType: input.visitType,
        numberOfVisitors: input.numberOfVisitors,
        transportation: input.transportation,
        pickupAddress: input.pickupAddress,
        notes: input.notes,
        status: 'SCHEDULED'
      }
    });

    // Update lead status
    await db.lead.update({
      where: { id: input.leadId },
      data: {
        status: 'SITE_VISIT',
        lastContactedAt: new Date()
      }
    });

    // Add lead activity
    await db.leadActivity.create({
      data: {
        leadId: input.leadId,
        type: 'SITE_VISIT',
        subject: 'Site visit scheduled',
        description: `Visit scheduled for ${input.scheduledDate.toISOString().split('T')[0]}`,
        performedById: userId
      }
    });

    await eventBus.emit('sitevisit.scheduled', { visitId: visit.id, leadId: input.leadId });

    return visit;
  }

  /**
   * Confirm site visit
   */
  async confirmVisit(id: string): Promise<SiteVisit> {
    const visit = await db.siteVisit.findUnique({ where: { id } });
    assertExists(visit, 'SiteVisit', id);

    if (visit.status !== 'SCHEDULED') {
      throw new BusinessRuleError('Visit cannot be confirmed');
    }

    return db.siteVisit.update({
      where: { id },
      data: { status: 'CONFIRMED', confirmationSentAt: new Date() }
    });
  }

  /**
   * Complete site visit with feedback
   */
  async completeVisit(
    id: string, 
    feedback: {
      feedback?: string;
      interestLevel?: string;
      likedProperties?: string[];
      concerns?: string;
      nextAction?: string;
      nextActionDate?: Date;
    },
    userId: string
  ): Promise<SiteVisit> {
    const visit = await db.siteVisit.findUnique({ where: { id } });
    assertExists(visit, 'SiteVisit', id);

    const updated = await db.siteVisit.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        ...feedback,
        likedProperties: feedback.likedProperties ? JSON.stringify(feedback.likedProperties) : null
      }
    });

    // Add lead activity
    await db.leadActivity.create({
      data: {
        leadId: visit.leadId,
        type: 'SITE_VISIT',
        subject: 'Site visit completed',
        description: feedback.feedback || 'Visit completed',
        nextAction: feedback.nextAction,
        nextActionDate: feedback.nextActionDate,
        performedById: userId
      }
    });

    // Update lead based on interest
    if (feedback.interestLevel === 'HIGH') {
      await db.lead.update({
        where: { id: visit.leadId },
        data: { status: 'NEGOTIATION', priority: 'HIGH' }
      });
    }

    return updated;
  }

  /**
   * Cancel site visit
   */
  async cancelVisit(id: string, reason: string): Promise<SiteVisit> {
    const visit = await db.siteVisit.findUnique({ where: { id } });
    assertExists(visit, 'SiteVisit', id);

    if (['COMPLETED', 'CANCELLED'].includes(visit.status)) {
      throw new BusinessRuleError('Visit cannot be cancelled');
    }

    return db.siteVisit.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancellationReason: reason
      }
    });
  }

  /**
   * Check for scheduling conflicts
   */
  private async checkConflicts(
    assignedToId: string,
    date: Date,
    duration: number
  ): Promise<SiteVisit[]> {
    const startTime = new Date(date);
    const endTime = new Date(date.getTime() + duration * 60 * 1000);

    return db.siteVisit.findMany({
      where: {
        assignedToId,
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
        scheduledDate: {
          gte: startTime,
          lt: endTime
        }
      }
    });
  }

  /**
   * Get upcoming visits
   */
  async getUpcomingVisits(userId?: string, days: number = 7): Promise<SiteVisit[]> {
    const now = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + days);

    return db.siteVisit.findMany({
      where: {
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
        scheduledDate: { gte: now, lte: endDate },
        ...(userId && { assignedToId: userId })
      },
      include: {
        lead: { select: { id: true, name: true, phone: true } },
        property: { select: { id: true, unitNumber: true } },
        project: { select: { id: true, name: true, location: true } }
      },
      orderBy: { scheduledDate: 'asc' }
    });
  }

  /**
   * Send visit reminders
   */
  async sendReminders(): Promise<{ count: number }> {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const dayAfter = new Date(tomorrow);
    dayAfter.setDate(dayAfter.getDate() + 1);

    const visits = await db.siteVisit.findMany({
      where: {
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
        scheduledDate: { gte: tomorrow, lt: dayAfter },
        reminderSentAt: null
      },
      include: { lead: true }
    });

    for (const visit of visits) {
      await eventBus.emit('sitevisit.reminder', { visitId: visit.id });
      await db.siteVisit.update({
        where: { id: visit.id },
        data: { reminderSentAt: new Date() }
      });
    }

    return { count: visits.length };
  }
}

export const siteVisitService = new SiteVisitService();
```

---

## 🌐 API Routes

```typescript
// GET /api/site-visits - List visits
export async function GET(request: NextRequest) {
  const user = await requireAuth(request);
  
  const searchParams = request.nextUrl.searchParams;
  const filter = {
    status: searchParams.get('status')?.split(','),
    leadId: searchParams.get('leadId'),
    dateFrom: searchParams.get('dateFrom') ? new Date(searchParams.get('dateFrom')!) : undefined,
    dateTo: searchParams.get('dateTo') ? new Date(searchParams.get('dateTo')!) : undefined
  };
  
  const result = await siteVisitService.getVisits(filter);
  return NextResponse.json(result);
}

// POST /api/site-visits - Schedule visit
export async function POST(request: NextRequest) {
  const user = await requireAuth(request);
  const body = await request.json();
  
  const visit = await siteVisitService.scheduleVisit(body, user.id);
  return NextResponse.json(visit, { status: 201 });
}
```

---

## 📊 Visit Dashboard

```tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';

const STATUS_COLORS = {
  SCHEDULED: 'bg-blue-500',
  CONFIRMED: 'bg-green-500',
  COMPLETED: 'bg-emerald-500',
  CANCELLED: 'bg-red-500',
  NO_SHOW: 'bg-gray-500'
};

export default function SiteVisitDashboard() {
  const [visits, setVisits] = useState([]);
  const [selectedDate, setSelectedDate] = useState<Date>();

  useEffect(() => {
    fetchVisits();
  }, [selectedDate]);

  const fetchVisits = async () => {
    const params = new URLSearchParams();
    if (selectedDate) {
      params.append('dateFrom', selectedDate.toISOString().split('T')[0]);
    }
    const response = await fetch(`/api/site-visits?${params}`);
    const data = await response.json();
    setVisits(data);
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Site Visits</h1>
        <Button>Schedule Visit</Button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Calendar */}
        <Card>
          <CardHeader><CardTitle>Calendar</CardTitle></CardHeader>
          <CardContent>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
            />
          </CardContent>
        </Card>

        {/* Visit List */}
        <div className="col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Today's Visits</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {visits.map((visit: any) => (
                  <div key={visit.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-medium">{visit.lead?.name}</h3>
                        <p className="text-sm text-gray-500">{visit.lead?.phone}</p>
                        <p className="text-sm">{visit.project?.name}</p>
                      </div>
                      <Badge className={STATUS_COLORS[visit.status]}>
                        {visit.status}
                      </Badge>
                    </div>
                    <div className="mt-2 flex justify-between items-center">
                      <span className="text-sm">
                        {new Date(visit.scheduledDate).toLocaleTimeString()}
                      </span>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">Reschedule</Button>
                        <Button size="sm">Complete</Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
```

---

## 📝 Usage Examples

### Schedule a Visit

```typescript
const visit = await siteVisitService.scheduleVisit({
  leadId: 'lead_123',
  projectId: 'proj_456',
  scheduledDate: new Date('2025-04-01T10:00:00'),
  visitType: 'INDIVIDUAL',
  numberOfVisitors: 2,
  transportation: 'SELF',
  assignedToId: 'user_789'
}, userId);
```

### Complete Visit with Feedback

```typescript
await siteVisitService.completeVisit('sv_123', {
  feedback: 'Customer interested in 3BHK units',
  interestLevel: 'HIGH',
  likedProperties: ['prop_1', 'prop_2'],
  concerns: 'Price concern for larger units',
  nextAction: 'Send quotation',
  nextActionDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
}, userId);
```
