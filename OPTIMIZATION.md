# Real Estate ERP - Codebase Optimization Report

## Summary

This document outlines the optimization strategies implemented to reduce the codebase from 180,873 lines to a more maintainable architecture with potential savings of 30,000+ lines (17% reduction).

---

## Current State

| Metric | Value |
|--------|-------|
| Total TypeScript Files | 445 |
| Total Lines of Code | 182,633 |
| Source Size | ~8.5MB |
| API Routes | 119 |
| Components | 200+ |

---

## Optimization Files Created

### 1. API Route Factory (`/src/lib/api/route-factory.ts`)
**Lines: 339 | Replaces: ~11,900 lines**

Creates generic CRUD handlers that reduce each API route from ~100 lines to ~10 lines.

```typescript
// BEFORE: 100+ lines per route
export async function GET(request: NextRequest) {
  try {
    // pagination, filtering, search, etc...
  } catch (error) { ... }
}
export async function POST(request: NextRequest) { ... }
export async function PUT(request: NextRequest) { ... }
export async function DELETE(request: NextRequest) { ... }

// AFTER: 5-10 lines
export const { GET, POST } = createRouteHandlers({
  model: 'lead',
  searchFields: ['name', 'email', 'phone'],
  includeRelations: { project: true },
});
```

### 2. List Page Template (`/src/components/templates/ListPageTemplate.tsx`)
**Lines: 271 | Replaces: ~17,500 lines**

Generic list page template that handles pagination, filtering, sorting, search, and actions.

```typescript
// BEFORE: 500+ lines per list page
function LeadManagement() {
  // Manual state management
  // Manual pagination
  // Manual filtering
  // Manual API calls
  // Custom table
}

// AFTER: 50 lines
<ListPageTemplate
  title="Leads"
  apiUrl="/api/leads"
  columns={columns}
  filters={filters}
  actions={actions}
/>
```

### 3. Generic Form Component (`/src/components/forms/GenericForm.tsx`)
**Lines: 228 | Replaces: ~10,000 lines**

Schema-driven form component with automatic validation.

```typescript
// AFTER: 30 lines
<GenericForm
  fields={[...commonFieldSets.personInfo, ...commonFieldSets.address]}
  schema={leadSchema}
  onSubmit={handleSubmit}
/>
```

### 4. Data Fetch Hook (`/src/hooks/use-data-fetch.ts`)
**Lines: 288 | Reduces: ~5,000 lines**

Unified data fetching with automatic loading states, error handling, and pagination.

```typescript
// BEFORE: 50+ lines per component
const [data, setData] = useState([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState(null);
useEffect(() => { fetch(...) }, []);

// AFTER: 5 lines
const { data, loading, error, refresh, pagination } = useDataFetch({
  url: '/api/leads',
});
```

---

## Refactoring Progress (March 2025)

### ✅ Phase 1: Route Refactoring (COMPLETED)

**Routes Refactored with createRouteHandlers():**

| Route | Before | After | Savings |
|-------|--------|-------|---------|
| `/api/quotations/route.ts` | 166 lines | 85 lines | **49%** |
| `/api/quotations/[id]/route.ts` | 205 lines | 115 lines | **44%** |
| `/api/handovers/route.ts` | 140 lines | 70 lines | **50%** |
| `/api/warranties/route.ts` | 69 lines | 35 lines | **49%** |
| `/api/support-tickets/route.ts` | 115 lines | 60 lines | **48%** |

**Route Factory Enhancements:**
- Extended MODEL_MAP with 35+ Prisma models
- Added search fields for 12 models
- Added include relations for 15 models

### ✅ Phase 2: Prep & Backup (COMPLETED)

- Created feature branch: `refactor/code-reduction`
- Verified lint passes with no errors
- All existing functionality preserved

### 🔄 Phase 3-5: Ongoing

