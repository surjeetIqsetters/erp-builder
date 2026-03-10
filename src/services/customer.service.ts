/**
 * ============================================
 * CUSTOMER SERVICE
 * ============================================
 * 
 * Purpose: Business logic layer for Customer operations
 * 
 * Features:
 * - Customer lifecycle management
 * - KYC document management
 * - Co-applicant management
 * - Nominee management
 * - Communication preferences
 * 
 * @module services/customer.service
 */

import { Customer, CustomerStatus, DocumentStatus, DocumentType } from '@prisma/client';
import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { 
  AppError, 
  NotFoundError, 
  ValidationError, 
  BusinessRuleError,
  DuplicateEntryError,
  assertExists 
} from '@/lib/core/errors';
import { validate, schemas } from '@/lib/core/validation';
import { formatCurrency, generateId, formatPhone } from '@/utils/common';

// ============================================
// TYPES
// ============================================

/**
 * Customer creation input
 */
export interface CreateCustomerInput {
  name: string;
  email?: string | null;
  phone: string;
  alternatePhone?: string | null;
  panNumber?: string | null;
  aadhaarNumber?: string | null;
  gstNumber?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  occupation?: string | null;
  companyName?: string | null;
  annualIncome?: number | null;
  dateOfBirth?: Date | null;
  leadId?: string | null;
  projectId?: string | null;
  tags?: string[];
  communicationPreferences?: CommunicationPreferences;
}

/**
 * Customer update input
 */
export interface UpdateCustomerInput extends Partial<CreateCustomerInput> {
  status?: CustomerStatus;
}

/**
 * Communication preferences
 */
export interface CommunicationPreferences {
  email: boolean;
  sms: boolean;
  whatsapp: boolean;
  call: boolean;
  marketingEmails: boolean;
}

/**
 * KYC document input
 */
export interface KYCDocumentInput {
  type: DocumentType;
  documentNumber: string;
  documentName: string;
  documentUrl?: string;
  issueDate?: Date;
  expiryDate?: Date;
  issuingAuthority?: string;
}

/**
 * Co-applicant input
 */
export interface CoApplicantInput {
  name: string;
  email?: string | null;
  phone: string;
  panNumber?: string | null;
  aadhaarNumber?: string | null;
  relationship: string;
  address?: string | null;
  occupation?: string | null;
  annualIncome?: number | null;
  isPrimary?: boolean;
}

/**
 * Nominee input
 */
export interface NomineeInput {
  name: string;
  email?: string | null;
  phone?: string | null;
  panNumber?: string | null;
  relationship: string;
  address?: string | null;
  dateOfBirth?: Date | null;
  percentage?: number;
}

/**
 * Customer filter
 */
export interface CustomerFilter {
  status?: CustomerStatus | CustomerStatus[];
  projectId?: string | string[];
  city?: string | string[];
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
  hasBooking?: boolean;
  kycStatus?: DocumentStatus;
}

/**
 * Customer statistics
 */
export interface CustomerStatistics {
  totalCustomers: number;
  activeCustomers: number;
  newThisMonth: number;
  withBookings: number;
  withPendingKYC: number;
  byCity: Array<{ city: string; count: number }>;
  byStatus: Record<CustomerStatus, number>;
  bySource: Array<{ source: string; count: number }>;
  averagePropertyValue: number;
}

/**
 * Customer with relations
 */
export interface CustomerWithRelations extends Customer {
  coApplicants?: Array<{
    id: string;
    name: string;
    relationship: string;
    phone: string;
    panNumber: string | null;
    isPrimary: boolean;
  }>;
  nominees?: Array<{
    id: string;
    name: string;
    relationship: string;
    percentage: number | null;
  }>;
  kycDocuments?: Array<{
    id: string;
    type: DocumentType;
    documentNumber: string;
    status: DocumentStatus;
    verifiedAt: Date | null;
  }>;
  bookings?: Array<{
    id: string;
    propertyId: string;
    status: string;
    bookingAmount: number;
    property: {
      unitNumber: string;
      project: { name: string };
    };
  }>;
  lead?: {
    id: string;
    source: string;
    status: string;
  } | null;
}

// ============================================
// VALID DOCUMENT TYPES FOR KYC
// ============================================

