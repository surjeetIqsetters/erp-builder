# Real Estate ERP - System Architecture

## Executive Summary

This document describes the system architecture for the Real Estate ERP platform - a multi-tenant SaaS solution for real estate developers and builders.

---

## System Overview

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│  Web Application (Next.js 16)    │    Mobile App (Future)                   │
│  - React 18 Components           │    - React Native                        │
│  - Tailwind CSS + Shadcn/UI      │    - Shared API Layer                    │
│  - Client-side State (Zustand)   │                                          │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              API GATEWAY                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│  Next.js API Routes (Port 3000)                                              │
│  - Authentication Middleware                                                 │
│  - Rate Limiting                                                             │
│  - Request Validation                                                        │
│  - Response Transformation                                                   │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           SERVICE LAYER                                      │
├─────────────────────────────────────────────────────────────────────────────┤
│  Business Logic Services                                                     │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐       │
│  │ LeadService  │ │BookingService│ │PaymentService│ │ReportService │       │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘       │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐       │
│  │ TaskService  │ │ NotifyService│ │WorkflowSvc   │ │ DocumentSvc  │       │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘       │
│                                                                              │
│  Cross-Cutting Concerns                                                      │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐                         │
│  │  EventBus    │ │   Logger     │ │   Cache      │                         │
│  └──────────────┘ └──────────────┘ └──────────────┘                         │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          REPOSITORY LAYER                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│  Data Access Abstraction                                                     │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  BaseRepository<T>                                                    │   │
│  │  - CRUD Operations                                                    │   │
│  │  - Pagination                                                         │   │
│  │  - Filtering & Sorting                                                │   │
│  │  - Transaction Support                                                │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│  Specialized Repositories                                                    │
│  LeadRepository │ CustomerRepository │ BookingRepository │ PropertyRepo     │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           DATA LAYER                                         │
├─────────────────────────────────────────────────────────────────────────────┤
│  Database                 │   Cache              │   Queue                  │
│  ┌────────────────────┐   │   ┌──────────────┐   │   ┌──────────────────┐   │
│  │ SQLite (Dev)       │   │   │ In-Memory    │   │   │ BullMQ + Redis   │   │
│  │ PostgreSQL (Prod)  │   │   │ (Production) │   │   │ (Background Jobs)│   │
│  │ Prisma ORM         │   │   │              │   │   │                  │   │
│  └────────────────────┘   │   └──────────────┘   │   └──────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        EXTERNAL SERVICES                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐       │
│  │ SMS Gateway  │ │ Email Service│ │ Payment Gate │ │ Storage S3   │       │
│  │ (Twilio)     │ │ (SendGrid)   │ │ (Razorpay)   │ │ (AWS/Minio)  │       │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘       │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Components

### Frontend Layer

| Component | Technology | Purpose |
|-----------|------------|---------|
| Web Application | Next.js 16 + React 18 | Admin dashboard and portals |
| UI Framework | Tailwind CSS + Shadcn/UI | Consistent design system |
| State Management | Zustand | Global client state |
| Server State | TanStack Query | API caching and synchronization |
| Forms | React Hook Form + Zod | Form handling and validation |

### Backend Layer

| Component | Technology | Purpose |
|-----------|------------|---------|
| API Framework | Next.js API Routes | RESTful endpoints |
| ORM | Prisma | Database abstraction |
| Validation | Zod | Request/response validation |
| Authentication | JWT + NextAuth.js | User authentication |
| Authorization | Custom RBAC | Role-based access control |

### Data Layer

| Component | Technology | Purpose |
|-----------|------------|---------|
| Primary Database | SQLite (Dev) / PostgreSQL (Prod) | Persistent storage |
| ORM | Prisma | Type-safe database access |
| Cache | In-Memory (Dev) / Redis (Prod) | Session and data caching |
| Queue | BullMQ + Redis | Background job processing |

---

## Module Architecture

### Core Business Modules

```
src/components/erp/
├── leads/              # Lead Management
├── customers/          # Customer Management
├── properties/         # Property/Unit Inventory
├── projects/           # Project Management
├── bookings/           # Booking Management
├── payments/           # Payment Processing
├── commissions/        # Commission Calculation
├── construction/       # Construction Progress
├── legal/              # Legal & Compliance
├── support/            # Customer Support
├── analytics/          # Analytics & Reports
├── admin/              # System Administration
└── rbac/               # Role & Permission Management
```

### Role-Based Portals

| Portal | Role | Access Level |
|--------|------|--------------|
| Sales Executive | Sales | Own leads/customers |
| Sales Manager | Sales | Team performance |
| Team Leader | Sales | Team leads |
| Telecaller | Sales | Assigned leads |
| Finance Manager | Finance | All financial data |
| Accountant | Finance | Payment entries |
| Collections Executive | Finance | Collection follow-up |
| Legal Manager | Legal | All agreements |
| Legal Executive | Legal | Assigned documents |
| Compliance Officer | Legal | KYC & compliance |
| Customer | Customer | Own bookings/payments |
| Channel Partner | Partner | Partner leads/commissions |
| Vendor | Vendor | Own purchase orders |
| Site Engineer | Construction | Project progress |
| Construction Manager | Construction | All projects |
| Super Admin | Platform | All tenants |
| Admin | Tenant | All tenant data |

---

## Technology Stack

### Frontend

```yaml
Framework: Next.js 16 (App Router)
Language: TypeScript 5
UI Library: React 18
Styling: Tailwind CSS 4
Components: Shadcn/UI (New York style)
Icons: Lucide React
Charts: Recharts
Animations: Framer Motion
Date Handling: date-fns
Forms: React Hook Form + Zod
State: Zustand + TanStack Query
```

### Backend

