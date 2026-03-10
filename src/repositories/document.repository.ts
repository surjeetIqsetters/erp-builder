/**
 * ============================================
 * DOCUMENT REPOSITORY
 * ============================================
 * 
 * Purpose: Data access layer for Document entity
 * 
 * Features:
 * - CRUD operations for documents
 * - Document versioning
 * - Document search and filtering
 * - Statistics and aggregations
 * 
 * @module repositories/document.repository
 */

import { Document } from '@prisma/client';
import { BaseRepository, Filter, PaginatedResult, TransactionClient } from './base.repository';
import { logger } from '@/lib/core/logger';

// ============================================
// TYPES
// ============================================

/**
 * Document with related entities
 */
export type DocumentWithRelations = Document & {
  uploadedBy?: { id: string; name: string } | null;
  booking?: { id: string; bookingNumber: string } | null;
  customer?: { id: string; name: string } | null;
  project?: { id: string; name: string } | null;
};

/**
 * Create document DTO
 */
export interface CreateDocumentDTO {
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
  isArchived?: boolean;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * Update document DTO
 */
export interface UpdateDocumentDTO {
  name?: string;
  type?: string;
  category?: string;
  description?: string | null;
  isPublic?: boolean;
  isArchived?: boolean;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * Document filter DTO
 */
export interface DocumentFilterDTO extends Filter<Document> {
  search?: string;
  type?: string | string[];
  category?: string | string[];
  uploadedById?: string;
  bookingId?: string;
  customerId?: string;
  projectId?: string;
  isPublic?: boolean;
  isArchived?: boolean;
  dateFrom?: Date;
  dateTo?: Date;
}

/**
 * Document statistics
 */
export interface DocumentStatistics {
  total: number;
  byType: Array<{ type: string; count: number }>;
  byCategory: Array<{ category: string; count: number }>;
  totalSize: number;
  avgSize: number;
}

// ============================================
// DOCUMENT REPOSITORY
// ============================================

/**
 * Document Repository
 * Handles all data access operations for Document entity
 */
export class DocumentRepository extends BaseRepository<Document, CreateDocumentDTO, UpdateDocumentDTO> {
  constructor() {
    super('document');
  }

  // ============================================
  // CUSTOM QUERIES
  // ============================================

  /**
   * Find documents by booking
   */
  async findByBooking(bookingId: string): Promise<Document[]> {
    return this.findMany({ bookingId } as Filter<Document>);
  }

  /**
   * Find documents by customer
   */
  async findByCustomer(customerId: string): Promise<Document[]> {
    return this.findMany({ customerId } as Filter<Document>);
  }

  /**
   * Find documents by project
   */
  async findByProject(projectId: string): Promise<Document[]> {
    return this.findMany({ projectId } as Filter<Document>);
  }

  /**
   * Find documents by type
   */
  async findByType(type: string): Promise<Document[]> {
    return this.findMany({ type } as Filter<Document>);
  }

  /**
   * Find documents by category
   */
  async findByCategory(category: string): Promise<Document[]> {
    return this.findMany({ category } as Filter<Document>);
  }

  /**
   * Find public documents
   */
  async findPublic(): Promise<Document[]> {
    return this.findMany({ isPublic: true, isArchived: false } as Filter<Document>);
  }

