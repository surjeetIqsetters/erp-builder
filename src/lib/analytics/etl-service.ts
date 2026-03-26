/**
 * ============================================
 * ANALYTICS ETL SERVICE
 * ============================================
 * 
 * Extract, Transform, Load service for populating
 * analytics data warehouse from operational database
 * 
 * Run this script to:
 * 1. Create analytics tables
 * 2. Populate dimension tables
 * 3. Populate fact tables
 * 4. Calculate aggregations
 */

import { db } from '@/lib/db';
import fs from 'fs';
import path from 'path';

export class AnalyticsETLService {
  
  /**
   * Initialize analytics tables by running SQL schema
   */
  static async initializeTables(): Promise<void> {
    console.log('📊 Initializing analytics tables...');
    
    const schemaPath = path.join(process.cwd(), 'src/lib/analytics/sql/data-warehouse-schema.sql');
    const algorithmsPath = path.join(process.cwd(), 'src/lib/analytics/sql/algorithms.sql');
    
    try {
      // Read and execute schema
      const schemaSQL = fs.readFileSync(schemaPath, 'utf-8');
      const statements = schemaSQL.split(';').filter(s => s.trim().length > 0);
      
      for (const statement of statements) {
        try {
          await db.$executeRawUnsafe(statement);
        } catch (e: any) {
          // Ignore "already exists" errors
          if (!e.message?.includes('already exists')) {
            console.warn('Schema statement warning:', e.message?.substring(0, 100));
          }
        }
      }
      
      // Read and execute algorithm views
      const algoSQL = fs.readFileSync(algorithmsPath, 'utf-8');
      const algoStatements = algoSQL.split(';').filter(s => s.trim().length > 0);
      
      for (const statement of algoStatements) {
        try {
          await db.$executeRawUnsafe(statement);
        } catch (e: any) {
          if (!e.message?.includes('already exists')) {
            console.warn('Algorithm view warning:', e.message?.substring(0, 100));
          }
        }
      }
      
      console.log('✅ Analytics tables initialized');
    } catch (error) {
      console.error('❌ Failed to initialize tables:', error);
      throw error;
    }
  }
  
  /**
   * Populate dimension tables from operational data
   */
  static async populateDimensions(): Promise<void> {
    console.log('📊 Populating dimension tables...');
    
    // Populate dim_date (generate last 365 days + next 90 days)
    await this.populateDateDimension();
    
    // Populate dim_project
    await this.populateProjectDimension();
    
    // Populate dim_agent (sales users)
    await this.populateAgentDimension();
    
    // Populate dim_customer
    await this.populateCustomerDimension();
    
    // Populate dim_lead_source
    await this.populateLeadSourceDimension();
    
    console.log('✅ Dimension tables populated');
  }
  
