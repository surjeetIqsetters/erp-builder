/**
 * Analytics ETL Script - Using Prisma Models
 * 
 * Usage: npx tsx scripts/init-analytics.ts
 */

import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function main() {
  console.log('🚀 Initializing Analytics Data Warehouse...\n');
  
  // 1. Populate date dimension
  console.log('📅 Populating date dimension...');
  await populateDateDimension();
  
  // 2. Populate project dimension  
  console.log('🏢 Populating project dimension...');
  await populateProjectDimension();
  
  // 3. Populate customer dimension
  console.log('👥 Populating customer dimension...');
  await populateCustomerDimension();
  
  // 4. Populate lead events
  console.log('📝 Populating lead events...');
  await populateLeadEvents();
  
  // 5. Populate bookings
  console.log('📦 Populating bookings...');
  await populateBookings();
  
  // 6. Populate payments
  console.log('💰 Populating payments...');
  await populatePayments();
  
  // 7. Run daily aggregations
  console.log('📈 Running daily aggregations...');
  await runDailyAggregations();
  
  // Show summary
  await showSummary();
  
  console.log('\n✅ Analytics data warehouse initialized successfully!');
}

async function populateDateDimension() {
  const startDate = new Date();
  startDate.setFullYear(startDate.getFullYear() - 1);
  
  const endDate = new Date();
  endDate.setFullYear(endDate.getFullYear() + 1);
  
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                      'July', 'August', 'September', 'October', 'November', 'December'];
  
  const current = new Date(startDate);
  let count = 0;
  
  while (current <= endDate) {
    const dateId = parseInt(current.toISOString().slice(0, 10).replace(/-/g, ''));
    const fullDate = new Date(current);
    const year = current.getFullYear();
    const month = current.getMonth() + 1;
    const dayOfWeek = current.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const fiscalYear = month >= 4 ? year : year - 1;
    const fiscalQuarter = Math.ceil((month < 4 ? month + 12 : month - 3) / 3);
    
    try {
      await db.analyticsDate.upsert({
        where: { dateId },
        update: {},
        create: {
          dateId,
          fullDate,
          year,
          quarter: Math.ceil(month / 3),
          month,
          monthName: monthNames[month - 1],
          weekOfYear: Math.ceil(current.getDate() / 7),
          dayOfMonth: current.getDate(),
          dayOfWeek,
          dayName: dayNames[dayOfWeek],
          isWeekend,
          isHoliday: false,
          fiscalYear,
          fiscalQuarter
        }
      });
      count++;
    } catch (e) {
      // Skip on error
    }
    
    current.setDate(current.getDate() + 1);
  }
  
  console.log(`  ✅ Created ${count} date records`);
}

async function populateProjectDimension() {
  const projects = await db.project.findMany();
  let count = 0;
  
  for (const project of projects) {
    try {
      await db.analyticsProject.upsert({
        where: { projectId: project.id },
        update: {
          projectName: project.name,
          city: project.city,
          state: project.state,
          status: project.status,
          projectType: project.type,
          launchDate: project.launchDate,
          expectedCompletion: project.expectedCompletion,
          totalUnits: project.totalUnits || 0,
          priceRangeMin: project.priceRangeMin || 0,
          priceRangeMax: project.priceRangeMax || 0
        },
        create: {
          projectId: project.id,
          projectName: project.name,
          city: project.city,
          state: project.state,
          status: project.status,
          projectType: project.type,
          launchDate: project.launchDate,
          expectedCompletion: project.expectedCompletion,
          totalUnits: project.totalUnits || 0,
          priceRangeMin: project.priceRangeMin || 0,
          priceRangeMax: project.priceRangeMax || 0
        }
      });
      count++;
    } catch (e) {
      console.warn(`  ⚠️ Skipped project: ${project.name}`);
    }
  }
  
  console.log(`  ✅ Created ${count} project records`);
}

async function populateCustomerDimension() {
  const customers = await db.customer.findMany({
    include: {
      bookings: { where: { status: { not: 'CANCELLED' } } }
    }
  });
  let count = 0;
  
  for (const customer of customers) {
    const totalBookings = customer.bookings.length;
    const totalBookingsValue = customer.bookings.reduce((sum, b) => sum + b.totalAmount, 0);
    const leadCount = await db.lead.count({ where: { customerId: customer.id } });
    
    try {
      await db.analyticsCustomer.upsert({
        where: { customerId: customer.id },
        update: {
          customerName: customer.name,
          email: customer.email,
          phone: customer.phone,
          customerType: customer.type || 'INDIVIDUAL',
          source: customer.source,
          firstLeadDate: customer.createdAt,
          totalLeads: leadCount,
          totalBookings,
          totalBookingsValue,
          lifetimeValue: totalBookingsValue
        },
        create: {
          customerId: customer.id,
          customerName: customer.name,
          email: customer.email,
          phone: customer.phone,
          customerType: customer.type || 'INDIVIDUAL',
          source: customer.source,
          firstLeadDate: customer.createdAt,
          totalLeads: leadCount,
          totalBookings,
          totalBookingsValue,
          lifetimeValue: totalBookingsValue
        }
      });
      count++;
    } catch (e) {
      // Skip on error
    }
  }
  
  console.log(`  ✅ Created ${count} customer records`);
}

