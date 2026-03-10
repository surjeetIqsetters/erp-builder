# Warranty Management

## 📋 Overview

The Warranty Management module handles property warranties, warranty claims, and maintenance requests.

### Features
- Warranty period tracking
- Warranty claim submission
- Claim status management
- Maintenance scheduling
- Warranty document management
- Expiry notifications

---

## 🗄️ Database Schema

### Prisma Model: `Warranty`

```prisma
model Warranty {
  id                    String    @id @default(cuid())
  
  // Property Reference
  propertyId            String    @map("property_id")
  bookingId             String    @map("booking_id")
  customerId            String    @map("customer_id")
  
  // Warranty Details
  warrantyNumber        String    @unique @map("warranty_number")
  warrantyType          String    @map("warranty_type") // STRUCTURAL, FITTINGS, COMMON_AREA, ROOF
  
  // Coverage
  coverageDetails       String?   @map("coverage_details") // JSON array of covered items
  
  // Period
  startDate             DateTime  @map("start_date")
  endDate               DateTime  @map("end_date")
  durationMonths        Int       @map("duration_months")
  
  // Status
  status                String    @default("ACTIVE") // ACTIVE, EXPIRED, CLAIMED, VOID
  
  // Terms
  termsAndConditions    String?   @map("terms_and_conditions")
  exclusions            String?   // JSON array
  
  // Provider
  warrantyProvider      String?   @map("warranty_provider")
  providerContact       String?   @map("provider_contact")
  
  // Documents
  warrantyDocument      String?   @map("warranty_document") // File path
  
  // Notes
  notes                 String?
  
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  // Relations
  property              Property  @relation(fields: [propertyId], references: [id])
  booking               Booking   @relation(fields: [bookingId], references: [id])
  customer              Customer  @relation(fields: [customerId], references: [id])
  claims                WarrantyClaim[]
  
  @@index([propertyId])
  @@index([customerId])
  @@index([endDate])
  @@map("warranties")
}
```

### Prisma Model: `WarrantyClaim`

```prisma
model WarrantyClaim {
  id                    String    @id @default(cuid())
  
  // Warranty Reference
  warrantyId            String    @map("warranty_id")
  
  // Claim Details
  claimNumber           String    @unique @map("claim_number")
  claimType             String    @map("claim_type") // REPAIR, REPLACEMENT, REFUND
  category              String    // PLUMBING, ELECTRICAL, STRUCTURAL, FITTINGS, OTHER
  
  // Issue Details
  issueDescription      String    @map("issue_description")
  issueReportedAt       DateTime  @map("issue_reported_at") // When customer reported
  issueSeverity         String    @map("issue_severity") // MINOR, MODERATE, MAJOR, CRITICAL
  
  // Status
  status                String    @default("SUBMITTED") // SUBMITTED, UNDER_REVIEW, APPROVED, IN_PROGRESS, COMPLETED, REJECTED
  
  // Assignment
  assignedToId          String?   @map("assigned_to_id") // Technician
  assignedAt            DateTime? @map("assigned_at")
  
  // Resolution
  resolution            String?
  resolvedAt            DateTime? @map("resolved_at")
  rejectedAt            DateTime? @map("rejected_at")
  rejectionReason       String?   @map("rejection_reason")
  
  // Cost
  estimatedCost         Float?    @map("estimated_cost")
  actualCost            Float?    @map("actual_cost")
  costBorneBy           String?   @map("cost_borne_by") // BUILDER, CUSTOMER, WARRANTY_PROVIDER
  
  // Scheduling
  scheduledDate         DateTime? @map("scheduled_date")
  scheduledTime         String?   @map("scheduled_time")
  completedDate         DateTime? @map("completed_date")
  
  // Attachments
  attachments           String?   // JSON array of file paths
  
  // Customer Feedback
  customerRating        Int?      @map("customer_rating") // 1-5
  customerFeedback      String?   @map("customer_feedback")
  
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  // Relations
  warranty              Warranty  @relation(fields: [warrantyId], references: [id], onDelete: Cascade)
  
  @@index([warrantyId])
  @@index([status])
  @@map("warranty_claims")
}
```

