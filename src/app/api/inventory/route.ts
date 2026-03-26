import { NextRequest, NextResponse } from 'next/server';

// GET /api/inventory - Get property inventory
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    // Mock inventory data
    const properties = [
      {
        id: 'UNIT-001',
        unitNumber: 'A-1204',
        projectName: 'Prestige Lakeside',
        projectId: 'PRJ-001',
        tower: 'Tower A',
        floor: 12,
        type: '3BHK',
        bedrooms: 3,
        bathrooms: 2,
        superBuiltUpArea: 1850,
        carpetArea: 1400,
        facing: 'EAST',
        status: 'AVAILABLE',
        price: 12500000,
        pricePerSqft: 6757,
        amenities: ['Club House', 'Swimming Pool', 'Gym', 'Kids Play Area'],
        possessionDate: '2025-06-30',
        specifications: {
          flooring: 'Vitrified Tiles',
          kitchen: 'Granite Counter with Stainless Steel Sink',
          bathrooms: 'Premium Sanitary Fittings',
          doors: 'Teak Wood Main Door',
          windows: 'UPVC Sliding Windows',
        },
      },
      {
        id: 'UNIT-002',
        unitNumber: 'B-803',
        projectName: 'Brigade Gateway',
        projectId: 'PRJ-002',
        tower: 'Tower B',
        floor: 8,
        type: '2BHK',
        bedrooms: 2,
        bathrooms: 2,
        superBuiltUpArea: 1250,
        carpetArea: 950,
        facing: 'NORTH',
        status: 'BOOKED',
        price: 8500000,
        pricePerSqft: 6800,
        amenities: ['Club House', 'Gym', 'Jogging Track'],
        possessionDate: '2025-03-31',
      },
      {
        id: 'UNIT-003',
        unitNumber: 'C-1502',
        projectName: 'Urban Heights',
        projectId: 'PRJ-003',
        tower: 'Tower C',
        floor: 15,
        type: '4BHK',
        bedrooms: 4,
        bathrooms: 3,
        superBuiltUpArea: 2800,
        carpetArea: 2100,
        facing: 'WEST',
        status: 'AVAILABLE',
        price: 22000000,
        pricePerSqft: 7857,
        amenities: ['Rooftop Garden', 'Infinity Pool', 'Private Lounge'],
        possessionDate: '2025-12-31',
      },
    ];

    // Filter
    let filteredProperties = properties;
    if (projectId) {
      filteredProperties = filteredProperties.filter(p => p.projectId === projectId);
    }
    if (status && status !== 'all') {
      filteredProperties = filteredProperties.filter(p => p.status === status);
    }
    if (type && type !== 'all') {
      filteredProperties = filteredProperties.filter(p => p.type === type);
    }

    // Stats
    const stats = {
      totalUnits: properties.length,
      available: properties.filter(p => p.status === 'AVAILABLE').length,
      booked: properties.filter(p => p.status === 'BOOKED').length,
      sold: properties.filter(p => p.status === 'SOLD').length,
      blocked: properties.filter(p => p.status === 'BLOCKED').length,
      avgPrice: properties.reduce((sum, p) => sum + p.price, 0) / properties.length,
      totalValue: properties.reduce((sum, p) => sum + p.price, 0),
    };

    return NextResponse.json({
      success: true,
      data: {
        properties: filteredProperties,
        stats,
        pagination: {
          page,
          limit,
          total: filteredProperties.length,
          totalPages: Math.ceil(filteredProperties.length / limit),
        },
      },
    });
  } catch (error) {
    console.error('Error fetching inventory:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch inventory' },
      { status: 500 }
    );
  }
}

// POST /api/inventory - Create new property/unit
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const newProperty = {
      id: `UNIT-${Date.now()}`,
      ...body,
      status: 'AVAILABLE',
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json({
      success: true,
      data: newProperty,
      message: 'Property unit created successfully',
    });
  } catch (error) {
    console.error('Error creating property:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create property' },
      { status: 500 }
    );
  }
}
