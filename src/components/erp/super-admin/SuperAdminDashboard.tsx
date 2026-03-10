'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
  Button, Input, Badge, Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogDescription, Select, Label, Textarea,
  Tabs, TabsContent, TabsList, TabsTrigger,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  Progress, ScrollArea, Avatar, Separator, Switch,
} from '@/components/ui';
import {
  Building2, Users, DollarSign, TrendingUp, TrendingDown,
  Plus, Search, Filter, MoreVertical, Eye, Edit, Trash2,
  CreditCard, Activity, Server, Database, Globe, Shield,
  BarChart3, PieChart, LineChart, ArrowUpRight, ArrowDownRight,
  Calendar, Clock, CheckCircle, XCircle, AlertTriangle,
  FileText, Download, RefreshCw, Settings, Bell,
} from 'lucide-react';
import {
  LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart as RechartsPieChart, Pie, Cell,
  BarChart as RechartsBarChart, Bar, Legend, Area, AreaChart,
} from 'recharts';

// Format currency
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

// Format number with commas
const formatNumber = (num: number) => {
  return new Intl.NumberFormat('en-IN').format(num);
};

// Status colors
const STATUS_COLORS: Record<string, string> = {
  TRIAL: 'bg-blue-500',
  ACTIVE: 'bg-green-500',
  SUSPENDED: 'bg-yellow-500',
  CANCELLED: 'bg-red-500',
  PENDING: 'bg-gray-500',
};

const CHART_COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

// Stats Card Component
function StatsCard({
  title,
  value,
  change,
  changeType,
  icon: Icon,
  description,
}: {
  title: string;
  value: string | number;
  change?: number;
  changeType?: 'up' | 'down';
  icon: any;
  description?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
          {title}
        </CardTitle>
        <div className="h-8 w-8 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
          <Icon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {change !== undefined && (
          <div className="flex items-center text-xs mt-1">
            {changeType === 'up' ? (
              <ArrowUpRight className="h-3 w-3 text-green-500 mr-1" />
            ) : (
              <ArrowDownRight className="h-3 w-3 text-red-500 mr-1" />
            )}
            <span className={changeType === 'up' ? 'text-green-500' : 'text-red-500'}>
              {change}% from last month
            </span>
          </div>
        )}
        {description && (
          <p className="text-xs text-gray-500 mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

// Main Super Admin Dashboard
export function SuperAdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('overview');

  // Fetch stats
  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch('/api/super-admin/stats');
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  }, []);

  // Fetch plans
  const fetchPlans = useCallback(async () => {
    try {
      const response = await fetch('/api/super-admin/plans');
      const data = await response.json();
      if (data.success) {
        setPlans(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch plans:', error);
    }
  }, []);

  // Fetch tenants
  const fetchTenants = useCallback(async () => {
    try {
      const response = await fetch('/api/super-admin/tenants?limit=100');
      const data = await response.json();
      if (data.success) {
        setTenants(data.data.tenants);
      }
    } catch (error) {
      console.error('Failed to fetch tenants:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchStats(), fetchPlans(), fetchTenants()]);
  }, [fetchStats, fetchPlans, fetchTenants]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Super Admin Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400">
            Manage all companies, subscriptions, and billing
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => fetchStats()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Tenant
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Monthly Recurring Revenue"
          value={formatCurrency(stats?.revenue?.mrr || 0)}
          change={12}
          changeType="up"
          icon={DollarSign}
          description="Active subscriptions"
        />
        <StatsCard
          title="Total Tenants"
          value={formatNumber(stats?.tenants?.total || 0)}
          description={`${stats?.tenants?.active || 0} active`}
          icon={Building2}
        />
        <StatsCard
          title="Total Users"
          value={formatNumber(stats?.usage?.totalUsers || 0)}
          description="Across all tenants"
          icon={Users}
        />
        <StatsCard
          title="Revenue This Month"
          value={formatCurrency(stats?.revenue?.thisMonth || 0)}
          change={8}
          changeType="up"
          icon={TrendingUp}
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Trial Tenants"
          value={stats?.tenants?.trial || 0}
          icon={Clock}
        />
        <StatsCard
          title="Suspended"
          value={stats?.tenants?.suspended || 0}
          icon={AlertTriangle}
        />
        <StatsCard
          title="Total Properties"
          value={formatNumber(stats?.usage?.totalProperties || 0)}
          icon={Database}
        />
        <StatsCard
          title="Annual Revenue"
          value={formatCurrency(stats?.revenue?.arr || 0)}
          icon={TrendingUp}
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
            <CardDescription>Monthly revenue over the last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats?.revenue?.chart || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis tickFormatter={(value) => `₹${value / 1000}k`} />
                  <Tooltip formatter={(value: any) => formatCurrency(value)} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#0088FE"
                    fill="#0088FE"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Tenant Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Tenant Distribution</CardTitle>
            <CardDescription>Tenants by subscription plan</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={stats?.distribution || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="count"
                    nameKey="name"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {stats?.distribution?.map((_: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Tenants & Payments */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Recent Tenants */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Tenants</CardTitle>
                <CardDescription>Latest company signups</CardDescription>
              </div>
              <Button variant="outline" size="sm">View All</Button>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px]">
              <div className="space-y-4">
                {stats?.recentTenants?.map((tenant: any) => (
                  <div
                    key={tenant.id}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-gray-500" />
                      </div>
                      <div>
                        <p className="font-medium">{tenant.name}</p>
                        <p className="text-sm text-gray-500">{tenant.email}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge
                        variant="secondary"
                        className={`${STATUS_COLORS[tenant.status]} text-white`}
                      >
                        {tenant.status}
                      </Badge>
                      <p className="text-xs text-gray-500 mt-1">{tenant.plan}</p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Recent Payments */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Payments</CardTitle>
                <CardDescription>Latest successful payments</CardDescription>
              </div>
              <Button variant="outline" size="sm">View All</Button>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px]">
              <div className="space-y-4">
                {stats?.recentPayments?.map((payment: any) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between p-3 rounded-lg border"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                        <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                      </div>
                      <div>
                        <p className="font-medium">{payment.tenant}</p>
                        <p className="text-sm text-gray-500">{payment.paymentNumber}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-600">
                        {formatCurrency(payment.amount)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(payment.paidAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Plans Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Subscription Plans</CardTitle>
              <CardDescription>Available plans and subscriber counts</CardDescription>
            </div>
            <Button variant="outline" size="sm">
              <Settings className="h-4 w-4 mr-2" />
              Manage Plans
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            {plans.map((plan) => (
              <Card key={plan.id} className="relative overflow-hidden">
                {plan.code === 'PROFESSIONAL' && (
                  <div className="absolute top-0 right-0 bg-blue-500 text-white text-xs px-2 py-1 rounded-bl">
                    Popular
                  </div>
                )}
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">{plan.name}</CardTitle>
                  <CardDescription>{plan.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {plan.priceMonthly > 0 ? formatCurrency(plan.priceMonthly) : 'Custom'}
                    {plan.priceMonthly > 0 && (
                      <span className="text-sm font-normal text-gray-500">/month</span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <Badge variant="secondary">{plan.subscribers} subscribers</Badge>
                  </div>
                  <div className="mt-3 text-xs text-gray-500">
                    <div>Max Users: {plan.maxUsers === -1 ? 'Unlimited' : plan.maxUsers}</div>
                    <div>Max Properties: {plan.maxProperties === -1 ? 'Unlimited' : plan.maxProperties}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default SuperAdminDashboard;
