# Property & Inventory Management

## 📋 Overview

The Property Management module handles the complete lifecycle of real estate inventory from creation to sale.

### Features
- Property inventory management
- Unit status tracking (Available, Blocked, Booked, Sold)
- Property blocking with auto-release
- Price calculation with multiple components
- Bulk operations support
- Inventory analytics

---

## 🗄️ Database Schema

### Prisma Model: `Project`

```prisma
model Project {
  id                    String    @id @default(cuid())
  name                  String
  code                  String    @unique
  description           String?
  location              String
  address               String?
  
  // Project Details
  type                  String    // RESIDENTIAL, COMMERCIAL, MIXED
  status                String    @default("PRE_LAUNCH") // PRE_LAUNCH, UNDER_CONSTRUCTION, READY_TO_MOVE
  
  // Area Details
  totalArea             Float?    @map("total_area")        // Total land area in sq ft
  totalUnits            Int       @map("total_units")
  
  // Timeline
  launchDate            DateTime? @map("launch_date")
  possessionDate        DateTime? @map("possession_date")
  
  // Pricing
  startingPrice         Float?    @map("starting_price")
  
  // Amenities & Features
  amenities             String?   // JSON array
  
  // Documents
  reraNumber            String?   @map("rera_number")
  reraValidTill         DateTime? @map("rera_valid_till")
  
  // Media
  images                String?   // JSON array
  virtualTourUrl        String?   @map("virtual_tour_url")
  
  // Status
  isActive              Boolean   @default(true) @map("is_active")
  
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  // Relations
  towers                Tower[]
  properties            Property[]
  
  @@map("projects")
}
```

### Prisma Model: `Tower`

```prisma
model Tower {
  id                    String    @id @default(cuid())
  projectId             String    @map("project_id")
  name                  String
  code                  String
  
  // Structure
  floors                Int
  unitsPerFloor         Int       @map("units_per_floor")
  totalUnits            Int       @map("total_units")
  
  // Status
  status                String    @default("UNDER_CONSTRUCTION")
  
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  // Relations
  project               Project   @relation(fields: [projectId], references: [id])
  floors                Floor[]
  properties            Property[]
  
  @@unique([projectId, code])
  @@map("towers")
}
```

### Prisma Model: `Property`

```prisma
model Property {
  id                    String    @id @default(cuid())
  projectId             String    @map("project_id")
  towerId               String?   @map("tower_id")
  floorId               String?   @map("floor_id")
  
  // Unit Details
  unitNumber            String    @map("unit_number")
  propertyType          String    @map("property_type")  // APARTMENT, VILLA, PLOT, SHOP, OFFICE
  configuration         String    // 1BHK, 2BHK, 3BHK, etc.
  
  // Area Details (in sq ft)
  superArea             Float     @map("super_area")
  carpetArea            Float     @map("carpet_area")
  builtUpArea           Float?    @map("built_up_area")
  balconyArea           Float?    @map("balcony_area")
  terraceArea           Float?    @map("terrace_area")
  
  // Pricing
  basePrice             Float     @map("base_price")      // Per sq ft
  floorRise             Float?    @map("floor_rise")      // Additional per floor
  plcCharges            Float?    @map("plc_charges")     // Preferential location charges
  otherCharges          Float?    @map("other_charges")
  totalPrice            Float     @map("total_price")
  
  // Features
  facing                String?
  view                  String?
  
  // Status
  status                String    @default("AVAILABLE")  // AVAILABLE, BLOCKED, BOOKED, SOLD, ON_HOLD, NOT_RELEASED
  
  // Sale Info
  soldPrice             Float?    @map("sold_price")
  soldDate              DateTime? @map("sold_date")
  
  // Timeline
  possessionDate        DateTime? @map("possession_date")
  
  // Remarks
  remarks               String?
  
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  // Relations
  project               Project   @relation(fields: [projectId], references: [id])
  tower                 Tower?    @relation(fields: [towerId], references: [id])
  floor                 Floor?    @relation(fields: [floorId], references: [id])
  bookings              Booking[]
  blocks                PropertyBlock[]
  
  @@unique([projectId, towerId, unitNumber])
  @@index([status])
  @@index([projectId])
  @@map("properties")
}
```

