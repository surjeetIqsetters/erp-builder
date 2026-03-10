// ============================================
// COMPREHENSIVE API ROUTES
// Real Estate ERP - All modules
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// ============================================
// RESPONSE HELPERS
// ============================================

const success = (data: unknown, message?: string) => NextResponse.json({
  success: true,
  message,
  data,
});

const error = (message: string, code?: string, status = 400) => NextResponse.json({
  success: false,
  error: { code: code || 'ERROR', message },
}, { status });

// ============================================
// DASHBOARD STATISTICS
// ============================================

async function getDashboardStats() {
  const [
    totalLeads,
    newLeads,
    totalProperties,
    availableProperties,
    bookedProperties,
    totalBookings,
    totalRevenue,
    pendingPayments,
    activeProjects,
    tasksPending,
    leadsByStatus,
    propertiesByConfig,
  ] = await Promise.all([
    db.lead.count(),
    db.lead.count({ where: { status: 'NEW' } }),
    db.property.count(),
    db.property.count({ where: { status: 'AVAILABLE' } }),
    db.property.count({ where: { status: 'BOOKED' } }),
    db.booking.count(),
    db.booking.aggregate({ _sum: { totalAmount: true } }),
    db.payment.count({ where: { status: 'PENDING' } }),
    db.project.count({ where: { status: 'LAUNCHED' } }),
    db.task.count({ where: { status: 'PENDING' } }),
    db.lead.groupBy({ by: ['status'], _count: true }),
    db.property.groupBy({ by: ['configuration'], _count: true }),
  ]);

  return {
    leads: { total: totalLeads, new: newLeads, byStatus: leadsByStatus },
    properties: { 
      total: totalProperties, 
      available: availableProperties, 
      booked: bookedProperties,
      byConfig: propertiesByConfig,
    },
    bookings: { total: totalBookings, revenue: totalRevenue._sum.totalAmount || 0 },
    payments: { pending: pendingPayments },
    projects: { active: activeProjects },
    tasks: { pending: tasksPending },
  };
}

