/**
 * ============================================
 * REPORT SERVICE
 * ============================================
 * 
 * Purpose: Business logic layer for Analytics and Reporting
 * 
 * Features:
 * - Sales analytics and funnel
 * - Revenue recognition
 * - Collection efficiency
 * - Team performance metrics
 * - Channel partner analytics
 * - Inventory velocity
 * - Trend analysis
 * 
 * @module services/report.service
 */

import { db } from '@/lib/db';
import { cache } from '@/lib/core/cache';
import { logger } from '@/lib/core/logger';
import { formatCurrency, calculatePercentage } from '@/utils/common';

// ============================================
// TYPES
// ============================================

/**
 * Date range filter
 */
export interface DateRangeFilter {
  startDate: Date;
  endDate: Date;
  compareWith?: {
    startDate: Date;
    endDate: Date;
  };
}

/**
 * Sales report
 */
export interface SalesReport {
  totalLeads: number;
  newLeads: number;
  qualifiedLeads: number;
  siteVisits: number;
  negotiations: number;
  bookings: number;
  conversions: number;
  leadToBooking: number;
  siteVisitToBooking: number;
  averageBookingValue: number;
  totalBookingValue: number;
  bySource: Array<{
    source: string;
    leads: number;
    bookings: number;
    conversionRate: number;
    revenue: number;
  }>;
  byConfiguration: Array<{
    configuration: string;
    bookings: number;
    revenue: number;
    averagePrice: number;
  }>;
  funnel: Array<{
    stage: string;
    count: number;
    percentage: number;
    dropoff: number;
  }>;
  trend: Array<{
    date: string;
    leads: number;
    bookings: number;
    revenue: number;
  }>;
}

/**
 * Revenue report
 */
export interface RevenueReport {
  totalRevenue: number;
  realizedRevenue: number;
  pendingRevenue: number;
  collectionRate: number;
  byMonth: Array<{
    month: string;
    target: number;
    actual: number;
    variance: number;
    variancePercentage: number;
  }>;
  byProject: Array<{
    projectId: string;
    projectName: string;
    bookingValue: number;
    collected: number;
    pending: number;
    collectionRate: number;
  }>;
  byPaymentType: Array<{
    type: string;
    amount: number;
    percentage: number;
  }>;
  recognition: {
    booked: number;
    underConstruction: number;
    completed: number;
  };
}

/**
 * Inventory report
 */
export interface InventoryReport {
  totalUnits: number;
  available: number;
  blocked: number;
  booked: number;
  sold: number;
  totalArea: number;
  totalValue: number;
  availableValue: number;
  byConfiguration: Array<{
    configuration: string;
    total: number;
    available: number;
    booked: number;
    sold: number;
    value: number;
    avgPricePerSqFt: number;
  }>;
  byTower: Array<{
    towerId: string;
    towerName: string;
    total: number;
    available: number;
    percentage: number;
  }>;
  velocity: {
    mtmVelocity: number; // Month to month velocity
    avgDaysToSell: number;
    projectedSellOut: Date;
  };
  floorAnalysis: Array<{
    floor: number;
    total: number;
    available: number;
    avgPrice: number;
  }>;
}

/**
 * Team performance report
 */
export interface TeamPerformanceReport {
  teamMembers: Array<{
    userId: string;
    userName: string;
    role: string;
    leadsAssigned: number;
    leadsConverted: number;
    conversionRate: number;
    bookings: number;
    bookingValue: number;
    siteVisits: number;
    activities: number;
    averageResponseTime: number;
    commission: number;
  }>;
  summary: {
    totalLeads: number;
    totalConversions: number;
    totalBookings: number;
    totalRevenue: number;
    averageConversionRate: number;
  };
  leaderboard: Array<{
    rank: number;
    userId: string;
    userName: string;
    bookings: number;
    revenue: number;
  }>;
}

/**
 * Channel partner report
 */
export interface ChannelPartnerReport {
  partners: Array<{
    partnerId: string;
    partnerName: string;
    company: string;
    leads: number;
    bookings: number;
    bookingValue: number;
    commissionEarned: number;
    commissionPaid: number;
    conversionRate: number;
    avgDealSize: number;
  }>;
  summary: {
    totalPartners: number;
    activePartners: number;
    totalBookings: number;
    totalRevenue: number;
    totalCommission: number;
  };
  byType: Array<{
    type: string;
    count: number;
    bookings: number;
    revenue: number;
  }>;
}

/**
 * Lead analytics
 */
export interface LeadAnalytics {
  total: number;
  byStatus: Array<{ status: string; count: number; percentage: number }>;
  bySource: Array<{ source: string; count: number; conversionRate: number }>;
  byPriority: Array<{ priority: string; count: number }>;
  byProject: Array<{ projectName: string; count: number }>;
  conversionFunnel: Array<{
    stage: string;
    count: number;
    dropoff: number;
    conversionRate: number;
  }>;
  scoring: {
    hot: number;
    warm: number;
    cold: number;
  };
  averageTimeToConvert: number;
  responseMetrics: {
    avgFirstResponse: number;
    avgResponseTime: number;
    unresponded: number;
  };
}

/**
 * Payment collection report
 */
export interface PaymentCollectionReport {
  totalDemand: number;
  totalCollected: number;
  totalPending: number;
  collectionRate: number;
  overdue: {
    amount: number;
    percentage: number;
    byAge: Array<{
      bucket: string;
      count: number;
      amount: number;
    }>;
  };
  byMonth: Array<{
    month: string;
    demand: number;
    collected: number;
    pending: number;
    collectionRate: number;
  }>;
  byProject: Array<{
    projectId: string;
    projectName: string;
    totalDemand: number;
    collected: number;
    pending: number;
    overdue: number;
  }>;
  demandGenerated: number;
  demandCollected: number;
}

