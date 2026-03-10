import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { optionalAuth } from '@/lib/auth/cookies';

// GET /api/projects/[id] - Get project with full details
// Returns: project with towers, properties, stats
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const project = await db.project.findUnique({
      where: { id },
      include: {
        towers: {
          include: {
            _count: {
              select: { properties: true },
            },
          },
          orderBy: { name: 'asc' },
        },
        properties: {
          take: 50,
          orderBy: [{ floorNumber: 'asc' }, { unitNumber: 'asc' }],
          select: {
            id: true,
            unitNumber: true,
            configuration: true,
            type: true,
            status: true,
            area: true,
            carpetArea: true,
            floorNumber: true,
            facing: true,
            bedrooms: true,
            bathrooms: true,
            currentPrice: true,
            totalAmount: true,
            towerId: true,
          },
        },
        constructions: {
          orderBy: { phaseNumber: 'asc' },
        },
        leads: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
            status: true,
            priority: true,
            createdAt: true,
          },
        },
        customers: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
            status: true,
          },
        },
        _count: {
          select: {
            properties: true,
            leads: true,
            customers: true,
            towers: true,
          },
        },
      },
    });

    if (!project) {
      return NextResponse.json(
        { success: false, error: 'Project not found' },
        { status: 404 }
      );
    }

    // Get comprehensive property status breakdown
    const propertyStatusBreakdown = await db.property.groupBy({
      by: ['status'],
      where: { projectId: id },
      _count: true,
      _sum: { totalAmount: true },
    });

    // Get property configuration breakdown
    const configurationBreakdown = await db.property.groupBy({
      by: ['configuration'],
      where: { projectId: id },
      _count: true,
      _sum: { totalAmount: true },
      _avg: { totalAmount: true, area: true },
    });

    // Get property type breakdown
    const typeBreakdown = await db.property.groupBy({
      by: ['type'],
      where: { projectId: id },
      _count: true,
    });

    // Get floor-wise distribution
    const floorDistribution = await db.property.groupBy({
      by: ['floorNumber'],
      where: { projectId: id },
      _count: true,
    });

    // Calculate overall progress from construction phases
    const phases = project.constructions;
    const overallProgress = phases.length > 0
      ? Math.round(phases.reduce((sum, phase) => sum + (phase.progress || 0), 0) / phases.length)
      : 0;

    // Get booking statistics
    const bookingStats = await db.booking.aggregate({
      where: {
        property: { projectId: id },
      },
      _count: true,
      _sum: {
        totalAmount: true,
        baseAmount: true,
      },
    });

    // Get payment statistics
    const paymentStats = await db.payment.aggregate({
      where: {
        booking: { property: { projectId: id } },
      },
      _sum: {
        dueAmount: true,
        paidAmount: true,
        outstandingAmount: true,
      },
    });

    // Get revenue by month (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const recentPayments = await db.payment.findMany({
      where: {
        booking: { property: { projectId: id } },
        status: 'PAID',
        paidDate: { gte: sixMonthsAgo },
      },
      select: {
        paidAmount: true,
        paidDate: true,
      },
    });

    // Calculate occupancy rate
    const totalUnits = project.totalUnits || project._count.properties;
    const bookedOrSold = propertyStatusBreakdown
      .filter(p => p.status === 'BOOKED' || p.status === 'SOLD')
      .reduce((sum, p) => sum + p._count, 0);
    const occupancyRate = totalUnits > 0 ? Math.round((bookedOrSold / totalUnits) * 100) : 0;

    // Calculate average price per sqft
    const avgPriceResult = await db.property.aggregate({
      where: { projectId: id },
      _avg: { pricePerSqFt: true },
    });

    return NextResponse.json({ 
      success: true, 
      data: {
        ...project,
        overallProgress,
        stats: {
          totalUnits,
          occupancyRate,
          avgPricePerSqFt: avgPriceResult._avg.pricePerSqFt || 0,
          propertyStatusBreakdown: propertyStatusBreakdown.map(p => ({
            status: p.status,
            count: p._count,
            value: p._sum.totalAmount || 0,
          })),
          configurationBreakdown: configurationBreakdown.map(c => ({
            configuration: c.configuration,
            count: c._count,
            totalValue: c._sum.totalAmount || 0,
            avgPrice: c._avg.totalAmount || 0,
            avgArea: c._avg.area || 0,
          })),
          typeBreakdown: typeBreakdown.map(t => ({
            type: t.type,
            count: t._count,
          })),
          floorDistribution: floorDistribution.map(f => ({
            floor: f.floorNumber,
            count: f._count,
          })),
          booking: {
            count: bookingStats._count,
            totalAmount: bookingStats._sum.totalAmount || 0,
            baseAmount: bookingStats._sum.baseAmount || 0,
          },
          payments: {
            totalDue: paymentStats._sum.dueAmount || 0,
            totalPaid: paymentStats._sum.paidAmount || 0,
            totalOutstanding: paymentStats._sum.outstandingAmount || 0,
          },
          recentPayments,
        },
      }
    });
  } catch (error) {
    console.error('Error fetching project:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch project' },
      { status: 500 }
    );
  }
}