// ============================================
// MAIN API HANDLER
// ============================================

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const moduleName = searchParams.get('module');
  const id = searchParams.get('id');

  try {
    switch (moduleName) {
      case 'dashboard':
        return success(await getDashboardStats());

      case 'projects':
        if (id) {
          const project = await db.project.findUnique({
            where: { id },
            include: {
              towers: true,
              properties: { take: 20 },
              constructions: { orderBy: { phaseNumber: 'asc' } },
            },
          });
          return project ? success(project) : error('Project not found', 'NOT_FOUND', 404);
        }
        const projects = await db.project.findMany({
          include: { _count: { select: { towers: true, properties: true } } },
          orderBy: { createdAt: 'desc' },
        });
        return success(projects);

      case 'properties': {
        const propFilters: Record<string, string | null> = {};
        if (searchParams.get('status')) propFilters.status = searchParams.get('status');
        if (searchParams.get('projectId')) propFilters.projectId = searchParams.get('projectId');
        if (searchParams.get('configuration')) propFilters.configuration = searchParams.get('configuration');
        
        const properties = await db.property.findMany({
          where: propFilters,
          include: {
            project: { select: { name: true, code: true } },
            tower: { select: { name: true, code: true } },
          },
          orderBy: [{ floorNumber: 'asc' }, { unitNumber: 'asc' }],
          take: 100,
        });
        return success(properties);
      }

      case 'leads': {
        const leadFilters: Record<string, string | null> = {};
        if (searchParams.get('status')) leadFilters.status = searchParams.get('status');
        if (searchParams.get('stage')) leadFilters.stage = searchParams.get('stage');
        if (searchParams.get('priority')) leadFilters.priority = searchParams.get('priority');
        
        if (id) {
          const lead = await db.lead.findUnique({
            where: { id },
            include: {
              project: { select: { name: true } },
              activities: { orderBy: { createdAt: 'desc' }, take: 20 },
              siteVisits: { orderBy: { scheduledDate: 'desc' } },
            },
          });
          return lead ? success(lead) : error('Lead not found', 'NOT_FOUND', 404);
        }
        
        const leads = await db.lead.findMany({
          where: leadFilters,
          include: { project: { select: { name: true } } },
          orderBy: { createdAt: 'desc' },
          take: 100,
        });
        return success(leads);
      }

      case 'bookings': {
        const bookings = await db.booking.findMany({
          include: {
            property: { include: { project: { select: { name: true } } } },
            payments: { orderBy: { dueDate: 'asc' } },
          },
          orderBy: { bookingDate: 'desc' },
          take: 50,
        });
        return success(bookings);
      }

      case 'payments': {
        const paymentFilters: Record<string, string | null> = {};
        if (searchParams.get('status')) paymentFilters.status = searchParams.get('status');
        
        const payments = await db.payment.findMany({
          where: paymentFilters,
          include: {
            booking: {
              include: { property: { select: { unitNumber: true, configuration: true } } },
            },
          },
          orderBy: { dueDate: 'asc' },
          take: 100,
        });
        return success(payments);
      }

      case 'construction': {
        const constructionPhases = await db.constructionPhase.findMany({
          where: searchParams.get('projectId') ? { projectId: searchParams.get('projectId')! } : {},
          include: {
            project: { select: { name: true } },
            updates: { orderBy: { createdAt: 'desc' }, take: 5 },
          },
          orderBy: [{ projectId: 'asc' }, { phaseNumber: 'asc' }],
        });
        return success(constructionPhases);
      }

      case 'tasks': {
        const taskFilters: Record<string, string | null> = {};
        if (searchParams.get('status')) taskFilters.status = searchParams.get('status');
        
        const tasks = await db.task.findMany({
          where: taskFilters,
          orderBy: { dueDate: 'asc' },
          take: 50,
        });
        return success(tasks);
      }

      case 'notifications': {
        const notifications = await db.notification.findMany({
          orderBy: { createdAt: 'desc' },
          take: 20,
        });
        return success(notifications);
      }

      case 'users': {
        const users = await db.user.findMany({
          include: {
            userRoles: { include: { role: { select: { name: true, code: true, type: true } } } },
            employeeProfile: true,
            customerProfile: true,
            channelPartnerProfile: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 50,
        });
        return success(users.map(u => ({ ...u, passwordHash: undefined })));
      }

      case 'roles': {
        const roles = await db.role.findMany({
          include: { _count: { select: { userRoles: true, rolePermissions: true } } },
          orderBy: { level: 'asc' },
        });
        return success(roles);
      }

      default:
        return error('Invalid module specified', 'INVALID_MODULE');
    }
  } catch (err) {
    console.error('API Error:', err);
    return error('Internal server error', 'SERVER_ERROR', 500);
  }
}

// ============================================
// VALIDATION HELPERS
// ============================================

const validateRequired = (body: Record<string, unknown>, fields: string[]): string | null => {
  for (const field of fields) {
    if (!body[field]) {
      return `${field} is required`;
    }
  }
  return null;
};

const parseNumber = (value: unknown): number | undefined => {
  if (value === null || value === undefined || value === '') return undefined;
  const num = parseFloat(String(value));
  return isNaN(num) ? undefined : num;
};

const parseDate = (value: unknown): Date | undefined => {
  if (!value) return undefined;
  const date = new Date(String(value));
  return isNaN(date.getTime()) ? undefined : date;
};

// ============================================
// POST - CREATE OPERATIONS
// ============================================

