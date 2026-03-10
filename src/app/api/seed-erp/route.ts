import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hash } from 'bcryptjs';

// Comprehensive seed for Real Estate ERP
export async function GET() {
  try {
    // Check if roles exist
    const existingRoles = await db.role.findMany();
    
    if (existingRoles.length === 0) {
      // Create Roles
      await db.role.createMany({
        data: [
          { code: 'PLATFORM_OWNER', name: 'Platform Owner', type: 'INTERNAL', level: 1, isSystem: true },
          { code: 'SUPER_ADMIN', name: 'Super Admin', type: 'INTERNAL', level: 2, isSystem: true },
          { code: 'SALES_EXECUTIVE', name: 'Sales Executive', type: 'INTERNAL', level: 5 },
          { code: 'SALES_MANAGER', name: 'Sales Manager', type: 'INTERNAL', level: 4 },
          { code: 'TEAM_LEADER', name: 'Team Leader', type: 'INTERNAL', level: 5 },
          { code: 'FINANCE_MANAGER', name: 'Finance Manager', type: 'INTERNAL', level: 3 },
          { code: 'LEGAL_MANAGER', name: 'Legal Manager', type: 'INTERNAL', level: 3 },
          { code: 'CUSTOMER', name: 'Customer', type: 'CUSTOMER', level: 10 },
          { code: 'CHANNEL_PARTNER', name: 'Channel Partner', type: 'EXTERNAL', level: 8 },
          { code: 'VENDOR', name: 'Vendor', type: 'EXTERNAL', level: 9 },
        ]
      });
    }

    // Check if users already exist
    const existingUsers = await db.user.findMany();
    
    if (existingUsers.length > 0) {
      return NextResponse.json({ 
        message: 'Database already seeded',
        users: existingUsers.length 
      });
    }

    const passwordHash = await hash('password123', 10);

    // Create Users
    const superAdmin = await db.user.create({
      data: {
        email: 'admin@realestateserp.com',
        passwordHash,
        name: 'Admin User',
        phone: '9876543210',
        isActive: true,
        emailVerified: new Date(),
      },
    });

    const salesManager = await db.user.create({
      data: {
        email: 'sales.manager@realestateserp.com',
        passwordHash,
        name: 'Priya Sharma',
        phone: '9876543212',
        isActive: true,
        emailVerified: new Date(),
      },
    });

    const salesExecutive1 = await db.user.create({
      data: {
        email: 'sales.exec1@realestateserp.com',
        passwordHash,
        name: 'Sneha Reddy',
        phone: '9876543214',
        isActive: true,
        emailVerified: new Date(),
      },
    });

    const salesExecutive2 = await db.user.create({
      data: {
        email: 'sales.exec2@realestateserp.com',
        passwordHash,
        name: 'Vikram Singh',
        phone: '9876543215',
        isActive: true,
        emailVerified: new Date(),
      },
    });

    const financeManager = await db.user.create({
      data: {
        email: 'finance.manager@realestateserp.com',
        passwordHash,
        name: 'Meera Joshi',
        phone: '9876543216',
        isActive: true,
        emailVerified: new Date(),
      },
    });

    const legalManager = await db.user.create({
      data: {
        email: 'legal.manager@realestateserp.com',
        passwordHash,
        name: 'Arun Kumar',
        phone: '9876543217',
        isActive: true,
        emailVerified: new Date(),
      },
    });

    // Channel Partner User
    const cpUser = await db.user.create({
      data: {
        email: 'partner@propertyking.com',
        passwordHash,
        name: 'Property King',
        phone: '9876543220',
        isActive: true,
        emailVerified: new Date(),
      },
    });

    // Customer Users
    const customer1 = await db.user.create({
      data: {
        email: 'rahul.sharma@email.com',
        passwordHash,
        name: 'Rahul Sharma',
        phone: '9988776655',
        isActive: true,
      },
    });

    const customer2 = await db.user.create({
      data: {
        email: 'priya.menon@email.com',
        passwordHash,
        name: 'Priya Menon',
        phone: '9988776656',
        isActive: true,
      },
    });

    // Get roles and assign to users
    const roles = await db.role.findMany();
    const getRoleId = (code: string) => roles.find(r => r.code === code)?.id;

    // Assign roles to users
    await db.userRole.createMany({
      data: [
        { userId: superAdmin.id, roleId: getRoleId('SUPER_ADMIN')!, isPrimary: true },
        { userId: salesManager.id, roleId: getRoleId('SALES_MANAGER')!, isPrimary: true },
        { userId: salesExecutive1.id, roleId: getRoleId('SALES_EXECUTIVE')!, isPrimary: true },
        { userId: salesExecutive2.id, roleId: getRoleId('SALES_EXECUTIVE')!, isPrimary: true },
        { userId: financeManager.id, roleId: getRoleId('FINANCE_MANAGER')!, isPrimary: true },
        { userId: legalManager.id, roleId: getRoleId('LEGAL_MANAGER')!, isPrimary: true },
        { userId: cpUser.id, roleId: getRoleId('CHANNEL_PARTNER')!, isPrimary: true },
        { userId: customer1.id, roleId: getRoleId('CUSTOMER')!, isPrimary: true },
        { userId: customer2.id, roleId: getRoleId('CUSTOMER')!, isPrimary: true },
      ]
    });

    // Create Employee Profiles
    await db.employeeProfile.createMany({
      data: [
        { userId: superAdmin.id, employeeId: 'EMP001', department: 'Administration', designation: 'Super Administrator' },
        { userId: salesManager.id, employeeId: 'EMP002', department: 'Sales', designation: 'Sales Manager' },
        { userId: salesExecutive1.id, employeeId: 'EMP003', department: 'Sales', designation: 'Sales Executive', reportingManagerId: salesManager.id },
        { userId: salesExecutive2.id, employeeId: 'EMP004', department: 'Sales', designation: 'Sales Executive', reportingManagerId: salesManager.id },
        { userId: financeManager.id, employeeId: 'EMP005', department: 'Finance', designation: 'Finance Manager' },
        { userId: legalManager.id, employeeId: 'EMP006', department: 'Legal', designation: 'Legal Manager' },
      ]
    });

    // Create Channel Partner Profile
    await db.channelPartnerProfile.create({
      data: {
        userId: cpUser.id,
        partnerCode: 'CP001',
        partnerType: 'Firm',
        agencyName: 'Property King Realtors',
        reraRegistration: 'RERA/KA/2023/001',
        gstNumber: '29AABCU9603R1ZM',
        panNumber: 'AABCU9603R',
        status: 'ACTIVE',
        totalLeads: 45,
        convertedLeads: 12,
        totalBookings: 8,
        totalCommission: 1250000,
      }
    });

    // Create Customer Profiles
    await db.customerProfile.createMany({
      data: [
        { userId: customer1.id, customerType: 'Individual', customerNumber: 'CUS001', kycStatus: 'PENDING' },
        { userId: customer2.id, customerType: 'Individual', customerNumber: 'CUS002', kycStatus: 'PENDING' },
      ]
    });

    // Create Projects
    const project1 = await db.project.create({
      data: {
        name: 'Sunrise Heights',
        code: 'SRH',
        description: 'Premium 3 & 4 BHK apartments in Whitefield with modern amenities.',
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
        developerName: 'Sunrise Builders Pvt Ltd',
        priceRangeMin: 8500000,
        priceRangeMax: 18500000,
      },
    });

    const project2 = await db.project.create({
      data: {
        name: 'Green Valley Villas',
        code: 'GVV',
        description: 'Luxury villas with private gardens in Sarjapur Road.',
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
        developerName: 'Green Valley Developers',
        priceRangeMin: 25000000,
        priceRangeMax: 45000000,
      },
    });

    const project3 = await db.project.create({
      data: {
        name: 'Metro Commercial Hub',
        code: 'MCH',
        description: 'Premium commercial office spaces in Electronic City.',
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
        developerName: 'Metro Developers',
        priceRangeMin: 5000000,
        priceRangeMax: 25000000,
      },
    });

    // Create Towers for Project 1
    const tower1 = await db.tower.create({
      data: {
        projectId: project1.id,
        name: 'Tower A',
        code: 'SRH-A',
        totalFloors: 15,
        unitsPerFloor: 6,
        totalUnits: 90,
        status: 'UNDER_CONSTRUCTION',
        startDate: new Date('2023-01-15'),
        expectedCompletion: new Date('2026-06-30'),
      },
    });

    const tower2 = await db.tower.create({
      data: {
        projectId: project1.id,
        name: 'Tower B',
        code: 'SRH-B',
        totalFloors: 15,
        unitsPerFloor: 6,
        totalUnits: 90,
        status: 'UNDER_CONSTRUCTION',
        startDate: new Date('2023-03-01'),
        expectedCompletion: new Date('2026-09-30'),
      },
    });

    // Create Properties
    const configurations = ['2BHK', '3BHK', '3BHK+Study', '4BHK'];
    const facings = ['East', 'West', 'North', 'South', 'North-East', 'South-West'];
    const basePrices: Record<string, number> = {
      '2BHK': 8500000,
      '3BHK': 12500000,
      '3BHK+Study': 14500000,
      '4BHK': 18500000,
    };
    const areas: Record<string, number> = {
      '2BHK': 1200,
      '3BHK': 1650,
      '3BHK+Study': 1900,
      '4BHK': 2400,
    };

    let propertyCount = 0;
    for (let floor = 1; floor <= 5; floor++) {
      for (let unit = 1; unit <= 6; unit++) {
        const config = configurations[(floor + unit) % configurations.length];
        const facing = facings[(unit - 1) % facings.length];
        const unitNumber = `A${String(floor).padStart(2, '0')}${String(unit).padStart(2, '0')}`;
        const basePrice = basePrices[config];
        const premium = floor > 10 ? (floor - 10) * 100000 : 0;
        const area = areas[config];
        
        await db.property.create({
          data: {
            projectId: project1.id,
            towerId: tower1.id,
            unitNumber,
            configuration: config,
            type: 'Apartment',
            status: propertyCount < 5 ? 'BOOKED' : (propertyCount < 8 ? 'BLOCKED' : 'AVAILABLE'),
            area,
            carpetArea: area * 0.7,
            builtUpArea: area * 0.85,
            superBuiltUpArea: area,
            facing,
            bedrooms: config === '2BHK' ? 2 : config === '4BHK' ? 4 : 3,
            bathrooms: config === '2BHK' ? 2 : config === '4BHK' ? 4 : 3,
            balconies: 2,
            parkingSlots: 1,
            floorNumber: floor,
            basePrice,
            currentPrice: basePrice + premium,
            premium,
            pricePerSqFt: basePrice / area,
            totalAmount: basePrice + premium,
            plcCharges: facing === 'East' || facing === 'North-East' ? 150000 : 0,
            gstPercentage: 5,
            maintenanceCharges: area * 4,
            expectedDelivery: new Date('2026-06-30'),
          },
        });
        propertyCount++;
      }
    }

    // Create Leads
    const leadsData = [
      { name: 'Rahul Sharma', phone: '9988776655', source: 'Website', status: 'NEW', priority: 'HIGH' },
      { name: 'Priya Menon', phone: '9988776656', source: 'Portal', status: 'CONTACTED', priority: 'MEDIUM' },
      { name: 'Amit Kumar', phone: '9988776657', source: 'Referral', status: 'INTERESTED', priority: 'HIGH' },
      { name: 'Sneha Patil', phone: '9988776658', source: 'Walk-in', status: 'SITE_VISIT', priority: 'HIGH' },
      { name: 'Vikram Reddy', phone: '9988776659', source: 'Channel Partner', status: 'NEGOTIATION', priority: 'HIGH' },
      { name: 'Meera Nair', phone: '9988776660', source: 'Social Media', status: 'NEW', priority: 'LOW' },
      { name: 'Suresh Babu', phone: '9988776661', source: 'Website', status: 'CONTACTED', priority: 'MEDIUM' },
      { name: 'Kavitha Rao', phone: '9988776662', source: 'Portal', status: 'SITE_VISIT', priority: 'HIGH' },
      { name: 'Deepak Singh', phone: '9988776663', source: 'Referral', status: 'BOOKED', priority: 'HIGH' },
      { name: 'Anjali Verma', phone: '9988776664', source: 'Walk-in', status: 'LOST', priority: 'LOW' },
    ];

    for (let i = 0; i < leadsData.length; i++) {
      const leadData = leadsData[i];
      await db.lead.create({
        data: {
          name: leadData.name,
          email: `${leadData.name.toLowerCase().replace(' ', '.')}@email.com`,
          phone: leadData.phone,
          source: leadData.source,
          status: leadData.status as 'NEW' | 'CONTACTED' | 'INTERESTED' | 'SITE_VISIT' | 'NEGOTIATION' | 'BOOKED' | 'LOST',
          stage: leadData.status === 'BOOKED' ? 'HOT' : leadData.status === 'NEGOTIATION' ? 'HOT' : leadData.status === 'LOST' ? 'COLD' : 'WARM',
          priority: leadData.priority as 'HIGH' | 'MEDIUM' | 'LOW',
          budgetMin: 8000000,
          budgetMax: 20000000,
          preferredLocation: 'Whitefield',
          projectId: project1.id,
          assignedToId: i % 2 === 0 ? salesExecutive1.id : salesExecutive2.id,
          channelPartnerId: leadData.source === 'Channel Partner' ? cpUser.id : null,
        },
      });
    }

    // Create Construction Phases
    await db.constructionPhase.createMany({
      data: [
        {
          projectId: project1.id,
          name: 'Foundation',
          description: 'Foundation and basement construction',
          phaseNumber: 1,
          startDate: new Date('2023-01-15'),
          endDate: new Date('2023-06-30'),
          actualStartDate: new Date('2023-01-20'),
          actualEndDate: new Date('2023-07-15'),
          progress: 100,
          status: 'COMPLETED',
        },
        {
          projectId: project1.id,
          name: 'Structure',
          description: 'RCC structure and slab work',
          phaseNumber: 2,
          startDate: new Date('2023-07-01'),
          endDate: new Date('2024-06-30'),
          actualStartDate: new Date('2023-07-20'),
          progress: 85,
          status: 'IN_PROGRESS',
        },
        {
          projectId: project1.id,
          name: 'Brickwork & Plastering',
          description: 'Internal and external walls',
          phaseNumber: 3,
          startDate: new Date('2024-07-01'),
          endDate: new Date('2025-03-31'),
          progress: 40,
          status: 'IN_PROGRESS',
        },
        {
          projectId: project1.id,
          name: 'Flooring & Finishing',
          description: 'Flooring, painting, and finishing works',
          phaseNumber: 4,
          startDate: new Date('2025-04-01'),
          endDate: new Date('2026-03-31'),
          progress: 10,
          status: 'IN_PROGRESS',
        },
        {
          projectId: project1.id,
          name: 'Amenities & Landscaping',
          description: 'Clubhouse, pool, and landscaping',
          phaseNumber: 5,
          startDate: new Date('2026-04-01'),
          endDate: new Date('2026-09-30'),
          progress: 0,
          status: 'NOT_STARTED',
        },
      ],
    });

    // Create Sample Tasks
    await db.task.createMany({
      data: [
        {
          title: 'Follow up with Rahul Sharma',
          description: 'Call to discuss site visit schedule',
          type: 'FOLLOW_UP',
          priority: 'HIGH',
          assignedToId: salesExecutive1.id,
          dueDate: new Date(Date.now() + 86400000), // Tomorrow
          status: 'PENDING',
        },
        {
          title: 'Document collection - Priya Menon',
          description: 'Collect PAN and Aadhaar for KYC',
          type: 'DOCUMENT_COLLECTION',
          priority: 'MEDIUM',
          assignedToId: salesExecutive2.id,
          dueDate: new Date(Date.now() + 172800000), // Day after tomorrow
          status: 'PENDING',
        },
        {
          title: 'Payment reminder - Vikram Reddy',
          description: 'Remind about booking amount due',
          type: 'PAYMENT_REMINDER',
          priority: 'HIGH',
          assignedToId: salesExecutive1.id,
          dueDate: new Date(Date.now() + 86400000),
          status: 'PENDING',
        },
      ],
    });

    // Create Sample Notifications
    await db.notification.createMany({
      data: [
        {
          userId: superAdmin.id,
          title: 'New Lead Assigned',
          message: 'A new lead from Website has been assigned to you',
          type: 'INFO',
          category: 'LEAD',
        },
        {
          userId: salesManager.id,
          title: 'Site Visit Scheduled',
          message: 'Site visit scheduled for Tower A, Unit A0101',
          type: 'SUCCESS',
          category: 'BOOKING',
        },
        {
          userId: financeManager.id,
          title: 'Payment Received',
          message: 'Payment of ₹5,00,000 received for booking BK000001',
          type: 'SUCCESS',
          category: 'PAYMENT',
        },
      ],
    });

    return NextResponse.json({ 
      success: true,
      message: 'Real Estate ERP database seeded successfully',
      data: {
        users: 9,
        roles: roles.length,
        projects: 3,
        towers: 2,
        properties: propertyCount,
        leads: leadsData.length,
      }
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to seed database',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
