/**
 * ============================================
 * ANALYTICS SERVICE
 * ============================================
 * 
 * Real-time and historical analytics for the
 * Real Estate ERP system with predictive insights.
 * 
 * PROTECTED: Uses QueryOptimizer and throttling to prevent DB overload.
 */

import { db } from '@/lib/db';
import { CacheService, CACHE_PREFIXES, CACHE_TTL } from '@/lib/redis';
import { queryOptimizer, analyticsThrottler } from '@/lib/query-optimizer';

// ============================================
// Types
// ============================================

export interface AnalyticsFilter {
  startDate?: Date;
  endDate?: Date;
  projectId?: string;
  salesPersonId?: string;
  city?: string;
  status?: string;
  groupBy?: 'day' | 'week' | 'month' | 'quarter' | 'year';
}

export interface MetricPoint {
  date: string;
  value: number;
  previousValue?: number;
  change?: number;
  changePercent?: number;
}

export interface TrendAnalysis {
  metric: string;
  data: MetricPoint[];
  trend: 'up' | 'down' | 'stable';
  trendStrength: number; // -1 to 1
  forecast?: MetricPoint[];
  seasonality?: { period: number; strength: number };
}

export interface KPISummary {
  // Sales KPIs
  totalRevenue: number;
  revenueGrowth: number;
  totalBookings: number;
  bookingsGrowth: number;
  averageBookingValue: number;
  
  // Lead KPIs
  totalLeads: number;
  leadsGrowth: number;
  conversionRate: number;
  conversionRateChange: number;
  averageLeadToCloseTime: number; // days
  
  // Payment KPIs
  totalCollections: number;
  collectionsGrowth: number;
  collectionRate: number; // percentage of dues collected
  overdueAmount: number;
  overdueCount: number;
  
  // Inventory KPIs
  totalUnits: number;
  soldUnits: number;
  bookedUnits: number;
  availableUnits: number;
  inventoryVelocity: number; // units sold per month
  
  // Project KPIs
  activeProjects: number;
  avgProjectCompletion: number;
  
  // Customer KPIs
  totalCustomers: number;
  newCustomersMonth: number;
  customerRetentionRate: number;
}

export interface PredictiveInsight {
  type: 'revenue_forecast' | 'lead_score' | 'churn_risk' | 'demand_forecast' | 'payment_risk';
  confidence: number; // 0-1
  prediction: number | string;
  factors: string[];
  recommendation?: string;
}

// ============================================
// Analytics Service
// ============================================

export class AnalyticsService {
  /**
   * Get KPI Summary - With Throttling Protection
   */
  static async getKPISummary(filter?: AnalyticsFilter): Promise<KPISummary> {
    const filterKey = JSON.stringify(filter || {});
    
    return analyticsThrottler.executeThrottled<KPISummary>(
      `kpi-summary:${filterKey}`,
      async () => {
        return queryOptimizer.execute(
          () => this._fetchKPISummary(filter),
          {
            cacheKey: `${CACHE_PREFIXES.ANALYTICS}kpi:${filterKey}`,
            cacheTTL: CACHE_TTL.MEDIUM,
          }
        );
      },
      { cacheTTL: CACHE_TTL.MEDIUM }
    );
  }