async function populateLeadEvents() {
  const leads = await db.lead.findMany({
    take: 5000,
    orderBy: { createdAt: 'asc' }
  });
  let count = 0;
  
  for (const lead of leads) {
    const dateId = parseInt(lead.createdAt.toISOString().slice(0, 10).replace(/-/g, ''));
    
    try {
      await db.analyticsLeadEvent.upsert({
        where: { id: `evt_${lead.id}` },
        update: {},
        create: {
          id: `evt_${lead.id}`,
          leadId: lead.id,
          eventType: lead.status,
          eventDateId: dateId,
          eventTimestamp: lead.createdAt,
          projectId: lead.projectId,
          agentId: lead.assignedToId,
          customerId: lead.customerId,
          source: lead.source,
          leadScore: lead.score || 0,
          previousStage: 'NEW',
          newStage: lead.stage
        }
      });
      count++;
    } catch (e) {
      // Skip on error
    }
  }
  
  console.log(`  ✅ Created ${count} lead event records`);
}

async function populateBookings() {
  const bookings = await db.booking.findMany({
    where: { status: { not: 'CANCELLED' } },
    include: { property: true },
    take: 5000
  });
  let count = 0;
  
  for (const booking of bookings) {
    const dateId = parseInt(booking.bookingDate.toISOString().slice(0, 10).replace(/-/g, ''));
    const pricePerSqft = booking.property?.area 
      ? booking.totalAmount / booking.property.area 
      : 0;
    
    try {
      await db.analyticsBooking.upsert({
        where: { bookingId: booking.id },
        update: {},
        create: {
          bookingId: booking.id,
          bookingNumber: booking.bookingNumber,
          bookingDateId: dateId,
          bookingTimestamp: booking.bookingDate,
          projectId: booking.property?.projectId || '',
          agentId: booking.salesPersonId,
          customerId: booking.customerId,
          propertyId: booking.propertyId,
          unitNumber: booking.property?.unitNumber,
          propertyType: booking.property?.type,
          configuration: booking.property?.configuration,
          baseAmount: booking.baseAmount,
          plcCharges: booking.plcAmount || 0,
          otherCharges: booking.otherCharges || 0,
          gstAmount: booking.gstAmount,
          totalAmount: booking.totalAmount,
          bookingAmount: booking.bookingAmount,
          discountAmount: booking.discountAmount || 0,
          pricePerSqft,
          bookingStatus: booking.status
        }
      });
      count++;
    } catch (e) {
      // Skip on error
    }
  }
  
  console.log(`  ✅ Created ${count} booking records`);
}

async function populatePayments() {
  const payments = await db.payment.findMany({
    take: 10000,
    orderBy: { dueDate: 'asc' }
  });
  let count = 0;
  
  for (const payment of payments) {
    const dueDateId = parseInt(payment.dueDate.toISOString().slice(0, 10).replace(/-/g, ''));
    const paidDateId = payment.paidDate 
      ? parseInt(payment.paidDate.toISOString().slice(0, 10).replace(/-/g, ''))
      : null;
    
    // Calculate days overdue
    const today = new Date();
    const daysOverdue = payment.status === 'OVERDUE' || payment.status === 'PENDING'
      ? Math.max(0, Math.floor((today.getTime() - payment.dueDate.getTime()) / (1000 * 60 * 60 * 24)))
      : 0;
    
    try {
      await db.analyticsPayment.upsert({
        where: { paymentId: payment.id },
        update: {},
        create: {
          paymentId: payment.id,
          paymentNumber: payment.paymentNumber,
          dueDateId,
          paidDateId: paidDateId || undefined,
          bookingId: payment.bookingId,
          projectId: '',  // Will be filled from booking
          customerId: '', // Will be filled from booking
          paymentType: payment.paymentType,
          installmentNumber: payment.installmentNumber,
          dueAmount: payment.dueAmount,
          paidAmount: payment.paidAmount || 0,
          outstandingAmount: payment.outstandingAmount || payment.dueAmount,
          lateFee: payment.lateFeeAmount || 0,
          paymentStatus: payment.status,
          daysOverdue,
          dueDate: payment.dueDate,
          paidDate: payment.paidDate,
          paymentMethod: payment.paymentMethod
        }
      });
      count++;
    } catch (e) {
      // Skip on error
    }
  }
  
  console.log(`  ✅ Created ${count} payment records`);
}

