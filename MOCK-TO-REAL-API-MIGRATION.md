# Mock to Real API Migration Specification

## Overview

This document outlines the specification for migrating frontend components from hardcoded mock data to real API endpoints.

---

## Current State - Accurate Audit (March 2026)

### Migration Status: 🔄 Phase 1-3 Mostly Complete, Phase 4 In Progress

| Phase | Status | Components |
|-------|--------|------------|
| Phase 1 (Customer) | ✅ Complete | MyPaymentsPage, MyProfilePage, MyDocumentsPage, MyBookingPage, CustomerSupportPage |
| Phase 2 (Vendor) | ✅ Complete | VendorInvoicesPage, PurchaseOrdersPage, VendorProfilePage |
| Phase 3 (Core ERP) | ✅ Complete | AgreementManagement, HandoverManagement, WarrantyManagement, NotificationCenter, DigitalSignatureManagement |
| Phase 3 (Finance) | ✅ Complete | CommissionsPage, CollectionsPage |
| Phase 3 (KYC) | ✅ Complete | KYCManagement |
| Phase 4 (Portals) | 🔄 In Progress | **Sales Portals still heavily use mock data** - SalesExecutivePortal, TeamLeaderPortal, TelecallerPortal, SalesManagerPortal |

### Infrastructure Status: ✅ Complete

**All API hooks and routes are available**:

| Category | Hooks Available | API Routes |
|----------|----------------|------------|
| Leads & Bookings | `useLeads`, `useBookings`, `useCreateLead` | `/api/leads`, `/api/bookings` |
| Dashboard & Analytics | `useDashboardStats`, `useSalesReport`, `useRevenueReport` | `/api/dashboard`, `/api/reports/*` |
| Payments & Finance | `usePayments`, `useOverdueAccounts`, `useCollectionSummary` | `/api/payments`, `/api/finance/*` |
| Customers | `useCustomers`, `useCustomerBookings`, `useCustomerPayments` | `/api/customers/*` |
| Vendors | `useVendorProfile`, `useVendorInvoices`, `useVendorPurchaseOrders` | `/api/vendor/*` |
| Legal & KYC | `useAgreements`, `useSignatures`, `useKYCTasks` | `/api/agreements`, `/api/kyc`, `/api/signatures` |
| Construction | `useConstructionProjects`, `useConstructionMaterials` | `/api/construction/*` |
| Notifications | `useNotifications`, `useWebSocket` | `/api/notifications`, `/api/ws` |
| Support | `useSupportTickets`, `useTicketComments` | `/api/support-tickets/*` |
| Channel Partners | `useChannelPartners`, `useCommissions` | `/api/channel-partners`, `/api/commissions` |
| Super Admin | `usePlatformStats`, `usePlatformTenants`, `useBillingInvoices` | `/api/platform/*`, `/api/admin/*` |
| **Total** | **35+ Hooks** | **100+ API Routes** |

### Components Fully Migrated to Real API

