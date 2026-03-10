/**
 * Unified CRUD API Route
 * Handles all entity operations through a single endpoint
 * 
 * Usage:
 * GET /api/v2/crud?model=leads&page=1&pageSize=20
 * GET /api/v2/crud/[id]?model=leads
 * POST /api/v2/crud?model=leads
 * PUT /api/v2/crud/[id]?model=leads
 * DELETE /api/v2/crud/[id]?model=leads
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { CacheService, CACHE_PREFIXES, CACHE_TTL } from '@/lib/redis';

// Model configurations
const MODEL_CONFIGS: Record<string, {
  model: string;
  searchFields: string[];
  filterFields: string[];
  include?: any;
  orderBy?: any;
}> = {
  leads: {
    model: 'lead',
    searchFields: ['name', 'email', 'phone'],
    filterFields: ['status', 'priority', 'source', 'projectId'],
    include: { project: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  },
  properties: {
    model: 'property',
    searchFields: ['unitNumber', 'configuration'],
    filterFields: ['status', 'projectId', 'towerId', 'configuration'],
    include: {
      project: { select: { id: true, name: true } },
      tower: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  },
  projects: {
    model: 'project',
    searchFields: ['name', 'code', 'city'],
    filterFields: ['status', 'type', 'city'],
    orderBy: { createdAt: 'desc' },
  },
  bookings: {
    model: 'booking',
    searchFields: ['bookingNumber'],
    filterFields: ['status', 'propertyId'],
    include: {
      property: {
        select: {
          id: true,
          unitNumber: true,
          configuration: true,
          project: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: { bookingDate: 'desc' },
  },
  payments: {
    model: 'payment',
    searchFields: ['paymentNumber'],
    filterFields: ['status', 'bookingId'],
    orderBy: { dueDate: 'asc' },
  },
  vendors: {
    model: 'vendorProfile',
    searchFields: ['vendorCode', 'companyName', 'gstNumber'],
    filterFields: ['status', 'vendorType', 'categoryId'],
    include: {
      category: { select: { id: true, name: true } },
      user: { select: { id: true, name: true, email: true, phone: true } },
    },
    orderBy: { createdAt: 'desc' },
  },
  users: {
    model: 'user',
    searchFields: ['name', 'email'],
    filterFields: ['isActive'],
    orderBy: { createdAt: 'desc' },
  },
  roles: {
    model: 'role',
    searchFields: ['name', 'code'],
    filterFields: ['type', 'isActive'],
    include: {
      _count: { select: { userRoles: true, rolePermissions: true } },
    },
    orderBy: { level: 'asc' },
  },
  permissions: {
    model: 'permission',
    searchFields: ['name', 'code'],
    filterFields: ['module', 'action', 'isActive'],
    orderBy: [{ module: 'asc' }, { action: 'asc' }],
  },
  constructionPhases: {
    model: 'constructionPhase',
    searchFields: ['name'],
    filterFields: ['projectId', 'status'],
    include: { project: { select: { id: true, name: true } } },
    orderBy: [{ projectId: 'asc' }, { phaseNumber: 'asc' }],
  },
  vendorCategories: {
    model: 'vendorCategory',
    searchFields: ['name', 'code'],
    orderBy: { name: 'asc' },
  },
  auditLogs: {
    model: 'auditLog',
    searchFields: [],
    filterFields: ['module', 'action'],
    orderBy: { createdAt: 'desc' },
  },
};

// Helper to get model from db
function getModel(modelName: string) {
  return (db as any)[modelName];
}

// GET handler
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const modelName = searchParams.get('model');
    const id = searchParams.get('id');
    
    if (!modelName || !MODEL_CONFIGS[modelName]) {
      return NextResponse.json(
        { success: false, error: `Invalid model: ${modelName}. Available: ${Object.keys(MODEL_CONFIGS).join(', ')}` },
        { status: 400 }
      );
    }
    
    const config = MODEL_CONFIGS[modelName];
    const model = getModel(config.model);
    
    // Get single record by ID
    if (id) {
      const cacheKey = `${CACHE_PREFIXES[modelName]}${id}`;
      const cached = await CacheService.get(cacheKey);
      if (cached) {
        return NextResponse.json({ success: true, data: cached });
      }
      
      const data = await model.findUnique({
        where: { id },
        include: config.include,
      });
      
      if (!data) {
        return NextResponse.json(
          { success: false, error: `${modelName} not found` },
          { status: 404 }
        );
      }
      
      await CacheService.set(cacheKey, data, CACHE_TTL.MEDIUM);
      return NextResponse.json({ success: true, data });
    }
    
    // Get stats
    if (searchParams.get('stats') === 'true') {
      const total = await model.count();
      const statusField = 'status';
      
      let byStatus = [];
      try {
        byStatus = await model.groupBy({
          by: [statusField],
          _count: { id: true },
        });
      } catch (e) {
        // Some models don't have status
      }
      
      return NextResponse.json({
        success: true,
        data: {
          total,
          byStatus: byStatus.map((s: any) => ({
            status: s[statusField],
            count: s._count.id,
          })),
        },
      });
    }
    
    // Build where clause
    const where: any = {};
    
    // Search
    const search = searchParams.get('search');
    if (search && config.searchFields.length > 0) {
      where.OR = config.searchFields.map(field => ({
        [field]: { contains: search, mode: 'insensitive' },
      }));
    }
    
    // Filters
    config.filterFields.forEach(field => {
      const value = searchParams.get(field);
      if (value && value !== 'all') {
        where[field] = value;
      }
    });
    
    // Date range
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const dateField = searchParams.get('dateField') || 'createdAt';
    if (startDate || endDate) {
      where[dateField] = {
        ...(startDate && { gte: new Date(startDate) }),
        ...(endDate && { lte: new Date(endDate) }),
      };
    }
    
    // Pagination
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100);
    const skip = (page - 1) * pageSize;
    
    // Sorting
    const sortBy = searchParams.get('sortBy');
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const orderBy = sortBy ? { [sortBy]: sortOrder } : config.orderBy;
    
    // Fetch data
    const [data, total] = await Promise.all([
      model.findMany({
        where,
        skip,
        take: pageSize,
        orderBy,
        include: config.include,
      }),
      model.count({ where }),
    ]);
    
    return NextResponse.json({
      success: true,
      data,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error('CRUD GET error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch data' },
      { status: 500 }
    );
  }
}

// POST handler
export async function POST(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const modelName = searchParams.get('model');
    
    if (!modelName || !MODEL_CONFIGS[modelName]) {
      return NextResponse.json(
        { success: false, error: 'Invalid model' },
        { status: 400 }
      );
    }
    
    const config = MODEL_CONFIGS[modelName];
    const model = getModel(config.model);
    const body = await request.json();
    
    const data = await model.create({
      data: body,
      include: config.include,
    });
    
    // Invalidate cache
    await CacheService.delPattern(`${CACHE_PREFIXES[modelName]}*`);
    
    return NextResponse.json({
      success: true,
      data,
      message: `${modelName} created successfully`,
    }, { status: 201 });
  } catch (error) {
    console.error('CRUD POST error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create record' },
      { status: 500 }
    );
  }
}

// PUT handler
export async function PUT(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const modelName = searchParams.get('model');
    const id = searchParams.get('id');
    
    if (!modelName || !MODEL_CONFIGS[modelName]) {
      return NextResponse.json(
        { success: false, error: 'Invalid model' },
        { status: 400 }
      );
    }
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID is required' },
        { status: 400 }
      );
    }
    
    const config = MODEL_CONFIGS[modelName];
    const model = getModel(config.model);
    const body = await request.json();
    
    const data = await model.update({
      where: { id },
      data: body,
      include: config.include,
    });
    
    // Invalidate cache
    await CacheService.del(`${CACHE_PREFIXES[modelName]}${id}`);
    await CacheService.delPattern(`${CACHE_PREFIXES[modelName]}list:*`);
    
    return NextResponse.json({
      success: true,
      data,
      message: `${modelName} updated successfully`,
    });
  } catch (error) {
    console.error('CRUD PUT error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update record' },
      { status: 500 }
    );
  }
}

// DELETE handler
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const modelName = searchParams.get('model');
    const id = searchParams.get('id');
    
    if (!modelName || !MODEL_CONFIGS[modelName]) {
      return NextResponse.json(
        { success: false, error: 'Invalid model' },
        { status: 400 }
      );
    }
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID is required' },
        { status: 400 }
      );
    }
    
    const config = MODEL_CONFIGS[modelName];
    const model = getModel(config.model);
    
    await model.delete({ where: { id } });
    
    // Invalidate cache
    await CacheService.del(`${CACHE_PREFIXES[modelName]}${id}`);
    await CacheService.delPattern(`${CACHE_PREFIXES[modelName]}*`);
    
    return NextResponse.json({
      success: true,
      message: `${modelName} deleted successfully`,
    });
  } catch (error) {
    console.error('CRUD DELETE error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete record' },
      { status: 500 }
    );
  }
}