---

## 📦 Service Layer

### File: `src/services/warranty.service.ts`

```typescript
import { Warranty, WarrantyClaim } from '@prisma/client';
import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { NotFoundError, BusinessRuleError, assertExists } from '@/lib/core/errors';

// Default warranty periods by type (in months)
const DEFAULT_WARRANTY_PERIODS = {
  STRUCTURAL: 120,     // 10 years
  FITTINGS: 12,        // 1 year
  COMMON_AREA: 36,     // 3 years
  ROOF: 60,            // 5 years
  PLUMBING: 12,
  ELECTRICAL: 12
};

export interface CreateWarrantyInput {
  propertyId: string;
  bookingId: string;
  customerId: string;
  warrantyType: string;
  startDate: Date;
  durationMonths?: number;
  coverageDetails?: string[];
  warrantyProvider?: string;
  termsAndConditions?: string;
}

export interface CreateClaimInput {
  warrantyId: string;
  claimType: string;
  category: string;
  issueDescription: string;
  issueSeverity: string;
  attachments?: string[];
}

export class WarrantyService {
  /**
   * Create warranty for a property
   */
  async createWarranty(input: CreateWarrantyInput): Promise<Warranty> {
    const duration = input.durationMonths || DEFAULT_WARRANTY_PERIODS[input.warrantyType] || 12;
    const endDate = new Date(input.startDate);
    endDate.setMonth(endDate.getMonth() + duration);

    const warrantyNumber = await this.generateWarrantyNumber();

    const warranty = await db.warranty.create({
      data: {
        id: generateId('WNT'),
        warrantyNumber,
        propertyId: input.propertyId,
        bookingId: input.bookingId,
        customerId: input.customerId,
        warrantyType: input.warrantyType,
        startDate: input.startDate,
        endDate,
        durationMonths: duration,
        coverageDetails: input.coverageDetails ? JSON.stringify(input.coverageDetails) : null,
        warrantyProvider: input.warrantyProvider,
        termsAndConditions: input.termsAndConditions,
        status: 'ACTIVE'
      }
    });

    await eventBus.emit('warranty.created', { warrantyId: warranty.id });
    return warranty;
  }

  /**
   * Create warranty claim
   */
  async createClaim(input: CreateClaimInput, customerId: string): Promise<WarrantyClaim> {
    const warranty = await db.warranty.findUnique({
      where: { id: input.warrantyId }
    });

    assertExists(warranty, 'Warranty', input.warrantyId);

    // Validate warranty is active
    if (warranty.status !== 'ACTIVE') {
      throw new BusinessRuleError('Warranty is not active');
    }

    if (new Date() > warranty.endDate) {
      throw new BusinessRuleError('Warranty has expired');
    }

    const claimNumber = await this.generateClaimNumber();

    const claim = await db.warrantyClaim.create({
      data: {
        id: generateId('CLM'),
        warrantyId: input.warrantyId,
        claimNumber,
        claimType: input.claimType,
        category: input.category,
        issueDescription: input.issueDescription,
        issueSeverity: input.issueSeverity,
        issueReportedAt: new Date(),
        attachments: input.attachments ? JSON.stringify(input.attachments) : null,
        status: 'SUBMITTED'
      }
    });

    await eventBus.emit('warranty.claim.created', { claimId: claim.id });
    return claim;
  }

  /**
   * Update claim status
   */
  async updateClaimStatus(
    claimId: string,
    status: string,
    options?: {
      assignedToId?: string;
      scheduledDate?: Date;
      estimatedCost?: number;
      resolution?: string;
      rejectionReason?: string;
    }
  ): Promise<WarrantyClaim> {
    const claim = await db.warrantyClaim.findUnique({ where: { id: claimId } });
    assertExists(claim, 'Claim', claimId);

    const updateData: Record<string, unknown> = { status };

    if (status === 'IN_PROGRESS' && options?.assignedToId) {
      updateData.assignedToId = options.assignedToId;
      updateData.assignedAt = new Date();
    }

    if (status === 'APPROVED') {
      updateData.estimatedCost = options?.estimatedCost;
      updateData.scheduledDate = options?.scheduledDate;
    }

    if (status === 'COMPLETED') {
      updateData.resolvedAt = new Date();
      updateData.resolution = options?.resolution;
    }

    if (status === 'REJECTED') {
      updateData.rejectedAt = new Date();
      updateData.rejectionReason = options?.rejectionReason;
    }

    return db.warrantyClaim.update({
      where: { id: claimId },
      data: updateData
    });
  }

  /**
   * Get warranties expiring soon
   */
  async getExpiringWarranties(days: number = 30): Promise<Warranty[]> {
    const now = new Date();
    const expiryThreshold = new Date();
    expiryThreshold.setDate(expiryThreshold.getDate() + days);

    return db.warranty.findMany({
      where: {
        status: 'ACTIVE',
        endDate: {
          gte: now,
          lte: expiryThreshold
        }
      },
      include: {
        property: { select: { unitNumber: true, project: { select: { name: true } } } },
        customer: { select: { name: true, phone: true, email: true } }
      }
    });
  }

  /**
   * Get warranty by property
   */
  async getWarrantiesByProperty(propertyId: string): Promise<Warranty[]> {
    return db.warranty.findMany({
      where: { propertyId },
      include: {
        claims: {
          orderBy: { createdAt: 'desc' },
          take: 5
        }
      }
    });
  }

  /**
   * Get claims statistics
   */
  async getClaimStatistics(): Promise<ClaimStatistics> {
    const [total, pending, inProgress, completed, rejected] = await Promise.all([
      db.warrantyClaim.count(),
      db.warrantyClaim.count({ where: { status: 'SUBMITTED' } }),
      db.warrantyClaim.count({ where: { status: 'IN_PROGRESS' } }),
      db.warrantyClaim.count({ where: { status: 'COMPLETED' } }),
      db.warrantyClaim.count({ where: { status: 'REJECTED' } })
    ]);

    // Average resolution time
    const completedClaims = await db.warrantyClaim.findMany({
      where: { status: 'COMPLETED', resolvedAt: { not: null } },
      select: { createdAt: true, resolvedAt: true }
    });

    const avgResolutionMs = completedClaims.reduce((sum, c) => {
      return sum + (c.resolvedAt!.getTime() - c.createdAt.getTime());
    }, 0) / (completedClaims.length || 1);

    return {
      total,
      pending,
      inProgress,
      completed,
      rejected,
      averageResolutionDays: avgResolutionMs / (1000 * 60 * 60 * 24)
    };
  }

  /**
   * Check and expire warranties
   */
  async expireWarranties(): Promise<{ count: number }> {
    const result = await db.warranty.updateMany({
      where: {
        status: 'ACTIVE',
        endDate: { lt: new Date() }
      },
      data: { status: 'EXPIRED' }
    });

    return { count: result.count };
  }

  private async generateWarrantyNumber(): Promise<string> {
    const count = await db.warranty.count();
    return `WNT-${new Date().getFullYear()}-${(count + 1).toString().padStart(6, '0')}`;
  }

  private async generateClaimNumber(): Promise<string> {
    const count = await db.warrantyClaim.count({
      where: {
        createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) }
      }
    });
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `CLM-${date}-${(count + 1).toString().padStart(4, '0')}`;
  }
}

export const warrantyService = new WarrantyService();
```

