/**
 * ============================================
 * DEBOUNCED SEARCH HOOK & COMPONENT
 * ============================================
 * 
 * Prevents excessive API calls during user typing
 * with smart debouncing and caching.
 */

'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { CacheService, CACHE_TTL } from '@/lib/redis';

// ============================================
// Types
// ============================================

interface UseDebouncedSearchOptions<T> {
  debounceMs?: number;
  minChars?: number;
  maxResults?: number;
  cacheResults?: boolean;
  cacheTTL?: number;
  initialData?: T[];
  onSearch?: (query: string) => Promise<T[]>;
}

interface UseDebouncedSearchResult<T> {
  query: string;
  setQuery: (query: string) => void;
  results: T[];
  isLoading: boolean;
  error: Error | null;
  hasMore: boolean;
  loadMore: () => void;
  reset: () => void;
  searchHistory: string[];
  clearHistory: () => void;
}

// ============================================
// Debounce Hook
// ============================================

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// ============================================
// Debounced Search Hook
// ============================================

export function useDebouncedSearch<T>(
  searchFn: (query: string, options?: { limit?: number; offset?: number }) => Promise<{ data: T[]; total: number }>,
  options: UseDebouncedSearchOptions<T> = {}
): UseDebouncedSearchResult<T> {
  const {
    debounceMs = 300,
    minChars = 2,
    maxResults = 50,
    cacheResults = true,
    cacheTTL = CACHE_TTL.SHORT,
    initialData = [],
  } = options;

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<T[]>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);

  const abortControllerRef = useRef<AbortController | null>(null);
  const lastQueryRef = useRef<string>('');

  // Debounced query
  const debouncedQuery = useDebounce(query, debounceMs);

  // Load search history from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('searchHistory');
      if (saved) {
        try {
          setSearchHistory(JSON.parse(saved).slice(0, 10));
        } catch {
          // Ignore parse errors
        }
      }
    }
  }, []);

  // Save to search history
  const addToHistory = useCallback((searchQuery: string) => {
    if (searchQuery.length >= minChars) {
      setSearchHistory(prev => {
        const filtered = prev.filter(q => q !== searchQuery);
        const updated = [searchQuery, ...filtered].slice(0, 10);
        localStorage.setItem('searchHistory', JSON.stringify(updated));
        return updated;
      });
    }
  }, [minChars]);

  // Clear history
  const clearHistory = useCallback(() => {
    setSearchHistory([]);
    localStorage.removeItem('searchHistory');
  }, []);

  // Search function with caching and abort support
  const performSearch = useCallback(async (
    searchQuery: string,
    searchOffset: number = 0,
    append: boolean = false
  ) => {
    if (searchQuery.length < minChars) {
      setResults([]);
      setHasMore(false);
      return;
    }

    // Check cache first
    const cacheKey = `search:${searchQuery}:${searchOffset}:${maxResults}`;
    if (cacheResults) {
      const cached = await CacheService.get<{ data: T[]; total: number }>(cacheKey);
      if (cached) {
        setResults(prev => append ? [...prev, ...cached.data] : cached.data);
        setHasMore(cached.data.length < cached.total);
        return;
      }
    }

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setIsLoading(true);
    setError(null);

    try {
      const response = await searchFn(searchQuery, {
        limit: maxResults,
        offset: searchOffset,
      });

      setResults(prev => append ? [...prev, ...response.data] : response.data);
      setHasMore(response.data.length < response.total);

      // Cache results
      if (cacheResults) {
        await CacheService.set(cacheKey, response, cacheTTL);
      }

      // Add to history only for new searches
      if (!append) {
        addToHistory(searchQuery);
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setError(err);
      }
    } finally {
      setIsLoading(false);
    }
  }, [searchFn, minChars, maxResults, cacheResults, cacheTTL, addToHistory]);

  // Effect to trigger search on debounced query change
  useEffect(() => {
    if (debouncedQuery === lastQueryRef.current) return;
    lastQueryRef.current = debouncedQuery;
    setOffset(0);
    performSearch(debouncedQuery, 0, false);
  }, [debouncedQuery, performSearch]);

  // Load more results
  const loadMore = useCallback(() => {
    if (!isLoading && hasMore) {
      const newOffset = offset + maxResults;
      setOffset(newOffset);
      performSearch(debouncedQuery, newOffset, true);
    }
  }, [isLoading, hasMore, offset, maxResults, debouncedQuery, performSearch]);

  // Reset search
  const reset = useCallback(() => {
    setQuery('');
    setResults(initialData);
    setOffset(0);
    setHasMore(false);
    setError(null);
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, [initialData]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    query,
    setQuery,
    results,
    isLoading,
    error,
    hasMore,
    loadMore,
    reset,
    searchHistory,
    clearHistory,
  };
}

