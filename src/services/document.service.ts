/**
 * ============================================
 * DOCUMENT SERVICE
 * ============================================
 * 
 * Purpose: Business logic layer for Document operations
 * 
 * Features:
 * - Document lifecycle management
 * - File upload handling
 * - Version control
 * - Access control
 * 
 * @module services/document.service
 */

import { Document } from '@prisma/client';
import { 
  documentRepository, 
  DocumentRepository, 
  DocumentWithRelations, 
  CreateDocumentDTO, 
  UpdateDocumentDTO, 
  DocumentFilterDTO,
  DocumentStatistics 
} from '@/repositories/document.repository';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { NotFoundError, ValidationError, BusinessRuleError, assertExists } from '@/lib/core/errors';

// ============================================
// TYPES
// ============================================

export interface CreateDocumentInput {
  name: string;
  type: string;
  category: string;
  description?: string | null;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  uploadedById?: string | null;
  bookingId?: string | null;
  customerId?: string | null;
  projectId?: string | null;
  isPublic?: boolean;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export interface UpdateDocumentInput {
  name?: string;
  description?: string | null;
  isPublic?: boolean;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export interface DocumentQueryInput {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  type?: string | string[];
  category?: string | string[];
  uploadedById?: string;
  bookingId?: string;
  customerId?: string;
  projectId?: string;
  isPublic?: boolean;
  isArchived?: boolean;
  search?: string;
}

export interface PaginatedDocuments {
  data: DocumentWithRelations[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// ============================================
// DOCUMENT CATEGORIES
// ============================================

export const DOCUMENT_CATEGORIES = {
  KYC: 'KYC Documents',
  AGREEMENT: 'Agreements',
  LEGAL: 'Legal Documents',
  FINANCIAL: 'Financial Documents',
  TECHNICAL: 'Technical Documents',
  MARKETING: 'Marketing Materials',
  OTHER: 'Other',
} as const;

export const DOCUMENT_TYPES = {
  PDF: 'application/pdf',
  JPG: 'image/jpeg',
  PNG: 'image/png',
  DOC: 'application/msword',
  DOCX: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  XLS: 'application/vnd.ms-excel',
  XLSX: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
} as const;

// ============================================
// DOCUMENT SERVICE CLASS
// ============================================

export class DocumentService {
  private repository: DocumentRepository;
  private cachePrefix = 'document';
  private cacheTTL = 600; // 10 minutes

  constructor(repository: DocumentRepository = documentRepository) {
    this.repository = repository;
  }

  // ============================================
  // CREATE OPERATIONS
  // ============================================

  /**
   * Upload a new document
   */
  async uploadDocument(input: CreateDocumentInput, userId?: string): Promise<Document> {
    // Validate file size (max 50MB)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (input.fileSize > maxSize) {
      throw new ValidationError('File size exceeds maximum allowed (50MB)', { fileSize: input.fileSize });
    }

    // Create document
    const document = await this.repository.create({
      ...input,
      uploadedById: userId || input.uploadedById,
      isPublic: input.isPublic ?? false,
      isArchived: false,
    });

    // Emit event
    await eventBus.emit('document.uploaded', {
      documentId: document.id,
      name: document.name,
      type: document.type,
      uploadedBy: userId,
    });

    logger.info('Document uploaded', { documentId: document.id, name: document.name });

    return document;
  }

  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get document by ID
   */
  async getDocumentById(id: string): Promise<DocumentWithRelations> {
    const cacheKey = `${this.cachePrefix}:${id}`;
    const cached = await cache.get<DocumentWithRelations>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const document = await this.repository.findByIdWithRelations(id);
    assertExists(document, 'Document', id);

    await cache.set(cacheKey, document, this.cacheTTL);

    return document;
  }

  /**
   * Get documents with filtering and pagination
   */
  async getDocuments(query: DocumentQueryInput): Promise<PaginatedDocuments> {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = query;

    const filter: DocumentFilterDTO = {
      type: query.type,
      category: query.category,
      uploadedById: query.uploadedById,
      bookingId: query.bookingId,
      customerId: query.customerId,
      projectId: query.projectId,
      isPublic: query.isPublic,
      isArchived: query.isArchived,
      search: query.search,
    };

    // Remove undefined values
    Object.keys(filter).forEach(key => {
      if (filter[key as keyof DocumentFilterDTO] === undefined) {
        delete filter[key as keyof DocumentFilterDTO];
      }
    });

    return this.repository.findWithFilter(filter, page, limit, sortBy, sortOrder);
  }

  /**
   * Get documents by booking
   */
  async getDocumentsByBooking(bookingId: string): Promise<Document[]> {
    return this.repository.findByBooking(bookingId);
  }

  /**
   * Get documents by customer
   */
  async getDocumentsByCustomer(customerId: string): Promise<Document[]> {
    return this.repository.findByCustomer(customerId);
  }

  /**
   * Get document statistics
   */
  async getStatistics(projectId?: string): Promise<DocumentStatistics> {
    const cacheKey = `document:stats:${projectId || 'all'}`;
    
    return cache.memoize(
      cacheKey,
      () => this.repository.getStatistics(projectId),
      300 // 5 minutes cache
    );
  }

  /**
   * Get storage usage
   */
  async getStorageUsage(projectId?: string): Promise<{ totalSize: number; documentCount: number }> {
    return this.repository.getStorageUsage(projectId);
  }

  // ============================================
  // UPDATE OPERATIONS
  // ============================================

  /**
   * Update document
   */
  async updateDocument(id: string, input: UpdateDocumentInput): Promise<Document> {
    const document = await this.repository.findById(id);
    assertExists(document, 'Document', id);

    const updated = await this.repository.update(id, input);

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);

    // Emit event
    await eventBus.emit('document.updated', {
      documentId: id,
      changes: input,
    });

    logger.info('Document updated', { documentId: id });

    return updated;
  }

  /**
   * Archive document
   */
  async archiveDocument(id: string): Promise<Document> {
    const document = await this.repository.archive(id);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('document.archived', { documentId: id });

    logger.info('Document archived', { documentId: id });

    return document;
  }

  /**
   * Restore archived document
   */
  async restoreDocument(id: string): Promise<Document> {
    const document = await this.repository.restore(id);

    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Document restored', { documentId: id });

    return document;
  }

  /**
   * Make document public
   */
  async makePublic(id: string): Promise<Document> {
    const document = await this.repository.makePublic(id);

    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Document made public', { documentId: id });

    return document;
  }

  /**
   * Make document private
   */
  async makePrivate(id: string): Promise<Document> {
    const document = await this.repository.makePrivate(id);

    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Document made private', { documentId: id });

    return document;
  }

  // ============================================
  // DELETE OPERATIONS
  // ============================================

  /**
   * Delete document
   */
  async deleteDocument(id: string): Promise<void> {
    const document = await this.repository.findById(id);
    assertExists(document, 'Document', id);

    // Check if document is linked to active booking
    if (document.bookingId) {
      throw new BusinessRuleError('Cannot delete document linked to an active booking', { documentId: id });
    }

    await this.repository.delete(id);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('document.deleted', { documentId: id, fileUrl: document.fileUrl });

    logger.info('Document deleted', { documentId: id });
  }

  // ============================================
  // BULK OPERATIONS
  // ============================================

  /**
   * Bulk archive documents
   */
  async bulkArchive(ids: string[]): Promise<number> {
    const count = await this.repository.bulkArchive(ids);

    await Promise.all(
      ids.map(id => cache.delete(`${this.cachePrefix}:${id}`))
    );

    logger.info('Bulk archive completed', { count });

    return count;
  }

  /**
   * Bulk delete documents
   */
  async bulkDelete(ids: string[]): Promise<number> {
    const count = await this.repository.bulkDelete(ids);

    await Promise.all(
      ids.map(id => cache.delete(`${this.cachePrefix}:${id}`))
    );

    logger.info('Bulk delete completed', { count });

    return count;
  }

  /**
   * Bulk update category
   */
  async bulkUpdateCategory(ids: string[], category: string): Promise<number> {
    const count = await this.repository.bulkUpdateCategory(ids, category);

    await Promise.all(
      ids.map(id => cache.delete(`${this.cachePrefix}:${id}`))
    );

    logger.info('Bulk category update completed', { count, category });

    return count;
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const documentService = new DocumentService();
export type { CreateDocumentInput, UpdateDocumentInput, DocumentQueryInput, PaginatedDocuments };
