# ERP Migration Status - Backend & API Integration

## Last Updated: March 23, 2026

---

## 📊 Current Status

| Metric | Count | Status |
|--------|-------|--------|
| **Total API Endpoints** | 146 | ✅ Complete |
| **API Hooks Available** | 59 | ✅ Complete |
| **Components with API Integration** | 40 | 🔄 In Progress |
| **Total ERP Components** | ~90 | 🔄 44% Integrated |
| **Migration Progress** | ~72% | 🔄 In Progress |

### Last Session Updates:
- ✅ InventoryMatrixPage - Integrated with `useInventory` hook
- ✅ WarrantyManagement - Integrated with `useWarranties` hook
- ✅ FraudDetection - Integrated with `useFraudAlerts` hook
- ✅ OffersManagement - Already uses custom `useOffers` hook
- ✅ HandoverManagement - Integrated with `useHandovers` hook
- ✅ SubscriptionManagement - Integrated with `useSubscriptions` hook
- ✅ UsageAnalytics - Integrated with `useUsageStats` hook

---

## ✅ Completed Work

### API Endpoints (146 total)

All major subsystems have working API endpoints:

| Category | Endpoints | Status |
|----------|-----------|--------|
| Admin/Billing | `/api/admin/billing/invoices`, `/api/admin/billing/payments`, `/api/admin/subscriptions`, `/api/admin/usage` | ✅ |
| Agreements | `/api/agreements`, `/api/agreements/[id]` | ✅ |
| Bookings | `/api/bookings`, `/api/bookings/[id]` | ✅ |
| Cancellations | `/api/cancellations` | ✅ |
| Channel Partners | `/api/channel-partners` | ✅ |
| Communications | `/api/whatsapp/*` (6 endpoints) | ✅ |
| Compliance | `/api/compliance` | ✅ |
| Construction | `/api/construction/*` | ✅ |
| Customers | `/api/customers`, `/api/customers/[id]` | ✅ |
| Dashboard | `/api/dashboard` | ✅ |
| Documents | `/api/documents`, `/api/documents/[id]` | ✅ |
| Finance | `/api/finance/overdue`, `/api/finance/stats`, etc. | ✅ |
| Fraud | `/api/fraud` | ✅ |
| Handovers | `/api/handovers` | ✅ |
| Inventory | `/api/inventory` | ✅ |
| KYC | `/api/kyc` | ✅ |
| Leads | `/api/leads`, `/api/leads/[id]` | ✅ |
| Notifications | `/api/notifications` | ✅ |
| Offers | `/api/offers/*` | ✅ |
| Payments | `/api/payments/*` | ✅ |
| Projects | `/api/projects`, `/api/projects/[id]` | ✅ |
| Reports | `/api/reports/sales`, `/api/reports/revenue`, `/api/reports/dashboard`, etc. | ✅ |
| Signatures | `/api/signatures`, `/api/signatures/[id]` | ✅ |
| Support Tickets | `/api/support-tickets`, `/api/support-tickets/[id]` | ✅ |
| Tasks | `/api/tasks`, `/api/tasks/[id]` | ✅ |
| Vendors | `/api/vendor/*` | ✅ |
| Warranties | `/api/warranties`, `/api/warranties/[id]` | ✅ |
| Workflows | `/api/workflows` | ✅ |

### API Hooks (59 total)

All hooks are defined in `/src/hooks/use-erp-api.ts`:

```typescript
// Core Data Hooks
useCustomers, useCustomer, useCustomerPayments, useCustomerDocuments, useCustomerBookings
usePayments, usePayment, useCreatePayment
useBookings, useBooking
useLeads, useLead, useCreateLead, useUpdateLead

// Finance Hooks
useFinanceStats, useOverdueAccounts, useCollectionSummary
useBillingInvoices, useBillingPayments

// Legal/Compliance Hooks
useAgreements, useKYCTasks, useCompliance
useSignatures, useSignature, useCreateSignature

// Construction Hooks
useConstructionProjects, useConstructionMaterials, useConstructionMilestones

// Support Hooks
useSupportTickets, useSupportTicket, useTicketComments
useCreateTicketComment, useCreateSupportTicket, useUpdateSupportTicket

// Vendor Hooks
useVendorProfile, useVendorInvoices, useVendorPurchaseOrders

// Reports Hooks
useDashboardStats, useSalesReport, useRevenueReport, useAgingReport

// Admin Hooks
useSubscriptions, useUsageStats

// Inventory Hooks
useInventory, useCreateProperty

// Task Hooks
useTasks, useCreateTask, useUpdateTask

// Other Subsystem Hooks
useWarranties, useCancellations, useHandovers, useFraudAlerts

// Utility Hooks
useDataFetch, useMutation, useWebSocket, useDashboard, useNotifications
useMarkNotificationRead, useProjects
```

