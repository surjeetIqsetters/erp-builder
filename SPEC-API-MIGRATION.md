# API Migration Specification

## Table of Contents
1. [API Client Patterns](#api-client-patterns)
2. [Component Integration Patterns](#component-integration-patterns)
3. [Error Handling Standards](#error-handling-standards)
4. [Type Definitions](#type-definitions)

---

## API Client Patterns

### File: `src/lib/api/client.ts`

```typescript
/**
 * Base API client with authentication and error handling
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean>;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, headers = {}, params } = options;

    // Build URL with query params
    let url = `${this.baseUrl}${endpoint}`;
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, String(value));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }

    // Prepare headers
    const requestHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers,
    };

    // Add auth token if available
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    if (token) {
      requestHeaders['Authorization'] = `Bearer ${token}`;
    }

    // Make request
    const response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : undefined,
    });

    // Handle response
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'An error occurred' }));
      throw new ApiError(response.status, error.message, error.code);
    }

    return response.json();
  }

  get<T>(endpoint: string, params?: Record<string, string | number | boolean>): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET', params });
  }

  post<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: 'POST', body });
  }

  put<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: 'PUT', body });
  }

  patch<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: 'PATCH', body });
  }

  delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const apiClient = new ApiClient();
```

---

## Component Integration Patterns

### Pattern 1: Simple Data Fetch

```typescript
// src/components/erp/customer/MyPaymentsPage.tsx

'use client';

import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api/client';

interface Payment {
  id: string;
  amount: number;
  status: string;
  // ... other fields
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  pagination?: {
    total: number;
    page: number;
    limit: number;
  };
}

export default function MyPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPayments() {
      try {
        setLoading(true);
        const response = await apiClient.get<ApiResponse<Payment[]>>('/payments');
        if (response.success) {
          setPayments(response.data);
        } else {
          setError('Failed to load payments');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    }

    fetchPayments();
  }, []);

  if (loading) {
    return <Skeleton />;
  }

  if (error) {
    return <ErrorDisplay message={error} onRetry={() => {}} />;
  }

  return (
    // ... component JSX
  );
}
```

### Pattern 2: With Search/Filter

```typescript
// src/components/erp/vendor/VendorInvoicesPage.tsx

'use client';

import { useState, useEffect, useCallback } from 'react';
import { useDebounce } from '@/hooks/useDebounce';
import { apiClient } from '@/lib/api/client';

export default function VendorInvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  
  const debouncedSearch = useDebounce(searchTerm, 300);

  const fetchInvoices = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = {};
      
      if (debouncedSearch) {
        params.search = debouncedSearch;
      }
      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }

      const response = await apiClient.get<ApiResponse<Invoice[]>>('/vendor/invoices', params);
      if (response.success) {
        setInvoices(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch invoices:', error);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  // ... render
}
```

### Pattern 3: With Mutations

```typescript
// src/components/erp/agreements/AgreementManagement.tsx

'use client';

import { useState } from 'react';
import { apiClient } from '@/lib/api/client';
import { useToast } from '@/components/ui/use-toast';

export default function AgreementManagement() {
  const [agreements, setAgreements] = useState<Agreement[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleCreateAgreement = async (data: AgreementInput) => {
    try {
      setIsSubmitting(true);
      const response = await apiClient.post<ApiResponse<Agreement>>('/agreements', data);
      
      if (response.success) {
        setAgreements(prev => [...prev, response.data]);
        toast({
          title: 'Success',
          description: 'Agreement created successfully',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to create agreement',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      const response = await apiClient.patch<ApiResponse<Agreement>>(`/agreements/${id}`, { status });
      
      if (response.success) {
        setAgreements(prev =>
          prev.map(a => a.id === id ? response.data : a)
        );
      }
    } catch (error) {
      console.error('Failed to update agreement:', error);
    }
  };

  // ... render
}
```

### Pattern 4: With Optimistic Updates

```typescript
// src/components/erp/support/SupportTickets.tsx

'use client';

import { useState } from 'react';
import { apiClient } from '@/lib/api/client';

export default function SupportTickets() {
  const [tickets, setTickets] = useState<Ticket[]>([]);

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    // Optimistic update
    const previousTickets = [...tickets];
    setTickets(prev =>
      prev.map(t => t.id === ticketId ? { ...t, status: newStatus } : t)
    );

    try {
      await apiClient.patch(`/support/tickets/${ticketId}`, { status: newStatus });
    } catch (error) {
      // Rollback on error
      setTickets(previousTickets);
      console.error('Failed to update ticket:', error);
    }
  };

  // ... render
}
```

---

## Error Handling Standards

### Error Boundary Component

```typescript
// src/components/ui/ApiErrorBoundary.tsx

'use client';

import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ApiErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('API Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="p-4 border border-red-200 rounded-lg bg-red-50">
          <h3 className="font-semibold text-red-800">Something went wrong</h3>
          <p className="text-sm text-red-600">{this.state.error?.message}</p>
          <button
            onClick={() => this.setState({ hasError: false })}
            className="mt-2 px-4 py-2 bg-red-600 text-white rounded"
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
```

### Error Display Component

```typescript
// src/components/ui/ErrorDisplay.tsx

interface ErrorDisplayProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorDisplay({ message, onRetry }: ErrorDisplayProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8">
      <div className="text-red-500 mb-4">
        <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <p className="text-gray-600 mb-4">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90"
        >
          Try Again
        </button>
      )}
    </div>
  );
}
```

### Loading Skeleton Component

```typescript
// src/components/ui/Skeleton.tsx

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center space-x-4 animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
          <div className="h-4 bg-gray-200 rounded w-1/6"></div>
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border animate-pulse">
      <div className="h-4 bg-gray-200 rounded w-1/3 mb-4"></div>
      <div className="h-8 bg-gray-200 rounded w-1/2"></div>
    </div>
  );
}
```

---

## Type Definitions

### File: `src/types/api.ts`

```typescript
// Base response types
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T> {
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string[]>;
}

// Entity types
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  // ... other fields
}

export interface Payment {
  id: string;
  customerId: string;
  amount: number;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  dueDate: string;
  paidDate?: string;
  // ... other fields
}

export interface Invoice {
  id: string;
  vendorId: string;
  number: string;
  amount: number;
  status: 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE';
  dueDate: string;
  // ... other fields
}

export interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  customerId: string;
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
}

// Input types for mutations
export interface CreatePaymentInput {
  customerId: string;
  amount: number;
  method: string;
}

export interface UpdateTicketInput {
  status?: string;
  priority?: string;
  assignedTo?: string;
}
```

---

## Implementation Checklist

- [ ] Create base API client (`src/lib/api/client.ts`)
- [ ] Define TypeScript types (`src/types/api.ts`)
- [ ] Create error boundary component
- [ ] Create loading skeleton components
- [ ] Update each component following the patterns above
- [ ] Add proper TypeScript types to each component
- [ ] Add error handling to each component
- [ ] Add loading states to each component
- [ ] Test all API calls
- [ ] Verify authentication works