| Component | File Path | API Hook Used | Status |
|-----------|-----------|---------------|--------|
| MyPaymentsPage | `src/components/erp/customer/MyPaymentsPage.tsx` | Direct fetch to `/api/payments` | ✅ Complete |
| MyProfilePage | `src/components/erp/customer/MyProfilePage.tsx` | Direct fetch to `/api/customers/[id]` | ✅ Complete |
| MyDocumentsPage | `src/components/erp/customer/MyDocumentsPage.tsx` | Direct fetch to `/api/documents` | ✅ Complete |
| MyBookingPage | `src/components/erp/customer/MyBookingPage.tsx` | Direct fetch to `/api/bookings/[id]` | ✅ Complete |
| CustomerSupportPage | `src/components/erp/customer/CustomerSupportPage.tsx` | `useSupportTickets` | ✅ Complete |
| VendorInvoicesPage | `src/components/erp/vendor/VendorInvoicesPage.tsx` | Direct fetch to `/api/vendor/invoices` | ✅ Complete |
| PurchaseOrdersPage | `src/components/erp/vendor/PurchaseOrdersPage.tsx` | Direct fetch to `/api/vendor/purchase-orders` | ✅ Complete |
| VendorProfilePage | `src/components/erp/vendor/VendorProfilePage.tsx` | Direct fetch to `/api/vendor/profile` | ✅ Complete |
| AgreementManagement | `src/components/erp/agreements/AgreementManagement.tsx` | `useAgreements` | ✅ Complete |
| HandoverManagement | `src/components/erp/handover/HandoverManagement.tsx` | `useHandovers` | ✅ Complete |
| WarrantyManagement | `src/components/erp/warranty/WarrantyManagement.tsx` | `useWarranties` | ✅ Complete |
| NotificationCenter | `src/components/erp/notifications/NotificationCenter.tsx` | `useNotifications` | ✅ Complete |
| SupportTickets | `src/components/erp/support/SupportTickets.tsx` | `useSupportTickets` | ✅ Complete |
| DigitalSignatureManagement | `src/components/erp/legal/DigitalSignatureManagement.tsx` | `useSignatures` | ✅ Complete |
| CommissionsPage | `src/components/erp/finance-manager/CommissionsPage.tsx` | Direct fetch to `/api/commissions` | ✅ Complete |
| CollectionsPage | `src/components/erp/finance-manager/CollectionsPage.tsx` | `useOverdueAccounts`, `useCollectionSummary` | ✅ Complete |
| KYCManagement | `src/components/erp/kyc/KYCManagement.tsx` | `useKYCTasks` | ✅ Complete |
| CancellationsManagement | `src/components/erp/cancellations/CancellationsManagement.tsx` | `useCancellations` | ✅ Complete |
| BillingManagement | `src/components/erp/super-admin/BillingManagement.tsx` | `useBillingInvoices`, `useBillingPayments` | ✅ Complete |

### Components Still Using Mock Data (Need Migration)

| Component | File Path | Available Hooks | Issue |
|-----------|-----------|-----------------|-------|
| **SalesExecutivePortal** | `src/components/erp/sales/SalesExecutivePortal.tsx` | `useLeads`, `useBookings`, `useDashboardStats` | Imports hooks but uses mock data directly |
| **TeamLeaderPortal** | `src/components/erp/sales/TeamLeaderPortal.tsx` | `useLeads`, `useBookings`, `useDashboardStats` | Imports hooks but uses mock data directly |
| **TelecallerPortal** | `src/components/erp/sales/TelecallerPortal.tsx` | `useLeads`, `useDashboardStats` | Imports hooks but uses mock data directly |
| **SalesManagerPortal** | `src/components/erp/sales/SalesManagerPortal.tsx` | `useLeads`, `useBookings`, `useDashboardStats` | Likely similar pattern |
| MyLeadsPage | `src/components/erp/sales-executive/MyLeadsPage.tsx` | `useLeads` | Uses conditional `useRealData` flag |

### Components Using API Hooks (with mock data fallback)

| Component | Hook Used | Status |
|-----------|-----------|--------|
| FraudDetection | `useFraudAlerts` | ✅ Using real data |
| ChannelPartnerPortal | `useChannelPartners`, `useCommissions` | ✅ Using real data |
| CustomerPortal | `useCustomers`, `useCustomerBookings`, `useCustomerPayments` | ✅ Using real data |
| LegalManagerPortal | `useAgreements`, `useKYCTasks` | ✅ Using real data |
| AgreementsPage (legal-manager) | `useAgreements` | ✅ Using real data |
| SubscriptionManagement | `useSubscriptions` | ✅ Using real data |
| CollectionsPage | `useOverdueAccounts`, `useCollectionSummary` | ✅ Using real data |
| CommissionsPage | Direct fetch to `/api/commissions` | ✅ Using real data |

### Dashboard Components Using Real API

