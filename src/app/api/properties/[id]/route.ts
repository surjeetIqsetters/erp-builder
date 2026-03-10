import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';
import { optionalAuth } from '@/lib/auth/cookies';

// Type definitions for update data
interface PropertyUpdateData {
  unitNumber?: string;
  configuration?: string;
  type?: string;
  status?: string;
  area?: number;
  areaUnit?: string;
  carpetArea?: number | null;
  builtUpArea?: number | null;
  superBuiltUpArea?: number | null;
  facing?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  balconies?: number | null;
  parkingSlots?: number;
  floorNumber?: number;
  basePrice?: number;
  currentPrice?: number;
  premium?: number;
  pricePerSqFt?: number;
  totalAmount?: number;
  plcCharges?: number;
  gstPercentage?: number;
  maintenanceCharges?: number;
  expectedDelivery?: Date | null;
  images?: string | null;
  virtualTourUrl?: string | null;
  projectId?: string;
  towerId?: string | null;
  blockedReason?: string | null;
  blockedById?: string | null;
  blockedUntil?: Date | null;
  reservedById?: string | null;
  reservedUntil?: Date | null;
}

// GET /api/properties/[id] - Get a single property by ID with all related data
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
            type: true,
            status: true,
            location: true,
            city: true,
            state: true,
            pincode: true,
            reraNumber: true,
            developerName: true,
            expectedCompletion: true,
          },
        },
        tower: {
          select: {
            id: true,
            name: true,
            code: true,
            totalFloors: true,
            unitsPerFloor: true,
            status: true,
          },
        },
        bookings: {
          select: {
            id: true,
            bookingNumber: true,
            status: true,
            bookingDate: true,
            totalAmount: true,
            bookingAmount: true,
            paymentPlanType: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: { bookings: true },
        },
      },
    });

    if (!property) {
      return NextResponse.json(
        { success: false, error: 'Property not found' },
        { status: 404 }
      );
    }

    // Get active booking details if exists
    const activeBooking = await db.booking.findFirst({
      where: {
        propertyId: id,
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
      include: {
        payments: {
          where: { status: 'COMPLETED' },
          select: { amount: true },
        },
      },
    });

    // Calculate payment progress if property is booked
    let bookingDetails = null;
    if (activeBooking) {
      const paidAmount = activeBooking.payments.reduce((sum, p) => sum + p.amount, 0);
      bookingDetails = {
        id: activeBooking.id,
        bookingNumber: activeBooking.bookingNumber,
        status: activeBooking.status,
        totalAmount: activeBooking.totalAmount,
        paidAmount,
        pendingAmount: activeBooking.totalAmount - paidAmount,
        paymentProgress: activeBooking.totalAmount > 0 
          ? (paidAmount / activeBooking.totalAmount) * 100 
          : 0,
      };
    }

    // Calculate derived pricing info
    const pricingBreakdown = {
      basePrice: property.basePrice,
      currentPrice: property.currentPrice,
      premium: property.premium,
      plcCharges: property.plcCharges,
      gstPercentage: property.gstPercentage,
      gstAmount: property.totalAmount * (property.gstPercentage / 100),
      maintenanceCharges: property.maintenanceCharges,
      totalAmount: property.totalAmount,
      pricePerSqFt: property.pricePerSqFt,
    };

    const propertyWithDetails = {
      ...property,
      pricingBreakdown,
      activeBooking: bookingDetails,
    };

    return NextResponse.json({ success: true, data: propertyWithDetails });
  } catch (error) {
    console.error('Error fetching property:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch property' },
      { status: 500 }
    );
  }
}

