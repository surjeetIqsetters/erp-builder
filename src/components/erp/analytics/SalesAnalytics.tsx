/**
 * ============================================
 * SALES ANALYTICS DASHBOARD
 * ============================================
 * 
 * Advanced sales analytics with comprehensive visualizations:
 * - Revenue trend line chart (monthly)
 * - Sales by project pie chart
 * - Conversion funnel visualization
 * - Top performers leaderboard
 * - Target vs actual progress bars
 * - Sales velocity metrics
 */

'use client';

import React, { useState, useMemo } from 'react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
  ReferenceLine,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip as UITooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  Users,
  Building2,
  Target,
  BarChart3,
  PieChart as PieChartIcon,
  Activity,
  Trophy,
  Medal,
  Award,
  Crown,
  Star,
  Zap,
  RefreshCw,
  Download,
  Filter,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  Layers,
  Briefcase,
  ShoppingCart,
  TrendingFlat,
  Speed,
  Timer,
  Gauge,
  Loader2,
} from 'lucide-react';
import { useSalesReport, useRevenueReport, useDashboardStats } from '@/hooks/use-erp-api';

// ============================================
// TYPES
// ============================================

interface MonthlyRevenueData {
  month: string;
  revenue: number;
  target: number;
  bookings: number;
  previousYear?: number;
}

interface ProjectSalesData {
  name: string;
  value: number;
  units: number;
  avgDealSize: number;
  color: string;
}

interface FunnelStage {
  stage: string;
  count: number;
  percentage: number;
  conversionRate: number;
  color: string;
}

interface TopPerformer {
  id: string;
  name: string;
  avatar?: string;
  role: string;
  region: string;
  bookings: number;
  revenue: number;
  target: number;
  units: number;
  trend: 'up' | 'down' | 'neutral';
  change: number;
}

interface TargetProgress {
  project: string;
  target: number;
  achieved: number;
  percentage: number;
  trend: number;
}

interface SalesVelocity {
  stage: string;
  avgDays: number;
  count: number;
  color: string;
}

interface KPIMetric {
  title: string;
  value: string;
  change: number;
  trend: 'up' | 'down' | 'neutral';
  icon: React.ElementType;
  description: string;
}

// ============================================
// MOCK DATA
// ============================================

const monthlyRevenueData: MonthlyRevenueData[] = [
  { month: 'Jan', revenue: 42000000, target: 45000000, bookings: 18, previousYear: 38000000 },
  { month: 'Feb', revenue: 38000000, target: 45000000, bookings: 14, previousYear: 35000000 },
  { month: 'Mar', revenue: 55000000, target: 50000000, bookings: 22, previousYear: 48000000 },
  { month: 'Apr', revenue: 47000000, target: 50000000, bookings: 19, previousYear: 42000000 },
  { month: 'May', revenue: 62000000, target: 55000000, bookings: 25, previousYear: 53000000 },
  { month: 'Jun', revenue: 58000000, target: 55000000, bookings: 23, previousYear: 51000000 },
  { month: 'Jul', revenue: 68000000, target: 60000000, bookings: 28, previousYear: 58000000 },
  { month: 'Aug', revenue: 72000000, target: 65000000, bookings: 31, previousYear: 62000000 },
  { month: 'Sep', revenue: 75000000, target: 70000000, bookings: 33, previousYear: 65000000 },
  { month: 'Oct', revenue: 82000000, target: 75000000, bookings: 36, previousYear: 71000000 },
  { month: 'Nov', revenue: 88000000, target: 80000000, bookings: 38, previousYear: 75000000 },
  { month: 'Dec', revenue: 95000000, target: 85000000, bookings: 42, previousYear: 82000000 },
];

