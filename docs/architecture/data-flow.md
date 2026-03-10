# Real Estate ERP - Data Flow Architecture

## Overview

This document describes how data flows through the Real Estate ERP system, from user interactions to database storage and back.

---

## High-Level Data Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              USER INTERACTION                                │
│   Sales Executive | Manager | Customer | Admin | Channel Partner | Vendor  │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           PRESENTATION LAYER                                 │
│   React Components → Zustand State → API Client (fetch/axios)               │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              API GATEWAY                                     │
│   Rate Limiting → Authentication → Authorization → Validation               │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            SERVICE LAYER                                     │
│   Business Logic → Event Publishing → Transaction Management                │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          REPOSITORY LAYER                                    │
│   Query Building → Cache Check → Database Operations → Cache Update        │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            DATA LAYER                                        │
│   PostgreSQL Database │ Redis Cache │ File Storage (S3)                     │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Request Lifecycle

### Standard API Request Flow

```
┌──────────────────────────────────────────────────────────────────┐
│ 1. CLIENT REQUEST                                                 │
│    User clicks "Create Lead" button                              │
│    React component calls API client                              │
└──────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│ 2. API GATEWAY                                                    │
│    a. Rate Limiter checks request count                          │
│    b. Auth Middleware validates JWT token                        │
│    c. RBAC Middleware checks user permissions                    │
│    d. Validation Middleware validates request body               │
└──────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│ 3. SERVICE LAYER                                                  │
│    a. LeadService.createLead() called                            │
│    b. Business rules validated                                   │
│    c. Lead scoring algorithm applied                             │
│    d. Events published (lead.created)                            │
│    e. Transaction started                                        │
└──────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│ 4. REPOSITORY LAYER                                               │
│    a. LeadRepository.create() called                             │
│    b. Cache checked for duplicates                               │
│    c. Prisma creates record in database                          │
│    d. Related entities updated (Customer, etc.)                  │
│    e. Transaction committed                                      │
│    f. Cache updated with new data                                │
└──────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│ 5. EVENT HANDLING (Async)                                         │
│    a. NotificationService receives lead.created                  │
│    b. Welcome email sent to lead                                 │
│    c. Sales team notified                                        │
│    d. Analytics event tracked                                    │
└──────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│ 6. RESPONSE                                                       │
│    a. Response transformed to API format                         │
│    b. Success response returned to client                        │
│    c. React state updated with new lead                          │
│    d. UI shows success notification                              │
└──────────────────────────────────────────────────────────────────┘
```

---

## Core Business Flows

### 1. Lead Management Flow

```
┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
│  Lead   │────▶│  Score  │────▶│  Assign │────▶│ Follow  │
│ Created │     │  Lead   │     │ to User │     │   Up    │
└─────────┘     └─────────┘     └─────────┘     └─────────┘
     │               │               │               │
     ▼               ▼               ▼               ▼
┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
│Event:   │     │Scoring  │     │Assign   │     │Task     │
│lead.    │     │Based on:│     │Based on:│     │Created  │
│created  │     │- Source │     │- Territory│   │for      │
│         │     │- Budget │     │- Workload│   │Follow-up│
│         │     │- Timeline│    │- Skills │     │         │
└─────────┘     └─────────┘     └─────────┘     └─────────┘
                                                      │
     ┌────────────────────────────────────────────────┘
     ▼
┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
│ Site    │────▶│Quotation│────▶│ Booking │────▶│Customer │
│ Visit   │     │Generated│     │Created  │     │Created  │
└─────────┘     └─────────┘     └─────────┘     └─────────┘
     │               │               │               │
     ▼               ▼               ▼               ▼
┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
│Property │     │Price    │     │Property │     │KYC      │
│Shown    │     │Calculat.│     │Reserved │     │Process  │
│Feedback │     │         │     │         │     │         │
│Recorded │     │         │     │         │     │         │
└─────────┘     └─────────┘     └─────────┘     └─────────┘
```

### 2. Booking Creation Flow

