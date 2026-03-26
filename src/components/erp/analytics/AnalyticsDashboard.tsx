'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Minus,
  BarChart3, PieChart, Activity, Users, DollarSign, Building,
  Calendar, Target, Award, Zap, Eye, Download, RefreshCw,
  LineChart, TrendingUpIcon, MapPin, Globe, Clock, AlertCircle,
  CheckCircle2, ChevronRight, Filter, MoreHorizontal, BarChart2,
  ActivityIcon, Layers, PieChartIcon, AreaChart, Loader2
} from 'lucide-react';
import { useDashboardStats, useSalesReport } from '@/hooks/use-erp-api';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AreaChart as RechartsAreaChart, Area, BarChart, Bar, LineChart as RechartsLineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart as RechartsPieChart, Pie, Cell, ComposedChart, RadarChart,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Treemap, FunnelChart,
  Funnel, LabelList, ScatterChart, Scatter, ZAxis
} from 'recharts';
import { cn } from '@/lib/utils';

// Format currency
const formatCurrency = (amount: number) => {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(1)}Cr`;
  } else if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(1)}L`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

// Format percentage
const formatPercent = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;

// Chart colors
const COLORS = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444', '#6B7280', '#EC4899', '#06B6D4'];
const GRADIENT_COLORS = {
  emerald: { from: '#10B981', to: '#34D399' },
  blue: { from: '#3B82F6', to: '#60A5FA' },
  purple: { from: '#8B5CF6', to: '#A78BFA' },
  amber: { from: '#F59E0B', to: '#FBBF24' },
  red: { from: '#EF4444', to: '#F87171' },
};

// Mock data
const kpiData = [
  { label: 'Total Revenue', value: 125000000, change: 12.5, icon: DollarSign, color: 'emerald' },
  { label: 'Total Leads', value: 1234, change: 8.2, icon: Users, color: 'blue' },
  { label: 'Conversion Rate', value: 23.5, change: 2.1, icon: Target, color: 'purple', isPercent: true },
  { label: 'Avg Deal Size', value: 8500000, change: -3.4, icon: Building, color: 'amber' },
];

const monthlyData = [
  { month: 'Jan', revenue: 8500000, leads: 85, bookings: 12, target: 9000000 },
  { month: 'Feb', revenue: 9200000, leads: 92, bookings: 15, target: 9500000 },
  { month: 'Mar', revenue: 11500000, leads: 115, bookings: 18, target: 10000000 },
  { month: 'Apr', revenue: 10800000, leads: 108, bookings: 16, target: 10500000 },
  { month: 'May', revenue: 12500000, leads: 125, bookings: 22, target: 11000000 },
  { month: 'Jun', revenue: 14200000, leads: 142, bookings: 28, target: 12000000 },
  { month: 'Jul', revenue: 13800000, leads: 138, bookings: 25, target: 12500000 },
  { month: 'Aug', revenue: 15200000, leads: 152, bookings: 30, target: 13000000 },
];

const weeklyData = [
  { week: 'W1', current: 3200000, previous: 2800000 },
  { week: 'W2', current: 4500000, previous: 4100000 },
  { week: 'W3', current: 3800000, previous: 3200000 },
  { week: 'W4', current: 5200000, previous: 4800000 },
];

const projectPerformance = [
  { name: 'Prestige Lakeside', units: 450, sold: 380, revenue: 45000000, pending: 70 },
  { name: 'Brigade Gateway', units: 320, sold: 280, revenue: 38000000, pending: 40 },
  { name: 'Sobha Dream Acres', units: 520, sold: 420, revenue: 52000000, pending: 100 },
  { name: 'Phoenix One', units: 280, sold: 220, revenue: 32000000, pending: 60 },
  { name: 'Godrej Splendour', units: 380, sold: 310, revenue: 40000000, pending: 70 },
];

const leadSources = [
  { source: 'Website', count: 320, percentage: 26, color: COLORS[0] },
  { source: 'Referral', count: 280, percentage: 23, color: COLORS[1] },
  { source: 'Social Media', count: 245, percentage: 20, color: COLORS[2] },
  { source: 'Channel Partner', count: 198, percentage: 16, color: COLORS[3] },
  { source: 'Walk-in', count: 112, percentage: 9, color: COLORS[4] },
  { source: 'Others', count: 79, percentage: 6, color: COLORS[5] },
];