const projectSalesData: ProjectSalesData[] = [
  { name: 'Green Valley', value: 185000000, units: 42, avgDealSize: 4405000, color: '#22c55e' },
  { name: 'Sunrise Heights', value: 132000000, units: 35, avgDealSize: 3771000, color: '#3b82f6' },
  { name: 'Urban Oasis', value: 106000000, units: 28, avgDealSize: 3786000, color: '#f59e0b' },
  { name: 'Skyline Towers', value: 79000000, units: 22, avgDealSize: 3591000, color: '#ec4899' },
  { name: 'Marina View', value: 52000000, units: 15, avgDealSize: 3467000, color: '#8b5cf6' },
];

const funnelData: FunnelStage[] = [
  { stage: 'Total Leads', count: 2450, percentage: 100, conversionRate: 100, color: '#3b82f6' },
  { stage: 'Qualified Leads', count: 1080, percentage: 44, conversionRate: 44, color: '#6366f1' },
  { stage: 'Site Visits', count: 620, percentage: 25, conversionRate: 57, color: '#8b5cf6' },
  { stage: 'Negotiations', count: 285, percentage: 12, conversionRate: 46, color: '#a855f7' },
  { stage: 'Booked', count: 142, percentage: 5.8, conversionRate: 50, color: '#22c55e' },
];

const topPerformers: TopPerformer[] = [
  { id: '1', name: 'Rahul Sharma', role: 'Senior Sales Manager', region: 'Mumbai', bookings: 12, revenue: 82000000, target: 100000000, units: 12, trend: 'up', change: 15.2 },
  { id: '2', name: 'Priya Singh', role: 'Sales Manager', region: 'Pune', bookings: 10, revenue: 68000000, target: 80000000, units: 10, trend: 'up', change: 8.5 },
  { id: '3', name: 'Amit Patel', role: 'Sales Executive', region: 'Bangalore', bookings: 8, revenue: 55000000, target: 60000000, units: 8, trend: 'up', change: 12.3 },
  { id: '4', name: 'Neha Gupta', role: 'Sales Executive', region: 'Delhi NCR', bookings: 7, revenue: 48000000, target: 60000000, units: 7, trend: 'down', change: -5.8 },
  { id: '5', name: 'Vikram Joshi', role: 'Sales Executive', region: 'Hyderabad', bookings: 6, revenue: 42000000, target: 50000000, units: 6, trend: 'neutral', change: 0 },
  { id: '6', name: 'Sunita Reddy', role: 'Sales Executive', region: 'Chennai', bookings: 5, revenue: 38000000, target: 45000000, units: 5, trend: 'up', change: 6.2 },
];

const targetProgressData: TargetProgress[] = [
  { project: 'Green Valley', target: 200000000, achieved: 185000000, percentage: 92.5, trend: 8.5 },
  { project: 'Sunrise Heights', target: 150000000, achieved: 132000000, percentage: 88, trend: 5.2 },
  { project: 'Urban Oasis', target: 120000000, achieved: 106000000, percentage: 88.3, trend: 12.1 },
  { project: 'Skyline Towers', target: 100000000, achieved: 79000000, percentage: 79, trend: -2.3 },
  { project: 'Marina View', target: 60000000, achieved: 52000000, percentage: 86.7, trend: 15.8 },
];

const salesVelocityData: SalesVelocity[] = [
  { stage: 'Lead to Qualification', avgDays: 3.2, count: 1080, color: '#3b82f6' },
  { stage: 'Qualification to Visit', avgDays: 5.8, count: 620, color: '#6366f1' },
  { stage: 'Visit to Negotiation', avgDays: 8.4, count: 285, color: '#8b5cf6' },
  { stage: 'Negotiation to Booking', avgDays: 12.5, count: 142, color: '#22c55e' },
];

const kpiMetrics: KPIMetric[] = [
  { title: 'Total Revenue', value: '₹55.4 Cr', change: 18.5, trend: 'up', icon: IndianRupee, description: 'vs last quarter' },
  { title: 'Active Leads', value: '2,450', change: 12.3, trend: 'up', icon: Users, description: 'vs last month' },
  { title: 'Conversion Rate', value: '5.8%', change: -0.8, trend: 'down', icon: Target, description: 'vs last quarter' },
  { title: 'Avg Deal Size', value: '₹42.5 L', change: 8.2, trend: 'up', icon: DollarSign, description: 'vs last month' },
];

