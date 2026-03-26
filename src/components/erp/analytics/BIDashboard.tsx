'use client';

/**
 * ============================================
 * BUSINESS INTELLIGENCE DASHBOARD
 * ============================================
 * 
 * Enterprise-grade analytics dashboard with
 * real-time data visualization and insights.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from '@/components/ui/card';
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import {
  TrendingUp, TrendingDown, Minus,
  DollarSign, Users, Building2, FileText,
  Target, Clock, AlertTriangle, BarChart3,
  PieChart, LineChart, Activity, RefreshCw,
  Download, Filter, Calendar, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import { useDashboardStats, useRevenueReport, useSalesReport, useAgingReport } from '@/hooks/use-erp-api';

// ============================================
// Types
// ============================================

interface KPIData {
  totalRevenue: number;
  revenueGrowth: number;
  totalBookings: number;
  bookingsGrowth: number;
  averageBookingValue: number;
  totalLeads: number;
  leadsGrowth: number;
  conversionRate: number;
  totalCollections: number;
  collectionsGrowth: number;
  overdueAmount: number;
  overdueCount: number;
  totalUnits: number;
  soldUnits: number;
  bookedUnits: number;
  availableUnits: number;
  activeProjects: number;
}

interface TrendPoint {
  date: string;
  value: number;
  changePercent?: number;
}

interface TrendData {
  metric: string;
  data: TrendPoint[];
  trend: 'up' | 'down' | 'stable';
  trendStrength: number;
  forecast?: TrendPoint[];
}

interface FunnelStage {
  stage: string;
  count: number;
  percentage: number;
}

interface SalesPerformer {
  id: string;
  name: string;
  leads: number;
  conversions: number;
  revenue: number;
  conversionRate: number;
}

interface PredictiveInsight {
  type: string;
  confidence: number;
  prediction: number | string;
  factors: string[];
  recommendation?: string;
}

interface DashboardData {
  kpi: KPIData;
  revenueTrend: TrendData;
  leadFunnel: {
    stages: FunnelStage[];
    conversionRates: { from: string; to: string; rate: number }[];
  };
  salesPerformance: {
    topPerformers: SalesPerformer[];
    teamMetrics: {
      totalLeads: number;
      totalConversions: number;
      totalRevenue: number;
      avgConversionRate: number;
    };
  };
  projectAnalytics: {
    projects: any[];
    summary: {
      totalProjects: number;
      totalUnits: number;
      totalSold: number;
      totalBooked: number;
      totalRevenue: number;
    };
  };
  paymentAnalytics: {
    collections: TrendPoint[];
    byStatus: { status: string; count: number; amount: number }[];
    overdue: { count: number; amount: number; avgDaysOverdue: number };
  };
  insights: PredictiveInsight[];
}

// ============================================
// Utility Functions
// ============================================

const formatCurrency = (value: number): string => {
  if (value >= 10000000) {
    return `₹${(value / 10000000).toFixed(2)}Cr`;
  }
  if (value >= 100000) {
    return `₹${(value / 100000).toFixed(2)}L`;
  }
  return `₹${value.toLocaleString('en-IN')}`;
};

const formatNumber = (value: number): string => {
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}K`;
  }
  return value.toString();
};

const formatPercent = (value: number): string => {
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
};

const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
  switch (trend) {
    case 'up':
      return <TrendingUp className="h-4 w-4 text-green-500" />;
    case 'down':
      return <TrendingDown className="h-4 w-4 text-red-500" />;
    default:
      return <Minus className="h-4 w-4 text-gray-500" />;
  }
};

// ============================================
// Components
// ============================================

const MetricCard: React.FC<{
  title: string;
  value: string | number;
  change?: number;
  icon: React.ReactNode;
  format?: 'currency' | 'number' | 'percent';
  description?: string;
}> = ({ title, value, change, icon, format = 'number', description }) => {
  const formattedValue = typeof value === 'number'
    ? format === 'currency' ? formatCurrency(value) : formatNumber(value)
    : value;
  
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{formattedValue}</p>
            {change !== undefined && (
              <div className="flex items-center gap-1">
                {change >= 0 ? (
                  <ArrowUpRight className="h-3 w-3 text-green-500" />
                ) : (
                  <ArrowDownRight className="h-3 w-3 text-red-500" />
                )}
                <span className={`text-xs ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatPercent(change)}
                </span>
                <span className="text-xs text-muted-foreground">vs last month</span>
              </div>
            )}
          </div>
          <div className="p-2 bg-primary/10 rounded-lg">
            {icon}
          </div>
        </div>
        {description && (
          <p className="text-xs text-muted-foreground mt-2">{description}</p>
        )}
      </CardContent>
    </Card>
  );
};

const SimpleChart: React.FC<{
  data: TrendPoint[];
  height?: number;
  showForecast?: boolean;
}> = ({ data, height = 200, showForecast = false }) => {
  if (!data || data.length === 0) return <div className="text-center text-muted-foreground py-8">No data available</div>;
  
  const maxValue = Math.max(...data.map(d => d.value), 1);
  const barWidth = 100 / data.length;
  
  return (
    <div className="w-full" style={{ height }}>
      <div className="flex items-end justify-between h-full gap-1">
        {data.slice(-12).map((point, index) => (
          <div
            key={index}
            className="flex flex-col items-center flex-1"
          >
            <div
              className="w-full bg-primary/80 rounded-t transition-all hover:bg-primary"
              style={{
                height: `${(point.value / maxValue) * (height - 40)}px`,
                minHeight: '4px',
              }}
              title={`${point.date}: ${formatCurrency(point.value)}`}
            />
            {index % 2 === 0 && (
              <span className="text-[10px] text-muted-foreground mt-1 truncate w-full text-center">
                {new Date(point.date).toLocaleDateString('en-US', { month: 'short' })}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

const FunnelChart: React.FC<{ stages: FunnelStage[] }> = ({ stages }) => {
  const maxCount = Math.max(...stages.map(s => s.count), 1);
  
  const stageColors: Record<string, string> = {
    'PROSPECT': 'bg-blue-500',
    'QUALIFIED': 'bg-indigo-500',
    'HOT': 'bg-orange-500',
    'WARM': 'bg-yellow-500',
    'COLD': 'bg-gray-400',
    'BOOKED': 'bg-green-500',
    'CONVERTED': 'bg-green-600',
    'NEW': 'bg-blue-400',
    'CONTACTED': 'bg-blue-500',
    'INTERESTED': 'bg-indigo-500',
    'SITE_VISIT': 'bg-purple-500',
    'NEGOTIATION': 'bg-orange-500',
    'LOST': 'bg-red-400',
    'JUNK': 'bg-gray-300',
  };
  
  return (
    <div className="space-y-2">
      {stages.map((stage, index) => (
        <div key={stage.stage} className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="font-medium">{stage.stage}</span>
            <span className="text-muted-foreground">
              {stage.count} ({stage.percentage.toFixed(1)}%)
            </span>
          </div>
          <div className="h-6 bg-gray-100 rounded overflow-hidden">
            <div
              className={`h-full ${stageColors[stage.stage] || 'bg-primary'} transition-all`}
              style={{ width: `${(stage.count / maxCount) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

const SalesLeaderboard: React.FC<{ performers: SalesPerformer[] }> = ({ performers }) => (
  <div className="space-y-3">
    {performers.slice(0, 5).map((performer, index) => (
      <div key={performer.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white ${
            index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-amber-600' : 'bg-gray-300'
          }`}>
            {index + 1}
          </div>
          <div>
            <p className="font-medium">{performer.name}</p>
            <p className="text-xs text-muted-foreground">
              {performer.conversions} conversions • {performer.conversionRate.toFixed(1)}% rate
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-bold text-green-600">{formatCurrency(performer.revenue)}</p>
          <p className="text-xs text-muted-foreground">{performer.leads} leads</p>
        </div>
      </div>
    ))}
  </div>
);

const InsightsPanel: React.FC<{ insights: PredictiveInsight[] }> = ({ insights }) => (
  <div className="space-y-3">
    {insights.map((insight, index) => (
      <Card key={index} className="border-l-4 border-l-primary">
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="capitalize">
                  {insight.type.replace(/_/g, ' ')}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {(insight.confidence * 100).toFixed(0)}% confidence
                </span>
              </div>
              <p className="mt-2 font-medium">
                {typeof insight.prediction === 'number' 
                  ? formatCurrency(insight.prediction) 
                  : insight.prediction}
              </p>
            </div>
            <Activity className="h-5 w-5 text-primary" />
          </div>
          {insight.recommendation && (
            <p className="text-sm text-muted-foreground mt-2">
              💡 {insight.recommendation}
            </p>
          )}
          <div className="flex flex-wrap gap-1 mt-2">
            {insight.factors.map((factor, i) => (
              <Badge key={i} variant="secondary" className="text-xs">
                {factor}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    ))}
  </div>
);

// ============================================
// Main Dashboard Component
// ============================================

const BusinessIntelligenceDashboard: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [timeRange, setTimeRange] = useState('month');
  
  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/analytics?type=dashboard');
      const result = await response.json();
      
      if (result.success) {
        setData(result.data);
      } else {
        setError(result.error || 'Failed to fetch analytics');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error('Analytics fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);
  
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAnalytics();
    setTimeout(() => setRefreshing(false), 500);
  };
  
  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);
  
  if (loading) {
    return (
      <div className="space-y-4 p-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }
  
  if (error) {
    return (
      <Card className="m-6">
        <CardContent className="p-6 text-center">
          <AlertTriangle className="h-12 w-12 mx-auto text-yellow-500 mb-4" />
          <h3 className="text-lg font-medium mb-2">Unable to load analytics</h3>
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button onClick={fetchAnalytics}>Try Again</Button>
        </CardContent>
      </Card>
    );
  }
  
  if (!data) return null;
  
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Business Intelligence Dashboard</h1>
          <p className="text-muted-foreground">Real-time analytics and insights</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="quarter">This Quarter</SelectItem>
              <SelectItem value="year">This Year</SelectItem>
            </SelectContent>
          </Select>
          <Button 
            variant="outline" 
            size="icon"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </Button>
          <Button variant="outline" size="icon">
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Revenue"
          value={data.kpi.totalRevenue}
          change={data.kpi.revenueGrowth}
          icon={<DollarSign className="h-5 w-5 text-primary" />}
          format="currency"
        />
        <MetricCard
          title="Total Bookings"
          value={data.kpi.totalBookings}
          change={data.kpi.bookingsGrowth}
          icon={<FileText className="h-5 w-5 text-primary" />}
        />
        <MetricCard
          title="Total Leads"
          value={data.kpi.totalLeads}
          change={data.kpi.leadsGrowth}
          icon={<Users className="h-5 w-5 text-primary" />}
        />
        <MetricCard
          title="Conversion Rate"
          value={`${data.kpi.conversionRate.toFixed(1)}%`}
          icon={<Target className="h-5 w-5 text-primary" />}
        />
        <MetricCard
          title="Collections"
          value={data.kpi.totalCollections}
          change={data.kpi.collectionsGrowth}
          icon={<DollarSign className="h-5 w-5 text-green-600" />}
          format="currency"
        />
        <MetricCard
          title="Overdue Amount"
          value={data.kpi.overdueAmount}
          icon={<AlertTriangle className="h-5 w-5 text-red-500" />}
          format="currency"
          description={`${data.kpi.overdueCount} overdue payments`}
        />
        <MetricCard
          title="Inventory Sold"
          value={`${data.kpi.soldUnits}/${data.kpi.totalUnits}`}
          icon={<Building2 className="h-5 w-5 text-primary" />}
          description={`${data.kpi.bookedUnits} booked, ${data.kpi.availableUnits} available`}
        />
        <MetricCard
          title="Active Projects"
          value={data.kpi.activeProjects}
          icon={<Building2 className="h-5 w-5 text-primary" />}
        />
      </div>
      
      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Trend */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <LineChart className="h-5 w-5" />
                  Revenue Trend
                </CardTitle>
                <CardDescription>Monthly revenue over time</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {getTrendIcon(data.revenueTrend.trend)}
                <span className="text-sm font-medium capitalize">{data.revenueTrend.trend}</span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <SimpleChart data={data.revenueTrend.data} height={200} showForecast />
          </CardContent>
        </Card>
        
        {/* Lead Funnel */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Lead Funnel
            </CardTitle>
            <CardDescription>Conversion stages breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <FunnelChart stages={data.leadFunnel.stages} />
          </CardContent>
        </Card>
      </div>
      
      {/* Second Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Performance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Top Performers
            </CardTitle>
            <CardDescription>Leading sales executives</CardDescription>
          </CardHeader>
          <CardContent>
            <SalesLeaderboard performers={data.salesPerformance.topPerformers} />
          </CardContent>
        </Card>
        
        {/* Predictive Insights */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              AI Insights
            </CardTitle>
            <CardDescription>Predictive analytics & recommendations</CardDescription>
          </CardHeader>
          <CardContent>
            <InsightsPanel insights={data.insights} />
          </CardContent>
        </Card>
      </div>
      
      {/* Payment Analytics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Payment Analytics
          </CardTitle>
          <CardDescription>Collection trends and overdue analysis</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h4 className="font-medium mb-4">Collections Trend</h4>
              <SimpleChart data={data.paymentAnalytics.collections} height={150} />
            </div>
            <div>
              <h4 className="font-medium mb-4">Payment Status</h4>
              <div className="space-y-2">
                {data.paymentAnalytics.byStatus.map((status) => (
                  <div key={status.status} className="flex justify-between items-center">
                    <span className="text-sm">{status.status}</span>
                    <div className="text-right">
                      <span className="font-medium">{status.count}</span>
                      <span className="text-xs text-muted-foreground ml-2">
                        {formatCurrency(status.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-medium mb-4">Overdue Analysis</h4>
              <div className="bg-red-50 p-4 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Overdue Count</span>
                  <span className="font-bold text-red-600">{data.paymentAnalytics.overdue.count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Overdue Amount</span>
                  <span className="font-bold text-red-600">
                    {formatCurrency(data.paymentAnalytics.overdue.amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Avg Days Overdue</span>
                  <span className="font-bold text-red-600">
                    {Math.round(data.paymentAnalytics.overdue.avgDaysOverdue)} days
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Footer */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Last updated: {new Date().toLocaleString()}
        </span>
        <span>
          Data refreshes every 5 minutes
        </span>
      </div>
    </div>
  );
};

export default BusinessIntelligenceDashboard;
