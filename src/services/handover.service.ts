/**
 * ============================================
 * HANDOVER SERVICE
 * ============================================
 * 
 * Purpose: Business logic layer for Property Handover operations
 * 
 * Features:
 * - Handover workflow management
 * - Inspection checklist
 * - Document tracking
 * - Key handover process
 * - RERA compliance
 * 
 * @module services/handover.service
 */

import { Handover, HandoverStatus } from '@prisma/client';
import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { 
  NotFoundError, 
  ValidationError, 
  BusinessRuleError,
  assertExists 
} from '@/lib/core/errors';
import { generateId, formatDate } from '@/utils/common';

// ============================================
// TYPES
// ============================================

/**
 * Handover creation input
 */
export interface CreateHandoverInput {
  bookingId: string;
  scheduledDate: Date;
  venue?: string;
  notes?: string;
}

/**
 * Handover update input
 */
export interface UpdateHandoverInput {
  scheduledDate?: Date;
  actualDate?: Date;
  status?: HandoverStatus;
  venue?: string;
  notes?: string;
}

/**
 * Inspection item
 */
export interface InspectionItem {
  id: string;
  category: string;
  item: string;
  status: 'PENDING' | 'PASSED' | 'FAILED' | 'NA';
  remarks?: string;
  photoUrl?: string;
}

/**
 * Inspection checklist
 */
export interface InspectionChecklist {
  items: InspectionItem[];
  passedCount: number;
  failedCount: number;
  pendingCount: number;
  overallStatus: 'PENDING' | 'PASSED' | 'FAILED';
}

/**
 * Required document
 */
export interface RequiredDocument {
  id: string;
  name: string;
  type: string;
  status: 'PENDING' | 'COLLECTED' | 'VERIFIED';
  collectedAt?: Date;
  verifiedAt?: Date;
  documentUrl?: string;
}

/**
 * Key handover input
 */
export interface KeyHandoverInput {
  keyType: 'MAIN' | 'DUPLICATE' | 'MAILBOX' | 'PARKING' | 'CLUB';
  keyCount: number;
  keyNumber?: string;
  handedOverTo: string;
  handedOverBy: string;
  remarks?: string;
}

/**
 * Handover filter
 */
export interface HandoverFilter {
  status?: HandoverStatus | HandoverStatus[];
  projectId?: string | string[];
  dateFrom?: Date;
  dateTo?: Date;
  search?: string;
}

/**
 * Handover statistics
 */
export interface HandoverStatistics {
  total: number;
  pending: number;
  scheduled: number;
  completed: number;
  delayed: number;
  averageDaysToHandover: number;
  byProject: Array<{
    projectId: string;
    projectName: string;
    total: number;
    completed: number;
    pending: number;
  }>;
  upcomingThisWeek: number;
  overdue: number;
}

/**
 * Handover with relations
 */
export interface HandoverWithRelations extends Handover {
  booking?: {
    id: string;
    bookingNumber: string;
    agreementValue: number;
    customer: { id: string; name: string; phone: string; email: string | null };
    property: {
      id: string;
      unitNumber: string;
      configuration: string;
      superArea: number;
      project: { id: string; name: string };
    };
  };
  inspections?: Array<{
    id: string;
    category: string;
    status: string;
    remarks: string | null;
  }>;
  documents?: Array<{
    id: string;
    documentType: string;
    status: string;
    collectedAt: Date | null;
  }>;
  keys?: Array<{
    id: string;
    keyType: string;
    keyCount: number;
    handedOverAt: Date;
    handedOverTo: string;
  }>;
}

// ============================================
// DEFAULT INSPECTION CHECKLIST
// ============================================

