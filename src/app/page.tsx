'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  PieChart, BarChart2, LayoutDashboard, TrendingUp, Wallet, Activity,
  Users, Building, Folder, FileText, DollarSign, CreditCard, Award,
  Building2 as BuildingIcon, Shield, FileSignature, XCircle, AlertOctagon, ClipboardList,
  Hammer, Key, ShieldCheck, Headphones, MessageSquare, Bell, BarChart3,
  Book, Settings, Landmark, Target, IndianRupee, Gavel, Home, Package,
  Crown, Calendar, FileCheck, Truck, ClipboardCheck, Settings as SettingsIcon,
  FileWarning, AlertTriangle, Grid3X3, Send, PenTool, Server, MessageCircle, Link2,
  Gift
} from 'lucide-react';

// Import layout components
import { LoginScreen, AppSidebar, AppHeader, DashboardContent, type SidebarItem } from '@/components/layout';

// Import Role Access Hook
import { useRoleAccess } from '@/hooks/useRoleAccess';

// Types
interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  roles: UserRole[];
  currentRole?: Role;
  isActive: boolean;
}

interface UserRole {
  id: string;
  roleId: string;
  role: Role;
  isPrimary: boolean;
}

interface Role {
  id: string;
  code: string;
  name: string;
  type: string;
  level: number;
  permissions?: { code: string }[];
}

interface DashboardStats {
  leads: { total: number; new: number; byStatus: { status: string; _count: number }[] };
  properties: { total: number; available: number; booked: number };
  bookings: { total: number; revenue: number };
  payments: { pending: number };
  projects: { active: number };
  tasks: { pending: number };
}

// Get permissions from user's current role
const getUserPermissions = (user: User | null): string[] => {
  return user?.currentRole?.permissions?.map(p => p.code) || [];
};

