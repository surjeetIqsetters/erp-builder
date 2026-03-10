# ADR-002: Database Design Strategy

## Status

**Accepted** - Implemented

## Context

The Real Estate ERP system requires a robust database architecture to support:

- Multi-tenant SaaS operations
- Complex relationships between entities (Projects, Properties, Leads, Bookings, Payments)
- High-volume transaction processing
- Comprehensive audit trails
- Real-time reporting and analytics
- Role-based data access

### Data Requirements

1. **Core Entities**: Users, Customers, Projects, Properties, Leads, Bookings, Payments
2. **Relationships**: Complex hierarchical and relational data
3. **Transactions**: Financial transactions with ACID compliance
4. **Audit**: Full audit trail for compliance
5. **Search**: Fast searching across multiple entities
6. **Reporting**: Aggregate queries for analytics

## Decision

We will use **PostgreSQL** as the primary database with **Prisma ORM** for type-safe data access.

### Database Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    DATABASE TOPOLOGY                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────┐     ┌─────────────────────┐          │
│  │   Primary Database   │────▶│   Read Replicas     │          │
│  │   (Write Operations) │     │   (Read Operations) │          │
│  └─────────────────────┘     └─────────────────────┘          │
│            │                                                    │
│            ▼                                                    │
│  ┌─────────────────────┐                                       │
│  │   Connection Pool   │                                       │
│  │   (PgBouncer)       │                                       │
│  └─────────────────────┘                                       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Technology Stack

| Component | Technology | Purpose |
|-----------|------------|---------|
| Database | PostgreSQL 15 | Primary data store |
| ORM | Prisma | Type-safe query builder |
| Connection Pool | PgBouncer | Connection management |
| Migrations | Prisma Migrate | Schema versioning |
| Cache | Redis | Query result caching |

## Database Schema Design

### Multi-Tenant Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                  MULTI-TENANT STRATEGY                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Approach: Shared Database with tenantId column                 │
│                                                                 │
│  Benefits:                                                      │
│  - Cost-effective for many small tenants                        │
│  - Easier maintenance and backups                               │
│  - Efficient resource utilization                               │
│                                                                 │
│  Isolation:                                                     │
│  - tenantId on all tenant-scoped tables                         │
│  - Row-level security policies                                  │
│  - Application-level filtering in repositories                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Core Schema (Simplified)

