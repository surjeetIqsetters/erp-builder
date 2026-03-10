'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Building2,
  Users,
  IndianRupee,
  TrendingUp,
  UserPlus,
  Settings,
  Crown,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  CreditCard,
  BarChart3
} from 'lucide-react';

interface PlatformStats {
  tenants: {
    total: number;
    active: number;
    trial: number;
    suspended: number;
    recent: number;
  };
  revenue: {
    mrr: number;
    monthlyRevenue: Record<string, number>;
  };
  users: {
    total: number;
  };
  resources: {
    leads: number;
    customers: number;
    properties: number;
    bookings: number;
  };
  plans: Array<{
    id: string;
    name: string;
    code: string;
    priceMonthly: number;
    subscribers: number;
  }>;
}

interface PlatformAdminDashboardProps {
  onNavigate: (view: string) => void;
}

export function PlatformAdminDashboard({ onNavigate }: PlatformAdminDashboardProps) {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/platform/stats');
      if (!response.ok) throw new Error('Failed to fetch stats');
      const data = await response.json();
      setStats(data);
    } catch (err) {
      setError('Failed to load platform statistics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 text-red-600 p-4 rounded-lg">{error}</div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Companies',
      value: stats?.tenants.total || 0,
      change: `+${stats?.tenants.recent || 0} this month`,
      positive: true,
      icon: Building2,
      color: 'bg-blue-500'
    },
    {
      title: 'Active Subscriptions',
      value: stats?.tenants.active || 0,
      subtitle: `${stats?.tenants.trial || 0} on trial`,
      icon: CreditCard,
      color: 'bg-green-500'
    },
    {
      title: 'Monthly Revenue',
      value: formatCurrency(stats?.revenue.mrr || 0),
      subtitle: 'MRR',
      icon: IndianRupee,
      color: 'bg-emerald-500'
    },
    {
      title: 'Total Users',
      value: formatNumber(stats?.users.total || 0),
      subtitle: 'Across all companies',
      icon: Users,
      color: 'bg-purple-500'
    }
  ];

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Platform Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400">Overview of all companies and subscriptions</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => onNavigate('plans')}>
            <Settings className="h-4 w-4 mr-2" />
            Manage Plans
          </Button>
          <Button onClick={() => onNavigate('tenants')}>
            <UserPlus className="h-4 w-4 mr-2" />
            Add Company
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <Card key={index} className="relative overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{stat.title}</p>
                  <p className="text-2xl font-bold mt-1">{stat.value}</p>
                  {stat.subtitle && (
                    <p className="text-xs text-gray-400 mt-1">{stat.subtitle}</p>
                  )}
                  {stat.change && (
                    <p className={`text-xs mt-1 flex items-center ${stat.positive ? 'text-green-500' : 'text-red-500'}`}>
                      {stat.positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                      {stat.change}
                    </p>
                  )}
                </div>
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  <stat.icon className="h-5 w-5 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Subscription Plans */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Crown className="h-5 w-5 text-yellow-500" />
              Subscription Plans
            </CardTitle>
            <CardDescription>Distribution across plans</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats?.plans.map((plan) => (
              <div key={plan.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <div>
                    <p className="font-medium">{plan.name}</p>
                    <p className="text-xs text-gray-500">{formatCurrency(plan.priceMonthly)}/mo</p>
                  </div>
                </div>
                <Badge variant="secondary">{plan.subscribers} companies</Badge>
              </div>
            ))}
            <Button variant="outline" className="w-full mt-4" onClick={() => onNavigate('plans')}>
              Manage Plans
            </Button>
          </CardContent>
        </Card>

        {/* Resource Usage */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-purple-500" />
              Platform Resources
            </CardTitle>
            <CardDescription>Total across all companies</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                <p className="text-xs text-blue-600 dark:text-blue-400">Leads</p>
                <p className="text-xl font-bold text-blue-700 dark:text-blue-300">
                  {formatNumber(stats?.resources.leads || 0)}
                </p>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                <p className="text-xs text-green-600 dark:text-green-400">Customers</p>
                <p className="text-xl font-bold text-green-700 dark:text-green-300">
                  {formatNumber(stats?.resources.customers || 0)}
                </p>
              </div>
              <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg">
                <p className="text-xs text-purple-600 dark:text-purple-400">Properties</p>
                <p className="text-xl font-bold text-purple-700 dark:text-purple-300">
                  {formatNumber(stats?.resources.properties || 0)}
                </p>
              </div>
              <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg">
                <p className="text-xs text-orange-600 dark:text-orange-400">Bookings</p>
                <p className="text-xl font-bold text-orange-700 dark:text-orange-300">
                  {formatNumber(stats?.resources.bookings || 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tenant Status */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="h-5 w-5 text-green-500" />
              Company Status
            </CardTitle>
            <CardDescription>Current tenant distribution</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                  <span className="text-sm">Active</span>
                </div>
                <span className="font-medium">{stats?.tenants.active || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                  <span className="text-sm">Trial</span>
                </div>
                <span className="font-medium">{stats?.tenants.trial || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  <span className="text-sm">Suspended</span>
                </div>
                <span className="font-medium">{stats?.tenants.suspended || 0}</span>
              </div>
            </div>
            <Button variant="outline" className="w-full mt-4" onClick={() => onNavigate('tenants')}>
              View All Companies
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => onNavigate('tenants')}>
              <Building2 className="h-5 w-5" />
              <span>Manage Companies</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => onNavigate('plans')}>
              <Crown className="h-5 w-5" />
              <span>Subscription Plans</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => onNavigate('billing')}>
              <CreditCard className="h-5 w-5" />
              <span>Billing & Invoices</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => onNavigate('analytics')}>
              <TrendingUp className="h-5 w-5" />
              <span>Analytics</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default PlatformAdminDashboard;
