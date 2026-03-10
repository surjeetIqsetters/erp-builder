/**
 * Comprehensive Database Seed Script
 * Real Estate ERP - Enterprise Data Generation
 * 
 * This script generates realistic data for all entities:
 * - Users, Roles, Permissions
 * - Projects, Towers, Properties
 * - Leads, Customers, Bookings
 * - Payments, Commissions
 * - Vendors, Purchase Orders
 * - And more...
 */

import { PrismaClient, RoleType, PermissionAction, PermissionScope } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Configuration
const SALT_ROUNDS = 10;
const NUM_USERS = 150;
const NUM_PROJECTS = 5;
const NUM_PROPERTIES_PER_PROJECT = 100;
const NUM_LEADS = 500;
const NUM_BOOKINGS = 150;
const NUM_PAYMENTS = 400;
const NUM_VENDORS = 25;
const NUM_VENDOR_STAFF = 75;

// Helper functions
const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomFloat = (min: number, max: number) => Math.random() * (max - min) + min;
const randomItem = <T>(arr: T[]): T => arr[randomInt(0, arr.length - 1)];
const randomItems = <T>(arr: T[], count: number): T[] => {
  const shuffled = [...arr].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};
const randomDate = (start: Date, end: Date): Date => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

// Data pools
const FIRST_NAMES = ['Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Reyansh', 'Krishna', 'Ishaan', 'Ananya', 'Diya', 'Aadhya', 'Aarohi', 'Prisha', 'Kavya', 'Riya', 'Aanya', 'Mira', 'Rajesh', 'Suresh', 'Amit', 'Priya', 'Neha', 'Pooja', 'Sneha', 'Meera', 'Vikram', 'Rahul', 'Sachin', 'Deepak', 'Manish'];
const LAST_NAMES = ['Sharma', 'Verma', 'Patel', 'Singh', 'Kumar', 'Gupta', 'Mehta', 'Joshi', 'Agarwal', 'Reddy', 'Nair', 'Iyer', 'Menon', 'Pillai', 'Rao', 'Desai', 'Shah', 'Jain', 'Malhotra', 'Kapoor'];
const CITIES = ['Mumbai', 'Pune', 'Bangalore', 'Chennai', 'Hyderabad', 'Delhi', 'Ahmedabad', 'Kolkata', 'Jaipur', 'Surat'];
const STATES = ['Maharashtra', 'Karnataka', 'Tamil Nadu', 'Telangana', 'Delhi', 'Gujarat', 'West Bengal', 'Rajasthan'];
const PROJECT_NAMES = ['Sunrise Heights', 'Green Valley', 'Ocean View Residency', 'Mountain Ridge', 'City Center Plaza', 'Royal Palms', 'Lake View Apartments', 'Sky Tower', 'Garden Estate', 'Premium Heights'];
const TOWER_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const CONFIGURATIONS = ['1BHK', '2BHK', '3BHK', '4BHK', 'Penthouse', 'Studio'];
const PROPERTY_TYPES = ['Apartment', 'Villa', 'Penthouse', 'Studio', 'Shop', 'Office'];
const LEAD_SOURCES = ['WEBSITE', 'WALK_IN', 'REFERRAL', 'CHANNEL_PARTNER', 'SOCIAL_MEDIA', 'ADVERTISEMENT', 'EVENT', 'COLD_CALL'];
const LEAD_STATUSES = ['NEW', 'CONTACTED', 'INTERESTED', 'SITE_VISIT', 'NEGOTIATION', 'BOOKED', 'LOST', 'JUNK'];
const LEAD_STAGES = ['PROSPECT', 'QUALIFIED', 'HOT', 'WARM', 'COLD'];
const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'];
const PAYMENT_METHODS = ['CASH', 'CHEQUE', 'NEFT', 'RTGS', 'UPI', 'CARD'];
const PAYMENT_STATUSES = ['PENDING', 'PARTIAL', 'PAID', 'OVERDUE', 'CANCELLED', 'REFUNDED'];
const VENDOR_TYPES = ['INDIVIDUAL', 'PROPRIETORSHIP', 'PARTNERSHIP', 'PRIVATE_LIMITED', 'PUBLIC_LIMITED'];
const VENDOR_STATUSES = ['PENDING', 'VERIFIED', 'ACTIVE', 'SUSPENDED', 'BLACKLISTED'];
const ACCESS_LEVELS = ['BASIC', 'STANDARD', 'ADMIN'];

