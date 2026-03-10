/**
 * ============================================
 * BROWSER STORAGE SERVICE
 * ============================================
 */

'use client';

interface StorageItem<T> {
  value: T;
  expires?: number;
}

type StorageType = 'local' | 'session' | 'cookie';

const CookieUtil = {
  set(name: string, value: string, options: { days?: number; path?: string; secure?: boolean } = {}): void {
    if (typeof document === 'undefined') return;
    const { days = 7, path = '/', secure = true } = options;
    const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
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

class BrowserStorageClass {
  private prefix = 'erp_';

  set<T>(key: string, value: T, type: StorageType = 'local', ttlSeconds: number = 86400): void {
    const fullKey = this.prefix + key;
    const item: StorageItem<T> = { value, expires: ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : undefined };
    const serialized = JSON.stringify(item);
    
    try {
      if (type === 'local') localStorage.setItem(fullKey, serialized);
      else if (type === 'session') sessionStorage.setItem(fullKey, serialized);
      else if (type === 'cookie') CookieUtil.set(fullKey, serialized, { days: ttlSeconds / 86400 });
    } catch {}
  }

  get<T>(key: string, type: StorageType = 'local', defaultValue?: T): T | null {
    const fullKey = this.prefix + key;
    
    try {
      let stored: string | null = null;
      if (type === 'local') stored = localStorage.getItem(fullKey);
      else if (type === 'session') stored = sessionStorage.getItem(fullKey);
      else if (type === 'cookie') stored = CookieUtil.get(fullKey);
      
      if (!stored) return defaultValue ?? null;
      
      const item: StorageItem<T> = JSON.parse(stored);
      if (item.expires && item.expires < Date.now()) {
        this.remove(key, type);
        return defaultValue ?? null;
      }
      return item.value;
    } catch {
      return defaultValue ?? null;
    }
  }

  remove(key: string, type: StorageType = 'local'): void {
    const fullKey = this.prefix + key;
    if (type === 'local') localStorage.removeItem(fullKey);
    else if (type === 'session') sessionStorage.removeItem(fullKey);
    else if (type === 'cookie') CookieUtil.remove(fullKey);
  }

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

  // Auth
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

  // Cleanup
  cleanup(): void {
    [localStorage, sessionStorage].forEach(storage => {
      for (let i = storage.length - 1; i >= 0; i--) {
        const key = storage.key(i);
        if (key?.startsWith(this.prefix)) {
          try {
            const item = JSON.parse(storage.getItem(key) || '{}');
            if (item.expires && item.expires < Date.now()) storage.removeItem(key);
          } catch {
            storage.removeItem(key);
          }
        }
      }
    });
  }

  clearAll(): void {
    [localStorage, sessionStorage].forEach(storage => {
      for (let i = storage.length - 1; i >= 0; i--) {
        const key = storage.key(i);
        if (key?.startsWith(this.prefix)) storage.removeItem(key);
      }
    });
    CookieUtil.remove(this.prefix + 'auth_token');
  }
}

const BrowserStorage = new BrowserStorageClass();

if (typeof window !== 'undefined') BrowserStorage.cleanup();

export default BrowserStorage;
