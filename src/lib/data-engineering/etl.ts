/**
 * ============================================
 * DATA ENGINEERING - ETL PIPELINE
 * ============================================
 * 
 * Enterprise-grade ETL (Extract, Transform, Load) system
 * for real estate analytics data processing.
 */

import { db } from '@/lib/db';
import { CacheService, CACHE_PREFIXES, CACHE_TTL } from '@/lib/redis';
import { QueueService } from '@/lib/queue';

// ============================================
// Types
// ============================================

export interface ETLJob {
  id: string;
  name: string;
  type: 'full' | 'incremental' | 'realtime';
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt?: Date;
  completedAt?: Date;
  recordsProcessed: number;
  recordsFailed: number;
  error?: string;
  metadata?: Record<string, unknown>;
}

export interface DataSource {
  name: string;
  type: 'database' | 'api' | 'file' | 'stream';
  connection: string;
  schema?: Record<string, string>;
}

export interface TransformRule {
  field: string;
  operation: 'map' | 'filter' | 'aggregate' | 'calculate' | 'validate';
  expression: string;
  fallback?: unknown;
}

export interface DataQualityRule {
  field: string;
  rule: 'required' | 'unique' | 'range' | 'pattern' | 'custom';
  params?: Record<string, unknown>;
  severity: 'error' | 'warning';
}

// ============================================
// Data Warehouse Models (Analytics Schema)
// ============================================

export interface FactBooking {
  id: string;
  dateKey: number; // YYYYMMDD
  bookingKey: string;
  customerKey: string;
  propertyKey: string;
  projectKey: string;
  salesPersonKey: string;
  channelPartnerKey: string | null;
  
  // Measures
  baseAmount: number;
  plcAmount: number;
  otherCharges: number;
  gstAmount: number;
  discountAmount: number;
  totalAmount: number;
  bookingAmount: number;
  area: number;
  pricePerSqFt: number;
  
  // Status
  status: string;
  paymentPlanType: string;
  
  // Timestamps
  bookingDate: Date;
  createdAt: Date;
}

export interface FactPayment {
  id: string;
  dateKey: number;
  paymentKey: string;
  bookingKey: string;
  customerKey: string;
  
  // Measures
  dueAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  lateFeeAmount: number;
  
  // Details
  paymentType: string;
  paymentMethod: string | null;
  status: string;
  installmentNumber: number | null;
  
  // Timestamps
  dueDate: Date;
  paidDate: Date | null;
  createdAt: Date;
}

export interface FactLead {
  id: string;
  dateKey: number;
  leadKey: string;
  customerKey: string | null;
  projectKey: string | null;
  propertyKey: string | null;
  assignedToKey: string | null;
  sourceKey: string;
  
  // Measures
  budgetMin: number | null;
  budgetMax: number | null;
  score: number;
  
  // Details
  status: string;
  stage: string;
  priority: string;
  source: string;
  propertyType: string | null;
  
  // Timestamps
  createdAt: Date;
  convertedAt: Date | null;
}

export interface DimDate {
  dateKey: number; // YYYYMMDD
  fullDate: Date;
  dayOfWeek: number;
  dayName: string;
  dayOfMonth: number;
  dayOfYear: number;
  weekOfYear: number;
  month: number;
  monthName: string;
  quarter: number;
  quarterName: string;
  year: number;
  isWeekend: boolean;
  isHoliday: boolean;
  fiscalYear: number;
  fiscalQuarter: number;
}

export interface DimProject {
  projectKey: string;
  projectCode: string;
  projectName: string;
  projectType: string;
  status: string;
  city: string;
  state: string;
  region: string;
  developerName: string;
  totalUnits: number;
  totalArea: number;
  priceRangeMin: number;
  priceRangeMax: number;
}

export interface DimCustomer {
  customerKey: string;
  customerCode: string;
  customerName: string;
  email: string;
  phone: string;
  customerType: string;
  city: string;
  state: string;
  kycStatus: string;
  segment: string; // High-value, Regular, New
}

// ============================================
// ETL Pipeline Class
// ============================================

