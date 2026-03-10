# Real Estate ERP Platform - Enterprise Architecture Documentation

## Table of Contents
1. [Overview](#overview)
2. [Architecture Principles](#architecture-principles)
3. [Technology Stack](#technology-stack)
4. [System Architecture](#system-architecture)
5. [Module Structure](#module-structure)
6. [Design Patterns](#design-patterns)
7. [API Design](#api-design)
8. [Database Design](#database-design)
9. [Security Architecture](#security-architecture)
10. [Testing Strategy](#testing-strategy)
11. [Performance Optimization](#performance-optimization)
12. [Scalability Considerations](#scalability-considerations)

---

## Overview

### Project Description
A comprehensive Real Estate Enterprise Resource Planning (ERP) platform that manages the complete lifecycle of real estate operations from lead acquisition to property handover and post-sales support.

### Key Statistics
- **Target Lines of Code**: 300,000+
- **Modules**: 25+ business modules
- **API Endpoints**: 200+
- **Database Tables**: 60+
- **Components**: 200+ React components
- **Tests**: 500+ test cases

### Business Domains Covered
1. Lead Management & CRM
2. Property/Inventory Management
3. Booking & Sales Management
4. Payment & Collection Management
5. Commission Management
6. Construction Progress Tracking
7. Handover Management
8. Post-Sales Support
9. Customer Portal
10. Channel Partner Portal
11. Reporting & Analytics
12. Administration & Configuration

---

## Architecture Principles

### 1. Modular Design
- Each module is self-contained with its own:
  - Components
  - Services
  - API routes
  - Database models
  - Tests

### 2. Separation of Concerns
```
┌─────────────────────────────────────────────────────────────┐
│                     PRESENTATION LAYER                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   React UI  │  │  Mobile App │  │  Third-party APIs   │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                       API GATEWAY                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │  Auth/Zuul  │  │ Rate Limit  │  │ Request Validation  │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     SERVICE LAYER                            │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐           │
│  │  Lead   │ │ Booking │ │ Payment │ │  Report │  ...      │
│  │ Service │ │ Service │ │ Service │ │ Service │           │
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘           │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     DATA ACCESS LAYER                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   Prisma    │  │   Redis     │  │   File Storage      │  │
│  │   (SQLite/  │  │   Cache     │  │   (S3/Local)        │  │
│  │  PostgreSQL)│  │             │  │                     │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 3. SOLID Principles
- **Single Responsibility**: Each module handles one domain
- **Open/Closed**: Extensible through plugins and hooks
- **Liskov Substitution**: Interface-based abstractions
- **Interface Segregation**: Focused interfaces
- **Dependency Inversion**: Dependency injection container

---

## Technology Stack

### Frontend
| Technology | Justification |
|------------|---------------|
| **Next.js 16** | React framework with SSR, API routes, and optimization |
| **TypeScript 5** | Type safety, better IDE support, fewer runtime errors |
| **Tailwind CSS 4** | Utility-first CSS for rapid development |
| **shadcn/ui** | Accessible, customizable component library |
| **React Query** | Server state management, caching, synchronization |
| **Zustand** | Lightweight client state management |
| **React Hook Form** | Performant form handling with validation |
| **Zod** | Schema validation for forms and API |

### Backend
| Technology | Justification |
|------------|---------------|
| **Next.js API Routes** | Serverless-ready API endpoints |
| **Prisma ORM** | Type-safe database access, migrations |
| **SQLite/PostgreSQL** | SQLite for dev, PostgreSQL for production |
| **Redis** | Caching, session storage, pub/sub |
| **JWT** | Stateless authentication |
| **bcrypt** | Secure password hashing |

### Testing
| Technology | Justification |
|------------|---------------|
| **Jest** | Unit testing framework |
| **React Testing Library** | Component testing |
| **Playwright** | E2E testing |
| **MSW** | API mocking |

### DevOps
| Technology | Justification |
|------------|---------------|
| **Docker** | Containerization |
| **GitHub Actions** | CI/CD pipeline |
| **Vercel** | Production hosting |
| **Sentry** | Error monitoring |

---

## Module Structure

### Directory Organization
```
src/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Auth group routes
│   │   ├── login/
│   │   └── register/
│   ├── (dashboard)/              # Dashboard group routes
│   │   ├── leads/
│   │   ├── properties/
│   │   └── ...
│   ├── api/                      # API Routes
│   │   ├── v1/                   # Versioned API
│   │   │   ├── auth/
│   │   │   ├── leads/
│   │   │   └── ...
│   │   └── webhooks/
│   └── layout.tsx
│
├── components/                   # React Components
│   ├── ui/                       # Base UI components (shadcn)
│   ├── forms/                    # Form components
│   ├── tables/                   # Table components
│   ├── charts/                   # Chart components
│   ├── modals/                   # Modal components
│   └── erp/                      # Business modules
│       ├── leads/
│       ├── bookings/
│       ├── payments/
│       └── ...
│
├── services/                     # Business Logic Services
│   ├── lead.service.ts
│   ├── booking.service.ts
│   ├── payment.service.ts
│   └── ...
│
├── repositories/                 # Data Access Layer
│   ├── lead.repository.ts
│   ├── booking.repository.ts
│   └── ...
│
├── lib/                          # Core Libraries
│   ├── db.ts                     # Database client
│   ├── cache.ts                  # Redis cache
│   ├── logger.ts                 # Logging utility
│   ├── events.ts                 # Event bus
│   ├── validation.ts             # Validation helpers
│   └── auth/                     # Authentication
│       ├── jwt.ts
│       ├── password.ts
│       └── middleware.ts
│
├── hooks/                        # Custom React Hooks
│   ├── use-leads.ts
│   ├── use-bookings.ts
│   └── ...
│
├── types/                        # TypeScript Types
│   ├── lead.types.ts
│   ├── booking.types.ts
│   └── ...
│
├── utils/                        # Utility Functions
│   ├── formatters.ts
│   ├── validators.ts
│   └── calculations.ts
│
├── constants/                    # Application Constants
│   ├── status-codes.ts
│   ├── error-messages.ts
│   └── config.ts
│
├── context/                      # React Context
│   ├── auth-context.tsx
│   └── theme-context.tsx
│
└── styles/                       # Global Styles
    └── globals.css
```

---

## Design Patterns

### 1. Repository Pattern
```typescript
// Abstraction over data access
interface ILeadRepository {
  findById(id: string): Promise<Lead | null>;
  findAll(filter: LeadFilter): Promise<Lead[]>;
  create(data: CreateLeadDTO): Promise<Lead>;
  update(id: string, data: UpdateLeadDTO): Promise<Lead>;
  delete(id: string): Promise<void>;
}
```

### 2. Service Layer Pattern
```typescript
// Business logic encapsulation
class LeadService {
  constructor(
    private leadRepo: ILeadRepository,
    private eventBus: IEventBus,
    private cache: ICache
  ) {}
  
  async createLead(data: CreateLeadDTO): Promise<Lead> {
    // Validation, business rules, events
  }
}
```

### 3. Factory Pattern
```typescript
// Service factory with dependency injection
class ServiceFactory {
  private static instances: Map<string, any> = new Map();
  
  static getLeadService(): LeadService {
    if (!this.instances.has('lead')) {
      this.instances.set('lead', new LeadService(
        new LeadRepository(),
        EventBus.getInstance(),
        Cache.getInstance()
      ));
    }
    return this.instances.get('lead');
  }
}
```

### 4. Observer Pattern (Events)
```typescript
// Event-driven communication
EventBus.emit('lead.created', { leadId: lead.id });
EventBus.on('lead.created', async (data) => {
  await NotificationService.sendWelcomeEmail(data.leadId);
});
```

### 5. Strategy Pattern
```typescript
// Payment plan calculations
interface IPaymentPlanStrategy {
  calculateSchedule(amount: number): PaymentSchedule[];
}

class ConstructionLinkedPlan implements IPaymentPlanStrategy { ... }
class PossessionLinkedPlan implements IPaymentPlanStrategy { ... }
```

---

## API Design

### RESTful Conventions
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/leads` | List leads with pagination |
| GET | `/api/v1/leads/:id` | Get single lead |
| POST | `/api/v1/leads` | Create lead |
| PUT | `/api/v1/leads/:id` | Update lead |
| DELETE | `/api/v1/leads/:id` | Delete lead |

### Response Format
```typescript
// Success Response
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}

// Error Response
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [
      { "field": "email", "message": "Invalid email format" }
    ]
  }
}
```

---

## Security Architecture

### Authentication Flow
```
┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
│  Login  │────▶│ Validate│────▶│ Generate│────▶│ Return  │
│ Request │     │ Credentials│   │ JWT     │     │ Tokens  │
└─────────┘     └─────────┘     └─────────┘     └─────────┘
                                     │
                                     ▼
                              ┌─────────────┐
                              │ Access Token│ 15 min expiry
                              │ Refresh Token│ 7 day expiry
                              └─────────────┘
```

### Authorization (RBAC)
- 39 predefined roles
- 85 granular permissions
- Scope-based access (OWN, TEAM, DEPARTMENT, PROJECT, ALL)

---

## Testing Strategy

### Test Pyramid
```
                    ┌───────────┐
                   │    E2E    │  10%
                  │   Tests   │  (Playwright)
                 └───────────┘
                ┌─────────────────┐
               │  Integration    │  20%
              │     Tests       │  (Jest + MSW)
             └─────────────────┘
            ┌─────────────────────────┐
           │      Unit Tests         │  70%
          │    (Jest + RTL)         │
         └─────────────────────────┘
```

### Test Coverage Goals
- Unit Tests: 80%+ coverage
- Integration Tests: Key API endpoints
- E2E Tests: Critical user journeys

---

## Performance Optimization

### Frontend
- Code splitting by route
- Image optimization (Next.js Image)
- Memoization with React.memo, useMemo, useCallback
- Virtual lists for large datasets

### Backend
- Database query optimization
- Redis caching for frequently accessed data
- Connection pooling
- API response compression

---

## Scalability Considerations

### Horizontal Scaling
- Stateless API design
- External session storage (Redis)
- Database read replicas

### Database Scaling
- Indexing strategy
- Partitioning for large tables
- Connection pooling with PgBouncer

---

*This architecture document provides the foundation for building a scalable, maintainable enterprise application.*