async function main() {
  console.log('🌱 Starting database seeding...');

  // Clean existing data
  console.log('🧹 Cleaning existing data...');
  await prisma.vendorAuditLog.deleteMany({});
  await prisma.vendorStaffRole.deleteMany({});
  await prisma.vendorRolePermission.deleteMany({});
  await prisma.vendorPermission.deleteMany({});
  await prisma.vendorRole.deleteMany({});
  await prisma.vendorStaff.deleteMany({});
  await prisma.vendorPerformance.deleteMany({});
  await prisma.vendorContract.deleteMany({});
  await prisma.vendorInvoice.deleteMany({});
  await prisma.purchaseOrder.deleteMany({});
  await prisma.vendorProfile.deleteMany({});
  await prisma.vendorCategory.deleteMany({});
  await prisma.constructionUpdate.deleteMany({});
  await prisma.constructionPhase.deleteMany({});
  await prisma.commission.deleteMany({});
  await prisma.payment.deleteMany({});
  await prisma.booking.deleteMany({});
  await prisma.siteVisit.deleteMany({});
  await prisma.leadActivity.deleteMany({});
  await prisma.lead.deleteMany({});
  await prisma.property.deleteMany({});
  await prisma.tower.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.userRole.deleteMany({});
  await prisma.rolePermission.deleteMany({});
  await prisma.permission.deleteMany({});
  await prisma.role.deleteMany({});
  await prisma.channelPartnerProfile.deleteMany({});
  await prisma.customerProfile.deleteMany({});
  await prisma.employeeProfile.deleteMany({});
  await prisma.userPreference.deleteMany({});
  await prisma.userProfile.deleteMany({});
  await prisma.auditLog.deleteMany({});
  await prisma.refreshToken.deleteMany({});
  await prisma.session.deleteMany({});
  await prisma.user.deleteMany({});

  // ============================================
  // 1. CREATE PERMISSIONS
  // ============================================
  console.log('📝 Creating permissions...');
  
  const modules = ['dashboard', 'leads', 'customers', 'properties', 'projects', 'bookings', 'payments', 'commissions', 'agreements', 'construction', 'vendors', 'reports', 'settings', 'users', 'roles', 'notifications', 'kyc', 'support', 'warranty'];
  const actions: PermissionAction[] = [PermissionAction.CREATE, PermissionAction.READ, PermissionAction.UPDATE, PermissionAction.DELETE, PermissionAction.APPROVE, PermissionAction.EXPORT, PermissionAction.IMPORT, PermissionAction.VIEW_ALL, PermissionAction.MANAGE_ALL];
  const scopes: PermissionScope[] = [PermissionScope.OWN, PermissionScope.TEAM, PermissionScope.DEPARTMENT, PermissionScope.PROJECT, PermissionScope.ALL];

  const permissions: any[] = [];
  for (const mod of modules) {
    for (const action of actions) {
      for (const scope of scopes.slice(0, randomInt(1, 3))) {
        permissions.push({
          code: `${module}.${action.toLowerCase()}`,
          name: `${action} ${module}`,
          description: `Allow ${action.toLowerCase()} operations on ${module}`,
          mod,
          action,
          scope,
          isActive: true,
        });
      }
    }
  }

  const createdPermissions = await prisma.permission.createMany({
    data: permissions,
    skipDuplicates: true,
  });
  console.log(`✅ Created ${createdPermissions.count} permissions`);

  // ============================================
  // 2. CREATE ROLES
  // ============================================
  console.log('👥 Creating roles...');

  const rolesData = [
    { code: 'SUPER_ADMIN', name: 'Super Admin', description: 'Full system access', type: RoleType.INTERNAL, level: 1, isSystem: true },
    { code: 'SALES_DIRECTOR', name: 'Sales Director', description: 'Sales department head', type: RoleType.INTERNAL, level: 2, isSystem: true },
    { code: 'SALES_MANAGER', name: 'Sales Manager', description: 'Sales team manager', type: RoleType.INTERNAL, level: 3, isSystem: true },
    { code: 'TEAM_LEADER', name: 'Team Leader', description: 'Team lead', type: RoleType.INTERNAL, level: 4, isSystem: true },
    { code: 'SALES_EXECUTIVE', name: 'Sales Executive', description: 'Sales team member', type: RoleType.INTERNAL, level: 5, isSystem: true },
    { code: 'TELECALLER', name: 'Telecaller', description: 'Telecalling team', type: RoleType.INTERNAL, level: 6, isSystem: true },
    { code: 'FINANCE_MANAGER', name: 'Finance Manager', description: 'Finance department head', type: RoleType.INTERNAL, level: 3, isSystem: true },
    { code: 'LEGAL_OFFICER', name: 'Legal Officer', description: 'Legal department', type: RoleType.INTERNAL, level: 4, isSystem: true },
    { code: 'CONSTRUCTION_MANAGER', name: 'Construction Manager', description: 'Construction department', type: RoleType.INTERNAL, level: 3, isSystem: true },
    { code: 'CRM_ADMIN', name: 'CRM Admin', description: 'CRM system admin', type: RoleType.INTERNAL, level: 2, isSystem: true },
    { code: 'CHANNEL_PARTNER', name: 'Channel Partner', description: 'External sales partner', type: RoleType.EXTERNAL, level: 5, isSystem: true },
    { code: 'CHANNEL_PARTNER_ADMIN', name: 'Channel Partner Admin', description: 'Partner company admin', type: RoleType.EXTERNAL, level: 4, isSystem: true },
    { code: 'CUSTOMER', name: 'Customer', description: 'Property buyer', type: RoleType.CUSTOMER, level: 7, isSystem: true },
    { code: 'VENDOR_ADMIN', name: 'Vendor Admin', description: 'Vendor company admin', type: RoleType.EXTERNAL, level: 4, isSystem: true },
    { code: 'VENDOR_STAFF', name: 'Vendor Staff', description: 'Vendor staff member', type: RoleType.EXTERNAL, level: 6, isSystem: true },
  ];

  const createdRoles = [];
  for (const roleData of rolesData) {
    const role = await prisma.role.create({
      data: roleData,
    });
    createdRoles.push(role);
  }
  console.log(`✅ Created ${createdRoles.length} roles`);

  // ============================================
  // 3. CREATE ROLE-PERMISSION ASSIGNMENTS
  // ============================================
  console.log('🔗 Creating role-permission assignments...');
  
  const allPermissions = await prisma.permission.findMany();
  const rolePermissions: any[] = [];
  
  for (const role of createdRoles) {
    const permCount = role.level === 1 ? allPermissions.length : 
                      role.level === 2 ? Math.floor(allPermissions.length * 0.8) :
                      role.level === 3 ? Math.floor(allPermissions.length * 0.6) :
                      role.level === 4 ? Math.floor(allPermissions.length * 0.4) :
                      Math.floor(allPermissions.length * 0.2);
    
    const rolePerms = randomItems(allPermissions, permCount);
    for (const perm of rolePerms) {
      rolePermissions.push({
        roleId: role.id,
        permissionId: perm.id,
      });
    }
  }

  await prisma.rolePermission.createMany({
    data: rolePermissions,
    skipDuplicates: true,
  });
  console.log(`✅ Created ${rolePermissions.length} role-permission assignments`);

  // ============================================
  // 4. CREATE USERS
  // ============================================
  console.log('👤 Creating users...');
  
  const passwordHash = await bcrypt.hash('Password@123', SALT_ROUNDS);
  const users: any[] = [];
  const userRoles: any[] = [];

  // Super Admin
  const superAdmin = await prisma.user.create({
    data: {
      email: 'admin@realestateserp.com',
      passwordHash,
      name: 'Admin User',
      phone: '+91 98765 43210',
      isActive: true,
      emailVerified: new Date(),
    },
  });
  users.push(superAdmin);
  userRoles.push({ userId: superAdmin.id, roleId: createdRoles[0].id, isPrimary: true });

  // Create department users
  const departments = [
    { name: 'Sales', roles: ['SALES_DIRECTOR', 'SALES_MANAGER', 'TEAM_LEADER', 'SALES_EXECUTIVE', 'TELECALLER'], count: [2, 5, 10, 50, 15] },
    { name: 'Finance', roles: ['FINANCE_MANAGER'], count: [3] },
    { name: 'Legal', roles: ['LEGAL_OFFICER'], count: [3] },
    { name: 'Construction', roles: ['CONSTRUCTION_MANAGER'], count: [3] },
    { name: 'CRM', roles: ['CRM_ADMIN'], count: [2] },
  ];

  for (const dept of departments) {
    for (let i = 0; i < dept.roles.length; i++) {
      const role = createdRoles.find(r => r.code === dept.roles[i]);
      if (!role) continue;
      
      for (let j = 0; j < dept.count[i]; j++) {
        const firstName = randomItem(FIRST_NAMES);
        const lastName = randomItem(LAST_NAMES);
        const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${randomInt(1, 999)}@realestate.com`;
        
        const user = await prisma.user.create({
          data: {
            email,
            passwordHash,
            name: `${firstName} ${lastName}`,
            phone: `+91 ${randomInt(70000, 99999)} ${randomInt(10000, 99999)}`,
            isActive: Math.random() > 0.1,
            emailVerified: Math.random() > 0.2 ? randomDate(new Date(2023, 0, 1), new Date()) : null,
          },
        });
        users.push(user);
        userRoles.push({ userId: user.id, roleId: role.id, isPrimary: true });
      }
    }
  }

  // Create channel partners
  for (let i = 0; i < 30; i++) {
    const firstName = randomItem(FIRST_NAMES);
    const lastName = randomItem(LAST_NAMES);
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@partner.com`;
    const role = createdRoles.find(r => r.code === 'CHANNEL_PARTNER')!;
    
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: `${firstName} ${lastName}`,
        phone: `+91 ${randomInt(70000, 99999)} ${randomInt(10000, 99999)}`,
        isActive: Math.random() > 0.15,
        emailVerified: randomDate(new Date(2023, 0, 1), new Date()),
        channelPartnerProfile: {
          create: {
            partnerCode: `CP${String(i + 1).padStart(4, '0')}`,
            partnerType: randomItem(['Individual', 'Firm', 'Company']),
            agencyName: `${firstName} ${lastName} Properties`,
            reraRegistration: `RERA${randomInt(100000, 999999)}`,
            gstNumber: `${randomInt(10, 99)}${randomItem(['AAAAA', 'BBBBB'])}${randomInt(1000, 9999)}A${randomInt(10, 99)}Z${randomInt(1, 9)}`,
            panNumber: `${randomItem(['A', 'B', 'C'])}${randomItem(['A', 'B', 'C'])}${randomItem(['A', 'B', 'C'])}${randomItem(['A', 'B', 'C'])}${randomItem(['A', 'B', 'C'])}${randomInt(1000, 9999)}${randomItem(['A', 'B', 'C'])}`,
            status: randomItem(['PENDING', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'SUSPENDED']),
            totalLeads: randomInt(5, 100),
            convertedLeads: randomInt(0, 20),
            totalBookings: randomInt(0, 15),
            totalCommission: randomFloat(50000, 5000000),
          },
        },
      },
    });
    users.push(user);
    userRoles.push({ userId: user.id, roleId: role.id, isPrimary: true });
  }

  await prisma.userRole.createMany({ data: userRoles });
  console.log(`✅ Created ${users.length} users with role assignments`);

  // ============================================
  // 5. CREATE PROJECTS
  // ============================================
  console.log('🏗️ Creating projects...');
  
  const projectData = [
    { name: 'Sunrise Heights', code: 'SRH', city: 'Mumbai', type: 'Residential', units: 350 },
    { name: 'Green Valley', code: 'GRV', city: 'Pune', type: 'Residential', units: 280 },
    { name: 'Ocean View Residency', code: 'OVR', city: 'Bangalore', type: 'Residential', units: 420 },
    { name: 'City Center Plaza', code: 'CCP', city: 'Hyderabad', type: 'Commercial', units: 180 },
    { name: 'Royal Palms', code: 'RPL', city: 'Chennai', type: 'Residential', units: 250 },
  ];

  const createdProjects = [];
  for (const pData of projectData) {
    const project = await prisma.project.create({
      data: {
        name: pData.name,
        code: pData.code,
        description: `Premium ${pData.type} project in ${pData.city}`,
        type: pData.type,
        status: randomItem(['LAUNCHED', 'UNDER_CONSTRUCTION', 'READY_TO_MOVE']),
        reraNumber: `RERA/${pData.code}/${randomInt(1000, 9999)}`,
        totalArea: pData.units * randomFloat(800, 1500),
        totalUnits: pData.units,
        totalFloors: randomInt(15, 25),
        startDate: randomDate(new Date(2022, 0, 1), new Date(2023, 0, 1)),
        expectedCompletion: randomDate(new Date(2025, 0, 1), new Date(2027, 0, 1)),
        location: `${randomInt(1, 100)}, ${randomItem(['Main Road', 'Park Street', 'Lake View Road'])}`,
        city: pData.city,
        state: randomItem(STATES),
        developerName: 'Premium Developers Pvt Ltd',
        priceRangeMin: randomFloat(5000000, 15000000),
        priceRangeMax: randomFloat(30000000, 80000000),
        amenities: JSON.stringify(['Swimming Pool', 'Gym', 'Garden', 'Club House', 'Parking']),
      },
    });
    createdProjects.push(project);
  }
  console.log(`✅ Created ${createdProjects.length} projects`);

  // ============================================
  // 6. CREATE TOWERS
  // ============================================
  console.log('🏢 Creating towers...');
  
  const createdTowers = [];
  for (const project of createdProjects) {
    const numTowers = randomInt(3, 6);
    for (let i = 0; i < numTowers; i++) {
      const tower = await prisma.tower.create({
        data: {
          projectId: project.id,
          name: `Tower ${TOWER_NAMES[i]}`,
          code: `${project.code}-${TOWER_NAMES[i]}`,
          totalFloors: randomInt(15, 25),
          unitsPerFloor: randomInt(4, 8),
          totalUnits: randomInt(80, 150),
          status: randomItem(['PLANNING', 'UNDER_CONSTRUCTION', 'COMPLETED']),
        },
      });
      createdTowers.push(tower);
    }
  }
  console.log(`✅ Created ${createdTowers.length} towers`);

  // ============================================
  // 7. CREATE PROPERTIES
  // ============================================
  console.log('🏠 Creating properties...');
  
  const properties: any[] = [];
  for (const tower of createdTowers) {
    const project = createdProjects.find(p => p.id === tower.projectId)!;
    
    for (let floor = 1; floor <= tower.totalFloors; floor++) {
      for (let unit = 1; unit <= tower.unitsPerFloor; unit++) {
        const config = randomItem(CONFIGURATIONS);
        const area = config === '1BHK' ? randomFloat(450, 600) :
                     config === '2BHK' ? randomFloat(700, 1000) :
                     config === '3BHK' ? randomFloat(1200, 1800) :
                     config === '4BHK' ? randomFloat(2000, 3000) :
                     randomFloat(350, 500);
        
        const basePrice = area * randomFloat(4000, 12000);
        const status = Math.random() > 0.7 ? 'AVAILABLE' : 
                       Math.random() > 0.4 ? 'BOOKED' : 
                       Math.random() > 0.2 ? 'SOLD' : 'BLOCKED';

        properties.push({
          projectId: project.id,
          towerId: tower.id,
          unitNumber: `${tower.code}-${floor}${String(unit).padStart(2, '0')}`,
          configuration: config,
          type: 'Apartment',
          status,
          area,
          carpetArea: area * 0.7,
          builtUpArea: area * 1.2,
          floorNumber: floor,
          bedrooms: config === '1BHK' ? 1 : config === '2BHK' ? 2 : config === '3BHK' ? 3 : config === '4BHK' ? 4 : 0,
          bathrooms: config === '1BHK' ? 1 : randomInt(2, 4),
          facing: randomItem(['North', 'South', 'East', 'West', 'North-East', 'North-West', 'South-East', 'South-West']),
          basePrice,
          currentPrice: basePrice * randomFloat(1, 1.3),
          pricePerSqFt: basePrice / area,
          totalAmount: basePrice,
          plcCharges: randomFloat(0, 200000),
          gstPercentage: 5,
          maintenanceCharges: area * 4,
        });
      }
    }
  }

  // Insert in batches
  const batchSize = 500;
  for (let i = 0; i < properties.length; i += batchSize) {
    const batch = properties.slice(i, i + batchSize);
    await prisma.property.createMany({ data: batch });
  }
  console.log(`✅ Created ${properties.length} properties`);

  // ============================================
  // 8. CREATE LEADS
  // ============================================
  console.log('📞 Creating leads...');
  
  const salesUsers = users.filter(u => {
    const ur = userRoles.find(r => r.userId === u.id);
    const role = createdRoles.find(r => r.id === ur?.roleId);
    return role && ['SALES_EXECUTIVE', 'TEAM_LEADER', 'SALES_MANAGER'].includes(role.code);
  });

  const leads: any[] = [];
  for (let i = 0; i < NUM_LEADS; i++) {
    const firstName = randomItem(FIRST_NAMES);
    const lastName = randomItem(LAST_NAMES);
    const assignedUser = randomItem(salesUsers);
    const project = randomItem(createdProjects);
    const status = randomItem(LEAD_STATUSES);
    
    leads.push({
      name: `${firstName} ${lastName}`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${randomInt(1, 999)}@gmail.com`,
      phone: `+91 ${randomInt(70000, 99999)} ${randomInt(10000, 99999)}`,
      source: randomItem(LEAD_SOURCES),
      interestedIn: randomItem(['Purchase', 'Investment']),
      propertyType: randomItem(CONFIGURATIONS),
      budgetMin: randomFloat(3000000, 10000000),
      budgetMax: randomFloat(15000000, 50000000),
      preferredLocation: randomItem(CITIES),
      projectId: Math.random() > 0.3 ? project.id : null,
      status,
      stage: randomItem(LEAD_STAGES),
      priority: randomItem(PRIORITIES),
      assignedToId: assignedUser.id,
      assignedAt: randomDate(new Date(2023, 0, 1), new Date()),
      score: randomInt(0, 100),
      notes: `Lead from ${randomItem(LEAD_SOURCES)}. Looking for ${randomItem(CONFIGURATIONS)} in ${randomItem(CITIES)}.`,
      nextFollowUp: Math.random() > 0.5 ? randomDate(new Date(), new Date(2025, 11, 31)) : null,
      createdAt: randomDate(new Date(2023, 0, 1), new Date()),
    });
  }

  for (let i = 0; i < leads.length; i += batchSize) {
    const batch = leads.slice(i, i + batchSize);
    await prisma.lead.createMany({ data: batch });
  }
  console.log(`✅ Created ${leads.length} leads`);

  // ============================================
  // 9. CREATE BOOKINGS
  // ============================================
  console.log('📝 Creating bookings...');
  
  const bookedProperties = await prisma.property.findMany({
    where: { status: { in: ['BOOKED', 'SOLD'] } },
    take: NUM_BOOKINGS,
  });

  const bookings: any[] = [];
  for (let i = 0; i < Math.min(bookedProperties.length, NUM_BOOKINGS); i++) {
    const property = bookedProperties[i];
    const salesUser = randomItem(salesUsers);
    const bookingAmount = property.totalAmount * randomFloat(0.1, 0.2);
    const gstAmount = property.totalAmount * 0.05;
    
    // Create customer user
    const firstName = randomItem(FIRST_NAMES);
    const lastName = randomItem(LAST_NAMES);
    const customerEmail = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@customer.com`;
    
    const customerUser = await prisma.user.create({
      data: {
        email: customerEmail,
        passwordHash,
        name: `${firstName} ${lastName}`,
        phone: `+91 ${randomInt(70000, 99999)} ${randomInt(10000, 99999)}`,
        isActive: true,
        customerProfile: {
          create: {
            customerType: randomItem(['Individual', 'Joint', 'NRI']),
            customerNumber: `CUS${String(i + 1).padStart(5, '0')}`,
            kycStatus: randomItem(['PENDING', 'VERIFIED', 'VERIFIED']),
          },
        },
      },
    });

    const booking = await prisma.booking.create({
      data: {
        bookingNumber: `BK${String(i + 1).padStart(6, '0')}`,
        propertyId: property.id,
        customerId: customerUser.id,
        salesPersonId: salesUser.id,
        baseAmount: property.basePrice,
        plcAmount: property.plcCharges,
        gstAmount,
        totalAmount: property.totalAmount + gstAmount,
        bookingAmount,
        bookingDate: randomDate(new Date(2023, 0, 1), new Date()),
        paymentPlanType: randomItem(['CONSTRUCTION_LINKED', 'TIME_LINKED', 'CUSTOM']),
        status: randomItem(['PENDING', 'CONFIRMED', 'CONFIRMED']),
      },
    });
    bookings.push(booking);
  }
  console.log(`✅ Created ${bookings.length} bookings`);

  // ============================================
  // 10. CREATE PAYMENTS
  // ============================================
  console.log('💰 Creating payments...');
  
  const payments: any[] = [];
  for (const booking of bookings) {
    const numPayments = randomInt(3, 8);
    let totalPaid = 0;
    
    for (let i = 0; i < numPayments; i++) {
      const dueAmount = (booking.totalAmount / numPayments);
      const paidAmount = i < numPayments - 1 ? dueAmount : booking.totalAmount - totalPaid;
      totalPaid += paidAmount;
      
      payments.push({
        paymentNumber: `PAY${String(payments.length + 1).padStart(7, '0')}`,
        bookingId: booking.id,
        paymentType: i === 0 ? 'BOOKING_AMOUNT' : 'INSTALLMENT',
        installmentNumber: i + 1,
        dueAmount,
        paidAmount: Math.random() > 0.2 ? paidAmount : randomFloat(0, paidAmount * 0.5),
        outstandingAmount: dueAmount - paidAmount,
        dueDate: randomDate(new Date(2023, 0, 1), new Date(2025, 11, 31)),
        paidDate: Math.random() > 0.3 ? randomDate(new Date(2023, 0, 1), new Date()) : null,
        paymentMethod: randomItem(PAYMENT_METHODS),
        status: randomItem(PAYMENT_STATUSES),
      });
    }
  }

  for (let i = 0; i < payments.length; i += batchSize) {
    const batch = payments.slice(i, i + batchSize);
    await prisma.payment.createMany({ data: batch });
  }
  console.log(`✅ Created ${payments.length} payments`);

  // ============================================
  // 11. CREATE VENDOR CATEGORIES
  // ============================================
  console.log('🏭 Creating vendor categories...');
  
  const vendorCategories = [
    { name: 'Construction Materials', code: 'CONSTR_MAT' },
    { name: 'Electrical', code: 'ELECTRICAL' },
    { name: 'Plumbing', code: 'PLUMBING' },
    { name: 'HVAC', code: 'HVAC' },
    { name: 'Interior Design', code: 'INTERIOR' },
    { name: 'Landscaping', code: 'LANDSCAPE' },
    { name: 'Security Systems', code: 'SECURITY' },
    { name: 'Elevators', code: 'ELEVATORS' },
  ];

  const createdCategories = [];
  for (const cat of vendorCategories) {
    const category = await prisma.vendorCategory.create({
      data: cat,
    });
    createdCategories.push(category);
  }
  console.log(`✅ Created ${createdCategories.length} vendor categories`);

  // ============================================
  // 12. CREATE VENDORS
  // ============================================
  console.log('📦 Creating vendors...');
  
  const createdVendors = [];
  for (let i = 0; i < NUM_VENDORS; i++) {
    const companyName = `${randomItem(['ABC', 'XYZ', 'Global', 'Prime', 'Star', 'Elite'])} ${randomItem(['Constructions', 'Supplies', 'Materials', 'Solutions', 'Enterprises'])} ${randomItem(['Pvt Ltd', 'LLP', 'Ltd'])}`;
    const email = `contact@${companyName.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 15)}.com`;
    
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: `Admin ${companyName.split(' ')[0]}`,
        phone: `+91 ${randomInt(70000, 99999)} ${randomInt(10000, 99999)}`,
        isActive: true,
        vendorProfile: {
          create: {
            vendorCode: `VND${String(i + 1).padStart(4, '0')}`,
            vendorType: randomItem(VENDOR_TYPES),
            companyName,
            tradeName: companyName.split(' ').slice(0, 2).join(' '),
            gstNumber: `${randomInt(10, 99)}${randomItem(['AAAAA', 'BBBBB'])}${randomInt(1000, 9999)}A${randomInt(10, 99)}Z${randomInt(1, 9)}`,
            panNumber: `${randomItem(['A', 'B', 'C'])}${randomItem(['A', 'B', 'C'])}${randomItem(['A', 'B', 'C'])}${randomItem(['A', 'B', 'C'])}${randomItem(['A', 'B', 'C'])}${randomInt(1000, 9999)}${randomItem(['A', 'B', 'C'])}`,
            contactPerson: `${randomItem(FIRST_NAMES)} ${randomItem(LAST_NAMES)}`,
            city: randomItem(CITIES),
            state: randomItem(STATES),
            status: randomItem(['ACTIVE', 'ACTIVE', 'ACTIVE', 'PENDING', 'SUSPENDED']),
            verificationStatus: randomItem(['VERIFIED', 'VERIFIED', 'PENDING']),
            categoryId: randomItem(createdCategories).id,
            totalPurchaseValue: randomFloat(500000, 50000000),
            outstandingAmount: randomFloat(0, 2000000),
            totalOrders: randomInt(5, 100),
            completedOrders: randomInt(0, 80),
            overallRating: randomFloat(3, 5),
            creditLimit: randomFloat(100000, 5000000),
            creditDays: randomInt(15, 60),
          },
        },
      },
    });
    createdVendors.push(user.vendorProfile!);
  }
  console.log(`✅ Created ${createdVendors.length} vendors`);

  // ============================================
  // 13. CREATE CONSTRUCTION PHASES
  // ============================================
  console.log('🏗️ Creating construction phases...');
  
  const phaseNames = ['Foundation', 'Structure', 'Brick Work', 'Plumbing', 'Electrical', 'Plastering', 'Flooring', 'Finishing', 'Handover'];
  
  for (const project of createdProjects) {
    for (let i = 0; i < phaseNames.length; i++) {
      await prisma.constructionPhase.create({
        data: {
          projectId: project.id,
          name: phaseNames[i],
          phaseNumber: i + 1,
          progress: randomFloat(0, 100),
          status: randomItem(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']),
          startDate: randomDate(new Date(2022, 0, 1), new Date()),
          endDate: randomDate(new Date(2024, 0, 1), new Date(2026, 11, 31)),
        },
      });
    }
  }
  console.log(`✅ Created construction phases for all projects`);

  // ============================================
  // 14. CREATE VENDOR ROLES & PERMISSIONS
  // ============================================
  console.log('🔐 Creating vendor RBAC...');
  
  const vendorModules = ['portal', 'orders', 'invoices', 'contracts', 'reports', 'settings'];
  const vendorActions = ['view', 'create', 'edit', 'delete', 'approve', 'export'];
  
  // Create vendor permissions
  const vendorPerms: any[] = [];
  for (const mod of vendorModules) {
    for (const action of vendorActions) {
      vendorPerms.push({
        code: `vendor.${module}.${action}`,
        name: `${action} ${module}`,
        mod,
        action,
        scope: 'OWN',
        isActive: true,
      });
    }
  }
  await prisma.vendorPermission.createMany({ data: vendorPerms });

  // Create vendor roles
  const vendorRoles = [
    { code: 'VENDOR_ADMIN', name: 'Vendor Admin', type: 'SYSTEM', accessScope: 'ALL' },
    { code: 'VENDOR_MANAGER', name: 'Vendor Manager', type: 'SYSTEM', accessScope: 'DEPARTMENT' },
    { code: 'VENDOR_STAFF', name: 'Vendor Staff', type: 'SYSTEM', accessScope: 'OWN' },
  ];

  for (const role of vendorRoles) {
    await prisma.vendorRole.create({ data: role });
  }
  
  console.log(`✅ Created vendor RBAC`);

  // ============================================
  // 15. CREATE AUDIT LOGS
  // ============================================
  console.log('📋 Creating audit logs...');
  
  const auditActions = ['user.login', 'user.logout', 'lead.create', 'booking.create', 'payment.create', 'property.update', 'vendor.create'];
  const auditModules = ['auth', 'leads', 'bookings', 'payments', 'properties', 'vendors'];
  
  const auditLogs: any[] = [];
  for (let i = 0; i < 1000; i++) {
    auditLogs.push({
      userId: randomItem(users).id,
      action: randomItem(auditActions),
      module: randomItem(auditModules),
      entityType: randomItem(['User', 'Lead', 'Booking', 'Payment', 'Property', 'Vendor']),
      entityId: randomItem([...bookings.map(b => b.id), ...createdVendors.map(v => v.id)]),
      ipAddress: `192.168.${randomInt(1, 255)}.${randomInt(1, 255)}`,
      statusCode: randomItem([200, 200, 200, 201, 400, 401, 403, 404, 500]),
      createdAt: randomDate(new Date(2024, 0, 1), new Date()),
    });
  }

  await prisma.auditLog.createMany({ data: auditLogs });
  console.log(`✅ Created ${auditLogs.length} audit logs`);

  console.log('\n🎉 Database seeding completed successfully!');
  console.log('\n📊 Summary:');
  console.log(`   Users: ${users.length}`);
  console.log(`   Roles: ${createdRoles.length}`);
  console.log(`   Projects: ${createdProjects.length}`);
  console.log(`   Towers: ${createdTowers.length}`);
  console.log(`   Properties: ${properties.length}`);
  console.log(`   Leads: ${leads.length}`);
  console.log(`   Bookings: ${bookings.length}`);
  console.log(`   Payments: ${payments.length}`);
  console.log(`   Vendors: ${createdVendors.length}`);
  console.log(`   Audit Logs: ${auditLogs.length}`);
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
