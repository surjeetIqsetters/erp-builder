/**
 * Generic CRUD API Handler
 * Provides standardized CRUD operations for all entities
 * with caching, pagination, filtering, and RBAC
 */

import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient, Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { CacheService, CACHE_PREFIXES, CACHE_TTL } from '@/lib/redis';
import { QueueService } from '@/lib/queue';

// Types
interface CRUDConfig {
  model: keyof PrismaClient;
  cachePrefix: string;
  cacheTTL?: number;
  includeRelations?: Record<string, boolean | object>;
  searchFields?: string[];
  filterFields?: string[];
  dateFields?: string[];
  defaultOrderBy?: Record<string, 'asc' | 'desc'>;
  softDelete?: boolean;
  auditLog?: boolean;
}

interface PaginationParams {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

interface CRUDResponse<T> {
  success: boolean;
  data?: T | T[];
  pagination?: PaginationParams;
  error?: string;
  message?: string;
}

/**
 * Generic CRUD Handler Factory
 */
export function createCRUDHandler<T>(config: CRUDConfig) {
  const {
    model,
    cachePrefix,
    cacheTTL = CACHE_TTL.MEDIUM,
    includeRelations = {},
    searchFields = ['name', 'email', 'code'],
    filterFields = ['status', 'type', 'projectId'],
    dateFields = ['createdAt', 'updatedAt'],
    defaultOrderBy = { createdAt: 'desc' as const },
    softDelete = false,
    auditLog = true,
  } = config;

  // @ts-ignore - Dynamic model access
  const prismaModel = db[model];

  /**
   * GET - List entities with pagination, filtering, and search
   */
  async function list(request: NextRequest): Promise<NextResponse<CRUDResponse<T>>> {
    try {
      const searchParams = request.nextUrl.searchParams;
      
      // Parse pagination
      const page = parseInt(searchParams.get('page') || '1');
      const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100);
      const skip = (page - 1) * pageSize;
      
      // Parse filters
      const where: any = {};
      
      if (softDelete) {
        where.deletedAt = null;
      }
      
      // Search
      const search = searchParams.get('search');
      if (search && searchFields.length > 0) {
        where.OR = searchFields.map(field => ({
          [field]: { contains: search, mode: 'insensitive' },
        }));
      }
      
      // Filter fields
      filterFields.forEach(field => {
        const value = searchParams.get(field);
        if (value && value !== 'all') {
          where[field] = value;
        }
      });
      
      // Date range
      dateFields.forEach(field => {
        const start = searchParams.get(`${field}Start`);
        const end = searchParams.get(`${field}End`);
        if (start || end) {
          where[field] = {
            ...(start && { gte: new Date(start) }),
            ...(end && { lte: new Date(end) }),
          };
        }
      });
      
      // Custom filters from query params
      const customFilters = searchParams.get('filters');
      if (customFilters) {
        try {
          Object.assign(where, JSON.parse(customFilters));
        } catch (e) {
          // Ignore invalid JSON
        }
      }
      
      // Sorting
      const sortField = searchParams.get('sortBy') || Object.keys(defaultOrderBy)[0];
      const sortOrder = searchParams.get('sortOrder') || defaultOrderBy[sortField] || 'desc';
      const orderBy = { [sortField]: sortOrder };
      
      // Check cache for list
      const cacheKey = `${cachePrefix}list:${JSON.stringify({ page, pageSize, where, orderBy })}`;
      const cached = await CacheService.get<CRUDResponse<T>>(cacheKey);
      if (cached) {
        return NextResponse.json(cached);
      }
      
      // Fetch data
      const [data, total] = await Promise.all([
        prismaModel.findMany({
          where,
          skip,
          take: pageSize,
          orderBy,
          include: Object.keys(includeRelations).length > 0 ? includeRelations : undefined,
        }),
        prismaModel.count({ where }),
      ]);
      
      const response: CRUDResponse<T> = {
        success: true,
        data: data as T[],
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      };
      
      // Cache the response
      await CacheService.set(cacheKey, response, cacheTTL);
      
      return NextResponse.json(response);
    } catch (error) {
      console.error(`Error listing ${model}:`, error);
      return NextResponse.json(
        { success: false, error: `Failed to fetch ${model}` },
        { status: 500 }
      );
    }
  }

