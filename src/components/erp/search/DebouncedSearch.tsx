'use client';

/**
 * ============================================
 * OPTIMIZED DEBOUNCED SEARCH COMPONENT
 * ============================================
 * 
 * Features:
 * - Built-in debouncing (300ms default)
 * - Browser storage for history & cache
 * - Rate limiting awareness
 * - Keyboard navigation
 * - Lazy loading results
 */

import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Search, X, Clock, ChevronUp, ChevronDown, Loader2,
  User, Building2, FileText, DollarSign,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import BrowserStorage from '@/lib/storage/browser-storage';

// ============================================
// Types
// ============================================

interface SearchResult {
  entity: string;
  id: string;
  title: string;
  subtitle?: string;
  metadata?: Record<string, unknown>;
}

interface DebouncedSearchProps {
  placeholder?: string;
  debounceMs?: number;
  minChars?: number;
  maxResults?: number;
  onResultClick?: (result: SearchResult) => void;
  className?: string;
  autoFocus?: boolean;
}

// ============================================
// Entity Icons & Colors (Memoized)
// ============================================

const ENTITY_CONFIG: Record<string, { icon: React.ReactNode; color: string }> = {
  leads: { icon: <User className="h-4 w-4" />, color: 'bg-blue-100 text-blue-700' },
  customers: { icon: <User className="h-4 w-4" />, color: 'bg-green-100 text-green-700' },
  properties: { icon: <Building2 className="h-4 w-4" />, color: 'bg-purple-100 text-purple-700' },
  bookings: { icon: <FileText className="h-4 w-4" />, color: 'bg-orange-100 text-orange-700' },
  projects: { icon: <Building2 className="h-4 w-4" />, color: 'bg-indigo-100 text-indigo-700' },
  payments: { icon: <DollarSign className="h-4 w-4" />, color: 'bg-yellow-100 text-yellow-700' },
};

// ============================================
// Debounce Hook
// ============================================

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

// ============================================
// Main Component
// ============================================