export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const moduleName = searchParams.get('module');

  try {
    const body = await request.json();

    switch (moduleName) {
      // ============================================
      // PROJECTS CREATE
      // ============================================
      case 'projects': {
        const validationError = validateRequired(body, ['name', 'code', 'type', 'city', 'location', 'totalUnits', 'developerName']);
        if (validationError) return error(validationError, 'VALIDATION_ERROR');

        const newProject = await db.project.create({
          data: {
            name: String(body.name),
            code: String(body.code),
            description: body.description ? String(body.description) : null,
            type: String(body.type),
            status: String(body.status || 'PLANNING'),
            city: String(body.city),
            location: String(body.location),
            totalUnits: parseInt(String(body.totalUnits)),
            totalFloors: body.totalFloors ? parseInt(String(body.totalFloors)) : 0,
            totalArea: parseNumber(body.totalArea) || 0,
            priceRangeMin: parseNumber(body.priceRangeMin) || 0,
            priceRangeMax: parseNumber(body.priceRangeMax) || 0,
            developerName: String(body.developerName),
            reraNumber: body.reraNumber ? String(body.reraNumber) : null,
            startDate: parseDate(body.startDate),
            expectedCompletion: parseDate(body.expectedCompletion),
          },
        });
        return success(newProject, 'Project created successfully');
      }

      // ============================================
      // PROPERTIES CREATE
      // ============================================
      case 'properties': {
        const validationError = validateRequired(body, ['projectId', 'unitNumber', 'configuration', 'type', 'floorNumber', 'basePrice']);
        if (validationError) return error(validationError, 'VALIDATION_ERROR');

        const newProperty = await db.property.create({
          data: {
            projectId: String(body.projectId),
            towerId: body.towerId ? String(body.towerId) : null,
            unitNumber: String(body.unitNumber),
            configuration: String(body.configuration),
            type: String(body.type),
            status: String(body.status || 'AVAILABLE'),
            floorNumber: parseInt(String(body.floorNumber)),
            area: parseNumber(body.area) || 0,
            carpetArea: parseNumber(body.carpetArea),
            builtUpArea: parseNumber(body.builtUpArea),
            superBuiltUpArea: parseNumber(body.superBuiltUpArea),
            bedrooms: body.bedrooms ? parseInt(String(body.bedrooms)) : null,
            bathrooms: body.bathrooms ? parseInt(String(body.bathrooms)) : null,
            balconies: body.balconies ? parseInt(String(body.balconies)) : null,
            facing: body.facing ? String(body.facing) : null,
            basePrice: parseNumber(body.basePrice) || 0,
            currentPrice: parseNumber(body.currentPrice) || parseNumber(body.basePrice) || 0,
            pricePerSqFt: parseNumber(body.pricePerSqFt) || 0,
            totalAmount: parseNumber(body.totalAmount) || 0,
            premium: parseNumber(body.premium) || 0,
            plcCharges: parseNumber(body.plcCharges) || 0,
            gstPercentage: parseNumber(body.gstPercentage) || 5,
            maintenanceCharges: parseNumber(body.maintenanceCharges) || 0,
          },
        });
        return success(newProperty, 'Property created successfully');
      }

      // ============================================
      // LEADS CREATE
      // ============================================
      case 'leads': {
        const validationError = validateRequired(body, ['name', 'phone']);
        if (validationError) return error(validationError, 'VALIDATION_ERROR');

        const newLead = await db.lead.create({
          data: {
            name: String(body.name),
            email: body.email ? String(body.email) : null,
            phone: String(body.phone),
            alternatePhone: body.alternatePhone ? String(body.alternatePhone) : null,
            source: String(body.source || 'Website'),
            subSource: body.subSource ? String(body.subSource) : null,
            campaign: body.campaign ? String(body.campaign) : null,
            interestedIn: body.interestedIn ? String(body.interestedIn) : null,
            propertyType: body.propertyType ? String(body.propertyType) : null,
            budgetMin: parseNumber(body.budgetMin),
            budgetMax: parseNumber(body.budgetMax),
            preferredLocation: body.preferredLocation ? String(body.preferredLocation) : null,
            preferredSize: body.preferredSize ? String(body.preferredSize) : null,
            notes: body.notes ? String(body.notes) : null,
            projectId: body.projectId ? String(body.projectId) : null,
            propertyId: body.propertyId ? String(body.propertyId) : null,
            channelPartnerId: body.channelPartnerId ? String(body.channelPartnerId) : null,
            status: 'NEW',
            stage: 'PROSPECT',
            priority: String(body.priority || 'MEDIUM'),
          },
        });
        return success(newLead, 'Lead created successfully');
      }

      // ============================================
      // BOOKINGS CREATE
      // ============================================
      case 'bookings': {
        const validationError = validateRequired(body, ['propertyId', 'baseAmount', 'totalAmount', 'bookingAmount']);
        if (validationError) return error(validationError, 'VALIDATION_ERROR');

        const bookingNumber = `BK${Date.now().toString(36).toUpperCase()}`;
        
        const newBooking = await db.booking.create({
          data: {
            bookingNumber,
            propertyId: String(body.propertyId),
            customerId: body.customerId ? String(body.customerId) : 'guest',
            salesPersonId: body.salesPersonId ? String(body.salesPersonId) : null,
            channelPartnerId: body.channelPartnerId ? String(body.channelPartnerId) : null,
            baseAmount: parseNumber(body.baseAmount) || 0,
            plcAmount: parseNumber(body.plcAmount) || 0,
            otherCharges: parseNumber(body.otherCharges) || 0,
            gstAmount: parseNumber(body.gstAmount) || 0,
            totalAmount: parseNumber(body.totalAmount) || 0,
            discountAmount: parseNumber(body.discountAmount) || 0,
            discountReason: body.discountReason ? String(body.discountReason) : null,
            bookingAmount: parseNumber(body.bookingAmount) || 0,
            bookingDate: parseDate(body.bookingDate) || new Date(),
            paymentPlanType: String(body.paymentPlanType || 'CONSTRUCTION_LINKED'),
            paymentPlanDetails: body.paymentPlanDetails ? JSON.stringify(body.paymentPlanDetails) : null,
            status: 'PENDING',
            notes: body.notes ? String(body.notes) : null,
          },
        });
        return success(newBooking, 'Booking created successfully');
      }

      // ============================================
      // PAYMENTS CREATE
      // ============================================
      case 'payments': {
        const validationError = validateRequired(body, ['bookingId', 'dueAmount', 'dueDate']);
        if (validationError) return error(validationError, 'VALIDATION_ERROR');

        const paymentNumber = `PAY${Date.now().toString(36).toUpperCase()}`;
        
        const newPayment = await db.payment.create({
          data: {
            paymentNumber,
            bookingId: String(body.bookingId),
            paymentType: String(body.paymentType || 'INSTALLMENT'),
            installmentNumber: body.installmentNumber ? parseInt(String(body.installmentNumber)) : null,
            dueAmount: parseNumber(body.dueAmount) || 0,
            paidAmount: 0,
            outstandingAmount: parseNumber(body.dueAmount) || 0,
            dueDate: parseDate(body.dueDate) || new Date(),
            status: 'PENDING',
            notes: body.notes ? String(body.notes) : null,
          },
        });
        return success(newPayment, 'Payment record created successfully');
      }

      // ============================================
      // TASKS CREATE
      // ============================================
      case 'tasks': {
        const validationError = validateRequired(body, ['title', 'dueDate']);
        if (validationError) return error(validationError, 'VALIDATION_ERROR');

        const newTask = await db.task.create({
          data: {
            title: String(body.title),
            description: body.description ? String(body.description) : null,
            type: String(body.type || 'OTHER'),
            priority: String(body.priority || 'MEDIUM'),
            assignedToId: body.assignedToId ? String(body.assignedToId) : null,
            assignedById: body.assignedById ? String(body.assignedById) : null,
            relatedEntityType: body.relatedEntityType ? String(body.relatedEntityType) : null,
            relatedEntityId: body.relatedEntityId ? String(body.relatedEntityId) : null,
            dueDate: parseDate(body.dueDate) || new Date(),
            status: 'PENDING',
          },
        });
        return success(newTask, 'Task created successfully');
      }

      // ============================================
      // ACTIVITIES CREATE
      // ============================================
      case 'activities': {
        const validationError = validateRequired(body, ['leadId', 'type', 'subject']);
        if (validationError) return error(validationError, 'VALIDATION_ERROR');

        const newActivity = await db.leadActivity.create({
          data: {
            leadId: String(body.leadId),
            type: String(body.type),
            subject: String(body.subject),
            description: body.description ? String(body.description) : null,
            outcome: body.outcome ? String(body.outcome) : null,
            nextAction: body.nextAction ? String(body.nextAction) : null,
            nextActionDate: parseDate(body.nextActionDate),
            performedById: body.performedById ? String(body.performedById) : null,
            duration: body.duration ? parseInt(String(body.duration)) : null,
          },
        });
        return success(newActivity, 'Activity logged successfully');
      }

      // ============================================
      // CONSTRUCTION PHASES CREATE
      // ============================================
      case 'construction': {
        const validationError = validateRequired(body, ['projectId', 'name', 'phaseNumber']);
        if (validationError) return error(validationError, 'VALIDATION_ERROR');

        const newPhase = await db.constructionPhase.create({
          data: {
            projectId: String(body.projectId),
            name: String(body.name),
            description: body.description ? String(body.description) : null,
            phaseNumber: parseInt(String(body.phaseNumber)),
            startDate: parseDate(body.startDate),
            endDate: parseDate(body.endDate),
            progress: parseNumber(body.progress) || 0,
            status: String(body.status || 'NOT_STARTED'),
            milestones: body.milestones ? JSON.stringify(body.milestones) : null,
          },
        });
        return success(newPhase, 'Construction phase created successfully');
      }

      // ============================================
      // NOTIFICATIONS CREATE
      // ============================================
      case 'notifications': {
        const validationError = validateRequired(body, ['userId', 'title', 'message']);
        if (validationError) return error(validationError, 'VALIDATION_ERROR');

        const newNotification = await db.notification.create({
          data: {
            userId: String(body.userId),
            title: String(body.title),
            message: String(body.message),
            type: String(body.type || 'INFO'),
            link: body.link ? String(body.link) : null,
          },
        });
        return success(newNotification, 'Notification created successfully');
      }

      // ============================================
      // COMMISSIONS CREATE
      // ============================================
      case 'commissions': {
        const validationError = validateRequired(body, ['bookingId', 'partnerId', 'commissionType', 'commissionRate', 'grossCommission']);
        if (validationError) return error(validationError, 'VALIDATION_ERROR');

        const newCommission = await db.commission.create({
          data: {
            bookingId: String(body.bookingId),
            partnerId: String(body.partnerId),
            commissionType: String(body.commissionType),
            commissionRate: parseNumber(body.commissionRate) || 0,
            commissionBase: parseNumber(body.commissionBase) || 0,
            grossCommission: parseNumber(body.grossCommission) || 0,
            tdsAmount: parseNumber(body.tdsAmount) || 0,
            otherDeductions: parseNumber(body.otherDeductions) || 0,
            netCommission: parseNumber(body.netCommission) || parseNumber(body.grossCommission) || 0,
            payableAmount: parseNumber(body.payableAmount) || parseNumber(body.grossCommission) || 0,
            status: 'PENDING',
            triggerMilestone: body.triggerMilestone ? String(body.triggerMilestone) : null,
            notes: body.notes ? String(body.notes) : null,
          },
        });
        return success(newCommission, 'Commission created successfully');
      }

      default:
        return error('Invalid module for creation', 'INVALID_MODULE');
    }
  } catch (err) {
    console.error('Create Error:', err);
    return error('Failed to create record', 'CREATE_ERROR', 500);
  }
}