export class ETLPipeline {
  private jobId: string;
  private status: ETLJob['status'] = 'pending';
  private recordsProcessed = 0;
  private recordsFailed = 0;
  private startTime?: Date;

  constructor(jobId: string) {
    this.jobId = jobId;
  }

  /**
   * Run full ETL pipeline
   */
  async runFull(): Promise<ETLJob> {
    this.status = 'running';
    this.startTime = new Date();

    try {
      // 1. Extract data from source systems
      const extractedData = await this.extractAll();

      // 2. Transform data
      const transformedData = await this.transformAll(extractedData);

      // 3. Validate data quality
      const validatedData = await this.validateAll(transformedData);

      // 4. Load into analytics tables
      await this.loadAll(validatedData);

      // 5. Update aggregations
      await this.updateAggregations();

      this.status = 'completed';
      
      return this.getJobResult();
    } catch (error) {
      this.status = 'failed';
      console.error('ETL Pipeline error:', error);
      return this.getJobResult(error instanceof Error ? error.message : 'Unknown error');
    }
  }

  /**
   * Run incremental ETL for specific date range
   */
  async runIncremental(fromDate: Date, toDate: Date): Promise<ETLJob> {
    this.status = 'running';
    this.startTime = new Date();

    try {
      // Get changes since last run
      const changes = await this.extractChanges(fromDate, toDate);
      
      // Transform changes
      const transformed = await this.transformChanges(changes);
      
      // Validate
      const validated = await this.validateAll(transform);
      
      // Load
      await this.loadChanges(validated);
      
      // Update affected aggregations
      await this.updateIncrementalAggregations(fromDate, toDate);

      this.status = 'completed';
      return this.getJobResult();
    } catch (error) {
      this.status = 'failed';
      return this.getJobResult(error instanceof Error ? error.message : 'Unknown error');
    }
  }

  /**
   * Extract all data from source systems
   */
  private async extractAll(): Promise<{
    bookings: unknown[];
    payments: unknown[];
    leads: unknown[];
    projects: unknown[];
    customers: unknown[];
    properties: unknown[];
  }> {
    const [bookings, payments, leads, projects, customers, properties] = await Promise.all([
      db.booking.findMany({
        include: {
          customer: true,
          property: { include: { project: true, tower: true } },
          project: true,
        },
      }),
      db.payment.findMany({
        include: { booking: { include: { customer: true } } },
      }),
      db.lead.findMany({
        include: { project: true, property: true },
      }),
      db.project.findMany(),
      db.customer.findMany(),
      db.property.findMany({
        include: { project: true, tower: true },
      }),
    ]);

    this.recordsProcessed += bookings.length + payments.length + leads.length;

    return { bookings, payments, leads, projects, customers, properties };
  }

  /**
   * Extract changes since last run
   */
  private async extractChanges(fromDate: Date, toDate: Date): Promise<unknown> {
    const [bookings, payments, leads] = await Promise.all([
      db.booking.findMany({
        where: {
          OR: [
            { createdAt: { gte: fromDate, lte: toDate } },
            { updatedAt: { gte: fromDate, lte: toDate } },
          ],
        },
        include: { customer: true, property: true, project: true },
      }),
      db.payment.findMany({
        where: {
          OR: [
            { createdAt: { gte: fromDate, lte: toDate } },
            { updatedAt: { gte: fromDate, lte: toDate } },
            { paidDate: { gte: fromDate, lte: toDate } },
          ],
        },
        include: { booking: { include: { customer: true } } },
      }),
      db.lead.findMany({
        where: {
          OR: [
            { createdAt: { gte: fromDate, lte: toDate } },
            { updatedAt: { gte: fromDate, lte: toDate } },
          ],
        },
        include: { project: true },
      }),
    ]);

    return { bookings, payments, leads };
  }

