/**
 * Data Analytics Service
 * Enterprise-grade analytics with data engineering patterns
 */

import { db } from '@/lib/db';
import { CacheService, CACHE_PREFIXES, CACHE_TTL } from '@/lib/redis';
import { QueueService } from '@/lib/queue';

// Types
interface TimeSeriesDataPoint {
  date: string;
  value: number;
  count?: number;
}

interface AggregatedMetric {
  total: number;
  change: number;
  changePercent: number;
  trend: 'up' | 'down' | 'stable';
}

interface DashboardMetrics {
  leads: {
    total: number;
    new: number;
    converted: number;
    conversionRate: number;
    byStatus: Array<{ status: string; count: number }>;
    bySource: Array<{ source: string; count: number }>;
  };
  properties: {
    total: number;
    available: number;
    booked: number;
    sold: number;
    totalValue: number;
  };
  bookings: {
    total: number;
    revenue: number;
    pending: number;
    thisMonth: number;
  };
  payments: {
    collected: number;
    pending: number;
    overdue: number;
    collectionRate: number;
  };
  vendors: {
    total: number;
    active: number;
    pending: number;
  };
  construction: {
    overallProgress: number;
    projects: Array<{ name: string; progress: number }>;
  };
}

interface AnalyticsFilter {
  startDate?: Date;
  endDate?: Date;
  projectId?: string;
  status?: string;
  groupBy?: 'day' | 'week' | 'month' | 'quarter' | 'year';
}

/**
 * Analytics Service
 * Provides data aggregation, metrics, and insights
 */
export class AnalyticsService {
  /**
   * Get dashboard metrics with caching
   */
  static async getDashboardMetrics(filters?: AnalyticsFilter): Promise<DashboardMetrics> {
    const cacheKey = `${CACHE_PREFIXES.DASHBOARD}metrics:${JSON.stringify(filters || {})}`;
    
    return CacheService.getOrSet(
      cacheKey,
      async () => {
        const [leadsData, propertiesData, bookingsData, paymentsData, vendorsData, constructionData] = 
          await Promise.all([
            this.getLeadMetrics(filters),
            this.getPropertyMetrics(filters),
            this.getBookingMetrics(filters),
            this.getPaymentMetrics(filters),
            this.getVendorMetrics(filters),
            this.getConstructionMetrics(filters),
          ]);

        return {
          leads: leadsData,
          properties: propertiesData,
          bookings: bookingsData,
          payments: paymentsData,
          vendors: vendorsData,
          construction: constructionData,
        };
      },
      CACHE_TTL.SHORT
    );
  }

  /**
   * Lead analytics
   */
  static async getLeadMetrics(filters?: AnalyticsFilter): Promise<DashboardMetrics['leads']> {
    const where: any = {};
    if (filters?.startDate) where.createdAt = { gte: filters.startDate };
    if (filters?.endDate) where.createdAt = { ...where.createdAt, lte: filters.endDate };
    if (filters?.projectId) where.projectId = filters.projectId;

    const [total, newLeads, converted, byStatus, bySource] = await Promise.all([
      db.lead.count({ where }),
      db.lead.count({ where: { ...where, status: 'NEW' } }),
      db.lead.count({ where: { ...where, status: 'BOOKED' } }),
      db.lead.groupBy({
        by: ['status'],
        where,
        _count: { id: true },
      }),
      db.lead.groupBy({
        by: ['source'],
        where,
        _count: { id: true },
      }),
    ]);

    return {
      total,
      new: newLeads,
      converted,
      conversionRate: total > 0 ? (converted / total) * 100 : 0,
      byStatus: byStatus.map(s => ({ status: s.status, count: s._count.id })),
      bySource: bySource.map(s => ({ source: s.source, count: s._count.id })),
    };
  }

  /**
   * Property analytics
   */
  static async getPropertyMetrics(filters?: AnalyticsFilter): Promise<DashboardMetrics['properties']> {
    const where: any = {};
    if (filters?.projectId) where.projectId = filters.projectId;

    const [total, available, booked, sold, valueAgg] = await Promise.all([
      db.property.count({ where }),
      db.property.count({ where: { ...where, status: 'AVAILABLE' } }),
      db.property.count({ where: { ...where, status: 'BOOKED' } }),
      db.property.count({ where: { ...where, status: 'SOLD' } }),
      db.property.aggregate({
        where,
        _sum: { totalAmount: true },
      }),
    ]);

    return {
      total,
      available,
      booked,
      sold,
      totalValue: valueAgg._sum.totalAmount || 0,
    };
  }

