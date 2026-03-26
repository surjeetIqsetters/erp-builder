/**
 * ============================================
 * LEAD ANALYTICS DASHBOARD
 * ============================================
 * 
 * Advanced lead analytics with comprehensive visualizations:
 * - Lead source distribution chart
 * - Lead status flow/sankey diagram
 * - Response time metrics
 * - Lead scoring distribution
 * - Conversion rate by channel
 * - Geographic distribution
 */

'use client';

import React, { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Treemap,
  AreaChart,
  Area,
  ComposedChart,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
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
  type ChartConfig,
} from '@/components/ui/chart';
import { useDashboardStats, useSalesReport } from '@/hooks/use-erp-api';
import {
  Users,
  UserPlus,
  Clock,
  Target,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Globe,
  MapPin,
  Phone,
  Mail,
  Globe2,
  Building2,
  Loader2,
  Share2,
  MessageSquare,
  Calendar,
  Zap,
  Award,
  Star,
  RefreshCw,
  Download,
  Filter,
  Activity,
  Gauge,
  Timer,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  PieChart as PieChartIcon,
  Layers,
  Radio,
  Wifi,
  Map,
} from 'lucide-react';

// ============================================
// TYPES
// ============================================

interface LeadSourceData {
  source: string;
  count: number;
  percentage: number;
  conversionRate: number;
  avgResponseTime: number;
  color: string;
  icon: React.ElementType;
}

interface LeadStatusFlow {
  fromStage: string;
  toStage: string;
  count: number;
  percentage: number;
}

interface LeadStageData {
  stage: string;
  count: number;
  percentage: number;
  avgDays: number;
  color: string;
}

interface ResponseTimeMetric {
  channel: string;
  avgResponseTime: number;
  targetTime: number;
  withinTarget: number;
  total: number;
  trend: number;
}

interface LeadScoreDistribution {
  scoreRange: string;
  count: number;
  percentage: number;
  converted: number;
  conversionRate: number;
  color: string;
}

interface ChannelConversion {
  channel: string;
  leads: number;
  qualified: number;
  converted: number;
  conversionRate: number;
  cost: number;
  costPerLead: number;
  color: string;
}

interface GeographicData {
  region: string;
  leads: number;
  percentage: number;
  qualified: number;
  converted: number;
  growth: number;
  lat?: number;
  lng?: number;
}

interface LeadTrend {
  date: string;
  newLeads: number;
  qualified: number;
  converted: number;
  responseTime: number;
}

interface KPIMetric {
  title: string;
  value: string;
  change: number;
  trend: 'up' | 'down' | 'neutral';
  icon: React.ElementType;
  description: string;
  color: string;
}

// ============================================
// MOCK DATA
// ============================================

const leadSourceData: LeadSourceData[] = [
  { source: 'Website', count: 520, percentage: 26, conversionRate: 8.2, avgResponseTime: 2.5, color: '#3b82f6', icon: Globe2 },
  { source: 'Referral', count: 380, percentage: 19, conversionRate: 15.5, avgResponseTime: 4.2, color: '#22c55e', icon: Share2 },
  { source: 'Social Media', count: 295, percentage: 14.8, conversionRate: 5.8, avgResponseTime: 1.8, color: '#8b5cf6', icon: MessageSquare },
  { source: 'Property Portal', count: 265, percentage: 13.3, conversionRate: 12.4, avgResponseTime: 3.5, color: '#f59e0b', icon: Building2 },
  { source: 'Walk-in', count: 180, percentage: 9, conversionRate: 22.1, avgResponseTime: 0.5, color: '#ec4899', icon: Users },
  { source: 'Event', count: 145, percentage: 7.3, conversionRate: 18.6, avgResponseTime: 6.2, color: '#14b8a6', icon: Calendar },
  { source: 'Cold Call', count: 125, percentage: 6.3, conversionRate: 4.2, avgResponseTime: 8.5, color: '#f43f5e', icon: Phone },
  { source: 'Email Campaign', count: 85, percentage: 4.3, conversionRate: 6.8, avgResponseTime: 12.3, color: '#64748b', icon: Mail },
];

