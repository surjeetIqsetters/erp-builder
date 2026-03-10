/**
 * ============================================
// CUSTOM REACT HOOKS
 * ============================================
 * 
 * Purpose: Reusable hooks for data fetching and state management
 * 
 * Features:
 * - Data fetching with React Query patterns
 * - Pagination support
 * - Filtering and sorting
 * - Optimistic updates
 * - Error handling
 * 
 * @module hooks/use-data-hooks
 */

import { useState, useEffect, useCallback, useMemo } from 'react';

// ============================================
// TYPES
// ============================================

interface PaginationState {
  page: number;
  limit: number;
}

interface SortState {
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

interface FetchState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

interface PaginatedFetchState<T> extends FetchState<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// ============================================
// USE FETCH HOOK
// ============================================

/**
 * Generic data fetching hook
 */
export function useFetch<T>(
  fetchFn: () => Promise<{ success: boolean; data: T; message?: string }>,
  deps: unknown[] = []
): FetchState<T> {
  const [state, setState] = useState<FetchState<T>>({
    data: null,
    loading: true,
    error: null,
  });

  const fetchData = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const result = await fetchFn();
      
      if (result.success) {
        setState({ data: result.data, loading: false, error: null });
      } else {
        setState({ data: null, loading: false, error: result.message || 'An error occurred' });
      }
    } catch (err) {
      setState({
        data: null,
        loading: false,
        error: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  }, [fetchFn]);

  useEffect(() => {
    let isMounted = true;
    
    const doFetch = async () => {
      setState(prev => ({ ...prev, loading: true, error: null }));
      
      try {
        const result = await fetchFn();
        
        if (isMounted) {
          if (result.success) {
            setState({ data: result.data, loading: false, error: null });
          } else {
            setState({ data: null, loading: false, error: result.message || 'An error occurred' });
          }
        }
      } catch (err) {
        if (isMounted) {
          setState({
            data: null,
            loading: false,
            error: err instanceof Error ? err.message : 'An error occurred',
          });
        }
      }
    };

    doFetch();
    
    return () => {
      isMounted = false;
    };
  }, deps);

  return { ...state, refetch: fetchData } as FetchState<T> & { refetch: () => void };
}

// ============================================
// USE PAGINATED DATA HOOK
// ============================================

/**
 * Hook for paginated data fetching
 */
export function usePaginatedData<T, F = Record<string, unknown>>(
  fetchFn: (page: number, limit: number, filter?: F) => Promise<{
    success: boolean;
    data: T[];
    pagination: { total: number; totalPages: number };
  }>,
  initialLimit: number = 20
) {
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    limit: initialLimit,
  });
  const [filter, setFilter] = useState<F | undefined>(undefined);
  const [state, setState] = useState<PaginatedFetchState<T>>({
    data: [],
    loading: true,
    error: null,
    pagination: {
      page: 1,
      limit: initialLimit,
      total: 0,
      totalPages: 0,
      hasNext: false,
      hasPrev: false,
    },
  });

  const fetchData = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true }));
    
    try {
      const result = await fetchFn(pagination.page, pagination.limit, filter);
      
      if (result.success) {
        setState({
          data: result.data,
          loading: false,
          error: null,
          pagination: {
            ...pagination,
            total: result.pagination.total,
            totalPages: result.pagination.totalPages,
            hasNext: pagination.page < result.pagination.totalPages,
            hasPrev: pagination.page > 1,
          },
        });
      }
    } catch (err) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : 'An error occurred',
      }));
    }
  }, [fetchFn, pagination, filter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const setPage = useCallback((page: number) => {
    setPagination(prev => ({ ...prev, page }));
  }, []);

  const setLimit = useCallback((limit: number) => {
    setPagination(prev => ({ ...prev, limit, page: 1 }));
  }, []);

  const setFilterAndReset = useCallback((newFilter: F | undefined) => {
    setFilter(newFilter);
    setPagination(prev => ({ ...prev, page: 1 }));
  }, []);

  const nextPage = useCallback(() => {
    if (state.pagination.hasNext) {
      setPage(pagination.page + 1);
    }
  }, [state.pagination.hasNext, pagination.page, setPage]);

  const prevPage = useCallback(() => {
    if (state.pagination.hasPrev) {
      setPage(pagination.page - 1);
    }
  }, [state.pagination.hasPrev, pagination.page, setPage]);

  return {
    ...state,
    pagination: state.pagination,
    setPage,
    setLimit,
    setFilter: setFilterAndReset,
    nextPage,
    prevPage,
    refetch: fetchData,
  };
}