async function runDailyAggregations() {
  const today = new Date();
  const dateId = parseInt(today.toISOString().slice(0, 10).replace(/-/g, ''));
  
  // Get all projects
  const projects = await db.project.findMany({ select: { id: true, name: true } });
  
  // Aggregate for ALL projects
  await aggregateForProject(null, 'ALL', dateId);
  
  // Aggregate per project
  for (const project of projects) {
    await aggregateForProject(project.id, project.id, dateId);
  }
  
  console.log(`  ✅ Created daily aggregations for ${projects.length + 1} scopes`);
}

async function aggregateForProject(projectId: string | null, scope: string, dateId: number) {
  // Get today's leads
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);
  
  const leadWhere = projectId 
    ? { projectId, createdAt: { gte: todayStart, lte: todayEnd } }
    : { createdAt: { gte: todayStart, lte: todayEnd } };
  
  const bookingWhere = projectId
    ? { property: { projectId }, bookingDate: { gte: todayStart, lte: todayEnd }, status: { not: 'CANCELLED' } }
    : { bookingDate: { gte: todayStart, lte: todayEnd }, status: { not: 'CANCELLED' } };
  
  const leadsToday = await db.lead.count({ where: leadWhere });
  const bookingsToday = await db.booking.count({ where: bookingWhere });
  
  const bookings = await db.booking.findMany({
    where: bookingWhere,
    select: { totalAmount: true }
  });
  const revenueToday = bookings.reduce((sum, b) => sum + b.totalAmount, 0);
  
  // Get leads by status for funnel
  const allLeads = await db.lead.findMany({
    where: projectId ? { projectId } : {},
    select: { status: true }
  });
  
  try {
    await db.analyticsDailyMetric.upsert({
      where: {
        dateId_projectId_metricType: {
          dateId,
          projectId: scope,
          metricType: 'summary'
        }
      },
      update: {
        leadsNew: leadsToday,
        leadsContacted: allLeads.filter(l => l.status !== 'NEW').length,
        leadsQualified: allLeads.filter(l => ['QUALIFIED', 'HOT', 'WARM'].includes(l.status)).length,
        leadsBooked: allLeads.filter(l => l.status === 'BOOKED').length,
        bookingsCount: bookingsToday,
        bookingValue: revenueToday,
        revenueCollected: revenueToday,
        updatedAt: new Date()
      },
      create: {
        dateId,
        projectId: scope,
        metricType: 'summary',
        leadsNew: leadsToday,
        leadsContacted: allLeads.filter(l => l.status !== 'NEW').length,
        leadsQualified: allLeads.filter(l => ['QUALIFIED', 'HOT', 'WARM'].includes(l.status)).length,
        leadsBooked: allLeads.filter(l => l.status === 'BOOKED').length,
        bookingsCount: bookingsToday,
        bookingValue: revenueToday,
        revenueCollected: revenueToday
      }
    });
  } catch (e) {
    console.warn(`  ⚠️ Failed to aggregate for ${scope}`);
  }
}

async function showSummary() {
  console.log('\n📊 Analytics Data Warehouse Summary:');
  console.log('═'.repeat(50));
  
  const dateCount = await db.analyticsDate.count();
  const projectCount = await db.analyticsProject.count();
  const customerCount = await db.analyticsCustomer.count();
  const leadEventCount = await db.analyticsLeadEvent.count();
  const bookingCount = await db.analyticsBooking.count();
  const paymentCount = await db.analyticsPayment.count();
  const metricCount = await db.analyticsDailyMetric.count();
  
  console.log(`  📅 Date Dimension:     ${dateCount.toLocaleString()} records`);
  console.log(`  🏢 Project Dimension:  ${projectCount.toLocaleString()} records`);
  console.log(`  👥 Customer Dimension: ${customerCount.toLocaleString()} records`);
  console.log(`  📝 Lead Events:        ${leadEventCount.toLocaleString()} records`);
  console.log(`  📦 Bookings:           ${bookingCount.toLocaleString()} records`);
  console.log(`  💰 Payments:           ${paymentCount.toLocaleString()} records`);
  console.log(`  📈 Daily Metrics:      ${metricCount.toLocaleString()} records`);
  console.log('═'.repeat(50));
  console.log(`  Total Records:         ${(dateCount + projectCount + customerCount + leadEventCount + bookingCount + paymentCount + metricCount).toLocaleString()}`);
}

main()
  .then(async () => {
    await db.$disconnect();
    process.exit(0);
  })
  .catch(async (e) => {
    console.error('❌ Error:', e);
    await db.$disconnect();
    process.exit(1);
  });