// Role-specific navigation items for 8 essential roles
const getRoleSpecificNavigation = (roleCode: string): { favorites: SidebarItem[]; dashboards: SidebarItem[]; pages: SidebarItem[] } => {
  const normalizedRole = roleCode?.toUpperCase() || 'SALES_EXECUTIVE';
  
  switch (normalizedRole) {
    case 'PLATFORM_OWNER':
      return {
        favorites: [
          { id: 'dashboard', icon: PieChart, label: 'Dashboard' },
          { id: 'tenant-management', icon: BuildingIcon, label: 'Tenants' },
        ],
        dashboards: [
          { id: 'dashboard', icon: LayoutDashboard, label: 'Platform Overview' },
          { id: 'analytics', icon: BarChart2, label: 'Analytics' },
          { id: 'monitoring', icon: Activity, label: 'System Health' },
        ],
        pages: [
          { id: 'tenant-management', icon: BuildingIcon, label: 'Tenants', subItems: ['All Tenants', 'Active', 'Trial', 'Suspended'] },
          { id: 'subscription-plans', icon: CreditCard, label: 'Subscription Plans' },
          { id: 'tenants', icon: BuildingIcon, label: 'Subscriptions' },
          { id: 'reports', icon: BarChart3, label: 'Usage Analytics' },
          { id: 'admin', icon: Settings, label: 'Platform Settings' },
        ],
      };

    case 'SUPER_ADMIN':
      return {
        favorites: [
          { id: 'dashboard', icon: PieChart, label: 'Dashboard' },
          { id: 'users', icon: Users, label: 'Users' },
        ],
        dashboards: [
          { id: 'dashboard', icon: LayoutDashboard, label: 'Overview' },
          { id: 'analytics', icon: BarChart2, label: 'Analytics' },
          { id: 'reports', icon: BarChart3, label: 'Reports' },
          { id: 'monitoring', icon: Activity, label: 'Monitoring' },
        ],
        pages: [
          // Role Activity Monitors
          { id: 'sales-monitor', icon: Users, label: '📊 Sales Team Activity' },
          { id: 'partner-monitor', icon: Award, label: '📊 Partner Activity' },
          { id: 'vendor-monitor', icon: Truck, label: '📊 Vendor Activity' },
          // User Management
          { id: 'rbac', icon: Users, label: 'Users & Roles' },
          { id: 'audit-logs', icon: FileText, label: 'Audit Logs' },
          // Sales & CRM
          { id: 'leads', icon: Target, label: 'Leads' },
          { id: 'customers', icon: Users, label: 'Customers' },
          { id: 'bookings', icon: FileText, label: 'Bookings' },
          { id: 'site-visits', icon: Calendar, label: 'Site Visits' },
          // Properties & Projects
          { id: 'projects', icon: Folder, label: 'Projects' },
          { id: 'properties', icon: Building, label: 'Properties' },
          { id: 'inventory-matrix', icon: Grid3X3, label: 'Inventory Matrix' },
          { id: 'construction', icon: Hammer, label: 'Construction' },
          { id: 'construction-progress', icon: Activity, label: 'Construction Progress' },
          // Finance
          { id: 'payments', icon: DollarSign, label: 'Payments' },
          { id: 'commissions', icon: Award, label: 'Commissions' },
          { id: 'payment-gateway', icon: CreditCard, label: 'Payment Gateway' },
          { id: 'tally-integration', icon: Link2, label: 'Tally Integration' },
          // Marketing & Offers
          { id: 'offers', icon: Gift, label: 'Offers & Discounts' },
          // Partners & Vendors
          { id: 'channel-partners', icon: Award, label: 'Channel Partners' },
          { id: 'vendors', icon: Truck, label: 'Vendors' },
          // Legal & Compliance
          { id: 'kyc', icon: Shield, label: 'KYC' },
          { id: 'agreements', icon: FileSignature, label: 'Agreements' },
          { id: 'digital-signatures', icon: PenTool, label: 'Digital Signatures' },
          { id: 'cancellations', icon: XCircle, label: 'Cancellations' },
          { id: 'fraud', icon: AlertOctagon, label: 'Fraud Detection' },
          // Post Sales
          { id: 'handover', icon: Truck, label: 'Handover' },
          { id: 'warranty', icon: ClipboardCheck, label: 'Warranty' },
          { id: 'support', icon: Headphones, label: 'Support' },
          // System
          { id: 'tasks', icon: ClipboardList, label: 'Tasks' },
          { id: 'notifications', icon: Bell, label: 'Notifications' },
          { id: 'whatsapp-integration', icon: MessageCircle, label: 'WhatsApp Integration' },
          { id: 'gantt-timeline', icon: Calendar, label: 'Project Timeline' },
          { id: 'crud-demo', icon: FileText, label: 'CRUD Demo' },
          { id: 'admin', icon: Settings, label: 'Settings' },
        ],
      };

    case 'SALES_EXECUTIVE':
      return {
        favorites: [
          { id: 'dashboard', icon: PieChart, label: 'Dashboard' },
          { id: 'my-leads', icon: Target, label: 'My Leads' },
        ],
        dashboards: [
          { id: 'dashboard', icon: LayoutDashboard, label: 'My Dashboard' },
          { id: 'analytics', icon: BarChart2, label: 'My Analytics' },
        ],
        pages: [
          { id: 'my-leads', icon: Target, label: 'My Leads' },
          { id: 'my-customers', icon: Users, label: 'My Customers' },
          { id: 'my-bookings', icon: FileText, label: 'My Bookings' },
          { id: 'site-visit-scheduler', icon: Calendar, label: 'Site Visit Scheduler' },
          { id: 'quotation-generator', icon: PenTool, label: 'Quotation Generator' },
          { id: 'inventory-matrix', icon: Grid3X3, label: 'Inventory Matrix' },
          { id: 'properties', icon: Building, label: 'Properties' },
          { id: 'projects', icon: Folder, label: 'Projects' },
          { id: 'tasks', icon: ClipboardList, label: 'My Tasks' },
          { id: 'reports', icon: BarChart3, label: 'My Reports' },
        ],
      };

    case 'FINANCE_MANAGER':
      return {
        favorites: [
          { id: 'dashboard', icon: PieChart, label: 'Dashboard' },
          { id: 'payments-management', icon: IndianRupee, label: 'Payments' },
        ],
        dashboards: [
          { id: 'dashboard', icon: LayoutDashboard, label: 'Finance Overview' },
          { id: 'analytics', icon: BarChart2, label: 'Financial Analytics' },
        ],
        pages: [
          { id: 'payments-management', icon: IndianRupee, label: 'Payments' },
          { id: 'payment-collection', icon: Wallet, label: 'Payment Collection' },
          { id: 'demand-letter', icon: Send, label: 'Demand Letters' },
          { id: 'commissions-management', icon: Award, label: 'Commissions' },
          { id: 'collections', icon: Wallet, label: 'Collections' },
          { id: 'bookings', icon: FileText, label: 'Bookings' },
          { id: 'offers', icon: Gift, label: 'Offers & Discounts' },
          { id: 'reports', icon: BarChart3, label: 'Financial Reports' },
          { id: 'payment-gateway', icon: CreditCard, label: 'Payment Gateway' },
          { id: 'tally-integration', icon: Server, label: 'Tally Integration' },
        ],
      };

    case 'LEGAL_MANAGER':
      return {
        favorites: [
          { id: 'dashboard', icon: PieChart, label: 'Dashboard' },
          { id: 'kyc-management', icon: Shield, label: 'KYC' },
        ],
        dashboards: [
          { id: 'dashboard', icon: LayoutDashboard, label: 'Legal Overview' },
          { id: 'analytics', icon: BarChart2, label: 'Compliance Analytics' },
        ],
        pages: [
          { id: 'kyc-management', icon: Shield, label: 'KYC Management' },
          { id: 'kyc-documents', icon: FileText, label: 'KYC Documents' },
          { id: 'agreements-management', icon: FileSignature, label: 'Agreements' },
          { id: 'agreement-generator', icon: PenTool, label: 'Agreement Generator' },
          { id: 'digital-signatures', icon: FileSignature, label: 'Digital Signatures' },
          { id: 'documents-management', icon: FileText, label: 'Documents' },
          { id: 'compliance', icon: ClipboardCheck, label: 'Compliance' },
          { id: 'bookings', icon: FileText, label: 'Bookings' },
          { id: 'reports', icon: BarChart3, label: 'Reports' },
        ],
      };

    case 'CUSTOMER':
      return {
        favorites: [
          { id: 'dashboard', icon: PieChart, label: 'Dashboard' },
          { id: 'my-booking', icon: FileText, label: 'My Booking' },
        ],
        dashboards: [
          { id: 'dashboard', icon: LayoutDashboard, label: 'My Dashboard' },
        ],
        pages: [
          { id: 'my-booking', icon: FileText, label: 'My Booking' },
          { id: 'my-payments', icon: IndianRupee, label: 'My Payments' },
          { id: 'my-documents', icon: FileText, label: 'My Documents' },
          { id: 'my-support', icon: MessageSquare, label: 'Support Tickets' },
          { id: 'my-profile', icon: Users, label: 'My Profile' },
        ],
      };

    case 'CHANNEL_PARTNER':
      return {
        favorites: [
          { id: 'dashboard', icon: PieChart, label: 'Dashboard' },
          { id: 'partner-leads', icon: Target, label: 'My Leads' },
        ],
        dashboards: [
          { id: 'dashboard', icon: LayoutDashboard, label: 'Partner Dashboard' },
          { id: 'analytics', icon: BarChart2, label: 'My Analytics' },
        ],
        pages: [
          { id: 'partner-leads', icon: Target, label: 'My Leads' },
          { id: 'partner-bookings', icon: FileText, label: 'My Bookings' },
          { id: 'partner-commissions', icon: IndianRupee, label: 'My Commissions' },
          { id: 'quotation-generator', icon: FileText, label: 'Quotation Generator' },
          { id: 'inventory-matrix', icon: Grid3X3, label: 'Inventory Matrix' },
          { id: 'properties', icon: Building, label: 'Properties' },
          { id: 'projects', icon: Folder, label: 'Projects' },
          { id: 'partner-documents', icon: FileText, label: 'Documents' },
        ],
      };

    case 'VENDOR':
      return {
        favorites: [
          { id: 'dashboard', icon: PieChart, label: 'Dashboard' },
          { id: 'purchase-orders', icon: FileText, label: 'Purchase Orders' },
        ],
        dashboards: [
          { id: 'dashboard', icon: LayoutDashboard, label: 'Vendor Dashboard' },
        ],
        pages: [
          { id: 'purchase-orders', icon: FileText, label: 'Purchase Orders' },
          { id: 'invoices', icon: FileCheck, label: 'Invoices' },
          { id: 'vendor-payments', icon: IndianRupee, label: 'Payments' },
          { id: 'vendor-documents', icon: FileText, label: 'Documents' },
          { id: 'vendor-profile', icon: Users, label: 'My Profile' },
        ],
      };

    default:
      // Default to Sales Executive
      return {
        favorites: [
          { id: 'dashboard', icon: PieChart, label: 'Dashboard' },
        ],
        dashboards: [
          { id: 'dashboard', icon: LayoutDashboard, label: 'Overview' },
        ],
        pages: [
          { id: 'leads', icon: Target, label: 'Leads' },
          { id: 'customers', icon: Users, label: 'Customers' },
        ],
      };
  }
};

