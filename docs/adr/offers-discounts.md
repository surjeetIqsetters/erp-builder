# Architecture Decision Record (ADR): Offers & Discounts Management System

## Metadata
- **Date**: 2024
- **Status**: Implemented
- **Decision Makers**: Development Team
- **Affected Components**: Database, API, Frontend, Security

---

## 1. Understand the Feature (Problem First)

### Problem Statement
Real estate businesses need to run promotional campaigns, offer discounts, and manage limited-time offers to attract customers and close deals faster. The existing system lacked a unified way to manage various types of offers and track their effectiveness.

### Target Users
- **Primary**: Sales Managers, Finance Managers, Super Admins
- **Secondary**: Sales Executives (apply offers to bookings), Customers (view available offers)

### Usage Frequency
- **Offer Creation**: Low (weekly/monthly)
- **Offer Application**: High (daily, per booking/quotation)
- **Offer Validation**: High (real-time during booking process)

### Core vs Optional
This is **core functionality** for sales and marketing operations, directly impacting revenue and conversion rates.

---

## 2. System Impact Analysis

### Layers Affected

| Layer | Impact | Description |
|-------|--------|-------------|
| **Client (Frontend)** | High | New OffersManagement component, offer validation UI |
| **API Layer** | High | 4 new endpoints: offers, validate, apply, stats |
| **Business Logic** | High | New OfferService with validation, stacking logic |
| **Database** | High | 6 new models: Offer, OfferRule, OfferUsage, DiscountConfiguration, FlashSale, DiscountApproval |
| **External Services** | Low | Future integration with marketing automation |

---

## 3. Data Design

### Schema Overview

```
Offer (Main entity)
  ├── OfferRule[] (Conditional rules for additional discounts)
  ├── OfferUsage[] (Track usage per booking/quotation)
  
DiscountConfiguration (System-wide discount settings)
FlashSale (Limited-time flash sales)
DiscountApproval (Approval workflow for discounts)
```

### Key Design Decisions

1. **JSON Fields for Flexibility**: 
   - `projectIds`, `propertyIds`, `propertyTypes` stored as JSON arrays
   - Allows flexible targeting without complex join tables

2. **Soft Delete Pattern**:
   - Offers with usage history are marked as EXPIRED, not hard-deleted
   - Preserves audit trail and analytics data

3. **Denormalized Stats**:
   - `currentUsage`, `totalSavings`, `totalBookings` stored on Offer model
   - Optimizes dashboard queries at the cost of write overhead

### Indexes Created
- `offerCode` (unique lookup)
- `status` (filtering active offers)
- `startDate, endDate` (date range queries)
- `type` (category filtering)

---

## 4. API Design

### Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/offers` | List offers with filters | Optional |
| POST | `/api/offers` | Create new offer | Required (Manager+) |
| GET | `/api/offers/:id` | Get single offer | Optional |
| PUT | `/api/offers/:id` | Update offer | Required (Manager+) |
| DELETE | `/api/offers/:id` | Delete offer | Required (Manager+) |
| POST | `/api/offers/validate` | Validate offer code | Required |
| POST | `/api/offers/apply` | Apply offer to booking | Required |
| DELETE | `/api/offers/apply` | Remove applied offer | Required |
| GET | `/api/offers/stats` | Get offer statistics | Required |

---

## 5. Performance Considerations

### Implemented Optimizations

1. **In-Memory Caching**:
   - Active offers cached for 5 minutes
   - Cache invalidated on create/update/delete operations

2. **Selective Indexing**:
   - Composite index on `startDate, endDate` for date range queries
   - Status index for filtering active offers

3. **Denormalized Counters**:
   - `currentUsage` stored on Offer model (avoid COUNT queries)
   - Updated atomically with `increment/decrement` operations

### Expected Load
- **Read-heavy**: 100:1 read-to-write ratio
- **Peak**: During promotional periods (festive seasons)

---

## 6. Security

### Permission Matrix

| Action | SALES_EXEC | SALES_MANAGER | FINANCE_MANAGER | SUPER_ADMIN |
|--------|-----------|---------------|-----------------|-------------|
| View Active Offers | ✓ | ✓ | ✓ | ✓ |
| Create Offer | ✗ | ✓ | ✓ | ✓ |
| Edit Offer | ✗ | ✓ | ✓ | ✓ |
| Delete Offer | ✗ | ✓ | ✓ | ✓ |
| Apply Offer | ✓ | ✓ | ✓ | ✓ |
| View Stats | ✗ | ✓ | ✓ | ✓ |

---

## 7. Error Handling

### Error Categories

| Code | Message | HTTP Status |
|------|---------|-------------|
| OFFER_NOT_FOUND | Offer not found | 404 |
| OFFER_EXPIRED | Offer has expired | 400 |
| OFFER_DEPLETED | Offer usage limit reached | 400 |
| OFFER_ALREADY_USED | You have already used this offer | 400 |
| MIN_AMOUNT_NOT_MET | Minimum booking amount required | 400 |

---

## 8. Scalability

### Current Architecture
- Single SQLite database (suitable for single-tenant)
- In-memory caching (single instance)

### Growth Considerations

**100x Users:**
- Move to PostgreSQL for better concurrent writes
- Implement Redis for distributed caching
- Add read replicas for offer validation queries

---

## 9. Observability

### Metrics to Track

| Metric | Type | Description |
|--------|------|-------------|
| `offers.created` | Counter | New offers created |
| `offers.applied` | Counter | Offers successfully applied |
| `offers.rejected` | Counter | Failed offer applications |
| `offers.discount_total` | Histogram | Total discount amounts |

---

## Decision Summary

| Decision | Rationale |
|----------|-----------|
| JSON fields for targeting | Flexibility without join complexity |
| In-memory caching | Performance optimization for read-heavy workload |
| Soft delete pattern | Preserve audit trail and analytics |
| Denormalized counters | Optimize dashboard queries |
| Role-based access control | Secure offer management |

---

## References
- [Prisma Schema](/prisma/schema.prisma) - Lines 2594-2887
- [Offer Service](/src/services/offer.service.ts)
- [API Routes](/src/app/api/offers/)
- [Frontend Component](/src/components/erp/offers/OffersManagement.tsx)
