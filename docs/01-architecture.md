# Architecture Overview

## 🏗️ System Architecture

The Real Estate ERP follows a **Layered Architecture** pattern with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────────┐
│                     PRESENTATION LAYER                       │
│  ┌─────────────────────────────────────────────────────────┐│
│  │  React Components (shadcn/ui)                           ││
│  │  - Dashboard, Portals, Forms, Tables                    ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                       API LAYER                              │
│  ┌─────────────────────────────────────────────────────────┐│
│  │  Next.js API Routes (/app/api/*)                        ││
│  │  - REST endpoints, Request validation                   ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    SERVICE LAYER                             │
│  ┌─────────────────────────────────────────────────────────┐│
│  │  Business Logic Services                                ││
│  │  - Validation, Events, Caching, Workflows               ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  REPOSITORY LAYER                            │
│  ┌─────────────────────────────────────────────────────────┐│
│  │  Data Access Repositories                               ││
│  │  - CRUD, Pagination, Filtering, Transactions            ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    DATABASE LAYER                            │
│  ┌─────────────────────────────────────────────────────────┐│
│  │  Prisma ORM + SQLite                                    ││
│  │  - 51 Models, Relations, Migrations                     ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
```

---

## 📁 Directory Structure (Detailed)

```
src/
├── app/                           # Next.js App Router
│   ├── api/                       # Backend API Routes
│   │   ├── v1/
│   │   │   ├── auth/             # Authentication
│   │   │   │   ├── login/route.ts
│   │   │   │   ├── logout/route.ts
│   │   │   │   ├── refresh/route.ts
│   │   │   │   ├── me/route.ts
│   │   │   │   └── select-role/route.ts
│   │   │   ├── rbac/             # Role-Based Access Control
│   │   │   └── vendors/          # Vendor Management
│   │   ├── leads/                # Lead Management
│   │   ├── bookings/             # Booking Management
│   │   ├── payments/             # Payment Processing
│   │   ├── customers/            # Customer Management
│   │   ├── projects/             # Project Management
│   │   ├── properties/           # Property Inventory
│   │   ├── documents/            # Document Management
│   │   ├── tasks/                # Task Management
│   │   ├── site-visits/          # Site Visit Scheduling
│   │   ├── warranties/           # Warranty Management
│   │   ├── support-tickets/      # Support System
│   │   ├── commissions/          # Commission Management
│   │   ├── handovers/            # Property Handover
│   │   ├── notifications/        # Notifications
│   │   ├── analytics/            # Analytics
│   │   └── reports/              # Reports
│   │
│   ├── layout.tsx                # Root Layout
│   ├── page.tsx                  # Main Page
│   └── globals.css               # Global Styles
│
├── components/                    # React Components
│   ├── ui/                       # shadcn/ui Components (49)
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── table.tsx
│   │   ├── dialog.tsx
│   │   ├── form.tsx
│   │   └── ...
│   │
│   ├── layout/                   # Layout Components
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   ├── DashboardContent.tsx
│   │   └── MainLayout.tsx
│   │
│   └── erp/                      # ERP Feature Components
│       ├── sales/                # Sales Department
│       │   ├── SalesManagerPortal.tsx
│       │   ├── SalesExecutivePortal.tsx
│       │   ├── TeamLeaderPortal.tsx
│       │   └── TelecallerPortal.tsx
│       │
│       ├── finance/              # Finance Department
│       │   ├── FinanceManagerPortal.tsx
│       │   ├── AccountantPortal.tsx
│       │   └── CollectionsExecutivePortal.tsx
│       │
│       ├── legal/                # Legal Department
│       │   ├── LegalManagerPortal.tsx
│       │   ├── LegalExecutivePortal.tsx
│       │   └── ComplianceOfficerPortal.tsx
│       │
│       ├── construction/         # Construction Department
│       │   ├── ConstructionManagerPortal.tsx
│       │   └── SiteEngineerPortal.tsx
│       │
│       ├── support/              # Support Department
│       │   ├── SupportLeadPortal.tsx
│       │   └── SupportExecutivePortal.tsx
│       │
│       ├── marketing/            # Marketing Department
│       │   └── MarketingManagerPortal.tsx
│       │
│       ├── admin/                # Admin Department
│       │   └── AdminPortal.tsx
│       │
│       ├── portals/              # External Portals
│       │   ├── CustomerPortal.tsx
│       │   └── ChannelPartnerPortal.tsx
│       │
│       └── analytics/            # Analytics Components
│           └── DashboardCharts.tsx
│
├── services/                      # Business Logic Layer
│   ├── index.ts                  # Central Export
│   ├── lead.service.ts           # Lead Operations
│   ├── booking.service.ts        # Booking Operations
│   ├── payment.service.ts        # Payment Operations
│   ├── customer.service.ts       # Customer Operations
│   ├── property.service.ts       # Property Operations
│   ├── document.service.ts       # Document Operations
│   ├── task.service.ts           # Task Operations
│   ├── site-visit.service.ts     # Site Visit Operations
│   ├── support-ticket.service.ts # Support Operations
│   ├── warranty.service.ts       # Warranty Operations
│   ├── commission.service.ts     # Commission Operations
│   ├── agreement.service.ts      # Agreement Operations
│   ├── handover.service.ts       # Handover Operations
│   ├── notification.service.ts   # Notification Operations
│   ├── workflow.service.ts       # Workflow Automation
│   ├── report.service.ts         # Reports & Analytics
│   └── lead-assignment.service.ts # Lead Distribution
│
├── repositories/                  # Data Access Layer
│   ├── index.ts                  # Central Export
│   ├── base.repository.ts        # Base Repository
│   ├── lead.repository.ts        # Lead Data Access
│   ├── booking.repository.ts     # Booking Data Access
│   ├── customer.repository.ts    # Customer Data Access
│   ├── user.repository.ts        # User Data Access
│   ├── property.repository.ts    # Property Data Access
│   ├── document.repository.ts    # Document Data Access
│   ├── task.repository.ts        # Task Data Access
│   ├── site-visit.repository.ts  # Site Visit Data Access
│   ├── project.repository.ts     # Project Data Access
│   ├── payment.repository.ts     # Payment Data Access
│   ├── support-ticket.repository.ts # Support Data Access
│   └── warranty.repository.ts    # Warranty Data Access
│
├── lib/                           # Utilities
│   ├── auth/                     # Authentication
│   │   ├── cookies.ts           # Cookie Management
│   │   ├── jwt.ts               # JWT Utilities
│   │   └── password.ts          # Password Utilities
│   │
│   ├── core/                     # Core Utilities
│   │   ├── cache.ts             # In-Memory Caching
│   │   ├── events.ts            # Event Bus
│   │   ├── logger.ts            # Logging
│   │   ├── errors.ts            # Error Classes
│   │   └── validation.ts        # Validation Schemas
│   │
│   ├── shared/                   # Shared Utilities
│   │   ├── rate-limiter.ts
│   │   └── validation.ts
│   │
│   ├── db.ts                     # Prisma Client
│   └── api/                      # API Utilities
│       └── middleware.ts
│
├── hooks/                         # React Hooks
│   ├── useAuth.ts
│   ├── usePermissions.ts
│   ├── useLeads.ts
│   └── ...
│
├── types/                         # TypeScript Types
│   └── index.ts
│
└── prisma/                        # Database
    ├── schema.prisma             # Database Schema
    ├── seed.ts                   # Seed Script
    ├── seed-rbac.ts              # RBAC Seed
    └── erp.db                    # SQLite Database
```

---

## 🔄 Data Flow

### Request Flow Example: Creating a Lead

```
1. User Action (Frontend)
   │
   ▼
2. React Component
   ┌────────────────────────────────────────────────────┐
   │ const handleCreateLead = async (data) => {         │
   │   const response = await fetch('/api/leads', {     │
   │     method: 'POST',                                │
   │     body: JSON.stringify(data)                     │
   │   });                                              │
   │ }                                                  │
   └────────────────────────────────────────────────────┘
   │
   ▼
3. API Route (/api/leads/route.ts)
   ┌────────────────────────────────────────────────────┐
   │ export async function POST(request: NextRequest) { │
   │   const body = await request.json();               │
   │   const lead = await leadService.createLead(body); │
   │   return NextResponse.json(lead, { status: 201 }); │
   │ }                                                  │
   └────────────────────────────────────────────────────┘
   │
   ▼
4. Service Layer (lead.service.ts)
   ┌────────────────────────────────────────────────────┐
   │ async createLead(input: CreateLeadInput) {         │
   │   // Validate input                                │
   │   // Check for duplicates                          │
   │   // Calculate lead score                          │
   │   const lead = await this.repository.create(data); │
   │   // Emit events                                   │
   │   // Send notifications                            │
   │   return lead;                                     │
   │ }                                                  │
   └────────────────────────────────────────────────────┘
   │
   ▼
5. Repository Layer (lead.repository.ts)
   ┌────────────────────────────────────────────────────┐
   │ async create(data: CreateLeadDTO) {                │
   │   const result = await this.model.create({         │
   │     data                                           │
   │   });                                              │
   │   return result;                                   │
   │ }                                                  │
   └────────────────────────────────────────────────────┘
   │
   ▼
6. Prisma → SQLite Database
```

---

## 🔐 Authentication Flow

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Login      │────▶│   Validate   │────▶│   Generate   │
│   Page       │     │   Credentials│     │   JWT Token  │
└──────────────┘     └──────────────┘     └──────────────┘
                                                 │
                                                 ▼
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Dashboard  │◀────│   Set Cookie │◀────│   Get User   │
│   Access     │     │   HttpOnly   │     │   Roles      │
└──────────────┘     └──────────────┘     └──────────────┘
```

### JWT Token Structure
```typescript
interface JWTPayload {
  userId: string;
  email: string;
  roleId: string;
  roleCode: string;
  permissions: string[];
  iat: number;
  exp: number;
}
```

---

## 📊 Database Schema Overview

```prisma
// Core RBAC
model User { ... }
model Role { ... }
model Permission { ... }
model UserRole { ... }
model Session { ... }

// Business Entities
model Lead { ... }
model Booking { ... }
model Payment { ... }
model Property { ... }
model Project { ... }

// Support Entities
model Document { ... }
model Task { ... }
model Notification { ... }
model SupportTicket { ... }
model Warranty { ... }
```

---

## 🚀 Performance Optimizations

1. **Caching Layer**
   - In-memory cache for frequently accessed data
   - TTL-based cache invalidation
   - Cache keys per entity type

2. **Database Optimization**
   - Proper indexing on frequently queried fields
   - Connection pooling via Prisma
   - Transaction support for atomic operations

3. **API Optimization**
   - Pagination for list endpoints
   - Selective field inclusion
   - Bulk operations support

4. **Frontend Optimization**
   - Component lazy loading
   - TanStack Query for data caching
   - Debounced search inputs

---

## 🔧 Configuration Files

| File | Purpose |
|------|---------|
| `next.config.js` | Next.js configuration |
| `tailwind.config.js` | Tailwind CSS configuration |
| `tsconfig.json` | TypeScript configuration |
| `prisma/schema.prisma` | Database schema |
| `.env` | Environment variables |
