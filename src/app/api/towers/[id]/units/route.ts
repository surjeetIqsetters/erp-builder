import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/towers/[id]/units - List all units in tower with pagination
// Query params: status, configuration, floor
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    
    // Pagination
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || searchParams.get('pageSize') || '100');
    const skip = (page - 1) * limit;
    
    // Filters
    const status = searchParams.get('status');
    const configuration = searchParams.get('configuration');
    const floor = searchParams.get('floor');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const minArea = searchParams.get('minArea');
    const maxArea = searchParams.get('maxArea');
    const facing = searchParams.get('facing');
    const search = searchParams.get('search');
    
    // Check if tower exists
    const tower = await db.tower.findUnique({
      where: { id },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            code: true,
            status: true,
            location: true,
            city: true,
            reraNumber: true,
          },
        },
      },
    });
    
    if (!tower) {
      return NextResponse.json(
        { success: false, error: 'Tower not found' },
        { status: 404 }
      );
    }
    
    // Build where clause
    const where: Record<string, unknown> = { towerId: id };
    
    if (status && status !== 'all') {
      where.status = status;
    }
    
    if (configuration && configuration !== 'all') {
      where.configuration = configuration;
    }
    
    if (floor !== null && floor !== undefined && floor !== 'all') {
      where.floorNumber = parseInt(floor);
    }
    
    if (facing && facing !== 'all') {
      where.facing = facing;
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
    
    if (search) {
      where.OR = [
        { unitNumber: { contains: search } },
        { configuration: { contains: search } },
      ];
    }
    
    // Get total count
    const total = await db.property.count({ where });
    
    // Get units
    const units = await db.property.findMany({
      where,
      include: {
        bookings: {
          where: { status: { in: ['PENDING', 'CONFIRMED'] } },
          take: 1,
          select: {
            id: true,
            bookingNumber: true,
            status: true,
            bookingDate: true,
            customer: {
              select: {
                id: true,
                name: true,
                phone: true,
                email: true,
              },
            },
          },
        },
      },
      orderBy: [
        { floorNumber: 'asc' },
        { unitNumber: 'asc' },
      ],
      skip,
      take: limit,
    });

    // Get status breakdown for the tower
    const statusBreakdown = await db.property.groupBy({
      by: ['status'],
      where: { towerId: id },
      _count: { id: true },
      _sum: { totalAmount: true },
    });

    // Get configuration breakdown for the tower
    const configurationBreakdown = await db.property.groupBy({
      by: ['configuration'],
      where: { towerId: id },
      _count: { id: true },
      _avg: { totalAmount: true, area: true },
    });

    // Get floor breakdown
    const floorBreakdown = await db.property.groupBy({
      by: ['floorNumber'],
      where: { towerId: id },
      _count: { id: true },
      orderBy: { floorNumber: 'asc' },
    });

    // Get facing breakdown
    const facingBreakdown = await db.property.groupBy({
      by: ['facing'],
      where: { towerId: id, facing: { not: null } },
      _count: { id: true },
    });

    // Format units with booking info
    const formattedUnits = units.map(unit => {
      const activeBooking = unit.bookings[0];
      return {
        ...unit,
        bookings: undefined,
        activeBooking: activeBooking || null,
      };
    });

    return NextResponse.json({
      success: true,
      data: formattedUnits,
      tower: {
        id: tower.id,
        name: tower.name,
        code: tower.code,
        totalFloors: tower.totalFloors,
        totalUnits: tower.totalUnits,
        status: tower.status,
        project: tower.project,
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        statusBreakdown: statusBreakdown.map(s => ({
          status: s.status,
          count: s._count.id,
          value: s._sum.totalAmount || 0,
        })),
        configurationBreakdown: configurationBreakdown.map(c => ({
          configuration: c.configuration,
          count: c._count.id,
          avgPrice: c._avg.totalAmount || 0,
          avgArea: c._avg.area || 0,
        })),
        floorBreakdown: floorBreakdown.map(f => ({
          floor: f.floorNumber,
          count: f._count.id,
        })),
        facingBreakdown: facingBreakdown.map(f => ({
          facing: f.facing,
          count: f._count.id,
        })),
      },
    });
  } catch (error) {
    console.error('Error fetching tower units:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch tower units' },
      { status: 500 }
    );
  }
}

// POST /api/towers/[id]/units - Create a new unit in the tower
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    // Check if tower exists
    const tower = await db.tower.findUnique({
      where: { id },
      include: {
        project: {
          select: { id: true, name: true },
        },
      },
    });
    
    if (!tower) {
      return NextResponse.json(
        { success: false, error: 'Tower not found' },
        { status: 404 }
      );
    }
    
    // Validate required fields
    if (!body.unitNumber || !body.configuration || !body.type) {
      return NextResponse.json(
        { success: false, error: 'Unit number, configuration, and type are required' },
        { status: 400 }
      );
    }
    
    // Check for duplicate unit number in tower
    const existingUnit = await db.property.findFirst({
      where: {
        towerId: id,
        unitNumber: body.unitNumber,
      },
    });
    
    if (existingUnit) {
      return NextResponse.json(
        { success: false, error: 'Unit number already exists in this tower' },
        { status: 400 }
      );
    }
    
    // Calculate pricing
    const area = parseFloat(body.area) || 0;
    const basePrice = parseFloat(body.basePrice) || 0;
    const pricePerSqFt = area > 0 ? basePrice / area : 0;
    const plcCharges = parseFloat(body.plcCharges) || 0;
    const premium = parseFloat(body.premium) || 0;
    const totalAmount = basePrice + plcCharges + premium;
    
    // Create unit
    const unit = await db.property.create({
      data: {
        projectId: tower.project.id,
        towerId: id,
        unitNumber: body.unitNumber,
        configuration: body.configuration,
        type: body.type,
        floorNumber: parseInt(body.floorNumber) || 0,
        area,
        carpetArea: body.carpetArea ? parseFloat(body.carpetArea) : null,
        builtUpArea: body.builtUpArea ? parseFloat(body.builtUpArea) : null,
        superBuiltUpArea: body.superBuiltUpArea ? parseFloat(body.superBuiltUpArea) : null,
        facing: body.facing || null,
        bedrooms: body.bedrooms ? parseInt(body.bedrooms) : null,
        bathrooms: body.bathrooms ? parseInt(body.bathrooms) : null,
        balconies: body.balconies ? parseInt(body.balconies) : null,
        parkingSlots: parseInt(body.parkingSlots) || 0,
        basePrice,
        currentPrice: basePrice,
        premium,
        pricePerSqFt,
        totalAmount,
        plcCharges,
        gstPercentage: parseFloat(body.gstPercentage) || 5,
        maintenanceCharges: parseFloat(body.maintenanceCharges) || 0,
        expectedDelivery: body.expectedDelivery ? new Date(body.expectedDelivery) : null,
        status: 'AVAILABLE',
      },
    });
    
    return NextResponse.json({
      success: true,
      data: unit,
      message: 'Unit created successfully',
    });
  } catch (error) {
    console.error('Error creating tower unit:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create unit' },
      { status: 500 }
    );
  }
}