// PUT /api/projects/[id] - Update project
// Body: fields to update
// Returns: updated project
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await optionalAuth(request);
    const body = await request.json();
    
    // Check if project exists
    const existingProject = await db.project.findUnique({
      where: { id },
    });
    
    if (!existingProject) {
      return NextResponse.json(
        { success: false, error: 'Project not found' },
        { status: 404 }
      );
    }
    
    // If code is being changed, check for duplicates
    if (body.code && body.code !== existingProject.code) {
      const duplicateCode = await db.project.findFirst({
        where: { 
          code: body.code,
          NOT: { id },
        },
      });
      
      if (duplicateCode) {
        return NextResponse.json(
          { success: false, error: 'Project code already exists' },
          { status: 400 }
        );
      }
    }
    
    // If RERA number is being changed, check for duplicates
    if (body.reraNumber && body.reraNumber !== existingProject.reraNumber) {
      const duplicateRera = await db.project.findFirst({
        where: { 
          reraNumber: body.reraNumber,
          NOT: { id },
        },
      });
      
      if (duplicateRera) {
        return NextResponse.json(
          { success: false, error: 'RERA number already exists' },
          { status: 400 }
        );
      }
    }
    
    // Build update data
    const updateData: Record<string, unknown> = {};
    
    // Basic fields
    if (body.name !== undefined) updateData.name = body.name;
    if (body.code !== undefined) updateData.code = body.code;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.type !== undefined) updateData.type = body.type;
    if (body.status !== undefined) updateData.status = body.status;
    
    // RERA details
    if (body.reraNumber !== undefined) updateData.reraNumber = body.reraNumber;
    if (body.reraWebsite !== undefined) updateData.reraWebsite = body.reraWebsite;
    
    // Area details
    if (body.totalArea !== undefined) updateData.totalArea = parseFloat(body.totalArea) || 0;
    if (body.totalUnits !== undefined) updateData.totalUnits = parseInt(body.totalUnits) || 0;
    if (body.totalFloors !== undefined) updateData.totalFloors = parseInt(body.totalFloors) || 0;
    
    // Timeline
    if (body.startDate !== undefined) updateData.startDate = body.startDate ? new Date(body.startDate) : null;
    if (body.expectedCompletion !== undefined) updateData.expectedCompletion = body.expectedCompletion ? new Date(body.expectedCompletion) : null;
    if (body.actualCompletion !== undefined) updateData.actualCompletion = body.actualCompletion ? new Date(body.actualCompletion) : null;
    
    // Location
    if (body.location !== undefined) updateData.location = body.location;
    if (body.city !== undefined) updateData.city = body.city;
    if (body.state !== undefined) updateData.state = body.state;
    if (body.pincode !== undefined) updateData.pincode = body.pincode;
    if (body.latitude !== undefined) updateData.latitude = body.latitude ? parseFloat(body.latitude) : null;
    if (body.longitude !== undefined) updateData.longitude = body.longitude ? parseFloat(body.longitude) : null;
    
    // Amenities and specs
    if (body.amenities !== undefined) updateData.amenities = body.amenities ? JSON.stringify(body.amenities) : null;
    if (body.specifications !== undefined) updateData.specifications = body.specifications ? JSON.stringify(body.specifications) : null;
    if (body.brochure !== undefined) updateData.brochure = body.brochure;
    if (body.videoUrl !== undefined) updateData.videoUrl = body.videoUrl;
    if (body.virtualTourUrl !== undefined) updateData.virtualTourUrl = body.virtualTourUrl;
    
    // Developer
    if (body.developerName !== undefined) updateData.developerName = body.developerName;
    
    // Price range
    if (body.priceRangeMin !== undefined) updateData.priceRangeMin = parseFloat(body.priceRangeMin) || 0;
    if (body.priceRangeMax !== undefined) updateData.priceRangeMax = parseFloat(body.priceRangeMax) || 0;
    
    const project = await db.project.update({
      where: { id },
      data: updateData,
    });

    // Log audit trail
    await db.auditLog.create({
      data: {
        userId: user?.id || null,
        action: 'project.update',
        module: 'projects',
        entityType: 'Project',
        entityId: id,
        oldValue: JSON.stringify(existingProject),
        newValue: JSON.stringify(project),
        requestMethod: 'PUT',
        requestPath: `/api/projects/${id}`,
      },
    });

    return NextResponse.json({ 
      success: true, 
      data: project,
      message: 'Project updated successfully',
    });
  } catch (error) {
    console.error('Error updating project:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update project' },
      { status: 500 }
    );
  }
}