### Prisma Model: `PropertyBlock`

```prisma
model PropertyBlock {
  id                    String    @id @default(cuid())
  propertyId            String    @map("property_id")
  
  // Block Details
  blockedFor            String    @map("blocked_for")    // Customer ID
  blockedBy             String    @map("blocked_by")     // User ID
  reason                String?
  validUntil            DateTime  @map("valid_until")
  
  // Release Info
  releasedAt            DateTime? @map("released_at")
  releasedBy            String?   @map("released_by")
  releaseReason         String?   @map("release_reason")
  
  // Booking Reference
  bookingId             String?   @map("booking_id")
  
  createdAt             DateTime  @default(now()) @map("created_at")
  
  // Relations
  property              Property  @relation(fields: [propertyId], references: [id], onDelete: Cascade)
  
  @@index([propertyId])
  @@index([validUntil])
  @@map("property_blocks")
}
```

---

## 📦 Service Layer

### File: `src/services/property.service.ts`

```typescript
import { Property, PropertyStatus, PropertyType } from '@prisma/client';
import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { cache } from '@/lib/core/cache';
import { NotFoundError, BusinessRuleError, ConflictError } from '@/lib/core/errors';

// ============================================
// TYPES
// ============================================

export interface CreatePropertyInput {
  projectId: string;
  towerId?: string;
  unitNumber: string;
  propertyType: PropertyType;
  configuration: string;
  superArea: number;
  carpetArea: number;
  basePrice: number;
  floorRise?: number;
  plcCharges?: number;
  otherCharges?: number;
  facing?: string;
}

export interface PropertyFilter {
  status?: PropertyStatus | PropertyStatus[];
  propertyType?: PropertyType | PropertyType[];
  projectId?: string | string[];
  configuration?: string | string[];
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  search?: string;
}

export interface PriceCalculationResult {
  basePrice: number;
  floorRise: number;
  plcCharges: number;
  otherCharges: number;
  gst: number;
  stampDuty: number;
  registration: number;
  legalCharges: number;
  maintenanceDeposit: number;
  societyCharges: number;
  discounts: number;
  grandTotal: number;
  breakdown: Array<{ component: string; amount: number; percentage?: number }>;
}

// ============================================
// STATUS TRANSITIONS
// ============================================

const VALID_STATUS_TRANSITIONS: Record<PropertyStatus, PropertyStatus[]> = {
  AVAILABLE: ['BLOCKED', 'BOOKED', 'SOLD', 'ON_HOLD'],
  BLOCKED: ['AVAILABLE', 'BOOKED', 'SOLD'],
  BOOKED: ['SOLD', 'AVAILABLE'], // Available on cancellation
  SOLD: [], // Terminal state
  ON_HOLD: ['AVAILABLE', 'BLOCKED', 'BOOKED'],
  NOT_RELEASED: ['AVAILABLE'],
};

// ============================================
// PROPERTY SERVICE CLASS
// ============================================

export class PropertyService {
  private cachePrefix = 'property';
  private cacheTTL = 300;

  /**
   * Create a new property
   */
  async createProperty(input: CreatePropertyInput): Promise<Property> {
    // Check for duplicate unit number
    const existing = await db.property.findFirst({
      where: { 
        projectId: input.projectId, 
        towerId: input.towerId || null, 
        unitNumber: input.unitNumber 
      }
    });

    if (existing) {
      throw new ConflictError(`Unit ${input.unitNumber} already exists`);
    }

    const totalPrice = this.calculateTotalPrice(input);

    const property = await db.property.create({
      data: {
        id: generateId('PROP'),
        ...input,
        totalPrice,
        status: 'AVAILABLE'
      }
    });

    await eventBus.emit('property.created', { propertyId: property.id });
    return property;
  }

  /**
   * Block property for a customer
   */
  async blockProperty(
    id: string, 
    input: { blockedFor: string; blockedBy: string; validUntil: Date; reason?: string }
  ): Promise<Property> {
    const property = await db.property.findUnique({ where: { id } });
    
    if (!property) throw new NotFoundError('Property', id);
    if (property.status !== 'AVAILABLE') {
      throw new BusinessRuleError('Property is not available for blocking');
    }

    // Create block record
    await db.propertyBlock.create({
      data: {
        propertyId: id,
        blockedFor: input.blockedFor,
        blockedBy: input.blockedBy,
        reason: input.reason,
        validUntil: input.validUntil
      }
    });

    return this.updateStatus(id, 'BLOCKED');
  }

  /**
   * Release blocked property
   */
  async releaseBlock(id: string, releasedBy: string, reason?: string): Promise<Property> {
    const property = await db.property.findUnique({ where: { id } });
    
    if (!property) throw new NotFoundError('Property', id);
    if (property.status !== 'BLOCKED') {
      throw new BusinessRuleError('Property is not blocked');
    }

    // Update active block
    await db.propertyBlock.updateMany({
      where: { propertyId: id, releasedAt: null },
      data: { releasedAt: new Date(), releasedBy, releaseReason: reason }
    });

    return this.updateStatus(id, 'AVAILABLE');
  }

  /**
   * Book property
   */
  async bookProperty(id: string, bookingId: string): Promise<Property> {
    const property = await db.property.findUnique({ where: { id } });
    
    if (!property) throw new NotFoundError('Property', id);
    if (!['AVAILABLE', 'BLOCKED'].includes(property.status)) {
      throw new BusinessRuleError('Property cannot be booked');
    }

    return this.updateStatus(id, 'BOOKED');
  }

  /**
   * Calculate comprehensive price breakdown
   */
  async calculatePrice(propertyId: string, discounts?: Array<{ type: string; value: number }>): Promise<PriceCalculationResult> {
    const property = await this.getPropertyById(propertyId);
    
    const basePrice = property.totalPrice;
    const floorRise = (property.floorRise || 0) * property.superArea;
    const plcCharges = (property.plcCharges || 0) * property.superArea;
    const otherCharges = property.otherCharges || 0;
    
    const subtotal = basePrice + floorRise + plcCharges + otherCharges;
    
    // Tax calculations
    const gst = subtotal * 0.05; // 5% GST for under-construction
    const stampDuty = subtotal * 0.06; // 6%
    const registration = subtotal * 0.01; // 1%
    const legalCharges = 25000;
    const maintenanceDeposit = property.superArea * 36;
    const societyCharges = property.superArea * 100;
    
    // Calculate discounts
    let totalDiscount = 0;
    if (discounts) {
      for (const discount of discounts) {
        totalDiscount += discount.type === 'PERCENTAGE' 
          ? subtotal * (discount.value / 100) 
          : discount.value;
      }
    }
    
    const grandTotal = subtotal + gst + stampDuty + registration + 
                       legalCharges + maintenanceDeposit + societyCharges - totalDiscount;

    return {
      basePrice, floorRise, plcCharges, otherCharges,
      gst, stampDuty, registration, legalCharges,
      maintenanceDeposit, societyCharges, discounts: totalDiscount, grandTotal,
      breakdown: [
        { component: 'Base Price', amount: basePrice },
        { component: 'Floor Rise', amount: floorRise },
        { component: 'PLC Charges', amount: plcCharges },
        { component: 'GST (5%)', amount: gst, percentage: 5 },
        { component: 'Stamp Duty (6%)', amount: stampDuty, percentage: 6 },
        { component: 'Registration (1%)', amount: registration, percentage: 1 },
        { component: 'Legal Charges', amount: legalCharges },
        { component: 'Maintenance Deposit', amount: maintenanceDeposit },
        { component: 'Society Charges', amount: societyCharges },
        ...(totalDiscount > 0 ? [{ component: 'Discounts', amount: -totalDiscount }] : []),
        { component: 'Grand Total', amount: grandTotal }
      ]
    };
  }

  /**
   * Get property statistics
   */
  async getStatistics(projectId?: string): Promise<PropertyStatistics> {
    const where = projectId ? { projectId } : {};

    const [total, available, blocked, booked, sold] = await Promise.all([
      db.property.count({ where }),
      db.property.count({ where: { ...where, status: 'AVAILABLE' } }),
      db.property.count({ where: { ...where, status: 'BLOCKED' } }),
      db.property.count({ where: { ...where, status: 'BOOKED' } }),
      db.property.count({ where: { ...where, status: 'SOLD' } })
    ]);

    const aggregations = await db.property.aggregate({
      where,
      _sum: { superArea: true, totalPrice: true },
      _avg: { totalPrice: true }
    });

    return {
      totalUnits: total,
      available, blocked, booked, sold,
      totalArea: aggregations._sum.superArea || 0,
      totalValue: aggregations._sum.totalPrice || 0,
      averagePrice: aggregations._avg.totalPrice || 0,
      averagePricePerSqFt: (aggregations._sum.totalPrice || 0) / (aggregations._sum.superArea || 1)
    };
  }

  // Private helpers
  private calculateTotalPrice(input: CreatePropertyInput): number {
    return input.basePrice + 
           (input.floorRise || 0) + 
           ((input.plcCharges || 0) * input.superArea) + 
           (input.otherCharges || 0);
  }

  private validateStatusTransition(from: PropertyStatus, to: PropertyStatus): void {
    const allowed = VALID_STATUS_TRANSITIONS[from];
    if (!allowed?.includes(to)) {
      throw new BusinessRuleError(`Cannot transition from ${from} to ${to}`);
    }
  }
}

export const propertyService = new PropertyService();
```

