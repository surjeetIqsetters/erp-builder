// ============================================
// PROJECTS & INVENTORY ENHANCED SEED
// Task ID: 1-a - Enhanced Prisma Schema Seed
// ============================================

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Seeding enhanced Projects & Inventory data...\n');

  // Get existing users for assignments
  const users = await prisma.user.findMany({
    include: { userRoles: { include: { role: true } } }
  });
  
  const adminUser = users.find(u => u.userRoles.some(ur => ur.role.code === 'SUPER_ADMIN'));
  const salesUsers = users.filter(u => u.userRoles.some(ur => ur.role.code === 'SALES_EXECUTIVE'));

  // ============================================
  // 1. CREATE PROJECTS WITH ENHANCED FIELDS
  // ============================================
  console.log('📦 Creating enhanced projects...');

  // Project 1: Sunrise Heights - Large Residential
  const project1 = await prisma.project.upsert({
    where: { code: 'SRH-2024' },
    update: {},
    create: {
      name: 'Sunrise Heights',
      code: 'SRH-2024',
      displayName: 'Sunrise Heights - Premium Living',
      description: 'Premium 2, 3 & 4 BHK apartments in Whitefield with world-class amenities and excellent connectivity to IT parks.',
      type: 'Residential',
      status: 'UNDER_CONSTRUCTION',
      
      // RERA Details
      reraNumber: 'PRM/KA/RERA/1251/310/PR/190912/002815',
      reraWebsite: 'https://rera.karnataka.gov.in/project/SRH-2024',
      reraValidityDate: new Date('2027-12-31'),
      
      // Area Details
      totalArea: 500000,
      totalUnits: 180,
      totalFloors: 15,
      totalTowers: 3,
      
      // Timeline
      startDate: new Date('2023-01-15'),
      expectedCompletion: new Date('2026-12-31'),
      launchDate: new Date('2023-01-15'),
      
      // Location
      location: 'Whitefield, ITPL Main Road',
      addressLine1: 'Plot No. 45, ITPL Main Road',
      addressLine2: 'Near Phoenix Mall',
      landmark: 'Opposite SAP Labs',
      locality: 'Whitefield',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560066',
      latitude: 12.9698,
      longitude: 77.7500,
      
      // Developer
      developerId: 'DEV001',
      developerName: 'Sunrise Builders Pvt Ltd',
      
      // Pricing
      priceRangeMin: 8500000,
      priceRangeMax: 18500000,
      baseRate: 6500,
      rateUnit: 'PER_SQFT',
      areaUnit: 'SQFT',
      
      // Statutory Rates
      gstPercentage: 5,
      stampDutyPercentage: 6,
      registrationPercentage: 1,
      
      // Progress
      constructionProgress: 45,
      
      // Visibility
      crmVisible: true,
      websiteVisible: true,
      brokerVisible: true,
      
      // Media
      amenities: JSON.stringify([
        'Swimming Pool', 'Gym', 'Clubhouse', 'Children Play Area', 
        'Jogging Track', 'Tennis Court', 'Badminton Court', 
        'Yoga Deck', 'Amphitheater', 'Indoor Games Room',
        'Multipurpose Hall', 'Library', 'Business Center',
        'Cafeteria', 'Convenience Store', 'ATM', 'Pharmacy',
        '24/7 Security', 'CCTV Surveillance', 'Intercom',
        'Rainwater Harvesting', 'Solar Panels', 'Sewage Treatment Plant'
      ]),
      specifications: JSON.stringify({
        flooring: 'Vitrified Tiles in Living/Dining, Wooden flooring in Bedrooms',
        kitchen: 'Granite countertop, Stainless steel sink, Chimney',
        bathrooms: 'Premium sanitary fittings, Anti-skid tiles',
        doors: 'Teak wood frame with veneer finish',
        windows: 'UPVC windows with clear glass',
        electrical: 'Concealed copper wiring, Modular switches',
        walls: 'Oil bound distemper on internal walls'
      }),
      brochure: 'https://storage.example.com/projects/srh/brochure.pdf',
      brochureUrl: 'https://storage.example.com/projects/srh/brochure.pdf',
      layoutUrl: 'https://storage.example.com/projects/srh/layout.pdf',
      priceListUrl: 'https://storage.example.com/projects/srh/price-list.pdf',
      projectImage: 'https://storage.example.com/projects/srh/main-image.jpg',
      videoUrl: 'https://youtube.com/watch?v=srh-video',
      virtualTourUrl: 'https://virtualtour.example.com/srh',
    },
  });

  // Project 2: Green Valley Villas - Luxury Villa Project
  const project2 = await prisma.project.upsert({
    where: { code: 'GVV-2024' },
    update: {},
    create: {
      name: 'Green Valley Villas',
      code: 'GVV-2024',
      displayName: 'Green Valley Villas - Luxury Living',
      description: 'Luxury villas with private gardens in Sarjapur Road. Experience resort-style living with exclusive amenities.',
      type: 'Residential',
      status: 'LAUNCHED',
      
      // RERA Details
      reraNumber: 'PRM/KA/RERA/1251/310/PR/200815/003456',
      reraWebsite: 'https://rera.karnataka.gov.in/project/GVV-2024',
      reraValidityDate: new Date('2028-06-30'),
      
      // Area Details
      totalArea: 800000,
      totalUnits: 150,
      totalFloors: 3,
      totalTowers: 5,
      
      // Timeline
      startDate: new Date('2024-03-01'),
      expectedCompletion: new Date('2027-06-30'),
      launchDate: new Date('2024-03-01'),
      
      // Location
      location: 'Sarjapur Road',
      addressLine1: 'Survey No. 45/1, Sarjapur-Attibele Road',
      addressLine2: 'Haralur Village',
      landmark: 'Near Wipro Corporate Office',
      locality: 'Sarjapur',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '562125',
      latitude: 12.9063,
      longitude: 77.5857,
      
      // Developer
      developerId: 'DEV002',
      developerName: 'Green Valley Developers LLP',
      
      // Pricing
      priceRangeMin: 25000000,
      priceRangeMax: 55000000,
      baseRate: 8500,
      rateUnit: 'PER_SQFT',
      areaUnit: 'SQFT',
      
      // Statutory Rates
      gstPercentage: 5,
      stampDutyPercentage: 6,
      registrationPercentage: 1,
      
      // Progress
      constructionProgress: 20,
      
      // Visibility
      crmVisible: true,
      websiteVisible: true,
      brokerVisible: true,
      
      // Media
      amenities: JSON.stringify([
        'Private Garden', 'Clubhouse', 'Swimming Pool', 'Gym',
        'Spa & Wellness Center', 'Tennis Court', 'Basketball Court',
        'Children Play Area', 'Jogging Track', 'Cycling Track',
        'Pet Park', 'Outdoor Gym', 'Meditation Pavilion',
        'Barbecue Area', 'Party Lawn', 'Guest Suites',
        '24/7 Security', 'Video Door Phone', 'Solar Fencing',
        'Underground Cabling', 'Rainwater Harvesting'
      ]),
      specifications: JSON.stringify({
        flooring: 'Italian marble in Living/Dining, Engineered wood in Bedrooms',
        kitchen: 'Modular kitchen with premium appliances',
        bathrooms: 'Imported sanitary fittings, Luxury fixtures',
        doors: 'Teak wood main door, HDF doors internally',
        windows: 'Aluminium powder coated windows',
        electrical: 'Smart home automation, Modular switches',
        walls: 'Premium emulsion paint'
      }),
      brochure: 'https://storage.example.com/projects/gvv/brochure.pdf',
      brochureUrl: 'https://storage.example.com/projects/gvv/brochure.pdf',
      layoutUrl: 'https://storage.example.com/projects/gvv/layout.pdf',
      priceListUrl: 'https://storage.example.com/projects/gvv/price-list.pdf',
      projectImage: 'https://storage.example.com/projects/gvv/main-image.jpg',
      videoUrl: 'https://youtube.com/watch?v=gvv-video',
      virtualTourUrl: 'https://virtualtour.example.com/gvv',
    },
  });

  console.log(`   ✅ Created 2 enhanced projects\n`);

  // ============================================
  // 2. CREATE TOWERS FOR EACH PROJECT
  // ============================================
  console.log('🏢 Creating towers...');

  // Towers for Project 1 (Sunrise Heights) - 3 towers
  const towersProject1 = await Promise.all([
    prisma.tower.upsert({
      where: { projectId_code: { projectId: project1.id, code: 'SRH-A' } },
      update: {},
      create: {
        projectId: project1.id,
        name: 'Tower A - Sunrise',
        code: 'SRH-A',
        totalFloors: 15,
        unitsPerFloor: 4,
        totalUnits: 60,
        status: 'UNDER_CONSTRUCTION',
        startDate: new Date('2023-01-15'),
        expectedCompletion: new Date('2026-06-30'),
      },
    }),
    prisma.tower.upsert({
      where: { projectId_code: { projectId: project1.id, code: 'SRH-B' } },
      update: {},
      create: {
        projectId: project1.id,
        name: 'Tower B - Sunset',
        code: 'SRH-B',
        totalFloors: 15,
        unitsPerFloor: 4,
        totalUnits: 60,
        status: 'UNDER_CONSTRUCTION',
        startDate: new Date('2023-03-01'),
        expectedCompletion: new Date('2026-09-30'),
      },
    }),
    prisma.tower.upsert({
      where: { projectId_code: { projectId: project1.id, code: 'SRH-C' } },
      update: {},
      create: {
        projectId: project1.id,
        name: 'Tower C - Moonrise',
        code: 'SRH-C',
        totalFloors: 15,
        unitsPerFloor: 4,
        totalUnits: 60,
        status: 'PLANNING',
        startDate: new Date('2024-01-01'),
        expectedCompletion: new Date('2026-12-31'),
      },
    }),
  ]);

  // Towers for Project 2 (Green Valley Villas) - 5 clusters
  const towersProject2 = await Promise.all([
    prisma.tower.upsert({
      where: { projectId_code: { projectId: project2.id, code: 'GVV-A' } },
      update: {},
      create: {
        projectId: project2.id,
        name: 'Cluster A - Gardenia',
        code: 'GVV-A',
        totalFloors: 3,
        unitsPerFloor: 10,
        totalUnits: 30,
        status: 'UNDER_CONSTRUCTION',
        startDate: new Date('2024-03-01'),
        expectedCompletion: new Date('2026-12-31'),
      },
    }),
    prisma.tower.upsert({
      where: { projectId_code: { projectId: project2.id, code: 'GVV-B' } },
      update: {},
      create: {
        projectId: project2.id,
        name: 'Cluster B - Lavender',
        code: 'GVV-B',
        totalFloors: 3,
        unitsPerFloor: 10,
        totalUnits: 30,
        status: 'PLANNING',
        startDate: new Date('2024-06-01'),
        expectedCompletion: new Date('2027-03-31'),
      },
    }),
    prisma.tower.upsert({
      where: { projectId_code: { projectId: project2.id, code: 'GVV-C' } },
      update: {},
      create: {
        projectId: project2.id,
        name: 'Cluster C - Orchid',
        code: 'GVV-C',
        totalFloors: 3,
        unitsPerFloor: 10,
        totalUnits: 30,
        status: 'PLANNING',
        startDate: new Date('2024-09-01'),
        expectedCompletion: new Date('2027-06-30'),
      },
    }),
  ]);

  console.log(`   ✅ Created ${towersProject1.length + towersProject2.length} towers\n`);

  // ============================================
  // 3. CREATE PROPERTIES (60+ UNITS PER PROJECT)
  // ============================================
  console.log('🏠 Creating properties (60+ units per project)...');

  // Configuration definitions
  const configurations = [
    { name: '2BHK', area: 1200, bedrooms: 2, bathrooms: 2, balconies: 1, basePrice: 8500000 },
    { name: '2BHK Premium', area: 1350, bedrooms: 2, bathrooms: 2, balconies: 2, basePrice: 9800000 },
    { name: '3BHK', area: 1650, bedrooms: 3, bathrooms: 3, balconies: 2, basePrice: 12500000 },
    { name: '3BHK Study', area: 1900, bedrooms: 3, bathrooms: 3, balconies: 2, basePrice: 14500000 },
    { name: '4BHK', area: 2400, bedrooms: 4, bathrooms: 4, balconies: 3, basePrice: 18500000 },
    { name: '4BHK Duplex', area: 3200, bedrooms: 4, bathrooms: 5, balconies: 4, basePrice: 25000000 },
  ];
  const facings = ['East', 'West', 'North', 'South', 'North-East', 'South-West'];

  // Features per configuration
  const featuresByConfig: Record<string, string[]> = {
    '2BHK': ['Modular Kitchen', 'Wardrobes in all bedrooms', 'Vitrified flooring'],
    '2BHK Premium': ['Modular Kitchen', 'Wardrobes in all bedrooms', 'Vitrified flooring', 'Premium sanitary fittings', 'Additional balcony'],
    '3BHK': ['Modular Kitchen', 'Wardrobes in all bedrooms', 'Vitrified flooring', 'Premium sanitary fittings', 'Utility area'],
    '3BHK Study': ['Modular Kitchen', 'Wardrobes in all bedrooms', 'Vitrified flooring', 'Premium sanitary fittings', 'Study room', 'Utility area', 'Puja room'],
    '4BHK': ['Modular Kitchen', 'Walk-in wardrobes', 'Italian marble flooring', 'Premium sanitary fittings', 'Servant room', 'Utility area', 'Puja room'],
    '4BHK Duplex': ['Modular Kitchen', 'Walk-in wardrobes', 'Italian marble flooring', 'Premium sanitary fittings', 'Servant room with bath', 'Private terrace', 'Home automation', 'Puja room', 'Private lift lobby'],
  };

  let totalProperties = 0;

  // Create properties for Project 1 (Sunrise Heights)
  for (const tower of towersProject1) {
    console.log(`   Creating units for ${tower.name}...`);
    
    for (let floor = 1; floor <= 15; floor++) {
      for (let unit = 1; unit <= 4; unit++) {
        const configIndex = (floor + unit) % configurations.length;
        const config = configurations[configIndex];
        const facing = facings[(unit - 1) % facings.length];
        const unitNumber = `${tower.code.split('-')[1]}${String(floor).padStart(2, '0')}${String(unit).padStart(2, '0')}`;
        
        // Floor premium (higher floors cost more)
        const floorPremium = floor > 7 ? (floor - 7) * 50000 : 0;
        // Facing premium
        const facingPremium = (facing === 'East' || facing === 'North-East') ? 100000 : 0;
        const premium = floorPremium + facingPremium;
        
        const basePrice = config.basePrice + premium;
        const plcCharges = facingPremium;
        const totalAmount = basePrice + plcCharges;
        const pricePerSqFt = Math.round(totalAmount / config.area);

        // Status distribution (more variety)
        let status = 'AVAILABLE';
        let blockedFor = null;
        let blockStatus = null;
        let blockedAt = null;
        let blockExpiresAt = null;
        let customerId = null;
        let soldAt = null;
        let bookedAt = null;
        
        const rand = Math.random();
        if (rand < 0.15) {
          status = 'BOOKED';
          bookedAt = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000);
        } else if (rand < 0.20) {
          status = 'SOLD';
          soldAt = new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000);
        } else if (rand < 0.25) {
          status = 'BLOCKED';
          blockedFor = `Customer ${Math.floor(Math.random() * 1000)}`;
          blockStatus = 'Awaiting booking confirmation';
          blockedAt = new Date();
          blockExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        } else if (rand < 0.28) {
          status = 'RESERVED';
        }

        await prisma.property.upsert({
          where: { towerId_unitNumber: { towerId: tower.id, unitNumber } },
          update: {},
          create: {
            projectId: project1.id,
            towerId: tower.id,
            unitNumber,
            configuration: config.name,
            type: 'Apartment',
            status: status as any,
            
            // Area
            area: config.area,
            areaUnit: 'SQFT',
            carpetArea: config.area * 0.7,
            builtUpArea: config.area * 0.85,
            superBuiltUpArea: config.area * 1.1,
            
            // Unit details
            facing,
            bedrooms: config.bedrooms,
            bathrooms: config.bathrooms,
            balconies: config.balconies,
            parkingSlots: config.bedrooms > 3 ? 2 : 1,
            floorNumber: floor,
            
            // Pricing
            basePrice: config.basePrice,
            currentPrice: basePrice,
            premium,
            pricePerSqFt,
            totalAmount,
            plcCharges,
            gstPercentage: 5,
            maintenanceCharges: config.area * 4,
            
            // Blocking/Booking details
            blockedFor,
            blockStatus,
            blockedAt,
            blockExpiresAt,
            soldAt,
            bookedAt,
            
            // Features
            features: JSON.stringify(featuresByConfig[config.name] || []),
            
            // Possession
            expectedDelivery: tower.expectedCompletion,
          },
        });
        totalProperties++;
      }
    }
  }

  // Create properties for Project 2 (Green Valley Villas)
  const villaConfigs = [
    { name: '3BHK Villa', area: 2400, bedrooms: 3, bathrooms: 3, balconies: 2, basePrice: 25000000 },
    { name: '4BHK Villa', area: 3200, bedrooms: 4, bathrooms: 4, balconies: 3, basePrice: 35000000 },
    { name: '4BHK Villa Premium', area: 4000, bedrooms: 4, bathrooms: 5, balconies: 4, basePrice: 45000000 },
    { name: '5BHK Villa', area: 5000, bedrooms: 5, bathrooms: 5, balconies: 4, basePrice: 55000000 },
  ];

  for (const tower of towersProject2) {
    console.log(`   Creating units for ${tower.name}...`);
    
    for (let floor = 0; floor < 3; floor++) {
      for (let unit = 1; unit <= 10; unit++) {
        const configIndex = (floor + unit) % villaConfigs.length;
        const config = villaConfigs[configIndex];
        const facing = facings[(unit - 1) % facings.length];
        const unitNumber = `${tower.code.split('-')[1]}-${String(unit).padStart(2, '0')}`;
        
        // Plot premium based on unit number (corner units cost more)
        const plotPremium = (unit === 1 || unit === 10) ? 500000 : 0;
        const facingPremium = (facing === 'East' || facing === 'North-East') ? 300000 : 0;
        const premium = plotPremium + facingPremium;
        
        const basePrice = config.basePrice + premium;
        const plcCharges = facingPremium;
        const totalAmount = basePrice + plcCharges;
        const pricePerSqFt = Math.round(totalAmount / config.area);

        // Status distribution
        let status = 'AVAILABLE';
        let blockedFor = null;
        let blockStatus = null;
        let blockedAt = null;
        let blockExpiresAt = null;
        let soldAt = null;
        let bookedAt = null;
        
        const rand = Math.random();
        if (rand < 0.10) {
          status = 'BOOKED';
          bookedAt = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000);
        } else if (rand < 0.15) {
          status = 'SOLD';
          soldAt = new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000);
        } else if (rand < 0.20) {
          status = 'BLOCKED';
          blockedFor = `Customer ${Math.floor(Math.random() * 1000)}`;
          blockStatus = 'Awaiting booking confirmation';
          blockedAt = new Date();
          blockExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        }

        const villaFeatures = [
          'Private Garden', 'Modular Kitchen', 'Walk-in wardrobes',
          'Italian marble flooring', 'Premium sanitary fittings', 'Servant quarter',
          'Utility area', 'Puja room', 'Private terrace', 'Car porch for 2 cars'
        ];

        await prisma.property.upsert({
          where: { towerId_unitNumber: { towerId: tower.id, unitNumber } },
          update: {},
          create: {
            projectId: project2.id,
            towerId: tower.id,
            unitNumber,
            configuration: config.name,
            type: 'Villa',
            status: status as any,
            
            // Area
            area: config.area,
            areaUnit: 'SQFT',
            carpetArea: config.area * 0.75,
            builtUpArea: config.area * 0.9,
            superBuiltUpArea: config.area * 1.2,
            
            // Unit details
            facing,
            bedrooms: config.bedrooms,
            bathrooms: config.bathrooms,
            balconies: config.balconies,
            parkingSlots: 2,
            floorNumber: floor,
            
            // Pricing
            basePrice: config.basePrice,
            currentPrice: basePrice,
            premium,
            pricePerSqFt,
            totalAmount,
            plcCharges,
            gstPercentage: 5,
            maintenanceCharges: config.area * 5,
            
            // Blocking/Booking details
            blockedFor,
            blockStatus,
            blockedAt,
            blockExpiresAt,
            soldAt,
            bookedAt,
            
            // Features
            features: JSON.stringify(villaFeatures),
            
            // Possession
            expectedDelivery: tower.expectedCompletion,
          },
        });
        totalProperties++;
      }
    }
  }

  console.log(`   ✅ Created ${totalProperties} properties\n`);

  // ============================================
  // 4. CREATE PROJECT DOCUMENTS
  // ============================================
  console.log('📄 Creating project documents...');

  const documentTypes = [
    { type: 'BROCHURE', name: 'Project Brochure', suffix: 'brochure' },
    { type: 'FLOOR_PLAN', name: 'Floor Plans', suffix: 'floor-plans' },
    { type: 'RERA', name: 'RERA Certificate', suffix: 'rera' },
    { type: 'LEGAL', name: 'Legal Documents', suffix: 'legal' },
    { type: 'PRICE_LIST', name: 'Price List', suffix: 'price-list' },
  ];

  for (const project of [project1, project2]) {
    for (const doc of documentTypes) {
      await prisma.projectDocument.create({
        data: {
          projectId: project.id,
          name: `${project.name} - ${doc.name}`,
          type: doc.type,
          fileUrl: `https://storage.example.com/projects/${project.code.toLowerCase()}/${doc.suffix}.pdf`,
          fileSize: Math.floor(Math.random() * 5000000) + 500000, // 0.5MB - 5MB
          uploadedById: adminUser?.id,
        },
      });
    }
  }

  console.log(`   ✅ Created ${documentTypes.length * 2} project documents\n`);

  // ============================================
  // 5. CREATE PROPERTY STATUS HISTORY
  // ============================================
  console.log('📋 Creating property status history...');

  // Get some properties that have status changes
  const bookedProperties = await prisma.property.findMany({
    where: { status: { in: ['BOOKED', 'SOLD'] } },
    take: 20,
  });

  for (const prop of bookedProperties) {
    // Create status history entries
    await prisma.propertyStatusHistory.create({
      data: {
        propertyId: prop.id,
        previousStatus: 'AVAILABLE',
        newStatus: prop.status,
        changedById: adminUser?.id,
        notes: `Unit ${prop.unitNumber} status changed from AVAILABLE to ${prop.status}`,
        createdAt: prop.bookedAt || prop.soldAt || new Date(),
      },
    });

    if (prop.status === 'SOLD') {
      await prisma.propertyStatusHistory.create({
        data: {
          propertyId: prop.id,
          previousStatus: 'BOOKED',
          newStatus: 'SOLD',
          changedById: adminUser?.id,
          notes: `Unit ${prop.unitNumber} registration completed`,
          createdAt: prop.soldAt || new Date(),
        },
      });
    }
  }

  // Create status history for blocked properties
  const blockedProperties = await prisma.property.findMany({
    where: { status: 'BLOCKED' },
    take: 5,
  });

  for (const prop of blockedProperties) {
    await prisma.propertyStatusHistory.create({
      data: {
        propertyId: prop.id,
        previousStatus: 'AVAILABLE',
        newStatus: 'BLOCKED',
        changedById: salesUsers[0]?.id,
        notes: `Unit blocked for ${prop.blockedFor}. Reason: ${prop.blockStatus}`,
        createdAt: prop.blockedAt || new Date(),
      },
    });
  }

  console.log(`   ✅ Created status history for ${bookedProperties.length + blockedProperties.length} properties\n`);

  // ============================================
  // SUMMARY
  // ============================================
  console.log('═══════════════════════════════════════════════════════════');
  console.log('       🎉 ENHANCED PROJECTS & INVENTORY SEED COMPLETE       ');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
  console.log('📊 Data Created:');
  console.log('   • 2 Projects with enhanced fields');
  console.log('     - Sunrise Heights (180 units, 3 towers)');
  console.log('     - Green Valley Villas (90 units, 3 clusters)');
  console.log(`   • ${towersProject1.length + towersProject2.length} Towers`);
  console.log(`   • ${totalProperties} Properties (60+ per project)`);
  console.log(`   • ${documentTypes.length * 2} Project Documents`);
  console.log(`   • Property Status History for all transactions`);
  console.log('');
  console.log('📍 Project 1: Sunrise Heights');
  console.log(`   • Location: Whitefield, Bangalore`);
  console.log(`   • Towers: ${towersProject1.length}`);
  console.log(`   • Units: 180 apartments`);
  console.log(`   • Price Range: ₹85L - ₹2.5Cr`);
  console.log('');
  console.log('📍 Project 2: Green Valley Villas');
  console.log(`   • Location: Sarjapur Road, Bangalore`);
  console.log(`   • Clusters: ${towersProject2.length}`);
  console.log(`   • Units: 90 villas`);
  console.log(`   • Price Range: ₹2.5Cr - ₹5.5Cr`);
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
