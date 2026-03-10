import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/v1/properties - List properties with filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Pagination
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;
    
    // Filters
    const projectId = searchParams.get('projectId');
    const towerId = searchParams.get('towerId');
    const status = searchParams.get('status');
    const configuration = searchParams.get('configuration');
    const type = searchParams.get('type');
    const search = searchParams.get('search');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const minArea = searchParams.get('minArea');
    const maxArea = searchParams.get('maxArea');
    
    // Build where clause
    const where: Record<string, unknown> = {};
    
    if (projectId) {
      where.projectId = projectId;
    }
    
    if (towerId) {
      where.towerId = towerId;
    }
    
    if (status) {
      where.status = status;
    }
    
    if (configuration) {
      where.configuration = configuration;
    }
    
    if (type) {
      where.type = type;
    }
    
    if (search) {
      where.unitNumber = { contains: search };
    }
    
    if (minPrice || maxPrice) {
      where.totalAmount = {};
      if (minPrice) (where.totalAmount as Record<string, unknown>).gte = parseFloat(minPrice);
      if (maxPrice) (where.totalAmount as Record<string, unknown>).lte = parseFloat(maxPrice);
    }
    
    if (minArea || maxArea) {
      where.area = {};
      if (minArea) (where.area as Record<string, unknown>).gte = parseFloat(minArea);
      if (maxArea) (where.area as Record<string, unknown>).lte = parseFloat(maxArea);
    }
    
    // Get properties with pagination
    const [properties, total] = await Promise.all([
      db.property.findMany({
        where,
        include: {
          project: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
          tower: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
        skip,
        take: limit,
        orderBy: [{ project: { name: 'asc' } }, { unitNumber: 'asc' }],
      }),
      db.property.count({ where }),
    ]);
    
    // Calculate stats
    const stats = await db.property.aggregate({
      _count: true,
      _sum: {
        totalAmount: true,
      },
    });
    
    const statusCounts = await db.property.groupBy({
      by: ['status'],
      _count: true,
    });
    
    const statusCountMap = statusCounts.reduce((acc, item) => {
      acc[item.status] = item._count;
      return acc;
    }, {} as Record<string, number>);
    
    return NextResponse.json({
      success: true,
      data: {
        properties,
        stats: {
          total: stats._count,
          available: statusCountMap['AVAILABLE'] || 0,
          booked: statusCountMap['BOOKED'] || 0,
          sold: statusCountMap['SOLD'] || 0,
          totalValue: stats._sum.totalAmount || 0,
        },
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Error fetching properties:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch properties' },
      { status: 500 }
    );
  }
}

// POST /api/v1/properties - Create a new property
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const {
      unitNumber,
      configuration,
      type,
      projectId,
      towerId,
      floorNumber,
      area,
      carpetArea,
      bedrooms,
      bathrooms,
      facing,
      basePrice,
      currentPrice,
      premium,
      plcCharges,
      gstPercentage,
    } = body;
    
    // Validate required fields
    if (!unitNumber || !configuration || !type || !projectId || !floorNumber || !area || !basePrice || !currentPrice) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }
    
    // Check if project exists
    const project = await db.project.findUnique({
      where: { id: projectId },
    });
    
    if (!project) {
      return NextResponse.json(
        { success: false, error: 'Project not found' },
        { status: 400 }
      );
    }
    
    // If tower specified, check it belongs to project
    if (towerId) {
      const tower = await db.tower.findFirst({
        where: { id: towerId, projectId },
      });
      
      if (!tower) {
        return NextResponse.json(
          { success: false, error: 'Tower not found in project' },
          { status: 400 }
        );
      }
    }
    
    // Check for duplicate unit number in tower/project
    const existingProperty = await db.property.findFirst({
      where: {
        towerId: towerId || null,
        unitNumber,
      },
    });
    
    if (existingProperty) {
      return NextResponse.json(
        { success: false, error: 'Property with this unit number already exists' },
        { status: 400 }
      );
    }
    
    // Calculate derived values
    const totalAmount = parseFloat(currentPrice) + (parseFloat(premium) || 0) + (parseFloat(plcCharges) || 0);
    const pricePerSqFt = parseFloat(area) > 0 ? parseFloat(currentPrice) / parseFloat(area) : 0;
    
    // Create property
    const property = await db.property.create({
      data: {
        unitNumber,
        configuration,
        type,
        projectId,
        towerId: towerId || null,
        floorNumber: parseInt(floorNumber),
        area: parseFloat(area),
        carpetArea: carpetArea ? parseFloat(carpetArea) : null,
        bedrooms: bedrooms ? parseInt(bedrooms) : null,
        bathrooms: bathrooms ? parseInt(bathrooms) : null,
        facing: facing || null,
        basePrice: parseFloat(basePrice),
        currentPrice: parseFloat(currentPrice),
        premium: parseFloat(premium) || 0,
        pricePerSqFt,
        totalAmount,
        plcCharges: parseFloat(plcCharges) || 0,
        gstPercentage: parseFloat(gstPercentage) || 5,
        status: 'AVAILABLE',
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        tower: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
    });
    
    return NextResponse.json({
      success: true,
      data: property,
      message: 'Property created successfully',
    });
  } catch (error) {
    console.error('Error creating property:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create property' },
      { status: 500 }
    );
  }
}