---

## 🌐 API Routes

### File: `src/app/api/properties/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { propertyService } from '@/services/property.service';
import { requireAuth, requirePermission } from '@/lib/auth/cookies';

// GET /api/properties - List properties
export async function GET(request: NextRequest) {
  const user = await requireAuth(request);
  
  const searchParams = request.nextUrl.searchParams;
  
  const filter = {
    status: searchParams.get('status')?.split(','),
    projectId: searchParams.get('projectId'),
    configuration: searchParams.get('configuration')?.split(','),
    minPrice: searchParams.get('minPrice') ? parseFloat(searchParams.get('minPrice')!) : undefined,
    maxPrice: searchParams.get('maxPrice') ? parseFloat(searchParams.get('maxPrice')!) : undefined,
    search: searchParams.get('search') || undefined
  };
  
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  
  const result = await propertyService.searchProperties(filter, page, limit);
  
  return NextResponse.json(result);
}

// POST /api/properties - Create property
export async function POST(request: NextRequest) {
  const user = await requirePermission(request, 'PROPERTY_CREATE');
  
  const body = await request.json();
  const property = await propertyService.createProperty(body);
  
  return NextResponse.json(property, { status: 201 });
}
```

### File: `src/app/api/properties/[id]/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { propertyService } from '@/services/property.service';
import { requireAuth } from '@/lib/auth/cookies';