### Components Integrated (40 total)

| Module | Components |
|--------|------------|
| **Analytics (4)** | AnalyticsDashboard, AdvancedAnalyticsDashboard, SalesAnalytics, LeadAnalytics |
| **Finance (4)** | FinanceManagerPortal, AccountantPortal, CollectionsPage, CollectionsExecutivePortal |
| **Sales (5)** | SalesManagerPortal, SalesExecutivePortal, SalesTeamMonitor, TeamLeaderPortal, TelecallerPortal |
| **Legal (5)** | LegalManagerPortal, LegalExecutivePortal, ComplianceOfficerPortal, AgreementsPage, DocumentsPage |
| **Customer (4)** | MyProfilePage, CustomerSupportPage, MyBookingPage, MyDocumentsPage |
| **Vendor (3)** | VendorInvoicesPage, PurchaseOrdersPage, VendorProfilePage |
| **Construction (2)** | ConstructionManagerPortal, SiteEngineerPortal |
| **Support (2)** | SupportExecutivePortal, SupportLeadPortal |
| **Communication (1)** | WhatsAppIntegration |
| **Channel Partner (1)** | ChannelPartnerPortal |
| **KYC (1)** | KYCManagement |
| **Monitoring (2)** | MonitoringDashboard, SalesTeamMonitor |
| **Portal (1)** | CustomerPortal |
| **Inventory (1)** | InventoryMatrixPage |
| **Fraud (1)** | FraudDetection |
| **Warranty (1)** | WarrantyManagement |
| **Handover (1)** | HandoverManagement |
| **Super-Admin (2)** | SubscriptionManagement, UsageAnalytics |

---

## 🔄 Remaining Work

### Components Needing API Integration (~50 components)

| Category | Components | Priority |
|----------|------------|----------|
| **Admin** | AdminModule | High |
| **Audit** | AuditManagement | Medium |
| **Bookings** | BookingsManagement | High |
| **Dashboards** | ChannelPartnerDashboard, CustomerDashboard, VendorDashboard | Medium |
| **Docs** | DocumentUpload, DocumentViewer | Low |
| **Gantt** | GanttChart | Low |
| **Integrations** | IntegrationHub | Low |
| **Marketing** | MarketingManagerPortal, CampaignManagement | Medium |
| **Payments** | PaymentGatewayManagement | High |
| **Post-Sales** | PostSalesPortal | Medium |
| **Pricing** | AdvancedPricingLogic | Medium |
| **Property-Inventory** | PropertyInventoryDashboard | High |
| **RBAC** | RoleManagement | Low |
| **Reports** | CustomReportBuilder | Medium |
| **Roles** | RolePermissions | Low |
| **Search** | SearchResults | Low |
| **Super-Admin** | BillingManagement | High |
| **Vendors** | VendorManagement | Medium |

---

## 📁 Project Structure

```
/Users/apple/Documents/erp/
├── src/
│   ├── app/
│   │   └── api/           # API endpoints (146 routes)
│   │       ├── admin/     # Admin APIs (billing, subscriptions, usage)
│   │       ├── agreements/
│   │       ├── bookings/
│   │       ├── cancellations/
│   │       ├── compliance/
│   │       ├── construction/
│   │       ├── customers/
│   │       ├── dashboard/
│   │       ├── documents/
│   │       ├── finance/   # overdue, stats
│   │       ├── fraud/
│   │       ├── handovers/
│   │       ├── inventory/
│   │       ├── kyc/
│   │       ├── leads/
│   │       ├── notifications/
│   │       ├── offers/
│   │       ├── payments/
│   │       ├── projects/
│   │       ├── properties/
│   │       ├── reports/   # sales, revenue, dashboard, aging
│   │       ├── signatures/
│   │       ├── support-tickets/
│   │       ├── tasks/
│   │       ├── vendor/
│   │       ├── warranties/
│   │       ├── whatsapp/
│   │       ├── workflows/
│   │       └── ws/        # WebSocket
│   ├── components/
│   │   └── erp/           # ERP components (~90 total)
│   │       ├── analytics/
│   │       ├── channel-partner/
│   │       ├── communication/
│   │       ├── construction/
│   │       ├── customer/
│   │       ├── finance/
│   │       ├── legal/
│   │       ├── monitoring/
│   │       ├── portals/
│   │       ├── sales/
│   │       ├── support/
│   │       └── vendor/
│   ├── hooks/
│   │   └── use-erp-api.ts # All API hooks (59 hooks)
│   └── services/
│       └── report.service.ts
└── prisma/
    └── schema.prisma
```

