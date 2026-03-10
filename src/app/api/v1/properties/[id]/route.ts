import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/v1/properties/[id] - Get property by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const property = await db.property.findUnique({
      where: { id },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            code: true,
            city: true,
            state: true,
          },
        },
        tower: {
          select: {
            id: true,
            name: true,
            code: true,
            totalFloors: true,
          },
        },
        bookings: {
          where: {
            status: { not: 'CANCELLED' },
          },
          select: {
            id: true,
            bookingNumber: true,
            status: true,
            totalAmount: true,
            bookingDate: true,
          },
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    
    if (!property) {
      return NextResponse.json(
        { success: false, error: 'Property not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: property,
    });
  } catch (error) {
    console.error('Error fetching property:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch property' },
      { status: 500 }
    );
  }
}

// PUT /api/v1/properties/[id] - Update property
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    // Check if property exists
    const existingProperty = await db.property.findUnique({
      where: { id },
    });
    
    if (!existingProperty) {
      return NextResponse.json(
        { success: false, error: 'Property not found' },
        { status: 404 }
      );
    }
    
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
      maintenanceCharges,
      status,
    } = body;
    
    // Validate status transitions
    if (status && status !== existingProperty.status) {
      const validTransitions: Record<string, string[]> = {
        'AVAILABLE': ['BLOCKED', 'BOOKED', 'RESERVED'],
        'BLOCKED': ['AVAILABLE', 'BOOKED'],
        'BOOKED': ['SOLD', 'AVAILABLE'],
        'RESERVED': ['AVAILABLE', 'BOOKED'],
        'SOLD': [],
      };
      
      if (!validTransitions[existingProperty.status]?.includes(status)) {
        return NextResponse.json(
          { success: false, error: `Cannot change status from ${existingProperty.status} to ${status}` },
          { status: 400 }
        );
      }
    }
    
    // Calculate derived values if price or area changed
    let totalAmount = existingProperty.totalAmount;
    let pricePerSqFt = existingProperty.pricePerSqFt;
    
    if (currentPrice !== undefined || area !== undefined || premium !== undefined || plcCharges !== undefined) {
      const newCurrentPrice = parseFloat(currentPrice) || existingProperty.currentPrice;
      const newArea = parseFloat(area) || existingProperty.area;
      const newPremium = parseFloat(premium) ?? existingProperty.premium;
      const newPlcCharges = parseFloat(plcCharges) ?? existingProperty.plcCharges;
      
      totalAmount = newCurrentPrice + newPremium + newPlcCharges;
      pricePerSqFt = newArea > 0 ? newCurrentPrice / newArea : 0;
    }
    
    // Update property
    const property = await db.property.update({
      where: { id },
      data: {
        ...(unitNumber && { unitNumber }),
        ...(configuration && { configuration }),
        ...(type && { type }),
        ...(floorNumber !== undefined && { floorNumber: parseInt(floorNumber) }),
        ...(area !== undefined && { area: parseFloat(area) }),
        ...(carpetArea !== undefined && { carpetArea: carpetArea ? parseFloat(carpetArea) : null }),
        ...(bedrooms !== undefined && { bedrooms: bedrooms ? parseInt(bedrooms) : null }),
        ...(bathrooms !== undefined && { bathrooms: bathrooms ? parseInt(bathrooms) : null }),
        ...(facing !== undefined && { facing: facing || null }),
        ...(basePrice !== undefined && { basePrice: parseFloat(basePrice) }),
        ...(currentPrice !== undefined && { currentPrice: parseFloat(currentPrice) }),
        ...(premium !== undefined && { premium: parseFloat(premium) }),
        ...(plcCharges !== undefined && { plcCharges: parseFloat(plcCharges) }),
        ...(gstPercentage !== undefined && { gstPercentage: parseFloat(gstPercentage) }),
        ...(maintenanceCharges !== undefined && { maintenanceCharges: parseFloat(maintenanceCharges) }),
        ...(status && { status }),
        pricePerSqFt,
        totalAmount,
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
      message: 'Property updated successfully',
    });
  } catch (error) {
    console.error('Error updating property:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update property' },
      { status: 500 }
    );
  }
}

// DELETE /api/v1/properties/[id] - Delete property
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Check if property exists
    const property = await db.property.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            bookings: {
              where: {
                status: { not: 'CANCELLED' },
              },
            },
          },
        },
      },
    });
    
    if (!property) {
      return NextResponse.json(
        { success: false, error: 'Property not found' },
        { status: 404 }
      );
    }
    
    // Check for active bookings
    if (property._count.bookings > 0) {
      return NextResponse.json(
        { success: false, error: 'Cannot delete property with active bookings' },
        { status: 400 }
      );
    }
    
    // Delete property
    await db.property.delete({
      where: { id },
    });
    
    return NextResponse.json({
      success: true,
      message: 'Property deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting property:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete property' },
      { status: 500 }
    );
  }
}