/**
 * Dashboard statistics
 */
export interface DashboardStats {
  leads: {
    total: number;
    new: number;
    hot: number;
    today: number;
  };
  bookings: {
    total: number;
    thisMonth: number;
    value: number;
    avgValue: number;
  };
  revenue: {
    collected: number;
    pending: number;
    overdue: number;
  };
  inventory: {
    total: number;
    available: number;
    booked: number;
    sold: number;
  };
  activities: {
    today: number;
    pending: number;
    overdue: number;
  };
  alerts: Array<{
    type: string;
    message: string;
    count: number;
    severity: 'low' | 'medium' | 'high';
  }>;
}

/**
 * Report filter
 */
export interface ReportFilter {
  projectId?: string;
  userId?: string;
  channelPartnerId?: string;
  dateRange?: DateRangeFilter;
  configuration?: string;
  towerId?: string;
}

// ============================================
// REPORT SERVICE CLASS
// ============================================

/**
 * Report Service
 * Handles all analytics and reporting operations
 */
export class ReportService {
  private cachePrefix = 'report';
  private defaultCacheTTL = 60; // 1 minute

  // ============================================
  // SALES REPORT
  // ============================================

  /**
   * Get sales report
   */
  async getSalesReport(filter?: ReportFilter): Promise<SalesReport> {
    const cacheKey = `sales:${JSON.stringify(filter)}`;

    return cache.memoize(cacheKey, async () => {
      const dateFilter = filter?.dateRange;
      const projectId = filter?.projectId;

      // Get lead statistics
      const leadWhere: Record<string, unknown> = {};
      if (projectId) leadWhere.projectId = projectId;
      if (dateFilter) {
        leadWhere.createdAt = {
          gte: dateFilter.startDate,
          lte: dateFilter.endDate,
        };
      }

      const [totalLeads, newLeads, qualifiedLeads, siteVisits, negotiations, bookings] = await Promise.all([
        db.lead.count({ where: leadWhere }),
        db.lead.count({ where: { ...leadWhere, status: 'NEW' } }),
        db.lead.count({ where: { ...leadWhere, status: { in: ['INTERESTED', 'SITE_VISIT'] } } }),
        db.lead.count({ where: { ...leadWhere, status: 'SITE_VISIT' } }),
        db.lead.count({ where: { ...leadWhere, status: 'NEGOTIATION' } }),
        db.lead.count({ where: { ...leadWhere, status: 'BOOKED' } }),
      ]);

      const conversions = bookings;
      const leadToBooking = totalLeads > 0 ? (bookings / totalLeads) * 100 : 0;
      const siteVisitToBooking = siteVisits > 0 ? (bookings / siteVisits) * 100 : 0;

      // Booking values
      const bookingWhere: Record<string, unknown> = {};
      if (projectId) bookingWhere.projectId = projectId;
      if (dateFilter) {
        bookingWhere.createdAt = {
          gte: dateFilter.startDate,
          lte: dateFilter.endDate,
        };
      }

      const bookingStats = await db.booking.aggregate({
        where: bookingWhere,
        _sum: { agreementValue: true },
        _avg: { agreementValue: true },
        _count: true,
      });

      const totalBookingValue = bookingStats._sum.agreementValue || 0;
      const averageBookingValue = bookingStats._avg.agreementValue || 0;

      // By source
      const leadsBySource = await db.lead.groupBy({
        by: ['source'],
        where: leadWhere,
        _count: true,
      });

      const bookingsBySource = await db.booking.groupBy({
        by: ['leadSource'],
        where: bookingWhere,
        _count: true,
        _sum: { agreementValue: true },
      });

      const bySource = leadsBySource.map(ls => {
        const bs = bookingsBySource.find(b => b.leadSource === ls.source);
        return {
          source: ls.source,
          leads: ls._count,
          bookings: bs?._count || 0,
          conversionRate: ls._count > 0 ? ((bs?._count || 0) / ls._count) * 100 : 0,
          revenue: bs?._sum.agreementValue || 0,
        };
      });

      // By configuration
      const byConfiguration = await db.booking.groupBy({
        by: ['propertyType'],
        where: bookingWhere,
        _count: true,
        _sum: { agreementValue: true },
        _avg: { agreementValue: true },
      });

      const byConfig = byConfiguration.map(bc => ({
        configuration: bc.propertyType || 'Unknown',
        bookings: bc._count,
        revenue: bc._sum.agreementValue || 0,
        averagePrice: bc._avg.agreementValue || 0,
      }));

      // Funnel
      const funnel = [
        { stage: 'Leads', count: totalLeads, percentage: 100, dropoff: 0 },
        { stage: 'Qualified', count: qualifiedLeads, percentage: totalLeads > 0 ? (qualifiedLeads / totalLeads) * 100 : 0, dropoff: totalLeads - qualifiedLeads },
        { stage: 'Site Visits', count: siteVisits, percentage: totalLeads > 0 ? (siteVisits / totalLeads) * 100 : 0, dropoff: qualifiedLeads - siteVisits },
        { stage: 'Negotiations', count: negotiations, percentage: totalLeads > 0 ? (negotiations / totalLeads) * 100 : 0, dropoff: siteVisits - negotiations },
        { stage: 'Bookings', count: bookings, percentage: totalLeads > 0 ? (bookings / totalLeads) * 100 : 0, dropoff: negotiations - bookings },
      ];

      // Trend (daily for the period)
      const trend = await this.getSalesTrend(filter);

      return {
        totalLeads,
        newLeads,
        qualifiedLeads,
        siteVisits,
        negotiations,
        bookings,
        conversions,
        leadToBooking,
        siteVisitToBooking,
        averageBookingValue,
        totalBookingValue,
        bySource,
        byConfiguration: byConfig,
        funnel,
        trend,
      };
    }, this.defaultCacheTTL);
  }

