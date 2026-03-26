/**
 * ============================================
 * ADVANCED ANALYTICS DASHBOARD
 * ============================================
 * 
 * Real-time analytics dashboard with charts and KPIs
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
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
  IndianRupee,
  Calendar,
  Target,
  BarChart3,
  PieChart,
  Activity,
  RefreshCw,
  Download,
  TrendingUp,
  TrendingDown,
  Loader2,
} from 'lucide-react';
import { useDashboardStats, useSalesReport, useRevenueReport } from '@/hooks/use-erp-api';

// ============================================
// TYPES
// ============================================

interface KPICard {
  title: string;
  value: string | number;
  change: number;
  changeLabel: string;
  icon: React.ElementType;
  trend: 'up' | 'down' | 'neutral';
}

interface ChartData {
  name: string;
  value: number;
  color?: string;
}

interface FunnelStage {
  stage: string;
  count: number;
  percentage: number;
}

// ============================================
// MOCK DATA
// ============================================

const mockKPIs: KPICard[] = [
  {
    title: 'Total Revenue',
    value: '₹45.2 Cr',
    change: 12.5,
    changeLabel: 'vs last month',
    icon: IndianRupee,
    trend: 'up',
  },
  {
    title: 'Units Sold',
    value: 156,
    change: 8.3,
    changeLabel: 'vs last month',
    icon: Building2,
    trend: 'up',
  },
  {
    title: 'Active Leads',
    value: 482,
    change: -2.1,
    changeLabel: 'vs last month',
    icon: Users,
    trend: 'down',
  },
  {
    title: 'Conversion Rate',
    value: '24.8%',
    change: 5.2,
    changeLabel: 'vs last month',
    icon: Target,
    trend: 'up',
  },
];

const mockSalesData: ChartData[] = [
  { name: 'Jan', value: 42000000, color: '#22c55e' },
  { name: 'Feb', value: 38000000, color: '#22c55e' },
  { name: 'Mar', value: 55000000, color: '#22c55e' },
  { name: 'Apr', value: 47000000, color: '#22c55e' },
  { name: 'May', value: 62000000, color: '#22c55e' },
  { name: 'Jun', value: 58000000, color: '#22c55e' },
];

const mockLeadSources: ChartData[] = [
  { name: 'Website', value: 35, color: '#3b82f6' },
  { name: 'Referral', value: 25, color: '#22c55e' },
  { name: 'Walk-in', value: 20, color: '#f59e0b' },
  { name: 'Social Media', value: 12, color: '#ec4899' },
  { name: 'Other', value: 8, color: '#6b7280' },
];

const mockFunnel: FunnelStage[] = [
  { stage: 'Leads', count: 1000, percentage: 100 },
  { stage: 'Qualified', count: 450, percentage: 45 },
  { stage: 'Site Visit', count: 280, percentage: 28 },
  { stage: 'Negotiation', count: 120, percentage: 12 },
  { stage: 'Booked', count: 85, percentage: 8.5 },
];

const mockTeamPerformance = [
  { name: 'Rahul Sharma', bookings: 12, revenue: 82000000, target: 100000000 },
  { name: 'Priya Singh', bookings: 10, revenue: 68000000, target: 100000000 },
  { name: 'Amit Patel', bookings: 8, revenue: 55000000, target: 80000000 },
  { name: 'Neha Gupta', bookings: 7, revenue: 48000000, target: 80000000 },
  { name: 'Vikram Joshi', bookings: 6, revenue: 42000000, target: 70000000 },
];

// ============================================
// COMPONENTS
// ============================================

/**
 * KPI Card Component
 */