const DEFAULT_INSPECTION_ITEMS: Omit<InspectionItem, 'id'>[] = [
  // Structure
  { category: 'STRUCTURE', item: 'Wall Condition', status: 'PENDING' },
  { category: 'STRUCTURE', item: 'Floor Condition', status: 'PENDING' },
  { category: 'STRUCTURE', item: 'Ceiling Condition', status: 'PENDING' },
  { category: 'STRUCTURE', item: 'Door Frames & Doors', status: 'PENDING' },
  { category: 'STRUCTURE', item: 'Window Frames & Glass', status: 'PENDING' },
  
  // Plumbing
  { category: 'PLUMBING', item: 'Water Supply', status: 'PENDING' },
  { category: 'PLUMBING', item: 'Drainage', status: 'PENDING' },
  { category: 'PLUMBING', item: 'Sanitary Fittings', status: 'PENDING' },
  { category: 'PLUMBING', item: 'Taps & Faucets', status: 'PENDING' },
  
  // Electrical
  { category: 'ELECTRICAL', item: 'Switches & Sockets', status: 'PENDING' },
  { category: 'ELECTRICAL', item: 'Light Points', status: 'PENDING' },
  { category: 'ELECTRICAL', item: 'AC Points', status: 'PENDING' },
  { category: 'ELECTRICAL', item: 'MCB/DB Panel', status: 'PENDING' },
  
  // Finishing
  { category: 'FINISHING', item: 'Paint Quality', status: 'PENDING' },
  { category: 'FINISHING', item: 'Tile Work', status: 'PENDING' },
  { category: 'FINISHING', item: 'Kitchen Platform', status: 'PENDING' },
  { category: 'FINISHING', item: 'Wardrobes (if applicable)', status: 'PENDING' },
  
  // Safety
  { category: 'SAFETY', item: 'Fire Safety Equipment', status: 'PENDING' },
  { category: 'SAFETY', item: 'Emergency Exit', status: 'PENDING' },
  { category: 'SAFETY', item: 'Security Systems', status: 'PENDING' },
];

// Required documents for handover
const REQUIRED_DOCUMENTS = [
  { name: 'Possession Letter', type: 'POSSESSION_LETTER', required: true },
  { name: 'Completion Certificate', type: 'COMPLETION_CERTIFICATE', required: true },
  { name: 'Occupancy Certificate', type: 'OCCUPANCY_CERTIFICATE', required: true },
  { name: 'NOC from Builder', type: 'NOC', required: true },
  { name: 'Payment Receipts (All)', type: 'PAYMENT_RECEIPTS', required: true },
  { name: 'KYC Documents', type: 'KYC_DOCUMENTS', required: true },
  { name: 'Agreement Copy', type: 'AGREEMENT_COPY', required: true },
  { name: 'Society Formation Documents', type: 'SOCIETY_DOCUMENTS', required: false },
  { name: 'Maintenance Agreement', type: 'MAINTENANCE_AGREEMENT', required: true },
];

// Status transitions
const VALID_STATUS_TRANSITIONS: Record<HandoverStatus, HandoverStatus[]> = {
  SCHEDULED: ['INSPECTION', 'CANCELLED', 'RESCHEDULED'],
  INSPECTION: ['DEFICIENCY_FOUND', 'DOCUMENTATION', 'RESCHEDULED'],
  DEFICIENCY_FOUND: ['INSPECTION', 'RESCHEDULED'],
  DOCUMENTATION: ['KEY_HANDOVER', 'RESCHEDULED'],
  KEY_HANDOVER: ['COMPLETED'],
  COMPLETED: [], // Terminal state
  CANCELLED: ['SCHEDULED'],
  RESCHEDULED: ['SCHEDULED'],
};

// ============================================
// HANDOVER SERVICE CLASS
// ============================================

export class HandoverService {
  private cachePrefix = 'handover';
  private cacheTTL = 300;

  // ============================================
  // CREATE OPERATIONS
  // ============================================

  /**
   * Create handover for a booking
   */
  async createHandover(input: CreateHandoverInput, userId?: string): Promise<Handover> {
    const { bookingId, scheduledDate, venue, notes } = input;

    // Verify booking exists and is ready for handover
    const booking = await db.booking.findUnique({
      where: { id: bookingId },
      include: {
        property: true,
        customer: true,
        payments: { where: { status: 'RECEIVED' } },
      },
    });

    assertExists(booking, 'Booking', bookingId);

    // Validate booking status
    if (!['CONFIRMED', 'AGREEMENT_SIGNED'].includes(booking.status)) {
      throw new BusinessRuleError('Booking is not ready for handover', {
        currentStatus: booking.status,
      });
    }

    // Check if handover already exists
    const existingHandover = await db.handover.findFirst({
      where: { bookingId },
    });

    if (existingHandover) {
      throw new BusinessRuleError('Handover already exists for this booking', {
        handoverId: existingHandover.id,
      });
    }

    // Create handover record
    const handover = await db.handover.create({
      data: {
        id: generateId('HO'),
        bookingId,
        scheduledDate,
        status: 'SCHEDULED',
        venue: venue || 'Project Site Office',
        notes,
        createdBy: userId,
      },
    });

    // Create inspection checklist items
    await this.createInspectionChecklist(handover.id);

    // Create required documents
    await this.createRequiredDocuments(handover.id);

    // Emit event
    await eventBus.emit('handover.scheduled', {
      handoverId: handover.id,
      bookingId,
      scheduledDate,
    });

    logger.info('Handover scheduled', { handoverId: handover.id, bookingId });

    return handover;
  }

  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get handover by ID
   */
  async getHandoverById(id: string, includeRelations: boolean = false): Promise<HandoverWithRelations> {
    const cacheKey = `${this.cachePrefix}:${id}:${includeRelations}`;
    const cached = await cache.get<HandoverWithRelations>(cacheKey);

    if (cached) return cached;

    const handover = includeRelations
      ? await db.handover.findUnique({
          where: { id },
          include: {
            booking: {
              include: {
                customer: { select: { id: true, name: true, phone: true, email: true } },
                property: {
                  include: {
                    project: { select: { id: true, name: true } },
                  },
                },
              },
            },
          },
        })
      : await db.handover.findUnique({ where: { id } });

    assertExists(handover, 'Handover', id);

    await cache.set(cacheKey, handover as HandoverWithRelations, this.cacheTTL);

    return handover as HandoverWithRelations;
  }