// GET /api/properties/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAuth(request);
  const { id } = await params;
  
  const property = await propertyService.getPropertyById(id, true);
  return NextResponse.json(property);
}

// PUT /api/properties/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth(request);
  const { id } = await params;
  const body = await request.json();
  
  const property = await propertyService.updateProperty(id, body);
  return NextResponse.json(property);
}
```

### File: `src/app/api/properties/[id]/block/route.ts`

```typescript
// POST /api/properties/[id]/block - Block property
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requirePermission(request, 'PROPERTY_BLOCK');
  const { id } = await params;
  const body = await request.json();
  
  const property = await propertyService.blockProperty(id, {
    blockedFor: body.customerId,
    blockedBy: user.id,
    validUntil: new Date(body.validUntil),
    reason: body.reason
  });
  
  return NextResponse.json(property);
}

// DELETE /api/properties/[id]/block - Release block
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth(request);
  const { id } = await params;
  
  const property = await propertyService.releaseBlock(id, user.id);
  return NextResponse.json(property);
}
```

---

## 🖥️ Frontend Components

### Property Management Page

```tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const STATUS_COLORS = {
  AVAILABLE: 'bg-green-500',
  BLOCKED: 'bg-yellow-500',
  BOOKED: 'bg-blue-500',
  SOLD: 'bg-gray-500',
  ON_HOLD: 'bg-orange-500'
};

