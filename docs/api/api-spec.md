# Real Estate ERP - API Specification

## Overview

This document defines the API standards and specifications for the Real Estate ERP platform.

---

## API Design Principles

### 1. RESTful Conventions

| Method | Purpose | Example |
|--------|---------|---------|
| `GET` | Retrieve resources | `GET /api/leads` |
| `POST` | Create new resource | `POST /api/leads` |
| `PUT` | Full update | `PUT /api/leads/:id` |
| `PATCH` | Partial update | `PATCH /api/leads/:id` |
| `DELETE` | Remove resource | `DELETE /api/leads/:id` |

### 2. Resource Naming

```
✅ Good:
GET    /api/leads                    # Collection
GET    /api/leads/:id                 # Single resource
GET    /api/leads/:id/activities      # Nested collection
POST   /api/leads                     # Create
PATCH  /api/leads/:id                 # Update

❌ Bad:
GET    /api/getLeads
POST   /api/createLead
GET    /api/lead_activities
```

### 3. URL Structure

```
/api/{version}/{resource}
/api/v1/leads
/api/v1/bookings
/api/v1/payments
```

---

## Request/Response Format

### Standard Response Structure

```typescript
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: ApiError;
  meta?: ResponseMeta;
}

interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

interface ResponseMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}
```

### Success Response

```json
{
  "success": true,
  "data": {
    "id": "lead_123",
    "name": "John Doe",
    "phone": "+91-98765-43210",
    "status": "NEW",
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": {
      "phone": "Invalid phone number format",
      "email": "Email is required"
    }
  }
}
```

### Paginated Response

```json
{
  "success": true,
  "data": [...],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 156,
    "totalPages": 8,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

## HTTP Status Codes

| Code | Meaning | Usage |
|------|---------|-------|
| `200` | OK | Successful GET, PUT, PATCH |
| `201` | Created | Successful POST |
| `204` | No Content | Successful DELETE |
| `400` | Bad Request | Validation errors |
| `401` | Unauthorized | Missing/invalid token |
| `403` | Forbidden | Insufficient permissions |
| `404` | Not Found | Resource doesn't exist |
| `409` | Conflict | Duplicate resource |
| `422` | Unprocessable | Business rule violation |
| `429` | Too Many Requests | Rate limit exceeded |
| `500` | Server Error | Unexpected errors |
| `502` | Bad Gateway | External service error |
| `503` | Unavailable | Service maintenance |

---

## Authentication

### Bearer Token Authentication

```http
GET /api/v1/leads HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
Content-Type: application/json
```

### Token Refresh

```http
POST /api/v1/auth/refresh HTTP/1.1
Host: api.example.com
Content-Type: application/json