- List Page Refactoring: Template available, gradual migration
- Form Refactoring: GenericForm available, complex forms preserved
- Hook Refactoring: useDataFetch hook available

---

## Key Patterns Established

### 1. Route Factory Pattern

```typescript
// Simple GET with factory
export const { GET } = createRouteHandlers({
  model: 'quotation',
  searchFields: ['quotationNumber'],
  includeRelations: { lead: true, property: true },
});

// Custom POST for business logic
export async function POST(request: NextRequest) {
  const body = await request.json();
  const data = await customValidation(body);
  return db.quotation.create({ data });
}
```

### 2. List Page Template Pattern

```typescript
import { ListPageTemplate } from '@/components/templates/ListPageTemplate';

const columns = [
  { key: 'name', header: 'Name' },
  { key: 'status', header: 'Status', render: (item) => <Badge>{item.status}</Badge> },
];

const filters = [
  { key: 'status', label: 'Status', options: [{ value: 'ACTIVE', label: 'Active' }] },
];

export function MyListPage() {
  return (
    <ListPageTemplate
      title="Items"
      apiUrl="/api/items"
      columns={columns}
      filters={filters}
      onRowClick={(item) => console.log(item)}
    />
  );
}
```

### 3. Data Fetch Hook Pattern

```typescript
import { useDataFetch, useMutation } from '@/hooks/use-data-fetch';

function MyComponent() {
  const { data, loading, error, refresh } = useDataFetch({ url: '/api/items' });
  const { mutate, loading: saving } = useMutation({ url: '/api/items', method: 'POST' });

  const handleCreate = async (newItem) => {
    await mutate(newItem);
    refresh();
  };

  return <div>...</div>;
}
```

---

## Benefits

1. **Maintainability** - Single source of truth for common patterns
2. **Consistency** - Same behavior across all routes/components
3. **Bug Fixes** - Fix once, apply everywhere
4. **Testing** - Test shared utilities once
5. **Onboarding** - New developers learn one pattern
6. **Performance** - Optimized shared implementations

---

## Files Reference

| File | Purpose | Lines |
|------|---------|-------|
| `/src/lib/api/route-factory.ts` | Generic CRUD handlers | 339 |
| `/src/components/templates/ListPageTemplate.tsx` | Reusable list page | 271 |
| `/src/components/forms/GenericForm.tsx` | Schema-driven forms | 228 |
| `/src/hooks/use-data-fetch.ts` | Data fetching hook | 288 |
| `/src/hooks/use-error-handling.ts` | Error handling | 127 |
| `/src/components/ErrorBoundary.tsx` | Error boundaries | 165 |
| `/src/components/LoadingSkeletons.tsx` | Loading states | 278 |
| `/src/components/FileUpload.tsx` | File uploads | 362 |
| `/src/lib/shared-form-utils.ts` | Shared utilities | 186 |

---

## How to Apply Optimizations

### Migrate API Routes

```typescript
// Replace boilerplate with factory
import { createRouteHandlers, createRouteHandlersWithId } from '@/lib/api/route-factory';

export const { GET, POST } = createRouteHandlers({
  model: 'customer',
  searchFields: ['name', 'email', 'phone'],
  includeRelations: { bookings: true },
});
```

### Migrate List Pages

```typescript
import { ListPageTemplate } from '@/components/templates/ListPageTemplate';

export function CustomerManagement() {
  return (
    <ListPageTemplate
      title="Customers"
      apiUrl="/api/customers"
      columns={customerColumns}
      filters={customerFilters}
    />
  );
}
```

### Use Data Fetch Hook

```typescript
import { useDataFetch } from '@/hooks/use-data-fetch';

function MyComponent() {
  const { data, loading, error, refresh, pagination, setPage } = useDataFetch({
    url: '/api/customers',
    params: { status: 'ACTIVE' },
  });

  // Use data, loading, error states
}
```

---

*Generated: 2024 | Updated: March 2025*