function KPICard({ data }: { data: KPICard }) {
  const Icon = data.icon;
  const isPositive = data.change > 0;

  return (
    <Card className="relative overflow-hidden">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{data.title}</p>
            <p className="text-2xl font-bold">{data.value}</p>
            <div className="flex items-center gap-1.5">
              <Badge 
                variant={isPositive ? 'default' : 'destructive'}
                className="text-xs font-medium"
              >
                {isPositive ? '+' : ''}{data.change}%
              </Badge>
              <span className="text-xs text-muted-foreground">{data.changeLabel}</span>
            </div>
          </div>
          <div className={`p-3 rounded-full ${isPositive ? 'bg-green-100 dark:bg-green-900/30' : 'bg-red-100 dark:bg-red-900/30'}`}>
            <Icon className={`h-6 w-6 ${isPositive ? 'text-green-600' : 'text-red-600'}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Simple Bar Chart
 */
function SimpleBarChart({ data, height = 200 }: { data: ChartData[]; height?: number }) {
  const maxValue = Math.max(...data.map(d => d.value));

  return (
    <div className="w-full" style={{ height }}>
      <div className="flex items-end justify-between gap-2 h-full">
        {data.map((item, index) => (
          <div key={index} className="flex flex-col items-center gap-2 flex-1">
            <div 
              className="w-full bg-gradient-to-t from-green-600 to-green-400 rounded-t-sm transition-all hover:from-green-500 hover:to-green-300"
              style={{ height: `${(item.value / maxValue) * 100}%`, minHeight: '10px' }}
            />
            <span className="text-xs text-muted-foreground">{item.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Simple Pie Chart
 */
function SimplePieChart({ data }: { data: ChartData[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  
  // Calculate cumulative angles for each segment
  const segments = data.reduce<Array<{ item: ChartData; offset: number; percentage: number }>>((acc, item, index) => {
    const percentage = (item.value / total) * 100;
    const prevOffset = index > 0 ? acc[index - 1].offset + acc[index - 1].percentage : 0;
    acc.push({ item, offset: prevOffset, percentage });
    return acc;
  }, []);

  return (
    <div className="flex items-center gap-6">
      <div className="relative w-32 h-32">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          {segments.map((segment, index) => {
            const { item, offset, percentage } = segment;
            const strokeDasharray = `${percentage} ${100 - percentage}`;
            const strokeDashoffset = -offset;

            return (
              <circle
                key={index}
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
                stroke={item.color}
                strokeWidth="20"
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
              />
            );
          })}
        </svg>
      </div>
      <div className="flex flex-col gap-2">
        {data.map((item, index) => (
          <div key={index} className="flex items-center gap-2">
            <div 
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-sm">{item.name}</span>
            <span className="text-sm font-medium ml-auto">{item.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Funnel Chart
 */
function FunnelChart({ data }: { data: FunnelStage[] }) {
  return (
    <div className="space-y-3">
      {data.map((item, index) => (
        <div key={index} className="relative">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm font-medium">{item.stage}</span>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">{item.count}</span>
              <span className="text-xs text-muted-foreground">({item.percentage}%)</span>
            </div>
          </div>
          <Progress value={item.percentage} className="h-3" />
        </div>
      ))}
    </div>
  );
}

/**
 * Team Performance Table
 */
function TeamPerformanceTable() {
  return (
    <div className="space-y-4">
      {mockTeamPerformance.map((member, index) => (
        <div key={index} className="flex items-center gap-4">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted text-sm font-medium">
            {index + 1}
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className="font-medium">{member.name}</span>
              <span className="text-sm text-muted-foreground">
                ₹{(member.revenue / 10000000).toFixed(1)} Cr
              </span>
            </div>
            <Progress value={(member.revenue / member.target) * 100} className="h-2" />
            <div className="flex items-center justify-between mt-1">
              <span className="text-xs text-muted-foreground">
                {member.bookings} bookings
              </span>
              <span className="text-xs text-muted-foreground">
                {((member.revenue / member.target) * 100).toFixed(0)}% of target
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Recent Activity Feed
 */
function RecentActivityFeed() {
  const activities = [
    { type: 'booking', message: 'New booking for Unit A-301 by Rahul Kumar', time: '5 min ago' },
    { type: 'payment', message: 'Payment of ₹5,00,000 received from Priya Sharma', time: '15 min ago' },
    { type: 'lead', message: 'New lead registered from Website - Amit Joshi', time: '30 min ago' },
    { type: 'visit', message: 'Site visit scheduled for Unit B-205', time: '1 hour ago' },
    { type: 'agreement', message: 'Agreement signed for Unit C-102', time: '2 hours ago' },
  ];

  return (
    <div className="space-y-4">
      {activities.map((activity, index) => (
        <div key={index} className="flex items-start gap-3">
          <div className={`p-2 rounded-full ${
            activity.type === 'booking' ? 'bg-green-100 text-green-600 dark:bg-green-900/30' :
            activity.type === 'payment' ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30' :
            activity.type === 'lead' ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30' :
            activity.type === 'visit' ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/30' :
            'bg-gray-100 text-gray-600 dark:bg-gray-900/30'
          }`}>
            <Activity className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm truncate">{activity.message}</p>
            <p className="text-xs text-muted-foreground">{activity.time}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export function AdvancedAnalyticsDashboard() {
  const [timeRange, setTimeRange] = useState('month');
  const [projectFilter, setProjectFilter] = useState('all');

  // Fetch real data from APIs
  const { data: dashboardStats, isLoading: statsLoading, refetch: refetchStats } = useDashboardStats(
    projectFilter !== 'all' ? projectFilter : undefined
  );
  const { data: salesData, isLoading: salesLoading, refetch: refetchSales } = useSalesReport();
  const { data: revenueData, isLoading: revenueLoading, refetch: refetchRevenue } = useRevenueReport();

  const isLoading = statsLoading || salesLoading || revenueLoading;

  const handleRefresh = () => {
    refetchStats();
    refetchSales();
    refetchRevenue();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Analytics Dashboard</h2>
          <p className="text-muted-foreground">Real-time insights and performance metrics</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={projectFilter} onValueChange={setProjectFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select Project" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              <SelectItem value="project-1">Green Valley</SelectItem>
              <SelectItem value="project-2">Sunrise Heights</SelectItem>
              <SelectItem value="project-3">Urban Oasis</SelectItem>
            </SelectContent>
          </Select>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Time Range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Week</SelectItem>
              <SelectItem value="month">Month</SelectItem>
              <SelectItem value="quarter">Quarter</SelectItem>
              <SelectItem value="year">Year</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={handleRefresh} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
          <Button variant="outline" size="icon">
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(dashboardStats?.kpis || mockKPIs).map((kpi, index) => (
          <KPICard key={index} data={kpi} />
        ))}
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Trend */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Sales Trend
            </CardTitle>
            <CardDescription>Monthly sales performance</CardDescription>
          </CardHeader>
          <CardContent>
            <SimpleBarChart data={mockSalesData} height={250} />
            <div className="flex items-center justify-center gap-8 mt-4 pt-4 border-t">
              <div className="text-center">
                <p className="text-2xl font-bold">₹30.2 Cr</p>
                <p className="text-sm text-muted-foreground">Total Sales</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">₹5.03 Cr</p>
                <p className="text-sm text-muted-foreground">Avg. Monthly</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">+18.5%</p>
                <p className="text-sm text-muted-foreground">Growth</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lead Sources */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Lead Sources
            </CardTitle>
            <CardDescription>Distribution by channel</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-center">
            <SimplePieChart data={mockLeadSources} />
          </CardContent>
        </Card>
      </div>

      {/* Secondary Charts */}
      <Tabs defaultValue="funnel" className="space-y-4">
        <TabsList>
          <TabsTrigger value="funnel">Sales Funnel</TabsTrigger>
          <TabsTrigger value="team">Team Performance</TabsTrigger>
          <TabsTrigger value="activity">Recent Activity</TabsTrigger>
        </TabsList>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TabsContent value="funnel" className="mt-0">
            <Card>
              <CardHeader>
                <CardTitle>Conversion Funnel</CardTitle>
                <CardDescription>Lead to booking conversion</CardDescription>
              </CardHeader>
              <CardContent>
                <FunnelChart data={mockFunnel} />
                <div className="mt-6 pt-4 border-t grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-lg font-bold">8.5%</p>
                    <p className="text-xs text-muted-foreground">Conversion Rate</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold">₹42.5 L</p>
                    <p className="text-xs text-muted-foreground">Avg. Deal Size</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold">45 days</p>
                    <p className="text-xs text-muted-foreground">Avg. Sales Cycle</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="team" className="mt-0">
            <Card>
              <CardHeader>
                <CardTitle>Team Leaderboard</CardTitle>
                <CardDescription>Top performers this month</CardDescription>
              </CardHeader>
              <CardContent>
                <TeamPerformanceTable />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activity" className="mt-0 lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Latest updates across all modules</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <RecentActivityFeed />
                  <RecentActivityFeed />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </div>
      </Tabs>

      {/* Inventory Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Available Units</p>
                <p className="text-3xl font-bold">234</p>
              </div>
              <div className="p-3 rounded-full bg-green-100 dark:bg-green-900/30">
                <Building2 className="h-6 w-6 text-green-600" />
              </div>
            </div>
            <Progress value={65} className="mt-4" />
            <p className="text-xs text-muted-foreground mt-2">65% inventory available</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Blocked Units</p>
                <p className="text-3xl font-bold">28</p>
              </div>
              <div className="p-3 rounded-full bg-yellow-100 dark:bg-yellow-900/30">
                <Calendar className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
            <Progress value={8} className="mt-4" />
            <p className="text-xs text-muted-foreground mt-2">8% pending conversion</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Sold Units</p>
                <p className="text-3xl font-bold">98</p>
              </div>
              <div className="p-3 rounded-full bg-blue-100 dark:bg-blue-900/30">
                <Target className="h-6 w-6 text-blue-600" />
              </div>
            </div>
            <Progress value={27} className="mt-4" />
            <p className="text-xs text-muted-foreground mt-2">27% sold this quarter</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default AdvancedAnalyticsDashboard;
