'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Users,
  Building2,
  HardDrive,
  Activity,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Loader2,
} from 'lucide-react';
import { useUsageStats } from '@/hooks/use-erp-api';

// Types
interface UsageData {
  date: string;
  users: number;
  properties: number;
  storage: number;
  apiCalls: number;
}

interface TenantUsage {
  id: string;
  tenantId: string;
  tenantName: string;
  plan: string;
  users: number;
  maxUsers: number;
  properties: number;
  maxProperties: number;
  storageMB: number;
  maxStorageMB: number;
  apiCalls: number;
  emailsSent: number;
  smsSent: number;
}

interface UsageStats {
  totalUsers: number;
  totalProperties: number;
  totalStorageGB: number;
  totalApiCalls: number;
  usersGrowth: number;
  propertiesGrowth: number;
  storageGrowth: number;
  apiCallsGrowth: number;
}

// Utility functions
const formatNumber = (num: number) => {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toString();
};

const formatStorage = (mb: number) => {
  if (mb >= 1000) {
    return `${(mb / 1000).toFixed(1)} GB`;
  }
  return `${mb} MB`;
};

// Mock data
const mockUsageData: UsageData[] = [
  { date: '2024-01-01', users: 980, properties: 12500, storage: 38000, apiCalls: 45000 },
  { date: '2024-01-02', users: 1010, properties: 12800, storage: 39500, apiCalls: 48000 },
  { date: '2024-01-03', users: 1050, properties: 13100, storage: 40200, apiCalls: 52000 },
  { date: '2024-01-04', users: 1080, properties: 13400, storage: 41500, apiCalls: 55000 },
  { date: '2024-01-05', users: 1120, properties: 13800, storage: 42800, apiCalls: 58000 },
  { date: '2024-01-06', users: 1180, properties: 14200, storage: 44200, apiCalls: 62000 },
  { date: '2024-01-07', users: 1250, properties: 14600, storage: 45600, apiCalls: 68000 },
];

const mockTenantUsage: TenantUsage[] = [
  {
    id: '1',
    tenantId: 't1',
    tenantName: 'Sunrise Developers',
    plan: 'Professional',
    users: 25,
    maxUsers: 20,
    properties: 450,
    maxProperties: 500,
    storageMB: 4200,
    maxStorageMB: 5000,
    apiCalls: 12500,
    emailsSent: 450,
    smsSent: 120,
  },
  {
    id: '2',
    tenantId: 't2',
    tenantName: 'Metro Builders',
    plan: 'Enterprise',
    users: 5,
    maxUsers: 999,
    properties: 120,
    maxProperties: 999,
    storageMB: 850,
    maxStorageMB: 50000,
    apiCalls: 3200,
    emailsSent: 180,
    smsSent: 45,
  },
  {
    id: '3',
    tenantId: 't3',
    tenantName: 'Green Valley Properties',
    plan: 'Starter',
    users: 8,
    maxUsers: 5,
    properties: 85,
    maxProperties: 50,
    storageMB: 920,
    maxStorageMB: 1000,
    apiCalls: 8500,
    emailsSent: 320,
    smsSent: 85,
  },
  {
    id: '4',
    tenantId: 't4',
    tenantName: 'Skyline Group',
    plan: 'Custom',
    users: 150,
    maxUsers: 999,
    properties: 2500,
    maxProperties: 999,
    storageMB: 28500,
    maxStorageMB: 100000,
    apiCalls: 125000,
    emailsSent: 2800,
    smsSent: 750,
  },
  {
    id: '5',
    tenantId: 't5',
    tenantName: 'Prime Constructions',
    plan: 'Professional',
    users: 18,
    maxUsers: 20,
    properties: 220,
    maxProperties: 500,
    storageMB: 3800,
    maxStorageMB: 5000,
    apiCalls: 9800,
    emailsSent: 290,
    smsSent: 78,
  },
];

const mockUsageStats: UsageStats = {
  totalUsers: 1250,
  totalProperties: 15600,
  totalStorageGB: 45.6,
  totalApiCalls: 388000,
  usersGrowth: 8.5,
  propertiesGrowth: 12.3,
  storageGrowth: 15.2,
  apiCallsGrowth: 22.1,
};

