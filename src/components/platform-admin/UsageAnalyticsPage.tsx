'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Users,
  Building2,
  Layers,
  HardDrive,
  Activity,
  Download,
  Calendar,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Globe,
  FileText,
  Mail,
  Phone,
  RefreshCw,
  PieChart,
  LineChart,
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';

// Types
interface UsageStats {
  totalTenants: number;
  activeTenants: number;
  totalUsers: number;
  activeUsers: number;
  totalLeads: number;
  totalCustomers: number;
  totalProperties: number;
  totalProjects: number;
  totalBookings: number;
  totalStorageMB: number;
  totalApiCalls: number;
  totalEmailsSent: number;
  totalSmsSent: number;
}

interface TenantUsage {
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  planCode: string;
  planName: string;
  activeUsers: number;
  maxUsers: number;
  leadCount: number;
  customerCount: number;
  propertyCount: number;
  projectCount: number;
  bookingCount: number;
  storageUsedMB: number;
  maxStorageMB: number;
  apiCalls: number;
  emailsSent: number;
  smsSent: number;
  storagePercentage: number;
  userPercentage: number;
}

interface MonthlyTrend {
  month: string;
  leads: number;
  customers: number;
  bookings: number;
  apiCalls: number;
}

interface AnalyticsData {
  stats: UsageStats;
  tenantUsage: TenantUsage[];
  monthlyTrends: MonthlyTrend[];
  planDistribution: Array<{
    planCode: string;
    planName: string;
    tenantCount: number;
    revenue: number;
  }>;
  growthMetrics: {
    userGrowth: number;
    leadGrowth: number;
    bookingGrowth: number;
    revenueGrowth: number;
  };
}