```
User Action: Create Booking
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ VALIDATION PHASE                                                  │
├──────────────────────────────────────────────────────────────────┤
│ 1. Check property availability                                   │
│ 2. Validate customer KYC status                                  │
│ 3. Verify pricing is current                                     │
│ 4. Check user has booking permission                             │
└──────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ TRANSACTION PHASE                                                 │
├──────────────────────────────────────────────────────────────────┤
│ 1. Create Booking record                                         │
│ 2. Update Property status to BOOKED                              │
│ 3. Create initial Payment record                                 │
│ 4. Generate booking number                                       │
│ 5. Create audit log entry                                        │
└──────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ POST-PROCESSING PHASE (Async)                                     │
├──────────────────────────────────────────────────────────────────┤
│ 1. Send confirmation email to customer                           │
│ 2. Notify sales manager                                          │
│ 3. Generate booking agreement draft                              │
│ 4. Update analytics dashboard                                    │
│ 5. Create follow-up tasks                                        │
└──────────────────────────────────────────────────────────────────┘
```

### 3. Payment Processing Flow

```
Payment Request
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ PAYMENT INITIATION                                                │
├──────────────────────────────────────────────────────────────────┤
│ 1. Validate booking exists and is active                         │
│ 2. Calculate payment amount (installment/percentage)             │
│ 3. Generate payment gateway order                                │
│ 4. Return payment URL/QR code to client                          │
└──────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ PAYMENT GATEWAY (External)                                        │
├──────────────────────────────────────────────────────────────────┤
│ 1. User completes payment on gateway                             │
│ 2. Gateway sends webhook to our system                           │
│ 3. Signature verification                                        │
└──────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ WEBHOOK PROCESSING                                                │
├──────────────────────────────────────────────────────────────────┤
│ 1. Verify webhook signature                                      │
│ 2. Idempotency check (prevent duplicate processing)              │
│ 3. Update Payment record                                         │
│ 4. Update Booking paidAmount                                     │
│ 5. Generate receipt                                              │
│ 6. Update commission calculations                                │
└──────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ NOTIFICATIONS                                                     │
├──────────────────────────────────────────────────────────────────┤
│ 1. Email receipt to customer                                     │
│ 2. SMS confirmation                                              │
│ 3. Finance team notification                                     │
│ 4. Channel partner commission update                             │
└──────────────────────────────────────────────────────────────────┘
```

---

## Data Synchronization

### Real-Time Updates (WebSocket)

```
┌─────────────┐                      ┌─────────────┐
│   Client A  │                      │   Server    │
│ (Browser)   │                      │ (WebSocket) │
└──────┬──────┘                      └──────┬──────┘
       │                                    │
       │  1. Connect to WebSocket           │
       │────────────────────────────────────▶
       │                                    │
       │  2. Subscribe to lead.updates      │
       │────────────────────────────────────▶
       │                                    │
       │                           3. Lead updated in DB
       │                                    │
       │  4. Broadcast lead.updated event   │
       │◀────────────────────────────────────
       │                                    │
       │  5. Update UI with new data        │
       │                                    │
```

### Cache Invalidation Flow

```
Data Update Request
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ CACHE INVALIDATION                                                │
├──────────────────────────────────────────────────────────────────┤
│ 1. Identify related cache keys                                   │
│    - entity:{type}:{id}                                          │
│    - list:{type}:{filters}                                       │
│    - user:{userId}:{permissions}                                 │
│ 2. Delete or update cache entries                                │
│ 3. Continue with database update                                 │
└──────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ NEXT REQUEST                                                      │
├──────────────────────────────────────────────────────────────────┤
│ 1. Cache miss detected                                           │
│ 2. Database query executed                                       │
│ 3. Result cached with TTL                                        │
│ 4. Response returned                                              │
└──────────────────────────────────────────────────────────────────┘
```

---

## Multi-Tenant Data Flow

### Tenant Context Propagation

```
Request with Tenant ID
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ TENANT RESOLUTION                                                 │
├──────────────────────────────────────────────────────────────────┤
│ 1. Extract tenantId from JWT token or subdomain                  │
│ 2. Load tenant configuration                                     │
│ 3. Verify tenant is active                                       │
│ 4. Set tenant context for request                                │
└──────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ DATA ACCESS WITH TENANT FILTERING                                │
├──────────────────────────────────────────────────────────────────┤
│ Every query automatically includes:                              │
│   WHERE tenantId = {currentTenantId}                             │
│                                                                  │
│ Repository layer enforces tenant isolation                       │
└──────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ RESPONSE FILTERING                                                │
├──────────────────────────────────────────────────────────────────┤
│ 1. Verify all returned data belongs to tenant                    │
│ 2. Remove any cross-tenant references                            │
│ 3. Return tenant-scoped response                                 │
└──────────────────────────────────────────────────────────────────┘
```