---

## 🛠️ Patterns to Follow

### Creating New API Endpoint

```typescript
// src/app/api/[module]/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    
    // Fetch data logic
    
    return NextResponse.json({
      success: true,
      data: { items, pagination: { page, limit, total, totalPages } },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to fetch' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    // Create logic
    return NextResponse.json({ success: true, data: newItem });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to create' },
      { status: 500 }
    );
  }
}
```

### Creating New Hook

```typescript
// Add to src/hooks/use-erp-api.ts

export interface MyItem {
  id: string;
  name: string;
  // ... other fields
}

export function useMyItems(params?: { page?: number; limit?: number }) {
  return useDataFetch<{
    items: MyItem[];
    pagination: unknown;
  }>({
    endpoint: '/my-items',
    params,
  });
}

export function useCreateMyItem() {
  return useMutation<MyItem, Partial<MyItem>>({
    endpoint: '/my-items',
    method: 'POST',
  });
}
```

### Updating Component to Use API

```typescript
// Before: Using mock data
const [data, setData] = useState(mockData);

// After: Using API hook
import { useMyItems } from '@/hooks/use-erp-api';

export function MyComponent() {
  const { data: apiData, isLoading, error, refetch } = useMyItems({ limit: 50 });
  const [items, setItems] = useState(mockData); // Keep mock as fallback

  // Update when API loads
  useEffect(() => {
    if (apiData?.items) {
      setItems(apiData.items);
    }
  }, [apiData]);

  if (isLoading && !items.length) {
    return <Loader2 className="animate-spin" />;
  }

  // Render with items...
}
```

---

## 🐛 Known Issues

1. **Prisma Schema**: Some fields referenced in `report.service.ts` don't exist in schema:
   - `agreementValue` in Booking model
   - `leadSource`, `propertyType` in Booking model

2. **Type Mismatches**: Some component types don't match API response types

3. **WebSocket**: Uses SSE (Server-Sent Events) instead of true WebSocket for compatibility

---

## 🚀 Next Steps

1. **High Priority** - Integrate remaining critical components:
   - BookingsManagement
   - InventoryDashboard
   - OffersManagement
   - PaymentGatewayManagement
   - PropertyInventoryDashboard

2. **Medium Priority** - Complete remaining modules:
   - FraudDetection with useFraudAlerts hook
   - HandoverManagement with useHandovers hook
   - WarrantyManagement with useWarranties hook
   - TaskManagement with useTasks hook

3. **Low Priority** - Specialized components:
   - CustomReportBuilder
   - GanttChart
   - SearchResults
   - RoleManagement

4. **Testing**:
   - Test all API endpoints
   - Verify hook data types match component expectations
   - Add error boundary handling

---

## 📝 Quick Reference

### Run Development Server
```bash
cd /Users/apple/Documents/erp
npm run dev
```

### Check API Status
```bash
# Count API endpoints
find src/app/api -name "route.ts" | wc -l

# Count hooks
grep -c "^export function use" src/hooks/use-erp-api.ts

# Find components using APIs
grep -rln "use.*erp-api" src/components/erp/ --include="*.tsx" | wc -l
```

### Find Components Still Using Mock Data
```bash
for dir in src/components/erp/*/; do
  dirname=$(basename "$dir")
  if ! grep -rln "use.*erp-api\|from.*use-erp-api" "$dir" --include="*.tsx" > /dev/null 2>&1; then
    echo "  - $dirname"
  fi
done
```

---

## 📞 Contact

For questions about this migration, refer to:
- API hooks: `/src/hooks/use-erp-api.ts`
- API endpoints: `/src/app/api/`
- Components: `/src/components/erp/`