{
  "refreshToken": "rt_abc123..."
}
```

---

## Rate Limiting

### Headers

```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1641234567
```

### Rate Limit Tiers

| Tier | Requests/Minute | Burst |
|------|-----------------|-------|
| Public | 20 | 10 |
| Authenticated | 100 | 50 |
| Premium | 500 | 200 |

### Rate Limit Error

```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Please try again later.",
    "details": {
      "retryAfter": 60
    }
  }
}
```

---

## Error Codes

### Authentication Errors

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `INVALID_CREDENTIALS` | 401 | Wrong email/password |
| `TOKEN_EXPIRED` | 401 | JWT has expired |
| `TOKEN_INVALID` | 401 | Malformed JWT |
| `ACCOUNT_LOCKED` | 403 | Too many failed attempts |
| `SESSION_EXPIRED` | 401 | Session no longer valid |

### Authorization Errors

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `FORBIDDEN` | 403 | No access to resource |
| `INSUFFICIENT_PERMISSIONS` | 403 | Missing required permission |
| `TENANT_ACCESS_DENIED` | 403 | Cross-tenant access attempt |

### Validation Errors

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Request validation failed |
| `INVALID_INPUT` | 400 | Malformed request body |
| `MISSING_FIELD` | 400 | Required field missing |
| `INVALID_FORMAT` | 400 | Field format incorrect |

### Business Errors

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `RESOURCE_NOT_FOUND` | 404 | Entity doesn't exist |
| `DUPLICATE_ENTRY` | 409 | Resource already exists |
| `INVALID_STATUS_TRANSITION` | 422 | Cannot change status |
| `BUSINESS_RULE_VIOLATION` | 422 | Rule broken |
| `PROPERTY_NOT_AVAILABLE` | 422 | Property already booked |

---

## API Endpoints

### Authentication

```
POST   /api/v1/auth/login              # Login
POST   /api/v1/auth/logout             # Logout
POST   /api/v1/auth/refresh            # Refresh token
POST   /api/v1/auth/password/reset     # Request reset
POST   /api/v1/auth/password/confirm   # Confirm reset
GET    /api/v1/auth/me                 # Current user
POST   /api/v1/auth/select-role        # Switch role
```

### Users (Admin)

```
GET    /api/v1/rbac/users              # List users
POST   /api/v1/rbac/users              # Create user
GET    /api/v1/rbac/users/:id          # Get user
PUT    /api/v1/rbac/users/:id          # Update user
DELETE /api/v1/rbac/users/:id          # Delete user
POST   /api/v1/rbac/users/:id/roles    # Assign roles
```

### Roles & Permissions

```
GET    /api/v1/rbac/roles              # List roles
POST   /api/v1/rbac/roles              # Create role
GET    /api/v1/rbac/roles/:id          # Get role
PUT    /api/v1/rbac/roles/:id          # Update role
DELETE /api/v1/rbac/roles/:id          # Delete role
GET    /api/v1/rbac/permissions        # List permissions
```

### Leads

```
GET    /api/leads                      # List leads
POST   /api/leads                      # Create lead
GET    /api/leads/:id                  # Get lead
PUT    /api/leads/:id                  # Update lead
DELETE /api/leads/:id                  # Delete lead
POST   /api/leads/bulk-assign          # Bulk assign
GET    /api/leads/:id/activities       # Get activities
POST   /api/leads/:id/activities       # Add activity
GET    /api/leads/:id/site-visits      # Get site visits
POST   /api/leads/:id/site-visits      # Schedule visit
```

### Customers

```
GET    /api/customers                  # List customers
POST   /api/customers                  # Create customer
GET    /api/customers/:id              # Get customer
PUT    /api/customers/:id              # Update customer
DELETE /api/customers/:id              # Delete customer
GET    /api/customers/:id/bookings     # Get bookings
GET    /api/customers/:id/payments     # Get payments
GET    /api/customers/:id/documents    # Get documents
```

### Projects

```
GET    /api/projects                   # List projects
POST   /api/projects                   # Create project
GET    /api/projects/:id               # Get project
PUT    /api/projects/:id               # Update project
DELETE /api/projects/:id               # Delete project
GET    /api/projects/:id/towers        # Get towers
GET    /api/projects/:id/stats         # Get statistics
```

### Properties

```
GET    /api/properties                 # List properties
POST   /api/properties                 # Create property
GET    /api/properties/:id             # Get property
PUT    /api/properties/:id             # Update property
DELETE /api/properties/:id             # Delete property
GET    /api/properties/:id/history     # Status history
PATCH  /api/properties/:id/status      # Update status
```

### Bookings

```
GET    /api/bookings                   # List bookings
POST   /api/bookings                   # Create booking
GET    /api/bookings/:id               # Get booking
PUT    /api/bookings/:id               # Update booking
DELETE /api/bookings/:id               # Cancel booking
GET    /api/bookings/:id/timeline      # Get timeline
POST   /api/bookings/:id/cancel        # Cancel booking
```

### Payments

```
GET    /api/payments                   # List payments
POST   /api/payments                   # Record payment
GET    /api/payments/:id               # Get payment
GET    /api/payments/:id/receipt       # Download receipt
POST   /api/payments/:id/remind        # Send reminder
POST   /api/payments/gateway           # Initiate gateway payment
```

### Construction

```
GET    /api/construction               # List phases
POST   /api/construction               # Create phase
GET    /api/construction/:id           # Get phase
PUT    /api/construction/:id           # Update phase
GET    /api/construction/:id/updates   # Get updates
POST   /api/construction/:id/updates   # Add update
```

### Site Visits

```
GET    /api/site-visits                # List visits
POST   /api/site-visits                # Schedule visit
GET    /api/site-visits/:id            # Get visit
PUT    /api/site-visits/:id            # Update visit
POST   /api/site-visits/:id/feedback   # Submit feedback
POST   /api/site-visits/:id/reschedule # Reschedule visit
```

### Tasks

```
GET    /api/tasks                      # List tasks
POST   /api/tasks                      # Create task
GET    /api/tasks/:id                  # Get task
PUT    /api/tasks/:id                  # Update task
DELETE /api/tasks/:id                  # Delete task
GET    /api/tasks/:id/comments         # Get comments
POST   /api/tasks/:id/comments         # Add comment
```

### Documents

```
GET    /api/documents                  # List documents
POST   /api/documents                  # Upload document
GET    /api/documents/:id              # Get document
DELETE /api/documents/:id              # Delete document
POST   /api/documents/:id/verify       # Verify document
```

### Support Tickets

```
GET    /api/support-tickets            # List tickets
POST   /api/support-tickets            # Create ticket
GET    /api/support-tickets/:id        # Get ticket
PUT    /api/support-tickets/:id        # Update ticket
POST   /api/support-tickets/:id/resolve # Resolve ticket
```

### Analytics

```
GET    /api/analytics                  # Dashboard analytics
GET    /api/analytics/leads            # Lead analytics
GET    /api/analytics/sales            # Sales analytics
GET    /api/analytics/revenue          # Revenue analytics
```

### Search

```
GET    /api/search                     # Global search
GET    /api/search/leads               # Search leads
GET    /api/search/properties          # Search properties
```

### Notifications

```
GET    /api/notifications              # List notifications
POST   /api/notifications/mark-read    # Mark as read
DELETE /api/notifications/:id          # Dismiss notification
```

---

## Query Parameters

### Filtering

```
GET /api/leads?status=NEW&source=website&projectId=proj_123
```

### Sorting

```
GET /api/leads?sort=createdAt:desc&sort=name:asc
```

### Pagination

```
GET /api/leads?page=1&limit=20
```

### Field Selection

```
GET /api/leads?fields=id,name,phone,status
```

### Search

```
GET /api/leads?search=john&searchFields=name,phone
```

### Include Relations

```
GET /api/bookings?include=customer,property,project
```

---

## Request Validation

### Create Lead

```typescript
const createLeadSchema = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().regex(/^\+91-[0-9]{5}-[0-9]{5}$/),
  email: z.string().email().optional(),
  source: z.enum(['WEBSITE', 'REFERRAL', 'WALK_IN', 'CHANNEL_PARTNER', 'SOCIAL_MEDIA']),
  projectId: z.string().optional(),
  notes: z.string().max(500).optional(),
  budget: z.object({
    min: z.number().positive(),
    max: z.number().positive(),
  }).optional(),
});
```

### Create Booking

```typescript
const createBookingSchema = z.object({
  customerId: z.string(),
  propertyId: z.string(),
  paymentPlan: z.enum(['CONSTRUCTION_LINKED', 'POSSESSION_LINKED', 'FULL_PAYMENT']),
  bookingAmount: z.number().positive(),
  expectedPossessionDate: z.string().datetime().optional(),
  specialRequests: z.string().max(1000).optional(),
});
```

---

## Middleware Stack

```
Request
   │
   ├──▶ Rate Limit Middleware
   │         └── Check request count
   │
   ├──▶ CORS Middleware
   │         └── Handle CORS headers
   │
   ├──▶ Authentication Middleware
   │         └── Validate JWT token
   │
   ├──▶ Authorization Middleware
   │         └── Check permissions
   │
   ├──▶ Validation Middleware
   │         └── Validate request body
   │
   ├──▶ Request Logger
   │         └── Log request details
   │
   ├──▶ Route Handler
   │         └── Business logic
   │
   └──▶ Error Handler
             └── Format error response