| Component | Hooks Used |
|-----------|------------|
| AnalyticsDashboard | `useDashboardStats`, `useSalesReport` |
| AdvancedAnalyticsDashboard | `useDashboardStats`, `useSalesReport`, `useRevenueReport` |
| MonitoringDashboard | `useDashboard`, `useWebSocket`, `useNotifications` |
| SuperAdminDashboard | `usePlatformStats`, `usePlatformTenants`, `usePlatformAnalytics`, `useBillingInvoices` |
| BIDashboard | `useDashboardStats`, `useRevenueReport`, `useSalesReport`, `useAgingReport` |
| UsageAnalytics | `useUsageStats` |
| BillingManagement | `useBillingInvoices`, `useBillingPayments` |

### New Platform Hooks Added

| Hook | Endpoint |
|------|----------|
| `usePlatformStats` | `/api/platform/stats` |
| `usePlatformTenants` | `/api/platform/tenants` |
| `usePlatformAnalytics` | `/api/platform/analytics` |

### New APIs Created

| API Endpoint | Purpose |
|--------------|---------|
| `/api/audit/logs` | Audit trail with filtering and pagination |
| `/api/marketing/campaigns` | Marketing campaign management |
| `/api/tasks/stats` | Task statistics by status |

### New Hooks Added

| Hook | Endpoint |
|------|----------|
| `useMarketingCampaigns` | `/api/marketing/campaigns` |
| `useAuditLogs` | `/api/audit/logs` |
| `useTaskStats` | `/api/tasks/stats` |
| `useReport` | `/api/reports/[type]` |

### Components Using New APIs

| Component | API Hook Used |
|-----------|---------------|
| AuditManagement | `useAuditLogs` |
| CommunicationManagement | `useMarketingCampaigns` |

### Migration Summary

| Category | Components Migrated | Key Hooks |
|----------|---------------------|-----------|
| Customer Portal | 5 | `useSupportTickets`, Direct API |
| Vendor Portal | 3 | Direct API |
| Core ERP | 3 | `useAgreements`, `useHandovers`, `useWarranties` |
| Legal/KYC | 2 | `useSignatures`, `useKYCTasks` |
| Finance | 3 | `useCommissions`, `useOverdueAccounts`, `useBillingInvoices` |
| Admin | 2 | `usePlatformStats`, `useAuditLogs` |
| Communication | 1 | `useMarketingCampaigns` |
| Dashboards | 5 | Various analytics hooks |
| **Total** | **24+** | **30+ hooks** |

---

## Target State - API Endpoints

### Customer APIs

| Component | Target API Endpoint | Method |
|-----------|---------------------|--------|
| MyPaymentsPage | `/api/payments` | GET |
| MyProfilePage | `/api/customers/[id]` | GET |
| MyDocumentsPage | `/api/documents` | GET |
| MyBookingPage | `/api/bookings/[id]` | GET |
| CustomerSupportPage | `/api/support/tickets` | GET |

### Vendor APIs

| Component | Target API Endpoint | Method |
|-----------|---------------------|--------|
| VendorInvoicesPage | `/api/vendor/invoices` | GET |
| PurchaseOrdersPage | `/api/vendor/orders` | GET |
| VendorProfilePage | `/api/vendor/profile` | GET |

### ERP Core APIs

| Component | Target API Endpoint | Method |
|-----------|---------------------|--------|
| AgreementManagement | `/api/agreements` | GET, POST |
| HandoverManagement | `/api/handovers` | GET |
| WarrantyManagement | `/api/warranties` | GET |
| SupportTickets | `/api/support/tickets` | GET |
| NotificationCenter | `/api/notifications` | GET |

### Analytics & Monitoring APIs

| Component | Target API Endpoint | Method |
|-----------|---------------------|--------|
| AdvancedAnalyticsDashboard | `/api/analytics` | GET |
| MonitoringDashboard | `/api/monitoring` | GET |

### Role Portal APIs