  // ============================================
  // REVENUE REPORT
  // ============================================

  /**
   * Get revenue report
   */
  async getRevenueReport(filter?: ReportFilter): Promise<RevenueReport> {
    const cacheKey = `revenue:${JSON.stringify(filter)}`;

    return cache.memoize(cacheKey, async () => {
      const dateFilter = filter?.dateRange;
      const projectId = filter?.projectId;

      const paymentWhere: Record<string, unknown> = {};
      if (projectId) paymentWhere.booking = { projectId };
      if (dateFilter) {
        paymentWhere.paymentDate = {
          gte: dateFilter.startDate,
          lte: dateFilter.endDate,
        };
      }

      // Total revenue calculations
      const [totalRevenue, realizedRevenue, pendingRevenue] = await Promise.all([
        db.booking.aggregate({
          where: projectId ? { projectId } : {},
          _sum: { agreementValue: true },
        }),
        db.payment.aggregate({
          where: { ...paymentWhere, status: 'RECEIVED' },
          _sum: { amount: true },
        }),
        db.paymentSchedule.aggregate({
          where: {
            status: 'PENDING',
            ...(projectId && { booking: { projectId } }),
          },
          _sum: { amount: true },
        }),
      ]);

      const total = totalRevenue._sum.agreementValue || 0;
      const realized = realizedRevenue._sum.amount || 0;
      const pending = pendingRevenue._sum.amount || 0;
      const collectionRate = total > 0 ? (realized / total) * 100 : 0;

      // By month
      const byMonth = await this.getRevenueByMonth(filter);

      // By project
      const byProject = await this.getRevenueByProject(filter);

      // By payment type
      const byPaymentType = await db.payment.groupBy({
        by: ['paymentMode'],
        where: { ...paymentWhere, status: 'RECEIVED' },
        _sum: { amount: true },
      });

      const totalPayments = byPaymentType.reduce((sum, p) => sum + (p._sum.amount || 0), 0);
      const byType = byPaymentType.map(pt => ({
        type: pt.paymentMode || 'Other',
        amount: pt._sum.amount || 0,
        percentage: totalPayments > 0 ? ((pt._sum.amount || 0) / totalPayments) * 100 : 0,
      }));

      // Revenue recognition
      const recognition = {
        booked: await db.booking.aggregate({
          where: { status: 'BOOKED', ...(projectId && { projectId }) },
          _sum: { agreementValue: true },
        }),
        underConstruction: await db.booking.aggregate({
          where: { status: 'BOOKED', ...(projectId && { projectId }) },
          _sum: { agreementValue: true },
        }),
        completed: await db.booking.aggregate({
          where: { status: 'SOLD', ...(projectId && { projectId }) },
          _sum: { agreementValue: true },
        }),
      };

      return {
        totalRevenue: total,
        realizedRevenue: realized,
        pendingRevenue: pending,
        collectionRate,
        byMonth,
        byProject,
        byPaymentType: byType,
        recognition: {
          booked: recognition.booked._sum.agreementValue || 0,
          underConstruction: recognition.underConstruction._sum.agreementValue || 0,
          completed: recognition.completed._sum.agreementValue || 0,
        },
      };
    }, this.defaultCacheTTL);
  }

  // ============================================
  // INVENTORY REPORT
  // ============================================