```

---

## Webhook Events

### Payment Webhooks

```typescript
POST /api/webhooks/payment
{
  "event": "payment.completed",
  "data": {
    "paymentId": "pay_123",
    "bookingId": "book_456",
    "amount": 500000,
    "transactionId": "txn_789",
    "timestamp": "2024-01-15T10:30:00Z"
  },
  "signature": "sha256=..."
}
```

### Booking Webhooks

```typescript
POST /api/webhooks/booking
{
  "event": "booking.confirmed",
  "data": {
    "bookingId": "book_456",
    "propertyId": "prop_789",
    "customerId": "cust_123",
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

---

## API Versioning

### URL Versioning

```
/api/v1/leads     # Version 1
/api/v2/leads     # Version 2 (future)
```

### Version Header

```http
Accept: application/vnd.realestate.v1+json
```

### Deprecation Policy

1. 6-month deprecation notice
2. Sunset header in responses
3. Documentation updates
4. Migration guide provided

---

## SDK Examples

### JavaScript/TypeScript

```typescript
import { RealEstateAPI } from '@realestate/sdk';

const api = new RealEstateAPI({
  baseURL: 'https://api.realestate.com',
  token: 'your-jwt-token',
});

// Create lead
const lead = await api.leads.create({
  name: 'John Doe',
  phone: '+91-98765-43210',
  source: 'WEBSITE',
});

// List leads with filters
const { data, meta } = await api.leads.list({
  status: 'NEW',
  page: 1,
  limit: 20,
});
```

---

*Document Version: 1.0*
*Last Updated: 2024*