// ============================================
// USE LEADS HOOK
// ============================================

interface LeadFilter {
  status?: string;
  stage?: string;
  priority?: string;
  source?: string;
  projectId?: string;
  assignedToId?: string;
  search?: string;
}

/**
 * Hook for leads data management
 */
export function useLeads(initialFilter?: LeadFilter) {
  const fetchLeads = useCallback(async (page: number, limit: number, filter?: LeadFilter) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });

    if (filter) {
      Object.entries(filter).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
    }

    const response = await fetch(`/api/v1/leads?${params}`);
    return response.json();
  }, []);

  return usePaginatedData(fetchLeads, 20);
}

/**
 * Hook for single lead
 */
export function useLead(id: string) {
  const fetchLead = useCallback(async () => {
    const response = await fetch(`/api/v1/leads/${id}`);
    return response.json();
  }, [id]);

  return useFetch(fetchLead, [id]);
}

// ============================================
// USE BOOKINGS HOOK
// ============================================

interface BookingFilter {
  status?: string;
  customerId?: string;
  projectId?: string;
  search?: string;
}

/**
 * Hook for bookings data management
 */
export function useBookings(initialFilter?: BookingFilter) {
  const fetchBookings = useCallback(async (page: number, limit: number, filter?: BookingFilter) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });

    if (filter) {
      Object.entries(filter).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
    }

    const response = await fetch(`/api/v1/bookings?${params}`);
    return response.json();
  }, []);

  return usePaginatedData(fetchBookings, 20);
}

/**
 * Hook for single booking
 */
export function useBooking(id: string) {
  const fetchBooking = useCallback(async () => {
    const response = await fetch(`/api/v1/bookings/${id}`);
    return response.json();
  }, [id]);

  return useFetch(fetchBooking, [id]);
}

// ============================================
// USE PAYMENTS HOOK
// ============================================

interface PaymentFilter {
  status?: string;
  bookingId?: string;
  overdue?: boolean;
}

/**
 * Hook for payments data management
 */
export function usePayments(initialFilter?: PaymentFilter) {
  const fetchPayments = useCallback(async (page: number, limit: number, filter?: PaymentFilter) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });

    if (filter) {
      Object.entries(filter).forEach(([key, value]) => {
        if (value) params.append(key, String(value));
      });
    }

    const response = await fetch(`/api/v1/payments?${params}`);
    return response.json();
  }, []);

  return usePaginatedData(fetchPayments, 20);
}

// ============================================
// USE PROPERTIES HOOK
// ============================================

interface PropertyFilter {
  status?: string;
  configuration?: string;
  projectId?: string;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  search?: string;
}

/**
 * Hook for properties data management
 */
export function useProperties(initialFilter?: PropertyFilter) {
  const fetchProperties = useCallback(async (page: number, limit: number, filter?: PropertyFilter) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });

    if (filter) {
      Object.entries(filter).forEach(([key, value]) => {
        if (value !== undefined) params.append(key, String(value));
      });
    }

    const response = await fetch(`/api/v1/properties?${params}`);
    return response.json();
  }, []);

  return usePaginatedData(fetchProperties, 24);
}

/**
 * Hook for single property
 */
export function useProperty(id: string) {
  const fetchProperty = useCallback(async () => {
    const response = await fetch(`/api/v1/properties/${id}`);
    return response.json();
  }, [id]);

  return useFetch(fetchProperty, [id]);
}

// ============================================
// USE PROJECTS HOOK
// ============================================

/**
 * Hook for projects data
 */
export function useProjects() {
  const fetchProjects = useCallback(async () => {
    const response = await fetch('/api/v1/projects');
    return response.json();
  }, []);

  return useFetch(fetchProjects, []);
}

/**
 * Hook for single project
 */
export function useProject(id: string) {
  const fetchProject = useCallback(async () => {
    const response = await fetch(`/api/v1/projects/${id}`);
    return response.json();
  }, [id]);

  return useFetch(fetchProject, [id]);
}

// ============================================
// USE DASHBOARD HOOK
// ============================================

interface DashboardStats {
  leads: {
    total: number;
    new: number;
    converted: number;
    byStatus: Array<{ status: string; count: number }>;
  };
  properties: {
    total: number;
    available: number;
    booked: number;
  };
  bookings: {
    total: number;
    revenue: number;
  };
  payments: {
    pending: number;
    overdue: number;
  };
  tasks: {
    pending: number;
  };
}

