'use client';

// ============================================
// REPORTS DASHBOARD MODULE
// Comprehensive analytics and reporting with charts
// ============================================

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  TrendingUp, TrendingDown, Users, Building, DollarSign, 
  BarChart3, PieChart, LineChart, Download, Calendar,
  Target, Award, Clock, CheckCircle, XCircle, AlertTriangle,
  ArrowUpRight, ArrowDownRight, RefreshCw, Printer
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, LineChart as RechartsLineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart as RechartsPieChart, Pie, Cell, ComposedChart, FunnelChart,
  Funnel, LabelList, Treemap, RadarChart, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, Radar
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

const formatPercent = (value: number) => `${value.toFixed(1)}%`;

// Chart colors
const COLORS = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444', '#6B7280', '#EC4899', '#06B6D4'];

// Custom Tooltip
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
        <p className="font-medium text-sm text-gray-900 dark:text-white mb-2">
          {label}
        </p>

        {payload.map((entry: any, index: number) => {
          const name = (entry?.name || '').toString().toLowerCase();

          return (
            <div key={index} className="flex items-center gap-2 text-sm">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-gray-600 dark:text-gray-400">
                {entry.name}:
              </span>
              <span className="font-medium text-gray-900 dark:text-white">
                {name.includes('revenue') || name.includes('amount')
                  ? formatCurrency(entry.value)
                  : entry.value?.toLocaleString?.() ?? entry.value}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  return null;
};

// Mock data with more detail
const monthlyTrends = [
  { month: 'Jan', leads: 85, bookings: 8, revenue: 12000000, target: 10000000 },
  { month: 'Feb', leads: 92, bookings: 12, revenue: 18000000, target: 15000000 },
  { month: 'Mar', leads: 78, bookings: 10, revenue: 15000000, target: 14000000 },
  { month: 'Apr', leads: 105, bookings: 15, revenue: 22000000, target: 18000000 },
  { month: 'May', leads: 125, bookings: 18, revenue: 28000000, target: 22000000 },
  { month: 'Jun', leads: 142, bookings: 22, revenue: 32000000, target: 28000000 },
];

const leadSourceData = [
  { name: 'Website', leads: 45, converted: 6, rate: 13.3, fill: COLORS[0] },
  { name: 'Channel Partner', leads: 38, converted: 8, rate: 21.1, fill: COLORS[1] },
  { name: 'Walk-in', leads: 28, converted: 4, rate: 14.3, fill: COLORS[2] },
  { name: 'Social Media', leads: 22, converted: 2, rate: 9.1, fill: COLORS[3] },
  { name: 'Referral', leads: 15, converted: 3, rate: 20.0, fill: COLORS[4] },
  { name: 'Event', leads: 10, converted: 1, rate: 10.0, fill: COLORS[5] },
];

const funnelData = [
  { stage: 'Total Leads', count: 158, fill: '#3B82F6' },
  { stage: 'Contacted', count: 125, fill: '#06B6D4' },
  { stage: 'Interested', count: 85, fill: '#8B5CF6' },
  { stage: 'Site Visit', count: 52, fill: '#EC4899' },
  { stage: 'Negotiation', count: 28, fill: '#F59E0B' },
  { stage: 'Booked', count: 18, fill: '#10B981' },
];

const projectWiseData = [
  { name: 'Prestige Lakeside', total: 450, sold: 380, available: 70 },
  { name: 'Brigade Gateway', total: 320, sold: 220, available: 100 },
  { name: 'Sobha Dream Acres', total: 520, sold: 420, available: 100 },
  { name: 'Phoenix One', total: 280, sold: 180, available: 100 },
  { name: 'Godrej Splendour', total: 380, sold: 310, available: 70 },
];

const paymentTrendData = [
  { month: 'Jan', collected: 8500000, pending: 3500000, overdue: 1200000 },
  { month: 'Feb', collected: 12000000, pending: 4000000, overdue: 800000 },
  { month: 'Mar', collected: 9500000, pending: 5500000, overdue: 1500000 },
  { month: 'Apr', collected: 15000000, pending: 7000000, overdue: 2000000 },
  { month: 'May', collected: 18000000, pending: 10000000, overdue: 2500000 },
  { month: 'Jun', collected: 22000000, pending: 10000000, overdue: 1800000 },
];

const teamPerformanceData = [
  { name: 'Rahul Sharma', leads: 45, converted: 8, rate: 17.8, revenue: 85000000 },
  { name: 'Priya Patel', leads: 38, converted: 6, rate: 15.8, revenue: 62000000 },
  { name: 'Amit Kumar', leads: 32, converted: 4, rate: 12.5, revenue: 45000000 },
  { name: 'Sneha Reddy', leads: 28, converted: 5, rate: 17.9, revenue: 55000000 },
  { name: 'Vikram Singh', leads: 25, converted: 3, rate: 12.0, revenue: 32000000 },
];

const radarData = [
  { metric: 'Lead Quality', value: 85, fullMark: 100 },
  { metric: 'Conversion', value: 72, fullMark: 100 },
  { metric: 'Revenue Target', value: 90, fullMark: 100 },
  { metric: 'Customer Satisfaction', value: 88, fullMark: 100 },
  { metric: 'Response Time', value: 78, fullMark: 100 },
  { metric: 'Follow-up Rate', value: 82, fullMark: 100 },
];

// Animated KPI Card
function KPICard({ label, value, change, icon: Icon, color, prefix = '' }: {
  label: string;
  value: number | string;
  change?: number;
  icon: React.ElementType;
  color: string;
  prefix?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="overflow-hidden hover:shadow-lg transition-shadow">
        <CardContent className="pt-4 pb-3">
          <div className="flex items-center justify-between mb-2">
            <div className={cn('p-2 rounded-lg', `bg-${color}-100 dark:bg-${color}-900/30`)}>
              <Icon className={cn('h-4 w-4', `text-${color}-600 dark:text-${color}-400`)} />
            </div>
            {change !== undefined && (
              <div className={cn(
                'flex items-center gap-1 text-xs font-medium',
                change >= 0 ? 'text-green-600' : 'text-red-600'
              )}>
                {change >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {Math.abs(change)}%
              </div>
            )}
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {prefix}{typeof value === 'number' ? value.toLocaleString() : value}
          </p>
          <p className="text-xs text-muted-foreground mt-1">{label}</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function ReportsDashboard() {
  const [dateRange, setDateRange] = useState('this_month');
  const [projectFilter, setProjectFilter] = useState('all');

  // Calculate stats from data
  const stats = useMemo(() => ({
    totalLeads: leadSourceData.reduce((acc, d) => acc + d.leads, 0),
    totalConverted: leadSourceData.reduce((acc, d) => acc + d.converted, 0),
    totalRevenue: teamPerformanceData.reduce((acc, d) => acc + d.revenue, 0),
    avgConversionRate: (leadSourceData.reduce((acc, d) => acc + d.rate, 0) / leadSourceData.length).toFixed(1),
    totalUnits: projectWiseData.reduce((acc, d) => acc + d.total, 0),
    totalSold: projectWiseData.reduce((acc, d) => acc + d.sold, 0),
    collectedAmount: paymentTrendData.reduce((acc, d) => acc + d.collected, 0),
    pendingAmount: paymentTrendData[paymentTrendData.length - 1].pending,
  }), []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="h-7 w-7 text-blue-600" />
            Reports Dashboard
          </h2>
          <p className="text-gray-500 mt-1">Comprehensive analytics and performance reports</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="this_week">This Week</SelectItem>
              <SelectItem value="this_month">This Month</SelectItem>
              <SelectItem value="this_quarter">This Quarter</SelectItem>
              <SelectItem value="this_year">This Year</SelectItem>
            </SelectContent>
          </Select>
          <Select value={projectFilter} onValueChange={setProjectFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              {projectWiseData.map(p => (
                <SelectItem key={p.name} value={p.name.toLowerCase().replace(' ', '-')}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button variant="outline" size="sm" className="gap-2">
            <Download className="h-4 w-4" />
            Export
          </Button>
          <Button variant="outline" size="sm" className="gap-2">
            <Printer className="h-4 w-4" />
            Print
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        <KPICard label="Total Leads" value={stats.totalLeads} change={12} icon={Users} color="blue" />
        <KPICard label="Converted" value={stats.totalConverted} change={8} icon={CheckCircle} color="green" />
        <KPICard label="Conv. Rate" value={`${stats.avgConversionRate}%`} change={2} icon={Target} color="purple" />
        <KPICard label="Revenue" value={formatCurrency(stats.totalRevenue)} change={15} icon={DollarSign} color="emerald" />
        <KPICard label="Units Sold" value={stats.totalSold} change={5} icon={Building} color="cyan" />
        <KPICard label="Collected" value={formatCurrency(stats.collectedAmount)} change={10} icon={TrendingUp} color="blue" />
        <KPICard label="Pending" value={formatCurrency(stats.pendingAmount)} change={-3} icon={Clock} color="amber" />
        <KPICard label="Avg Deal Size" value={formatCurrency(Math.round(stats.totalRevenue / stats.totalConverted))} change={4} icon={Award} color="pink" />
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="sales" className="w-full">
        <TabsList className="grid w-full grid-cols-5 max-w-2xl">
          <TabsTrigger value="sales" className="gap-2"><Users className="h-4 w-4" />Sales</TabsTrigger>
          <TabsTrigger value="revenue" className="gap-2"><DollarSign className="h-4 w-4" />Revenue</TabsTrigger>
          <TabsTrigger value="inventory" className="gap-2"><Building className="h-4 w-4" />Inventory</TabsTrigger>
          <TabsTrigger value="team" className="gap-2"><Target className="h-4 w-4" />Team</TabsTrigger>
          <TabsTrigger value="performance" className="gap-2"><Award className="h-4 w-4" />Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="space-y-6 mt-6">
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Sales Trend Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LineChart className="h-5 w-5 text-blue-600" />
                  Sales Trend
                </CardTitle>
                <CardDescription>Monthly leads and bookings performance</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={monthlyTrends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                      <YAxis yAxisId="left" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ paddingTop: '16px' }} />
                      <Bar yAxisId="left" dataKey="leads" name="Leads" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                      <Line yAxisId="right" type="monotone" dataKey="bookings" name="Bookings" stroke="#10B981" strokeWidth={3} dot={{ fill: '#10B981', strokeWidth: 2 }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Lead Sources Pie */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5 text-purple-600" />
                  Lead Sources
                </CardTitle>
                <CardDescription>Distribution by source channel</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72 flex items-center">
                  <ResponsiveContainer width="50%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={leadSourceData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="leads"
                      >
                        {leadSourceData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                  <div className="w-1/2 pl-4 space-y-2">
                    {leadSourceData.map((source) => (
                      <div key={source.name} className="flex items-center gap-2 text-sm">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: source.fill }} />
                        <span className="flex-1 truncate">{source.name}</span>
                        <Badge variant="secondary" className="text-xs">{source.leads}</Badge>
                        <span className="text-xs text-green-600 font-medium">{source.rate}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Funnel */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-cyan-600" />
                Conversion Funnel
              </CardTitle>
              <CardDescription>Lead to booking conversion stages</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <FunnelChart>
                    <Tooltip content={<CustomTooltip />} />
                    <Funnel
                      dataKey="count"
                      data={funnelData}
                      isAnimationActive
                    >
                      <LabelList position="right" fill="#374151" stroke="none" dataKey="stage" />
                      {funnelData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Funnel>
                  </FunnelChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="revenue" className="space-y-6 mt-6">
          {/* Revenue Trend */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-emerald-600" />
                Revenue & Collection Trend
              </CardTitle>
              <CardDescription>Monthly revenue collection and outstanding</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={paymentTrendData}>
                    <defs>
                      <linearGradient id="collectedGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="pendingGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#F59E0B" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="overdueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                    <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" tickFormatter={(v) => formatCurrency(v)} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ paddingTop: '16px' }} />
                    <Area type="monotone" dataKey="collected" name="Collected" stroke="#10B981" strokeWidth={2} fill="url(#collectedGradient)" />
                    <Area type="monotone" dataKey="pending" name="Pending" stroke="#F59E0B" strokeWidth={2} fill="url(#pendingGradient)" />
                    <Area type="monotone" dataKey="overdue" name="Overdue" stroke="#EF4444" strokeWidth={2} fill="url(#overdueGradient)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Revenue vs Target */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-600" />
                Revenue vs Target
              </CardTitle>
              <CardDescription>Monthly target achievement</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                    <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" tickFormatter={(v) => formatCurrency(v)} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ paddingTop: '16px' }} />
                    <Bar dataKey="revenue" name="Revenue" fill="#10B981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="target" name="Target" fill="#3B82F6" radius={[4, 4, 0, 0]} opacity={0.5} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inventory" className="space-y-6 mt-6">
          {/* Project Wise Inventory */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5 text-purple-600" />
                Project-wise Inventory Status
              </CardTitle>
              <CardDescription>Unit availability across projects</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={projectWiseData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={true} vertical={false} />
                    <XAxis type="number" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} stroke="#9CA3AF" width={120} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ paddingTop: '16px' }} />
                    <Bar dataKey="sold" name="Sold" fill="#10B981" radius={[0, 4, 4, 0]} stackId="a" />
                    <Bar dataKey="available" name="Available" fill="#3B82F6" radius={[0, 4, 4, 0]} stackId="a" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Inventory Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {projectWiseData.map((project, idx) => (
              <motion.div
                key={project.name}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.1 }}
              >
                <Card className="hover:shadow-lg transition-shadow">
                  <CardContent className="pt-4">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{project.name}</p>
                    <div className="mt-3 space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500">Sold</span>
                        <span className="font-medium text-green-600">{project.sold}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500">Available</span>
                        <span className="font-medium text-blue-600">{project.available}</span>
                      </div>
                      <Progress value={(project.sold / project.total) * 100} className="h-2" />
                      <p className="text-xs text-center text-gray-500">
                        {((project.sold / project.total) * 100).toFixed(0)}% Sold
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="team" className="space-y-6 mt-6">
          {/* Team Performance Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-600" />
                Team Performance
              </CardTitle>
              <CardDescription>Individual performance metrics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={teamPerformanceData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
                    <YAxis yAxisId="left" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ paddingTop: '16px' }} />
                    <Bar yAxisId="left" dataKey="leads" name="Leads" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="left" dataKey="converted" name="Converted" fill="#10B981" radius={[4, 4, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="rate" name="Conv Rate %" stroke="#8B5CF6" strokeWidth={2} dot={{ fill: '#8B5CF6' }} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Team Table */}
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Executive</TableHead>
                    <TableHead>Leads</TableHead>
                    <TableHead>Converted</TableHead>
                    <TableHead>Conv. Rate</TableHead>
                    <TableHead>Revenue</TableHead>
                    <TableHead>Performance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teamPerformanceData.map((member, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{member.name}</TableCell>
                      <TableCell>{member.leads}</TableCell>
                      <TableCell>{member.converted}</TableCell>
                      <TableCell>
                        <Badge variant={member.rate > 15 ? 'default' : 'secondary'}>{member.rate}%</Badge>
                      </TableCell>
                      <TableCell>{formatCurrency(member.revenue)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={member.rate * 5} className="w-24 h-2" />
                          <span className="text-sm text-gray-500">{member.rate * 5}%</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6 mt-6">
          {/* Performance Radar */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-purple-600" />
                  Performance Radar
                </CardTitle>
                <CardDescription>Key performance indicators</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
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

            {/* Key Metrics Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-amber-600" />
                  Key Metrics Summary
                </CardTitle>
                <CardDescription>Overall performance indicators</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {radarData.map((item, idx) => (
                    <div key={item.metric} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">{item.metric}</span>
                        <span className="font-semibold text-gray-900 dark:text-white">{item.value}%</span>
                      </div>
                      <Progress value={item.value} className="h-2" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default ReportsDashboard;