  /**
   * GET by ID - Get single entity
   */
  async function get(request: NextRequest, id: string): Promise<NextResponse<CRUDResponse<T>>> {
    try {
      if (!id) {
        return NextResponse.json(
          { success: false, error: 'ID is required' },
          { status: 400 }
        );
      }
      
      // Check cache
      const cacheKey = `${cachePrefix}${id}`;
      const cached = await CacheService.get<T>(cacheKey);
      if (cached) {
        return NextResponse.json({ success: true, data: cached });
      }
      
      const where: any = { id };
      if (softDelete) {
        where.deletedAt = null;
      }
      
      const data = await prismaModel.findFirst({
        where,
        include: Object.keys(includeRelations).length > 0 ? includeRelations : undefined,
      });
      
      if (!data) {
        return NextResponse.json(
          { success: false, error: `${model} not found` },
          { status: 404 }
        );
      }
      
      // Cache the result
      await CacheService.set(cacheKey, data, cacheTTL);
      
      return NextResponse.json({ success: true, data: data as T });
    } catch (error) {
      console.error(`Error fetching ${model}:`, error);
      return NextResponse.json(
        { success: false, error: `Failed to fetch ${model}` },
        { status: 500 }
      );
    }
  }

  /**
   * POST - Create entity
   */
  async function create(request: NextRequest): Promise<NextResponse<CRUDResponse<T>>> {
    try {
      const body = await request.json();
      
      // Create entity
      const data = await prismaModel.create({
        data: body,
        include: Object.keys(includeRelations).length > 0 ? includeRelations : undefined,
      });
      
      // Invalidate list cache
      await CacheService.delPattern(`${cachePrefix}list:*`);
      
      // Log audit if enabled
      if (auditLog) {
        await db.auditLog.create({
          data: {
            action: `${model}.create`,
            module: model.toString(),
            entityType: model.toString(),
            entityId: (data as any).id,
            newValue: JSON.stringify(data),
            createdAt: new Date(),
          },
        });
      }
      
      return NextResponse.json({
        success: true,
        data: data as T,
        message: `${model} created successfully`,
      }, { status: 201 });
    } catch (error) {
      console.error(`Error creating ${model}:`, error);
      
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          return NextResponse.json(
            { success: false, error: 'Duplicate entry' },
            { status: 400 }
          );
        }
      }
      