/**
 * Hook for dashboard statistics
 */
export function useDashboardStats() {
  const fetchStats = useCallback(async () => {
    const response = await fetch('/api/v1/dashboard/stats');
    return response.json();
  }, []);

  return useFetch<{ success: boolean; data: DashboardStats }>(fetchStats as any, []);
}

// ============================================
// USE MUTATION HOOK
// ============================================

interface MutationOptions<T, V> {
  onSuccess?: (data: T) => void;
  onError?: (error: string) => void;
  onSettled?: () => void;
}

/**
 * Hook for mutations (create, update, delete)
 */
export function useMutation<T, V>(
  mutationFn: (variables: V) => Promise<{ success: boolean; data?: T; message?: string }>,
  options?: MutationOptions<T, V>
) {
  const [state, setState] = useState<{
    loading: boolean;
    error: string | null;
    data: T | null;
  }>({
    loading: false,
    error: null,
    data: null,
  });

  const mutate = useCallback(async (variables: V) => {
    setState({ loading: true, error: null, data: null });

    try {
      const result = await mutationFn(variables);

      if (result.success && result.data) {
        setState({ loading: false, error: null, data: result.data });
        options?.onSuccess?.(result.data);
        return { success: true, data: result.data };
      } else {
        const error = result.message || 'An error occurred';
        setState({ loading: false, error, data: null });
        options?.onError?.(error);
        return { success: false, error };
      }
    } catch (err) {
      const error = err instanceof Error ? err.message : 'An error occurred';
      setState({ loading: false, error, data: null });
      options?.onError?.(error);
      return { success: false, error };
    } finally {
      options?.onSettled?.();
    }
  }, [mutationFn, options]);

  const reset = useCallback(() => {
    setState({ loading: false, error: null, data: null });
  }, []);

  return {
    ...state,
    mutate,
    reset,
  };
}

// ============================================
// USE DEBOUNCE HOOK
// ============================================

/**
 * Hook for debouncing values
 */
export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}

// ============================================
// USE LOCAL STORAGE HOOK
// ============================================

/**
 * Hook for local storage with state sync
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') {
      return initialValue;
    }

    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = useCallback((value: T | ((prev: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);

      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  }, [key, storedValue]);

  return [storedValue, setValue];
}

// ============================================
// USE TOGGLE HOOK
// ============================================

/**
 * Hook for boolean toggle state
 */
export function useToggle(initialValue: boolean = false): [boolean, () => void, (value: boolean) => void] {
  const [value, setValue] = useState(initialValue);

  const toggle = useCallback(() => {
    setValue(v => !v);
  }, []);

  return [value, toggle, setValue];
}

// ============================================
// USE CLICK OUTSIDE HOOK
// ============================================

/**
 * Hook for detecting clicks outside an element
 */
export function useClickOutside(
  ref: React.RefObject<HTMLElement>,
  handler: () => void
) {
  useEffect(() => {
    const listener = (event: MouseEvent | TouchEvent) => {
      if (!ref.current || ref.current.contains(event.target as Node)) {
        return;
      }
      handler();
    };

    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);

    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler]);
}

// ============================================
// USE MEDIA QUERY HOOK
// ============================================

/**
 * Hook for responsive design
 */
export function useMediaQuery(query: string): boolean {
  // Use a function to initialize state to avoid hydration mismatch
  const getMatches = (q: string): boolean => {
    // Check if window is available (SSR safety)
    if (typeof window !== 'undefined') {
      return window.matchMedia(q).matches;
    }
    return false;
  };

  const [matches, setMatches] = useState<boolean>(() => getMatches(query));

  useEffect(() => {
    const media = window.matchMedia(query);

    const listener = (event: MediaQueryListEvent) => setMatches(event.matches);
    media.addEventListener('change', listener);

    return () => media.removeEventListener('change', listener);
  }, [query]);

  return matches;
}

/**
 * Predefined breakpoint hooks
 */
export function useIsMobile() {
  return useMediaQuery('(max-width: 639px)');
}

export function useIsTablet() {
  return useMediaQuery('(min-width: 640px) and (max-width: 1023px)');
}

export function useIsDesktop() {
  return useMediaQuery('(min-width: 1024px)');
}