  /**
   * Generate date dimension data
   */
  private static async populateDateDimension(): Promise<void> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 365);
    
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 90);
    
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                        'July', 'August', 'September', 'October', 'November', 'December'];
    
    const current = new Date(startDate);
    while (current <= endDate) {
      const dateId = parseInt(current.toISOString().slice(0, 10).replace(/-/g, ''));
      const fullDate = current.toISOString().slice(0, 10);
      const year = current.getFullYear();
      const month = current.getMonth() + 1;
      const dayOfWeek = current.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6 ? 1 : 0;
      
      // Calculate fiscal year (April-March)
      const fiscalYear = month >= 4 ? year : year - 1;
      const fiscalQuarter = Math.ceil((month < 4 ? month + 12 : month - 3) / 3);
      
      await db.$executeRawUnsafe(`
        INSERT OR IGNORE INTO dim_date 
        (date_id, full_date, year, quarter, month, month_name, week_of_year, day_of_month, day_of_week, day_name, is_weekend, fiscal_year, fiscal_quarter)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        dateId,
        fullDate,
        year,
        Math.ceil(month / 3),
        month,
        monthNames[month - 1],
        Math.ceil(current.getDate() / 7),
        current.getDate(),
        dayOfWeek,
        dayNames[dayOfWeek],
        isWeekend,
        fiscalYear,
        fiscalQuarter
      );
      
      current.setDate(current.getDate() + 1);
    }
  }
  
  /**
   * Populate project dimension
   */
  private static async populateProjectDimension(): Promise<void> {
    const projects = await db.project.findMany({
      select: {
        id: true,
        name: true,
        city: true,
        state: true,
        status: true,
        type: true,
        startDate: true,
        expectedCompletion: true,
        totalUnits: true,
        priceRangeMin: true,
        priceRangeMax: true
      }
    });
    
    for (const project of projects) {
      await db.$executeRawUnsafe(`
        INSERT OR REPLACE INTO dim_project 
        (project_id, project_name, city, state, status, project_type, launch_date, expected_completion, total_units, price_range_min, price_range_max, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        project.id,
        project.name,
        project.city,
        project.state,
        project.status,
        project.type,
        project.startDate?.toISOString().slice(0, 10),
        project.expectedCompletion?.toISOString().slice(0, 10),
        project.totalUnits || 0,
        project.priceRangeMin || 0,
        project.priceRangeMax || 0,
        1
      );
    }
  }
  
  /**
   * Populate agent dimension (sales users)
   */
  private static async populateAgentDimension(): Promise<void> {
    const agents = await db.user.findMany({
      where: {
        userRoles: {
          some: {
            role: {
              code: { in: ['SALES_MANAGER', 'TEAM_LEADER', 'SALES_EXECUTIVE', 'TELECALLER'] }
            }
          }
        }
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        userRoles: {
          select: {
            role: {
              select: {
                code: true,
                name: true
              }
            }
          }
        },
        createdAt: true
      }
    });
    
    for (const agent of agents) {
      const role = agent.userRoles[0]?.role?.code || 'SALES_EXECUTIVE';
      
      await db.$executeRawUnsafe(`
        INSERT OR REPLACE INTO dim_agent 
        (agent_id, user_id, agent_name, email, phone, role, department, hire_date, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        agent.id,
        agent.id,
        agent.name,
        agent.email,
        agent.phone,
        role,
        'SALES',
        agent.createdAt?.toISOString().slice(0, 10),
        1
      );
    }
  }
  
  /**
   * Populate customer dimension
   */
  private static async populateCustomerDimension(): Promise<void> {
    const customers = await db.customer.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        type: true,
        source: true,
        createdAt: true
      }
    });
    
    for (const customer of customers) {
      // Get booking stats
      const bookingStats = await db.booking.aggregate({
        where: { customerId: customer.id, status: { not: 'CANCELLED' } },
        _count: true,
        _sum: { totalAmount: true }
      });
      
      // Get lead count
      const leadCount = await db.lead.count({
        where: { customerId: customer.id }
      });
      
      await db.$executeRawUnsafe(`
        INSERT OR REPLACE INTO dim_customer 
        (customer_id, customer_name, email, phone, customer_type, source, first_lead_date, total_leads, total_bookings, total_bookings_value, lifetime_value, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        customer.id,
        customer.name,
        customer.email,
        customer.phone,
        customer.type || 'INDIVIDUAL',
        customer.source,
        customer.createdAt?.toISOString().slice(0, 10),
        leadCount,
        bookingStats._count || 0,
        bookingStats._sum?.totalAmount || 0,
        bookingStats._sum?.totalAmount || 0,
        1
      );
    }
  }
  
  /**
   * Populate lead source dimension
   */
  private static async populateLeadSourceDimension(): Promise<void> {
    const sources = ['WEBSITE', 'WALKIN', 'REFERENCE', 'CHANNEL_PARTNER', 'ADVERTISEMENT', 'SOCIAL_MEDIA', 'EVENT', 'TELECALLING'];
    
    for (const source of sources) {
      await db.$executeRawUnsafe(`
        INSERT OR IGNORE INTO dim_lead_source 
        (source_id, source_name, source_type, channel, is_active)
        VALUES (?, ?, ?, ?, ?)
      `,
        source,
        source.replace('_', ' '),
        source.includes('SOCIAL') || source.includes('WEBSITE') ? 'Digital' : 'Offline',
        source,
        1
      );
    }
  }
  
  /**
   * Populate fact tables from operational data
   */
  static async populateFactTables(): Promise<void> {
    console.log('📊 Populating fact tables...');
    
    await this.populateLeadEvents();
    await this.populateLeadActivities();
    await this.populateBookings();
    await this.populatePayments();
    await this.populateSiteVisits();
    
    console.log('✅ Fact tables populated');
  }
  
  /**
   * Populate lead events fact table
   */
  private static async populateLeadEvents(): Promise<void> {
    const leads = await db.lead.findMany({
      select: {
        id: true,
        status: true,
        stage: true,
        projectId: true,
        assignedToId: true,
        source: true,
        customerId: true,
        score: true,
        createdAt: true,
        updatedAt: true
      },
      take: 10000 // Limit to prevent memory issues
    });
    
    for (const lead of leads) {
      const dateId = parseInt(lead.createdAt.toISOString().slice(0, 10).replace(/-/g, ''));
      
      await db.$executeRawUnsafe(`
        INSERT OR IGNORE INTO fact_lead_event 
        (event_id, lead_id, event_type, event_date_id, event_timestamp, project_id, agent_id, source_id, customer_id, lead_score, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        `evt_${lead.id}_${lead.status}`,
        lead.id,
        lead.status,
        dateId,
        lead.createdAt.toISOString(),
        lead.projectId,
        lead.assignedToId,
        lead.source,
        lead.customerId,
        lead.score || 0,
        new Date().toISOString()
      );
    }
  }
  
  /**
   * Populate lead activities fact table
   */
  private static async populateLeadActivities(): Promise<void> {
    const activities = await db.leadActivity.findMany({
      select: {
        id: true,
        leadId: true,
        type: true,
        description: true,
        outcome: true,
        duration: true,
        performedById: true,
        createdAt: true
      },
      take: 50000
    });
    
    for (const activity of activities) {
      const dateId = parseInt(activity.createdAt.toISOString().slice(0, 10).replace(/-/g, ''));
      
      // Get lead to find project
      const lead = await db.lead.findUnique({
        where: { id: activity.leadId },
        select: { projectId: true, customerId: true }
      });
      
      await db.$executeRawUnsafe(`
        INSERT OR IGNORE INTO fact_lead_activity 
        (activity_id, lead_id, activity_type, activity_date_id, activity_timestamp, project_id, agent_id, customer_id, duration_seconds, outcome, description)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        activity.id,
        activity.leadId,
        activity.type,
        dateId,
        activity.createdAt.toISOString(),
        lead?.projectId,
        activity.performedById,
        lead?.customerId,
        activity.duration || 0,
        activity.outcome,
        activity.description
      );
    }
  }
  
  /**
   * Populate bookings fact table
   */
  private static async populateBookings(): Promise<void> {
    const bookings = await db.booking.findMany({
      select: {
        id: true,
        bookingNumber: true,
        propertyId: true,
        customerId: true,
        salesPersonId: true,
        channelPartnerId: true,
        baseAmount: true,
        plcAmount: true,
        otherCharges: true,
        gstAmount: true,
        totalAmount: true,
        bookingAmount: true,
        discountAmount: true,
        status: true,
        bookingDate: true,
        createdAt: true
      },
      take: 10000
    });
    
    for (const booking of bookings) {
      const dateId = parseInt(booking.bookingDate.toISOString().slice(0, 10).replace(/-/g, ''));
      
      // Get property details
      const property = await db.property.findUnique({
        where: { id: booking.propertyId },
        select: { projectId: true, unitNumber: true, configuration: true, type: true, floorNumber: true, area: true, totalPrice: true }
      });
      
      const pricePerSqft = property?.area && property.area > 0 
        ? (booking.totalAmount / property.area) 
        : 0;
      
      await db.$executeRawUnsafe(`
        INSERT OR IGNORE INTO fact_booking 
        (booking_id, booking_number, booking_date_id, booking_timestamp, project_id, agent_id, customer_id, property_id, unit_number, property_type, configuration, floor_number, super_area, base_amount, plc_charges, other_charges, gst_amount, total_amount, booking_amount, discount_amount, agreement_value, price_per_sqft, booking_status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        booking.id,
        booking.bookingNumber,
        dateId,
        booking.createdAt.toISOString(),
        property?.projectId,
        booking.salesPersonId,
        booking.customerId,
        booking.propertyId,
        property?.unitNumber,
        property?.type,
        property?.configuration,
        property?.floorNumber,
        property?.area,
        booking.baseAmount,
        booking.plcAmount || 0,
        booking.otherCharges || 0,
        booking.gstAmount,
        booking.totalAmount,
        booking.bookingAmount,
        booking.discountAmount || 0,
        booking.totalAmount,
        pricePerSqft,
        booking.status,
        new Date().toISOString()
      );
    }
  }
  
  /**
   * Populate payments fact table
   */
  private static async populatePayments(): Promise<void> {
    const payments = await db.payment.findMany({
      select: {
        id: true,
        paymentNumber: true,
        bookingId: true,
        paymentType: true,
        installmentNumber: true,
        dueAmount: true,
        paidAmount: true,
        outstandingAmount: true,
        dueDate: true,
        paidDate: true,
        status: true,
        paymentMethod: true,
        lateFeeAmount: true,
        createdAt: true
      },
      take: 50000
    });
    
    for (const payment of payments) {
      const dueDateId = parseInt(payment.dueDate.toISOString().slice(0, 10).replace(/-/g, ''));
      const paidDateId = payment.paidDate 
        ? parseInt(payment.paidDate.toISOString().slice(0, 10).replace(/-/g, ''))
        : null;
      
      // Calculate days overdue
      const today = new Date();
      const daysOverdue = payment.status === 'OVERDUE' 
        ? Math.floor((today.getTime() - payment.dueDate.getTime()) / (1000 * 60 * 60 * 24))
        : 0;
      
      // Get booking to find project and customer
      const booking = await db.booking.findUnique({
        where: { id: payment.bookingId },
        select: { projectId: true, customerId: true, salesPersonId: true }
      });
      
      await db.$executeRawUnsafe(`
        INSERT OR IGNORE INTO fact_payment 
        (payment_id, payment_number, due_date_id, paid_date_id, booking_id, project_id, customer_id, agent_id, payment_type, installment_number, due_amount, paid_amount, outstanding_amount, late_fee, payment_status, days_overdue, due_date, paid_date, payment_method, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        payment.id,
        payment.paymentNumber,
        dueDateId,
        paidDateId,
        payment.bookingId,
        booking?.projectId,
        booking?.customerId,
        booking?.salesPersonId,
        payment.paymentType,
        payment.installmentNumber,
        payment.dueAmount,
        payment.paidAmount || 0,
        payment.outstandingAmount || payment.dueAmount,
        payment.lateFeeAmount || 0,
        payment.status,
        daysOverdue,
        payment.dueDate.toISOString().slice(0, 10),
        payment.paidDate?.toISOString().slice(0, 10),
        payment.paymentMethod,
        new Date().toISOString()
      );
    }
  }
  
  /**
   * Populate site visits fact table
   */
  private static async populateSiteVisits(): Promise<void> {
    const visits = await db.siteVisit.findMany({
      select: {
        id: true,
        leadId: true,
        projectId: true,
        scheduledDate: true,
        actualDate: true,
        status: true,
        salesPersonId: true,
        interested: true,
        interestLevel: true,
        createdAt: true
      },
      take: 20000
    });
    
    for (const visit of visits) {
      const scheduledDateId = parseInt(visit.scheduledDate.toISOString().slice(0, 10).replace(/-/g, ''));
      const actualDateId = visit.actualDate 
        ? parseInt(visit.actualDate.toISOString().slice(0, 10).replace(/-/g, ''))
        : null;
      
      // Get lead to find customer
      const lead = await db.lead.findUnique({
        where: { id: visit.leadId },
        select: { customerId: true }
      });
      
      await db.$executeRawUnsafe(`
        INSERT OR IGNORE INTO fact_site_visit 
        (visit_id, lead_id, scheduled_date_id, actual_date_id, project_id, agent_id, customer_id, status, interested, interest_level, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        visit.id,
        visit.leadId,
        scheduledDateId,
        actualDateId,
        visit.projectId,
        visit.salesPersonId,
        lead?.customerId,
        visit.status,
        visit.interested ? 1 : 0,
        visit.interestLevel,
        new Date().toISOString()
      );
    }
  }
  
  /**
   * Run aggregations for dashboard performance
   */
  static async runAggregations(): Promise<void> {
    console.log('📊 Running aggregations...');
    
    // Daily metrics aggregation
    await this.aggregateDailyMetrics();
    
    // Sales velocity
    await this.aggregateSalesVelocity();
    
    // Agent performance
    await this.aggregateAgentPerformance();
    
    // Funnel conversion
    await this.aggregateFunnelConversion();
    
    console.log('✅ Aggregations complete');
  }
  
  /**
   * Aggregate daily metrics
   */
  private static async aggregateDailyMetrics(): Promise<void> {
    // Get last 90 days of data
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 90);
    
    const leads = await db.lead.findMany({
      where: { createdAt: { gte: startDate } },
      select: { id: true, status: true, projectId: true, createdAt: true }
    });
    
    const bookings = await db.booking.findMany({
      where: { 
        bookingDate: { gte: startDate },
        status: { not: 'CANCELLED' }
      },
      select: { id: true, totalAmount: true, projectId: true, bookingDate: true }
    });
    
    // Group by date and project
    const dailyData = new Map<string, any>();
    
    for (const lead of leads) {
      const dateId = parseInt(lead.createdAt.toISOString().slice(0, 10).replace(/-/g, ''));
      const key = `${dateId}_${lead.projectId || 'ALL'}`;
      
      if (!dailyData.has(key)) {
        dailyData.set(key, {
          dateId,
          projectId: lead.projectId || 'ALL',
          leadsNew: 0,
          leadsContacted: 0,
          leadsQualified: 0,
          leadsBooked: 0,
          bookingsCount: 0,
          bookingValue: 0
        });
      }
      
      const data = dailyData.get(key);
      data.leadsNew++;
      if (lead.status !== 'NEW') data.leadsContacted++;
      if (['QUALIFIED', 'HOT', 'WARM'].includes(lead.status)) data.leadsQualified++;
      if (lead.status === 'BOOKED') data.leadsBooked++;
    }
    
    for (const booking of bookings) {
      const dateId = parseInt(booking.bookingDate.toISOString().slice(0, 10).replace(/-/g, ''));
      const key = `${dateId}_${booking.projectId || 'ALL'}`;
      
      if (!dailyData.has(key)) {
        dailyData.set(key, {
          dateId,
          projectId: booking.projectId || 'ALL',
          leadsNew: 0,
          leadsContacted: 0,
          leadsQualified: 0,
          leadsBooked: 0,
          bookingsCount: 0,
          bookingValue: 0
        });
      }
      
      const data = dailyData.get(key);
      data.bookingsCount++;
      data.bookingValue += booking.totalAmount;
    }
    
    // Insert into aggregation table
    for (const [key, data] of dailyData) {
      await db.$executeRawUnsafe(`
        INSERT OR REPLACE INTO agg_daily_metrics 
        (date_id, project_id, metric_type, leads_new, leads_contacted, leads_qualified, leads_booked, bookings_count, booking_value, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        data.dateId,
        data.projectId,
        'summary',
        data.leadsNew,
        data.leadsContacted,
        data.leadsQualified,
        data.leadsBooked,
        data.bookingsCount,
        data.bookingValue,
        new Date().toISOString()
      );
    }
  }
  
  /**
   * Aggregate sales velocity
   */
  private static async aggregateSalesVelocity(): Promise<void> {
    // Simplified - just ensure data exists for today
    const today = new Date();
    const dateId = parseInt(today.toISOString().slice(0, 10).replace(/-/g, ''));
    
    const projects = await db.project.findMany({ select: { id: true } });
    
    for (const project of projects) {
      const todayBookings = await db.booking.count({
        where: {
          projectId: project.id,
          bookingDate: {
            gte: new Date(today.getFullYear(), today.getMonth(), today.getDate())
          },
          status: { not: 'CANCELLED' }
        }
      });
      
      const todayRevenue = await db.booking.aggregate({
        where: {
          projectId: project.id,
          bookingDate: {
            gte: new Date(today.getFullYear(), today.getMonth(), today.getDate())
          },
          status: { not: 'CANCELLED' }
        },
        _sum: { totalAmount: true }
      });
      
      await db.$executeRawUnsafe(`
        INSERT OR REPLACE INTO agg_sales_velocity 
        (date_id, project_id, units_sold_today, revenue_today, created_at)
        VALUES (?, ?, ?, ?, ?)
      `,
        dateId,
        project.id,
        todayBookings,
        todayRevenue._sum?.totalAmount || 0,
        new Date().toISOString()
      );
    }
  }
  
  /**
   * Aggregate agent performance
   */
  private static async aggregateAgentPerformance(): Promise<void> {
    // Simplified - aggregate for today
    const today = new Date();
    const dateId = parseInt(today.toISOString().slice(0, 10).replace(/-/g, ''));
    
    const agents = await db.user.findMany({
      where: {
        userRoles: {
          some: {
            role: { code: { in: ['SALES_MANAGER', 'TEAM_LEADER', 'SALES_EXECUTIVE', 'TELECALLER'] } }
          }
        }
      },
      select: { id: true }
    });
    
    for (const agent of agents) {
      const todayActivities = await db.leadActivity.count({
        where: {
          performedById: agent.id,
          createdAt: {
            gte: new Date(today.getFullYear(), today.getMonth(), today.getDate())
          }
        }
      });
      
      const todayBookings = await db.booking.count({
        where: {
          salesPersonId: agent.id,
          bookingDate: {
            gte: new Date(today.getFullYear(), today.getMonth(), today.getDate())
          },
          status: { not: 'CANCELLED' }
        }
      });
      
      const todayRevenue = await db.booking.aggregate({
        where: {
          salesPersonId: agent.id,
          bookingDate: {
            gte: new Date(today.getFullYear(), today.getMonth(), today.getDate())
          },
          status: { not: 'CANCELLED' }
        },
        _sum: { totalAmount: true }
      });
      
      await db.$executeRawUnsafe(`
        INSERT OR REPLACE INTO agg_agent_performance 
        (date_id, agent_id, calls_made, bookings_made, revenue_generated, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
        dateId,
        agent.id,
        todayActivities,
        todayBookings,
        todayRevenue._sum?.totalAmount || 0,
        new Date().toISOString()
      );
    }
  }
  
  /**
   * Aggregate funnel conversion
   */
  private static async aggregateFunnelConversion(): Promise<void> {
    // Simplified - just aggregate by project for today
    const today = new Date();
    const dateId = parseInt(today.toISOString().slice(0, 10).replace(/-/g, ''));
    
    const projects = await db.project.findMany({ select: { id: true } });
    
    for (const project of projects) {
      const stageNew = await db.lead.count({ where: { projectId: project.id, status: 'NEW' } });
      const stageContacted = await db.lead.count({ where: { projectId: project.id, status: { not: 'NEW' } } });
      const stageQualified = await db.lead.count({ where: { projectId: project.id, stage: { in: ['QUALIFIED', 'HOT', 'WARM'] } } });
      const stageBooked = await db.lead.count({ where: { projectId: project.id, status: 'BOOKED' } });
      
      const total = stageNew + stageContacted + stageQualified + stageBooked;
      
      await db.$executeRawUnsafe(`
        INSERT OR REPLACE INTO agg_funnel_conversion 
        (date_id, project_id, source_id, stage_new, stage_contacted, stage_qualified, stage_booked, overall_conversion_rate, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        dateId,
        project.id,
        'ALL',
        stageNew,
        stageContacted,
        stageQualified,
        stageBooked,
        total > 0 ? (stageBooked / total) * 100 : 0,
        new Date().toISOString()
      );
    }
  }
  
  /**
   * Run full ETL pipeline
   */
  static async runFullETL(): Promise<void> {
    console.log('🚀 Starting full ETL pipeline...');
    const startTime = Date.now();
    
    try {
      await this.initializeTables();
      await this.populateDimensions();
      await this.populateFactTables();
      await this.runAggregations();
      
      const duration = (Date.now() - startTime) / 1000;
      console.log(`✅ ETL complete in ${duration.toFixed(2)} seconds`);
    } catch (error) {
      console.error('❌ ETL failed:', error);
      throw error;
    }
  }
}

export default AnalyticsETLService;