const topPerformers = [
  { rank: 1, name: 'Priya Sharma', sales: 28, revenue: 28500000, avatar: 'PS', trend: 'up' },
  { rank: 2, name: 'Rahul Verma', sales: 24, revenue: 24200000, avatar: 'RV', trend: 'up' },
  { rank: 3, name: 'Amit Kumar', sales: 22, revenue: 22000000, avatar: 'AK', trend: 'down' },
  { rank: 4, name: 'Sneha Patel', sales: 19, revenue: 19500000, avatar: 'SP', trend: 'up' },
  { rank: 5, name: 'Vikram Singh', sales: 17, revenue: 17500000, avatar: 'VS', trend: 'same' },
];

const conversionFunnel = [
  { stage: 'Leads', count: 1234, percentage: 100, fill: '#3B82F6' },
  { stage: 'Contacted', count: 985, percentage: 80, fill: '#8B5CF6' },
  { stage: 'Site Visit', count: 456, percentage: 37, fill: '#EC4899' },
  { stage: 'Negotiation', count: 289, percentage: 23, fill: '#F59E0B' },
  { stage: 'Booked', count: 156, percentage: 13, fill: '#10B981' },
];

const recentActivity = [
  { type: 'booking', message: 'New booking for Unit A-404 by Priya Sharma', time: '2 min ago', icon: CheckCircle2, color: 'text-green-500' },
  { type: 'lead', message: 'New lead registered from website - Rohit Kumar', time: '5 min ago', icon: Users, color: 'text-blue-500' },
  { type: 'payment', message: 'Payment of ₹15,00,000 received for Booking #B1234', time: '12 min ago', icon: DollarSign, color: 'text-emerald-500' },
  { type: 'visit', message: 'Site visit scheduled for lead L-5678', time: '25 min ago', icon: Calendar, color: 'text-purple-500' },
  { type: 'agreement', message: 'Agreement signed for Unit B-201', time: '1 hour ago', icon: Building, color: 'text-amber-500' },
];

const geographicData = [
  { city: 'Bangalore', leads: 456, percentage: 37 },
  { city: 'Mumbai', leads: 289, percentage: 23 },
  { city: 'Delhi NCR', leads: 198, percentage: 16 },
  { city: 'Hyderabad', leads: 156, percentage: 13 },
  { city: 'Chennai', leads: 135, percentage: 11 },
];

const radarData = [
  { metric: 'Lead Quality', value: 85, fullMark: 100 },
  { metric: 'Conversion', value: 72, fullMark: 100 },
  { metric: 'Customer Satisfaction', value: 90, fullMark: 100 },
  { metric: 'Response Time', value: 78, fullMark: 100 },
  { metric: 'Deal Closure', value: 68, fullMark: 100 },
  { metric: 'Follow-up Rate', value: 82, fullMark: 100 },
];

