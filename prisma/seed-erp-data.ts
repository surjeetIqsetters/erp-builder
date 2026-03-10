// ============================================
// ERP DATA SEED - Sample Data for All Modules
// ============================================

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Seeding ERP sample data...\n');

  // Get existing users for assignments
  const users = await prisma.user.findMany({
    include: { userRoles: { include: { role: true } } }
  });
  
  const salesUsers = users.filter(u => u.userRoles.some(ur => ur.role.code === 'SALES_EXECUTIVE'));
  const financeUsers = users.filter(u => u.userRoles.some(ur => ur.role.code === 'FINANCE_MANAGER'));
  const legalUsers = users.filter(u => u.userRoles.some(ur => ur.role.code === 'LEGAL_MANAGER'));
  const partnerUsers = users.filter(u => u.userRoles.some(ur => ur.role.code === 'CHANNEL_PARTNER'));
  const vendorUsers = users.filter(u => u.userRoles.some(ur => ur.role.code === 'VENDOR'));
  const customerUsers = users.filter(u => u.userRoles.some(ur => ur.role.code === 'CUSTOMER'));

  // 1. Create Projects
  console.log('📦 Creating projects...');
  const projects = await Promise.all([
    prisma.project.upsert({
      where: { code: 'SRH' },
      update: {},
      create: {
        name: 'Sunrise Heights',
        code: 'SRH',
        description: 'Premium 3 & 4 BHK apartments in Whitefield',
        type: 'Residential',
        status: 'UNDER_CONSTRUCTION',
        reraNumber: 'PRM/KA/RERA/1251/310/PR/190912/002815',
        totalArea: 500000,
        totalUnits: 350,
        totalFloors: 15,
        startDate: new Date('2023-01-15'),
        expectedCompletion: new Date('2026-12-31'),
        location: 'Whitefield, ITPL Main Road',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '560066',
        latitude: 12.9698,
        longitude: 77.7500,
        amenities: JSON.stringify(['Swimming Pool', 'Gym', 'Clubhouse', 'Children Play Area', 'Jogging Track']),
        developerName: 'Sunrise Builders Pvt Ltd',
        priceRangeMin: 8500000,
        priceRangeMax: 18500000,
      },
    }),
    prisma.project.upsert({
      where: { code: 'GVV' },
      update: {},
      create: {
        name: 'Green Valley Villas',
        code: 'GVV',
        description: 'Luxury villas with private gardens in Sarjapur Road',
        type: 'Residential',
        status: 'LAUNCHED',
        reraNumber: 'PRM/KA/RERA/1251/310/PR/200815/003456',
        totalArea: 800000,
        totalUnits: 120,
        totalFloors: 2,
        startDate: new Date('2024-03-01'),
        expectedCompletion: new Date('2027-06-30'),
        location: 'Sarjapur Road',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '562125',
        amenities: JSON.stringify(['Private Garden', 'Clubhouse', 'Swimming Pool', 'Gym']),
        developerName: 'Green Valley Developers',
        priceRangeMin: 25000000,
        priceRangeMax: 45000000,
      },
    }),
    prisma.project.upsert({
      where: { code: 'MCH' },
      update: {},
      create: {
        name: 'Metro Commercial Hub',
        code: 'MCH',
        description: 'Premium commercial office spaces in Electronic City',
        type: 'Commercial',
        status: 'READY_TO_MOVE',
        reraNumber: 'PRM/KA/RERA/1251/310/PR/210315/004567',
        totalArea: 300000,
        totalUnits: 200,
        totalFloors: 10,
        startDate: new Date('2020-06-01'),
        expectedCompletion: new Date('2023-12-31'),
        actualCompletion: new Date('2023-11-15'),
        location: 'Electronic City Phase 2',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '560100',
        amenities: JSON.stringify(['High-speed Elevators', 'Central AC', 'Food Court', 'Conference Rooms']),
        developerName: 'Metro Developers',
        priceRangeMin: 5000000,
        priceRangeMax: 25000000,
      },
    }),
  ]);
  console.log(`   ✅ Created ${projects.length} projects\n`);

  // 2. Create Towers
  console.log('🏢 Creating towers...');
  const towers = await Promise.all([
    prisma.tower.upsert({
      where: { projectId_code: { projectId: projects[0].id, code: 'SRH-A' } },
      update: {},
      create: {
        projectId: projects[0].id,
        name: 'Tower A',
        code: 'SRH-A',
        totalFloors: 15,
        unitsPerFloor: 6,
        totalUnits: 90,
        status: 'UNDER_CONSTRUCTION',
        startDate: new Date('2023-01-15'),
        expectedCompletion: new Date('2026-06-30'),
      },
    }),
    prisma.tower.upsert({
      where: { projectId_code: { projectId: projects[0].id, code: 'SRH-B' } },
      update: {},
      create: {
        projectId: projects[0].id,
        name: 'Tower B',
        code: 'SRH-B',
        totalFloors: 15,
        unitsPerFloor: 6,
        totalUnits: 90,
        status: 'UNDER_CONSTRUCTION',
        startDate: new Date('2023-03-01'),
        expectedCompletion: new Date('2026-09-30'),
      },
    }),
  ]);
  console.log(`   ✅ Created ${towers.length} towers\n`);

  // 3. Create Properties
  console.log('🏠 Creating properties...');
  const configurations = ['2BHK', '3BHK', '3BHK Study', '4BHK'];
  const facings = ['East', 'West', 'North', 'South', 'North-East', 'South-West'];
  const basePrices: Record<string, number> = { '2BHK': 8500000, '3BHK': 12500000, '3BHK Study': 14500000, '4BHK': 18500000 };
  const areas: Record<string, number> = { '2BHK': 1200, '3BHK': 1650, '3BHK Study': 1900, '4BHK': 2400 };
  const bedrooms: Record<string, number> = { '2BHK': 2, '3BHK': 3, '3BHK Study': 3, '4BHK': 4 };

  let propertyCount = 0;
  for (let floor = 1; floor <= 10; floor++) {
    for (let unit = 1; unit <= 6; unit++) {
      const config = configurations[(floor + unit) % configurations.length];
      const facing = facings[(unit - 1) % facings.length];
      const unitNumber = `A${String(floor).padStart(2, '0')}${String(unit).padStart(2, '0')}`;
      const basePrice = basePrices[config];
      const premium = floor > 7 ? (floor - 7) * 100000 : 0;
      const totalAmount = basePrice + premium;
      const status = propertyCount < 15 ? 'BOOKED' : (propertyCount < 20 ? 'BLOCKED' : 'AVAILABLE');

      await prisma.property.upsert({
        where: { towerId_unitNumber: { towerId: towers[0].id, unitNumber } },
        update: {},
        create: {
          projectId: projects[0].id,
          towerId: towers[0].id,
          unitNumber,
          configuration: config,
          type: 'Apartment',
          status,
          area: areas[config],
          carpetArea: areas[config] * 0.7,
          builtUpArea: areas[config] * 0.85,
          superBuiltUpArea: areas[config],
          facing,
          bedrooms: bedrooms[config],
          bathrooms: bedrooms[config] + 1,
          balconies: 2,
          parkingSlots: 1,
          floorNumber: floor,
          basePrice,
          currentPrice: basePrice,
          premium,
          pricePerSqFt: Math.round(basePrice / areas[config]),
          totalAmount,
          plcCharges: facing === 'East' || facing === 'North-East' ? 150000 : 0,
          gstPercentage: 5,
          maintenanceCharges: areas[config] * 4,
          expectedDelivery: new Date('2026-06-30'),
        },
      });
      propertyCount++;
    }
  }
  console.log(`   ✅ Created ${propertyCount} properties\n`);

  // 4. Create Leads
  console.log('📋 Creating leads...');
  const leadsData = [
    { name: 'Rahul Sharma', phone: '9988776655', source: 'WEBSITE', status: 'NEW', priority: 'HIGH' },
    { name: 'Priya Menon', phone: '9988776656', source: 'WALK_IN', status: 'CONTACTED', priority: 'MEDIUM' },
    { name: 'Amit Kumar', phone: '9988776657', source: 'REFERRAL', status: 'INTERESTED', priority: 'HIGH' },
    { name: 'Sneha Patil', phone: '9988776658', source: 'CHANNEL_PARTNER', status: 'SITE_VISIT', priority: 'HIGH' },
    { name: 'Vikram Reddy', phone: '9988776659', source: 'PROPERTY_PORTAL', status: 'NEGOTIATION', priority: 'HIGH' },
    { name: 'Meera Nair', phone: '9988776660', source: 'SOCIAL_MEDIA', status: 'NEW', priority: 'LOW' },
    { name: 'Suresh Babu', phone: '9988776661', source: 'WEBSITE', status: 'CONTACTED', priority: 'MEDIUM' },
    { name: 'Kavitha Rao', phone: '9988776662', source: 'WALK_IN', status: 'SITE_VISIT', priority: 'HIGH' },
    { name: 'Deepak Singh', phone: '9988776663', source: 'REFERRAL', status: 'BOOKED', priority: 'HIGH' },
    { name: 'Anjali Verma', phone: '9988776664', source: 'EVENT', status: 'LOST', priority: 'LOW' },
    { name: 'Ravi Gupta', phone: '9988776665', source: 'COLD_CALL', status: 'INTERESTED', priority: 'MEDIUM' },
    { name: 'Lakshmi Iyer', phone: '9988776666', source: 'WEBSITE', status: 'NEW', priority: 'HIGH' },
  ];

  for (let i = 0; i < leadsData.length; i++) {
    const leadData = leadsData[i];
    await prisma.lead.create({
      data: {
        name: leadData.name,
        email: `${leadData.name.toLowerCase().replace(' ', '.')}@email.com`,
        phone: leadData.phone,
        source: leadData.source,
        status: leadData.status as any,
        stage: leadData.status === 'BOOKED' ? 'HOT' : (leadData.status === 'NEGOTIATION' ? 'HOT' : 'WARM'),
        priority: leadData.priority as any,
        budgetMin: 8000000,
        budgetMax: 20000000,
        preferredLocation: 'Whitefield',
        propertyType: '3BHK',
        projectId: projects[0].id,
        assignedToId: salesUsers[i % salesUsers.length]?.id,
        channelPartnerId: leadData.source === 'CHANNEL_PARTNER' ? partnerUsers[0]?.id : null,
        score: leadData.priority === 'HIGH' ? 80 : (leadData.priority === 'MEDIUM' ? 50 : 30),
        notes: `Lead from ${leadData.source}`,
        createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      },
    });
  }
  console.log(`   ✅ Created ${leadsData.length} leads\n`);

  // 5. Create Bookings
  console.log('📝 Creating bookings...');
  const bookedProperties = await prisma.property.findMany({ 
    where: { status: 'BOOKED' }, 
    take: 5 
  });
  
  const bookings = [];
  for (let i = 0; i < Math.min(bookedProperties.length, customerUsers.length); i++) {
    const prop = bookedProperties[i];
    const customer = customerUsers[i];
    
    const booking = await prisma.booking.create({
      data: {
        bookingNumber: `BK${String(i + 1).padStart(6, '0')}`,
        propertyId: prop.id,
        customerId: customer?.id || `guest-${i}`,
        salesPersonId: salesUsers[0]?.id,
        channelPartnerId: i === 0 ? partnerUsers[0]?.id : null,
        baseAmount: prop.basePrice,
        plcAmount: prop.plcCharges,
        otherCharges: 50000,
        gstAmount: (prop.basePrice + prop.plcCharges) * 0.05,
        totalAmount: prop.totalAmount,
        bookingAmount: prop.totalAmount * 0.1,
        bookingDate: new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000),
        paymentPlanType: 'CONSTRUCTION_LINKED',
        status: i < 3 ? 'CONFIRMED' : 'PENDING',
        notes: 'Booking created from lead conversion',
      },
    });
    bookings.push(booking);
  }
  console.log(`   ✅ Created ${bookings.length} bookings\n`);

  // 6. Create Payments
  console.log('💰 Creating payments...');
  for (const booking of bookings) {
    // Create payment schedule
    const paymentSchedule = [
      { type: 'BOOKING_AMOUNT', percentage: 10, days: 0 },
      { type: 'INSTALLMENT', percentage: 15, days: 90 },
      { type: 'INSTALLMENT', percentage: 20, days: 180 },
      { type: 'INSTALLMENT', percentage: 25, days: 270 },
      { type: 'INSTALLMENT', percentage: 20, days: 360 },
      { type: 'FINAL', percentage: 10, days: 450 },
    ];

    for (let i = 0; i < paymentSchedule.length; i++) {
      const schedule = paymentSchedule[i];
      const dueAmount = booking.totalAmount * (schedule.percentage / 100);
      const dueDate = new Date(booking.bookingDate);
      dueDate.setDate(dueDate.getDate() + schedule.days);
      
      // First installment paid
      const isPaid = i === 0;
      
      await prisma.payment.create({
        data: {
          paymentNumber: `PAY${Date.now().toString(36).toUpperCase()}${i}`,
          bookingId: booking.id,
          paymentType: schedule.type,
          installmentNumber: i + 1,
          dueAmount,
          paidAmount: isPaid ? dueAmount : 0,
          outstandingAmount: isPaid ? 0 : dueAmount,
          dueDate,
          paidDate: isPaid ? new Date() : null,
          paymentMethod: isPaid ? 'NEFT' : null,
          transactionReference: isPaid ? `TXN${Date.now()}` : null,
          status: isPaid ? 'PAID' : 'PENDING',
          receiptNumber: isPaid ? `RCP${Date.now().toString(36).toUpperCase()}` : null,
          receiptGeneratedAt: isPaid ? new Date() : null,
        },
      });
    }
  }
  console.log(`   ✅ Created payments for ${bookings.length} bookings\n`);

  // 7. Create Commissions
  console.log('💵 Creating commissions...');
  for (let i = 0; i < bookings.filter(b => b.channelPartnerId).length; i++) {
    const booking = bookings.filter(b => b.channelPartnerId)[i];
    if (booking && partnerUsers[0]) {
      const commissionBase = booking.totalAmount;
      const commissionRate = 2; // 2%
      const grossCommission = commissionBase * (commissionRate / 100);
      const tdsAmount = grossCommission * 0.1; // 10% TDS
      const netCommission = grossCommission - tdsAmount;

      await prisma.commission.create({
        data: {
          bookingId: booking.id,
          partnerId: partnerUsers[0].id,
          commissionType: 'PERCENTAGE',
          commissionRate,
          commissionBase,
          grossCommission,
          tdsAmount,
          netCommission,
          payableAmount: netCommission,
          status: i === 0 ? 'APPROVED' : 'PENDING',
          triggerMilestone: 'BOOKING',
          notes: 'Commission on booking confirmation',
        },
      });
    }
  }
  console.log(`   ✅ Created commissions\n`);

  // 8. Create Construction Phases
  console.log('🏗️ Creating construction phases...');
  const phases = [
    { name: 'Foundation', progress: 100, status: 'COMPLETED', phaseNumber: 1 },
    { name: 'Structure', progress: 75, status: 'IN_PROGRESS', phaseNumber: 2 },
    { name: 'Brickwork & Plastering', progress: 30, status: 'IN_PROGRESS', phaseNumber: 3 },
    { name: 'Flooring & Finishing', progress: 10, status: 'IN_PROGRESS', phaseNumber: 4 },
    { name: 'Amenities', progress: 0, status: 'NOT_STARTED', phaseNumber: 5 },
    { name: 'Handover', progress: 0, status: 'NOT_STARTED', phaseNumber: 6 },
  ];

  for (const phase of phases) {
    await prisma.constructionPhase.create({
      data: {
        projectId: projects[0].id,
        name: phase.name,
        description: `${phase.name} phase of construction`,
        phaseNumber: phase.phaseNumber,
        progress: phase.progress,
        status: phase.status as any,
        startDate: new Date(Date.now() - (6 - phase.phaseNumber) * 90 * 24 * 60 * 60 * 1000),
      },
    });
  }
  console.log(`   ✅ Created ${phases.length} construction phases\n`);

  // 9. Create Site Visits
  console.log('🚗 Creating site visits...');
  const leads = await prisma.lead.findMany({ take: 5 });
  for (const lead of leads) {
    await prisma.siteVisit.create({
      data: {
        leadId: lead.id,
        projectId: projects[0].id,
        scheduledDate: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000),
        status: Math.random() > 0.5 ? 'SCHEDULED' : 'COMPLETED',
        salesPersonId: salesUsers[0]?.id,
        pickupRequired: Math.random() > 0.5,
        feedback: Math.random() > 0.5 ? 'Customer showed strong interest in 3BHK units' : null,
        interested: Math.random() > 0.3,
        interestLevel: Math.random() > 0.5 ? 'HIGH' : 'MEDIUM',
      },
    });
  }
  console.log(`   ✅ Created site visits\n`);

  // 10. Create Tasks
  console.log('📌 Creating tasks...');
  const tasks = [
    { title: 'Follow up with Rahul Sharma', type: 'FOLLOW_UP', priority: 'HIGH', status: 'PENDING' },
    { title: 'Prepare quotation for Priya Menon', type: 'QUOTATION', priority: 'MEDIUM', status: 'PENDING' },
    { title: 'Schedule site visit for Amit Kumar', type: 'SITE_VISIT', priority: 'HIGH', status: 'IN_PROGRESS' },
    { title: 'Document verification for booking', type: 'DOCUMENTATION', priority: 'HIGH', status: 'PENDING' },
    { title: 'Send payment reminder to customer', type: 'PAYMENT', priority: 'MEDIUM', status: 'PENDING' },
    { title: 'Update construction progress', type: 'CONSTRUCTION', priority: 'LOW', status: 'PENDING' },
  ];

  for (const task of tasks) {
    await prisma.task.create({
      data: {
        title: task.title,
        description: `Task: ${task.title}`,
        type: task.type,
        priority: task.priority,
        status: task.status as any,
        assignedToId: salesUsers[0]?.id,
        dueDate: new Date(Date.now() + Math.random() * 14 * 24 * 60 * 60 * 1000),
      },
    });
  }
  console.log(`   ✅ Created ${tasks.length} tasks\n`);

  // 11. Create Support Tickets
  console.log('🎫 Creating support tickets...');
  const tickets = [
    { subject: 'Payment receipt not received', type: 'PAYMENT', priority: 'HIGH', status: 'OPEN' },
    { subject: 'Document upload issue', type: 'DOCUMENT', priority: 'MEDIUM', status: 'IN_PROGRESS' },
    { subject: 'Query about construction progress', type: 'GENERAL', priority: 'LOW', status: 'RESOLVED' },
  ];

  for (let i = 0; i < tickets.length; i++) {
    const ticket = tickets[i];
    await prisma.supportTicket.create({
      data: {
        ticketNumber: `TKT${String(i + 1).padStart(6, '0')}`,
        subject: ticket.subject,
        description: `Customer reported: ${ticket.subject}`,
        type: ticket.type,
        priority: ticket.priority,
        status: ticket.status,
        customerId: customerUsers[0]?.id || 'guest',
      },
    });
  }
  console.log(`   ✅ Created ${tickets.length} support tickets\n`);

  // 12. Create Notifications
  console.log('🔔 Creating notifications...');
  for (const user of users.slice(0, 5)) {
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Welcome to Real Estate ERP',
        message: 'Your account has been set up successfully. Explore the dashboard to get started.',
        type: 'INFO',
        read: false,
      },
    });
    
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'New Lead Assigned',
        message: 'A new lead has been assigned to you. Please follow up within 24 hours.',
        type: 'ACTION',
        read: false,
      },
    });
  }
  console.log(`   ✅ Created notifications\n`);

  // Summary
  console.log('═══════════════════════════════════════════════════════════');
  console.log('              🎉 ERP DATA SEED COMPLETE                    ');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
  console.log('📊 Data Created:');
  console.log(`   • ${projects.length} Projects`);
  console.log(`   • ${towers.length} Towers`);
  console.log(`   • ${propertyCount} Properties`);
  console.log(`   • ${leadsData.length} Leads`);
  console.log(`   • ${bookings.length} Bookings`);
  console.log(`   • Multiple Payments, Commissions, Tasks`);
  console.log(`   • ${phases.length} Construction Phases`);
  console.log(`   • Support Tickets & Notifications`);
  console.log('═══════════════════════════════════════════════════════════');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