  /**
   * Get inventory report
   */
  async getInventoryReport(filter?: ReportFilter): Promise<InventoryReport> {
    const cacheKey = `inventory:${JSON.stringify(filter)}`;

    return cache.memoize(cacheKey, async () => {
      const projectId = filter?.projectId;

      const where: Record<string, unknown> = {};
      if (projectId) where.projectId = projectId;

      const [total, available, blocked, booked, sold, aggregations] = await Promise.all([
        db.property.count({ where }),
        db.property.count({ where: { ...where, status: 'AVAILABLE' } }),
        db.property.count({ where: { ...where, status: 'BLOCKED' } }),
        db.property.count({ where: { ...where, status: 'BOOKED' } }),
        db.property.count({ where: { ...where, status: 'SOLD' } }),
        db.property.aggregate({
          where,
          _sum: { superArea: true, totalPrice: true },
        }),
      ]);

      const totalArea = aggregations._sum.superArea || 0;
      const totalValue = aggregations._sum.totalPrice || 0;

      // Available value
      const availableAgg = await db.property.aggregate({
        where: { ...where, status: 'AVAILABLE' },
        _sum: { totalPrice: true },
      });
      const availableValue = availableAgg._sum.totalPrice || 0;

      // By configuration
      const byConfig = await db.property.groupBy({
        by: ['configuration'],
        where,
        _count: true,
        _sum: { totalPrice: true },
        _avg: { totalPrice: true },
      });

      const byConfiguration = await Promise.all(
        byConfig.map(async (item) => {
          const [availableCount, bookedCount, soldCount] = await Promise.all([
            db.property.count({ where: { ...where, configuration: item.configuration, status: 'AVAILABLE' } }),
            db.property.count({ where: { ...where, configuration: item.configuration, status: 'BOOKED' } }),
            db.property.count({ where: { ...where, configuration: item.configuration, status: 'SOLD' } }),
          ]);

          return {
            configuration: item.configuration,
            total: item._count,
            available: availableCount,
            booked: bookedCount,
            sold: soldCount,
            value: item._sum.totalPrice || 0,
            avgPricePerSqFt: item._avg.totalPrice || 0,
          };
        })
      );

      // By tower
      const towers = projectId
        ? await db.tower.findMany({ where: { projectId } })
        : [];

      const byTower = await Promise.all(
        towers.map(async (tower) => {
          const [towerTotal, towerAvailable] = await Promise.all([
            db.property.count({ where: { towerId: tower.id } }),
            db.property.count({ where: { towerId: tower.id, status: 'AVAILABLE' } }),
          ]);

          return {
            towerId: tower.id,
            towerName: tower.name,
            total: towerTotal,
            available: towerAvailable,
            percentage: towerTotal > 0 ? (towerAvailable / towerTotal) * 100 : 0,
          };
        })
      );

      // Velocity
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const bookingsThisMonth = await db.booking.count({
        where: {
          ...(projectId && { projectId }),
          createdAt: { gte: thirtyDaysAgo },
        },
      });

      const velocity = {
        mtmVelocity: bookingsThisMonth,
        avgDaysToSell: 45, // Simplified
        projectedSellOut: new Date(Date.now() + available * 30 * 24 * 60 * 60 * 1000 / bookingsThisMonth),
      };

      return {
        totalUnits: total,
        available,
        blocked,
        booked,
        sold,
        totalArea,
        totalValue,
        availableValue,
        byConfiguration,
        byTower,
        velocity,
        floorAnalysis: [], // Would need floor data
      };
    }, this.defaultCacheTTL);
  }

  // ============================================
  // TEAM PERFORMANCE REPORT
  // ============================================

  /**
   * Get team performance report
   */
  async getTeamPerformanceReport(filter?: ReportFilter): Promise<TeamPerformanceReport> {
    const cacheKey = `team:${JSON.stringify(filter)}`;

    return cache.memoize(cacheKey, async () => {
      const dateFilter = filter?.dateRange;
      const projectId = filter?.projectId;

      // Get all sales users
      const users = await db.user.findMany({
        where: {
          role: { in: ['SALES_EXECUTIVE', 'SALES_MANAGER', 'TEAM_LEAD'] },
        },
        select: { id: true, name: true, role: true },
      });

      const teamMembers = await Promise.all(
        users.map(async (user) => {
          const leadWhere: Record<string, unknown> = { assignedToId: user.id };
          if (projectId) leadWhere.projectId = projectId;
          if (dateFilter) {
            leadWhere.createdAt = {
              gte: dateFilter.startDate,
              lte: dateFilter.endDate,
            };
          }

          const [leadsAssigned, leadsConverted, bookings, bookingValue, siteVisits, activities] = await Promise.all([
            db.lead.count({ where: leadWhere }),
            db.lead.count({ where: { ...leadWhere, status: 'BOOKED' } }),
            db.booking.count({
              where: {
                salesPersonId: user.id,
                ...(projectId && { projectId }),
                ...(dateFilter && {
                  createdAt: {
                    gte: dateFilter.startDate,
                    lte: dateFilter.endDate,
                  },
                }),
              },
            }),
            db.booking.aggregate({
              where: {
                salesPersonId: user.id,
                ...(projectId && { projectId }),
                ...(dateFilter && {
                  createdAt: {
                    gte: dateFilter.startDate,
                    lte: dateFilter.endDate,
                  },
                }),
              },
              _sum: { agreementValue: true },
            }),
            db.siteVisit.count({
              where: {
                conductedById: user.id,
                ...(dateFilter && {
                  scheduledDate: {
                    gte: dateFilter.startDate,
                    lte: dateFilter.endDate,
                  },
                }),
              },
            }),
            db.activity.count({
              where: {
                performedById: user.id,
                ...(dateFilter && {
                  createdAt: {
                    gte: dateFilter.startDate,
                    lte: dateFilter.endDate,
                  },
                }),
              },
            }),
          ]);

          const conversionRate = leadsAssigned > 0 ? (leadsConverted / leadsAssigned) * 100 : 0;
          const commission = await this.getUserCommission(user.id, filter);

          return {
            userId: user.id,
            userName: user.name || 'Unknown',
            role: user.role,
            leadsAssigned,
            leadsConverted,
            conversionRate,
            bookings,
            bookingValue: bookingValue._sum.agreementValue || 0,
            siteVisits,
            activities,
            averageResponseTime: 0, // Would need tracking
            commission,
          };
        })
      );

      // Summary
      const summary = {
        totalLeads: teamMembers.reduce((sum, m) => sum + m.leadsAssigned, 0),
        totalConversions: teamMembers.reduce((sum, m) => sum + m.leadsConverted, 0),
        totalBookings: teamMembers.reduce((sum, m) => sum + m.bookings, 0),
        totalRevenue: teamMembers.reduce((sum, m) => sum + m.bookingValue, 0),
        averageConversionRate: 0,
      };
      summary.averageConversionRate = summary.totalLeads > 0
        ? (summary.totalConversions / summary.totalLeads) * 100
        : 0;

      // Leaderboard
      const leaderboard = teamMembers
        .sort((a, b) => b.bookingValue - a.bookingValue)
        .slice(0, 10)
        .map((member, index) => ({
          rank: index + 1,
          userId: member.userId,
          userName: member.userName,
          bookings: member.bookings,
          revenue: member.bookingValue,
        }));

      return { teamMembers, summary, leaderboard };
    }, this.defaultCacheTTL);
  }