// Custom Tooltip Component
const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
        <p className="font-medium text-sm text-gray-900 dark:text-white mb-2">{label}</p>
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2 text-sm">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-gray-600 dark:text-gray-400">{entry.name}:</span>
            <span className="font-medium text-gray-900 dark:text-white">
              {entry.name.includes('revenue') || entry.name.includes('Revenue') ? formatCurrency(entry.value) : entry.value.toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

// Animated KPI Card
function KPICard({ kpi, index }: { kpi: typeof kpiData[0]; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-300">
        <CardContent className="pt-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-sm text-gray-500 mb-1">{kpi.label}</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                {kpi.isPercent ? `${kpi.value}%` : formatCurrency(kpi.value)}
              </p>
              <div className={cn(
                "flex items-center gap-1 mt-2 text-sm font-medium",
                kpi.change >= 0 ? "text-green-600" : "text-red-600"
              )}>
                {kpi.change >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                {formatPercent(kpi.change)} vs last period
              </div>
            </div>
            <motion.div
              whileHover={{ scale: 1.1, rotate: 5 }}
              className={cn(
                "p-3 rounded-xl",
                kpi.color === 'emerald' && "bg-emerald-100 dark:bg-emerald-900/30",
                kpi.color === 'blue' && "bg-blue-100 dark:bg-blue-900/30",
                kpi.color === 'purple' && "bg-purple-100 dark:bg-purple-900/30",
                kpi.color === 'amber' && "bg-amber-100 dark:bg-amber-900/30"
              )}
            >
              <kpi.icon className={cn(
                "h-6 w-6",
                kpi.color === 'emerald' && "text-emerald-600 dark:text-emerald-400",
                kpi.color === 'blue' && "text-blue-600 dark:text-blue-400",
                kpi.color === 'purple' && "text-purple-600 dark:text-purple-400",
                kpi.color === 'amber' && "text-amber-600 dark:text-amber-400"
              )} />
            </motion.div>
          </div>
          {/* Mini Sparkline */}
          <div className="mt-4 h-8">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsAreaChart data={weeklyData}>
                <defs>
                  <linearGradient id={`gradient-${kpi.color}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={GRADIENT_COLORS[kpi.color as keyof typeof GRADIENT_COLORS]?.from} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={GRADIENT_COLORS[kpi.color as keyof typeof GRADIENT_COLORS]?.to} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="current"
                  stroke={GRADIENT_COLORS[kpi.color as keyof typeof GRADIENT_COLORS]?.from}
                  strokeWidth={2}
                  fill={`url(#gradient-${kpi.color})`}
                />
              </RechartsAreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function AnalyticsDashboard() {
  const [timeRange, setTimeRange] = useState('6months');
  const [activeTab, setActiveTab] = useState('overview');
  const [chartType, setChartType] = useState<'area' | 'bar' | 'line'>('area');

  // Fetch real data from APIs
  const { data: dashboardStats, isLoading: statsLoading, refetch: refetchStats } = useDashboardStats();
  const { data: salesData, isLoading: salesLoading, refetch: refetchSales } = useSalesReport();

  const isLoading = statsLoading || salesLoading;

  // Use real data from APIs when available
  const computedKpiData = useMemo(() => {
    if (dashboardStats) {
      return [
        { label: 'Total Revenue', value: dashboardStats.revenue?.collected || 0, change: 12.5, icon: DollarSign, color: 'emerald' },
        { label: 'Total Leads', value: dashboardStats.leads?.total || 0, change: 8.2, icon: Users, color: 'blue' },
        { label: 'Conversion Rate', value: dashboardStats.bookings?.total && dashboardStats.leads?.total 
          ? ((dashboardStats.bookings.total / dashboardStats.leads.total) * 100) 
          : 0, change: 2.1, icon: Target, color: 'purple', isPercent: true },
        { label: 'Avg Deal Size', value: dashboardStats.bookings?.avgValue || 0, change: -3.4, icon: Building, color: 'amber' },
      ];
    }
    return kpiData;
  }, [dashboardStats]);

  // Memoized chart data
  const revenueChartData = useMemo(() => monthlyData, []);
  const leadSourcePieData = useMemo(() => leadSources.map(s => ({ name: s.source, value: s.count, color: s.color })), []);

  const handleRefresh = () => {
    refetchStats();
    refetchSales();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <BarChart2 className="h-7 w-7 text-blue-600" />
            Analytics Dashboard
          </h2>
          <p className="text-gray-500 mt-1">Comprehensive insights and performance metrics</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Select range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7days">Last 7 Days</SelectItem>
              <SelectItem value="30days">Last 30 Days</SelectItem>
              <SelectItem value="3months">Last 3 Months</SelectItem>
              <SelectItem value="6months">Last 6 Months</SelectItem>
              <SelectItem value="1year">Last 1 Year</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="gap-2">
            <Download className="h-4 w-4" />
            Export
          </Button>
          <Button variant="outline" size="icon" onClick={handleRefresh} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {computedKpiData.map((kpi, idx) => (
          <KPICard key={kpi.label} kpi={kpi} index={idx} />
        ))}
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="overview" className="gap-2"><PieChartIcon className="h-4 w-4" />Overview</TabsTrigger>
          <TabsTrigger value="sales" className="gap-2"><TrendingUp className="h-4 w-4" />Sales</TabsTrigger>
          <TabsTrigger value="leads" className="gap-2"><Users className="h-4 w-4" />Leads</TabsTrigger>
          <TabsTrigger value="performance" className="gap-2"><Award className="h-4 w-4" />Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6 space-y-6">
          {/* Main Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue Trend Chart */}
            <Card className="overflow-hidden">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <AreaChart className="h-5 w-5 text-emerald-500" />
                      Revenue Trend
                    </CardTitle>
                    <CardDescription>Monthly revenue vs target performance</CardDescription>
                  </div>
                  <div className="flex gap-1">
                    {(['area', 'bar', 'line'] as const).map((type) => (
                      <Button
                        key={type}
                        variant={chartType === type ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setChartType(type)}
                        className="h-8 px-2"
                      >
                        {type === 'area' && <AreaChart className="h-4 w-4" />}
                        {type === 'bar' && <BarChart3 className="h-4 w-4" />}
                        {type === 'line' && <LineChart className="h-4 w-4" />}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={revenueChartData}>
                      <defs>
                        <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="leadsGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                      <YAxis yAxisId="left" tick={{ fontSize: 12 }} stroke="#9CA3AF" tickFormatter={(v) => formatCurrency(v)} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ paddingTop: '16px' }} />
                      {chartType === 'area' && (
                        <>
                          <Area yAxisId="left" type="monotone" dataKey="revenue" name="Revenue" stroke="#10B981" strokeWidth={3} fill="url(#revenueGradient)" />
                          <Area yAxisId="right" type="monotone" dataKey="leads" name="Leads" stroke="#3B82F6" strokeWidth={2} fill="url(#leadsGradient)" />
                        </>
                      )}
                      {chartType === 'bar' && (
                        <>
                          <Bar yAxisId="left" dataKey="revenue" name="Revenue" fill="#10B981" radius={[4, 4, 0, 0]} />
                          <Bar yAxisId="right" dataKey="leads" name="Leads" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                        </>
                      )}
                      {chartType === 'line' && (
                        <>
                          <Line yAxisId="left" type="monotone" dataKey="revenue" name="Revenue" stroke="#10B981" strokeWidth={3} dot={{ fill: '#10B981', strokeWidth: 2 }} />
                          <Line yAxisId="right" type="monotone" dataKey="leads" name="Leads" stroke="#3B82F6" strokeWidth={3} dot={{ fill: '#3B82F6', strokeWidth: 2 }} />
                          <Line yAxisId="left" type="monotone" dataKey="target" name="Target" stroke="#9CA3AF" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                        </>
                      )}
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Lead Sources Pie Chart */}
            <Card className="overflow-hidden">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5 text-blue-500" />
                  Lead Sources
                </CardTitle>
                <CardDescription>Distribution by source channel</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72 flex items-center">
                  <ResponsiveContainer width="50%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={leadSourcePieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={90}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {leadSourcePieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                  <div className="w-1/2 pl-4 space-y-2">
                    {leadSources.map((source, idx) => (
                      <motion.div
                        key={source.source}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
                      >
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: source.color }} />
                        <span className="flex-1 text-sm font-medium text-gray-900 dark:text-white">{source.source}</span>
                        <span className="text-sm text-gray-500">{source.count}</span>
                        <Badge variant="secondary" className="text-xs">{source.percentage}%</Badge>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Second Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Conversion Funnel */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="h-5 w-5 text-purple-500" />
                  Conversion Funnel
                </CardTitle>
                <CardDescription>Lead to booking conversion stages</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {conversionFunnel.map((stage, idx) => (
                    <motion.div
                      key={stage.stage}
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: '100%' }}
                      transition={{ delay: idx * 0.1 }}
                      className="space-y-2"
                    >
                      <div className="flex justify-between text-sm">
                        <span className="font-medium text-gray-900 dark:text-white">{stage.stage}</span>
                        <span className="text-gray-500">{stage.count} ({stage.percentage}%)</span>
                      </div>
                      <div className="relative h-6 bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${stage.percentage}%` }}
                          transition={{ delay: idx * 0.1 + 0.2, duration: 0.5 }}
                          className="absolute inset-y-0 left-0 rounded-lg"
                          style={{ backgroundColor: stage.fill }}
                        />
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Performance Radar */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ActivityIcon className="h-5 w-5 text-pink-500" />
                  Performance Radar
                </CardTitle>
                <CardDescription>Key performance indicators</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#E5E7EB" />
                      <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10 }} stroke="#9CA3AF" />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 8 }} />
                      <Radar
                        name="Performance"
                        dataKey="value"
                        stroke="#8B5CF6"
                        fill="#8B5CF6"
                        fillOpacity={0.3}
                        strokeWidth={2}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="h-5 w-5 text-amber-500" />
                      Recent Activity
                    </CardTitle>
                    <CardDescription>Live updates</CardDescription>
                  </div>
                  <Badge variant="outline" className="gap-1">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    Live
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-52">
                  <div className="space-y-3">
                    {recentActivity.map((activity, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                      >
                        <div className={cn("p-2 rounded-lg bg-gray-100 dark:bg-gray-700", activity.color)}>
                          <activity.icon className="h-4 w-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900 dark:text-white truncate">{activity.message}</p>
                          <p className="text-xs text-gray-500">{activity.time}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="sales" className="mt-6 space-y-6">
          {/* Project Performance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5 text-blue-500" />
                Project Performance
              </CardTitle>
              <CardDescription>Sales by project</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={projectPerformance} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={true} vertical={false} />
                    <XAxis type="number" tick={{ fontSize: 12 }} stroke="#9CA3AF" tickFormatter={(v) => formatCurrency(v)} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} stroke="#9CA3AF" width={120} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Bar dataKey="revenue" name="Revenue" fill="#10B981" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="pending" name="Pending Value" fill="#F59E0B" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Project Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projectPerformance.map((project, idx) => (
              <motion.div
                key={project.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <Card className="hover:shadow-lg transition-shadow">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-medium text-gray-900 dark:text-white">{project.name}</h4>
                      <Badge variant="outline">{project.sold}/{project.units} units</Badge>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-500">Sold</span>
                          <span className="font-medium">{((project.sold / project.units) * 100).toFixed(0)}%</span>
                        </div>
                        <Progress value={(project.sold / project.units) * 100} className="h-2" />
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Revenue</span>
                        <span className="font-semibold text-emerald-600">{formatCurrency(project.revenue)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="leads" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Lead Trend */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-blue-500" />
                  Lead Trend
                </CardTitle>
                <CardDescription>Monthly lead generation</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsAreaChart data={monthlyData}>
                      <defs>
                        <linearGradient id="leadGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                      <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="leads"
                        name="Leads"
                        stroke="#3B82F6"
                        strokeWidth={3}
                        fill="url(#leadGradient)"
                      />
                    </RechartsAreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Lead Quality Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-purple-500" />
                  Lead Quality Distribution
                </CardTitle>
                <CardDescription>By priority level</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={[
                          { name: 'Hot Leads', value: 156, color: '#EF4444' },
                          { name: 'Warm Leads', value: 324, color: '#F59E0B' },
                          { name: 'Cold Leads', value: 754, color: '#3B82F6' },
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={3}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={{ stroke: '#9CA3AF' }}
                      >
                        {[
                          { name: 'Hot Leads', value: 156, color: '#EF4444' },
                          { name: 'Warm Leads', value: 324, color: '#F59E0B' },
                          { name: 'Cold Leads', value: 754, color: '#3B82F6' },
                        ].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Geographic Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-cyan-500" />
                Geographic Distribution
              </CardTitle>
              <CardDescription>Leads by city</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {geographicData.map((city, idx) => (
                  <motion.div
                    key={city.city}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.1 }}
                    className="text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-xl"
                  >
                    <MapPin className="h-5 w-5 mx-auto text-cyan-500 mb-2" />
                    <p className="font-medium text-gray-900 dark:text-white">{city.city}</p>
                    <p className="text-2xl font-bold text-cyan-600">{city.leads}</p>
                    <p className="text-xs text-gray-500">{city.percentage}% of total</p>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="mt-6 space-y-6">
          {/* Top Performers */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-500" />
                Top Performers
              </CardTitle>
              <CardDescription>Sales leaderboard this month</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {topPerformers.map((performer, idx) => (
                  <motion.div
                    key={performer.rank}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl hover:shadow-md transition-shadow"
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg",
                      performer.rank === 1 && "bg-gradient-to-br from-yellow-400 to-amber-500 text-white",
                      performer.rank === 2 && "bg-gradient-to-br from-gray-300 to-gray-400 text-white",
                      performer.rank === 3 && "bg-gradient-to-br from-amber-600 to-amber-700 text-white",
                      performer.rank > 3 && "bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
                    )}>
                      {performer.rank}
                    </div>
                    <Avatar className="h-12 w-12">
                      <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-lg">
                        {performer.avatar}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-gray-900 dark:text-white">{performer.name}</p>
                        {performer.trend === 'up' && <TrendingUp className="h-4 w-4 text-green-500" />}
                        {performer.trend === 'down' && <TrendingDown className="h-4 w-4 text-red-500" />}
                      </div>
                      <p className="text-sm text-gray-500">{performer.sales} sales this month</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900 dark:text-white">
                        {formatCurrency(performer.revenue)}
                      </p>
                      <p className="text-xs text-gray-500">revenue generated</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