  /**
   * Transform all extracted data
   */
  private async transformAll(data: Awaited<ReturnType<typeof this.extractAll>>): Promise<{
    factBookings: FactBooking[];
    factPayments: FactPayment[];
    factLeads: FactLead[];
    dimDates: DimDate[];
    dimProjects: DimProject[];
    dimCustomers: DimCustomer[];
  }> {
    const dimDates = this.generateDateDimensions();
    const dimProjects = this.transformProjects(data.projects);
    const dimCustomers = this.transformCustomers(data.customers);
    const factBookings = this.transformBookings(data.bookings);
    const factPayments = this.transformPayments(data.payments);
    const factLeads = this.transformLeads(data.leads);

    return { factBookings, factPayments, factLeads, dimDates, dimProjects, dimCustomers };
  }

  /**
   * Transform changes
   */
  private async transformChanges(data: unknown): Promise<unknown> {
    // Similar to transformAll but only for changed records
    return data;
  }

  /**
   * Transform bookings to fact table
   */
  private transformBookings(bookings: unknown[]): FactBooking[] {
    return bookings.map((booking: any) => ({
      id: booking.id,
      dateKey: this.dateToKey(booking.bookingDate || booking.createdAt),
      bookingKey: booking.bookingNumber,
      customerKey: booking.customerId,
      propertyKey: booking.propertyId,
      projectKey: booking.projectId,
      salesPersonKey: booking.saleExecutiveId,
      channelPartnerKey: booking.channelPartnerId,
      baseAmount: booking.baseAmount || 0,
      plcAmount: booking.plcAmount || 0,
      otherCharges: booking.otherCharges || 0,
      gstAmount: booking.gstAmount || 0,
      discountAmount: booking.discountAmount || 0,
      totalAmount: booking.totalAmount || 0,
      bookingAmount: booking.bookingAmount || 0,
      area: booking.property?.area || 0,
      pricePerSqFt: booking.ratePerSqFt || 0,
      status: booking.status,
      paymentPlanType: booking.paymentPlanType,
      bookingDate: booking.bookingDate || booking.createdAt,
      createdAt: booking.createdAt,
    }));
  }

  /**
   * Transform payments to fact table
   */
  private transformPayments(payments: unknown[]): FactPayment[] {
    return payments.map((payment: any) => ({
      id: payment.id,
      dateKey: this.dateToKey(payment.paidDate || payment.dueDate),
      paymentKey: payment.paymentNumber,
      bookingKey: payment.bookingId,
      customerKey: payment.booking?.customerId,
      dueAmount: payment.dueAmount || 0,
      paidAmount: payment.paidAmount || 0,
      outstandingAmount: payment.outstandingAmount || 0,
      lateFeeAmount: payment.lateFeeAmount || 0,
      paymentType: payment.paymentType,
      paymentMethod: payment.paymentMethod,
      status: payment.status,
      installmentNumber: payment.installmentNumber,
      dueDate: payment.dueDate,
      paidDate: payment.paidDate,
      createdAt: payment.createdAt,
    }));
  }

  /**
   * Transform leads to fact table
   */
  private transformLeads(leads: unknown[]): FactLead[] {
    return leads.map((lead: any) => ({
      id: lead.id,
      dateKey: this.dateToKey(lead.createdAt),
      leadKey: lead.id,
      customerKey: lead.convertedToCustomerId,
      projectKey: lead.projectId,
      propertyKey: lead.propertyId,
      assignedToKey: lead.assignedToId,
      sourceKey: lead.source,
      budgetMin: lead.budgetMin,
      budgetMax: lead.budgetMax,
      score: lead.score || 0,
      status: lead.status,
      stage: lead.stage,
      priority: lead.priority,
      source: lead.source,
      propertyType: lead.propertyType,
      createdAt: lead.createdAt,
      convertedAt: lead.convertedAt,
    }));
  }

  /**
   * Transform projects to dimension table
   */
  private transformProjects(projects: unknown[]): DimProject[] {
    return projects.map((project: any) => ({
      projectKey: project.id,
      projectCode: project.code,
      projectName: project.name,
      projectType: project.type,
      status: project.status,
      city: project.city,
      state: project.state,
      region: this.getRegion(project.state),
      developerName: project.developerName,
      totalUnits: project.totalUnits,
      totalArea: project.totalArea,
      priceRangeMin: project.priceRangeMin,
      priceRangeMax: project.priceRangeMax,
    }));
  }

