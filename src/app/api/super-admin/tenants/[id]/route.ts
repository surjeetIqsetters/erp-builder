// Super Admin Tenant Detail API
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET - Get single tenant with usage stats
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const tenant = await db.tenant.findUnique({
      where: { id },
      include: {
        subscription: {
          include: { plan: true },
        },
        users: {
          take: 5,
        },
        invoices: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        payments: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!tenant) {
      return NextResponse.json(
        { success: false, error: 'Tenant not found' },
        { status: 404 }
      );
    }

    // Get usage stats
    const usageStats = await db.tenantUsage.findMany({
      where: { tenantId: id },
      orderBy: { date: 'desc' },
      take: 30,
    });

    // Aggregate usage
    const totalUsage = {
      leads: usageStats.reduce((sum, u) => sum + u.leadCount, 0),
      customers: usageStats.reduce((sum, u) => sum + u.customerCount, 0),
      properties: usageStats.reduce((sum, u) => sum + u.propertyCount, 0),
      projects: usageStats.reduce((sum, u) => sum + u.projectCount, 0),
      bookings: usageStats.reduce((sum, u) => sum + u.bookingCount, 0),
      storageMB: usageStats.reduce((sum, u) => sum + u.storageUsedMB, 0),
      apiCalls: usageStats.reduce((sum, u) => sum + u.apiCalls, 0),
      emailsSent: usageStats.reduce((sum, u) => sum + u.emailsSent, 0),
      smsSent: usageStats.reduce((sum, u) => sum + u.smsSent, 0),
    };

    return NextResponse.json({
      success: true,
      data: {
        ...tenant,
        usage: totalUsage,
        usageHistory: usageStats,
      },
    });
  } catch (error) {
    console.error('Error fetching tenant:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch tenant' },
      { status: 500 }
    );
  }
}

// PUT - Update tenant
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    const tenant = await db.tenant.update({
      where: { id },
      data: {
        name: body.name,
        email: body.email,
        phone: body.phone,
        address: body.address,
        city: body.city,
        state: body.state,
        country: body.country,
        pincode: body.pincode,
        gstNumber: body.gstNumber,
        panNumber: body.panNumber,
        industry: body.industry,
        companySize: body.companySize,
        status: body.status,
        isActive: body.isActive,
        maxUsers: body.maxUsers,
        maxProjects: body.maxProjects,
        maxProperties: body.maxProperties,
        maxStorageMB: body.maxStorageMB,
      },
    });

    return NextResponse.json({
      success: true,
      data: tenant,
      message: 'Tenant updated successfully',
    });
  } catch (error) {
    console.error('Error updating tenant:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update tenant' },
      { status: 500 }
    );
  }
}

// DELETE - Delete tenant (soft delete)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    // Update status to CANCELLED instead of hard delete
    const tenant = await db.tenant.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        isActive: false,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Tenant deactivated successfully',
    });
  } catch (error) {
    console.error('Error deleting tenant:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete tenant' },
      { status: 500 }
    );
  }
}