  // ============================================
  // CHANNEL PARTNER REPORT
  // ============================================

  /**
   * Get channel partner report
   */
  async getChannelPartnerReport(filter?: ReportFilter): Promise<ChannelPartnerReport> {
    const cacheKey = `partner:${JSON.stringify(filter)}`;

    return cache.memoize(cacheKey, async () => {
      const dateFilter = filter?.dateRange;

      // Get channel partners
      const partners = await db.channelPartner.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true, companyName: true, user: { select: { name: true } } },
      });

      const partnersData = await Promise.all(
        partners.map(async (partner) => {
          const bookingWhere: Record<string, unknown> = { channelPartnerId: partner.id };
          if (dateFilter) {
            bookingWhere.createdAt = {
              gte: dateFilter.startDate,
              lte: dateFilter.endDate,
            };
          }

          const [leads, bookings, bookingValue, commissionEarned, commissionPaid] = await Promise.all([
            db.lead.count({ where: { channelPartnerId: partner.id } }),
            db.booking.count({ where: bookingWhere }),
            db.booking.aggregate({
              where: bookingWhere,
              _sum: { agreementValue: true },
            }),
            db.commission.aggregate({
              where: { userId: partner.id },
              _sum: { amount: true },
            }),
            db.commission.aggregate({
              where: { userId: partner.id, status: 'PAID' },
              _sum: { amount: true },
            }),
          ]);

          const revenue = bookingValue._sum.agreementValue || 0;
          const avgDealSize = bookings > 0 ? revenue / bookings : 0;

          return {
            partnerId: partner.id,
            partnerName: partner.user?.name || 'Unknown',
            company: partner.companyName || '',
            leads,
            bookings,
            bookingValue: revenue,
            commissionEarned: commissionEarned._sum.amount || 0,
            commissionPaid: commissionPaid._sum.amount || 0,
            conversionRate: leads > 0 ? (bookings / leads) * 100 : 0,
            avgDealSize,
          };
        })
      );

      const summary = {
        totalPartners: partners.length,
        activePartners: partnersData.filter(p => p.bookings > 0).length,
        totalBookings: partnersData.reduce((sum, p) => sum + p.bookings, 0),
        totalRevenue: partnersData.reduce((sum, p) => sum + p.bookingValue, 0),
        totalCommission: partnersData.reduce((sum, p) => sum + p.commissionEarned, 0),
      };