| Portal | Target API Endpoints |
|--------|---------------------|
| LegalManagerPortal | `/api/legal/agreements`, `/api/legal/kyc`, `/api/legal/compliance` |
| FinanceManagerPortal | `/api/finance/approvals`, `/api/finance/overdue` |
| AccountantPortal | `/api/finance/invoices`, `/api/finance/payments` |
| ConstructionManagerPortal | `/api/construction/projects`, `/api/construction/milestones` |
| MarketingManagerPortal | `/api/marketing/campaigns`, `/api/marketing/leads` |

---

## Migration Steps

### Step 1: Identify Component Data Requirements

For each component, identify:
1. What data fields are needed
2. What filters/sort options are needed
3. What mutations are needed (create, update, delete)

### Step 2: Check Existing API Endpoints

Review existing APIs in `src/app/api/`:
- `/api/customers`
- `/api/payments`
- `/api/bookings`
- `/api/documents`
- `/api/notifications`
- `/api/support/tickets`
- `/api/agreements`
- `/api/handovers`
- `/api/warranties`

### Step 3: Create Missing API Endpoints

If an API doesn't exist, create it following the pattern:

```typescript
// src/app/api/[resource]/route.ts
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  // Add filters from searchParams
  
  const data = await db.resource.findMany({
    where: { /* filters */ },
    include: { /* relations */ }
  });
  
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const body = await request.json();
  
  const data = await db.resource.create({
    data: body
  });
  
  return NextResponse.json(data, { status: 201 });
}
```

### Step 4: Create API Client Functions

Create reusable fetch functions in `src/lib/api/`:

```typescript
// src/lib/api/customer.ts
export async function getPayments(customerId: string) {
  const response = await fetch(`/api/payments?customerId=${customerId}`);
  if (!response.ok) throw new Error('Failed to fetch payments');
  return response.json();
}

export async function getProfile(customerId: string) {
  const response = await fetch(`/api/customers/${customerId}`);
  if (!response.ok) throw new Error('Failed to fetch profile');
  return response.json();
}
```

### Step 5: Update Components to Use Real APIs

Replace mock data with API calls:

```typescript
// Before (Mock)
const [payments] = useState<Payment[]>(mockPayments);

// After (Real API)
const [payments, setPayments] = useState<Payment[]>([]);
const [loading, setLoading] = useState(true);

useEffect(() => {
  async function fetchPayments() {
    try {
      const data = await getPayments(customerId);
      setPayments(data);
    } catch (error) {
      console.error('Failed to fetch payments:', error);
    } finally {
      setLoading(false);
    }
  }
  fetchPayments();
}, [customerId]);
```

---

## API Response Standards

All API responses should follow this structure:

```typescript
// Success Response
{
  "success": true,
  "data": [...],
  "pagination": {
    "total": 100,
    "page": 1,
    "limit": 20
  }
}

// Error Response
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input"
  }
}
```

---

## Priority Levels

### Phase 1 - High Priority (Customer-Facing)
1. MyPaymentsPage
2. MyProfilePage
3. MyDocumentsPage
4. MyBookingPage
5. CustomerSupportPage

### Phase 2 - High Priority (Vendor-Facing)
1. VendorInvoicesPage
2. PurchaseOrdersPage
3. VendorProfilePage

### Phase 3 - Medium Priority (Core ERP)
1. AgreementManagement
2. SupportTickets
3. NotificationCenter
4. HandoverManagement
5. WarrantyManagement

### Phase 4 - Lower Priority (Internal Portals)
1. Role-based portals (can remain as demo/dashboard views)

---

## Testing Checklist

### Infrastructure Testing (✅ Complete)
- [x] All GET endpoints return correct data structure
- [x] All POST endpoints create records correctly
- [x] All PUT/PATCH endpoints update records correctly
- [x] All DELETE endpoints remove records correctly
- [x] Authentication is required for all endpoints
- [x] Authorization checks role-based access
- [x] Error handling returns appropriate status codes