const KYC_DOCUMENT_TYPES: DocumentType[] = [
  'PAN_CARD',
  'AADHAAR_CARD',
  'PASSPORT',
  'VOTER_ID',
  'DRIVING_LICENSE',
  'RATION_CARD',
  'BANK_STATEMENT',
  'SALARY_SLIP',
  'ITR',
  'FORM_16',
  'PHOTOGRAPH',
  'SIGNATURE',
];

const MANDATORY_KYC_DOCUMENTS: DocumentType[] = [
  'PAN_CARD',
  'AADHAAR_CARD',
  'PHOTOGRAPH',
];

// ============================================
// CUSTOMER SERVICE CLASS
// ============================================

/**
 * Customer Service
 * Handles all business logic for Customer operations
 */
export class CustomerService {
  private cachePrefix = 'customer';
  private cacheTTL = 300; // 5 minutes

  // ============================================
  // CREATE OPERATIONS
  // ============================================

  /**
   * Create a new customer
   * 
   * Business Rules:
   * 1. Validate customer data
   * 2. Check for duplicates (phone/email/PAN)
   * 3. Link to lead if provided
   * 4. Create default communication preferences
   * 5. Emit customer.created event
   */
  async createCustomer(input: CreateCustomerInput, userId?: string): Promise<Customer> {
    // Validate input
    const validation = validate(input, schemas.createCustomer);
    if (!validation.success) {
      throw ValidationError.fromZodError(validation.errors!);
    }

    const data = validation.data!;

    // Check for duplicates
    await this.checkForDuplicates(data.phone, data.email || undefined, data.panNumber || undefined);

    // Format phone number
    const formattedPhone = formatPhone(data.phone);

    // Create customer
    const customer = await db.customer.create({
      data: {
        id: generateId('CUST'),
        name: data.name,
        email: data.email,
        phone: formattedPhone,
        alternatePhone: data.alternatePhone,
        panNumber: data.panNumber?.toUpperCase(),
        aadhaarNumber: data.aadhaarNumber,
        gstNumber: data.gstNumber?.toUpperCase(),
        address: data.address,
        city: data.city,
        state: data.state,
        pincode: data.pincode,
        occupation: data.occupation,
        companyName: data.companyName,
        annualIncome: data.annualIncome,
        dateOfBirth: data.dateOfBirth,
        status: 'ACTIVE',
        leadId: data.leadId,
        projectId: data.projectId,
        tags: data.tags || [],
        communicationPreferences: data.communicationPreferences || {
          email: true,
          sms: true,
          whatsapp: true,
          call: true,
          marketingEmails: false,
        },
        kycStatus: 'PENDING',
      },
    });

    // Link to lead if provided
    if (data.leadId) {
      await db.lead.update({
        where: { id: data.leadId },
        data: {
          customerId: customer.id,
          status: 'BOOKED',
          convertedAt: new Date(),
        },
      });
    }

    // Emit event
    await eventBus.emit('customer.created', {
      customerId: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email || undefined,
      leadId: data.leadId || undefined,
    });

    logger.info('Customer created', {
      customerId: customer.id,
      name: customer.name,
      source: data.leadId ? 'lead_conversion' : 'direct',
    });

    return customer;
  }

  /**
   * Create customer from lead
   */
  async createFromLead(leadId: string, additionalData?: Partial<CreateCustomerInput>): Promise<Customer> {
    const lead = await db.lead.findUnique({
      where: { id: leadId },
      include: { customer: true },
    });

    assertExists(lead, 'Lead', leadId);

    if (lead.customer) {
      throw new BusinessRuleError('Lead is already converted to customer', { leadId });
    }

    // Create customer with lead data
    return this.createCustomer({
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      alternatePhone: lead.alternatePhone || undefined,
      leadId,
      projectId: lead.projectId || undefined,
      ...additionalData,
    });
  }

  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get customer by ID
   */
  async getCustomerById(id: string, includeRelations: boolean = false): Promise<CustomerWithRelations> {
    const cacheKey = `${this.cachePrefix}:${id}:${includeRelations}`;
    const cached = await cache.get<CustomerWithRelations>(cacheKey);

    if (cached) {
      return cached;
    }

    const customer = includeRelations
      ? await db.customer.findUnique({
          where: { id },
          include: {
            coApplicants: true,
            nominees: true,
            kycDocuments: {
              select: {
                id: true,
                type: true,
                documentNumber: true,
                status: true,
                verifiedAt: true,
              },
            },
            bookings: {
              select: {
                id: true,
                propertyId: true,
                status: true,
                bookingAmount: true,
                property: {
                  select: {
                    unitNumber: true,
                    project: { select: { name: true } },
                  },
                },
              },
            },
            lead: {
              select: {
                id: true,
                source: true,
                status: true,
              },
            },
          },
        })
      : await db.customer.findUnique({ where: { id } });

    assertExists(customer, 'Customer', id);

    await cache.set(cacheKey, customer as CustomerWithRelations, this.cacheTTL);

    return customer as CustomerWithRelations;
  }