---

## 🌐 API Routes

```typescript
// GET /api/warranties
export async function GET(request: NextRequest) {
  const user = await requireAuth(request);
  
  const propertyId = searchParams.get('propertyId');
  const customerId = searchParams.get('customerId');
  
  const warranties = propertyId
    ? await warrantyService.getWarrantiesByProperty(propertyId)
    : await db.warranty.findMany({ where: { customerId } });
  
  return NextResponse.json(warranties);
}

// POST /api/warranties
export async function POST(request: NextRequest) {
  const user = await requirePermission(request, 'WARRANTY_CREATE');
  const body = await request.json();
  
  const warranty = await warrantyService.createWarranty(body);
  return NextResponse.json(warranty, { status: 201 });
}

// POST /api/warranties/[id]/claims
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth(request);
  const { id } = await params;
  const body = await request.json();
  
  const claim = await warrantyService.createClaim({ ...body, warrantyId: id }, user.id);
  return NextResponse.json(claim, { status: 201 });
}
```

---

## 📊 Warranty Dashboard

```tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

export default function WarrantyManagement() {
  const [warranties, setWarranties] = useState([]);
  const [claims, setClaims] = useState([]);
  const [statistics, setStatistics] = useState(null);

  const STATUS_COLORS = {
    ACTIVE: 'bg-green-500',
    EXPIRED: 'bg-gray-500',
    CLAIMED: 'bg-blue-500',
    VOID: 'bg-red-500'
  };

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-3xl font-bold">Warranty Management</h1>

      {/* Statistics */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Active Warranties</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{statistics?.activeWarranties || 0}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Expiring Soon</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-orange-600">{statistics?.expiringSoon || 0}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Pending Claims</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-yellow-600">{statistics?.pendingClaims || 0}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Avg Resolution</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{statistics?.avgResolutionDays?.toFixed(1) || 0} days</div></CardContent>
        </Card>
      </div>

      {/* Warranties List */}
      <Card>
        <CardHeader><CardTitle>Active Warranties</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-4">
            {warranties.map((warranty: any) => {
              const remaining = Math.max(0, 
                Math.ceil((new Date(warranty.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              );
              const total = warranty.durationMonths * 30;
              const progress = ((total - remaining) / total) * 100;

              return (
                <div key={warranty.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="font-mono text-sm">{warranty.warrantyNumber}</span>
                      <h3 className="font-medium">{warranty.property?.unitNumber}</h3>
                      <p className="text-sm text-gray-500">{warranty.warrantyType}</p>
                    </div>
                    <Badge className={STATUS_COLORS[warranty.status]}>{warranty.status}</Badge>
                  </div>
                  <div className="mt-2">
                    <div className="flex justify-between text-sm mb-1">
                      <span>Warranty Progress</span>
                      <span>{remaining} days remaining</span>
                    </div>
                    <Progress value={progress} />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

---

## 📋 Warranty Types & Coverage

| Type | Default Period | Coverage |
|------|---------------|----------|
| STRUCTURAL | 10 years | Foundation, walls, roof structure |
| FITTINGS | 1 year | Doors, windows, fixtures |
| PLUMBING | 1 year | Pipes, faucets, water heaters |
| ELECTRICAL | 1 year | Wiring, switches, panels |
| COMMON_AREA | 3 years | Shared facilities |
| ROOF | 5 years | Roofing, waterproofing |

---

## 📝 Usage Examples

### Create Warranty

```typescript
const warranty = await warrantyService.createWarranty({
  propertyId: 'prop_123',
  bookingId: 'booking_456',
  customerId: 'cust_789',
  warrantyType: 'STRUCTURAL',
  startDate: new Date(),
  durationMonths: 120,
  coverageDetails: ['Foundation', 'Walls', 'Roof Structure']
});
```

### Submit Claim

```typescript
const claim = await warrantyService.createClaim({
  warrantyId: 'wnt_123',
  claimType: 'REPAIR',
  category: 'PLUMBING',
  issueDescription: 'Water leakage from bathroom ceiling',
  issueSeverity: 'MODERATE'
}, customerId);
```

### Update Claim Status

```typescript
await warrantyService.updateClaimStatus('clm_123', 'APPROVED', {
  assignedToId: 'technician_456',
  scheduledDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
  estimatedCost: 5000
});
```
