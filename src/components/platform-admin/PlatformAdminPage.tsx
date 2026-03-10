'use client';

import { useState } from 'react';
import { PlatformAdminDashboard } from './PlatformAdminDashboard';
import { TenantManagementPage } from './TenantManagementPage';
import { SubscriptionPlansPage } from './SubscriptionPlansPage';
import { UsageAnalyticsPage } from './UsageAnalyticsPage';
import { BillingManagementPage } from './BillingManagementPage';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard,
  Building2,
  Crown,
  CreditCard,
  BarChart3,
  Settings
} from 'lucide-react';

type View = 'dashboard' | 'tenants' | 'plans' | 'billing' | 'analytics';

export function PlatformAdminPage() {
  const [currentView, setCurrentView] = useState<View>('dashboard');

  const handleNavigate = (view: string) => {
    setCurrentView(view as View);
  };

  const renderContent = () => {
    switch (currentView) {
      case 'dashboard':
        return <PlatformAdminDashboard onNavigate={handleNavigate} />;
      case 'tenants':
        return <TenantManagementPage />;
      case 'plans':
        return <SubscriptionPlansPage />;
      case 'billing':
        return <BillingManagementPage />;
      case 'analytics':
        return <UsageAnalyticsPage />;
      default:
        return <PlatformAdminDashboard onNavigate={handleNavigate} />;
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tenants', label: 'Tenants', icon: Building2 },
    { id: 'plans', label: 'Plans', icon: Crown },
    { id: 'billing', label: 'Billing', icon: CreditCard },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      {/* Sidebar */}
      <div className="w-64 border-r bg-gray-50 dark:bg-gray-900 flex flex-col">
        <div className="p-4 border-b">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
              <Crown className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="font-semibold text-sm">Platform Owner</p>
              <p className="text-xs text-gray-500">Multi-tenant SaaS</p>
            </div>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <Button
              key={item.id}
              variant={currentView === item.id ? 'secondary' : 'ghost'}
              className={`w-full justify-start ${
                currentView === item.id ? 'bg-white dark:bg-gray-800 shadow-sm' : ''
              }`}
              onClick={() => setCurrentView(item.id as View)}
            >
              <item.icon className="h-4 w-4 mr-3" />
              {item.label}
            </Button>
          ))}
        </nav>

        <div className="p-4 border-t">
          <Button variant="ghost" className="w-full justify-start text-gray-600">
            <Settings className="h-4 w-4 mr-3" />
            Settings
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto bg-white dark:bg-gray-950">
        {renderContent()}
      </div>
    </div>
  );
}

export default PlatformAdminPage;