---

## Error Handling Flow

```
Error Occurs
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ ERROR CLASSIFICATION                                              │
├──────────────────────────────────────────────────────────────────┤
│ Is it:                                                           │
│ - ValidationError? → 400 Bad Request                             │
│ - AuthenticationError? → 401 Unauthorized                        │
│ - AuthorizationError? → 403 Forbidden                            │
│ - NotFoundError? → 404 Not Found                                 │
│ - ConflictError? → 409 Conflict                                  │
│ - BusinessRuleError? → 422 Unprocessable Entity                  │
│ - ExternalServiceError? → 502/503 Service Unavailable            │
│ - Unknown? → 500 Internal Server Error                           │
└──────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ ERROR HANDLING                                                    │
├──────────────────────────────────────────────────────────────────┤
│ 1. Log error with context                                        │
│ 2. Rollback transaction if active                                │
│ 3. Format error response                                         │
│ 4. Include error code for client handling                        │
└──────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ CLIENT ERROR HANDLING                                             │
├──────────────────────────────────────────────────────────────────┤
│ 1. Parse error response                                          │
│ 2. Display user-friendly message                                 │
│ 3. Log to error tracking service                                 │
│ 4. Offer recovery options                                        │
└──────────────────────────────────────────────────────────────────┘
```

---

## Background Job Processing

### Queue-Based Processing

```
Heavy Operation Request (e.g., Report Generation)
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ JOB CREATION                                                      │
├──────────────────────────────────────────────────────────────────┤
│ 1. Create job record in database                                 │
│ 2. Add job to BullMQ queue                                       │
│ 3. Return job ID to client                                       │
│ 4. Client polls for status or receives WebSocket update          │
└──────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ WORKER PROCESSING                                                 │
├──────────────────────────────────────────────────────────────────┤
│ 1. Worker picks up job from queue                                │
│ 2. Process job (generate report, send emails, etc.)              │
│ 3. Update job status (progress, complete, failed)                │
│ 4. Store result (file URL, processing summary)                   │
└──────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ NOTIFICATION                                                      │
├──────────────────────────────────────────────────────────────────┤
│ 1. WebSocket notification sent to client                         │
│ 2. Email notification if configured                              │
│ 3. Job marked as completed                                       │
└──────────────────────────────────────────────────────────────────┘
```

---

## Data Consistency Patterns

### Saga Pattern for Distributed Transactions

```
Booking + Payment + Commission (Multi-Service)
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ SAGA ORCHESTRATION                                                │
├──────────────────────────────────────────────────────────────────┤
│ Step 1: Create Booking (BookingService)                          │
│         └── On Failure: No compensation needed                   │
│                                                                  │
│ Step 2: Reserve Property (PropertyService)                       │
│         └── On Failure: Cancel Booking                           │
│                                                                  │
│ Step 3: Process Payment (PaymentService)                         │
│         └── On Failure: Release Property, Cancel Booking         │
│                                                                  │
│ Step 4: Calculate Commission (CommissionService)                 │
│         └── On Failure: Refund Payment, Release, Cancel          │
└──────────────────────────────────────────────────────────────────┘
```

---

## Performance Data Flow

### Read Path Optimization

```
Read Request
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ CACHE LAYER                                                       │
├──────────────────────────────────────────────────────────────────┤
│ 1. Check Redis cache                                             │
│    - Hit: Return cached data (fast path)                         │
│    - Miss: Continue to database                                  │
└──────────────────────────────────────────────────────────────────┘
           │ (cache miss)
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ DATABASE LAYER                                                    │
├──────────────────────────────────────────────────────────────────┤
│ 1. Execute optimized query with indexes                          │
│ 2. Transform data                                                │
│ 3. Store in cache with TTL                                       │
│ 4. Return response                                               │
└──────────────────────────────────────────────────────────────────┘
```

### Write Path Optimization

```
Write Request
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ WRITE-THROUGH CACHE                                               │
├──────────────────────────────────────────────────────────────────┤
│ 1. Start transaction                                             │
│ 2. Write to database                                             │
│ 3. Update cache                                                  │
│ 4. Invalidate related caches                                     │
│ 5. Commit transaction                                            │
│ 6. Publish events for async processing                           │
└──────────────────────────────────────────────────────────────────┘
```

---

*Document Version: 1.0*
*Last Updated: 2024*