const leadStageData: LeadStageData[] = [
  { stage: 'New', count: 520, percentage: 26, avgDays: 0.5, color: '#3b82f6' },
  { stage: 'Contacted', count: 380, percentage: 19, avgDays: 1.2, color: '#6366f1' },
  { stage: 'Qualified', count: 295, percentage: 14.8, avgDays: 3.5, color: '#8b5cf6' },
  { stage: 'Site Visit Scheduled', count: 180, percentage: 9, avgDays: 5.8, color: '#a855f7' },
  { stage: 'Site Visit Done', count: 145, percentage: 7.3, avgDays: 8.2, color: '#d946ef' },
  { stage: 'Negotiation', count: 125, percentage: 6.3, avgDays: 12.5, color: '#ec4899' },
  { stage: 'Booked', count: 85, percentage: 4.3, avgDays: 18.8, color: '#22c55e' },
  { stage: 'Lost', count: 265, percentage: 13.3, avgDays: 5.2, color: '#ef4444' },
];

const leadFlowData: LeadStatusFlow[] = [
  { fromStage: 'New', toStage: 'Contacted', count: 420, percentage: 80.8 },
  { fromStage: 'New', toStage: 'Lost', count: 100, percentage: 19.2 },
  { fromStage: 'Contacted', toStage: 'Qualified', count: 295, percentage: 70.2 },
  { fromStage: 'Contacted', toStage: 'Lost', count: 85, percentage: 20.2 },
  { fromStage: 'Qualified', toStage: 'Site Visit Scheduled', count: 180, percentage: 61.0 },
  { fromStage: 'Qualified', toStage: 'Lost', count: 55, percentage: 18.6 },
  { fromStage: 'Site Visit Scheduled', toStage: 'Site Visit Done', count: 145, percentage: 80.6 },
  { fromStage: 'Site Visit Scheduled', toStage: 'Lost', count: 25, percentage: 13.9 },
  { fromStage: 'Site Visit Done', toStage: 'Negotiation', count: 95, percentage: 65.5 },
  { fromStage: 'Site Visit Done', toStage: 'Lost', count: 45, percentage: 31.0 },
  { fromStage: 'Negotiation', toStage: 'Booked', count: 85, percentage: 89.5 },
  { fromStage: 'Negotiation', toStage: 'Lost', count: 10, percentage: 10.5 },
];

const responseTimeData: ResponseTimeMetric[] = [
  { channel: 'Phone Call', avgResponseTime: 2.5, targetTime: 5, withinTarget: 420, total: 480, trend: 12.5 },
  { channel: 'Website Form', avgResponseTime: 15.2, targetTime: 30, withinTarget: 380, total: 520, trend: -5.8 },
  { channel: 'WhatsApp', avgResponseTime: 8.5, targetTime: 15, withinTarget: 280, total: 320, trend: 18.2 },
  { channel: 'Email', avgResponseTime: 45.8, targetTime: 60, withinTarget: 85, total: 120, trend: -2.1 },
  { channel: 'Walk-in', avgResponseTime: 0.5, targetTime: 1, withinTarget: 178, total: 180, trend: 5.2 },
];

const leadScoreDistribution: LeadScoreDistribution[] = [
  { scoreRange: '0-20', count: 285, percentage: 14.3, converted: 5, conversionRate: 1.8, color: '#ef4444' },
  { scoreRange: '21-40', count: 420, percentage: 21, converted: 25, conversionRate: 6.0, color: '#f97316' },
  { scoreRange: '41-60', count: 515, percentage: 25.8, converted: 45, conversionRate: 8.7, color: '#eab308' },
  { scoreRange: '61-80', count: 480, percentage: 24, converted: 95, conversionRate: 19.8, color: '#22c55e' },
  { scoreRange: '81-100', count: 295, percentage: 14.8, converted: 142, conversionRate: 48.1, color: '#10b981' },
];

