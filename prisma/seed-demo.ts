// ============================================
// DEMO DATA SEED SCRIPT
// Creates realistic sample data for the ERP
// ============================================

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const PROJECTS = [
  {
    name: 'Prestige Lakeside',
    code: 'PL-001',
    description: 'Premium lakefront residential township with modern amenities',
    type: 'Residential',
    status: 'LAUNCHED',
    reraNumber: 'RERA/BLR/2023/001',
    totalArea: 500000,
    totalUnits: 500,
    totalFloors: 20,
    location: 'Whitefield',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: '560066',
    developerName: 'Prestige Group',
    priceRangeMin: 8500000,
    priceRangeMax: 25000000,
  },
  {
    name: 'Brigade Gateway',
    code: 'BG-001',
    description: 'Integrated township with commercial and residential spaces',
    type: 'Mixed-use',
    status: 'UNDER_CONSTRUCTION',
    reraNumber: 'RERA/BLR/2023/002',
    totalArea: 750000,
    totalUnits: 800,
    totalFloors: 30,
    location: 'Rajajinagar',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: '560010',
    developerName: 'Brigade Enterprises',
    priceRangeMin: 12000000,
    priceRangeMax: 45000000,
  },
  {
    name: 'Sobha Dream Acres',
    code: 'SD-001',
    description: 'Affordable luxury apartments with world-class amenities',
    type: 'Residential',
    status: 'READY_TO_MOVE',
    reraNumber: 'RERA/BLR/2022/003',
    totalArea: 400000,
    totalUnits: 400,
    totalFloors: 15,
    location: 'Panathur',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: '560087',
    developerName: 'Sobha Limited',
    priceRangeMin: 6500000,
    priceRangeMax: 18000000,
  },
];

const LEAD_NAMES = [
  'Rajesh Kumar', 'Priya Sharma', 'Amit Patel', 'Neha Gupta', 'Vikram Singh',
  'Anjali Reddy', 'Suresh Nair', 'Kavitha Iyer', 'Rahul Mehta', 'Deepa Rao',
  'Arjun Menon', 'Shruti Desai', 'Kiran Joshi', 'Meera Pillai', 'Sanjay Varma',
  'Pooja Bhat', 'Ramesh Choudhury', 'Sunita Agarwal', 'Anil Shetty', 'Rekha Murthy',
];

const LEAD_SOURCES = ['Website', 'Walk-in', 'Referral', 'Channel Partner', 'Social Media', 'Google Ads', 'Newspaper', 'Exhibition'];