  /**
   * Find documents with advanced filtering
   */
  async findWithFilter(
    filter: DocumentFilterDTO,
    page: number = 1,
    limit: number = 20,
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<PaginatedResult<DocumentWithRelations>> {
    const where: Record<string, unknown> = {};

    // Type filter
    if (filter.type) {
      where.type = Array.isArray(filter.type) ? { in: filter.type } : filter.type;
    }

    // Category filter
    if (filter.category) {
      where.category = Array.isArray(filter.category) ? { in: filter.category } : filter.category;
    }

    // Related entity filters
    if (filter.uploadedById) where.uploadedById = filter.uploadedById;
    if (filter.bookingId) where.bookingId = filter.bookingId;
    if (filter.customerId) where.customerId = filter.customerId;
    if (filter.projectId) where.projectId = filter.projectId;

    // Visibility filters
    if (filter.isPublic !== undefined) where.isPublic = filter.isPublic;
    if (filter.isArchived !== undefined) where.isArchived = filter.isArchived;

    // Date range filter
    if (filter.dateFrom || filter.dateTo) {
      where.createdAt = {};
      if (filter.dateFrom) (where.createdAt as Record<string, unknown>).gte = filter.dateFrom;
      if (filter.dateTo) (where.createdAt as Record<string, unknown>).lte = filter.dateTo;
    }

    // Search filter
    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    return this.findManyPaginated(where as Filter<Document>, { page, limit }, { sortBy, sortOrder }, {
      include: {
        uploadedBy: { select: { id: true, name: true } },
        booking: { select: { id: true, bookingNumber: true } },
        customer: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    }) as Promise<PaginatedResult<DocumentWithRelations>>;
  }

  /**
   * Get document with relations
   */
  async findByIdWithRelations(id: string): Promise<DocumentWithRelations | null> {
    try {
      return await this.model.findUnique({
        where: { id },
        include: {
          uploadedBy: { select: { id: true, name: true } },
          booking: { select: { id: true, bookingNumber: true } },
          customer: { select: { id: true, name: true } },
          project: { select: { id: true, name: true } },
        },
      });
    } catch (error) {
      logger.error('Error finding document with relations', error as Error, { id });
      throw error;
    }
  }

  // ============================================
  // DOCUMENT MANAGEMENT
  // ============================================

  /**
   * Archive document
   */
  async archive(id: string, tx?: TransactionClient): Promise<Document> {
    return this.update(id, { isArchived: true }, tx);
  }

  /**
   * Restore archived document
   */
  async restore(id: string, tx?: TransactionClient): Promise<Document> {
    return this.update(id, { isArchived: false }, tx);
  }

  /**
   * Make document public
   */
  async makePublic(id: string, tx?: TransactionClient): Promise<Document> {
    return this.update(id, { isPublic: true }, tx);
  }

  /**
   * Make document private
   */
  async makePrivate(id: string, tx?: TransactionClient): Promise<Document> {
    return this.update(id, { isPublic: false }, tx);
  }

  // ============================================
  // STATISTICS
  // ============================================

  /**
   * Get document statistics
   */
  async getStatistics(projectId?: string): Promise<DocumentStatistics> {
    try {
      const where = projectId ? { projectId } : {};

      const [total, byType, byCategory, sizeAgg] = await Promise.all([
        this.model.count({ where }),
        this.model.groupBy({
          by: ['type'],
          where,
          _count: true,
        }),
        this.model.groupBy({
          by: ['category'],
          where,
          _count: true,
        }),
        this.model.aggregate({
          where,
          _sum: { fileSize: true },
          _avg: { fileSize: true },
        }),
      ]);

      return {
        total,
        byType: byType.map((t: { type: string; _count: number }) => ({ type: t.type, count: t._count })),
        byCategory: byCategory.map((c: { category: string; _count: number }) => ({ category: c.category, count: c._count })),
        totalSize: (sizeAgg._sum.fileSize as number) || 0,
        avgSize: (sizeAgg._avg.fileSize as number) || 0,
      };
    } catch (error) {
      logger.error('Error getting document statistics', error as Error);
      throw error;
    }
  }

  /**
   * Get storage usage
   */
  async getStorageUsage(projectId?: string): Promise<{ totalSize: number; documentCount: number }> {
    try {
      const where = projectId ? { projectId } : {};
      
      const result = await this.model.aggregate({
        where,
        _sum: { fileSize: true },
        _count: true,
      });

      return {
        totalSize: (result._sum.fileSize as number) || 0,
        documentCount: result._count,
      };
    } catch (error) {
      logger.error('Error getting storage usage', error as Error);
      throw error;
    }
  }

  // ============================================
  // BULK OPERATIONS
  // ============================================

  /**
   * Bulk archive documents
   */
  async bulkArchive(ids: string[]): Promise<number> {
    return this.updateMany(
      { id: { in: ids } } as Filter<Document>,
      { isArchived: true } as Partial<UpdateDocumentDTO>
    );
  }

  /**
   * Bulk delete documents
   */
  async bulkDelete(ids: string[]): Promise<number> {
    return this.deleteMany({ id: { in: ids } } as Filter<Document>);
  }

  /**
   * Bulk update category
   */
  async bulkUpdateCategory(ids: string[], category: string): Promise<number> {
    return this.updateMany(
      { id: { in: ids } } as Filter<Document>,
      { category } as Partial<UpdateDocumentDTO>
    );
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const documentRepository = new DocumentRepository();