export default function PropertyManagementPage() {
  const [properties, setProperties] = useState([]);
  const [filter, setFilter] = useState({ status: '', projectId: '' });

  useEffect(() => {
    fetchProperties();
  }, [filter]);

  const fetchProperties = async () => {
    const params = new URLSearchParams();
    if (filter.status) params.append('status', filter.status);
    if (filter.projectId) params.append('projectId', filter.projectId);
    
    const response = await fetch(`/api/properties?${params}`);
    const data = await response.json();
    setProperties(data.data || []);
  };

  const handleBlock = async (propertyId: string, customerId: string, validUntil: string) => {
    await fetch(`/api/properties/${propertyId}/block`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerId, validUntil })
    });
    fetchProperties();
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Property Inventory</h1>
        <Button>Add Property</Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Total Units</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{properties.length}</div>
          </CardContent>
        </Card>
        {/* More stat cards... */}
      </div>

      {/* Property Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Unit</TableHead>
                <TableHead>Configuration</TableHead>
                <TableHead>Area (sq ft)</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {properties.map((property: any) => (
                <TableRow key={property.id}>
                  <TableCell>{property.unitNumber}</TableCell>
                  <TableCell>{property.configuration}</TableCell>
                  <TableCell>{property.superArea}</TableCell>
                  <TableCell>₹{property.totalPrice?.toLocaleString()}</TableCell>
                  <TableCell>
                    <Badge className={STATUS_COLORS[property.status]}>
                      {property.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {property.status === 'AVAILABLE' && (
                      <Button size="sm" onClick={() => handleBlock(property.id, 'customer-id', '2025-04-01')}>
                        Block
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
```

---

## 📊 Status Workflow

```
┌────────────┐     Block      ┌────────────┐
│  AVAILABLE │───────────────▶│  BLOCKED   │
└────────────┘                └────────────┘
      │                              │
      │ Book                         │ Book
      │                              │
      ▼                              ▼
┌────────────┐  Sell   ┌────────────┐
│   BOOKED   │────────▶│    SOLD    │
└────────────┘         └────────────┘
      │
      │ Cancel
      ▼
┌────────────┐
│  AVAILABLE │
└────────────┘
```

---

## 🔧 Configuration

### Auto-Release Settings

```typescript
const PROPERTY_CONFIG = {
  AUTO_RELEASE_HOURS: 72,        // Auto-release blocks after 72 hours
  MAX_BLOCK_DURATION: 7 * 24,    // Maximum block duration in hours
  FLOOR_RISE_PER_FLOOR: 50,      // Floor rise charge per sq ft per floor
  GST_RATE_UNDER_CONSTRUCTION: 0.05,
  GST_RATE_READY_TO_MOVE: 0.00,
  STAMP_DUTY_RATE: 0.06,
  REGISTRATION_RATE: 0.01,
  MAINTENANCE_DEPOSIT_PER_SQFT: 36,
  SOCIETY_CHARGES_PER_SQFT: 100
};
```

---

## 📝 Usage Examples

### Search Available Properties

```typescript
// Find 2BHK apartments under 1 crore
const results = await propertyService.searchProperties({
  status: 'AVAILABLE',
  configuration: '2BHK',
  maxPrice: 10000000,
  projectId: 'proj_123'
}, 1, 20);
```

### Calculate Total Price

```typescript
// Get complete price breakdown
const pricing = await propertyService.calculatePrice('prop_123', [
  { type: 'PERCENTAGE', value: 5, reason: 'Early bird discount' }
]);

console.log(pricing.breakdown);
// [{ component: 'Base Price', amount: 7500000 }, ...]
```

### Block Property for Customer

```typescript
// Block for 72 hours
const blocked = await propertyService.blockProperty('prop_123', {
  blockedFor: 'cust_456',
  blockedBy: 'user_789',
  validUntil: new Date(Date.now() + 72 * 60 * 60 * 1000),
  reason: 'Payment in progress'
});
```
