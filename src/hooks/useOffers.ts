/**
 * Custom hook for Offers Management
 * Handles data fetching, mutations, and state management
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import type { Offer, OfferStats, OfferFormData, OfferListResponse } from '@/types/offers';
import { DEFAULT_FORM_DATA } from '@/types/offers';
import { toast } from 'sonner';

interface UseOffersOptions {
  initialFilters?: {
    status?: string;
    type?: string;
    search?: string;
  };
  autoFetch?: boolean;
}

interface UseOffersReturn {
  // State
  offers: Offer[];
  stats: OfferStats | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  filters: {
    status: string;
    type: string;
    search: string;
  };
  
  // Actions
  fetchOffers: () => Promise<void>;
  fetchStats: () => Promise<void>;
  createOffer: (data: Partial<OfferFormData>) => Promise<boolean>;
  updateOffer: (id: string, data: Partial<OfferFormData>) => Promise<boolean>;
  deleteOffer: (id: string) => Promise<boolean>;
  toggleStatus: (id: string, status: string) => Promise<boolean>;
  setFilters: (filters: Partial<{ status: string; type: string; search: string }>) => void;
  clearError: () => void;
}

// Debounce hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  
  return debouncedValue;
}

export function useOffers(options: UseOffersOptions = {}): UseOffersReturn {
  const { initialFilters = {}, autoFetch = true } = options;
  
  // State
  const [offers, setOffers] = useState<Offer[]>([]);
  const [stats, setStats] = useState<OfferStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFiltersState] = useState({
    status: initialFilters.status || 'all',
    type: initialFilters.type || 'all',
    search: initialFilters.search || '',
  });
  
  // Debounced search
  const debouncedSearch = useDebounce(filters.search, 300);
  
  // Abort controller for canceling requests
  const abortControllerRef = useRef<AbortController | null>(null);
  
  // Fetch offers
  const fetchOffers = useCallback(async () => {
    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();
    
    try {
      setLoading(true);
      setError(null);
      
      const params = new URLSearchParams();
      if (filters.status && filters.status !== 'all') params.append('status', filters.status);
      if (filters.type && filters.type !== 'all') params.append('type', filters.type);
      if (debouncedSearch) params.append('search', debouncedSearch);
      
      const response = await fetch(`/api/offers?${params.toString()}`, {
        credentials: 'include',
        signal: abortControllerRef.current.signal,
      });
      
      if (!response.ok) throw new Error('Failed to fetch offers');
      
      const data = await response.json();
      setOffers(data.data || []);
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Error fetching offers:', err);
        setError('Failed to load offers');
        toast.error('Failed to load offers');
      }
    } finally {
      setLoading(false);
    }
  }, [filters.status, filters.type, debouncedSearch]);
  
  // Fetch stats
  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch('/api/offers/stats', {
        credentials: 'include',
      });
      
      if (response.ok) {
        const data = await response.json();
        setStats(data.data);
      }
    } catch (err) {
      console.error('Error fetching offer stats:', err);
    }
  }, []);
  
  // Create offer
  const createOffer = useCallback(async (formData: Partial<OfferFormData>): Promise<boolean> => {
    try {
      setSaving(true);
      
      const payload = {
        ...formData,
        discountValue: parseFloat(formData.discountValue || '0'),
        maxDiscountAmount: formData.maxDiscountAmount ? parseFloat(formData.maxDiscountAmount) : null,
        minBookingAmount: formData.minBookingAmount ? parseFloat(formData.minBookingAmount) : null,
        maxUsage: formData.maxUsage ? parseInt(formData.maxUsage) : null,
        maxUsagePerCustomer: parseInt(formData.maxUsagePerCustomer || '1'),
        priority: parseInt(formData.priority || '0'),
      };
      
      const response = await fetch('/api/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast.success('Offer created successfully');
        await fetchOffers();
        await fetchStats();
        return true;
      } else {
        toast.error(data.error?.message || 'Failed to create offer');
        return false;
      }
    } catch (err) {
      console.error('Error creating offer:', err);
      toast.error('Failed to create offer');
      return false;
    } finally {
      setSaving(false);
    }
  }, [fetchOffers, fetchStats]);
  
  // Update offer
  const updateOffer = useCallback(async (id: string, formData: Partial<OfferFormData>): Promise<boolean> => {
    try {
      setSaving(true);
      
      const payload = {
        ...formData,
        discountValue: formData.discountValue ? parseFloat(formData.discountValue) : undefined,
        maxDiscountAmount: formData.maxDiscountAmount ? parseFloat(formData.maxDiscountAmount) : null,
        minBookingAmount: formData.minBookingAmount ? parseFloat(formData.minBookingAmount) : null,
        maxUsage: formData.maxUsage ? parseInt(formData.maxUsage) : null,
        maxUsagePerCustomer: formData.maxUsagePerCustomer ? parseInt(formData.maxUsagePerCustomer) : undefined,
        priority: formData.priority ? parseInt(formData.priority) : undefined,
      };
      
      const response = await fetch(`/api/offers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast.success('Offer updated successfully');
        await fetchOffers();
        return true;
      } else {
        toast.error(data.error?.message || 'Failed to update offer');
        return false;
      }
    } catch (err) {
      console.error('Error updating offer:', err);
      toast.error('Failed to update offer');
      return false;
    } finally {
      setSaving(false);
    }
  }, [fetchOffers]);
  
  // Delete offer
  const deleteOffer = useCallback(async (id: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/offers/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast.success('Offer deleted successfully');
        await fetchOffers();
        await fetchStats();
        return true;
      } else {
        toast.error(data.error?.message || 'Failed to delete offer');
        return false;
      }
    } catch (err) {
      console.error('Error deleting offer:', err);
      toast.error('Failed to delete offer');
      return false;
    }
  }, [fetchOffers, fetchStats]);
  
  // Toggle status
  const toggleStatus = useCallback(async (id: string, status: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/offers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast.success(`Offer ${status === 'ACTIVE' ? 'activated' : 'paused'} successfully`);
        await fetchOffers();
        return true;
      } else {
        toast.error(data.error?.message || 'Failed to update offer status');
        return false;
      }
    } catch (err) {
      console.error('Error updating offer status:', err);
      toast.error('Failed to update offer status');
      return false;
    }
  }, [fetchOffers]);
  
  // Set filters
  const setFilters = useCallback((newFilters: Partial<{ status: string; type: string; search: string }>) => {
    setFiltersState(prev => ({ ...prev, ...newFilters }));
  }, []);
  
  // Clear error
  const clearError = useCallback(() => setError(null), []);
  
  // Auto-fetch on mount and filter changes
  useEffect(() => {
    if (autoFetch) {
      fetchOffers();
    }
  }, [autoFetch, fetchOffers]);
  
  useEffect(() => {
    if (autoFetch) {
      fetchStats();
    }
  }, [autoFetch, fetchStats]);
  
  // Cleanup
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);
  
  return {
    offers,
    stats,
    loading,
    saving,
    error,
    filters,
    fetchOffers,
    fetchStats,
    createOffer,
    updateOffer,
    deleteOffer,
    toggleStatus,
    setFilters,
    clearError,
  };
}

// Form hook
export function useOfferForm(initialData?: Partial<OfferFormData>) {
  const [formData, setFormData] = useState<OfferFormData>({
    ...DEFAULT_FORM_DATA,
    ...initialData,
  });
  
  const [errors, setErrors] = useState<Partial<Record<keyof OfferFormData, string>>>({});
  
  const updateField = useCallback(<K extends keyof OfferFormData>(field: K, value: OfferFormData[K]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when field is updated
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  }, [errors]);
  
  const reset = useCallback(() => {
    setFormData(DEFAULT_FORM_DATA);
    setErrors({});
  }, []);
  
  const validate = useCallback((): boolean => {
    const newErrors: Partial<Record<keyof OfferFormData, string>> = {};
    
    if (!formData.offerCode) {
      newErrors.offerCode = 'Offer code is required';
    } else if (!/^[A-Z0-9_]{3,20}$/.test(formData.offerCode)) {
      newErrors.offerCode = 'Code must be 3-20 uppercase letters, numbers, or underscores';
    }
    
    if (!formData.name) {
      newErrors.name = 'Offer name is required';
    }
    
    if (!formData.discountValue || parseFloat(formData.discountValue) <= 0) {
      newErrors.discountValue = 'Discount value must be greater than 0';
    }
    
    if (!formData.startDate) {
      newErrors.startDate = 'Start date is required';
    }
    
    if (!formData.endDate) {
      newErrors.endDate = 'End date is required';
    }
    
    if (formData.startDate && formData.endDate && new Date(formData.startDate) >= new Date(formData.endDate)) {
      newErrors.endDate = 'End date must be after start date';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);
  
  const populateFromOffer = useCallback((offer: Offer) => {
    setFormData({
      offerCode: offer.offerCode,
      name: offer.name,
      description: offer.description || '',
      type: offer.type as any,
      category: offer.category as any,
      discountType: offer.discountType as any,
      discountValue: offer.discountValue.toString(),
      maxDiscountAmount: offer.maxDiscountAmount?.toString() || '',
      minBookingAmount: offer.minBookingAmount?.toString() || '',
      startDate: new Date(offer.startDate).toISOString().split('T')[0],
      endDate: new Date(offer.endDate).toISOString().split('T')[0],
      isLimitedTime: offer.isLimitedTime,
      maxUsage: offer.maxUsage?.toString() || '',
      maxUsagePerCustomer: offer.maxUsagePerCustomer.toString(),
      isStackable: offer.isStackable,
      requiresApproval: offer.requiresApproval,
      showOnWebsite: offer.showOnWebsite,
      showOnPortal: offer.showOnPortal,
      priority: offer.priority.toString(),
      bannerText: '',
      highlightColor: '',
      termsAndConditions: offer.termsAndConditions || '',
    });
  }, []);
  
  return {
    formData,
    errors,
    updateField,
    reset,
    validate,
    populateFromOffer,
    setFormData,
  };
}