// ============================================
// Rate Limited Search Hook
// ============================================

export function useRateLimitedSearch<T>(
  searchFn: (query: string) => Promise<T[]>,
  options: {
    maxCalls?: number;
    windowMs?: number;
    debounceMs?: number;
  } = {}
) {
  const { maxCalls = 10, windowMs = 60000, debounceMs = 300 } = options;

  const [results, setResults] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [remainingCalls, setRemainingCalls] = useState(maxCalls);

  const callTimesRef = useRef<number[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  const debouncedSearch = useCallback(async (query: string) => {
    if (!query) {
      setResults([]);
      return;
    }

    // Check rate limit
    const now = Date.now();
    const windowStart = now - windowMs;
    const callsInWindow = callTimesRef.current.filter(t => t > windowStart);

    if (callsInWindow.length >= maxCalls) {
      setIsRateLimited(true);
      const oldestCall = Math.min(...callsInWindow);
      const resetTime = oldestCall + windowMs - now;
      setTimeout(() => setIsRateLimited(false), resetTime);
      return;
    }

    // Record this call
    callTimesRef.current = [...callsInWindow, now].slice(-maxCalls);
    setRemainingCalls(maxCalls - callTimesRef.current.length);

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setIsLoading(true);
    setIsRateLimited(false);

    try {
      const data = await searchFn(query);
      setResults(data);
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        console.error('Search error:', err);
      }
    } finally {
      setIsLoading(false);
    }
  }, [searchFn, maxCalls, windowMs]);

  // Debounce the search
  const debouncedQuery = useDebounce(debouncedSearch, debounceMs);

  const search = useCallback((query: string) => {
    debouncedQuery(query);
  }, [debouncedQuery]);

  return {
    search,
    results,
    isLoading,
    isRateLimited,
    remainingCalls,
    maxCalls,
  };
}

// ============================================
// Search with Suggestions Hook
// ============================================

export function useSearchWithSuggestions<T>(
  searchFn: (query: string) => Promise<T[]>,
  suggestFn: (query: string) => Promise<string[]>,
  options: {
    debounceMs?: number;
    minChars?: number;
  } = {}
) {
  const { debounceMs = 300, minChars = 2 } = options;

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<T[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const debouncedQuery = useDebounce(query, debounceMs);

  // Fetch suggestions with useCallback
  const fetchSuggestions = useCallback(async (searchQuery: string) => {
    if (searchQuery.length >= minChars) {
      try {
        const data = await suggestFn(searchQuery);
        setSuggestions(data);
      } catch {
        setSuggestions([]);
      }
    } else {
      setSuggestions([]);
    }
  }, [suggestFn, minChars]);

  // Fetch results with useCallback
  const fetchResults = useCallback(async (searchQuery: string) => {
    if (searchQuery.length >= minChars) {
      setIsLoading(true);
      try {
        const data = await searchFn(searchQuery);
        setResults(data);
      } catch {
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    } else {
      setResults([]);
      setIsLoading(false);
    }
  }, [searchFn, minChars]);

  // Trigger fetch when debounced query changes
  useEffect(() => {
    fetchSuggestions(debouncedQuery);
    fetchResults(debouncedQuery);
  }, [debouncedQuery, fetchSuggestions, fetchResults]);

  const selectSuggestion = useCallback((suggestion: string) => {
    setQuery(suggestion);
    setShowSuggestions(false);
  }, []);

  return {
    query,
    setQuery,
    results,
    suggestions,
    isLoading,
    showSuggestions,
    setShowSuggestions,
    selectSuggestion,
  };
}

export default useDebouncedSearch;