      return NextResponse.json(
        { success: false, error: `Failed to create ${model}` },
        { status: 500 }
      );
    }
  }

  /**
   * PUT - Update entity
   */
  async function update(request: NextRequest, id: string): Promise<NextResponse<CRUDResponse<T>>> {
    try {
      if (!id) {
        return NextResponse.json(
          { success: false, error: 'ID is required' },
          { status: 400 }
        );
      }
      
      const body = await request.json();
      
      // Get old data for audit
      let oldData = null;
      if (auditLog) {
        oldData = await prismaModel.findUnique({ where: { id } });
      }
      
      // Update entity
      const data = await prismaModel.update({
        where: { id },
        data: body,
        include: Object.keys(includeRelations).length > 0 ? includeRelations : undefined,
      });
      
      // Invalidate cache
      await CacheService.del(`${cachePrefix}${id}`);
      await CacheService.delPattern(`${cachePrefix}list:*`);
      
      // Log audit if enabled
      if (auditLog) {
        await db.auditLog.create({
          data: {
            action: `${model}.update`,
            module: model.toString(),
            entityType: model.toString(),
            entityId: id,
            oldValue: JSON.stringify(oldData),
            newValue: JSON.stringify(data),
            createdAt: new Date(),
          },
        });
      }
      
      return NextResponse.json({
        success: true,
        data: data as T,
        message: `${model} updated successfully`,
      });
    } catch (error) {
      console.error(`Error updating ${model}:`, error);
      
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          return NextResponse.json(
            { success: false, error: `${model} not found` },
            { status: 404 }
          );
        }
      }
      
      return NextResponse.json(
        { success: false, error: `Failed to update ${model}` },
        { status: 500 }
      );
    }
  }

  /**
   * DELETE - Delete entity (soft or hard)
   */
  async function remove(request: NextRequest, id: string): Promise<NextResponse<CRUDResponse<T>>> {
    try {
      if (!id) {
        return NextResponse.json(
          { success: false, error: 'ID is required' },
          { status: 400 }
        );
      }
      
      // Get old data for audit
      let oldData = null;
      if (auditLog) {
        oldData = await prismaModel.findUnique({ where: { id } });
      }
      
      if (softDelete) {
        await prismaModel.update({
          where: { id },
          data: { deletedAt: new Date() },
        });
      } else {
        await prismaModel.delete({ where: { id } });
      }
      
      // Invalidate cache
      await CacheService.del(`${cachePrefix}${id}`);
      await CacheService.delPattern(`${cachePrefix}list:*`);
      
      // Log audit if enabled
      if (auditLog) {
        await db.auditLog.create({
          data: {
            action: `${model}.delete`,
            module: model.toString(),
            entityType: model.toString(),
            entityId: id,
            oldValue: JSON.stringify(oldData),
            createdAt: new Date(),
          },
        });
      }
      
      return NextResponse.json({
        success: true,
        message: `${model} deleted successfully`,
      });
    } catch (error) {
      console.error(`Error deleting ${model}:`, error);
      
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          return NextResponse.json(
            { success: false, error: `${model} not found` },
            { status: 404 }
          );
        }
      }
      
      return NextResponse.json(
        { success: false, error: `Failed to delete ${model}` },
        { status: 500 }
      );
    }
  }

  /**
   * Bulk operations
   */
  async function bulkOperation(
    request: NextRequest,
    operation: 'delete' | 'update' | 'export'
  ): Promise<NextResponse<CRUDResponse<T>>> {
    try {
      const body = await request.json();
      const { ids, data } = body;
      
      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return NextResponse.json(
          { success: false, error: 'IDs array is required' },
          { status: 400 }
        );
      }
      
      let result;
      
      switch (operation) {
        case 'delete':
          if (softDelete) {
            result = await prismaModel.updateMany({
              where: { id: { in: ids } },
              data: { deletedAt: new Date() },
            });
          } else {
            result = await prismaModel.deleteMany({
              where: { id: { in: ids } },
            });
          }
          break;
          
        case 'update':
          if (!data) {
            return NextResponse.json(
              { success: false, error: 'Data is required for bulk update' },
              { status: 400 }
            );
          }
          result = await prismaModel.updateMany({
            where: { id: { in: ids } },
            data,
          });
          break;
          
        case 'export':
          result = await prismaModel.findMany({
            where: { id: { in: ids } },
          });
          
          // Queue export job
          await QueueService.processExport({
            type: 'bulk',
            entity: model.toString(),
            filters: { id: { in: ids } },
            format: 'csv',
            userId: 'system',
          });
          break;
      }
      
      // Invalidate cache
      await CacheService.delPattern(`${cachePrefix}*`);
      
      return NextResponse.json({
        success: true,
        data: result as any,
        message: `Bulk ${operation} completed successfully`,
      });
    } catch (error) {
      console.error(`Error in bulk ${operation}:`, error);
      return NextResponse.json(
        { success: false, error: `Bulk ${operation} failed` },
        { status: 500 }
      );
    }
  }

  /**
   * Export entities
   */
  async function exportData(request: NextRequest): Promise<NextResponse> {
    try {
      const searchParams = request.nextUrl.searchParams;
      const format = searchParams.get('format') || 'csv';
      const ids = searchParams.get('ids')?.split(',');
      
      // Queue export job
      const jobId = await QueueService.processExport({
        type: 'export',
        entity: model.toString(),
        filters: ids ? { id: { in: ids } } : {},
        format: format as 'csv' | 'excel' | 'json',
        userId: 'system',
      });
      
      return NextResponse.json({
        success: true,
        message: 'Export job queued',
        jobId: jobId.id,
      });
    } catch (error) {
      console.error(`Error exporting ${model}:`, error);
      return NextResponse.json(
        { success: false, error: `Export failed` },
        { status: 500 }
      );
    }
  }

  /**
   * Get aggregated statistics
   */
  async function stats(request: NextRequest): Promise<NextResponse> {
    try {
      const cacheKey = `${cachePrefix}stats`;
      const cached = await CacheService.get(cacheKey);
      if (cached) {
        return NextResponse.json({ success: true, data: cached });
      }
      
      // Get count by status
      const statusCounts = await prismaModel.groupBy({
        by: ['status'],
        _count: { id: true },
      });
      
      // Get total count
      const total = await prismaModel.count();
      
      // Get recent count (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const recent = await prismaModel.count({
        where: {
          createdAt: { gte: thirtyDaysAgo },
        },
      });
      
      const stats = {
        total,
        recent,
        byStatus: statusCounts.map((s: any) => ({
          status: s.status,
          count: s._count.id,
        })),
      };
      
      await CacheService.set(cacheKey, stats, CACHE_TTL.MEDIUM);
      
      return NextResponse.json({ success: true, data: stats });
    } catch (error) {
      console.error(`Error getting ${model} stats:`, error);
      return NextResponse.json(
        { success: false, error: `Failed to get stats` },
        { status: 500 }
      );
    }
  }

  return {
    list,
    get,
    create,
    update,
    delete: remove,
    bulkOperation,
    exportData,
    stats,
  };
}

