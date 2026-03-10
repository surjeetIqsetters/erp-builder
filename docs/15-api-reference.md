# API Reference

## 📋 Overview

Complete REST API reference for the Real Estate ERP system.

### Base URL
```
Production: https://api.realestateserp.com/api
Development: http://localhost:3000/api
```

### Authentication
All API requests require authentication via HttpOnly cookies containing JWT tokens.

```typescript
// Tokens are automatically sent with requests
fetch('/api/leads', { credentials: 'include' });
```

---

## 🔐 Authentication APIs

### POST /api/v1/auth/login

Login and obtain authentication tokens.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "rememberMe": true,
  "deviceId": "device-uuid",
  "deviceName": "Chrome on Windows"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "user_123",
      "email": "user@example.com",
      "name": "John Doe",
      "roles": [...],
      "currentRole": {
        "code": "SALES_MANAGER",
        "permissions": ["LEAD_CREATE", "LEAD_EDIT", ...]
      }
    },
    "expiresIn": 900
  }
}
```

**Error Responses:**
- `400` - Invalid input
- `401` - Invalid credentials
- `423` - Account locked
- `429` - Rate limited

### POST /api/v1/auth/logout

Logout and invalidate session.

**Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

### POST /api/v1/auth/refresh

Refresh access token using refresh token.

**Response (200):**
```json
{
  "success": true,
  "expiresIn": 900
}
```

### POST /api/v1/auth/select-role

Select role for multi-role users.

**Request Body:**
```json
{
  "roleId": "role_123"
}
```

---

## 👥 Lead APIs

### GET /api/leads

List leads with filtering and pagination.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| page | number | Page number (default: 1) |
| limit | number | Items per page (default: 20) |
| status | string | Filter by status (comma-separated) |
| priority | string | Filter by priority |
| assignedToId | string | Filter by assignee |
| search | string | Search by name, email, phone |
| sortBy | string | Sort field |
| sortOrder | string | asc or desc |

**Response:**
```json
{
  "data": [
    {
      "id": "lead_123",
      "name": "John Doe",
      "phone": "9876543210",
      "email": "john@example.com",
      "status": "NEW",
      "priority": "HIGH",
      "source": "WEBSITE",
      "score": 65,
      "project": { "name": "Sunset Heights" },
      "assignedTo": { "name": "Sales Agent" }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

### POST /api/leads

Create a new lead.

**Request Body:**
```json
{
  "name": "John Doe",
  "phone": "9876543210",
  "email": "john@example.com",
  "source": "WEBSITE",
  "propertyType": "3BHK",
  "budgetMin": 5000000,
  "budgetMax": 7500000,
  "projectId": "proj_123",
  "priority": "HIGH",
  "notes": "Looking for ready-to-move property"
}
```

**Response (201):**
```json
{
  "id": "lead_123",
  "name": "John Doe",
  "status": "NEW",
  "score": 45,
  "createdAt": "2025-03-15T10:30:00Z"
}
```

### GET /api/leads/[id]

Get lead by ID.

**Response:**
```json
{
  "id": "lead_123",
  "name": "John Doe",
  "phone": "9876543210",
  "email": "john@example.com",
  "status": "INTERESTED",
  "stage": "SITE_VISIT",
  "priority": "HIGH",
  "source": "WEBSITE",
  "score": 75,
  "project": { "id": "proj_123", "name": "Sunset Heights" },
  "assignedTo": { "id": "user_456", "name": "Sales Agent" },
  "activities": [...],
  "siteVisits": [...]
}
```

### PUT /api/leads/[id]

Update lead.

**Request Body:**
```json
{
  "status": "SITE_VISIT",
  "stage": "NEGOTIATION",
  "priority": "HIGH"
}
```

### PATCH /api/leads/[id]

Perform action on lead.

**Request Body:**
```json
{
  "action": "assign",
  "data": { "assignedToId": "user_789" }
}
```

**Actions:**
- `assign` - Assign to user
- `convert` - Convert to customer
- `markLost` - Mark as lost

---

## 🏠 Property APIs

### GET /api/properties

List properties with filtering.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| status | string | AVAILABLE, BLOCKED, BOOKED, SOLD |
| projectId | string | Filter by project |
| configuration | string | 1BHK, 2BHK, 3BHK |
| minPrice | number | Minimum price |
| maxPrice | number | Maximum price |
| search | string | Search unit number |

### POST /api/properties

Create property (requires PROPERTY_CREATE permission).

**Request Body:**
```json
{
  "projectId": "proj_123",
  "towerId": "tower_456",
  "unitNumber": "A-101",
  "propertyType": "APARTMENT",
  "configuration": "3BHK",
  "superArea": 1500,
  "carpetArea": 1200,
  "basePrice": 8500000,
  "floorRise": 50000,
  "plcCharges": 25,
  "facing": "EAST"
}
```

### POST /api/properties/[id]/block

Block property for customer.

**Request Body:**
```json
{
  "customerId": "cust_123",
  "validUntil": "2025-03-20T18:00:00Z",
  "reason": "Payment in progress"
}
```

### DELETE /api/properties/[id]/block

Release blocked property.

---

## 💰 Payment APIs

### GET /api/payments

List payments with filtering.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| bookingId | string | Filter by booking |
| status | string | PENDING, COMPLETED, PARTIALLY_PAID |
| overdue | boolean | Show only overdue |
| dateFrom | string | Filter from date |
| dateTo | string | Filter to date |

### POST /api/payments

Record payment.

**Request Body:**
```json
{
  "bookingId": "booking_123",
  "paymentType": "INSTALLMENT",
  "amount": 500000,
  "paymentMethod": "NEFT",
  "transactionReference": "UTR123456789",
  "bankName": "HDFC Bank",
  "notes": "Third installment"
}
```

### GET /api/payments/statistics

Get payment statistics.

**Response:**
```json
{
  "totalPending": 50000000,
  "totalOverdue": 5000000,
  "totalCollected": 150000000,
  "collectionRate": 75.5,
  "overdueCount": 25
}
```

---

## 📅 Site Visit APIs

### GET /api/site-visits

List site visits.

### POST /api/site-visits

Schedule site visit.

**Request Body:**
```json
{
  "leadId": "lead_123",
  "projectId": "proj_456",
  "scheduledDate": "2025-03-20T10:00:00Z",
  "visitType": "INDIVIDUAL",
  "numberOfVisitors": 3,
  "transportation": "SELF",
  "assignedToId": "user_789"
}
```

### POST /api/site-visits/[id]/complete

Complete site visit with feedback.

**Request Body:**
```json
{
  "feedback": "Customer very interested",
  "interestLevel": "HIGH",
  "likedProperties": ["prop_1", "prop_2"],
  "concerns": "Price concern for larger units",
  "nextAction": "Send quotation",
  "nextActionDate": "2025-03-22"
}
```

---

## 🎫 Support Ticket APIs

### GET /api/support-tickets

List support tickets.

### POST /api/support-tickets

Create support ticket.

**Request Body:**
```json
{
  "subject": "Payment not reflected",
  "description": "Made payment 3 days ago",
  "category": "PAYMENT",
  "customerId": "cust_123",
  "bookingId": "booking_456",
  "priority": "HIGH"
}
```

### POST /api/support-tickets/[id]/assign

Assign ticket to agent.

**Request Body:**
```json
{
  "agentId": "agent_123"
}
```

### POST /api/support-tickets/[id]/respond

Add response to ticket.

**Request Body:**
```json
{
  "message": "We have verified your payment",
  "isInternal": false
}
```

---

## 🔔 Notification APIs

### GET /api/notifications

Get user notifications.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| unread | boolean | Only unread notifications |
| category | string | Filter by category |
| limit | number | Limit results |

### GET /api/notifications/count

Get unread notification count.

**Response:**
```json
{
  "count": 5
}
```

### POST /api/notifications/[id]/read

Mark notification as read.

### POST /api/notifications/read-all

Mark all notifications as read.

---

## 📊 Report APIs

### GET /api/reports/[type]

Generate report by type.

**Types:**
- `sales` - Sales report
- `collection` - Collection report
- `inventory` - Inventory report
- `lead-conversion` - Lead conversion report
- `dashboard` - Dashboard metrics

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| dateFrom | string | Start date |
| dateTo | string | End date |
| projectId | string | Filter by project |

### GET /api/reports/[type]/export

Export report to CSV.

---

## 📁 Customer APIs

### GET /api/customers

List customers.

### POST /api/customers

Create customer.

**Request Body:**
```json
{
  "name": "John Doe",
  "phone": "9876543210",
  "email": "john@example.com",
  "address": "123 Main Street",
  "panNumber": "ABCDE1234F",
  "aadhaarNumber": "123456789012"
}
```

### GET /api/customers/[id]

Get customer by ID with bookings, payments.

---

## 🏢 Project APIs

### GET /api/projects

List projects.

### GET /api/projects/[id]

Get project with towers, properties.

### GET /api/projects/[id]/statistics

Get project statistics.

---

## 🔄 Common Patterns

### Pagination

All list endpoints support pagination:

```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

### Error Response

All error responses follow this format:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": {
      "field": "phone",
      "message": "Phone number is required"
    }
  }
}
```

### Rate Limiting

Rate limit headers are included in responses:

```
X-RateLimit-Limit: 200
X-RateLimit-Remaining: 195
X-RateLimit-Reset: 1647345600
```

---

## 📝 Permission Codes

| Category | Permissions |
|----------|-------------|
| Lead | LEAD_VIEW, LEAD_CREATE, LEAD_EDIT, LEAD_DELETE, LEAD_ASSIGN, LEAD_CONVERT |
| Property | PROPERTY_VIEW, PROPERTY_CREATE, PROPERTY_EDIT, PROPERTY_BLOCK, PROPERTY_PRICE_EDIT |
| Booking | BOOKING_VIEW, BOOKING_CREATE, BOOKING_EDIT, BOOKING_CANCEL, BOOKING_APPROVE |
| Payment | PAYMENT_VIEW, PAYMENT_RECORD, PAYMENT_APPROVE, PAYMENT_WAIVE_LATE_FEE |
| Customer | CUSTOMER_VIEW, CUSTOMER_CREATE, CUSTOMER_EDIT |
| Report | REPORT_VIEW, REPORT_EXPORT, REPORT_CREATE |
| User | USER_VIEW, USER_CREATE, USER_EDIT, USER_DELETE |
| Settings | SETTINGS_VIEW, SETTINGS_EDIT |

---

## 🔧 HTTP Status Codes

| Code | Description |
|------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request / Validation Error |
| 401 | Unauthorized |
| 403 | Forbidden / Insufficient Permissions |
| 404 | Not Found |
| 409 | Conflict / Duplicate |
| 422 | Unprocessable Entity |
| 429 | Too Many Requests / Rate Limited |
| 500 | Internal Server Error |