// PUT /api/properties/[id] - Update a property (handle pricing, status changes)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Get current property state
    const currentProperty = await db.property.findUnique({
      where: { id },
      select: {
        status: true,
        area: true,
        basePrice: true,
        currentPrice: true,
        premium: true,
        plcCharges: true,
      },
    });

    if (!currentProperty) {
      return NextResponse.json(
        { success: false, error: 'Property not found' },
        { status: 404 }
      );
    }

    // Prepare update data
    const updateData: PropertyUpdateData = {};

    // Handle basic fields
    if (body.unitNumber !== undefined) updateData.unitNumber = body.unitNumber;
    if (body.configuration !== undefined) updateData.configuration = body.configuration;
    if (body.type !== undefined) updateData.type = body.type;
    if (body.areaUnit !== undefined) updateData.areaUnit = body.areaUnit;
    if (body.facing !== undefined) updateData.facing = body.facing || null;
    if (body.bedrooms !== undefined) updateData.bedrooms = body.bedrooms ? parseInt(body.bedrooms) : null;
    if (body.bathrooms !== undefined) updateData.bathrooms = body.bathrooms ? parseInt(body.bathrooms) : null;
    if (body.balconies !== undefined) updateData.balconies = body.balconies ? parseInt(body.balconies) : null;
    if (body.parkingSlots !== undefined) updateData.parkingSlots = parseInt(body.parkingSlots);
    if (body.floorNumber !== undefined) updateData.floorNumber = parseInt(body.floorNumber);
    if (body.images !== undefined) updateData.images = body.images || null;
    if (body.virtualTourUrl !== undefined) updateData.virtualTourUrl = body.virtualTourUrl || null;
    if (body.projectId !== undefined) updateData.projectId = body.projectId;
    if (body.towerId !== undefined) updateData.towerId = body.towerId || null;

    // Handle area fields
    if (body.area !== undefined) updateData.area = parseFloat(body.area);
    if (body.carpetArea !== undefined) updateData.carpetArea = body.carpetArea ? parseFloat(body.carpetArea) : null;
    if (body.builtUpArea !== undefined) updateData.builtUpArea = body.builtUpArea ? parseFloat(body.builtUpArea) : null;
    if (body.superBuiltUpArea !== undefined) updateData.superBuiltUpArea = body.superBuiltUpArea ? parseFloat(body.superBuiltUpArea) : null;

    // Handle pricing fields
    if (body.basePrice !== undefined) updateData.basePrice = parseFloat(body.basePrice);
    if (body.currentPrice !== undefined) updateData.currentPrice = parseFloat(body.currentPrice);
    if (body.premium !== undefined) updateData.premium = parseFloat(body.premium);
    if (body.plcCharges !== undefined) updateData.plcCharges = parseFloat(body.plcCharges);
    if (body.gstPercentage !== undefined) updateData.gstPercentage = parseFloat(body.gstPercentage);
    if (body.maintenanceCharges !== undefined) updateData.maintenanceCharges = parseFloat(body.maintenanceCharges);

    // Handle expected delivery date
    if (body.expectedDelivery !== undefined) {
      updateData.expectedDelivery = body.expectedDelivery ? new Date(body.expectedDelivery) : null;
    }

    // Handle status changes
    if (body.status && currentProperty.status !== body.status) {
      // Define valid status transitions
      const validTransitions: Record<string, string[]> = {
        'AVAILABLE': ['BLOCKED', 'BOOKED', 'RESERVED'],
        'BLOCKED': ['AVAILABLE', 'BOOKED', 'RESERVED'],
        'BOOKED': ['SOLD', 'AVAILABLE'], // AVAILABLE only on cancellation
        'RESERVED': ['AVAILABLE', 'BLOCKED', 'BOOKED'],
        'SOLD': [], // Cannot change from SOLD
      };

      if (!validTransitions[currentProperty.status]?.includes(body.status)) {
        return NextResponse.json(
          { 
            success: false, 
            error: `Invalid status transition from ${currentProperty.status} to ${body.status}` 
          },
          { status: 400 }
        );
      }

      updateData.status = body.status;
    }

    // Calculate derived pricing values if any price-related fields changed
    const hasPriceChange = 
      body.currentPrice !== undefined || 
      body.premium !== undefined || 
      body.plcCharges !== undefined ||
      body.area !== undefined;

    if (hasPriceChange) {
      const newCurrentPrice = updateData.currentPrice ?? currentProperty.currentPrice;
      const newPremium = updateData.premium ?? currentProperty.premium;
      const newPlcCharges = updateData.plcCharges ?? currentProperty.plcCharges;
      const newArea = updateData.area ?? currentProperty.area;

      // Calculate total amount
      updateData.totalAmount = newCurrentPrice + newPremium + newPlcCharges;
      
      // Calculate price per sq ft
      updateData.pricePerSqFt = newArea > 0 ? newCurrentPrice / newArea : 0;
    }

    const property = await db.property.update({
      where: { id },
      data: updateData,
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
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        return NextResponse.json(
          { success: false, error: 'Property not found' },
          { status: 404 }
        );
      }
      if (error.code === 'P2002') {
        return NextResponse.json(
          { success: false, error: 'Unit number already exists in this tower' },
          { status: 409 }
        );
      }
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update property' },
      { status: 500 }
    );
  }
}