// ============================================
// UTILITY FUNCTIONS
// ============================================

const formatCurrency = (amount: number): string => {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)} L`;
  return `₹${amount.toLocaleString('en-IN')}`;
};

const formatNumber = (num: number): string => num.toLocaleString('en-IN');

const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Chart configuration
const chartConfig: ChartConfig = {
  revenue: { label: 'Revenue', color: '#22c55e' },
  target: { label: 'Target', color: '#94a3b8' },
  previousYear: { label: 'Previous Year', color: '#cbd5e1' },
};

// ============================================
// SUB-COMPONENTS
// ============================================

/**
 * KPI Metric Card
 */
function KPIMetricCard({ data }: { data: KPIMetric }) {
  const Icon = data.icon;
  const isPositive = data.change > 0;
  
  return (
    <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-300">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground mb-1">{data.title}</p>
            <p className="text-2xl font-bold text-foreground mb-2">{data.value}</p>
            <div className="flex items-center gap-2">
              <Badge 
                variant={isPositive ? 'default' : 'destructive'}
                className={cn(
                  "text-xs font-medium gap-1",
                  isPositive && "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-0",
                  !isPositive && "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-0"
                )}
              >
                {isPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {isPositive ? '+' : ''}{data.change}%
              </Badge>
              <span className="text-xs text-muted-foreground">{data.description}</span>
            </div>
          </div>
          <div className={cn(
            "p-2.5 rounded-xl",
            isPositive ? "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400" : "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400"
          )}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Revenue Trend Chart with Recharts
 */
function RevenueTrendChart({ data }: { data: MonthlyRevenueData[] }) {
  const [activeMetric, setActiveMetric] = useState<'revenue' | 'bookings'>('revenue');
  
  const chartData = data.map(item => ({
    ...item,
    revenueCr: item.revenue / 10000000,
    targetCr: item.target / 10000000,
    previousYearCr: (item.previousYear || 0) / 10000000,
  }));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Tabs value={activeMetric} onValueChange={(v) => setActiveMetric(v as 'revenue' | 'bookings')}>
          <TabsList className="grid w-[200px] grid-cols-2">
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
            <TabsTrigger value="bookings">Bookings</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="text-muted-foreground">Actual</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-gray-400" />
            <span className="text-muted-foreground">Target</span>
          </div>
        </div>
      </div>
      
      <ChartContainer config={chartConfig} className="h-[280px] w-full">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
          <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
          <YAxis 
            tick={{ fontSize: 12 }} 
            stroke="hsl(var(--muted-foreground))"
            tickFormatter={(value) => `₹${value}Cr`}
          />
          <Tooltip
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const data = payload[0].payload;
              return (
                <div className="bg-background border rounded-lg p-3 shadow-lg">
                  <p className="font-semibold text-sm mb-2">{label}</p>
                  <div className="space-y-1 text-xs">
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Revenue:</span>
                      <span className="font-medium">{formatCurrency(data.revenue)}</span>
                    </p>
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Target:</span>
                      <span className="font-medium">{formatCurrency(data.target)}</span>
                    </p>
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Bookings:</span>
                      <span className="font-medium">{data.bookings}</span>
                    </p>
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Achievement:</span>
                      <span className={data.revenue >= data.target ? 'text-green-600' : 'text-amber-600'}>
                        {((data.revenue / data.target) * 100).toFixed(1)}%
                      </span>
                    </p>
                  </div>
                </div>
              );
            }}
          />
          <ReferenceLine y={0} stroke="transparent" />
          <Area
            type="monotone"
            dataKey="revenueCr"
            stroke="#22c55e"
            strokeWidth={2}
            fill="url(#revenueGradient)"
            name="Revenue"
          />
          <Line
            type="monotone"
            dataKey="targetCr"
            stroke="#94a3b8"
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={false}
            name="Target"
          />
        </AreaChart>
      </ChartContainer>
    </div>
  );
}

/**
 * Sales by Project Pie Chart
 */
function SalesByProjectChart({ data }: { data: ProjectSalesData[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  return (
    <div className="flex flex-col lg:flex-row items-center gap-6">
      <div className="relative w-48 h-48">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={2}
              dataKey="value"
              onMouseEnter={(_, index) => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(null)}
            >
              {data.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`}
                  fill={entry.color}
                  stroke={activeIndex === index ? 'hsl(var(--background))' : 'transparent'}
                  strokeWidth={activeIndex === index ? 2 : 0}
                  style={{ 
                    filter: activeIndex === index ? 'brightness(1.1)' : 'none',
                    transform: activeIndex === index ? 'scale(1.02)' : 'scale(1)',
                    transformOrigin: 'center',
                    transition: 'all 0.2s ease',
                  }}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <p className="text-lg font-bold">{formatCurrency(total)}</p>
            <p className="text-xs text-muted-foreground">Total Sales</p>
          </div>
        </div>
      </div>
      
      <div className="flex-1 space-y-2 w-full">
        {data.map((item, index) => (
          <div 
            key={index}
            className={cn(
              "flex items-center justify-between p-2.5 rounded-lg transition-colors cursor-pointer",
              activeIndex === index ? "bg-muted" : "hover:bg-muted/50"
            )}
            onMouseEnter={() => setActiveIndex(index)}
            onMouseLeave={() => setActiveIndex(null)}
          >
            <div className="flex items-center gap-3">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: item.color }}
              />
              <span className="text-sm font-medium">{item.name}</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">{item.units} units</span>
              <span className="text-sm font-semibold">{formatCurrency(item.value)}</span>
              <Badge variant="outline" className="text-xs">
                {((item.value / total) * 100).toFixed(1)}%
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Conversion Funnel Visualization
 */
function ConversionFunnel({ data }: { data: FunnelStage[] }) {
  return (
    <div className="space-y-3">
      {data.map((item, index) => (
        <div key={index} className="relative group">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: item.color }}
              />
              <span className="text-sm font-medium">{item.stage}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold">{formatNumber(item.count)}</span>
              <Badge 
                variant="secondary" 
                className="text-xs"
                style={{ 
                  backgroundColor: `${item.color}20`,
                  color: item.color,
                  border: 'none'
                }}
              >
                {item.percentage.toFixed(1)}%
              </Badge>
            </div>
          </div>
          <div className="relative h-3 bg-muted rounded-full overflow-hidden">
            <div 
              className="h-full rounded-full transition-all duration-500 group-hover:opacity-80"
              style={{ 
                width: `${item.percentage}%`,
                backgroundColor: item.color,
                backgroundImage: `linear-gradient(to right, ${item.color}, ${item.color}dd)`
              }}
            />
          </div>
          {index < data.length - 1 && (
            <div className="flex items-center justify-end mt-1.5 gap-2">
              <ArrowDownRight className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">
                {item.conversionRate < 100 ? `${item.conversionRate}% conversion rate` : 'Entry point'}
              </span>
            </div>
          )}
        </div>
      ))}
      
      <Separator className="my-4" />
      
      <div className="grid grid-cols-3 gap-4 text-center">
        <div className="p-3 rounded-lg bg-muted/50">
          <p className="text-xl font-bold text-foreground">5.8%</p>
          <p className="text-xs text-muted-foreground">Overall Conv.</p>
        </div>
        <div className="p-3 rounded-lg bg-muted/50">
          <p className="text-xl font-bold text-foreground">₹42.5 L</p>
          <p className="text-xs text-muted-foreground">Avg. Deal Size</p>
        </div>
        <div className="p-3 rounded-lg bg-muted/50">
          <p className="text-xl font-bold text-foreground">29.9 days</p>
          <p className="text-xs text-muted-foreground">Avg. Cycle</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Top Performers Leaderboard
 */
function TopPerformersLeaderboard({ data }: { data: TopPerformer[] }) {
  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Crown className="h-5 w-5 text-yellow-500" />;
      case 2: return <Medal className="h-5 w-5 text-gray-400" />;
      case 3: return <Award className="h-5 w-5 text-amber-600" />;
      default: return <Star className="h-5 w-5 text-gray-300" />;
    }
  };

  return (
    <ScrollArea className="h-[400px] pr-4">
      <div className="space-y-3">
        {data.map((performer, index) => {
          const progress = (performer.revenue / performer.target) * 100;
          const isPositive = performer.change > 0;
          
          return (
            <div 
              key={performer.id}
              className={cn(
                "flex items-center gap-4 p-3 rounded-xl transition-all hover:shadow-md",
                index === 0 && "bg-gradient-to-r from-yellow-50 to-amber-50 dark:from-yellow-900/10 dark:to-amber-900/10 border border-yellow-200 dark:border-yellow-800/50"
              )}
            >
              <div className="flex-shrink-0">{getRankIcon(index + 1)}</div>
              
              <Avatar className="h-10 w-10">
                <AvatarImage src={performer.avatar} />
                <AvatarFallback className={cn(
                  "text-sm font-semibold",
                  index === 0 ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" :
                  "bg-muted text-muted-foreground"
                )}>
                  {performer.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between mb-1">
                  <div>
                    <p className="text-sm font-semibold truncate">{performer.name}</p>
                    <p className="text-xs text-muted-foreground">{performer.role} • {performer.region}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{formatCurrency(performer.revenue)}</p>
                    <div className="flex items-center gap-1 justify-end">
                      {isPositive ? (
                        <ArrowUpRight className="h-3 w-3 text-green-500" />
                      ) : performer.change < 0 ? (
                        <ArrowDownRight className="h-3 w-3 text-red-500" />
                      ) : (
                        <TrendingFlat className="h-3 w-3 text-gray-500" />
                      )}
                      <span className={cn(
                        "text-xs",
                        isPositive ? "text-green-600" : performer.change < 0 ? "text-red-600" : "text-gray-500"
                      )}>
                        {isPositive ? '+' : ''}{performer.change}%
                      </span>
                    </div>
                  </div>
                </div>
                <Progress value={Math.min(progress, 100)} className="h-1.5" />
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-muted-foreground">
                    {performer.bookings} bookings
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {progress.toFixed(0)}% of target
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}

/**
 * Target vs Actual Progress Bars
 */
function TargetProgressBars({ data }: { data: TargetProgress[] }) {
  const sortedData = [...data].sort((a, b) => b.percentage - a.percentage);
  
  return (
    <div className="space-y-4">
      {sortedData.map((item, index) => {
        const isPositive = item.trend > 0;
        const isNearTarget = item.percentage >= 80 && item.percentage < 100;
        const isAchieved = item.percentage >= 100;
        
        return (
          <div key={index} className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">{item.project}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">
                  {formatCurrency(item.achieved)} / {formatCurrency(item.target)}
                </span>
                <div className={cn(
                  "flex items-center gap-1 text-xs",
                  isPositive ? "text-green-600" : "text-red-600"
                )}>
                  {isPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                  {isPositive ? '+' : ''}{item.trend}%
                </div>
              </div>
            </div>
            <div className="relative h-2.5 bg-muted rounded-full overflow-hidden">
              <div 
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  isAchieved && "bg-gradient-to-r from-green-500 to-emerald-400",
                  isNearTarget && !isAchieved && "bg-gradient-to-r from-amber-500 to-yellow-400",
                  !isNearTarget && !isAchieved && "bg-gradient-to-r from-red-500 to-orange-400"
                )}
                style={{ width: `${Math.min(item.percentage, 100)}%` }}
              />
              {isAchieved && (
                <div className="absolute right-1 top-1/2 -translate-y-1/2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                </div>
              )}
            </div>
            <div className="flex items-center justify-between text-xs">
              <Badge 
                variant="outline"
                className={cn(
                  isAchieved && "border-green-300 text-green-700 dark:border-green-700 dark:text-green-400",
                  isNearTarget && !isAchieved && "border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-400",
                  !isNearTarget && !isAchieved && "border-red-300 text-red-700 dark:border-red-700 dark:text-red-400"
                )}
              >
                {item.percentage.toFixed(1)}%
              </Badge>
              <span className="text-muted-foreground">
                {isAchieved ? 'Target Achieved!' : isNearTarget ? 'Near Target' : 'Below Target'}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Sales Velocity Metrics
 */
function SalesVelocityChart({ data }: { data: SalesVelocity[] }) {
  const totalDays = data.reduce((sum, item) => sum + item.avgDays, 0);
  
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Sales Cycle Breakdown</h4>
        <Badge variant="outline" className="gap-1">
          <Timer className="h-3 w-3" />
          {totalDays.toFixed(1)} days total
        </Badge>
      </div>
      
      <ChartContainer config={chartConfig} className="h-[180px] w-full">
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--border))" />
          <XAxis type="number" tick={{ fontSize: 11 }} unit=" days" />
          <YAxis 
            dataKey="stage" 
            type="category" 
            width={100} 
            tick={{ fontSize: 11 }}
            tickFormatter={(value) => value.length > 15 ? `${value.substring(0, 15)}...` : value}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const data = payload[0].payload;
              return (
                <div className="bg-background border rounded-lg p-2 shadow-lg">
                  <p className="font-semibold text-xs mb-1">{data.stage}</p>
                  <p className="text-xs text-muted-foreground">
                    Avg: <span className="font-medium text-foreground">{data.avgDays} days</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Count: <span className="font-medium text-foreground">{formatNumber(data.count)}</span>
                  </p>
                </div>
              );
            }}
          />
          <Bar dataKey="avgDays" radius={[0, 4, 4, 0]}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
      
      <div className="grid grid-cols-2 gap-3">
        {data.map((item, index) => (
          <div key={index} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
            <div className="flex-1">
              <p className="text-xs font-medium truncate">{item.stage.split(' ')[0]}</p>
              <p className="text-xs text-muted-foreground">{item.avgDays} days</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function SalesAnalytics() {
  const [timeRange, setTimeRange] = useState('year');
  const [projectFilter, setProjectFilter] = useState('all');
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from APIs
  const { data: salesData, isLoading: salesLoading, refetch: refetchSales } = useSalesReport();
  const { data: revenueData, isLoading: revenueLoading, refetch: refetchRevenue } = useRevenueReport();
  const { data: dashboardStats, isLoading: statsLoading, refetch: refetchStats } = useDashboardStats(
    projectFilter !== 'all' ? projectFilter : undefined
  );

  const isLoading = salesLoading || revenueLoading || statsLoading;

  // Enable real data when APIs have loaded
  useEffect(() => {
    if (salesData || revenueData || dashboardStats) {
      setUseRealData(true);
    }
  }, [salesData, revenueData, dashboardStats]);

  const handleRefresh = () => {
    refetchSales();
    refetchRevenue();
    refetchStats();
  };

  // Use real data from dashboard stats when available
  const totalRevenue = useMemo(() => {
    if (useRealData && dashboardStats?.revenue) {
      return dashboardStats.revenue.collected + dashboardStats.revenue.pending;
    }
    return monthlyRevenueData.reduce((sum, item) => sum + item.revenue, 0);
  }, [dashboardStats, useRealData]);

  const totalBookings = useMemo(() => {
    if (useRealData && dashboardStats?.bookings) {
      return dashboardStats.bookings.total;
    }
    return monthlyRevenueData.reduce((sum, item) => sum + item.bookings, 0);
  }, [dashboardStats, useRealData]);

  // KPI data from real API when available
  const kpiData = useMemo(() => {
    if (useRealData && dashboardStats) {
      return [
        {
          title: 'Total Revenue',
          value: `₹${(totalRevenue / 10000000).toFixed(1)} Cr`,
          change: 12.5,
          trend: 'up' as const,
          icon: IndianRupee,
          description: 'Total booking value',
        },
        {
          title: 'Total Bookings',
          value: totalBookings,
          change: 8.3,
          trend: 'up' as const,
          icon: Building2,
          description: 'Units booked this period',
        },
        {
          title: 'Active Leads',
          value: dashboardStats.leads?.total || 0,
          change: -2.1,
          trend: 'down' as const,
          icon: Users,
          description: 'Leads in pipeline',
        },
        {
          title: 'Conversion Rate',
          value: `${((dashboardStats.bookings?.total / (dashboardStats.leads?.total || 1)) * 100).toFixed(1)}%`,
          change: 5.2,
          trend: 'up' as const,
          icon: Target,
          description: 'Lead to booking rate',
        },
      ];
    }
    return kpiMetrics;
  }, [dashboardStats, totalRevenue, totalBookings, useRealData]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            Sales Analytics
          </h2>
          <p className="text-sm text-muted-foreground">
            Comprehensive sales performance metrics and insights
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={projectFilter} onValueChange={setProjectFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Select Project" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              {projectSalesData.map(p => (
                <SelectItem key={p.name} value={p.name.toLowerCase().replace(/\s+/g, '-')}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Time Range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="quarter">Quarter</SelectItem>
              <SelectItem value="halfyear">Half Year</SelectItem>
              <SelectItem value="year">Year</SelectItem>
            </SelectContent>
          </Select>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon" onClick={handleRefresh} disabled={isRefreshing}>
                  <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Refresh Data</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon">
                  <Download className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Export Report</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiMetrics.map((kpi, index) => (
          <KPIMetricCard key={index} data={kpi} />
        ))}
      </div>

      {/* Revenue Trend Chart */}
      <Card className="hover:shadow-lg transition-shadow">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Revenue Trend
              </CardTitle>
              <CardDescription>Monthly revenue performance vs targets</CardDescription>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-foreground">{formatCurrency(totalRevenue)}</p>
              <p className="text-xs text-muted-foreground">{totalBookings} total bookings</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <RevenueTrendChart data={revenueChartData} />
        </CardContent>
      </Card>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales by Project */}
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChartIcon className="h-5 w-5 text-primary" />
              Sales by Project
            </CardTitle>
            <CardDescription>Revenue distribution across projects</CardDescription>
          </CardHeader>
          <CardContent>
            <SalesByProjectChart data={projectSalesData} />
          </CardContent>
        </Card>

        {/* Conversion Funnel */}
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              Conversion Funnel
            </CardTitle>
            <CardDescription>Lead to booking conversion stages</CardDescription>
          </CardHeader>
          <CardContent>
            <ConversionFunnel data={funnelData} />
          </CardContent>
        </Card>
      </div>

      {/* Second Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Performers */}
        <Card className="lg:col-span-2 hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-primary" />
              Top Performers
            </CardTitle>
            <CardDescription>Sales team leaderboard for current period</CardDescription>
          </CardHeader>
          <CardContent>
            <TopPerformersLeaderboard data={topPerformers} />
          </CardContent>
        </Card>

        {/* Sales Velocity */}
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Speed className="h-5 w-5 text-primary" />
              Sales Velocity
            </CardTitle>
            <CardDescription>Average time per sales stage</CardDescription>
          </CardHeader>
          <CardContent>
            <SalesVelocityChart data={salesVelocityData} />
          </CardContent>
        </Card>
      </div>

      {/* Target Progress */}
      <Card className="hover:shadow-lg transition-shadow">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                Target vs Actual
              </CardTitle>
              <CardDescription>Project-wise target achievement progress</CardDescription>
            </div>
            <Badge variant="outline" className="gap-1">
              <Gauge className="h-3 w-3" />
              Overall: {((targetProgressData.reduce((sum, p) => sum + p.achieved, 0) / targetProgressData.reduce((sum, p) => sum + p.target, 0)) * 100).toFixed(1)}%
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <TargetProgressBars data={targetProgressData} />
        </CardContent>
      </Card>
    </div>
  );
}