  /**
   * Internal method to fetch KPI data
   */
  private static async _fetchKPISummary(filter?: AnalyticsFilter): Promise<KPISummary> {
    
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    
    const where = filter ? this.buildWhereClause(filter) : {};
    
    // Current period metrics
    const [
      currentBookings,
      currentRevenue,
      currentLeads,
      currentPayments,
      currentCollections,
    ] = await Promise.all([
      db.booking.count({ where: { ...where.booking, bookingDate: { gte: monthStart } } }),
      db.booking.aggregate({
        where: { ...where.booking, bookingDate: { gte: monthStart } },
        _sum: { totalAmount: true },
      }),
      db.lead.count({ where: { ...where.lead, createdAt: { gte: monthStart } } }),
      db.payment.count({ where: { ...where.payment, paidDate: { gte: monthStart } } }),
      db.payment.aggregate({
        where: { ...where.payment, paidDate: { gte: monthStart } },
        _sum: { paidAmount: true },
      }),
    ]);
    
    // Previous period metrics
    const [
      prevBookings,
      prevRevenue,
      prevLeads,
      prevCollections,
    ] = await Promise.all([
      db.booking.count({ where: { ...where.booking, bookingDate: { gte: lastMonthStart, lte: lastMonthEnd } } }),
      db.booking.aggregate({
        where: { ...where.booking, bookingDate: { gte: lastMonthStart, lte: lastMonthEnd } },
        _sum: { totalAmount: true },
      }),
      db.lead.count({ where: { ...where.lead, createdAt: { gte: lastMonthStart, lte: lastMonthEnd } } }),
      db.payment.aggregate({
        where: { ...where.payment, paidDate: { gte: lastMonthStart, lte: lastMonthEnd } },
        _sum: { paidAmount: true },
      }),
    ]);
    
    // Inventory metrics
    const [
      totalUnits,
      soldUnits,
      bookedUnits,
      availableUnits,
    ] = await Promise.all([
      db.property.count({ where: where.property }),
      db.property.count({ where: { ...where.property, status: 'SOLD' } }),
      db.property.count({ where: { ...where.property, status: 'BOOKED' } }),
      db.property.count({ where: { ...where.property, status: 'AVAILABLE' } }),
    ]);
    
    // Conversion metrics
    const [convertedLeads, totalLeadsAll] = await Promise.all([
      db.lead.count({ where: { ...where.lead, status: { in: ['BOOKED', 'CONVERTED'] } } }),
      db.lead.count({ where: where.lead }),
    ]);
    
    // Payment metrics
    const [overduePayments, overdueAmount, totalDue] = await Promise.all([
      db.payment.count({ where: { ...where.payment, status: 'OVERDUE' } }),
      db.payment.aggregate({
        where: { ...where.payment, status: 'OVERDUE' },
        _sum: { outstandingAmount: true },
      }),
      db.payment.aggregate({
        where: { ...where.payment, status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] } },
        _sum: { outstandingAmount: true },
      }),
    ]);
    
    // Project & Customer metrics
    const [activeProjects, totalCustomers, newCustomers] = await Promise.all([
      db.project.count({ where: { status: { in: ['LAUNCHED', 'UNDER_CONSTRUCTION'] } } }),
      db.customer.count(),
      db.customer.count({ where: { createdAt: { gte: monthStart } } }),
    ]);
    
    const summary: KPISummary = {
      totalRevenue: currentRevenue._sum.totalAmount || 0,
      revenueGrowth: this.calculateGrowth(currentRevenue._sum.totalAmount, prevRevenue._sum.totalAmount),
      totalBookings: currentBookings,
      bookingsGrowth: this.calculateGrowth(currentBookings, prevBookings),
      averageBookingValue: currentBookings > 0 ? (currentRevenue._sum.totalAmount || 0) / currentBookings : 0,
      
      totalLeads: currentLeads,
      leadsGrowth: this.calculateGrowth(currentLeads, prevLeads),
      conversionRate: totalLeadsAll > 0 ? (convertedLeads / totalLeadsAll) * 100 : 0,
      conversionRateChange: 0, // Calculate based on previous period
      averageLeadToCloseTime: 0, // Calculate from lead activities
      
      totalCollections: currentCollections._sum.paidAmount || 0,
      collectionsGrowth: this.calculateGrowth(currentCollections._sum.paidAmount, prevCollections._sum.paidAmount),
      collectionRate: (totalDue._sum.outstandingAmount || 0) > 0
        ? (((currentCollections._sum.paidAmount || 0)) / ((totalDue._sum.outstandingAmount || 0) + (currentCollections._sum.paidAmount || 0))) * 100
        : 0,
      overdueAmount: overdueAmount._sum.outstandingAmount || 0,
      overdueCount: overduePayments,
      
      totalUnits,
      soldUnits,
      bookedUnits,
      availableUnits,
      inventoryVelocity: soldUnits > 0 ? soldUnits / 12 : 0, // Simplified
      
      activeProjects,
      avgProjectCompletion: 0, // Calculate from construction phases
      
      totalCustomers,
      newCustomersMonth: newCustomers,
      customerRetentionRate: 0, // Calculate from repeat customers
    };
    
    await CacheService.set(cacheKey, summary, CACHE_TTL.MEDIUM);
    return summary;
  }
  
  /**
   * Get Revenue Trend
   */
  static async getRevenueTrend(
    filter: AnalyticsFilter = {},
    months: number = 12
  ): Promise<TrendAnalysis> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}revenue_trend:${JSON.stringify(filter)}:${months}`;
    
    const cached = await CacheService.get<TrendAnalysis>(cacheKey);
    if (cached) return cached;
    
    const data: MetricPoint[] = [];
    const now = new Date();
    
    for (let i = months - 1; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      
      const result = await db.booking.aggregate({
        where: {
          bookingDate: { gte: monthStart, lte: monthEnd },
          ...(filter.projectId && { projectId: filter.projectId }),
        },
        _sum: { totalAmount: true },
      });
      
      const value = result._sum.totalAmount || 0;
      const prevValue = data.length > 0 ? data[data.length - 1].value : undefined;
      
      data.push({
        date: monthStart.toISOString().split('T')[0],
        value,
        previousValue: prevValue,
        change: prevValue !== undefined ? value - prevValue : undefined,
        changePercent: prevValue !== undefined && prevValue > 0 
          ? ((value - prevValue) / prevValue) * 100 
          : undefined,
      });
    }
    
    // Calculate trend
    const trend = this.analyzeTrend(data);
    
    // Generate forecast
    const forecast = this.generateForecast(data, 3);
    
    const result: TrendAnalysis = {
      metric: 'revenue',
      data,
      trend: trend.direction,
      trendStrength: trend.strength,
      forecast,
    };
    
    await CacheService.set(cacheKey, result, CACHE_TTL.LONG);
    return result;
  }
  
  /**
   * Get Lead Funnel Analysis
   */
  static async getLeadFunnel(filter?: AnalyticsFilter): Promise<{
    stages: { stage: string; count: number; percentage: number }[];
    conversionRates: { from: string; to: string; rate: number }[];
    averageTimeInStage: { stage: string; avgDays: number }[];
  }> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}lead_funnel:${JSON.stringify(filter)}`;
    
    const cached = await CacheService.get(cacheKey);
    if (cached) return cached;
    
    const where = filter ? this.buildWhereClause(filter) : {};
    
    // Get lead counts by stage
    const stageCounts = await db.lead.groupBy({
      by: ['stage'],
      _count: true,
      where: where.lead,
    });
    
    const totalLeads = stageCounts.reduce((sum, s) => sum + s._count, 0);
    
    const stages = stageCounts.map((s) => ({
      stage: s.stage,
      count: s._count,
      percentage: totalLeads > 0 ? (s._count / totalLeads) * 100 : 0,
    }));
    
    // Calculate conversion rates between stages
    const stageOrder = ['PROSPECT', 'QUALIFIED', 'HOT', 'WARM', 'COLD', 'BOOKED'];
    const conversionRates: { from: string; to: string; rate: number }[] = [];
    
    for (let i = 0; i < stageOrder.length - 1; i++) {
      const fromStage = stageOrder[i];
      const toStage = stageOrder[i + 1];
      
      const fromCount = stages.find((s) => s.stage === fromStage)?.count || 0;
      const toCount = stages.find((s) => s.stage === toStage)?.count || 0;
      
      if (fromCount > 0) {
        conversionRates.push({
          from: fromStage,
          to: toStage,
          rate: (toCount / fromCount) * 100,
        });
      }
    }
    
    // Calculate average time in each stage
    const leadActivities = await db.leadActivity.findMany({
      where: {
        type: 'STATUS_CHANGE',
        lead: where.lead,
      },
      orderBy: { createdAt: 'asc' },
    });
    
    const stageTimes: Record<string, number[]> = {};
    let prevActivity: { stage: string; createdAt: Date } | null = null;
    
    for (const activity of leadActivities) {
      if (prevActivity) {
        const days = Math.floor(
          (activity.createdAt.getTime() - prevActivity.createdAt.getTime()) / (1000 * 60 * 60 * 24)
        );
        
        if (!stageTimes[prevActivity.stage]) {
          stageTimes[prevActivity.stage] = [];
        }
        stageTimes[prevActivity.stage].push(days);
      }
      prevActivity = { stage: activity.newStatus || '', createdAt: activity.createdAt };
    }
    
    const averageTimeInStage = Object.entries(stageTimes).map(([stage, times]) => ({
      stage,
      avgDays: times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : 0,
    }));
    
    const result = { stages, conversionRates, averageTimeInStage };
    await CacheService.set(cacheKey, result, CACHE_TTL.MEDIUM);
    return result;
  }
  
  /**
   * Get Sales Performance
   */
  static async getSalesPerformance(filter?: AnalyticsFilter): Promise<{
    topPerformers: {
      id: string;
      name: string;
      leads: number;
      conversions: number;
      revenue: number;
      conversionRate: number;
    }[];
    teamMetrics: {
      totalLeads: number;
      totalConversions: number;
      totalRevenue: number;
      avgConversionRate: number;
    };
  }> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}sales_performance:${JSON.stringify(filter)}`;
    
    const cached = await CacheService.get(cacheKey);
    if (cached) return cached;
    
    // Get all sales users
    const salesUsers = await db.user.findMany({
      where: {
        userRoles: {
          some: {
            role: { code: { in: ['SALES_EXECUTIVE', 'SALES_MANAGER', 'SALES_HEAD'] } },
          },
        },
      },
      select: { id: true, name: true },
    });
    
    const topPerformers = await Promise.all(
      salesUsers.map(async (user) => {
        const [leads, conversions, revenue] = await Promise.all([
          db.lead.count({
            where: {
              assignedToId: user.id,
              ...(filter?.startDate && { createdAt: { gte: filter.startDate } }),
              ...(filter?.endDate && { createdAt: { lte: filter.endDate } }),
            },
          }),
          db.lead.count({
            where: {
              assignedToId: user.id,
              status: { in: ['BOOKED', 'CONVERTED'] },
              ...(filter?.startDate && { convertedAt: { gte: filter.startDate } }),
              ...(filter?.endDate && { convertedAt: { lte: filter.endDate } }),
            },
          }),
          db.booking.aggregate({
            where: {
              saleExecutiveId: user.id,
              ...(filter?.startDate && { bookingDate: { gte: filter.startDate } }),
              ...(filter?.endDate && { bookingDate: { lte: filter.endDate } }),
            },
            _sum: { totalAmount: true },
          }),
        ]);
        
        return {
          id: user.id,
          name: user.name,
          leads,
          conversions,
          revenue: revenue._sum.totalAmount || 0,
          conversionRate: leads > 0 ? (conversions / leads) * 100 : 0,
        };
      })
    );
    
    // Sort by revenue
    topPerformers.sort((a, b) => b.revenue - a.revenue);
    
    const teamMetrics = {
      totalLeads: topPerformers.reduce((sum, p) => sum + p.leads, 0),
      totalConversions: topPerformers.reduce((sum, p) => sum + p.conversions, 0),
      totalRevenue: topPerformers.reduce((sum, p) => sum + p.revenue, 0),
      avgConversionRate: 0,
    };
    
    teamMetrics.avgConversionRate = teamMetrics.totalLeads > 0
      ? (teamMetrics.totalConversions / teamMetrics.totalLeads) * 100
      : 0;
    
    const result = { topPerformers: topPerformers.slice(0, 10), teamMetrics };
    await CacheService.set(cacheKey, result, CACHE_TTL.MEDIUM);
    return result;
  }
  
  /**
   * Get Project Analytics
   */
  static async getProjectAnalytics(projectId?: string): Promise<{
    projects: {
      id: string;
      name: string;
      code: string;
      status: string;
      totalUnits: number;
      soldUnits: number;
      bookedUnits: number;
      availableUnits: number;
      revenue: number;
      avgPrice: number;
      velocity: number;
    }[];
    summary: {
      totalProjects: number;
      totalUnits: number;
      totalSold: number;
      totalBooked: number;
      totalRevenue: number;
      avgVelocity: number;
    };
  }> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}project_analytics:${projectId || 'all'}`;
    
    const cached = await CacheService.get(cacheKey);
    if (cached) return cached;
    
    const projectWhere = projectId ? { id: projectId } : {};
    
    const projects = await db.project.findMany({
      where: projectWhere,
      include: {
        properties: { select: { status: true, totalAmount: true } },
        bookings: {
          where: { status: 'CONFIRMED' },
          select: { totalAmount: true, bookingDate: true },
        },
      },
    });
    
    const projectData = projects.map((project) => {
      const properties = project.properties || [];
      const bookings = project.bookings || [];
      
      const soldUnits = properties.filter((p) => p.status === 'SOLD').length;
      const bookedUnits = properties.filter((p) => p.status === 'BOOKED').length;
      const availableUnits = properties.filter((p) => p.status === 'AVAILABLE').length;
      const revenue = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
      const avgPrice = revenue / (soldUnits + bookedUnits) || 0;
      
      // Calculate velocity (units per month)
      const oldestBooking = bookings.sort((a, b) => 
        new Date(a.bookingDate).getTime() - new Date(b.bookingDate).getTime()
      )[0];
      
      const monthsActive = oldestBooking
        ? Math.max(1, (Date.now() - new Date(oldestBooking.bookingDate).getTime()) / (1000 * 60 * 60 * 24 * 30))
        : 1;
      
      const velocity = (soldUnits + bookedUnits) / monthsActive;
      
      return {
        id: project.id,
        name: project.name,
        code: project.code,
        status: project.status,
        totalUnits: project.totalUnits,
        soldUnits,
        bookedUnits,
        availableUnits,
        revenue,
        avgPrice,
        velocity,
      };
    });
    
    const summary = {
      totalProjects: projectData.length,
      totalUnits: projectData.reduce((sum, p) => sum + p.totalUnits, 0),
      totalSold: projectData.reduce((sum, p) => sum + p.soldUnits, 0),
      totalBooked: projectData.reduce((sum, p) => sum + p.bookedUnits, 0),
      totalRevenue: projectData.reduce((sum, p) => sum + p.revenue, 0),
      avgVelocity: projectData.reduce((sum, p) => sum + p.velocity, 0) / projectData.length || 0,
    };
    
    const result = { projects: projectData, summary };
    await CacheService.set(cacheKey, result, CACHE_TTL.MEDIUM);
    return result;
  }
  
  /**
   * Get Payment Analytics
   */
  static async getPaymentAnalytics(filter?: AnalyticsFilter): Promise<{
    collections: MetricPoint[];
    byStatus: { status: string; count: number; amount: number }[];
    byMethod: { method: string; count: number; amount: number }[];
    overdue: { count: number; amount: number; avgDaysOverdue: number };
    forecast: { month: string; expected: number }[];
  }> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}payment_analytics:${JSON.stringify(filter)}`;
    
    const cached = await CacheService.get(cacheKey);
    if (cached) return cached;
    
    const where = filter ? this.buildWhereClause(filter) : {};
    
    // Collections by month
    const collections: MetricPoint[] = [];
    const now = new Date();
    
    for (let i = 11; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      
      const result = await db.payment.aggregate({
        where: {
          paidDate: { gte: monthStart, lte: monthEnd },
          status: { in: ['PAID', 'PARTIAL'] },
        },
        _sum: { paidAmount: true },
      });
      
      collections.push({
        date: monthStart.toISOString().split('T')[0],
        value: result._sum.paidAmount || 0,
      });
    }
    
    // By status
    const byStatusRaw = await db.payment.groupBy({
      by: ['status'],
      _count: true,
      _sum: { outstandingAmount: true },
      where: where.payment,
    });
    
    const byStatus = byStatusRaw.map((s) => ({
      status: s.status,
      count: s._count,
      amount: s._sum.outstandingAmount || 0,
    }));
    
    // By payment method
    const byMethodRaw = await db.payment.groupBy({
      by: ['paymentMethod'],
      _count: true,
      _sum: { paidAmount: true },
      where: { ...where.payment, paymentMethod: { not: null } },
    });
    
    const byMethod = byMethodRaw.map((m) => ({
      method: m.paymentMethod || 'Unknown',
      count: m._count,
      amount: m._sum.paidAmount || 0,
    }));
    
    // Overdue analysis
    const overduePayments = await db.payment.findMany({
      where: { ...where.payment, status: 'OVERDUE' },
      select: { outstandingAmount: true, dueDate: true },
    });
    
    const overdue = {
      count: overduePayments.length,
      amount: overduePayments.reduce((sum, p) => sum + (p.outstandingAmount || 0), 0),
      avgDaysOverdue: overduePayments.length > 0
        ? overduePayments.reduce((sum, p) => {
            const days = Math.floor((Date.now() - new Date(p.dueDate).getTime()) / (1000 * 60 * 60 * 24));
            return sum + days;
          }, 0) / overduePayments.length
        : 0,
    };
    
    // Payment forecast (expected collections)
    const scheduledPayments = await db.payment.findMany({
      where: {
        status: { in: ['PENDING', 'PARTIAL'] },
        dueDate: { gte: now, lte: new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000) },
      },
      select: { dueDate: true, dueAmount: true },
    });
    
    const forecast: { month: string; expected: number }[] = [];
    for (let i = 0; i < 3; i++) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() + i + 1, 0);
      
      const expected = scheduledPayments
        .filter((p) => new Date(p.dueDate) >= monthStart && new Date(p.dueDate) <= monthEnd)
        .reduce((sum, p) => sum + (p.dueAmount || 0), 0);
      
      forecast.push({
        month: monthStart.toISOString().split('T')[0],
        expected,
      });
    }
    
    const result = { collections, byStatus, byMethod, overdue, forecast };
    await CacheService.set(cacheKey, result, CACHE_TTL.MEDIUM);
    return result;
  }
  
  /**
   * Get Predictive Insights
   */
  static async getPredictiveInsights(): Promise<PredictiveInsight[]> {
    const insights: PredictiveInsight[] = [];
    
    // Revenue Forecast
    const revenueTrend = await this.getRevenueTrend({}, 6);
    if (revenueTrend.forecast && revenueTrend.forecast.length > 0) {
      const avgForecast = revenueTrend.forecast.reduce((sum, f) => sum + f.value, 0) / revenueTrend.forecast.length;
      
      insights.push({
        type: 'revenue_forecast',
        confidence: 0.75,
        prediction: avgForecast,
        factors: ['Historical booking trends', 'Seasonal patterns', 'Current pipeline'],
        recommendation: avgForecast > revenueTrend.data[revenueTrend.data.length - 1].value
          ? 'Expected revenue growth. Consider expanding marketing efforts.'
          : 'Revenue may decline. Focus on converting existing leads.',
      });
    }
    
    // Payment Risk
    const paymentAnalytics = await this.getPaymentAnalytics();
    if (paymentAnalytics.overdue.amount > 0) {
      insights.push({
        type: 'payment_risk',
        confidence: 0.85,
        prediction: paymentAnalytics.overdue.amount,
        factors: [
          `${paymentAnalytics.overdue.count} overdue payments`,
          `Average ${Math.round(paymentAnalytics.overdue.avgDaysOverdue)} days overdue`,
        ],
        recommendation: 'Implement proactive collection strategy for overdue accounts.',
      });
    }
    
    // Demand Forecast
    const leadFunnel = await this.getLeadFunnel();
    const hotLeads = leadFunnel.stages.find((s) => s.stage === 'HOT')?.count || 0;
    const qualifiedLeads = leadFunnel.stages.find((s) => s.stage === 'QUALIFIED')?.count || 0;
    
    insights.push({
      type: 'demand_forecast',
      confidence: 0.7,
      prediction: `High demand expected: ${hotLeads + qualifiedLeads} qualified leads in pipeline`,
      factors: [
        `${hotLeads} hot leads ready to close`,
        `${qualifiedLeads} qualified leads in pipeline`,
      ],
      recommendation: 'Ensure inventory availability and sales team capacity.',
    });
    
    return insights;
  }
  
  // ============================================
  // Private Helper Methods
  // ============================================
  
  private static buildWhereClause(filter: AnalyticsFilter): {
    booking?: Record<string, unknown>;
    lead?: Record<string, unknown>;
    payment?: Record<string, unknown>;
    property?: Record<string, unknown>;
  } {
    const where: ReturnType<typeof this.buildWhereClause> = {
      booking: {},
      lead: {},
      payment: {},
      property: {},
    };
    
    if (filter.projectId) {
      where.booking!.projectId = filter.projectId;
      where.lead!.projectId = filter.projectId;
      where.property!.projectId = filter.projectId;
    }
    
    if (filter.salesPersonId) {
      where.booking!.saleExecutiveId = filter.salesPersonId;
      where.lead!.assignedToId = filter.salesPersonId;
    }
    
    if (filter.startDate) {
      where.booking!.bookingDate = { ...where.booking!.bookingDate as object, gte: filter.startDate };
      where.lead!.createdAt = { ...where.lead!.createdAt as object, gte: filter.startDate };
      where.payment!.paidDate = { ...where.payment!.paidDate as object, gte: filter.startDate };
    }
    
    if (filter.endDate) {
      where.booking!.bookingDate = { ...where.booking!.bookingDate as object, lte: filter.endDate };
      where.lead!.createdAt = { ...where.lead!.createdAt as object, lte: filter.endDate };
      where.payment!.paidDate = { ...where.payment!.paidDate as object, lte: filter.endDate };
    }
    
    return where;
  }
  
  private static calculateGrowth(current: number | null, previous: number | null): number {
    if (!previous || previous === 0) return current ? 100 : 0;
    if (!current) return -100;
    return ((current - previous) / previous) * 100;
  }
  
  private static analyzeTrend(data: MetricPoint[]): { direction: 'up' | 'down' | 'stable'; strength: number } {
    if (data.length < 2) {
      return { direction: 'stable', strength: 0 };
    }
    
    const values = data.map((d) => d.value);
    const n = values.length;
    
    // Simple linear regression
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    
    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += values[i];
      sumXY += i * values[i];
      sumX2 += i * i;
    }
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const avgY = sumY / n;
    
    // Normalize strength
    const strength = Math.min(1, Math.abs(slope / avgY)) * Math.sign(slope);
    
    let direction: 'up' | 'down' | 'stable';
    if (Math.abs(strength) < 0.05) {
      direction = 'stable';
    } else {
      direction = slope > 0 ? 'up' : 'down';
    }
    
    return { direction, strength };
  }
  
  private static generateForecast(data: MetricPoint[], periods: number): MetricPoint[] {
    if (data.length < 3) return [];
    
    const values = data.map((d) => d.value);
    const n = values.length;
    
    // Simple moving average forecast
    const windowSize = Math.min(3, n);
    const lastAvg = values.slice(-windowSize).reduce((a, b) => a + b, 0) / windowSize;
    
    // Calculate average growth rate
    let totalGrowth = 0;
    for (let i = 1; i < windowSize; i++) {
      const prevValue = values[n - windowSize + i - 1];
      const currValue = values[n - windowSize + i];
      if (prevValue > 0) {
        totalGrowth += (currValue - prevValue) / prevValue;
      }
    }
    const avgGrowthRate = totalGrowth / (windowSize - 1);
    
    const forecast: MetricPoint[] = [];
    let lastValue = values[n - 1];
    const lastDate = new Date(data[n - 1].date);
    
    for (let i = 1; i <= periods; i++) {
      lastValue = lastValue * (1 + avgGrowthRate);
      const nextDate = new Date(lastDate);
      nextDate.setMonth(nextDate.getMonth() + i);
      
      forecast.push({
        date: nextDate.toISOString().split('T')[0],
        value: Math.round(lastValue),
      });
    }
    
    return forecast;
  }
}

export default AnalyticsService;
