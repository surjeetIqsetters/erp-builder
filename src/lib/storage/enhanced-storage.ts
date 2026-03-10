/**
 * ============================================
 * ENHANCED BROWSER STORAGE SERVICE
 * ============================================
 * 
 * Features:
 * - Batched writes with debouncing
 * - Storage metrics and telemetry
 * - Automatic cleanup
 * - Size tracking
 * - Write rate limiting
 */

'use client';

interface StorageItem<T> {
  value: T;
  expires?: number;
  createdAt: number;
  size: number;
}

interface StorageMetrics {
  reads: number;
  writes: number;
  cacheHits: number;
  cacheMisses: number;
  evictions: number;
  totalSize: number;
  writesPerMinute: number;
  keys: number;
}

interface PendingWrite {
  key: string;
  value: unknown;
  type: 'local' | 'session' | 'cookie';
  ttlSeconds: number;
  timestamp: number;
}

type StorageType = 'local' | 'session' | 'cookie';

// Cookie utilities
const CookieUtil = {
  set(name: string, value: string, options: { days?: number; path?: string; secure?: boolean; httpOnly?: boolean } = {}): void {
    if (typeof document === 'undefined') return;
    const { days = 7, path = '/', secure = true } = options;
    const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
    // Note: HttpOnly can only be set by server, client-side cookies cannot use it
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; expires=${expires}; path=${path}${secure ? '; secure; samesite=lax' : ''}`;
  },
  get(name: string): string | null {
    if (typeof document === 'undefined') return null;
    for (const cookie of document.cookie.split(';')) {
      const [key, value] = cookie.trim().split('=');
      if (decodeURIComponent(key) === name) return decodeURIComponent(value || '');
    }
    return null;
  },
  remove(name: string): void {
    if (typeof document === 'undefined') return;
    document.cookie = `${encodeURIComponent(name)}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  },
};

/**
 * Enhanced Browser Storage with Batching and Metrics
 */
class EnhancedBrowserStorage {
  private prefix = 'erp_';
  private metrics = {
    reads: 0,
    writes: 0,
    cacheHits: 0,
    cacheMisses: 0,
    evictions: 0,
    writeHistory: [] as number[],
  };
  
  // Batched write system
  private pendingWrites: Map<string, PendingWrite> = new Map();
  private writeTimeout: NodeJS.Timeout | null = null;
  private readonly WRITE_BATCH_DELAY = 100; // ms
  private readonly MAX_WRITES_PER_MINUTE = 60;
  
  // Memory cache for faster reads
  private memoryCache: Map<string, { value: unknown; expires: number }> = new Map();

  constructor() {
    if (typeof window !== 'undefined') {
      this.cleanup();
      this.startMetricsReporter();
    }
  }

  // ============================================
  // Size Estimation
  // ============================================
  
  private estimateSize(value: unknown): number {
    try {
      return JSON.stringify(value).length * 2; // UTF-16
    } catch {
      return 1024; // Default 1KB
    }
  }