// DELETE /api/projects/[id] - Soft delete project (archive)
// Returns: success/failure
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await optionalAuth(request);
    
    // Check if project exists
    const existingProject = await db.project.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            properties: true,
            leads: true,
            customers: true,
          },
        },
      },
    });
    
    if (!existingProject) {
      return NextResponse.json(
        { success: false, error: 'Project not found' },
        { status: 404 }
      );
    }
    
    // Check for active bookings
    const activeBookings = await db.booking.count({
      where: {
        property: { projectId: id },
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
    });
    
    if (activeBookings > 0) {
      return NextResponse.json(
        { success: false, error: 'Cannot delete project with active bookings' },
        { status: 400 }
      );
    }
    
    // Check for active payments
    const activePayments = await db.payment.count({
      where: {
        booking: { property: { projectId: id } },
        status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] },
      },
    });
    
    if (activePayments > 0) {
      return NextResponse.json(
        { success: false, error: 'Cannot delete project with active payments' },
        { status: 400 }
      );
    }
    
    // Delete related records in order
    // 1. Delete payments
    await db.payment.deleteMany({
      where: {
        booking: { property: { projectId: id } },
      },
    });
    
    // 2. Delete commissions
    await db.commission.deleteMany({
      where: {
        booking: { property: { projectId: id } },
      },
    });
    
    // 3. Delete bookings
    await db.booking.deleteMany({
      where: {
        property: { projectId: id },
      },
    });
    
    // 4. Delete properties
    await db.property.deleteMany({
      where: { projectId: id },
    });
    
    // 5. Delete towers
    await db.tower.deleteMany({
      where: { projectId: id },
    });
    
    // 6. Delete construction phases
    await db.constructionPhase.deleteMany({
      where: { projectId: id },
    });
    
    // 7. Delete the project
    await db.project.delete({
      where: { id },
    });

    // Log audit trail
    await db.auditLog.create({
      data: {
        userId: user?.id || null,
        action: 'project.delete',
        module: 'projects',
        entityType: 'Project',
        entityId: id,
        oldValue: JSON.stringify(existingProject),
        requestMethod: 'DELETE',
        requestPath: `/api/projects/${id}`,
      },
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Project deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting project:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete project' },
      { status: 500 }
    );
  }
}