export function UsageAnalytics() {
  const [loading, setLoading] = useState(true);
  const [usageData, setUsageData] = useState<UsageData[]>([]);
  const [tenantUsage, setTenantUsage] = useState<TenantUsage[]>([]);
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null);
  const [timeRange, setTimeRange] = useState('7d');
  const [sortBy, setSortBy] = useState<'users' | 'properties' | 'storage' | 'apiCalls'>('apiCalls');
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from API
  const { data: usageStatsData, isLoading } = useUsageStats({ period: timeRange });

  // Update data when API loads
  useEffect(() => {
    if (usageStatsData?.stats) {
      // Map API response
      setUsageStats({
        totalUsers: usageStatsData.stats.totalUsers,
        activeUsers: usageStatsData.stats.activeUsers,
        totalTenants: 15,
        totalStorage: usageStatsData.stats.storageUsed,
        totalApiCalls: usageStatsData.stats.apiCalls,
        avgSessionDuration: 12.5,
        userGrowth: 5.2,
        storageGrowth: 15.2,
        apiCallsGrowth: 22.1,
      });
      
      // Map usage history
      if (usageStatsData.usage) {
        const mappedUsage = usageStatsData.usage.map((u: { date: string; users: number; apiCalls: number }) => ({
          date: u.date,
          users: u.users,
          properties: 150,
          storage: 5000,
          apiCalls: u.apiCalls,
        }));
        setUsageData(mappedUsage);
      }
      
      setTenantUsage(mockTenantUsage);
      setUseRealData(true);
    }
    if (!isLoading) {
      setLoading(false);
    }
  }, [usageStatsData, isLoading]);

  // Sort tenant usage
  const sortedTenantUsage = [...tenantUsage].sort((a, b) => b[sortBy] - a[sortBy]);

  // Sort tenant usage
  const sortedTenantUsage = [...tenantUsage].sort((a, b) => b[sortBy] - a[sortBy]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Activity className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Usage Analytics
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Platform resource usage and analytics
          </p>
        </div>
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Select time range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
            <SelectItem value="1y">Last year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Usage Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Users</CardDescription>
            <CardTitle className="text-2xl">
              {usageStats?.totalUsers.toLocaleString('en-IN')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-gray-400" />
              {usageStats && usageStats.usersGrowth > 0 ? (
                <div className="flex items-center text-green-600 text-sm">
                  <ArrowUpRight className="h-3 w-3" />
                  {usageStats.usersGrowth}%
                </div>
              ) : (
                <div className="flex items-center text-red-600 text-sm">
                  <ArrowDownRight className="h-3 w-3" />
                  {Math.abs(usageStats?.usersGrowth || 0)}%
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Properties</CardDescription>
            <CardTitle className="text-2xl">
              {usageStats?.totalProperties.toLocaleString('en-IN')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-gray-400" />
              {usageStats && usageStats.propertiesGrowth > 0 ? (
                <div className="flex items-center text-green-600 text-sm">
                  <ArrowUpRight className="h-3 w-3" />
                  {usageStats.propertiesGrowth}%
                </div>
              ) : (
                <div className="flex items-center text-red-600 text-sm">
                  <ArrowDownRight className="h-3 w-3" />
                  {Math.abs(usageStats?.propertiesGrowth || 0)}%
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Storage Used</CardDescription>
            <CardTitle className="text-2xl">{usageStats?.totalStorageGB} GB</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-gray-400" />
              {usageStats && usageStats.storageGrowth > 0 ? (
                <div className="flex items-center text-green-600 text-sm">
                  <ArrowUpRight className="h-3 w-3" />
                  {usageStats.storageGrowth}%
                </div>
              ) : (
                <div className="flex items-center text-red-600 text-sm">
                  <ArrowDownRight className="h-3 w-3" />
                  {Math.abs(usageStats?.storageGrowth || 0)}%
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>API Calls</CardDescription>
            <CardTitle className="text-2xl">
              {formatNumber(usageStats?.totalApiCalls || 0)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-gray-400" />
              {usageStats && usageStats.apiCallsGrowth > 0 ? (
                <div className="flex items-center text-green-600 text-sm">
                  <ArrowUpRight className="h-3 w-3" />
                  {usageStats.apiCallsGrowth}%
                </div>
              ) : (
                <div className="flex items-center text-red-600 text-sm">
                  <ArrowDownRight className="h-3 w-3" />
                  {Math.abs(usageStats?.apiCallsGrowth || 0)}%
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Usage Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Users & Properties Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Users & Properties Growth</CardTitle>
            <CardDescription>Daily active users and property count</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={usageData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={(value) => value.slice(5)} />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="users"
                    stroke="#3b82f6"
                    fill="#93c5fd"
                    name="Users"
                  />
                  <Area
                    yAxisId="right"
                    type="monotone"
                    dataKey="properties"
                    stroke="#10b981"
                    fill="#6ee7b7"
                    name="Properties"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Storage & API Calls Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Storage & API Usage</CardTitle>
            <CardDescription>Storage consumption and API call volume</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={usageData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={(value) => value.slice(5)} />
                  <YAxis yAxisId="left" tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`} />
                  <YAxis yAxisId="right" orientation="right" tickFormatter={(value) => `${value}GB`} />
                  <Tooltip />
                  <Legend />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="apiCalls"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={{ fill: '#f59e0b' }}
                    name="API Calls"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="storage"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    dot={{ fill: '#8b5cf6' }}
                    name="Storage (MB)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Tenants by Usage */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Top Tenants by Usage</CardTitle>
              <CardDescription>Tenants sorted by resource consumption</CardDescription>
            </div>
            <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="apiCalls">API Calls</SelectItem>
                <SelectItem value="storageMB">Storage</SelectItem>
                <SelectItem value="users">Users</SelectItem>
                <SelectItem value="properties">Properties</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Users</TableHead>
                  <TableHead>Properties</TableHead>
                  <TableHead>Storage</TableHead>
                  <TableHead>API Calls</TableHead>
                  <TableHead>Emails</TableHead>
                  <TableHead>SMS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedTenantUsage.map((tenant) => (
                  <TableRow key={tenant.id}>
                    <TableCell>
                      <div className="font-medium">{tenant.tenantName}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{tenant.plan}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span>{tenant.users}</span>
                          <span className="text-gray-500">
                            /{tenant.maxUsers === 999 ? '∞' : tenant.maxUsers}
                          </span>
                        </div>
                        {tenant.maxUsers !== 999 && (
                          <Progress
                            value={(tenant.users / tenant.maxUsers) * 100}
                            className="h-1"
                          />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span>{tenant.properties}</span>
                          <span className="text-gray-500">
                            /{tenant.maxProperties === 999 ? '∞' : tenant.maxProperties}
                          </span>
                        </div>
                        {tenant.maxProperties !== 999 && (
                          <Progress
                            value={(tenant.properties / tenant.maxProperties) * 100}
                            className="h-1"
                          />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span>{formatStorage(tenant.storageMB)}</span>
                          <span className="text-gray-500">
                            /{formatStorage(tenant.maxStorageMB)}
                          </span>
                        </div>
                        <Progress
                          value={(tenant.storageMB / tenant.maxStorageMB) * 100}
                          className="h-1"
                        />
                      </div>
                    </TableCell>
                    <TableCell>{formatNumber(tenant.apiCalls)}</TableCell>
                    <TableCell>{tenant.emailsSent}</TableCell>
                    <TableCell>{tenant.smsSent}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Storage Distribution */}
      <Card>
        <CardHeader>
          <CardTitle>Storage Usage Distribution</CardTitle>
          <CardDescription>Storage consumption per tenant</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sortedTenantUsage.slice(0, 5).map((t) => ({
                  name: t.tenantName,
                  used: t.storageMB,
                  limit: t.maxStorageMB,
                }))}
                layout="vertical"
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tickFormatter={(value) => `${(value / 1000).toFixed(0)} GB`} />
                <YAxis type="category" dataKey="name" width={150} />
                <Tooltip formatter={(value: number) => [formatStorage(value), '']} />
                <Legend />
                <Bar dataKey="used" fill="#3b82f6" name="Used" radius={[0, 4, 4, 0]} />
                <Bar dataKey="limit" fill="#e5e7eb" name="Limit" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