const channelConversionData: ChannelConversion[] = [
  { channel: 'Walk-in', leads: 180, qualified: 145, converted: 40, conversionRate: 22.2, cost: 180000, costPerLead: 1000, color: '#ec4899' },
  { channel: 'Event', leads: 145, qualified: 98, converted: 27, conversionRate: 18.6, cost: 450000, costPerLead: 3103, color: '#14b8a6' },
  { channel: 'Referral', leads: 380, qualified: 285, converted: 59, conversionRate: 15.5, cost: 38000, costPerLead: 100, color: '#22c55e' },
  { channel: 'Property Portal', leads: 265, qualified: 185, converted: 33, conversionRate: 12.5, cost: 265000, costPerLead: 1000, color: '#f59e0b' },
  { channel: 'Website', leads: 520, qualified: 320, converted: 43, conversionRate: 8.3, cost: 320000, costPerLead: 615, color: '#3b82f6' },
  { channel: 'Social Media', leads: 295, qualified: 165, converted: 17, conversionRate: 5.8, cost: 185000, costPerLead: 627, color: '#8b5cf6' },
  { channel: 'Cold Call', leads: 125, qualified: 55, converted: 5, conversionRate: 4.0, cost: 75000, costPerLead: 600, color: '#f43f5e' },
];

const geographicData: GeographicData[] = [
  { region: 'Mumbai', leads: 356, percentage: 17.8, qualified: 245, converted: 52, growth: 12.5 },
  { region: 'Pune', leads: 284, percentage: 14.2, qualified: 198, converted: 38, growth: 8.3 },
  { region: 'Bangalore', leads: 245, percentage: 12.3, qualified: 175, converted: 35, growth: 15.2 },
  { region: 'Delhi NCR', leads: 220, percentage: 11, qualified: 145, converted: 28, growth: -2.1 },
  { region: 'Hyderabad', leads: 185, percentage: 9.3, qualified: 125, converted: 22, growth: 18.7 },
  { region: 'Chennai', leads: 165, percentage: 8.3, qualified: 108, converted: 18, growth: 5.4 },
  { region: 'Ahmedabad', leads: 142, percentage: 7.1, qualified: 85, converted: 12, growth: 22.1 },
  { region: 'Kolkata', leads: 125, percentage: 6.3, qualified: 72, converted: 10, growth: -5.8 },
  { region: 'Others', leads: 277, percentage: 13.9, qualified: 142, converted: 18, growth: 3.2 },
];

const leadTrendData: LeadTrend[] = [
  { date: 'Week 1', newLeads: 185, qualified: 95, converted: 22, responseTime: 8.5 },
  { date: 'Week 2', newLeads: 210, qualified: 108, converted: 28, responseTime: 7.2 },
  { date: 'Week 3', newLeads: 195, qualified: 102, converted: 25, responseTime: 6.8 },
  { date: 'Week 4', newLeads: 245, qualified: 125, converted: 32, responseTime: 5.5 },
  { date: 'Week 5', newLeads: 225, qualified: 118, converted: 30, responseTime: 5.2 },
  { date: 'Week 6', newLeads: 260, qualified: 138, converted: 38, responseTime: 4.8 },
  { date: 'Week 7', newLeads: 280, qualified: 152, converted: 42, responseTime: 4.2 },
  { date: 'Week 8', newLeads: 295, qualified: 165, converted: 48, responseTime: 3.8 },
];

const kpiMetrics: KPIMetric[] = [
  { title: 'Total Leads', value: '1,998', change: 15.2, trend: 'up', icon: Users, description: 'vs last month', color: 'text-blue-500' },
  { title: 'Qualified Leads', value: '1,085', change: 12.8, trend: 'up', icon: Target, description: 'vs last month', color: 'text-green-500' },
  { title: 'Avg Response Time', value: '12.5 min', change: -18.5, trend: 'up', icon: Timer, description: 'improvement', color: 'text-amber-500' },
  { title: 'Conversion Rate', value: '8.5%', change: 2.3, trend: 'up', icon: TrendingUp, description: 'vs last month', color: 'text-purple-500' },
];