  /**
   * Get handovers with filtering
   */
  async getHandovers(
    filter: HandoverFilter,
    page: number = 1,
    limit: number = 20
  ): Promise<{ data: Handover[]; total: number }> {
    const where: Record<string, unknown> = {};

    if (filter.status) {
      where.status = Array.isArray(filter.status)
        ? { in: filter.status }
        : filter.status;
    }

    if (filter.dateFrom || filter.dateTo) {
      where.scheduledDate = {
        ...(filter.dateFrom && { gte: filter.dateFrom }),
        ...(filter.dateTo && { lte: filter.dateTo }),
      };
    }

    const [data, total] = await Promise.all([
      db.handover.findMany({
        where,
        include: {
          booking: {
            include: {
              customer: { select: { name: true, phone: true } },
              property: {
                include: { project: { select: { name: true } } },
              },
            },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { scheduledDate: 'asc' },
      }),
      db.handover.count({ where }),
    ]);

    return { data, total };
  }

  /**
   * Get handover statistics
   */
  async getStatistics(projectId?: string): Promise<HandoverStatistics> {
    const cacheKey = `handover:stats:${projectId || 'all'}`;

    return cache.memoize(cacheKey, async () => {
      const where = projectId
        ? { booking: { projectId } }
        : {};

      const [total, pending, scheduled, completed, delayed] = await Promise.all([
        db.handover.count({ where }),
        db.handover.count({ where: { ...where, status: 'SCHEDULED' } }),
        db.handover.count({ where: { ...where, status: 'INSPECTION' } }),
        db.handover.count({ where: { ...where, status: 'COMPLETED' } }),
        db.handover.count({
          where: {
            ...where,
            status: { not: 'COMPLETED' },
            scheduledDate: { lt: new Date() },
          },
        }),
      ]);

      // Calculate average days to handover
      const completedHandovers = await db.handover.findMany({
        where: { ...where, status: 'COMPLETED', actualDate: { not: null } },
        select: { scheduledDate: true, actualDate: true },
      });

      const avgDays = completedHandovers.length > 0
        ? completedHandovers.reduce((sum, h) => {
            const days = Math.floor(
              (new Date(h.actualDate!).getTime() - new Date(h.scheduledDate).getTime()) / (1000 * 60 * 60 * 24)
            );
            return sum + Math.max(0, days);
          }, 0) / completedHandovers.length
        : 0;

      // Upcoming this week
      const weekFromNow = new Date();
      weekFromNow.setDate(weekFromNow.getDate() + 7);
      const upcomingThisWeek = await db.handover.count({
        where: {
          ...where,
          status: 'SCHEDULED',
          scheduledDate: { gte: new Date(), lte: weekFromNow },
        },
      });

      // Overdue
      const overdue = await db.handover.count({
        where: {
          ...where,
          status: { not: 'COMPLETED' },
          scheduledDate: { lt: new Date() },
        },
      });

      return {
        total,
        pending,
        scheduled,
        completed,
        delayed,
        averageDaysToHandover: avgDays,
        byProject: [], // Would need aggregation
        upcomingThisWeek,
        overdue,
      };
    }, 60);
  }

  // ============================================
  // UPDATE OPERATIONS
  // ============================================

  /**
   * Update handover status
   */
  async updateStatus(id: string, status: HandoverStatus, userId?: string): Promise<Handover> {
    const existing = await db.handover.findUnique({ where: { id } });
    assertExists(existing, 'Handover', id);

    // Validate transition
    const allowedTransitions = VALID_STATUS_TRANSITIONS[existing.status];
    if (!allowedTransitions?.includes(status)) {
      throw new BusinessRuleError(
        `Cannot transition from ${existing.status} to ${status}`,
        { fromStatus: existing.status, toStatus: status }
      );
    }

    const handover = await db.handover.update({
      where: { id },
      data: {
        status,
        updatedAt: new Date(),
        ...(status === 'COMPLETED' && { actualDate: new Date() }),
      },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);

    // Emit event
    await eventBus.emit(`handover.${status.toLowerCase()}`, { handoverId: id });

    logger.info('Handover status updated', { handoverId: id, status });

    return handover;
  }

  /**
   * Reschedule handover
   */
  async reschedule(id: string, newDate: Date, reason: string, userId?: string): Promise<Handover> {
    const existing = await db.handover.findUnique({ where: { id } });
    assertExists(existing, 'Handover', id);

    const handover = await db.handover.update({
      where: { id },
      data: {
        status: 'RESCHEDULED',
        scheduledDate: newDate,
        notes: `${existing.notes || ''}\nRescheduled: ${reason}`,
        updatedAt: new Date(),
      },
    });

    // Create new scheduled handover
    await this.updateStatus(id, 'SCHEDULED', userId);

    // Emit event
    await eventBus.emit('handover.rescheduled', {
      handoverId: id,
      previousDate: existing.scheduledDate,
      newDate,
      reason,
    });

    logger.info('Handover rescheduled', { handoverId: id, newDate });

    return handover;
  }

  // ============================================
  // INSPECTION OPERATIONS
  // ============================================

  /**
   * Get inspection checklist
   */
  async getInspectionChecklist(handoverId: string): Promise<InspectionChecklist> {
    const inspections = await db.handoverInspection.findMany({
      where: { handoverId },
    });

    const items: InspectionItem[] = inspections.map(i => ({
      id: i.id,
      category: i.category,
      item: i.itemName,
      status: i.status as InspectionItem['status'],
      remarks: i.remarks || undefined,
      photoUrl: i.photoUrl || undefined,
    }));

    const passedCount = items.filter(i => i.status === 'PASSED').length;
    const failedCount = items.filter(i => i.status === 'FAILED').length;
    const pendingCount = items.filter(i => i.status === 'PENDING').length;

    let overallStatus: InspectionChecklist['overallStatus'] = 'PENDING';
    if (pendingCount === 0) {
      overallStatus = failedCount > 0 ? 'FAILED' : 'PASSED';
    }

    return {
      items,
      passedCount,
      failedCount,
      pendingCount,
      overallStatus,
    };
  }

  /**
   * Update inspection item
   */
  async updateInspectionItem(
    inspectionId: string,
    status: 'PASSED' | 'FAILED' | 'NA',
    remarks?: string,
    photoUrl?: string
  ): Promise<Record<string, unknown>> {
    const inspection = await db.handoverInspection.findUnique({
      where: { id: inspectionId },
    });

    assertExists(inspection, 'Inspection Item', inspectionId);

    const updated = await db.handoverInspection.update({
      where: { id: inspectionId },
      data: {
        status,
        remarks,
        photoUrl,
        inspectedAt: new Date(),
      },
    });

    // Invalidate handover cache
    await cache.delete(`${this.cachePrefix}:${inspection.handoverId}`);

    return updated;
  }

  /**
   * Complete inspection
   */
  async completeInspection(handoverId: string): Promise<Handover> {
    const checklist = await this.getInspectionChecklist(handoverId);

    if (checklist.pendingCount > 0) {
      throw new BusinessRuleError('All inspection items must be completed', {
        pendingCount: checklist.pendingCount,
      });
    }

    if (checklist.failedCount > 0) {
      return this.updateStatus(handoverId, 'DEFICIENCY_FOUND');
    }

    return this.updateStatus(handoverId, 'DOCUMENTATION');
  }

  // ============================================
  // DOCUMENT OPERATIONS
  // ============================================

  /**
   * Get required documents
   */
  async getRequiredDocuments(handoverId: string): Promise<RequiredDocument[]> {
    const documents = await db.handoverDocument.findMany({
      where: { handoverId },
    });

    return documents.map(d => ({
      id: d.id,
      name: d.documentName,
      type: d.documentType,
      status: d.status as RequiredDocument['status'],
      collectedAt: d.collectedAt || undefined,
      verifiedAt: d.verifiedAt || undefined,
      documentUrl: d.documentUrl || undefined,
    }));
  }

  /**
   * Mark document as collected
   */
  async collectDocument(
    documentId: string,
    documentUrl?: string
  ): Promise<Record<string, unknown>> {
    const document = await db.handoverDocument.findUnique({
      where: { id: documentId },
    });

    assertExists(document, 'Document', documentId);

    const updated = await db.handoverDocument.update({
      where: { id: documentId },
      data: {
        status: 'COLLECTED',
        collectedAt: new Date(),
        documentUrl,
      },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${document.handoverId}`);

    return updated;
  }

  /**
   * Verify document
   */
  async verifyDocument(documentId: string, verifiedBy: string): Promise<Record<string, unknown>> {
    const document = await db.handoverDocument.findUnique({
      where: { id: documentId },
    });

    assertExists(document, 'Document', documentId);

    const updated = await db.handoverDocument.update({
      where: { id: documentId },
      data: {
        status: 'VERIFIED',
        verifiedAt: new Date(),
        verifiedBy,
      },
    });

    // Emit event
    await eventBus.emit('handover.document_verified', {
      handoverId: document.handoverId,
      documentType: document.documentType,
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${document.handoverId}`);

    return updated;
  }

  // ============================================
  // KEY HANDOVER
  // ============================================

  /**
   * Handover keys
   */
  async handoverKeys(handoverId: string, input: KeyHandoverInput): Promise<Record<string, unknown>> {
    const handover = await db.handover.findUnique({ where: { id: handoverId } });
    assertExists(handover, 'Handover', handoverId);

    if (handover.status !== 'KEY_HANDOVER') {
      throw new BusinessRuleError('Handover must be in KEY_HANDOVER status', {
        currentStatus: handover.status,
      });
    }

    const keyRecord = await db.keyHandover.create({
      data: {
        id: generateId('KEY'),
        handoverId,
        keyType: input.keyType,
        keyCount: input.keyCount,
        keyNumber: input.keyNumber,
        handedOverTo: input.handedOverTo,
        handedOverBy: input.handedOverBy,
        handedOverAt: new Date(),
        remarks: input.remarks,
      },
    });

    // Emit event
    await eventBus.emit('handover.keys_handed_over', {
      handoverId,
      keyType: input.keyType,
      keyCount: input.keyCount,
    });

    logger.info('Keys handed over', { handoverId, keyType: input.keyType });

    return keyRecord;
  }

  /**
   * Complete handover
   */
  async completeHandover(id: string, userId: string): Promise<Handover> {
    const handover = await this.getHandoverById(id, true);

    // Verify all documents are verified
    const documents = await this.getRequiredDocuments(id);
    const pendingDocs = documents.filter(d => d.status !== 'VERIFIED');

    if (pendingDocs.length > 0) {
      throw new BusinessRuleError('All documents must be verified before completing handover', {
        pendingDocuments: pendingDocs.map(d => d.name),
      });
    }

    // Verify keys have been handed over
    const keys = await db.keyHandover.findMany({ where: { handoverId: id } });
    if (keys.length === 0) {
      throw new BusinessRuleError('Keys must be handed over before completing handover');
    }

    const completedHandover = await this.updateStatus(id, 'COMPLETED', userId);

    // Update property status
    if (handover.booking?.propertyId) {
      await db.property.update({
        where: { id: handover.booking.propertyId },
        data: { status: 'SOLD' },
      });
    }

    // Emit completion event
    await eventBus.emit('handover.completed', {
      handoverId: id,
      bookingId: handover.bookingId,
      customerId: handover.booking?.customer?.id,
    });

    logger.info('Handover completed', { handoverId: id });

    return completedHandover;
  }

  // ============================================
  // PRIVATE HELPER METHODS
  // ============================================

  /**
   * Create inspection checklist items
   */
  private async createInspectionChecklist(handoverId: string): Promise<void> {
    const items = DEFAULT_INSPECTION_ITEMS.map((item, index) => ({
      id: generateId(`INSP`),
      handoverId,
      category: item.category,
      itemName: item.item,
      status: 'PENDING',
    }));

    await db.handoverInspection.createMany({ data: items });
  }

  /**
   * Create required documents
   */
  private async createRequiredDocuments(handoverId: string): Promise<void> {
    const documents = REQUIRED_DOCUMENTS.map(doc => ({
      id: generateId('DOC'),
      handoverId,
      documentName: doc.name,
      documentType: doc.type,
      status: 'PENDING',
      isRequired: doc.required,
    }));

    await db.handoverDocument.createMany({ data: documents });
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const handoverService = new HandoverService();