  /**
   * Transform customers to dimension table
   */
  private transformCustomers(customers: unknown[]): DimCustomer[] {
    return customers.map((customer: any) => ({
      customerKey: customer.id,
      customerCode: customer.customerNumber,
      customerName: `${customer.firstName || ''} ${customer.lastName || ''}`.trim(),
      email: customer.email,
      phone: customer.phone,
      customerType: customer.customerType,
      city: customer.city,
      state: customer.state,
      kycStatus: customer.kycStatus,
      segment: this.calculateCustomerSegment(customer),
    }));
  }

  /**
   * Generate date dimension for all dates
   */
  private generateDateDimensions(startDate = new Date('2020-01-01'), endDate = new Date('2030-12-31')): DimDate[] {
    const dates: DimDate[] = [];
    const current = new Date(startDate);

    while (current <= endDate) {
      const date = new Date(current);
      const dayOfWeek = date.getDay();
      const month = date.getMonth();
      const quarter = Math.floor(month / 3) + 1;

      dates.push({
        dateKey: this.dateToKey(date),
        fullDate: date,
        dayOfWeek,
        dayName: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayOfWeek],
        dayOfMonth: date.getDate(),
        dayOfYear: this.getDayOfYear(date),
        weekOfYear: this.getWeekOfYear(date),
        month: month + 1,
        monthName: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][month],
        quarter,
        quarterName: `Q${quarter}`,
        year: date.getFullYear(),
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
        isHoliday: false, // TODO: Implement holiday calendar
        fiscalYear: month >= 3 ? date.getFullYear() + 1 : date.getFullYear(), // April-March fiscal year
        fiscalQuarter: ((month + 9) % 12) / 3 + 1,
      });