// ============================================
// UTILITY FUNCTIONS
// ============================================

const formatNumber = (num: number): string => num.toLocaleString('en-IN');

const formatCurrency = (amount: number): string => {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  return `₹${amount.toLocaleString('en-IN')}`;
};

const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

const chartConfig: ChartConfig = {
  leads: { label: 'Leads', color: '#3b82f6' },
  qualified: { label: 'Qualified', color: '#22c55e' },
  converted: { label: 'Converted', color: '#8b5cf6' },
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
  const isTrendGood = data.title.includes('Response') ? !isPositive : isPositive;
  
  return (
    <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-300">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground mb-1">{data.title}</p>
            <p className="text-2xl font-bold text-foreground mb-2">{data.value}</p>
            <div className="flex items-center gap-2">
              <Badge 
                className={cn(
                  "text-xs font-medium gap-1 border-0",
                  isTrendGood ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                )}
              >
                {isPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {Math.abs(data.change)}%
              </Badge>
              <span className="text-xs text-muted-foreground">{data.description}</span>
            </div>
          </div>
          <div className={cn("p-2.5 rounded-xl", `${data.color} bg-opacity-10`)}>
            <Icon className={cn("h-5 w-5", data.color)} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Lead Source Distribution Chart
 */
function LeadSourceChart({ data }: { data: LeadSourceData[] }) {
  const [viewType, setViewType] = useState<'count' | 'conversion'>('count');
  const total = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Lead Sources</h4>
        <Tabs value={viewType} onValueChange={(v) => setViewType(v as 'count' | 'conversion')}>
          <TabsList className="grid w-[180px] grid-cols-2 h-8">
            <TabsTrigger value="count" className="text-xs">By Count</TabsTrigger>
            <TabsTrigger value="conversion" className="text-xs">Conversion</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="relative w-40 h-40 flex-shrink-0 mx-auto">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={70}
                paddingAngle={2}
                dataKey="count"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <p className="text-lg font-bold">{formatNumber(total)}</p>
              <p className="text-[10px] text-muted-foreground">Total</p>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-1.5">
          {data.slice(0, 6).map((item, index) => (
            <div key={index} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 transition-colors">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <item.icon className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs font-medium">{item.source}</span>
              </div>
              <div className="flex items-center gap-3">
                {viewType === 'count' ? (
                  <>
                    <span className="text-xs font-semibold">{formatNumber(item.count)}</span>
                    <Badge variant="secondary" className="text-[10px] h-5">
                      {item.percentage}%
                    </Badge>
                  </>
                ) : (
                  <>
                    <span className="text-xs font-semibold">{item.conversionRate}%</span>
                    <Badge 
                      variant="outline" 
                      className={cn(
                        "text-[10px] h-5",
                        item.conversionRate >= 15 ? "border-green-300 text-green-700 dark:border-green-700 dark:text-green-400" :
                        item.conversionRate >= 8 ? "border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-400" :
                        "border-red-300 text-red-700 dark:border-red-700 dark:text-red-400"
                      )}
                    >
                      {item.conversionRate >= 15 ? 'High' : item.conversionRate >= 8 ? 'Medium' : 'Low'}
                    </Badge>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Lead Status Flow / Sankey-style Diagram
 */
function LeadStatusFlow({ stages, flows }: { stages: LeadStageData[]; flows: LeadStatusFlow[] }) {
  const [selectedStage, setSelectedStage] = useState<string | null>(null);

  const getFlowsForStage = (stageName: string) => {
    return flows.filter(f => f.fromStage === stageName);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Lead Flow Analysis</h4>
        <Badge variant="outline" className="text-xs gap-1">
          <Activity className="h-3 w-3" />
          Live Tracking
        </Badge>
      </div>

      <div className="relative">
        {/* Stage Headers */}
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages.filter(s => s.stage !== 'Lost').map((stage, index) => (
            <div 
              key={index}
              className={cn(
                "flex-1 min-w-[100px] p-3 rounded-lg cursor-pointer transition-all",
                selectedStage === stage.stage ? "ring-2 ring-primary" : "hover:bg-muted/50"
              )}
              style={{ backgroundColor: `${stage.color}15` }}
              onClick={() => setSelectedStage(selectedStage === stage.stage ? null : stage.stage)}
            >
              <div className="text-center">
                <div 
                  className="w-8 h-8 rounded-full mx-auto mb-2 flex items-center justify-center"
                  style={{ backgroundColor: stage.color }}
                >
                  <span className="text-white text-xs font-bold">{index + 1}</span>
                </div>
                <p className="text-xs font-semibold">{stage.stage}</p>
                <p className="text-lg font-bold" style={{ color: stage.color }}>{formatNumber(stage.count)}</p>
                <p className="text-[10px] text-muted-foreground">{stage.percentage}% of total</p>
              </div>
            </div>
          ))}
        </div>

        {/* Flow Details */}
        {selectedStage && (
          <Card className="mt-4 bg-muted/30">
            <CardContent className="p-4">
              <p className="text-sm font-semibold mb-3">Flows from {selectedStage}</p>
              <div className="space-y-2">
                {getFlowsForStage(selectedStage).map((flow, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <ArrowUpRight className={cn(
                      "h-4 w-4",
                      flow.toStage === 'Lost' ? "text-red-500" : "text-green-500"
                    )} />
                    <span className="text-sm">{flow.toStage}</span>
                    <div className="flex-1">
                      <Progress 
                        value={flow.percentage} 
                        className="h-2"
                      />
                    </div>
                    <span className="text-sm font-semibold">{formatNumber(flow.count)}</span>
                    <Badge variant="secondary" className="text-xs">{flow.percentage.toFixed(1)}%</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Lost Leads Section */}
      <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-500" />
            <span className="text-sm font-medium text-red-700 dark:text-red-400">Lost Leads</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-red-600 dark:text-red-400">
              {formatNumber(stages.find(s => s.stage === 'Lost')?.count || 0)}
            </span>
            <Badge variant="destructive" className="text-xs">
              {stages.find(s => s.stage === 'Lost')?.percentage}%
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Response Time Metrics
 */
function ResponseTimeMetrics({ data }: { data: ResponseTimeMetric[] }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Response Time Analysis</h4>
        <Badge variant="outline" className="text-xs">
          <Clock className="h-3 w-3 mr-1" />
          Avg: {(data.reduce((sum, d) => sum + d.avgResponseTime, 0) / data.length).toFixed(1)} min
        </Badge>
      </div>

      <ChartContainer config={chartConfig} className="h-[220px] w-full">
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
          <XAxis type="number" tick={{ fontSize: 11 }} unit=" min" />
          <YAxis 
            dataKey="channel" 
            type="category" 
            width={90} 
            tick={{ fontSize: 11 }}
            tickFormatter={(value) => value.length > 12 ? `${value.substring(0, 12)}...` : value}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload;
              return (
                <div className="bg-background border rounded-lg p-3 shadow-lg">
                  <p className="font-semibold text-sm mb-2">{d.channel}</p>
                  <div className="space-y-1 text-xs">
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Avg Response:</span>
                      <span className="font-medium">{d.avgResponseTime} min</span>
                    </p>
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Target:</span>
                      <span className="font-medium">{d.targetTime} min</span>
                    </p>
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Within Target:</span>
                      <span className="font-medium text-green-600">{((d.withinTarget / d.total) * 100).toFixed(1)}%</span>
                    </p>
                  </div>
                </div>
              );
            }}
          />
          <Bar dataKey="avgResponseTime" radius={[0, 4, 4, 0]} fill="#3b82f6" />
          <Bar dataKey="targetTime" radius={[0, 4, 4, 0]} fill="#e2e8f0" />
        </BarChart>
      </ChartContainer>

      <div className="grid grid-cols-2 gap-2">
        {data.slice(0, 4).map((item, index) => {
          const withinPercent = (item.withinTarget / item.total) * 100;
          const isGood = item.avgResponseTime <= item.targetTime;
          
          return (
            <div key={index} className="p-2.5 rounded-lg bg-muted/50">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium">{item.channel}</span>
                {isGood ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                ) : (
                  <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                )}
              </div>
              <div className="flex items-center gap-2">
                <Progress value={withinPercent} className="h-1.5 flex-1" />
                <span className="text-xs font-semibold">{withinPercent.toFixed(0)}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Lead Score Distribution
 */
function LeadScoreDistribution({ data }: { data: LeadScoreDistribution[] }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Lead Score Distribution</h4>
        <Badge variant="outline" className="text-xs gap-1">
          <Zap className="h-3 w-3" />
          AI Scoring
        </Badge>
      </div>

      <ChartContainer config={chartConfig} className="h-[180px] w-full">
        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="scoreRange" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload;
              return (
                <div className="bg-background border rounded-lg p-3 shadow-lg">
                  <p className="font-semibold text-sm mb-2">Score: {d.scoreRange}</p>
                  <div className="space-y-1 text-xs">
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Leads:</span>
                      <span className="font-medium">{formatNumber(d.count)} ({d.percentage}%)</span>
                    </p>
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Converted:</span>
                      <span className="font-medium">{formatNumber(d.converted)}</span>
                    </p>
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Conv. Rate:</span>
                      <span className="font-medium text-green-600">{d.conversionRate}%</span>
                    </p>
                  </div>
                </div>
              );
            }}
          />
          <Bar dataKey="count" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>

      <div className="grid grid-cols-3 gap-3">
        {data.filter(d => parseInt(d.scoreRange.split('-')[0]) >= 40).map((item, index) => (
          <div 
            key={index}
            className="p-2.5 rounded-lg text-center"
            style={{ backgroundColor: `${item.color}15` }}
          >
            <p className="text-xs text-muted-foreground">Score {item.scoreRange}</p>
            <p className="text-lg font-bold" style={{ color: item.color }}>{item.conversionRate}%</p>
            <p className="text-[10px] text-muted-foreground">conversion</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Conversion by Channel
 */
function ConversionByChannel({ data }: { data: ChannelConversion[] }) {
  const sortedData = [...data].sort((a, b) => b.conversionRate - a.conversionRate);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Channel Performance</h4>
        <Badge variant="outline" className="text-xs gap-1">
          <Gauge className="h-3 w-3" />
          ROI Analysis
        </Badge>
      </div>

      <ScrollArea className="h-[280px]">
        <div className="space-y-3 pr-4">
          {sortedData.map((item, index) => (
            <div key={index} className="p-3 rounded-lg border hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm font-semibold">{item.channel}</span>
                </div>
                <Badge 
                  variant="outline"
                  className={cn(
                    "text-xs",
                    item.conversionRate >= 15 ? "border-green-300 text-green-700 dark:border-green-700 dark:text-green-400" :
                    item.conversionRate >= 8 ? "border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-400" :
                    "border-red-300 text-red-700 dark:border-red-700 dark:text-red-400"
                  )}
                >
                  {item.conversionRate}% Conv.
                </Badge>
              </div>
              
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                <div>
                  <p className="text-muted-foreground">Leads</p>
                  <p className="font-semibold">{formatNumber(item.leads)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Qualified</p>
                  <p className="font-semibold">{formatNumber(item.qualified)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Converted</p>
                  <p className="font-semibold text-green-600">{formatNumber(item.converted)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Cost/Lead</p>
                  <p className="font-semibold">{formatCurrency(item.costPerLead)}</p>
                </div>
              </div>

              <div className="mt-2">
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Funnel Progress</span>
                  <span>{((item.qualified / item.leads) * 100).toFixed(0)}% → {((item.converted / item.qualified) * 100).toFixed(0)}%</span>
                </div>
                <div className="flex gap-1 h-2">
                  <div 
                    className="rounded-l-full"
                    style={{ 
                      width: `${(item.qualified / item.leads) * 100}%`,
                      backgroundColor: item.color,
                      opacity: 0.5
                    }}
                  />
                  <div 
                    className="rounded-r-full"
                    style={{ 
                      width: `${(item.converted / item.leads) * 100}%`,
                      backgroundColor: item.color
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

/**
 * Geographic Distribution
 */
function GeographicDistribution({ data }: { data: GeographicData[] }) {
  const total = data.reduce((sum, item) => sum + item.leads, 0);
  const maxLeads = Math.max(...data.map(d => d.leads));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Geographic Distribution</h4>
        <Badge variant="outline" className="text-xs gap-1">
          <Map className="h-3 w-3" />
          {data.length} Regions
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {data.slice(0, 6).map((item, index) => {
          const isPositive = item.growth > 0;
          
          return (
            <div 
              key={index}
              className="p-3 rounded-lg border hover:shadow-md transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs font-semibold">{item.region}</span>
                </div>
                <Badge 
                  variant="secondary"
                  className={cn(
                    "text-[10px] h-5",
                    isPositive ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                  )}
                >
                  {isPositive ? '+' : ''}{item.growth}%
                </Badge>
              </div>
              
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold">{formatNumber(item.leads)}</span>
                  <span className="text-muted-foreground">{item.percentage}%</span>
                </div>
                <Progress 
                  value={(item.leads / maxLeads) * 100} 
                  className="h-1.5"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>Qualified: {formatNumber(item.qualified)}</span>
                  <span>Converted: {formatNumber(item.converted)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Separator />

      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20">
          <p className="text-lg font-bold text-blue-600">{formatNumber(total)}</p>
          <p className="text-[10px] text-muted-foreground">Total Leads</p>
        </div>
        <div className="p-2 rounded-lg bg-green-50 dark:bg-green-900/20">
          <p className="text-lg font-bold text-green-600">
            {((data.reduce((sum, d) => sum + d.converted, 0) / total) * 100).toFixed(1)}%
          </p>
          <p className="text-[10px] text-muted-foreground">Conv. Rate</p>
        </div>
        <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-900/20">
          <p className="text-lg font-bold text-purple-600">{data.length}</p>
          <p className="text-[10px] text-muted-foreground">Regions</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Lead Trend Chart
 */
function LeadTrendChart({ data }: { data: LeadTrend[] }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Lead Generation Trend</h4>
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
            <span className="text-muted-foreground">New</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
            <span className="text-muted-foreground">Qualified</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-purple-500" />
            <span className="text-muted-foreground">Converted</span>
          </div>
        </div>
      </div>

      <ChartContainer config={chartConfig} className="h-[220px] w-full">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="newLeadsGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="qualifiedGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22c55e" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="convertedGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
          <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
          <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
          <Tooltip
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              return (
                <div className="bg-background border rounded-lg p-3 shadow-lg">
                  <p className="font-semibold text-sm mb-2">{label}</p>
                  <div className="space-y-1 text-xs">
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">New Leads:</span>
                      <span className="font-medium text-blue-600">{payload[0]?.value}</span>
                    </p>
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Qualified:</span>
                      <span className="font-medium text-green-600">{payload[1]?.value}</span>
                    </p>
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Converted:</span>
                      <span className="font-medium text-purple-600">{payload[2]?.value}</span>
                    </p>
                  </div>
                </div>
              );
            }}
          />
          <Area type="monotone" dataKey="newLeads" stroke="#3b82f6" strokeWidth={2} fill="url(#newLeadsGradient)" name="New Leads" />
          <Area type="monotone" dataKey="qualified" stroke="#22c55e" strokeWidth={2} fill="url(#qualifiedGradient)" name="Qualified" />
          <Area type="monotone" dataKey="converted" stroke="#8b5cf6" strokeWidth={2} fill="url(#convertedGradient)" name="Converted" />
        </AreaChart>
      </ChartContainer>
    </div>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function LeadAnalytics() {
  const [timeRange, setTimeRange] = useState('quarter');
  const [regionFilter, setRegionFilter] = useState('all');

  // Fetch real data from APIs
  const { data: dashboardStats, isLoading: statsLoading, refetch: refetchStats } = useDashboardStats();
  const { data: salesData, isLoading: salesLoading, refetch: refetchSales } = useSalesReport();

  const isLoading = statsLoading || salesLoading;

  const handleRefresh = () => {
    refetchStats();
    refetchSales();
  };

  // Use real data from dashboard stats when available
  const leadStats = useMemo(() => {
    if (dashboardStats?.leads) {
      return {
        totalLeads: dashboardStats.leads.total,
        newLeads: dashboardStats.leads.new,
        hotLeads: dashboardStats.leads.hot,
        conversionRate: dashboardStats.bookings?.total 
          ? ((dashboardStats.bookings.total / dashboardStats.leads.total) * 100).toFixed(1) + '%'
          : '0%',
      };
    }
    return null;
  }, [dashboardStats]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Users className="h-6 w-6 text-primary" />
            Lead Analytics
          </h2>
          <p className="text-sm text-muted-foreground">
            Comprehensive lead generation and conversion insights
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={regionFilter} onValueChange={setRegionFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Region" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Regions</SelectItem>
              {geographicData.slice(0, 6).map(g => (
                <SelectItem key={g.region} value={g.region.toLowerCase()}>
                  {g.region}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Time Range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">Month</SelectItem>
              <SelectItem value="quarter">Quarter</SelectItem>
              <SelectItem value="halfyear">Half Year</SelectItem>
              <SelectItem value="year">Year</SelectItem>
            </SelectContent>
          </Select>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon" onClick={handleRefresh} disabled={isLoading}>
                  <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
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

      {/* Lead Trend */}
      <Card className="hover:shadow-lg transition-shadow">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            Lead Generation Trend
          </CardTitle>
          <CardDescription>Weekly lead generation and conversion progress</CardDescription>
        </CardHeader>
        <CardContent>
          <LeadTrendChart data={leadTrendData} />
        </CardContent>
      </Card>

      {/* First Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lead Source Distribution */}
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <PieChartIcon className="h-5 w-5 text-primary" />
              Lead Sources
            </CardTitle>
            <CardDescription>Distribution of leads by acquisition channel</CardDescription>
          </CardHeader>
          <CardContent>
            <LeadSourceChart data={leadSourceData} />
          </CardContent>
        </Card>

        {/* Lead Status Flow */}
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              Lead Status Flow
            </CardTitle>
            <CardDescription>Click a stage to see flow details</CardDescription>
          </CardHeader>
          <CardContent>
            <LeadStatusFlow stages={leadStageData} flows={leadFlowData} />
          </CardContent>
        </Card>
      </div>

      {/* Second Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Response Time Metrics */}
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <Timer className="h-5 w-5 text-primary" />
              Response Time
            </CardTitle>
            <CardDescription>Average response time by channel</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponseTimeMetrics data={responseTimeData} />
          </CardContent>
        </Card>

        {/* Lead Score Distribution */}
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Lead Scoring
            </CardTitle>
            <CardDescription>AI-powered lead quality distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <LeadScoreDistribution data={leadScoreDistribution} />
          </CardContent>
        </Card>

        {/* Conversion by Channel */}
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              Channel Performance
            </CardTitle>
            <CardDescription>Conversion metrics by channel</CardDescription>
          </CardHeader>
          <CardContent>
            <ConversionByChannel data={channelConversionData} />
          </CardContent>
        </Card>
      </div>

      {/* Geographic Distribution */}
      <Card className="hover:shadow-lg transition-shadow">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-primary" />
            Geographic Distribution
          </CardTitle>
          <CardDescription>Lead distribution and conversion by region</CardDescription>
        </CardHeader>
        <CardContent>
          <GeographicDistribution data={geographicData} />
        </CardContent>
      </Card>
    </div>
  );
}