// PATCH /api/properties/[id] - Partial update for property status, blocking info, customer assignment
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await optionalAuth(request);
    const body = await request.json();

    // Get current property state
    const currentProperty = await db.property.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        unitNumber: true,
        area: true,
        basePrice: true,
        currentPrice: true,
        premium: true,
        plcCharges: true,
        project: { select: { id: true, name: true } },
        tower: { select: { id: true, name: true } },
      },
    });

    if (!currentProperty) {
      return NextResponse.json(
        { success: false, error: 'Property not found' },
        { status: 404 }
      );
    }

    const updateData: PropertyUpdateData = {};
    const oldValue = { ...currentProperty };

    // Handle status change with business logic
    if (body.status && currentProperty.status !== body.status) {
      // Define valid status transitions
      const validTransitions: Record<string, string[]> = {
        'AVAILABLE': ['BLOCKED', 'BOOKED', 'RESERVED'],
        'BLOCKED': ['AVAILABLE', 'BOOKED', 'RESERVED'],
        'BOOKED': ['SOLD', 'AVAILABLE'], // AVAILABLE only on cancellation
        'RESERVED': ['AVAILABLE', 'BLOCKED', 'BOOKED'],
        'SOLD': [], // Cannot change from SOLD
      };

      if (!validTransitions[currentProperty.status]?.includes(body.status)) {
        return NextResponse.json(
          { 
            success: false, 
            error: `Invalid status transition from ${currentProperty.status} to ${body.status}` 
          },
          { status: 400 }
        );
      }

      updateData.status = body.status;

      // Handle blocking-specific fields
      if (body.status === 'BLOCKED') {
        if (!body.blockedReason) {
          return NextResponse.json(
            { success: false, error: 'Blocked reason is required when blocking a property' },
            { status: 400 }
          );
        }
        updateData.blockedReason = body.blockedReason;
        updateData.blockedById = user?.id || body.blockedById || null;
        updateData.blockedUntil = body.blockedUntil ? new Date(body.blockedUntil) : null;
      }

      // Handle reservation-specific fields
      if (body.status === 'RESERVED') {
        updateData.reservedById = user?.id || body.reservedById || null;
        updateData.reservedUntil = body.reservedUntil ? new Date(body.reservedUntil) : null;
      }

      // Clear blocking/reservation fields when making available
      if (body.status === 'AVAILABLE') {
        updateData.blockedReason = null;
        updateData.blockedById = null;
        updateData.blockedUntil = null;
        updateData.reservedById = null;
        updateData.reservedUntil = null;
      }
    }

    // Handle pricing updates
    if (body.basePrice !== undefined) updateData.basePrice = parseFloat(body.basePrice);
    if (body.currentPrice !== undefined) updateData.currentPrice = parseFloat(body.currentPrice);
    if (body.premium !== undefined) updateData.premium = parseFloat(body.premium);
    if (body.plcCharges !== undefined) updateData.plcCharges = parseFloat(body.plcCharges);

    // Handle other fields
    if (body.facing !== undefined) updateData.facing = body.facing || null;
    if (body.bedrooms !== undefined) updateData.bedrooms = body.bedrooms ? parseInt(body.bedrooms) : null;
    if (body.bathrooms !== undefined) updateData.bathrooms = body.bathrooms ? parseInt(body.bathrooms) : null;
    if (body.balconies !== undefined) updateData.balconies = body.balconies ? parseInt(body.balconies) : null;
    if (body.parkingSlots !== undefined) updateData.parkingSlots = parseInt(body.parkingSlots);
    if (body.notes !== undefined) updateData.images = body.notes; // Using images field for notes if needed

    // Calculate derived pricing values if any price-related fields changed
    const hasPriceChange = 
      body.currentPrice !== undefined || 
      body.premium !== undefined || 
      body.plcCharges !== undefined;

    if (hasPriceChange) {
      const newCurrentPrice = updateData.currentPrice ?? currentProperty.currentPrice;
      const newPremium = updateData.premium ?? currentProperty.premium;
      const newPlcCharges = updateData.plcCharges ?? currentProperty.plcCharges;

      // Calculate total amount
      updateData.totalAmount = newCurrentPrice + newPremium + newPlcCharges;
      
      // Calculate price per sq ft
      updateData.pricePerSqFt = currentProperty.area > 0 ? newCurrentPrice / currentProperty.area : 0;
    }

    // Update the property
    const property = await db.property.update({
      where: { id },
      data: updateData,
      include: {
        project: {
          select: { id: true, name: true, code: true },
        },
        tower: {
          select: { id: true, name: true, code: true },
        },
      },
    });

    // Log audit trail
    await db.auditLog.create({
      data: {
        userId: user?.id || null,
        action: 'property.patch',
        module: 'properties',
        entityType: 'Property',
        entityId: id,
        oldValue: JSON.stringify(oldValue),
        newValue: JSON.stringify(property),
        requestMethod: 'PATCH',
        requestPath: `/api/properties/${id}`,
      },
    });

    return NextResponse.json({
      success: true,
      data: property,
      message: 'Property updated successfully',
    });
  } catch (error) {
    console.error('Error patching property:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update property' },
      { status: 500 }
    );
  }
}