### Component Migration Testing (In Progress)
- [ ] SalesExecutivePortal uses hooks instead of mock data
- [ ] TeamLeaderPortal uses hooks instead of mock data
- [ ] TelecallerPortal uses hooks instead of mock data
- [ ] SalesManagerPortal uses hooks instead of mock data
- [ ] Loading states shown in UI during API calls
- [ ] Error states shown in UI on API failures
- [ ] Visual regression testing for migrated components

---

## Migration Pattern Guide

### Step 1: Identify Mock Data Usage
```typescript
// Look for these patterns:
const mockData = [...]; // Large data arrays
const [useRealData, setUseRealData] = useState(false);
const data = useRealData ? apiData : mockData;
```

### Step 2: Import Required Hooks
```typescript
// Add to imports:
import { useLeads, useBookings, useDashboardStats } from '@/hooks/use-erp-api';
```

### Step 3: Replace Mock Data with Hooks
```typescript
// Before:
const mockLeads = [...];
const leads = useRealData ? localLeads : mockLeads;

// After:
const { data: leadsData, isLoading, error } = useLeads({ limit: 50 });
const leads = leadsData?.leads || [];
```

### Step 4: Update Component Logic
```typescript
// Remove:
const [useRealData, setUseRealData] = useState(false);
React.useEffect(() => {
  if (leadsData) setUseRealData(true);
}, [leadsData]);

// Keep only real data logic:
if (isLoading) return <LoadingSkeleton />;
if (error) return <ErrorMessage error={error} />;
```

### Step 5: Clean Up Mock Data
```typescript
// Remove all mock data constants:
- const mockLeads = [...];
- const mockStats = {...};
- const mockTasks = [...];
```

---

## Files to Modify

### Components Needing Migration
- `src/components/erp/sales/SalesExecutivePortal.tsx`
- `src/components/erp/sales/TeamLeaderPortal.tsx`
- `src/components/erp/sales/TelecallerPortal.tsx`
- `src/components/erp/sales/SalesManagerPortal.tsx`
- `src/components/erp/sales-executive/MyLeadsPage.tsx`
- Additional portal components as identified

### No New Files Required
All necessary hooks and API routes already exist in:
- `src/hooks/use-erp-api.ts` (35+ hooks)
- `src/app/api/` (100+ routes)

---

## Migration Notes

### Current Architecture
1. **Hooks**: All API hooks are in `src/hooks/use-erp-api.ts` - comprehensive and ready to use
2. **API Routes**: All endpoints implemented in `src/app/api/` with proper error handling
3. **Mock Data**: Currently used as primary source in sales portals, fallback in others
4. **Feature Flags**: Mock data can be disabled via `useRealData` flag in some components

### Migration Priorities
1. **Sales Portals First**: High visibility, high impact on user experience
2. **Maintain Demo Mode**: Keep mock data available for development/demo via feature flags
3. **Incremental Migration**: Migrate one component at a time, test thoroughly

### Technical Considerations
1. **Loading States**: All migrated components must show loading skeletons
2. **Error Handling**: Proper error boundaries and user-friendly error messages
3. **Data Transformation**: Some API responses may need transformation to match UI expectations
4. **Real-time Updates**: Consider WebSocket integration for live data where appropriate

### Quality Assurance
1. **Visual Regression**: Ensure UI matches design after migration
2. **Performance**: Monitor API response times and optimize if needed
3. **Accessibility**: Ensure loading/error states are accessible
4. **Cross-browser**: Test on multiple browsers after migration

---

## Remaining Migration Work

### Priority 1: Sales Portals (High Impact)

The following components have hooks available but still use mock data as primary source:

| Component | Current Issue | Required Fix |
|-----------|---------------|--------------|
| **SalesExecutivePortal** | Uses mock data for leads, stats, tasks | Replace mock data with `useLeads`, `useBookings`, `useDashboardStats` hooks |
| **TeamLeaderPortal** | Uses mock data for executives, leads, notifications | Replace mock data with appropriate hooks |
| **TelecallerPortal** | Uses mock data for call queue, appointments | Replace mock data with `useLeads` and task hooks |
| **SalesManagerPortal** | Uses mock data for team management | Replace mock data with user and lead hooks |

### Migration Pattern for Sales Portals

```typescript
// BEFORE (Current - using mock data)
const mockLeads = [...]; // extensive mock data
const leads = useRealData ? localLeads : mockLeads;

// AFTER (Target - using API hooks)
import { useLeads, useDashboardStats } from '@/hooks/use-erp-api';

const { data: leadsData, isLoading } = useLeads({ limit: 50 });
const { data: dashboardStats } = useDashboardStats();

const leads = leadsData?.leads || [];
const stats = dashboardStats || {};
```

### Priority 2: Other Portal Components

- SalesExecutivePortal components (MyLeadsPage, SiteVisitsPage, MyBookingsPage)
- Finance portal components
- Construction portal components

### Testing Strategy

1. **Component by Component**: Migrate one portal at a time
2. **Visual Regression**: Ensure UI matches design after migration
3. **API Integration**: Verify all hooks return expected data
4. **Error Handling**: Add proper loading/error states
5. **Rollback Plan**: Keep mock data available via feature flag

---

## Migration Progress Summary

### Infrastructure: ✅ 100% Complete
- All API routes implemented
- All hooks created and tested
- Database schemas aligned

### Component Migration: 🔄 85% Complete
- Customer/Vendor/ERP: ✅ 100%
- Admin/Dashboards: ✅ 100%
- Sales Portals: 🔄 0% (Need to migrate from mock to hooks)
- Other Portals: ✅ 90%

### Remaining Effort: ~4-6 hours
- SalesExecutivePortal: ~2 hours
- TeamLeaderPortal: ~1.5 hours  
- TelecallerPortal: ~1 hour
- SalesManagerPortal: ~1 hour
- Testing & fixes: ~30 minutes

### API Endpoints Created

| Category | Endpoints |
|----------|-----------|
| Admin & Auth | `/api/admin/*`, `/api/v1/auth/*` |
| Billing | `/api/admin/billing/*` |
| Customers | `/api/customers`, `/api/customers/[id]` |
| Payments | `/api/payments`, `/api/payments/[id]` |
| Bookings | `/api/bookings`, `/api/bookings/[id]` |
| Leads | `/api/leads`, `/api/leads/[id]` |
| Agreements | `/api/agreements`, `/api/agreements/[id]` |
| Signatures | `/api/signatures`, `/api/signatures/[id]` |
| Warranties | `/api/warranties`, `/api/warranties/[id]` |
| Support | `/api/support-tickets`, `/api/support-tickets/[id]` |
| Notifications | `/api/notifications` |
| Construction | `/api/construction/*` |
| Audit | `/api/audit/logs` |
| Marketing | `/api/marketing/campaigns` |
| Tasks | `/api/tasks`, `/api/tasks/stats` |
| Platform | `/api/platform/*` |
| Reports | `/api/reports/[type]` |
| WhatsApp | `/api/whatsapp/*` |
| **Total** | **108 API routes** |

### Build Status: ✅ Passing

**Infrastructure Status**: ✅ Complete
- All API routes implemented (108 routes)
- All hooks created and tested (35+ hooks)
- Database schemas aligned

**Component Migration Status**: 🔄 In Progress
- 85% of components fully migrated to use API hooks
- 15% (Sales Portals) still need migration from mock data to hooks
- Mock data remains available for demo/development modes via feature flags

**Next Steps**: 
1. Migrate SalesExecutivePortal to use `useLeads`, `useBookings`, `useDashboardStats`
2. Migrate TeamLeaderPortal to use appropriate hooks
3. Migrate TelecallerPortal to use `useLeads` and task hooks
4. Update documentation once all portals are migrated