// ============================================
// PUT - UPDATE OPERATIONS
// ============================================

export async function PUT(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const moduleName = searchParams.get('module');
  const id = searchParams.get('id');

  if (!id) return error('ID is required', 'MISSING_ID');

  try {
    const body = await request.json();

    switch (moduleName) {
      // ============================================
      // PROJECTS UPDATE
      // ============================================
      case 'projects': {
        const updatedProject = await db.project.update({
          where: { id },
          data: {
            name: body.name ? String(body.name) : undefined,
            description: body.description !== undefined ? String(body.description) : undefined,
            status: body.status ? String(body.status) : undefined,
            totalUnits: body.totalUnits ? parseInt(String(body.totalUnits)) : undefined,
            totalFloors: body.totalFloors ? parseInt(String(body.totalFloors)) : undefined,
            priceRangeMin: parseNumber(body.priceRangeMin),
            priceRangeMax: parseNumber(body.priceRangeMax),
            expectedCompletion: parseDate(body.expectedCompletion),
            actualCompletion: parseDate(body.actualCompletion),
            updatedAt: new Date(),
          },
        });
        return success(updatedProject, 'Project updated successfully');
      }

      // ============================================
      // PROPERTIES UPDATE
      // ============================================
      case 'properties': {
        const updatedProperty = await db.property.update({
          where: { id },
          data: {
            status: body.status ? String(body.status) : undefined,
            currentPrice: parseNumber(body.currentPrice),
            premium: parseNumber(body.premium),
            totalAmount: parseNumber(body.totalAmount),
            plcCharges: parseNumber(body.plcCharges),
            maintenanceCharges: parseNumber(body.maintenanceCharges),
            expectedDelivery: parseDate(body.expectedDelivery),
            updatedAt: new Date(),
          },
        });
        return success(updatedProperty, 'Property updated successfully');
      }

      // ============================================
      // LEADS UPDATE
      // ============================================
      case 'leads': {
        const updatedLead = await db.lead.update({
          where: { id },
          data: {
            name: body.name ? String(body.name) : undefined,
            email: body.email !== undefined ? String(body.email) : undefined,
            phone: body.phone ? String(body.phone) : undefined,
            status: body.status ? String(body.status) : undefined,
            stage: body.stage ? String(body.stage) : undefined,
            priority: body.priority ? String(body.priority) : undefined,
            budgetMin: parseNumber(body.budgetMin),
            budgetMax: parseNumber(body.budgetMax),
            notes: body.notes !== undefined ? String(body.notes) : undefined,
            projectId: body.projectId !== undefined ? String(body.projectId) : undefined,
            propertyId: body.propertyId !== undefined ? String(body.propertyId) : undefined,
            nextFollowUp: parseDate(body.nextFollowUp),
            lastContactedAt: body.lastContactedAt ? new Date() : undefined,
            score: body.score ? parseInt(String(body.score)) : undefined,
            updatedAt: new Date(),
          },
        });
        return success(updatedLead, 'Lead updated successfully');
      }

      // ============================================
      // BOOKINGS UPDATE
      // ============================================
      case 'bookings': {
        const updatedBooking = await db.booking.update({
          where: { id },
          data: {
            status: body.status ? String(body.status) : undefined,
            statusReason: body.statusReason !== undefined ? String(body.statusReason) : undefined,
            agreementNumber: body.agreementNumber ? String(body.agreementNumber) : undefined,
            agreementDate: parseDate(body.agreementDate),
            agreementSentAt: parseDate(body.agreementSentAt),
            agreementSignedAt: parseDate(body.agreementSignedAt),
            approvedById: body.approvedById ? String(body.approvedById) : undefined,
            approvedAt: body.approvedAt ? new Date() : undefined,
            cancelledAt: body.cancelledAt ? new Date() : undefined,
            cancelledById: body.cancelledById ? String(body.cancelledById) : undefined,
            cancellationReason: body.cancellationReason !== undefined ? String(body.cancellationReason) : undefined,
            refundAmount: parseNumber(body.refundAmount),
            refundStatus: body.refundStatus ? String(body.refundStatus) : undefined,
            notes: body.notes !== undefined ? String(body.notes) : undefined,
            updatedAt: new Date(),
          },
        });
        return success(updatedBooking, 'Booking updated successfully');
      }

      // ============================================
      // PAYMENTS UPDATE
      // ============================================
      case 'payments': {
        const paidAmount = parseNumber(body.paidAmount);
        const dueAmount = parseNumber(body.dueAmount);
        const currentPayment = await db.payment.findUnique({ where: { id } });
        
        const updatedPayment = await db.payment.update({
          where: { id },
          data: {
            paidAmount: paidAmount,
            outstandingAmount: currentPayment ? (dueAmount || currentPayment.dueAmount) - (paidAmount || 0) : undefined,
            dueAmount: dueAmount,
            paymentMethod: body.paymentMethod ? String(body.paymentMethod) : undefined,
            transactionReference: body.transactionReference ? String(body.transactionReference) : undefined,
            bankName: body.bankName ? String(body.bankName) : undefined,
            chequeNumber: body.chequeNumber ? String(body.chequeNumber) : undefined,
            chequeDate: parseDate(body.chequeDate),
            paidDate: parseDate(body.paidDate),
            status: body.status ? String(body.status) : undefined,
            receiptNumber: body.receiptNumber ? String(body.receiptNumber) : undefined,
            receiptGeneratedAt: body.receiptGeneratedAt ? new Date() : undefined,
            approvedById: body.approvedById ? String(body.approvedById) : undefined,
            approvedAt: body.approvedAt ? new Date() : undefined,
            lateFeeAmount: parseNumber(body.lateFeeAmount),
            lateFeeWaived: parseNumber(body.lateFeeWaived),
            notes: body.notes !== undefined ? String(body.notes) : undefined,
            updatedAt: new Date(),
          },
        });
        return success(updatedPayment, 'Payment updated successfully');
      }

      // ============================================
      // TASKS UPDATE
      // ============================================
      case 'tasks': {
        const updatedTask = await db.task.update({
          where: { id },
          data: {
            title: body.title ? String(body.title) : undefined,
            description: body.description !== undefined ? String(body.description) : undefined,
            type: body.type ? String(body.type) : undefined,
            priority: body.priority ? String(body.priority) : undefined,
            status: body.status ? String(body.status) : undefined,
            assignedToId: body.assignedToId !== undefined ? String(body.assignedToId) : undefined,
            dueDate: parseDate(body.dueDate),
            completedAt: body.status === 'COMPLETED' ? new Date() : undefined,
            updatedAt: new Date(),
          },
        });
        return success(updatedTask, 'Task updated successfully');
      }

      // ============================================
      // CONSTRUCTION PHASES UPDATE
      // ============================================
      case 'construction': {
        const updatedPhase = await db.constructionPhase.update({
          where: { id },
          data: {
            name: body.name ? String(body.name) : undefined,
            description: body.description !== undefined ? String(body.description) : undefined,
            progress: parseNumber(body.progress),
            status: body.status ? String(body.status) : undefined,
            actualStartDate: parseDate(body.actualStartDate),
            actualEndDate: parseDate(body.actualEndDate),
            milestones: body.milestones ? JSON.stringify(body.milestones) : undefined,
            updatedAt: new Date(),
          },
        });
        return success(updatedPhase, 'Construction phase updated successfully');
      }

      // ============================================
      // NOTIFICATIONS UPDATE
      // ============================================
      case 'notifications': {
        const updatedNotification = await db.notification.update({
          where: { id },
          data: {
            isRead: body.isRead !== undefined ? Boolean(body.isRead) : undefined,
            readAt: body.isRead === true ? new Date() : undefined,
          },
        });
        return success(updatedNotification, 'Notification updated successfully');
      }

      // ============================================
      // COMMISSIONS UPDATE
      // ============================================
      case 'commissions': {
        const updatedCommission = await db.commission.update({
          where: { id },
          data: {
            status: body.status ? String(body.status) : undefined,
            approvedById: body.approvedById ? String(body.approvedById) : undefined,
            approvedAt: body.approvedAt ? new Date() : undefined,
            paidAmount: parseNumber(body.paidAmount),
            paidAt: body.paidAt ? new Date() : undefined,
            paymentReference: body.paymentReference ? String(body.paymentReference) : undefined,
            notes: body.notes !== undefined ? String(body.notes) : undefined,
            updatedAt: new Date(),
          },
        });
        return success(updatedCommission, 'Commission updated successfully');
      }

      default:
        return error('Invalid module for update', 'INVALID_MODULE');
    }
  } catch (err) {
    console.error('Update Error:', err);
    return error('Failed to update record', 'UPDATE_ERROR', 500);
  }
}