// DELETE /api/properties/[id] - Delete a property (check if booked first)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === 'true';

    // Get property details
    const property = await db.property.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            bookings: {
              where: {
                status: { in: ['PENDING', 'CONFIRMED'] },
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
        { 
          success: false, 
          error: 'Cannot delete property with active bookings. Cancel bookings first or use force delete.' 
        },
        { status: 400 }
      );
    }

    // Check if property is in BOOKED or SOLD status
    if (property.status === 'BOOKED' || property.status === 'SOLD') {
      return NextResponse.json(
        { 
          success: false, 
          error: `Cannot delete a ${property.status.toLowerCase()} property` 
        },
        { status: 400 }
      );
    }

    // Get all bookings (including cancelled) to check if we need to handle them
    const allBookings = await db.booking.findMany({
      where: { propertyId: id },
      select: { id: true },
    });

    // If force delete and there are cancelled bookings, delete them first
    if (force && allBookings.length > 0) {
      // Delete related payments and commissions first
      for (const booking of allBookings) {
        await db.payment.deleteMany({ where: { bookingId: booking.id } });
        await db.commission.deleteMany({ where: { bookingId: booking.id } });
      }
      // Delete bookings
      await db.booking.deleteMany({ where: { propertyId: id } });
    }

    // Hard delete the property
    await db.property.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Property deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting property:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        return NextResponse.json(
          { success: false, error: 'Property not found' },
          { status: 404 }
        );
      }
    }
    return NextResponse.json(
      { success: false, error: 'Failed to delete property' },
      { status: 500 }
    );
  }
}