  private getTotalStorageSize(): number {
    let total = 0;
    if (typeof localStorage !== 'undefined') {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(this.prefix)) {
          const value = localStorage.getItem(key);
          if (value) total += value.length * 2;
        }
      }
    }
    return total;
  }

  // ============================================
  // Batched Writes
  // ============================================

  private scheduleWrite(): void {
    if (this.writeTimeout) return;
    
    this.writeTimeout = setTimeout(() => {
      this.flushWrites();
      this.writeTimeout = null;
    }, this.WRITE_BATCH_DELAY);
  }

  private flushWrites(): void {
    if (this.pendingWrites.size === 0) return;
    
    // Check write rate limit
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    this.metrics.writeHistory = this.metrics.writeHistory.filter(t => t > oneMinuteAgo);
    
    const writesToProcess = Math.min(
      this.pendingWrites.size,
      this.MAX_WRITES_PER_MINUTE - this.metrics.writeHistory.length
    );
    
    if (writesToProcess <= 0) {
      console.warn('Storage write rate limit reached, deferring writes');
      this.scheduleWrite(); // Reschedule for later
      return;
    }
    
    const writes = Array.from(this.pendingWrites.entries()).slice(0, writesToProcess);
    this.pendingWrites = new Map(Array.from(this.pendingWrites.entries()).slice(writesToProcess));
    
    for (const [key, write] of writes) {
      this.executeWrite(write);
      this.metrics.writeHistory.push(now);
    }
    
    // If there are still pending writes, schedule again
    if (this.pendingWrites.size > 0) {
      this.scheduleWrite();
    }
  }

  private executeWrite(write: PendingWrite): void {
    const fullKey = this.prefix + write.key;
    const item: StorageItem<unknown> = {
      value: write.value,
      expires: write.ttlSeconds > 0 ? Date.now() + write.ttlSeconds * 1000 : undefined,
      createdAt: Date.now(),
      size: this.estimateSize(write.value),
    };
    const serialized = JSON.stringify(item);
    
    // Update memory cache
    this.memoryCache.set(fullKey, {
      value: write.value,
      expires: item.expires || Date.now() + 365 * 24 * 60 * 60 * 1000,
    });
    
    try {
      if (write.type === 'local') {
        localStorage.setItem(fullKey, serialized);
      } else if (write.type === 'session') {
        sessionStorage.setItem(fullKey, serialized);
      } else if (write.type === 'cookie') {
        CookieUtil.set(fullKey, serialized, { days: write.ttlSeconds / 86400 });
      }
      this.metrics.writes++;
    } catch (e) {
      console.error('Storage write error:', e);
      this.handleStorageQuotaExceeded();
    }
  }

  private handleStorageQuotaExceeded(): void {
    // Evict oldest items
    const items: Array<{ key: string; createdAt: number }> = [];
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(this.prefix)) {
        try {
          const item = JSON.parse(localStorage.getItem(key) || '{}');
          items.push({ key, createdAt: item.createdAt || 0 });
        } catch {
          items.push({ key, createdAt: 0 });
        }
      }
    }
    
    // Sort by age and remove oldest 10%
    items.sort((a, b) => a.createdAt - b.createdAt);
    const toRemove = Math.ceil(items.length * 0.1);
    
    for (let i = 0; i < toRemove; i++) {
      localStorage.removeItem(items[i].key);
      this.memoryCache.delete(items[i].key);
      this.metrics.evictions++;
    }
  }

  // ============================================
  // Core Operations
  // ============================================

  set<T>(key: string, value: T, type: StorageType = 'local', ttlSeconds: number = 86400): void {
    this.pendingWrites.set(key, {
      key,
      value,
      type,
      ttlSeconds,
      timestamp: Date.now(),
    });
    this.scheduleWrite();
  }

  get<T>(key: string, type: StorageType = 'local', defaultValue?: T): T | null {
    const fullKey = this.prefix + key;
    this.metrics.reads++;
    
    // Check memory cache first
    const cached = this.memoryCache.get(fullKey);
    if (cached && cached.expires > Date.now()) {
      this.metrics.cacheHits++;
      return cached.value as T;
    }
    
    try {
      let stored: string | null = null;
      if (type === 'local') stored = localStorage.getItem(fullKey);
      else if (type === 'session') stored = sessionStorage.getItem(fullKey);
      else if (type === 'cookie') stored = CookieUtil.get(fullKey);
      
      if (!stored) {
        this.metrics.cacheMisses++;
        return defaultValue ?? null;
      }
      
      const item: StorageItem<T> = JSON.parse(stored);
      if (item.expires && item.expires < Date.now()) {
        this.remove(key, type);
        this.metrics.cacheMisses++;
        return defaultValue ?? null;
      }
      
      // Update memory cache
      this.memoryCache.set(fullKey, {
        value: item.value,
        expires: item.expires || Date.now() + 365 * 24 * 60 * 60 * 1000,
      });
      
      this.metrics.cacheHits++;
      return item.value;
    } catch {
      this.metrics.cacheMisses++;
      return defaultValue ?? null;
    }
  }

  remove(key: string, type: StorageType = 'local'): void {
    const fullKey = this.prefix + key;
    this.memoryCache.delete(fullKey);
    
    if (type === 'local') localStorage.removeItem(fullKey);
    else if (type === 'session') sessionStorage.removeItem(fullKey);
    else if (type === 'cookie') CookieUtil.remove(fullKey);
  }

  // ============================================
  // Convenience Methods
  // ============================================

  // Search History
  addToSearchHistory(query: string, maxItems: number = 10): void {
    const history = this.getSearchHistory().filter(q => q !== query);
    this.set('search_history', [query, ...history].slice(0, maxItems), 'local', 30 * 24 * 60 * 60);
  }

  getSearchHistory(): string[] {
    return this.get<string[]>('search_history', 'local') || [];
  }

  clearSearchHistory(): void {
    this.remove('search_history', 'local');
  }

  // Recent Items
  addRecentItem(item: { id: string; type: string; name: string }, maxItems: number = 20): void {
    const recent = this.getRecentItems().filter(i => i.id !== item.id);
    this.set('recent_items', [item, ...recent].slice(0, maxItems), 'local', 7 * 24 * 60 * 60);
  }

  getRecentItems(): Array<{ id: string; type: string; name: string }> {
    return this.get('recent_items', 'local') || [];
  }

  // Cache
  setCache<T>(key: string, value: T, ttlSeconds: number = 300): void {
    this.set(`cache_${key}`, value, 'local', ttlSeconds);
  }

  getCache<T>(key: string): T | null {
    return this.get(`cache_${key}`, 'local');
  }

  // Auth (secure)
  setAuthToken(token: string): void {
    this.set('auth_token', token, 'cookie', 7 * 24 * 60 * 60);
  }

  getAuthToken(): string | null {
    return this.get<string>('auth_token', 'cookie');
  }

  clearAuthTokens(): void {
    this.remove('auth_token', 'cookie');
    this.remove('refresh_token', 'cookie');
  }

  // Theme
  setTheme(theme: 'light' | 'dark' | 'system'): void {
    this.set('theme', theme, 'local', 365 * 24 * 60 * 60);
  }

  getTheme(): 'light' | 'dark' | 'system' {
    return this.get<'light' | 'dark' | 'system'>('theme', 'local') || 'system';
  }

  // Sidebar
  setSidebarCollapsed(collapsed: boolean): void {
    this.set('sidebar_collapsed', collapsed, 'local', 365 * 24 * 60 * 60);
  }

  getSidebarCollapsed(): boolean {
    return this.get<boolean>('sidebar_collapsed', 'local') || false;
  }

  // Form Drafts
  saveFormDraft(formId: string, data: Record<string, unknown>): void {
    this.set(`draft_${formId}`, data, 'session', 24 * 60 * 60);
  }

  getFormDraft(formId: string): Record<string, unknown> | null {
    return this.get(`draft_${formId}`, 'session');
  }

  clearFormDraft(formId: string): void {
    this.remove(`draft_${formId}`, 'session');
  }

  // Dashboard State
  saveDashboardState(dashboardId: string, state: Record<string, unknown>): void {
    this.set(`dashboard_${dashboardId}`, state, 'local', 7 * 24 * 60 * 60);
  }

  getDashboardState(dashboardId: string): Record<string, unknown> | null {
    return this.get(`dashboard_${dashboardId}`, 'local');
  }

  // Table Config
  setTableConfig(tableId: string, config: Record<string, unknown>): void {
    this.set(`table_${tableId}`, config, 'local', 30 * 24 * 60 * 60);
  }

  getTableConfig(tableId: string): Record<string, unknown> | null {
    return this.get(`table_${tableId}`, 'local');
  }

  // User Preferences
  setUserPreferences(prefs: Record<string, unknown>): void {
    this.set('user_preferences', prefs, 'local', 365 * 24 * 60 * 60);
  }

  getUserPreferences(): Record<string, unknown> {
    return this.get('user_preferences', 'local') || {};
  }

  // ============================================
  // Cleanup and Maintenance
  // ============================================

  cleanup(): void {
    [localStorage, sessionStorage].forEach(storage => {
      for (let i = storage.length - 1; i >= 0; i--) {
        const key = storage.key(i);
        if (key?.startsWith(this.prefix)) {
          try {
            const item = JSON.parse(storage.getItem(key) || '{}');
            if (item.expires && item.expires < Date.now()) {
              storage.removeItem(key);
              this.memoryCache.delete(key);
            }
          } catch {
            storage.removeItem(key);
          }
        }
      }
    });
  }

  clearAll(): void {
    this.memoryCache.clear();
    [localStorage, sessionStorage].forEach(storage => {
      for (let i = storage.length - 1; i >= 0; i--) {
        const key = storage.key(i);
        if (key?.startsWith(this.prefix)) storage.removeItem(key);
      }
    });
    CookieUtil.remove(this.prefix + 'auth_token');
  }

  // ============================================
  // Metrics
  // ============================================

  getMetrics(): StorageMetrics {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    const recentWrites = this.metrics.writeHistory.filter(t => t > oneMinuteAgo).length;
    
    return {
      reads: this.metrics.reads,
      writes: this.metrics.writes,
      cacheHits: this.metrics.cacheHits,
      cacheMisses: this.metrics.cacheMisses,
      evictions: this.metrics.evictions,
      totalSize: this.getTotalStorageSize(),
      writesPerMinute: recentWrites,
      keys: this.memoryCache.size,
    };
  }

  private startMetricsReporter(): void {
    // Log metrics every 5 minutes in development
    if (process.env.NODE_ENV === 'development') {
      setInterval(() => {
        const metrics = this.getMetrics();
        if (metrics.writes > 0 || metrics.reads > 0) {
          console.log('[Storage Metrics]', {
            reads: metrics.reads,
            writes: metrics.writes,
            hitRate: ((metrics.cacheHits / (metrics.cacheHits + metrics.cacheMisses)) * 100).toFixed(1) + '%',
            sizeMB: (metrics.totalSize / 1024 / 1024).toFixed(2),
            writesPerMin: metrics.writesPerMinute,
          });
        }
      }, 300000);
    }
  }

  // Force flush pending writes (call before page unload)
  flush(): void {
    if (this.writeTimeout) {
      clearTimeout(this.writeTimeout);
      this.writeTimeout = null;
    }
    this.flushWrites();
  }
}

const enhancedBrowserStorage = new EnhancedBrowserStorage();

// Flush on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    enhancedBrowserStorage.flush();
  });
}

export default enhancedBrowserStorage;
export { EnhancedBrowserStorage };
export type { StorageMetrics };