```yaml
Runtime: Bun / Node.js
Framework: Next.js API Routes
ORM: Prisma
Database: SQLite (Dev) / PostgreSQL (Prod)
Authentication: JWT + NextAuth.js v4
Validation: Zod
Queue: BullMQ (Redis-based)
Cache: In-Memory / Redis
```

### External Services

```yaml
SMS: Twilio
Email: SendGrid / AWS SES
Payments: Razorpay / PayU
Storage: AWS S3 / MinIO
Maps: Google Maps API
Analytics: Custom + Google Analytics
```

---

## Design Principles

### 1. Separation of Concerns

Each layer has a specific responsibility:
- **Routes**: HTTP handling only
- **Services**: Business logic
- **Repositories**: Data access
- **Models**: Data structure

### 2. Dependency Inversion

High-level modules don't depend on low-level modules:
```
API Route → Service Interface ← Service Implementation → Repository
```

### 3. Single Responsibility

Each component handles one specific domain:
- LeadService handles lead operations only
- PaymentService handles payment operations only

### 4. Open/Closed Principle

New features extend the system without modifying existing code:
- New modules can be added without changes to core
- Event-driven architecture allows loose coupling

---

## Scalability Considerations

### Horizontal Scaling

```
                    ┌─────────────┐
                    │   CDN       │
                    │   (Assets)  │
                    └──────┬──────┘
                           │
         ┌─────────────────┼─────────────────┐
         │                 │                 │
    ┌────▼────┐      ┌────▼────┐      ┌────▼────┐
    │ Next.js │      │ Next.js │      │ Next.js │
    │Instance │      │Instance │      │Instance │
    │   #1    │      │   #2    │      │   #3    │
    └────┬────┘      └────┬────┘      └────┬────┘
         │                │                │
         └────────────────┼────────────────┘
                          │
                    ┌────▼────┐
                    │PostgreSQL│
                    │(Primary) │
                    └────┬────┘
                          │
         ┌────────────────┼────────────────┐
         │                │                │
    ┌────▼────┐      ┌────▼────┐      ┌────▼────┐
    │ Redis   │      │ Redis   │      │ Redis   │
    │ Cache   │      │ Queue   │      │Session  │
    └─────────┘      └─────────┘      └─────────┘
```

### Database Scaling

1. **Read Replicas**: Route read queries to replicas
2. **Connection Pooling**: PgBouncer for connection management
3. **Partitioning**: Partition large tables by tenant or date

---

## Security Architecture

### Authentication Flow

```
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│  Client  │────▶│   API    │────▶│   Auth   │────▶│ Database │
│          │     │ Gateway  │     │ Service  │     │          │
└──────────┘     └──────────┘     └──────────┘     └──────────┘
     │                │                 │
     │   1. Login     │                 │
     │   Request      │                 │
     │                │   2. Validate   │
     │                │   Credentials   │
     │                │                 │
     │   3. Return JWT + Refresh Token  │
     │◀──────────────────────────────────
     │
     │   4. API Request with JWT
     │──────────────────────────────────▶
     │                │   5. Validate JWT
     │                │   6. Check Permissions
     │                │   7. Process Request
     │   8. Return Response
     │◀──────────────────────────────────
```

### Authorization Model

```
Tenant
  └── User
        ├── UserRole[] ─── Role
        │                    └── RolePermission[] ─── Permission
        │                                                  ├── module
        │                                                  ├── action
        │                                                  └── resource
        └── EmployeeProfile / CustomerProfile / ChannelPartnerProfile
```

---

## Error Handling Architecture

### Error Hierarchy

```
AppError (Base)
├── ValidationError (400)
├── AuthenticationError (401)
│   ├── InvalidCredentialsError
│   ├── TokenExpiredError
│   └── TokenInvalidError
├── AuthorizationError (403)
│   ├── ForbiddenError
│   └── InsufficientPermissionsError
├── NotFoundError (404)
├── ConflictError (409)
│   └── DuplicateEntryError
├── BusinessRuleError (422)
│   └── InvalidStatusTransitionError
└── ExternalServiceError (502/503)
    └── RateLimitError
```

---

## Event-Driven Architecture

### Event Bus

```typescript
// Events are published for cross-module communication
EventBus.publish('lead.created', { leadId, userId })
EventBus.publish('booking.confirmed', { bookingId, propertyId })
EventBus.publish('payment.received', { paymentId, amount })

// Subscribers handle events
EventBus.subscribe('lead.created', async (data) => {
  await notificationService.sendWelcomeEmail(data.leadId)
})
```

### Event Types

| Event | Publisher | Subscribers |
|-------|-----------|-------------|
| lead.created | LeadService | NotificationService, AnalyticsService |
| booking.confirmed | BookingService | PropertyService, NotificationService |
| payment.received | PaymentService | BookingService, CommissionService |
| task.completed | TaskService | NotificationService |

---

## Deployment Architecture

### Development

```
Local Machine
├── Next.js Dev Server (Port 3000)
├── SQLite Database
└── In-Memory Cache
```

### Production

```
Cloud Provider (AWS/GCP/Azure)
├── CDN (CloudFront/CloudFlare)
├── Load Balancer
├── Next.js Instances (Auto-scaling)
├── PostgreSQL (Managed)
├── Redis (Managed)
├── S3 Compatible Storage
└── Background Workers
```

---

## Future Considerations

### Planned Improvements

1. **Microservices Migration**: Split into independent services
2. **Event Sourcing**: Complete audit trail with event replay
3. **GraphQL API**: Alternative query interface for complex data
4. **Real-time Updates**: WebSocket for live data sync
5. **AI Integration**: Lead scoring, document analysis

---

*Document Version: 1.0*
*Last Updated: 2024*
*Authors: Architecture Team*
