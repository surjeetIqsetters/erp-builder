import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { optionalAuth } from '@/lib/auth/cookies';

// GET /api/projects - List all projects with stats
// Query params: status, search, page, pageSize
// Returns: projects with tower counts, unit counts, revenue, occupancy
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Pagination
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || searchParams.get('limit') || '20');
    const skip = (page - 1) * pageSize;
    
    // Filters
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    const city = searchParams.get('city');
    const search = searchParams.get('search');
    
    const where: Record<string, unknown> = {};
    
    if (status && status !== 'all') where.status = status;
    if (type && type !== 'all') where.type = type;
    if (city && city !== 'all') where.city = city;
    
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { code: { contains: search } },
        { location: { contains: search } },
        { reraNumber: { contains: search } },
      ];
    }
    
    // Get total count for pagination
    const total = await db.project.count({ where });
    
    // Get projects with related data
    const projects = await db.project.findMany({
      where,
      include: {
        towers: {
          select: {
            id: true,
            name: true,
            code: true,
            totalUnits: true,
            status: true,
          },
        },
        constructions: {
          select: {
            id: true,
            name: true,
            progress: true,
            status: true,
          },
          orderBy: { phaseNumber: 'asc' },
        },
        _count: {
          select: {
            properties: true,
            leads: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: pageSize,
    });

    // Calculate comprehensive stats for each project
    const projectsWithStats = await Promise.all(projects.map(async (project) => {
      // Get property status counts
      const [availableUnits, bookedUnits, soldUnits, blockedUnits, reservedUnits] = await Promise.all([
        db.property.count({ where: { projectId: project.id, status: 'AVAILABLE' } }),
        db.property.count({ where: { projectId: project.id, status: 'BOOKED' } }),
        db.property.count({ where: { projectId: project.id, status: 'SOLD' } }),
        db.property.count({ where: { projectId: project.id, status: 'BLOCKED' } }),
        db.property.count({ where: { projectId: project.id, status: 'RESERVED' } }),
      ]);
      
      // Calculate total revenue from confirmed bookings
      const revenueResult = await db.booking.aggregate({
        where: {
          property: { projectId: project.id },
          status: { in: ['CONFIRMED', 'PENDING'] },
        },
        _sum: { totalAmount: true },
      });
      const totalRevenue = revenueResult._sum.totalAmount || 0;
      
      // Calculate total inventory value (available units)
      const inventoryResult = await db.property.aggregate({
        where: { projectId: project.id, status: 'AVAILABLE' },
        _sum: { totalAmount: true },
      });
      const availableInventoryValue = inventoryResult._sum.totalAmount || 0;
      
      // Calculate overall progress from construction phases
      const phases = project.constructions;
      const overallProgress = phases.length > 0
        ? Math.round(phases.reduce((sum, phase) => sum + (phase.progress || 0), 0) / phases.length)
        : 0;
      
      // Calculate occupancy rate
      const totalUnits = project.totalUnits || availableUnits + bookedUnits + soldUnits + blockedUnits + reservedUnits;
      const occupancyRate = totalUnits > 0 
        ? Math.round(((bookedUnits + soldUnits) / totalUnits) * 100) 
        : 0;
      
      return {
        ...project,
        stats: {
          towerCount: project.towers.length,
          totalUnits,
          availableUnits,
          bookedUnits,
          soldUnits,
          blockedUnits,
          reservedUnits,
          totalRevenue,
          availableInventoryValue,
          overallProgress,
          occupancyRate,
        },
      };
    }));

    // Get unique cities for filter dropdown
    const cities = await db.project.findMany({
      select: { city: true },
      distinct: ['city'],
      orderBy: { city: 'asc' },
    });

    // Get unique statuses for filter dropdown
    const statuses = await db.project.findMany({
      select: { status: true },
      distinct: ['status'],
      orderBy: { status: 'asc' },
    });

    // Get unique types for filter dropdown
    const types = await db.project.findMany({
      select: { type: true },
      distinct: ['type'],
      orderBy: { type: 'asc' },
    });

    return NextResponse.json({
      success: true,
      data: projectsWithStats,
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
      filters: {
        cities: cities.map(c => c.city),
        statuses: statuses.map(s => s.status),
        types: types.map(t => t.type),
      },
    });
  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch projects' },
      { status: 500 }
    );
  }
}

// POST /api/projects - Create new project
// Body: all project fields
// Validates: required fields, RERA number uniqueness
// Returns: created project with id
export async function POST(request: NextRequest) {
  try {
    const user = await optionalAuth(request);
    const body = await request.json();
    
    // Validate required fields
    const requiredFields = ['name', 'code', 'type', 'location', 'city', 'state', 'developerName'];
    const missingFields = requiredFields.filter(field => !body[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { success: false, error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 }
      );
    }
    
    // Check if project code already exists
    const existingByCode = await db.project.findUnique({
      where: { code: body.code },
    });
    
    if (existingByCode) {
      return NextResponse.json(
        { success: false, error: 'Project code already exists' },
        { status: 400 }
      );
    }
    
    // Check if RERA number already exists (if provided)
    if (body.reraNumber) {
      const existingByRera = await db.project.findFirst({
        where: { reraNumber: body.reraNumber },
      });
      
      if (existingByRera) {
        return NextResponse.json(
          { success: false, error: 'RERA number already exists' },
          { status: 400 }
        );
      }
    }
    
    // Create project
    const project = await db.project.create({
      data: {
        name: body.name,
        code: body.code,
        description: body.description || null,
        type: body.type,
        status: body.status || 'PLANNING',
        reraNumber: body.reraNumber || null,
        reraWebsite: body.reraWebsite || null,
        totalArea: parseFloat(body.totalArea) || 0,
        totalUnits: parseInt(body.totalUnits) || 0,
        totalFloors: parseInt(body.totalFloors) || 0,
        startDate: body.startDate ? new Date(body.startDate) : null,
        expectedCompletion: body.expectedCompletion ? new Date(body.expectedCompletion) : null,
        actualCompletion: body.actualCompletion ? new Date(body.actualCompletion) : null,
        location: body.location,
        city: body.city,
        state: body.state,
        pincode: body.pincode || null,
        latitude: body.latitude ? parseFloat(body.latitude) : null,
        longitude: body.longitude ? parseFloat(body.longitude) : null,
        amenities: body.amenities ? JSON.stringify(body.amenities) : null,
        specifications: body.specifications ? JSON.stringify(body.specifications) : null,
        brochure: body.brochure || null,
        videoUrl: body.videoUrl || null,
        virtualTourUrl: body.virtualTourUrl || null,
        developerName: body.developerName,
        priceRangeMin: parseFloat(body.priceRangeMin) || 0,
        priceRangeMax: parseFloat(body.priceRangeMax) || 0,
      },
    });

    // Log audit trail
    await db.auditLog.create({
      data: {
        userId: user?.id || null,
        action: 'project.create',
        module: 'projects',
        entityType: 'Project',
        entityId: project.id,
        newValue: JSON.stringify(project),
        requestMethod: 'POST',
        requestPath: '/api/projects',
      },
    });

    return NextResponse.json({ 
      success: true, 
      data: project,
      message: 'Project created successfully',
    });
  } catch (error) {
    console.error('Error creating project:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create project' },
      { status: 500 }
    );
  }
}