async function main() {
  console.log('Starting demo data seed...\n');

  // 1. Create Projects
  console.log('Creating projects...');
  const projectMap: Record<string, string> = {};
  
  for (const project of PROJECTS) {
    const created = await prisma.project.create({
      data: project,
    });
    projectMap[project.code] = created.id;
    console.log(`  Created project: ${project.name}`);
  }

  // 2. Create Towers
  console.log('\nCreating towers...');
  const towerMap: Record<string, string> = {};
  
  for (const [projectCode, projectId] of Object.entries(projectMap)) {
    for (let i = 1; i <= 3; i++) {
      const tower = await prisma.tower.create({
        data: {
          projectId,
          name: `Tower ${String.fromCharCode(64 + i)}`,
          code: `${projectCode}-T${i}`,
          totalFloors: projectCode === 'BG-001' ? 30 : projectCode === 'PL-001' ? 20 : 15,
          unitsPerFloor: 6,
          totalUnits: projectCode === 'BG-001' ? 180 : projectCode === 'PL-001' ? 120 : 90,
          status: i === 1 ? 'COMPLETED' : 'UNDER_CONSTRUCTION',
        },
      });
      towerMap[tower.code] = tower.id;
      console.log(`  Created tower: ${tower.name} in ${projectCode}`);
    }
  }

  // 3. Create Properties/Units
  console.log('\nCreating properties...');
  let propertyCount = 0;
  
  for (const [towerCode, towerId] of Object.entries(towerMap)) {
    const tower = await prisma.tower.findUnique({
      where: { id: towerId },
      include: { project: true },
    });
    
    if (!tower) continue;
    
    const configs = ['1BHK', '2BHK', '2BHK', '3BHK', '3BHK', '4BHK'];
    const areas = [650, 950, 1100, 1350, 1550, 2100];
    const prices = tower.project.priceRangeMin;
    
    for (let floor = 1; floor <= Math.min(tower.totalFloors, 10); floor++) {
      for (let unit = 1; unit <= tower.unitsPerFloor; unit++) {
        const configIndex = (floor + unit) % configs.length;
        const basePrice = prices + (areas[configIndex] * 5000) + (floor * 50000);
        
        // Determine status
        let status = 'AVAILABLE';
        if (Math.random() < 0.3) status = 'BOOKED';
        else if (Math.random() < 0.1) status = 'BLOCKED';
        
        await prisma.property.create({
          data: {
            projectId: tower.projectId,
            towerId,
            unitNumber: `${floor}${String.fromCharCode(64 + unit).padStart(2, '0')}`,
            configuration: configs[configIndex],
            type: 'Apartment',
            status,
            area: areas[configIndex],
            carpetArea: areas[configIndex] * 0.7,
            builtUpArea: areas[configIndex] * 0.85,
            facing: ['North', 'South', 'East', 'West'][unit % 4],
            bedrooms: parseInt(configs[configIndex][0]),
            bathrooms: parseInt(configs[configIndex][0]) + 1,
            balconies: 1,
            parkingSlots: 1,
            floorNumber: floor,
            basePrice,
            currentPrice: basePrice * 1.05,
            premium: floor > 10 ? (floor - 10) * 25000 : 0,
            pricePerSqFt: basePrice / areas[configIndex],
            totalAmount: basePrice * 1.1,
            gstPercentage: 5,
          },
        });
        propertyCount++;
      }
    }
  }
  console.log(`  Created ${propertyCount} properties`);

  // 4. Create Leads
  console.log('\nCreating leads...');
  const leadIds: string[] = [];
  const adminUser = await prisma.user.findFirst();
  
  for (let i = 0; i < 50; i++) {
    const name = LEAD_NAMES[i % LEAD_NAMES.length];
    const source = LEAD_SOURCES[Math.floor(Math.random() * LEAD_SOURCES.length)];
    const status = ['NEW', 'CONTACTED', 'INTERESTED', 'SITE_VISIT', 'NEGOTIATION', 'BOOKED', 'LOST'][Math.floor(Math.random() * 7)];
    
    const lead = await prisma.lead.create({
      data: {
        name: `${name} ${i + 1}`,
        email: `lead${i + 1}@demo.com`,
        phone: `+91-98${String(Math.floor(Math.random() * 100000000)).padStart(8, '0')}`,
        source,
        status,
        stage: status === 'BOOKED' ? 'HOT' : status === 'LOST' ? 'COLD' : 'WARM',
        priority: ['HIGH', 'MEDIUM', 'LOW'][Math.floor(Math.random() * 3)],
        interestedIn: ['Purchase', 'Investment'][Math.floor(Math.random() * 2)],
        propertyType: ['1BHK', '2BHK', '3BHK', '4BHK'][Math.floor(Math.random() * 4)],
        budgetMin: 5000000 + Math.floor(Math.random() * 10) * 1000000,
        budgetMax: 15000000 + Math.floor(Math.random() * 20) * 1000000,
        preferredLocation: ['Whitefield', 'Electronic City', 'Marathahalli', 'HSR Layout'][Math.floor(Math.random() * 4)],
        assignedToId: adminUser?.id,
        projectId: Object.values(projectMap)[Math.floor(Math.random() * Object.values(projectMap).length)],
        notes: `Lead from ${source}. Interested in property investment.`,
        score: Math.floor(Math.random() * 100),
      },
    });
    leadIds.push(lead.id);
  }
  console.log(`  Created ${leadIds.length} leads`);

  // 5. Create Lead Activities
  console.log('\nCreating lead activities...');
  let activityCount = 0;
  
  for (const leadId of leadIds.slice(0, 30)) {
    const activityTypes = ['CALL', 'EMAIL', 'WHATSAPP', 'NOTE'];
    const numActivities = Math.floor(Math.random() * 3) + 1;
    
    for (let i = 0; i < numActivities; i++) {
      await prisma.leadActivity.create({
        data: {
          leadId,
          type: activityTypes[Math.floor(Math.random() * activityTypes.length)],
          subject: `Follow-up discussion ${i + 1}`,
          description: 'Discussed property requirements and scheduled site visit.',
          outcome: 'INTERESTED',
        },
      });
      activityCount++;
    }
  }
  console.log(`  Created ${activityCount} lead activities`);

  // 6. Create Construction Phases
  console.log('\nCreating construction phases...');
  
  for (const [projectCode, projectId] of Object.entries(projectMap)) {
    const phases = [
      { name: 'Foundation', progress: 100, status: 'COMPLETED' },
      { name: 'Structure', progress: 85, status: 'IN_PROGRESS' },
      { name: 'Brickwork', progress: 40, status: 'IN_PROGRESS' },
      { name: 'Plumbing & Electrical', progress: 10, status: 'IN_PROGRESS' },
      { name: 'Finishing', progress: 0, status: 'NOT_STARTED' },
    ];
    
    for (let i = 0; i < phases.length; i++) {
      await prisma.constructionPhase.create({
        data: {
          projectId,
          name: phases[i].name,
          phaseNumber: i + 1,
          progress: phases[i].progress,
          status: phases[i].status,
          startDate: new Date(Date.now() - (5 - i) * 90 * 24 * 60 * 60 * 1000),
        },
      });
    }
  }
  console.log('  Created construction phases for all projects');

  // 7. Create some Tasks
  console.log('\nCreating tasks...');
  
  if (adminUser) {
    const taskTypes = ['FOLLOW_UP', 'DOCUMENT_COLLECTION', 'PAYMENT_REMINDER', 'SITE_VISIT'];
    
    for (let i = 0; i < 15; i++) {
      await prisma.task.create({
        data: {
          title: `${taskTypes[i % taskTypes.length]} Task ${i + 1}`,
          description: 'Task description for follow-up',
          type: taskTypes[i % taskTypes.length],
          priority: ['HIGH', 'MEDIUM', 'LOW'][i % 3],
          assignedToId: adminUser.id,
          dueDate: new Date(Date.now() + (i - 7) * 24 * 60 * 60 * 1000),
          status: i < 5 ? 'COMPLETED' : i < 10 ? 'IN_PROGRESS' : 'PENDING',
        },
      });
    }
  }
  console.log('  Created 15 tasks');

  // 8. Create Notifications
  console.log('\nCreating notifications...');
  
  if (adminUser) {
    const notifications = [
      { title: 'New Lead Assigned', message: 'A new lead has been assigned to you', type: 'INFO' },
      { title: 'Payment Received', message: 'Payment of ₹5,00,000 received', type: 'SUCCESS' },
      { title: 'Booking Confirmed', message: 'Booking for Unit A-101 has been confirmed', type: 'SUCCESS' },
      { title: 'Follow-up Reminder', message: 'Follow-up with lead scheduled for today', type: 'WARNING' },
    ];
    
    for (const notif of notifications) {
      await prisma.notification.create({
        data: {
          userId: adminUser.id,
          ...notif,
          category: 'SYSTEM',
        },
      });
    }
  }
  console.log('  Created 4 notifications');

  console.log('\n========================================');
  console.log('Demo Data Seed Complete!');
  console.log('========================================');
  console.log(`Projects: ${Object.keys(projectMap).length}`);
  console.log(`Towers: ${Object.keys(towerMap).length}`);
  console.log(`Properties: ${propertyCount}`);
  console.log(`Leads: ${leadIds.length}`);
  console.log(`Activities: ${activityCount}`);
  console.log('========================================\n');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
