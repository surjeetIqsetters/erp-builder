import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validate, schemas } from '@/lib/core/validation';
import { NotFoundError, BusinessRuleError } from '@/lib/core/errors';

// Response helpers
const success = (data: unknown, message?: string) => NextResponse.json({
  success: true,
  message,
  data,
});

const error = (message: string, code?: string, status = 400) => NextResponse.json({
  success: false,
  error: { code: code || 'ERROR', message },
}, { status });

// GET /api/properties - Get all properties
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const status = searchParams.get('status');
    const configuration = searchParams.get('configuration');
    const towerId = searchParams.get('towerId');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const minArea = searchParams.get('minArea');
    const maxArea = searchParams.get('maxArea');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    
    const where: Record<string, unknown> = {};
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    if (configuration) where.configuration = configuration;
    if (towerId) where.towerId = towerId;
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
    
    const [properties, total] = await Promise.all([
      db.property.findMany({
        where,
        include: {
          project: {
            select: { id: true, name: true, code: true },
          },
          tower: {
            select: { id: true, name: true },
          },
        },
        orderBy: [{ projectId: 'asc' }, { unitNumber: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.property.count({ where }),
    ]);

    return NextResponse.json({ 
      success: true, 
      data: properties,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      }
    });
  } catch (error) {
    console.error('Error fetching properties:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch properties' },
      { status: 500 }
    );
  }
}

// POST /api/properties - Create a new property
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate input
    const validation = validate(body, schemas.createProperty);
    if (!validation.success) {
      return NextResponse.json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details: validation.errors },
      }, { status: 400 });
    }
    
    const data = validation.data;
    
    // Verify project exists
    const project = await db.project.findUnique({
      where: { id: data.projectId },
    });
    
    if (!project) {
      throw new NotFoundError('Project', data.projectId);
    }
    
    // Check for duplicate unit number in same tower/project
    const existingProperty = await db.property.findFirst({
      where: {
        projectId: data.projectId,
        towerId: data.towerId || null,
        unitNumber: data.unitNumber,
      },
    });
    
    if (existingProperty) {
      return NextResponse.json({
        success: false,
        error: { code: 'DUPLICATE_ENTRY', message: `Unit ${data.unitNumber} already exists in this location` },
      }, { status: 409 });
    }
    
    // Calculate derived values
    const pricePerSqFt = data.basePrice || (data.totalAmount / data.area);
    const currentPrice = data.totalAmount;
    
    const property = await db.property.create({
      data: {
        projectId: data.projectId,
        towerId: data.towerId,
        unitNumber: data.unitNumber,
        configuration: data.configuration,
        type: data.type,
        floorNumber: data.floorNumber,
        area: data.area,
        carpetArea: data.carpetArea,
        builtUpArea: data.builtUpArea,
        bedrooms: data.bedrooms,
        bathrooms: data.bathrooms,
        basePrice: data.basePrice || data.totalAmount,
        currentPrice,
        pricePerSqFt,
        totalAmount: data.totalAmount,
        facing: data.facing,
        status: 'AVAILABLE',
      },
      include: {
        project: { select: { id: true, name: true, code: true } },
        tower: { select: { id: true, name: true } },
      },
    });

    return success(property, 'Property created successfully');
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: err.message },
      }, { status: 404 });
    }
    console.error('Error creating property:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to create property' },
      { status: 500 }
    );
  }
}

// PUT /api/properties - Update a property
export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return error('Property ID is required', 'MISSING_ID');
    }
    
    const body = await request.json();
    
    // Check if property exists
    const existingProperty = await db.property.findUnique({
      where: { id },
    });
    
    if (!existingProperty) {
      throw new NotFoundError('Property', id);
    }
    
    // Prevent changing status if property is booked
    if (body.status && existingProperty.status === 'BOOKED' && body.status !== 'BOOKED') {
      throw new BusinessRuleError('Cannot change status of a booked property');
    }
    
    // Calculate derived values if area or price changed
    const updatedData: Record<string, unknown> = { ...body };
    if (body.area || body.totalAmount || body.basePrice) {
      const area = body.area || existingProperty.area;
      const totalAmount = body.totalAmount || existingProperty.totalAmount;
      const basePrice = body.basePrice || existingProperty.basePrice;
      
      updatedData.pricePerSqFt = basePrice / area;
      updatedData.currentPrice = totalAmount;
    }
    
    const property = await db.property.update({
      where: { id },
      data: {
        ...updatedData,
        updatedAt: new Date(),
      },
      include: {
        project: { select: { id: true, name: true, code: true } },
        tower: { select: { id: true, name: true } },
      },
    });

    return success(property, 'Property updated successfully');
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: err.message },
      }, { status: 404 });
    }
    if (err instanceof BusinessRuleError) {
      return NextResponse.json({
        success: false,
        error: { code: 'BUSINESS_RULE_VIOLATION', message: err.message },
      }, { status: 422 });
    }
    console.error('Error updating property:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to update property' },
      { status: 500 }
    );
  }
}

// DELETE /api/properties - Delete a property
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return error('Property ID is required', 'MISSING_ID');
    }
    
    // Check if property exists
    const property = await db.property.findUnique({
      where: { id },
      include: {
        _count: { select: { bookings: true } },
      },
    });
    
    if (!property) {
      throw new NotFoundError('Property', id);
    }
    
    // Prevent deletion if property has bookings
    if (property._count.bookings > 0) {
      throw new BusinessRuleError('Cannot delete property with existing bookings');
    }
    
    // Prevent deletion if property is booked
    if (property.status === 'BOOKED') {
      throw new BusinessRuleError('Cannot delete a booked property');
    }
    
    await db.property.delete({
      where: { id },
    });

    return success(null, 'Property deleted successfully');
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: err.message },
      }, { status: 404 });
    }
    if (err instanceof BusinessRuleError) {
      return NextResponse.json({
        success: false,
        error: { code: 'BUSINESS_RULE_VIOLATION', message: err.message },
      }, { status: 422 });
    }
    console.error('Error deleting property:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to delete property' },
      { status: 500 }
    );
  }
}