      return {
        partners: partnersData,
        summary,
        byType: [], // Would need partner type data
      };
    }, this.defaultCacheTTL);
  }

  // ============================================
  // DASHBOARD STATS
  // ============================================

  /**
   * Get dashboard statistics
   */
  async getDashboardStats(projectId?: string): Promise<DashboardStats> {
    const cacheKey = `dashboard:${projectId || 'all'}`;

    return cache.memoize(cacheKey, async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const where = projectId ? { projectId } : {};

      // Leads
      const [totalLeads, newLeads, hotLeads, leadsToday] = await Promise.all([
        db.lead.count({ where }),
        db.lead.count({ where: { ...where, status: 'NEW' } }),
        db.lead.count({ where: { ...where, priority: 'HIGH' } }),
        db.lead.count({ where: { ...where, createdAt: { gte: today } } }),
      ]);

      // Bookings
      const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const [totalBookings, bookingsThisMonth, bookingValue, avgBookingValue] = await Promise.all([
        db.booking.count({ where }),
        db.booking.count({ where: { ...where, createdAt: { gte: firstDayOfMonth } } }),
        db.booking.aggregate({
          where: { ...where, createdAt: { gte: firstDayOfMonth } },
          _sum: { agreementValue: true },
        }),
        db.booking.aggregate({
          where,
          _avg: { agreementValue: true },
        }),
      ]);

      // Revenue
      const [collected, pending, overdue] = await Promise.all([
        db.payment.aggregate({
          where: { status: 'RECEIVED' },
          _sum: { amount: true },
        }),
        db.paymentSchedule.aggregate({
          where: { status: 'PENDING' },
          _sum: { amount: true },
        }),
        db.paymentSchedule.aggregate({
          where: { status: 'PENDING', dueDate: { lt: today } },
          _sum: { amount: true },
        }),
      ]);

      // Inventory
      const [totalProperties, availableProperties, bookedProperties, soldProperties] = await Promise.all([
        db.property.count({ where }),
        db.property.count({ where: { ...where, status: 'AVAILABLE' } }),
        db.property.count({ where: { ...where, status: 'BOOKED' } }),
        db.property.count({ where: { ...where, status: 'SOLD' } }),
      ]);

      // Activities
      const [activitiesToday, pendingActivities, overdueActivities] = await Promise.all([
        db.activity.count({ where: { createdAt: { gte: today } } }),
        db.activity.count({ where: { type: 'FOLLOW_UP', createdAt: { gte: today } } }),
        db.activity.count({
          where: {
            type: 'FOLLOW_UP',
            createdAt: { lt: today },
          },
        }),
      ]);

      // Alerts
      const alerts = await this.generateAlerts(projectId);

      return {
        leads: {
          total: totalLeads,
          new: newLeads,
          hot: hotLeads,
          today: leadsToday,
        },
        bookings: {
          total: totalBookings,
          thisMonth: bookingsThisMonth,
          value: bookingValue._sum.agreementValue || 0,
          avgValue: avgBookingValue._avg.agreementValue || 0,
        },
        revenue: {
          collected: collected._sum.amount || 0,
          pending: pending._sum.amount || 0,
          overdue: overdue._sum.amount || 0,
        },
        inventory: {
          total: totalProperties,
          available: availableProperties,
          booked: bookedProperties,
          sold: soldProperties,
        },
        activities: {
          today: activitiesToday,
          pending: pendingActivities,
          overdue: overdueActivities,
        },
        alerts,
      };
    }, 30); // 30 seconds for dashboard
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  /**
   * Get sales trend
   */
  private async getSalesTrend(filter?: ReportFilter): Promise<Array<{ date: string; leads: number; bookings: number; revenue: number }>> {
    const startDate = filter?.dateRange?.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = filter?.dateRange?.endDate || new Date();
    const projectId = filter?.projectId;

    const trend: Array<{ date: string; leads: number; bookings: number; revenue: number }> = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const dayStart = new Date(currentDate);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(currentDate);
      dayEnd.setHours(23, 59, 59, 999);

      const [leads, bookings, revenue] = await Promise.all([
        db.lead.count({
          where: {
            createdAt: { gte: dayStart, lte: dayEnd },
            ...(projectId && { projectId }),
          },
        }),
        db.booking.count({
          where: {
            createdAt: { gte: dayStart, lte: dayEnd },
            ...(projectId && { projectId }),
          },
        }),
        db.booking.aggregate({
          where: {
            createdAt: { gte: dayStart, lte: dayEnd },
            ...(projectId && { projectId }),
          },
          _sum: { agreementValue: true },
        }),
      ]);

      trend.push({
        date: currentDate.toISOString().split('T')[0],
        leads,
        bookings,
        revenue: revenue._sum.agreementValue || 0,
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return trend;
  }

  /**
   * Get revenue by month
   */
  private async getRevenueByMonth(filter?: ReportFilter): Promise<Array<{
    month: string;
    target: number;
    actual: number;
    variance: number;
    variancePercentage: number;
  }>> {
    const months: Array<{ month: string; target: number; actual: number; variance: number; variancePercentage: number }> = [];
    const now = new Date();

    for (let i = 11; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);

      const actual = await db.payment.aggregate({
        where: {
          status: 'RECEIVED',
          paymentDate: { gte: monthStart, lte: monthEnd },
        },
        _sum: { amount: true },
      });

      const actualAmount = actual._sum.amount || 0;
      const targetAmount = 10000000; // Example target
      const variance = actualAmount - targetAmount;

      months.push({
        month: monthStart.toISOString().slice(0, 7),
        target: targetAmount,
        actual: actualAmount,
        variance,
        variancePercentage: targetAmount > 0 ? (variance / targetAmount) * 100 : 0,
      });
    }

    return months;
  }

  /**
   * Get revenue by project
   */
  private async getRevenueByProject(filter?: ReportFilter): Promise<Array<{
    projectId: string;
    projectName: string;
    bookingValue: number;
    collected: number;
    pending: number;
    collectionRate: number;
  }>> {
    const projects = await db.project.findMany({
      select: { id: true, name: true },
    });

    return Promise.all(
      projects.map(async (project) => {
        const [bookingValue, collected, pending] = await Promise.all([
          db.booking.aggregate({
            where: { projectId: project.id },
            _sum: { agreementValue: true },
          }),
          db.payment.aggregate({
            where: { booking: { projectId: project.id }, status: 'RECEIVED' },
            _sum: { amount: true },
          }),
          db.paymentSchedule.aggregate({
            where: { booking: { projectId: project.id }, status: 'PENDING' },
            _sum: { amount: true },
          }),
        ]);

        const bookingVal = bookingValue._sum.agreementValue || 0;
        const collectedVal = collected._sum.amount || 0;

        return {
          projectId: project.id,
          projectName: project.name,
          bookingValue: bookingVal,
          collected: collectedVal,
          pending: pending._sum.amount || 0,
          collectionRate: bookingVal > 0 ? (collectedVal / bookingVal) * 100 : 0,
        };
      })
    );
  }

  /**
   * Get user commission
   */
  private async getUserCommission(userId: string, filter?: ReportFilter): Promise<number> {
    const result = await db.commission.aggregate({
      where: {
        userId,
        status: 'PAID',
      },
      _sum: { amount: true },
    });

    return result._sum.amount || 0;
  }

  /**
   * Generate alerts
   */
  private async generateAlerts(projectId?: string): Promise<Array<{
    type: string;
    message: string;
    count: number;
    severity: 'low' | 'medium' | 'high';
  }>> {
    const alerts: Array<{
      type: string;
      message: string;
      count: number;
      severity: 'low' | 'medium' | 'high';
    }> = [];

    // Overdue follow-ups
    const overdueFollowUps = await db.lead.count({
      where: {
        status: { not: 'BOOKED' },
        nextFollowUp: { lt: new Date() },
      },
    });

    if (overdueFollowUps > 0) {
      alerts.push({
        type: 'follow_up',
        message: 'Overdue follow-ups',
        count: overdueFollowUps,
        severity: overdueFollowUps > 50 ? 'high' : overdueFollowUps > 20 ? 'medium' : 'low',
      });
    }

    // Expiring blocks
    const expiringBlocks = await db.propertyBlock.count({
      where: {
        releasedAt: null,
        validUntil: {
          gte: new Date(),
          lte: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      },
    });

    if (expiringBlocks > 0) {
      alerts.push({
        type: 'block_expiry',
        message: 'Blocks expiring in 24 hours',
        count: expiringBlocks,
        severity: 'high',
      });
    }

    // Pending approvals
    const pendingApprovals = await db.commission.count({
      where: { status: 'PENDING' },
    });

    if (pendingApprovals > 0) {
      alerts.push({
        type: 'approval',
        message: 'Pending commission approvals',
        count: pendingApprovals,
        severity: 'medium',
      });
    }

    return alerts;
  }

  // ============================================
  // AGING REPORT
  // ============================================

  /**
   * Get aging report
   */
  async getAgingReport(query: {
    asOfDate?: Date;
    projectId?: string;
    customerId?: string;
    includeDetails?: boolean;
  }): Promise<{
    summary: {
      totalOutstanding: number;
      totalCollected: number;
      collectionRate: number;
    };
    buckets: {
      current: { count: number; amount: number };
      days1to30: { count: number; amount: number; customers: any[] };
      days31to60: { count: number; amount: number; customers: any[] };
      days61to90: { count: number; amount: number; customers: any[] };
      days91to120: { count: number; amount: number; customers: any[] };
      days120plus: { count: number; amount: number; customers: any[] };
    };
    details?: any[];
  }> {
    const cacheKey = `aging:${JSON.stringify(query)}`;

    return cache.memoize(cacheKey, async () => {
      const asOfDate = query.asOfDate || new Date();
      const where: Record<string, unknown> = {
        dueDate: { lte: asOfDate },
        status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] },
      };

      if (query.projectId) {
        where.booking = { projectId: query.projectId };
      }
      if (query.customerId) {
        where.booking = { ...where.booking as Record<string, unknown>, customerId: query.customerId };
      }

      // Get all pending payments
      const payments = await db.payment.findMany({
        where,
        include: {
          booking: {
            include: {
              customer: { select: { id: true, name: true, phone: true, email: true } },
              property: { select: { unitNumber: true, configuration: true } },
            },
          },
        },
        orderBy: { dueDate: 'asc' },
      });

      // Calculate days overdue for each payment
      const paymentsWithAge = payments.map(p => {
        const dueDate = new Date(p.dueDate);
        const daysOverdue = Math.floor((asOfDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
        const outstandingAmount = (p.dueAmount || 0) - (p.paidAmount || 0);
        return {
          ...p,
          daysOverdue: Math.max(0, daysOverdue),
          outstandingAmount,
        };
      });

      // Aggregate into buckets
      const bucketData = {
        current: { count: 0, amount: 0, customerMap: new Map<string, AgingCustomer>() },
        days1to30: { count: 0, amount: 0, customerMap: new Map<string, AgingCustomer>() },
        days31to60: { count: 0, amount: 0, customerMap: new Map<string, AgingCustomer>() },
        days61to90: { count: 0, amount: 0, customerMap: new Map<string, AgingCustomer>() },
        days91to120: { count: 0, amount: 0, customerMap: new Map<string, AgingCustomer>() },
        days120plus: { count: 0, amount: 0, customerMap: new Map<string, AgingCustomer>() },
      };

      const details: AgingDetail[] = [];

      for (const p of paymentsWithAge) {
        const customer = p.booking?.customer;
        if (!customer) continue;

        let bucket: keyof typeof bucketData;
        if (p.daysOverdue === 0) {
          bucket = 'current';
        } else if (p.daysOverdue <= 30) {
          bucket = 'days1to30';
        } else if (p.daysOverdue <= 60) {
          bucket = 'days31to60';
        } else if (p.daysOverdue <= 90) {
          bucket = 'days61to90';
        } else if (p.daysOverdue <= 120) {
          bucket = 'days91to120';
        } else {
          bucket = 'days120plus';
        }

        bucketData[bucket].count++;
        bucketData[bucket].amount += p.outstandingAmount;

        // Aggregate by customer
        const existing = bucketData[bucket].customerMap.get(customer.id);
        if (existing) {
          existing.totalDue += p.outstandingAmount;
          existing.paymentCount++;
          if (new Date(p.dueDate) < new Date(existing.oldestDueDate)) {
            existing.oldestDueDate = p.dueDate.toISOString();
          }
        } else {
          bucketData[bucket].customerMap.set(customer.id, {
            customerId: customer.id,
            customerName: customer.name,
            phone: customer.phone || '',
            email: customer.email || '',
            totalDue: p.outstandingAmount,
            oldestDueDate: p.dueDate.toISOString(),
            paymentCount: 1,
          });
        }

        // Add to details if requested
        if (query.includeDetails) {
          details.push({
            customerId: customer.id,
            paymentId: p.id,
            paymentType: p.paymentType,
            amount: p.outstandingAmount,
            dueDate: p.dueDate.toISOString(),
            daysOverdue: p.daysOverdue,
            status: p.status as 'pending' | 'overdue' | 'partial',
            bookingId: p.bookingId,
            propertyName: p.booking?.property
              ? `${p.booking.property.configuration} - Unit ${p.booking.property.unitNumber}`
              : 'N/A',
          });
        }
      }

      // Get totals
      const [totalOutstanding, totalCollected] = await Promise.all([
        db.payment.aggregate({
          where: { status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] } },
          _sum: { outstandingAmount: true },
        }),
        db.payment.aggregate({
          where: { status: 'PAID' },
          _sum: { paidAmount: true },
        }),
      ]);

      const outstanding = totalOutstanding._sum.outstandingAmount || 0;
      const collected = totalCollected._sum.paidAmount || 0;
      const total = outstanding + collected;

      return {
        summary: {
          totalOutstanding: outstanding,
          totalCollected: collected,
          collectionRate: total > 0 ? (collected / total) * 100 : 0,
        },
        buckets: {
          current: { count: bucketData.current.count, amount: bucketData.current.amount },
          days1to30: { count: bucketData.days1to30.count, amount: bucketData.days1to30.amount, customers: Array.from(bucketData.days1to30.customerMap.values()) },
          days31to60: { count: bucketData.days31to60.count, amount: bucketData.days31to60.amount, customers: Array.from(bucketData.days31to60.customerMap.values()) },
          days61to90: { count: bucketData.days61to90.count, amount: bucketData.days61to90.amount, customers: Array.from(bucketData.days61to90.customerMap.values()) },
          days91to120: { count: bucketData.days91to120.count, amount: bucketData.days91to120.amount, customers: Array.from(bucketData.days91to120.customerMap.values()) },
          days120plus: { count: bucketData.days120plus.count, amount: bucketData.days120plus.amount, customers: Array.from(bucketData.days120plus.customerMap.values()) },
        },
        details: query.includeDetails ? details : undefined,
      };
    }, this.defaultCacheTTL);
  }

  /**
   * Get collection summary
   */
  async getCollectionSummary(query: CollectionSummaryQuery): Promise<CollectionSummary> {
    const cacheKey = `collection:${JSON.stringify(query)}`;

    return cache.memoize(cacheKey, async () => {
      const where: Record<string, unknown> = {
        dueDate: {
          gte: query.dateFrom,
          lte: query.dateTo,
        },
      };

      if (query.projectId) {
        where.booking = { projectId: query.projectId };
      }

      // Get all payments in period
      const payments = await db.payment.findMany({
        where,
        select: {
          paymentType: true,
          dueAmount: true,
          paidAmount: true,
          status: true,
          dueDate: true,
        },
      });

      // Aggregate by payment type
      const byPaymentTypeMap = new Map<string, { due: number; collected: number }>();
      let totalDue = 0;
      let totalCollected = 0;

      for (const p of payments) {
        const due = p.dueAmount || 0;
        const collected = p.status === 'PAID' ? (p.paidAmount || 0) : 0;

        totalDue += due;
        totalCollected += collected;

        const existing = byPaymentTypeMap.get(p.paymentType) || { due: 0, collected: 0 };
        existing.due += due;
        existing.collected += collected;
        byPaymentTypeMap.set(p.paymentType, existing);
      }

      const byPaymentType = Array.from(byPaymentTypeMap.entries()).map(([type, data]) => ({
        paymentType: type,
        due: data.due,
        collected: data.collected,
      }));

      // Generate trend data
      const trend: { date: string; due: number; collected: number }[] = [];
      const currentDate = new Date(query.dateFrom);
      const endDate = new Date(query.dateTo);

      while (currentDate <= endDate) {
        let periodStart: Date;
        let periodEnd: Date;
        let dateLabel: string;

        switch (query.period) {
          case 'daily':
            periodStart = new Date(currentDate);
            periodStart.setHours(0, 0, 0, 0);
            periodEnd = new Date(currentDate);
            periodEnd.setHours(23, 59, 59, 999);
            dateLabel = periodStart.toISOString().split('T')[0];
            currentDate.setDate(currentDate.getDate() + 1);
            break;
          case 'weekly':
            periodStart = new Date(currentDate);
            periodStart.setHours(0, 0, 0, 0);
            periodEnd = new Date(currentDate);
            periodEnd.setDate(periodEnd.getDate() + 6);
            periodEnd.setHours(23, 59, 59, 999);
            dateLabel = periodStart.toISOString().split('T')[0];
            currentDate.setDate(currentDate.getDate() + 7);
            break;
          case 'monthly':
            periodStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
            periodEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59);
            dateLabel = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
            currentDate.setMonth(currentDate.getMonth() + 1);
            break;
          case 'quarterly':
            const quarter = Math.floor(currentDate.getMonth() / 3);
            periodStart = new Date(currentDate.getFullYear(), quarter * 3, 1);
            periodEnd = new Date(currentDate.getFullYear(), (quarter + 1) * 3, 0, 23, 59, 59);
            dateLabel = `${currentDate.getFullYear()}-Q${quarter + 1}`;
            currentDate.setMonth(currentDate.getMonth() + 3);
            break;
          default:
            continue;
        }

        if (periodStart > endDate) break;

        const periodPayments = payments.filter(p => {
          const dueDate = new Date(p.dueDate);
          return dueDate >= periodStart && dueDate <= periodEnd;
        });

        const periodDue = periodPayments.reduce((sum, p) => sum + (p.dueAmount || 0), 0);
        const periodCollected = periodPayments
          .filter(p => p.status === 'PAID')
          .reduce((sum, p) => sum + (p.paidAmount || 0), 0);

        trend.push({ date: dateLabel, due: periodDue, collected: periodCollected });
      }

      return {
        period: query.period,
        totalDue,
        totalCollected,
        collectionRate: totalDue > 0 ? (totalCollected / totalDue) * 100 : 0,
        byPaymentType,
        trend,
      };
    }, this.defaultCacheTTL);
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const reportService = new ReportService();