// ============================================
// DELETE OPERATIONS
// ============================================

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const moduleName = searchParams.get('module');
  const id = searchParams.get('id');

  if (!id) return error('ID is required', 'MISSING_ID');

  try {
    switch (moduleName) {
      case 'projects':
        await db.project.delete({ where: { id } });
        return success(null, 'Project deleted successfully');

      case 'properties':
        await db.property.delete({ where: { id } });
        return success(null, 'Property deleted successfully');

      case 'leads':
        await db.lead.delete({ where: { id } });
        return success(null, 'Lead deleted successfully');

      case 'bookings':
        await db.booking.delete({ where: { id } });
        return success(null, 'Booking deleted successfully');

      case 'payments':
        await db.payment.delete({ where: { id } });
        return success(null, 'Payment deleted successfully');

      case 'tasks':
        await db.task.delete({ where: { id } });
        return success(null, 'Task deleted successfully');

      case 'notifications':
        await db.notification.delete({ where: { id } });
        return success(null, 'Notification deleted successfully');

      case 'construction':
        await db.constructionPhase.delete({ where: { id } });
        return success(null, 'Construction phase deleted successfully');

      case 'commissions':
        await db.commission.delete({ where: { id } });
        return success(null, 'Commission deleted successfully');

      default:
        return error('Invalid module for deletion', 'INVALID_MODULE');
    }
  } catch (err) {
    console.error('Delete Error:', err);
    return error('Failed to delete record', 'DELETE_ERROR', 500);
  }
}