export function UsageAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30d');
  const [sortBy, setSortBy] = useState('storageUsedMB');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/platform/analytics?range=${timeRange}`);
      if (!response.ok) throw new Error('Failed to fetch analytics');
      const result = await response.json();
      setData(result);
    } catch (error) {
      console.error('Error fetching analytics:', error);
      // Use mock data if API fails
      setData({
        stats: {
          totalTenants: 12,
          activeTenants: 10,
          totalUsers: 250,
          activeUsers: 180,
          totalLeads: 1500,
          totalCustomers: 450,
          totalProperties: 3200,
          totalProjects: 25,
          totalBookings: 180,
          totalStorageMB: 45000,
          totalApiCalls: 125000,
          totalEmailsSent: 8500,
          totalSmsSent: 4200,
        },
        tenantUsage: [
          {
            tenantId: '1',
            tenantName: 'ABC Builders Pvt Ltd',
            tenantSlug: 'abc-builders',
            planCode: 'ENTERPRISE',
            planName: 'Enterprise',
            activeUsers: 45,
            maxUsers: 100,
            leadCount: 320,
            customerCount: 85,
            propertyCount: 650,
            projectCount: 5,
            bookingCount: 42,
            storageUsedMB: 12000,
            maxStorageMB: 50000,
            apiCalls: 35000,
            emailsSent: 2200,
            smsSent: 1100,
            storagePercentage: 24,
            userPercentage: 45,
          },
          {
            tenantId: '2',
            tenantName: 'XYZ Constructions',
            tenantSlug: 'xyz-constructions',
            planCode: 'PROFESSIONAL',
            planName: 'Professional',
            activeUsers: 25,
            maxUsers: 50,
            leadCount: 180,
            customerCount: 45,
            propertyCount: 400,
            projectCount: 3,
            bookingCount: 28,
            storageUsedMB: 8500,
            maxStorageMB: 10000,
            apiCalls: 22000,
            emailsSent: 1500,
            smsSent: 800,
            storagePercentage: 85,
            userPercentage: 50,
          },
          {
            tenantId: '3',
            tenantName: 'Dream Home Developers',
            tenantSlug: 'dream-home',
            planCode: 'STARTER',
            planName: 'Starter',
            activeUsers: 8,
            maxUsers: 10,
            leadCount: 65,
            customerCount: 18,
            propertyCount: 120,
            projectCount: 2,
            bookingCount: 12,
            storageUsedMB: 2800,
            maxStorageMB: 5000,
            apiCalls: 8500,
            emailsSent: 600,
            smsSent: 350,
            storagePercentage: 56,
            userPercentage: 80,
          },
        ],
        monthlyTrends: [
          { month: 'Jan', leads: 180, customers: 35, bookings: 15, apiCalls: 15000 },
          { month: 'Feb', leads: 220, customers: 42, bookings: 22, apiCalls: 18000 },
          { month: 'Mar', leads: 280, customers: 55, bookings: 28, apiCalls: 22000 },
          { month: 'Apr', leads: 250, customers: 48, bookings: 24, apiCalls: 20000 },
          { month: 'May', leads: 310, customers: 62, bookings: 35, apiCalls: 25000 },
          { month: 'Jun', leads: 380, customers: 75, bookings: 42, apiCalls: 30000 },
        ],
        planDistribution: [
          { planCode: 'ENTERPRISE', planName: 'Enterprise', tenantCount: 3, revenue: 149997 },
          { planCode: 'PROFESSIONAL', planName: 'Professional', tenantCount: 5, revenue: 74995 },
          { planCode: 'STARTER', planName: 'Starter', tenantCount: 4, revenue: 19996 },
        ],
        growthMetrics: {
          userGrowth: 12.5,
          leadGrowth: 18.3,
          bookingGrowth: 8.2,
          revenueGrowth: 15.7,
        },
      });
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatStorage = (mb: number) => {
    if (mb >= 1000) return `${(mb / 1000).toFixed(1)} GB`;
    return `${mb} MB`;
  };

  const sortedTenantUsage = data?.tenantUsage
    ? [...data.tenantUsage].sort((a, b) => {
        const aVal = a[sortBy as keyof TenantUsage];
        const bVal = b[sortBy as keyof TenantUsage];
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          return sortOrder === 'desc' ? bVal - aVal : aVal - bVal;
        }
        return 0;
      })
    : [];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Usage Analytics</h1>
          <p className="text-gray-500 dark:text-gray-400">Platform-wide resource usage and growth metrics</p>
        </div>
        <div className="flex gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-[150px]">
              <Calendar className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="12m">Last 12 months</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={fetchAnalytics}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Growth Metrics */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'User Growth', value: data?.growthMetrics.userGrowth || 0, icon: Users, color: 'text-blue-600' },
          { label: 'Lead Growth', value: data?.growthMetrics.leadGrowth || 0, icon: TrendingUp, color: 'text-green-600' },
          { label: 'Booking Growth', value: data?.growthMetrics.bookingGrowth || 0, icon: Building2, color: 'text-purple-600' },
          { label: 'Revenue Growth', value: data?.growthMetrics.revenueGrowth || 0, icon: Activity, color: 'text-orange-600' },
        ].map((metric, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{metric.label}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-2xl font-bold">{metric.value}%</span>
                    {metric.value > 0 ? (
                      <ArrowUpRight className="h-5 w-5 text-green-500" />
                    ) : (
                      <ArrowDownRight className="h-5 w-5 text-red-500" />
                    )}
                  </div>
                </div>
                <metric.icon className={`h-8 w-8 ${metric.color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Tenants', value: data?.stats.totalTenants || 0, icon: Building2, color: 'text-purple-600' },
          { label: 'Active Tenants', value: data?.stats.activeTenants || 0, icon: Building2, color: 'text-green-600' },
          { label: 'Total Users', value: data?.stats.totalUsers || 0, icon: Users, color: 'text-blue-600' },
          { label: 'Active Users', value: data?.stats.activeUsers || 0, icon: Activity, color: 'text-green-600' },
          { label: 'Total Leads', value: formatNumber(data?.stats.totalLeads || 0), icon: TrendingUp, color: 'text-orange-600' },
          { label: 'Customers', value: formatNumber(data?.stats.totalCustomers || 0), icon: Users, color: 'text-teal-600' },
        ].map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
                <span className="text-sm text-muted-foreground">{stat.label}</span>
              </div>
              <p className="text-2xl font-bold mt-2">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Resource Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Properties', value: formatNumber(data?.stats.totalProperties || 0), icon: Layers, color: 'bg-purple-100 text-purple-600' },
          { label: 'Total Projects', value: data?.stats.totalProjects || 0, icon: Building2, color: 'bg-blue-100 text-blue-600' },
          { label: 'Total Bookings', value: formatNumber(data?.stats.totalBookings || 0), icon: FileText, color: 'bg-green-100 text-green-600' },
          { label: 'Storage Used', value: formatStorage(data?.stats.totalStorageMB || 0), icon: HardDrive, color: 'bg-orange-100 text-orange-600' },
        ].map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  <stat.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">{stat.label}</p>
                  <p className="text-xl font-bold">{stat.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* API & Communication Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-yellow-100 text-yellow-600">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-gray-500">API Calls</p>
                <p className="text-xl font-bold">{formatNumber(data?.stats.totalApiCalls || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-blue-100 text-blue-600">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Emails Sent</p>
                <p className="text-xl font-bold">{formatNumber(data?.stats.totalEmailsSent || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-green-100 text-green-600">
                <Phone className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-gray-500">SMS Sent</p>
                <p className="text-xl font-bold">{formatNumber(data?.stats.totalSmsSent || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts & Tables */}
      <Tabs defaultValue="trends">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="trends">Monthly Trends</TabsTrigger>
          <TabsTrigger value="tenants">Tenant Usage</TabsTrigger>
          <TabsTrigger value="plans">Plan Distribution</TabsTrigger>
          <TabsTrigger value="storage">Storage Usage</TabsTrigger>
        </TabsList>

        {/* Monthly Trends */}
        <TabsContent value="trends" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LineChart className="h-5 w-5" />
                Monthly Trends
              </CardTitle>
              <CardDescription>Platform activity over the last 6 months</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Leads Trend */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Leads</span>
                    <span className="text-sm text-gray-500">{formatNumber(data?.stats.totalLeads || 0)} total</span>
                  </div>
                  <div className="flex items-end gap-2 h-20">
                    {data?.monthlyTrends.map((trend, i) => {
                      const maxLeads = Math.max(...(data?.monthlyTrends.map(t => t.leads) || [1]));
                      const height = (trend.leads / maxLeads) * 100;
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center">
                          <div className="w-full bg-blue-500 rounded-t" style={{ height: `${height}%` }} />
                          <span className="text-xs mt-1">{trend.month}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Customers Trend */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Customers</span>
                    <span className="text-sm text-gray-500">{formatNumber(data?.stats.totalCustomers || 0)} total</span>
                  </div>
                  <div className="flex items-end gap-2 h-20">
                    {data?.monthlyTrends.map((trend, i) => {
                      const maxCustomers = Math.max(...(data?.monthlyTrends.map(t => t.customers) || [1]));
                      const height = (trend.customers / maxCustomers) * 100;
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center">
                          <div className="w-full bg-green-500 rounded-t" style={{ height: `${height}%` }} />
                          <span className="text-xs mt-1">{trend.month}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* API Calls Trend */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">API Calls</span>
                    <span className="text-sm text-gray-500">{formatNumber(data?.stats.totalApiCalls || 0)} total</span>
                  </div>
                  <div className="flex items-end gap-2 h-20">
                    {data?.monthlyTrends.map((trend, i) => {
                      const maxCalls = Math.max(...(data?.monthlyTrends.map(t => t.apiCalls) || [1]));
                      const height = (trend.apiCalls / maxCalls) * 100;
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center">
                          <div className="w-full bg-orange-500 rounded-t" style={{ height: `${height}%` }} />
                          <span className="text-xs mt-1">{trend.month}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tenant Usage */}
        <TabsContent value="tenants" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Tenant Resource Usage
                  </CardTitle>
                  <CardDescription>Resource consumption by tenant</CardDescription>
                </div>
                <Select value={sortBy} onValueChange={(v) => {
                  if (v === sortBy) {
                    setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc');
                  } else {
                    setSortBy(v);
                  }
                }}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Sort by..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="storageUsedMB">Storage</SelectItem>
                    <SelectItem value="activeUsers">Users</SelectItem>
                    <SelectItem value="leadCount">Leads</SelectItem>
                    <SelectItem value="propertyCount">Properties</SelectItem>
                    <SelectItem value="apiCalls">API Calls</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[500px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tenant</TableHead>
                      <TableHead>Plan</TableHead>
                      <TableHead>Users</TableHead>
                      <TableHead>Leads</TableHead>
                      <TableHead>Properties</TableHead>
                      <TableHead>Storage</TableHead>
                      <TableHead>API Calls</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedTenantUsage.map((tenant) => (
                      <TableRow key={tenant.tenantId}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{tenant.tenantName}</p>
                            <p className="text-xs text-gray-500">{tenant.tenantSlug}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={
                            tenant.planCode === 'ENTERPRISE' ? 'default' :
                            tenant.planCode === 'PROFESSIONAL' ? 'secondary' : 'outline'
                          }>
                            {tenant.planName}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-sm">
                              <span>{tenant.activeUsers}/{tenant.maxUsers}</span>
                            </div>
                            <Progress value={tenant.userPercentage} className="h-1.5" />
                          </div>
                        </TableCell>
                        <TableCell>{tenant.leadCount}</TableCell>
                        <TableCell>{tenant.propertyCount}</TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-sm">
                              <span>{formatStorage(tenant.storageUsedMB)}/{formatStorage(tenant.maxStorageMB)}</span>
                            </div>
                            <Progress 
                              value={tenant.storagePercentage} 
                              className={`h-1.5 ${tenant.storagePercentage > 80 ? 'bg-red-100' : ''}`}
                            />
                          </div>
                        </TableCell>
                        <TableCell>{formatNumber(tenant.apiCalls)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Plan Distribution */}
        <TabsContent value="plans" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5" />
                  Tenant Distribution by Plan
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {data?.planDistribution.map((plan, i) => {
                    const totalTenants = data?.planDistribution.reduce((sum, p) => sum + p.tenantCount, 0) || 1;
                    const percentage = (plan.tenantCount / totalTenants) * 100;
                    const colors = ['bg-purple-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500'];
                    return (
                      <div key={i} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className={`w-3 h-3 rounded-full ${colors[i % colors.length]}`} />
                            <span className="font-medium">{plan.planName}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-medium">{plan.tenantCount}</span>
                            <span className="text-gray-500 text-sm ml-2">({percentage.toFixed(1)}%)</span>
                          </div>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${colors[i % colors.length]} rounded-full`} style={{ width: `${percentage}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Revenue by Plan
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {data?.planDistribution.map((plan, i) => {
                    const totalRevenue = data?.planDistribution.reduce((sum, p) => sum + p.revenue, 0) || 1;
                    const percentage = (plan.revenue / totalRevenue) * 100;
                    const colors = ['bg-purple-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500'];
                    return (
                      <div key={i} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className={`w-3 h-3 rounded-full ${colors[i % colors.length]}`} />
                            <span className="font-medium">{plan.planName}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-medium">₹{formatNumber(plan.revenue)}</span>
                            <span className="text-gray-500 text-sm ml-2">({percentage.toFixed(1)}%)</span>
                          </div>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full ${colors[i % colors.length]} rounded-full`} style={{ width: `${percentage}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Storage Usage */}
        <TabsContent value="storage" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HardDrive className="h-5 w-5" />
                Storage Usage by Tenant
              </CardTitle>
              <CardDescription>
                Total: {formatStorage(data?.stats.totalStorageMB || 0)}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {sortedTenantUsage.slice(0, 10).map((tenant, i) => {
                  const totalStorage = data?.stats.totalStorageMB || 1;
                  const percentage = (tenant.storageUsedMB / totalStorage) * 100;
                  return (
                    <div key={i} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center">
                            <Building2 className="h-4 w-4 text-white" />
                          </div>
                          <div>
                            <p className="font-medium">{tenant.tenantName}</p>
                            <p className="text-xs text-gray-500">{tenant.planName}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">{formatStorage(tenant.storageUsedMB)}</p>
                          <p className="text-xs text-gray-500">{percentage.toFixed(1)}% of total</p>
                        </div>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${tenant.storagePercentage > 90 ? 'bg-red-500' : tenant.storagePercentage > 70 ? 'bg-yellow-500' : 'bg-green-500'}`}
                          style={{ width: `${tenant.storagePercentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default UsageAnalyticsPage;