  /**
   * Get customer by phone
   */
  async getCustomerByPhone(phone: string): Promise<Customer | null> {
    const formattedPhone = formatPhone(phone);
    return db.customer.findFirst({
      where: {
        OR: [
          { phone: formattedPhone },
          { alternatePhone: formattedPhone },
        ],
      },
    });
  }

  /**
   * Get customers with filtering and pagination
   */
  async getCustomers(
    filter: CustomerFilter,
    page: number = 1,
    limit: number = 20,
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ data: Customer[]; total: number }> {
    const where: Record<string, unknown> = {};

    if (filter.status) {
      where.status = Array.isArray(filter.status)
        ? { in: filter.status }
        : filter.status;
    }

    if (filter.projectId) {
      where.projectId = Array.isArray(filter.projectId)
        ? { in: filter.projectId }
        : filter.projectId;
    }

    if (filter.city) {
      where.city = Array.isArray(filter.city)
        ? { in: filter.city }
        : filter.city;
    }

    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { phone: { contains: filter.search } },
        { email: { contains: filter.search, mode: 'insensitive' } },
        { panNumber: { contains: filter.search.toUpperCase() } },
      ];
    }

    if (filter.dateFrom || filter.dateTo) {
      where.createdAt = {
        ...(filter.dateFrom && { gte: filter.dateFrom }),
        ...(filter.dateTo && { lte: filter.dateTo }),
      };
    }

    if (filter.hasBooking !== undefined) {
      where.bookings = filter.hasBooking ? { some: {} } : { none: {} };
    }

    const [data, total] = await Promise.all([
      db.customer.findMany({
        where,
        include: {
          _count: { select: { bookings: true } },
          kycDocuments: {
            select: { status: true },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      db.customer.count({ where }),
    ]);

    return { data, total };
  }

  /**
   * Get customer statistics
   */
  async getStatistics(projectId?: string): Promise<CustomerStatistics> {
    const cacheKey = `customer:stats:${projectId || 'all'}`;

    return cache.memoize(
      cacheKey,
      async () => {
        const where = projectId ? { projectId } : {};

        const [total, active, newThisMonth, withBookings, withPendingKYC] = await Promise.all([
          db.customer.count({ where }),
          db.customer.count({ where: { ...where, status: 'ACTIVE' } }),
          db.customer.count({
            where: {
              ...where,
              createdAt: {
                gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
              },
            },
          }),
          db.customer.count({
            where: { ...where, bookings: { some: {} } },
          }),
          db.customer.count({
            where: { ...where, kycStatus: 'PENDING' },
          }),
        ]);

        // Get by city
        const byCity = await db.customer.groupBy({
          by: ['city'],
          where,
          _count: true,
          orderBy: { _count: { city: 'desc' } },
          take: 10,
        });

        // Get by status
        const byStatusData = await db.customer.groupBy({
          by: ['status'],
          where,
          _count: true,
        });

        const byStatus = byStatusData.reduce((acc, item) => {
          acc[item.status] = item._count;
          return acc;
        }, {} as Record<CustomerStatus, number>);

        // Get average property value
        const bookings = await db.booking.findMany({
          where: projectId ? { projectId } : {},
          select: { agreementValue: true },
        });

        const avgPropertyValue = bookings.length > 0
          ? bookings.reduce((sum, b) => sum + (b.agreementValue || 0), 0) / bookings.length
          : 0;

        return {
          totalCustomers: total,
          activeCustomers: active,
          newThisMonth,
          withBookings,
          withPendingKYC,
          byCity: byCity.map(c => ({ city: c.city || 'Unknown', count: c._count })),
          byStatus,
          bySource: [], // Would need lead relation
          averagePropertyValue: avgPropertyValue,
        };
      },
      60
    );
  }

  // ============================================
  // UPDATE OPERATIONS
  // ============================================

  /**
   * Update customer
   */
  async updateCustomer(id: string, input: UpdateCustomerInput, userId?: string): Promise<Customer> {
    const existing = await db.customer.findUnique({ where: { id } });
    assertExists(existing, 'Customer', id);

    // Validate input
    const validation = validate(input, schemas.updateCustomer);
    if (!validation.success) {
      throw ValidationError.fromZodError(validation.errors!);
    }

    const data = validation.data!;

    // Check for duplicates if phone/email/PAN is being changed
    if (data.phone && data.phone !== existing.phone) {
      const byPhone = await this.getCustomerByPhone(data.phone);
      if (byPhone && byPhone.id !== id) {
        throw new DuplicateEntryError('phone', data.phone);
      }
    }

    // Update customer
    const customer = await db.customer.update({
      where: { id },
      data: {
        ...data,
        panNumber: data.panNumber?.toUpperCase(),
        gstNumber: data.gstNumber?.toUpperCase(),
        updatedAt: new Date(),
      },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);

    // Emit event
    await eventBus.emit('customer.updated', {
      customerId: id,
      changes: data,
    });

    logger.info('Customer updated', { customerId: id });

    return customer;
  }

  /**
   * Update customer status
   */
  async updateStatus(id: string, status: CustomerStatus, userId?: string): Promise<Customer> {
    const existing = await db.customer.findUnique({ where: { id } });
    assertExists(existing, 'Customer', id);

    const customer = await db.customer.update({
      where: { id },
      data: { status, updatedAt: new Date() },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);

    // Emit event
    await eventBus.emit('customer.status_changed', {
      customerId: id,
      previousStatus: existing.status,
      newStatus: status,
    });

    logger.info('Customer status updated', { customerId: id, status });

    return customer;
  }

  // ============================================
  // KYC DOCUMENT OPERATIONS
  // ============================================

  /**
   * Add KYC document
   */
  async addKYCDocument(customerId: string, input: KYCDocumentInput, userId?: string): Promise<Record<string, unknown>> {
    const customer = await db.customer.findUnique({ where: { id: customerId } });
    assertExists(customer, 'Customer', customerId);

    // Check if document of same type already exists
    const existing = await db.kYCDocument.findFirst({
      where: { customerId, type: input.type },
    });

    if (existing) {
      // Update existing document
      return db.kYCDocument.update({
        where: { id: existing.id },
        data: {
          documentNumber: input.documentNumber,
          documentName: input.documentName,
          documentUrl: input.documentUrl,
          issueDate: input.issueDate,
          expiryDate: input.expiryDate,
          issuingAuthority: input.issuingAuthority,
          status: 'PENDING',
          updatedAt: new Date(),
        },
      });
    }

    // Create new document
    const document = await db.kYCDocument.create({
      data: {
        id: generateId('KYC'),
        customerId,
        type: input.type,
        documentNumber: input.documentNumber,
        documentName: input.documentName,
        documentUrl: input.documentUrl,
        issueDate: input.issueDate,
        expiryDate: input.expiryDate,
        issuingAuthority: input.issuingAuthority,
        status: 'PENDING',
      },
    });

    // Emit event
    await eventBus.emit('customer.document_uploaded', {
      customerId,
      documentType: input.type,
      documentId: document.id,
    });

    logger.info('KYC document added', { customerId, documentType: input.type });

    return document;
  }

  /**
   * Verify KYC document
   */
  async verifyDocument(documentId: string, verifiedBy: string, remarks?: string): Promise<Record<string, unknown>> {
    const document = await db.kYCDocument.findUnique({
      where: { id: documentId },
      include: { customer: true },
    });

    assertExists(document, 'KYC Document', documentId);

    const updated = await db.kYCDocument.update({
      where: { id: documentId },
      data: {
        status: 'VERIFIED',
        verifiedAt: new Date(),
        verifiedBy,
        remarks,
        updatedAt: new Date(),
      },
    });

    // Check if all mandatory KYC documents are verified
    await this.checkAndUpdateKYCStatus(document.customerId);

    // Emit event
    await eventBus.emit('customer.kyc_verified', {
      customerId: document.customerId,
      documentType: document.type,
      documentId,
    });

    logger.info('KYC document verified', { documentId, customerId: document.customerId });

    return updated;
  }

  /**
   * Reject KYC document
   */
  async rejectDocument(documentId: string, rejectedBy: string, reason: string): Promise<Record<string, unknown>> {
    const document = await db.kYCDocument.findUnique({ where: { id: documentId } });
    assertExists(document, 'KYC Document', documentId);

    const updated = await db.kYCDocument.update({
      where: { id: documentId },
      data: {
        status: 'REJECTED',
        rejectedAt: new Date(),
        rejectedBy,
        remarks: reason,
        updatedAt: new Date(),
      },
    });

    // Emit event
    await eventBus.emit('customer.document_rejected', {
      customerId: document.customerId,
      documentType: document.type,
      reason,
    });

    logger.info('KYC document rejected', { documentId, reason });

    return updated;
  }

  /**
   * Get KYC completion status
   */
  async getKYCStatus(customerId: string): Promise<{
    isComplete: boolean;
    mandatoryDocuments: Array<{
      type: DocumentType;
      status: DocumentStatus;
      documentId?: string;
    }>;
    completionPercentage: number;
  }> {
    const documents = await db.kYCDocument.findMany({
      where: { customerId },
    });

    const mandatoryStatus = MANDATORY_KYC_DOCUMENTS.map(type => {
      const doc = documents.find(d => d.type === type);
      return {
        type,
        status: doc?.status || 'PENDING',
        documentId: doc?.id,
      };
    });

    const verifiedCount = mandatoryStatus.filter(d => d.status === 'VERIFIED').length;
    const isComplete = verifiedCount === MANDATORY_KYC_DOCUMENTS.length;

    return {
      isComplete,
      mandatoryDocuments: mandatoryStatus,
      completionPercentage: (verifiedCount / MANDATORY_KYC_DOCUMENTS.length) * 100,
    };
  }

  // ============================================
  // CO-APPLICANT OPERATIONS
  // ============================================

  /**
   * Add co-applicant
   */
  async addCoApplicant(customerId: string, input: CoApplicantInput): Promise<Record<string, unknown>> {
    const customer = await db.customer.findUnique({ where: { id: customerId } });
    assertExists(customer, 'Customer', customerId);

    // If setting as primary, remove primary from others
    if (input.isPrimary) {
      await db.coApplicant.updateMany({
        where: { customerId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    const coApplicant = await db.coApplicant.create({
      data: {
        id: generateId('COAP'),
        customerId,
        name: input.name,
        email: input.email,
        phone: input.phone,
        panNumber: input.panNumber?.toUpperCase(),
        aadhaarNumber: input.aadhaarNumber,
        relationship: input.relationship,
        address: input.address,
        occupation: input.occupation,
        annualIncome: input.annualIncome,
        isPrimary: input.isPrimary || false,
      },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${customerId}`);

    logger.info('Co-applicant added', { customerId, coApplicantId: coApplicant.id });

    return coApplicant;
  }

  /**
   * Update co-applicant
   */
  async updateCoApplicant(coApplicantId: string, input: Partial<CoApplicantInput>): Promise<Record<string, unknown>> {
    const existing = await db.coApplicant.findUnique({
      where: { id: coApplicantId },
      include: { customer: true },
    });

    assertExists(existing, 'Co-Applicant', coApplicantId);

    // If setting as primary, remove primary from others
    if (input.isPrimary) {
      await db.coApplicant.updateMany({
        where: { customerId: existing.customerId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    const coApplicant = await db.coApplicant.update({
      where: { id: coApplicantId },
      data: {
        ...input,
        panNumber: input.panNumber?.toUpperCase(),
      },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${existing.customerId}`);

    return coApplicant;
  }

  /**
   * Remove co-applicant
   */
  async removeCoApplicant(coApplicantId: string): Promise<void> {
    const coApplicant = await db.coApplicant.findUnique({
      where: { id: coApplicantId },
    });

    assertExists(coApplicant, 'Co-Applicant', coApplicantId);

    await db.coApplicant.delete({ where: { id: coApplicantId } });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${coApplicant.customerId}`);

    logger.info('Co-applicant removed', { coApplicantId });
  }

  // ============================================
  // NOMINEE OPERATIONS
  // ============================================

  /**
   * Add nominee
   */
  async addNominee(customerId: string, input: NomineeInput): Promise<Record<string, unknown>> {
    const customer = await db.customer.findUnique({ where: { id: customerId } });
    assertExists(customer, 'Customer', customerId);

    // Validate total percentage doesn't exceed 100%
    const existingNominees = await db.nominee.findMany({ where: { customerId } });
    const totalPercentage = existingNominees.reduce((sum, n) => sum + (n.percentage || 0), 0);

    if (totalPercentage + (input.percentage || 0) > 100) {
      throw new BusinessRuleError('Total nominee percentage cannot exceed 100%', {
        currentTotal: totalPercentage,
        attemptedAdd: input.percentage,
      });
    }

    const nominee = await db.nominee.create({
      data: {
        id: generateId('NOM'),
        customerId,
        name: input.name,
        email: input.email,
        phone: input.phone,
        panNumber: input.panNumber?.toUpperCase(),
        relationship: input.relationship,
        address: input.address,
        dateOfBirth: input.dateOfBirth,
        percentage: input.percentage || 100,
      },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${customerId}`);

    logger.info('Nominee added', { customerId, nomineeId: nominee.id });

    return nominee;
  }

  /**
   * Update nominee
   */
  async updateNominee(nomineeId: string, input: Partial<NomineeInput>): Promise<Record<string, unknown>> {
    const nominee = await db.nominee.findUnique({
      where: { id: nomineeId },
      include: { customer: true },
    });

    assertExists(nominee, 'Nominee', nomineeId);

    // Validate percentage if being updated
    if (input.percentage !== undefined) {
      const existingNominees = await db.nominee.findMany({
        where: { customerId: nominee.customerId, id: { not: nomineeId } },
      });
      const totalPercentage = existingNominees.reduce((sum, n) => sum + (n.percentage || 0), 0);

      if (totalPercentage + input.percentage > 100) {
        throw new BusinessRuleError('Total nominee percentage cannot exceed 100%', {
          currentTotal: totalPercentage,
          attemptedUpdate: input.percentage,
        });
      }
    }

    const updated = await db.nominee.update({
      where: { id: nomineeId },
      data: {
        ...input,
        panNumber: input.panNumber?.toUpperCase(),
      },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${nominee.customerId}`);

    return updated;
  }

  /**
   * Remove nominee
   */
  async removeNominee(nomineeId: string): Promise<void> {
    const nominee = await db.nominee.findUnique({ where: { id: nomineeId } });
    assertExists(nominee, 'Nominee', nomineeId);

    await db.nominee.delete({ where: { id: nomineeId } });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${nominee.customerId}`);

    logger.info('Nominee removed', { nomineeId });
  }

  // ============================================
  // DELETE OPERATIONS
  // ============================================

  /**
   * Delete customer (soft delete)
   */
  async deleteCustomer(id: string, userId?: string): Promise<void> {
    const customer = await db.customer.findUnique({
      where: { id },
      include: { _count: { select: { bookings: true } } },
    });

    assertExists(customer, 'Customer', id);

    // Check if customer has active bookings
    if (customer._count.bookings > 0) {
      throw new BusinessRuleError('Cannot delete customer with existing bookings', {
        customerId: id,
        bookingCount: customer._count.bookings,
      });
    }

    // Soft delete by marking as inactive
    await db.customer.update({
      where: { id },
      data: { status: 'INACTIVE', deletedAt: new Date() },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Customer deleted', { customerId: id });
  }

  // ============================================
  // PRIVATE HELPER METHODS
  // ============================================

  /**
   * Check for duplicate customers
   */
  private async checkForDuplicates(phone: string, email?: string, panNumber?: string): Promise<void> {
    const existingByPhone = await this.getCustomerByPhone(phone);
    if (existingByPhone) {
      throw new DuplicateEntryError('phone', phone);
    }

    if (email) {
      const existingByEmail = await db.customer.findFirst({ where: { email } });
      if (existingByEmail) {
        throw new DuplicateEntryError('email', email);
      }
    }

    if (panNumber) {
      const existingByPAN = await db.customer.findFirst({
        where: { panNumber: panNumber.toUpperCase() },
      });
      if (existingByPAN) {
        throw new DuplicateEntryError('PAN number', panNumber);
      }
    }
  }

  /**
   * Check and update KYC status for customer
   */
  private async checkAndUpdateKYCStatus(customerId: string): Promise<void> {
    const kycStatus = await this.getKYCStatus(customerId);

    if (kycStatus.isComplete) {
      await db.customer.update({
        where: { id: customerId },
        data: { kycStatus: 'VERIFIED', kycVerifiedAt: new Date() },
      });

      // Emit event
      await eventBus.emit('customer.fully_verified', { customerId });

      logger.info('Customer KYC fully verified', { customerId });
    }
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const customerService = new CustomerService();