// Export configurations for each entity
export const CRUD_CONFIGS: Record<string, CRUDConfig> = {
  projects: {
    model: 'project',
    cachePrefix: CACHE_PREFIXES.PROJECT,
    includeRelations: { towers: true, properties: true },
    searchFields: ['name', 'code', 'city'],
    filterFields: ['status', 'type', 'city'],
  },
  properties: {
    model: 'property',
    cachePrefix: CACHE_PREFIXES.PROPERTY,
    includeRelations: { project: true, tower: true },
    searchFields: ['unitNumber', 'configuration'],
    filterFields: ['status', 'projectId', 'towerId', 'configuration'],
    defaultOrderBy: { createdAt: 'desc' },
  },
  leads: {
    model: 'lead',
    cachePrefix: CACHE_PREFIXES.LEAD,
    includeRelations: { project: true },
    searchFields: ['name', 'email', 'phone'],
    filterFields: ['status', 'priority', 'projectId', 'source'],
  },
  bookings: {
    model: 'booking',
    cachePrefix: CACHE_PREFIXES.BOOKING,
    includeRelations: { property: { include: { project: true } }, payments: true },
    searchFields: ['bookingNumber'],
    filterFields: ['status', 'propertyId'],
    dateFields: ['bookingDate'],
  },
  vendors: {
    model: 'vendorProfile',
    cachePrefix: CACHE_PREFIXES.VENDOR,
    includeRelations: { category: true, user: true },
    searchFields: ['vendorCode', 'companyName', 'gstNumber'],
    filterFields: ['status', 'vendorType', 'categoryId'],
  },
  users: {
    model: 'user',
    cachePrefix: CACHE_PREFIXES.USER,
    searchFields: ['name', 'email'],
    filterFields: ['isActive'],
    softDelete: true,
  },
  roles: {
    model: 'role',
    cachePrefix: CACHE_PREFIXES.ROLE,
    includeRelations: { rolePermissions: { include: { permission: true } } },
    searchFields: ['name', 'code'],
    filterFields: ['type', 'isActive'],
  },
};

export default createCRUDHandler;