export default function ERPDashboard() {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(true);

  // UI state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeModule, setActiveModule] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  // Data state
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [dataLoading, setDataLoading] = useState(false);

  // View state
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'kanban'>('grid');

  // Check for existing session via API (cookies are sent automatically)
  const checkSession = useCallback(async () => {
    try {
      const response = await fetch('/api/v1/auth/me', {
        credentials: 'include', // Important: include cookies
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data?.user) {
          setUser(data.data.user);
          setIsAuthenticated(true);
          // Cache user in localStorage for faster subsequent loads
          localStorage.setItem('erp_user', JSON.stringify(data.data.user));
          return;
        }
      }
      
      // Session invalid, clear storage
      localStorage.removeItem('erp_user');
    } catch (err) {
      console.error('Session check failed:', err);
      // Try to use cached user data
      const storedUser = localStorage.getItem('erp_user');
      if (storedUser) {
        try {
          const u = JSON.parse(storedUser);
          setUser(u);
          setIsAuthenticated(true);
        } catch {
          localStorage.removeItem('erp_user');
        }
      }
    } finally {
      setInitializing(false);
    }
  }, []);

  // Initialize on mount
  useEffect(() => {
    const storedDarkMode = localStorage.getItem('erp_dark_mode');
    if (storedDarkMode) {
      setDarkMode(storedDarkMode === 'true');
    }
    
    checkSession();
  }, [checkSession]);

  // Apply dark mode
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('erp_dark_mode', String(darkMode));
  }, [darkMode]);

  // Keyboard shortcut for command palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fetch data when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated]);

  const fetchData = async () => {
    setDataLoading(true);
    try {
      const dashRes = await fetch('/api/erp?module=dashboard', {
        credentials: 'include',
      });
      if (dashRes.ok) {
        const data = await dashRes.json();
        setDashboardStats(data.data);
      }
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setDataLoading(false);
    }
  };

  const handleLogin = useCallback(async (email: string, password: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // Important: include cookies
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!data.success) {
        setError(data.error?.message || data.message || 'Login failed');
        setLoading(false);
        return;
      }

      // Store user data in localStorage for quick access
      // Tokens are handled via HttpOnly cookies automatically
      if (data.data?.user) {
        localStorage.setItem('erp_user', JSON.stringify(data.data.user));
        setUser(data.data.user);
        setIsAuthenticated(true);
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      // Call logout API to clear cookies
      await fetch('/api/v1/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (err) {
      console.error('Logout API error:', err);
    }
    
    // Clear local state
    localStorage.removeItem('erp_user');
    setIsAuthenticated(false);
    setUser(null);
  }, []);

  // Role-based access control
  const userPermissions = getUserPermissions(user);
  const roleAccess = useRoleAccess(user?.currentRole?.code, userPermissions);

  // Get role-specific navigation items
  const sidebarMenuItems = getRoleSpecificNavigation(user?.currentRole?.code || '');

  // Show loading during initialization
  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-white"></div>
      </div>
    );
  }

  // Login Screen
  if (!isAuthenticated) {
    return (
      <LoginScreen
        onLogin={handleLogin}
        loading={loading}
        error={error}
      />
    );
  }

  // Main Dashboard
  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950">
      {/* Sidebar - Independent scroll container */}
      <div className="flex-shrink-0 h-full">
        <AppSidebar
          isOpen={sidebarOpen}
          onToggle={() => setSidebarOpen(!sidebarOpen)}
          favorites={sidebarMenuItems.favorites}
          dashboards={sidebarMenuItems.dashboards}
          pages={sidebarMenuItems.pages}
          activeModule={activeModule}
          onModuleChange={setActiveModule}
          onLogout={handleLogout}
        />
      </div>

      {/* Main Content - Independent scroll container */}
      <main className="flex-1 flex flex-col h-full overflow-hidden min-w-0">
        {/* Header - Fixed */}
        <div className="flex-shrink-0">
          <AppHeader
            user={user}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode(!darkMode)}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            activeModule={activeModule}
            onOpenSidebar={() => setSidebarOpen(true)}
            onLogout={handleLogout}
            onOpenCommand={() => setCommandOpen(true)}
            notificationCount={dashboardStats?.tasks.pending || 0}
          />
        </div>

        {/* Content Area - Scrollable */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden scroll-smooth">
          <DashboardContent
            activeModule={activeModule}
            dataLoading={dataLoading}
            dashboardStats={dashboardStats}
            user={user}
            roleAccess={roleAccess}
            onModuleChange={setActiveModule}
          />
        </div>
      </main>
    </div>
  );
}