      current.setDate(current.getDate() + 1);
    }

    return dates;
  }

  /**
   * Validate data quality
   */
  private async validateAll(data: unknown): Promise<unknown> {
    // Apply data quality rules
    // Log validation errors
    return data;
  }

  /**
   * Load data into analytics tables
   */
  private async loadAll(data: Awaited<ReturnType<typeof this.transformAll>>): Promise<void> {
    // In a real implementation, this would load into dedicated analytics tables
    // For now, we'll cache the transformed data in Redis for fast access
    
    await CacheService.set(
      `${CACHE_PREFIXES.ANALYTICS}fact_bookings`,
      data.factBookings,
      CACHE_TTL.VERY_LONG
    );
    
    await CacheService.set(
      `${CACHE_PREFIXES.ANALYTICS}fact_payments`,
      data.factPayments,
      CACHE_TTL.VERY_LONG
    );
    
    await CacheService.set(
      `${CACHE_PREFIXES.ANALYTICS}fact_leads`,
      data.factLeads,
      CACHE_TTL.VERY_LONG
    );
    
    await CacheService.set(
      `${CACHE_PREFIXES.ANALYTICS}dim_dates`,
      data.dimDates,
      CACHE_TTL.VERY_LONG
    );
    
    await CacheService.set(
      `${CACHE_PREFIXES.ANALYTICS}dim_projects`,
      data.dimProjects,
      CACHE_TTL.VERY_LONG
    );
    
    await CacheService.set(
      `${CACHE_PREFIXES.ANALYTICS}dim_customers`,
      data.dimCustomers,
      CACHE_TTL.VERY_LONG
    );
  }

  /**
   * Load changes into analytics tables
   */
  private async loadChanges(data: unknown): Promise<void> {
    // Upsert changed records
  }

  /**
   * Update all aggregations
   */
  private async updateAggregations(): Promise<void> {
    await Promise.all([
      this.aggregateDailyMetrics(),
      this.aggregateWeeklyMetrics(),
      this.aggregateMonthlyMetrics(),
      this.aggregateProjectMetrics(),
      this.aggregateSalesMetrics(),
      this.aggregateCustomerMetrics(),
    ]);
  }

  /**
   * Update incremental aggregations
   */
  private async updateIncrementalAggregations(fromDate: Date, toDate: Date): Promise<void> {
    // Update only affected date ranges
  }

  /**
   * Aggregate daily metrics
   */
  private async aggregateDailyMetrics(): Promise<void> {
    const today = new Date();
    const dateKey = this.dateToKey(today);

    // Get today's metrics
    const [
      newLeads,
      convertedLeads,
      newBookings,
      bookingAmount,
      paymentsReceived,
      paymentAmount,
    ] = await Promise.all([
      db.lead.count({ where: { createdAt: { gte: new Date(today.setHours(0, 0, 0, 0)) } } }),
      db.lead.count({ where: { convertedAt: { gte: new Date(today.setHours(0, 0, 0, 0)) } } }),
      db.booking.count({ where: { bookingDate: { gte: new Date(today.setHours(0, 0, 0, 0)) } } }),
      db.booking.aggregate({
        where: { bookingDate: { gte: new Date(today.setHours(0, 0, 0, 0)) } },
        _sum: { totalAmount: true },
      }),
      db.payment.count({ where: { paidDate: { gte: new Date(today.setHours(0, 0, 0, 0)) } } }),
      db.payment.aggregate({
        where: { paidDate: { gte: new Date(today.setHours(0, 0, 0, 0)) } },
        _sum: { paidAmount: true },
      }),
    ]);

    await CacheService.set(
      `${CACHE_PREFIXES.ANALYTICS}daily:${dateKey}`,
      {
        dateKey,
        newLeads,
        convertedLeads,
        newBookings,
        bookingAmount: bookingAmount._sum.totalAmount || 0,
        paymentsReceived,
        paymentAmount: paymentAmount._sum.paidAmount || 0,
      },
      CACHE_TTL.VERY_LONG
    );
  }

  /**
   * Aggregate weekly metrics
   */
  private async aggregateWeeklyMetrics(): Promise<void> {
    const now = new Date();
    const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
    const weekKey = `${weekStart.getFullYear()}W${this.getWeekOfYear(weekStart)}`;

    const [
      newLeads,
      convertedLeads,
      newBookings,
      bookingAmount,
      paymentsReceived,
      paymentAmount,
    ] = await Promise.all([
      db.lead.count({ where: { createdAt: { gte: weekStart } } }),
      db.lead.count({ where: { convertedAt: { gte: weekStart } } }),
      db.booking.count({ where: { bookingDate: { gte: weekStart } } }),
      db.booking.aggregate({
        where: { bookingDate: { gte: weekStart } },
        _sum: { totalAmount: true },
      }),
      db.payment.count({ where: { paidDate: { gte: weekStart } } }),
      db.payment.aggregate({
        where: { paidDate: { gte: weekStart } },
        _sum: { paidAmount: true },
      }),
    ]);

    await CacheService.set(
      `${CACHE_PREFIXES.ANALYTICS}weekly:${weekKey}`,
      {
        weekKey,
        weekStart,
        newLeads,
        convertedLeads,
        newBookings,
        bookingAmount: bookingAmount._sum.totalAmount || 0,
        paymentsReceived,
        paymentAmount: paymentAmount._sum.paidAmount || 0,
      },
      CACHE_TTL.VERY_LONG
    );
  }

  /**
   * Aggregate monthly metrics
   */
  private async aggregateMonthlyMetrics(): Promise<void> {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthKey = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;

    const [
      newLeads,
      convertedLeads,
      newBookings,
      bookingAmount,
      paymentsReceived,
      paymentAmount,
      overduePayments,
      overdueAmount,
    ] = await Promise.all([
      db.lead.count({ where: { createdAt: { gte: monthStart } } }),
      db.lead.count({ where: { convertedAt: { gte: monthStart } } }),
      db.booking.count({ where: { bookingDate: { gte: monthStart } } }),
      db.booking.aggregate({
        where: { bookingDate: { gte: monthStart } },
        _sum: { totalAmount: true },
      }),
      db.payment.count({ where: { paidDate: { gte: monthStart } } }),
      db.payment.aggregate({
        where: { paidDate: { gte: monthStart } },
        _sum: { paidAmount: true },
      }),
      db.payment.count({ where: { status: 'OVERDUE' } }),
      db.payment.aggregate({
        where: { status: 'OVERDUE' },
        _sum: { outstandingAmount: true },
      }),
    ]);

    await CacheService.set(
      `${CACHE_PREFIXES.ANALYTICS}monthly:${monthKey}`,
      {
        monthKey,
        monthStart,
        newLeads,
        convertedLeads,
        conversionRate: newLeads > 0 ? (convertedLeads / newLeads) * 100 : 0,
        newBookings,
        bookingAmount: bookingAmount._sum.totalAmount || 0,
        paymentsReceived,
        paymentAmount: paymentAmount._sum.paidAmount || 0,
        overduePayments,
        overdueAmount: overdueAmount._sum.outstandingAmount || 0,
      },
      CACHE_TTL.VERY_LONG
    );
  }

  /**
   * Aggregate project metrics
   */
  private async aggregateProjectMetrics(): Promise<void> {
    const projects = await db.project.findMany({
      include: {
        _count: { select: { properties: true, bookings: true, leads: true } },
        properties: { select: { status: true } },
      },
    });

    const projectMetrics = projects.map((project) => {
      const properties = project.properties || [];
      return {
        projectId: project.id,
        projectCode: project.code,
        projectName: project.name,
        totalUnits: project.totalUnits,
        totalProperties: properties.length,
        available: properties.filter((p) => p.status === 'AVAILABLE').length,
        booked: properties.filter((p) => p.status === 'BOOKED').length,
        sold: properties.filter((p) => p.status === 'SOLD').length,
        blocked: properties.filter((p) => p.status === 'BLOCKED').length,
        bookingRate: properties.length > 0
          ? (properties.filter((p) => p.status === 'BOOKED' || p.status === 'SOLD').length / properties.length) * 100
          : 0,
        totalBookings: project._count.bookings,
        totalLeads: project._count.leads,
      };
    });

    await CacheService.set(
      `${CACHE_PREFIXES.ANALYTICS}projects`,
      projectMetrics,
      CACHE_TTL.LONG
    );
  }

  /**
   * Aggregate sales team metrics
   */
  private async aggregateSalesMetrics(): Promise<void> {
    // Get all sales executives
    const salesUsers = await db.user.findMany({
      where: {
        userRoles: {
          some: {
            role: { code: { in: ['SALES_EXECUTIVE', 'SALES_MANAGER'] } },
          },
        },
      },
      include: {
        _count: { select: { leads: true } },
      },
    });

    const salesMetrics = await Promise.all(
      salesUsers.map(async (user) => {
        const [bookings, payments, conversions] = await Promise.all([
          db.booking.count({ where: { saleExecutiveId: user.id } }),
          db.payment.aggregate({
            where: { booking: { saleExecutiveId: user.id }, status: 'PAID' },
            _sum: { paidAmount: true },
          }),
          db.lead.count({ where: { assignedToId: user.id, status: 'CONVERTED' } }),
        ]);

        return {
          userId: user.id,
          userName: user.name,
          userEmail: user.email,
          totalLeads: user._count.leads,
          conversions,
          conversionRate: user._count.leads > 0 ? (conversions / user._count.leads) * 100 : 0,
          totalBookings: bookings,
          totalPayments: payments._sum.paidAmount || 0,
        };
      })
    );

    await CacheService.set(
      `${CACHE_PREFIXES.ANALYTICS}sales_team`,
      salesMetrics,
      CACHE_TTL.LONG
    );
  }

  /**
   * Aggregate customer metrics
   */
  private async aggregateCustomerMetrics(): Promise<void> {
    const [
      totalCustomers,
      activeCustomers,
      kycVerified,
      byType,
      bySegment,
    ] = await Promise.all([
      db.customer.count(),
      db.customer.count({ where: { bookings: { some: { status: 'CONFIRMED' } } } }),
      db.customer.count({ where: { kycStatus: 'VERIFIED' } }),
      db.customer.groupBy({
        by: ['customerType'],
        _count: true,
      }),
      db.booking.groupBy({
        by: ['customerId'],
        _sum: { totalAmount: true },
        orderBy: { _sum: { totalAmount: 'desc' } },
        take: 10,
      }),
    ]);

    await CacheService.set(
      `${CACHE_PREFIXES.ANALYTICS}customers`,
      {
        totalCustomers,
        activeCustomers,
        kycVerified,
        kycRate: totalCustomers > 0 ? (kycVerified / totalCustomers) * 100 : 0,
        byType: byType.map((t) => ({ type: t.customerType, count: t._count })),
        topCustomers: bySegment,
      },
      CACHE_TTL.LONG
    );
  }

  /**
   * Get job result
   */
  private getJobResult(error?: string): ETLJob {
    return {
      id: this.jobId,
      name: 'Full ETL Pipeline',
      type: 'full',
      status: this.status,
      startedAt: this.startTime,
      completedAt: this.status === 'completed' || this.status === 'failed' ? new Date() : undefined,
      recordsProcessed: this.recordsProcessed,
      recordsFailed: this.recordsFailed,
      error,
    };
  }

  // ============================================
  // Utility Methods
  // ============================================

  private dateToKey(date: Date): number {
    if (!date) return 0;
    const d = new Date(date);
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  private getDayOfYear(date: Date): number {
    const start = new Date(date.getFullYear(), 0, 0);
    const diff = date.getTime() - start.getTime();
    const oneDay = 1000 * 60 * 60 * 24;
    return Math.floor(diff / oneDay);
  }

  private getWeekOfYear(date: Date): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  }

  private getRegion(state: string): string {
    const regions: Record<string, string> = {
      'Maharashtra': 'West',
      'Gujarat': 'West',
      'Rajasthan': 'West',
      'Goa': 'West',
      'Karnataka': 'South',
      'Tamil Nadu': 'South',
      'Kerala': 'South',
      'Andhra Pradesh': 'South',
      'Telangana': 'South',
      'Delhi': 'North',
      'Haryana': 'North',
      'Punjab': 'North',
      'Uttar Pradesh': 'North',
      'Uttarakhand': 'North',
      'West Bengal': 'East',
      'Odisha': 'East',
      'Bihar': 'East',
      'Jharkhand': 'East',
      'Madhya Pradesh': 'Central',
      'Chhattisgarh': 'Central',
    };
    return regions[state] || 'Other';
  }

  private calculateCustomerSegment(customer: any): string {
    const totalBookings = customer._count?.bookings || 0;
    const totalAmount = customer.bookings?.reduce((sum: number, b: any) => sum + (b.totalAmount || 0), 0) || 0;

    if (totalAmount > 10000000 || totalBookings > 3) return 'Premium';
    if (totalAmount > 5000000 || totalBookings > 1) return 'High-Value';
    if (totalBookings > 0) return 'Regular';
    return 'New';
  }
}

// ============================================
// ETL Service
// ============================================

export class ETLService {
  /**
   * Run full ETL pipeline
   */
  static async runFullPipeline(): Promise<ETLJob> {
    const jobId = `etl_${Date.now()}`;
    const pipeline = new ETLPipeline(jobId);
    
    // Queue the job
    await QueueService.runAnalytics({ type: 'full', date: new Date().toISOString() });
    
    return pipeline.runFull();
  }

  /**
   * Run incremental ETL
   */
  static async runIncrementalPipeline(fromDate: Date, toDate: Date): Promise<ETLJob> {
    const jobId = `etl_inc_${Date.now()}`;
    const pipeline = new ETLPipeline(jobId);
    return pipeline.runIncremental(fromDate, toDate);
  }

  /**
   * Schedule daily ETL
   */
  static scheduleDailyETL(): void {
    // In production, use a cron job or similar
    setInterval(async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      await this.runIncrementalPipeline(yesterday, new Date());
    }, 24 * 60 * 60 * 1000); // Every 24 hours
  }
}

export default ETLPipeline;