export function DebouncedSearch({
  placeholder = 'Search leads, customers, properties...',
  debounceMs = 300,
  minChars = 2,
  maxResults = 20,
  onResultClick,
  className,
  autoFocus = false,
}: DebouncedSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [error, setError] = useState<string | null>(null);

  // Use browser storage for history
  const searchHistory = useMemo(() => BrowserStorage.getSearchHistory(), []);
  const [, setHistoryVersion] = useState(0); // Force re-render when history changes

  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const cacheRef = useRef<Map<string, { results: SearchResult[]; timestamp: number }>>(new Map());

  const debouncedQuery = useDebouncedValue(query, debounceMs);

  // Perform search with caching
  const performSearch = useCallback(async (searchQuery: string) => {
    if (searchQuery.length < minChars) {
      setResults([]);
      return;
    }

    // Check local cache first (5 second TTL)
    const cacheKey = searchQuery.toLowerCase();
    const cached = cacheRef.current.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < 5000) {
      setResults(cached.results);
      return;
    }

    // Check browser storage cache (30 second TTL)
    const storedCache = BrowserStorage.getCache<SearchResult[]>(`search_${cacheKey}`);
    if (storedCache) {
      setResults(storedCache);
      cacheRef.current.set(cacheKey, { results: storedCache, timestamp: Date.now() });
      return;
    }

    // Cancel previous request
    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/search?q=${encodeURIComponent(searchQuery)}&limit=${maxResults}`,
        { signal: abortControllerRef.current.signal }
      );

      if (!response.ok) {
        setError(response.status === 429 ? 'Too many searches. Please wait.' : 'Search failed.');
        return;
      }

      const data = await response.json();
      if (data.success) {
        setResults(data.data.results);
        
        // Cache locally
        cacheRef.current.set(cacheKey, { results: data.data.results, timestamp: Date.now() });
        
        // Cache in browser storage
        BrowserStorage.setCache(`search_${cacheKey}`, data.data.results, 30);
        
        // Add to search history
        BrowserStorage.addToSearchHistory(searchQuery);
        setHistoryVersion(v => v + 1); // Force re-render
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setError('Network error.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [minChars, maxResults]);

  // Trigger search on debounced query change
  useEffect(() => {
    performSearch(debouncedQuery);
  }, [debouncedQuery, performSearch]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard navigation
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setIsOpen(true);
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(i => Math.min(i + 1, results.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(i => Math.max(i - 1, -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && results[selectedIndex]) {
          handleSelectResult(results[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        break;
    }
  }, [isOpen, results, selectedIndex]);

  const handleSelectResult = useCallback((result: SearchResult) => {
    // Save to recent items
    BrowserStorage.addRecentItem({
      id: result.id,
      type: result.entity,
      name: result.title,
    });
    
    setIsOpen(false);
    setSelectedIndex(-1);
    onResultClick?.(result);
  }, [onResultClick]);

  const handleHistoryClick = useCallback((historyQuery: string) => {
    setQuery(historyQuery);
    inputRef.current?.focus();
  }, []);

  const handleClear = useCallback(() => {
    setQuery('');
    setResults([]);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  }, []);

  // Get fresh history for render
  const currentHistory = BrowserStorage.getSearchHistory();

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIsOpen(true); setSelectedIndex(-1); }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoFocus={autoFocus}
          className="pl-10 pr-10"
        />
        {query && !isLoading && (
          <Button variant="ghost" size="sm" onClick={handleClear} className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0">
            <X className="h-4 w-4" />
          </Button>
        )}
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {/* Results Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
          {error && <div className="p-4 text-center text-sm text-red-500">{error}</div>}

          {isLoading && query.length >= minChars && (
            <div className="p-4 space-y-2">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          )}

          {/* Search History */}
          {!isLoading && query.length < minChars && currentHistory.length > 0 && (
            <div className="p-2">
              <div className="text-xs text-muted-foreground px-2 py-1 flex items-center gap-1">
                <Clock className="h-3 w-3" /> Recent
              </div>
              {currentHistory.slice(0, 5).map((h, i) => (
                <button key={i} onClick={() => handleHistoryClick(h)} className="w-full text-left px-2 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                  {h}
                </button>
              ))}
            </div>
          )}

          {/* Results */}
          {!isLoading && results.length > 0 && (
            <div className="p-2">
              {results.map((result, index) => {
                const config = ENTITY_CONFIG[result.entity] || { icon: <Search className="h-4 w-4" />, color: 'bg-gray-100' };
                return (
                  <button
                    key={`${result.entity}-${result.id}`}
                    onClick={() => handleSelectResult(result)}
                    className={cn(
                      'w-full text-left px-3 py-2 rounded flex items-center gap-3 transition-colors',
                      index === selectedIndex ? 'bg-primary/10' : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                    )}
                  >
                    <div className={cn('p-1.5 rounded', config.color)}>{config.icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{result.title}</div>
                      {result.subtitle && <div className="text-xs text-muted-foreground truncate">{result.subtitle}</div>}
                    </div>
                    <Badge variant="outline" className="text-xs capitalize">{result.entity}</Badge>
                  </button>
                );
              })}
            </div>
          )}

          {/* No Results */}
          {!isLoading && query.length >= minChars && results.length === 0 && !error && (
            <div className="p-8 text-center text-muted-foreground">
              <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No results for "{query}"</p>
            </div>
          )}

          {/* Keyboard Hints */}
          {results.length > 0 && (
            <div className="border-t p-2 flex items-center justify-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <kbd className="px-1 py-0.5 bg-gray-100 dark:bg-gray-700 rounded"><ChevronUp className="h-3 w-3" /></kbd>
                <kbd className="px-1 py-0.5 bg-gray-100 dark:bg-gray-700 rounded"><ChevronDown className="h-3 w-3" /></kbd>
                navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-[10px]">↵</kbd>
                select
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-[10px]">esc</kbd>
                close
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default DebouncedSearch;