```prisma
// ============================================
// TENANT & USER MANAGEMENT
// ============================================

model Tenant {
  id              String   @id @default(cuid())
  name            String
  code            String   @unique
  domain          String?  @unique
  isActive        Boolean  @default(true)
  plan            String
  settings        Json?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  users           User[]
  projects        Project[]
  roles           Role[]
  // ... other relations
}

model User {
  id              String   @id @default(cuid())
  tenantId        String
  email           String   @unique
  passwordHash    String
  isActive        Boolean  @default(true)
  
  tenant          Tenant   @relation(fields: [tenantId], references: [id])
  profile         UserProfile?
  preferences     UserPreference?
  roles           UserRole[]
  
  @@index([tenantId])
  @@index([email])
}

// ============================================
// PROJECT & PROPERTY MANAGEMENT
// ============================================

model Project {
  id              String   @id @default(cuid())
  tenantId        String
  name            String
  code            String
  status          String
  totalUnits      Int
  
  tenant          Tenant   @relation(fields: [tenantId], references: [id])
  towers          Tower[]
  properties      Property[]
  
  @@unique([tenantId, code])
  @@index([tenantId, status])
}

model Tower {
  id              String   @id @default(cuid())
  projectId       String
  name            String
  totalFloors     Int
  unitsPerFloor   Int
  
  project         Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  properties      Property[]
  
  @@index([projectId])
}

model Property {
  id              String   @id @default(cuid())
  projectId       String
  towerId         String?
  unitNumber      String
  configuration   String
  type            String
  status          String
  area            Float
  basePrice       Float
  currentPrice    Float
  floorNumber     Int
  
  project         Project  @relation(fields: [projectId], references: [id])
  tower           Tower?   @relation(fields: [towerId], references: [id])
  bookings        Booking[]
  statusHistory   PropertyStatusHistory[]
  
  @@unique([projectId, unitNumber])
  @@index([projectId, status])
  @@index([towerId, floorNumber])
  @@index([status])
}

// ============================================
// LEAD MANAGEMENT
// ============================================

model Lead {
  id              String   @id @default(cuid())
  tenantId        String
  name            String
  email           String?
  phone           String
  status          String
  source          String
  score           Int?
  assignedToId    String?
  projectId       String?
  
  tenant          Tenant   @relation(fields: [tenantId], references: [id])
  assignedTo      User?    @relation(fields: [assignedToId], references: [id])
  project         Project? @relation(fields: [projectId], references: [id])
  activities      LeadActivity[]
  siteVisits      SiteVisit[]
  
  @@index([tenantId, status])
  @@index([tenantId, assignedToId])
  @@index([phone])
  @@index([email])
  @@index([createdAt])
}

// ============================================
// BOOKING & PAYMENT
// ============================================

model Booking {
  id              String   @id @default(cuid())
  tenantId        String
  bookingNumber   String   @unique
  customerId      String
  propertyId      String
  status          String
  totalAmount     Float
  paidAmount      Float    @default(0)
  
  customer        Customer @relation(fields: [customerId], references: [id])
  property        Property @relation(fields: [propertyId], references: [id])
  payments        Payment[]
  
  @@index([tenantId, status])
  @@index([customerId])
  @@index([propertyId])
  @@index([bookingDate])
}

model Payment {
  id              String   @id @default(cuid())
  bookingId       String
  amount          Float
  status          String
  paymentMode     String
  transactionId   String?
  
  booking         Booking  @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  
  @@index([bookingId])
  @@index([status])
  @@index([createdAt])
}

// ============================================
// AUDIT LOG
// ============================================

model AuditLog {
  id              String   @id @default(cuid())
  tenantId        String
  userId          String?
  action          String
  entity          String
  entityId        String
  oldValues       Json?
  newValues       Json?
  ipAddress       String?
  userAgent       String?
  createdAt       DateTime @default(now())
  
  @@index([tenantId, entity, entityId])
  @@index([userId])
  @@index([createdAt])
}
```

## Indexing Strategy

### Primary Indexes

```sql
-- Automatic primary key indexes
-- id fields are automatically indexed

-- Unique constraints
CREATE UNIQUE INDEX idx_user_email ON "User"(email);
CREATE UNIQUE INDEX idx_booking_number ON "Booking"(bookingNumber);

-- Foreign keys (Prisma creates automatically)
CREATE INDEX idx_property_project ON "Property"(projectId);
CREATE INDEX idx_booking_customer ON "Booking"(customerId);
```

### Performance Indexes

```sql
-- Multi-tenant queries
CREATE INDEX idx_tenant_status ON "Lead"(tenantId, status);
CREATE INDEX idx_tenant_created ON "Lead"(tenantId, createdAt DESC);

-- Property availability queries
CREATE INDEX idx_property_status ON "Property"(status);
CREATE INDEX idx_property_project_status ON "Property"(projectId, status);

-- Booking revenue queries
CREATE INDEX idx_booking_date ON "Booking"(bookingDate DESC);
CREATE INDEX idx_booking_status_date ON "Booking"(status, bookingDate);

-- Full-text search
CREATE INDEX idx_lead_name_gin ON "Lead" USING gin(to_tsvector('english', name));
CREATE INDEX idx_customer_name_gin ON "Customer" USING gin(to_tsvector('english', name));
```

### Composite Indexes

```sql
-- Dashboard queries
CREATE INDEX idx_lead_dashboard ON "Lead"(tenantId, status, assignedToId, createdAt DESC);

-- Payment collection queries
CREATE INDEX idx_payment_collection ON "Payment"(status, dueDate) WHERE status = 'PENDING';

-- Property search
CREATE INDEX idx_property_search ON "Property"(projectId, configuration, status, floorNumber);
```