  /**
   * Booking analytics
   */
  static async getBookingMetrics(filters?: AnalyticsFilter): Promise<DashboardMetrics['bookings']> {
    const where: any = {};
    if (filters?.startDate) where.bookingDate = { gte: filters.startDate };
    if (filters?.endDate) where.bookingDate = { ...where.bookingDate, lte: filters.endDate };

    const [total, revenue, pending, thisMonth] = await Promise.all([
      db.booking.count({ where }),
      db.booking.aggregate({
        where,
        _sum: { totalAmount: true },
      }),
      db.booking.count({ where: { status: 'PENDING' } }),
      db.booking.count({
        where: {
          bookingDate: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      }),
    ]);

    return {
      total,
      revenue: revenue._sum.totalAmount || 0,
      pending,
      thisMonth,
    };
  }

  /**
   * Payment analytics
   */
  static async getPaymentMetrics(filters?: AnalyticsFilter): Promise<DashboardMetrics['payments']> {
    const where: any = {};
    if (filters?.startDate) where.dueDate = { gte: filters.startDate };
    if (filters?.endDate) where.dueDate = { ...where.dueDate, lte: filters.endDate };

    const [collectedAgg, pendingAgg, overdueAgg] = await Promise.all([
      db.payment.aggregate({
        where: { status: 'PAID' },
        _sum: { paidAmount: true },
      }),
      db.payment.aggregate({
        where: { status: { in: ['PENDING', 'PARTIAL'] } },
        _sum: { outstandingAmount: true },
      }),
      db.payment.aggregate({
        where: {
          status: 'OVERDUE',
          dueDate: { lt: new Date() },
        },
        _sum: { outstandingAmount: true },
      }),
    ]);

    const collected = collectedAgg._sum.paidAmount || 0;
    const pending = pendingAgg._sum.outstandingAmount || 0;
    const overdue = overdueAgg._sum.outstandingAmount || 0;

    return {
      collected,
      pending,
      overdue,
      collectionRate: (collected + pending) > 0 ? (collected / (collected + pending)) * 100 : 0,
    };
  }

  /**
   * Vendor analytics
   */
  static async getVendorMetrics(): Promise<DashboardMetrics['vendors']> {
    const [total, active, pending] = await Promise.all([
      db.vendorProfile.count(),
      db.vendorProfile.count({ where: { status: 'ACTIVE' } }),
      db.vendorProfile.count({ where: { status: 'PENDING' } }),
    ]);

    return { total, active, pending };
  }

  /**
   * Construction progress analytics
   */
  static async getConstructionMetrics(filters?: AnalyticsFilter): Promise<DashboardMetrics['construction']> {
    const phases = await db.constructionPhase.findMany({
      include: {
        project: {
          select: { name: true },
        },
      },
      orderBy: { project: { name: 'asc' } },
    });

    const projectProgress: Record<string, { total: number; progress: number }> = {};
    
    phases.forEach(phase => {
      const projectName = phase.project?.name || 'Unknown';
      if (!projectProgress[projectName]) {
        projectProgress[projectName] = { total: 0, progress: 0 };
      }
      projectProgress[projectName].total++;
      projectProgress[projectName].progress += phase.progress;
    });

    const projects = Object.entries(projectProgress).map(([name, data]) => ({
      name,
      progress: data.progress / data.total,
    }));

    const overallProgress = phases.length > 0
      ? phases.reduce((sum, p) => sum + p.progress, 0) / phases.length
      : 0;

    return {
      overallProgress,
      projects,
    };
  }

  /**
   * Get time series data
   */
  static async getTimeSeriesData(
    metric: 'leads' | 'bookings' | 'payments' | 'revenue',
    filters?: AnalyticsFilter
  ): Promise<TimeSeriesDataPoint[]> {
    const startDate = filters?.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = filters?.endDate || new Date();
    const groupBy = filters?.groupBy || 'day';

    let dateFormat: string;
    let dateTrunc: string;

    switch (groupBy) {
      case 'week':
        dateFormat = '%Y-%W';
        dateTrunc = 'week';
        break;
      case 'month':
        dateFormat = '%Y-%m';
        dateTrunc = 'month';
        break;
      case 'quarter':
        dateFormat = '%Y-Q';
        dateTrunc = 'quarter';
        break;
      case 'year':
        dateFormat = '%Y';
        dateTrunc = 'year';
        break;
      default:
        dateFormat = '%Y-%m-%d';
        dateTrunc = 'day';
    }

    // For SQLite, we need a different approach
    let query: any;
    const where: any = {};

    switch (metric) {
      case 'leads':
        where.createdAt = { gte: startDate, lte: endDate };
        query = db.lead.findMany({
          where,
          select: { createdAt: true },
          orderBy: { createdAt: 'asc' },
        });
        break;
      case 'bookings':
        where.bookingDate = { gte: startDate, lte: endDate };
        query = db.booking.findMany({
          where,
          select: { bookingDate: true, totalAmount: true },
          orderBy: { bookingDate: 'asc' },
        });
        break;
      case 'payments':
        where.paidDate = { gte: startDate, lte: endDate };
        query = db.payment.findMany({
          where: { ...where, status: 'PAID' },
          select: { paidDate: true, paidAmount: true },
          orderBy: { paidDate: 'asc' },
        });
        break;
      case 'revenue':
        where.bookingDate = { gte: startDate, lte: endDate };
        query = db.booking.findMany({
          where,
          select: { bookingDate: true, totalAmount: true },
          orderBy: { bookingDate: 'asc' },
        });
        break;
    }

    const data = await query;

    // Group data by date
    const grouped: Record<string, { value: number; count: number }> = {};

    data.forEach((item: any) => {
      const date = item.createdAt || item.bookingDate || item.paidDate;
      if (!date) return;

      let key: string;
      const d = new Date(date);
      
      switch (groupBy) {
        case 'week':
          key = `${d.getFullYear()}-W${String(Math.ceil(d.getDate() / 7)).padStart(2, '0')}`;
          break;
        case 'month':
          key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          break;
        case 'quarter':
          key = `${d.getFullYear()}-Q${Math.ceil((d.getMonth() + 1) / 3)}`;
          break;
        case 'year':
          key = String(d.getFullYear());
          break;
        default:
          key = d.toISOString().split('T')[0];
      }

      if (!grouped[key]) {
        grouped[key] = { value: 0, count: 0 };
      }
      grouped[key].count++;
      grouped[key].value += metric === 'leads' ? 1 : (item.totalAmount || item.paidAmount || 0);
    });

    return Object.entries(grouped)
      .map(([date, data]) => ({
        date,
        value: data.value,
        count: data.count,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  /**
   * Get sales funnel data
   */
  static async getSalesFunnel(filters?: AnalyticsFilter): Promise<Array<{
    stage: string;
    count: number;
    value: number;
    conversionRate: number;
  }>> {
    const stages = ['NEW', 'CONTACTED', 'INTERESTED', 'SITE_VISIT', 'NEGOTIATION', 'BOOKED'];
    const where: any = {};
    if (filters?.projectId) where.projectId = filters.projectId;

    const stageCounts = await Promise.all(
      stages.map(stage => db.lead.count({ where: { ...where, status: stage } }))
    );

    const total = stageCounts.reduce((sum, count) => sum + count, 0);

    return stages.map((stage, index) => ({
      stage,
      count: stageCounts[index],
      value: stageCounts[index] * 5000000, // Average lead value
      conversionRate: total > 0 ? (stageCounts[index] / total) * 100 : 0,
    }));
  }

  /**
   * Get performance metrics by sales person
   */
  static async getSalesPerformance(filters?: AnalyticsFilter): Promise<Array<{
    id: string;
    name: string;
    leads: number;
    bookings: number;
    revenue: number;
    conversionRate: number;
  }>> {
    const salesRole = await db.role.findFirst({
      where: { code: { in: ['SALES_EXECUTIVE', 'SALES_MANAGER', 'TEAM_LEADER'] } },
    });

    if (!salesRole) return [];

    const salesUsers = await db.userRole.findMany({
      where: { roleId: salesRole.id },
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
    });

    const performance = await Promise.all(
      salesUsers.map(async (ur) => {
        const userId = ur.userId;
        
        const [leadsCount, bookingsData] = await Promise.all([
          db.lead.count({ where: { assignedToId: userId } }),
          db.booking.aggregate({
            where: { salesPersonId: userId },
            _count: { id: true },
            _sum: { totalAmount: true },
          }),
        ]);

        const bookingsCount = bookingsData._count.id;
        const revenue = bookingsData._sum.totalAmount || 0;

        return {
          id: userId,
          name: ur.user.name,
          leads: leadsCount,
          bookings: bookingsCount,
          revenue,
          conversionRate: leadsCount > 0 ? (bookingsCount / leadsCount) * 100 : 0,
        };
      })
    );

    return performance.sort((a, b) => b.revenue - a.revenue);
  }

  /**
   * Generate analytics report
   */
  static async generateReport(type: string, filters?: AnalyticsFilter): Promise<string> {
    const reportId = `report-${Date.now()}`;
    
    await QueueService.generateReport({
      reportId,
      type,
      format: 'pdf',
      filters: filters || {},
      userId: 'system',
    });

    return reportId;
  }

  /**
   * Invalidate analytics cache
   */
  static async invalidateCache(pattern?: string): Promise<void> {
    await CacheService.delPattern(`${CACHE_PREFIXES.ANALYTICS}${pattern || '*'}`);
    await CacheService.delPattern(`${CACHE_PREFIXES.DASHBOARD}${pattern || '*'}`);
  }

  /**
   * Run daily analytics aggregation
   */
  static async runDailyAggregation(): Promise<void> {
    console.log('Running daily analytics aggregation...');
    
    await this.invalidateCache();
    
    // Pre-compute and cache dashboard metrics
    await this.getDashboardMetrics();
    
    // Pre-compute time series data
    await Promise.all([
      this.getTimeSeriesData('leads'),
      this.getTimeSeriesData('bookings'),
      this.getTimeSeriesData('payments'),
      this.getTimeSeriesData('revenue'),
    ]);

    console.log('Daily analytics aggregation completed');
  }
}

export default AnalyticsService;