## Data Migration Strategy

### Migration Workflow

```
1. Development
   ├── Modify prisma/schema.prisma
   ├── Run `prisma migrate dev --name description`
   └── Test migration locally

2. Staging
   ├── Run `prisma migrate deploy`
   ├── Verify data integrity
   └── Run integration tests

3. Production
   ├── Backup database
   ├── Run migration during maintenance window
   ├── Verify application functionality
   └── Monitor for issues
```

### Versioning

- All migrations are versioned in `/prisma/migrations/`
- Each migration includes up and down scripts
- Migration state tracked in `_prisma_migrations` table

## Alternatives Considered

### 1. MongoDB (Document Store)

**Pros:**
- Flexible schema for varying property types
- Natural fit for JSON data
- Horizontal scaling easier

**Cons:**
- No native JOINs - complex for relational data
- Transactions less mature
- Harder to ensure referential integrity

**Decision:** Rejected - Real estate data is highly relational; SQL is more appropriate

### 2. Separate Databases Per Tenant

**Pros:**
- Complete data isolation
- Easier to meet compliance requirements
- Can customize schema per tenant

**Cons:**
- Higher operational overhead
- More expensive at scale
- Complex migrations across tenants
- Connection pool exhaustion

**Decision:** Rejected - Too complex for the expected scale; shared DB with proper isolation is sufficient

### 3. MySQL / MariaDB

**Pros:**
- Mature ecosystem
- Wide hosting support
- Good performance for read-heavy workloads

**Cons:**
- JSON support not as advanced as PostgreSQL
- Less sophisticated query planner
- Fewer index types

**Decision:** Rejected - PostgreSQL offers better JSON support and more advanced features

## Consequences

### Positive

1. **Type Safety**: Prisma provides compile-time type checking
2. **ACID Compliance**: PostgreSQL ensures data integrity
3. **Advanced Features**: JSON columns, full-text search, window functions
4. **Performance**: Excellent query optimization and indexing
5. **Ecosystem**: Strong tooling for monitoring, backup, replication

### Negative

1. **Scaling Limitations**: Vertical scaling first, horizontal later
2. **Migration Complexity**: Large migrations require careful planning
3. **Connection Limits**: Need connection pooling for high concurrency

### Mitigations

1. **Scaling**: Implement read replicas before primary becomes bottleneck
2. **Migrations**: Use zero-downtime migration patterns
3. **Connections**: PgBouncer for connection pooling

## Performance Considerations

### Query Optimization

```typescript
// Use select to limit returned fields
const leads = await db.lead.findMany({
  select: {
    id: true,
    name: true,
    status: true,
    // Don't select large fields unless needed
  }
});

// Use include wisely - avoid N+1
const bookings = await db.booking.findMany({
  include: {
    customer: true,    // One join
    property: {
      include: {
        project: true  // Nested join
      }
    }
  }
});

// Use cursor pagination for large datasets
const leads = await db.lead.findMany({
  take: 20,
  cursor: { id: lastId },
  orderBy: { createdAt: 'desc' }
});
```

### Connection Pooling

```typescript
// prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  // Connection pool settings
  relationMode = "prisma"
}

// Recommended settings
// DATABASE_URL="postgresql://user:pass@host:5432/db?connection_limit=10&pool_timeout=30"
```

## Backup Strategy

### Backup Schedule

| Type | Frequency | Retention |
|------|-----------|-----------|
| Full Backup | Daily | 30 days |
| Incremental | Hourly | 7 days |
| Point-in-Time | Continuous | 24 hours |

### Recovery

- RPO (Recovery Point Objective): 1 hour
- RTO (Recovery Time Objective): 4 hours

## References

- [Prisma Documentation](https://www.prisma.io/docs)
- [PostgreSQL Performance Optimization](https://www.postgresql.org/docs/current/performance-tips.html)
- [Multi-tenant Architecture Patterns](https://docs.microsoft.com/en-us/azure/sql-database/saas-tenancy-app-design-patterns)

---

*Last Updated: 2024*
*Authors: Architecture Team*
