import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

// GET /api/platform/tenants/[id] - Get single tenant details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { id } = await params;
    
    if (user.roleCode !== 'PLATFORM_OWNER' && user.roleCode !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const tenant = await db.tenant.findUnique({
      where: { id },
      include: {
        subscription: {
          include: { plan: true }
        },
        users: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
                isActive: true,
                createdAt: true
              }
            }
          }
        },
        invoices: {
          orderBy: { createdAt: 'desc' },
          take: 10
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 10
        },
        settings: true
      }
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    // Get latest usage stats
    const latestUsage = await db.tenantUsage.findFirst({
      where: { tenantId: id },
      orderBy: { date: 'desc' }
    });

    return NextResponse.json({
      tenant: {
        ...tenant,
        usage: latestUsage
      }
    });
  } catch (error) {
    console.error('Get tenant error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH /api/platform/tenants/[id] - Update tenant
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { id } = await params;
    
    if (user.roleCode !== 'PLATFORM_OWNER' && user.roleCode !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = await request.json();
    const {
      name,
      email,
      phone,
      address,
      city,
      state,
      country,
      pincode,
      gstNumber,
      panNumber,
      status,
      isActive,
      maxUsers,
      maxProjects,
      maxProperties,
      maxStorageMB,
      customDomain,
      primaryColor
    } = body;

    // Check tenant exists
    const existing = await db.tenant.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (address !== undefined) updateData.address = address;
    if (city !== undefined) updateData.city = city;
    if (state !== undefined) updateData.state = state;
    if (country) updateData.country = country;
    if (pincode !== undefined) updateData.pincode = pincode;
    if (gstNumber !== undefined) updateData.gstNumber = gstNumber;
    if (panNumber !== undefined) updateData.panNumber = panNumber;
    if (status) updateData.status = status;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (maxUsers !== undefined) updateData.maxUsers = maxUsers;
    if (maxProjects !== undefined) updateData.maxProjects = maxProjects;
    if (maxProperties !== undefined) updateData.maxProperties = maxProperties;
    if (maxStorageMB !== undefined) updateData.maxStorageMB = maxStorageMB;
    if (customDomain !== undefined) updateData.customDomain = customDomain;
    if (primaryColor !== undefined) updateData.primaryColor = primaryColor;

    const tenant = await db.tenant.update({
      where: { id },
      data: updateData
    });

    return NextResponse.json({ 
      message: 'Tenant updated successfully',
      tenant 
    });
  } catch (error) {
    console.error('Update tenant error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/platform/tenants/[id] - Delete tenant (soft delete by setting status)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { id } = await params;
    
    if (user.roleCode !== 'PLATFORM_OWNER' && user.roleCode !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Check tenant exists
    const existing = await db.tenant.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    // Soft delete - set status to CANCELLED
    const tenant = await db.tenant.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        isActive: false
      }
    });

    return NextResponse.json({ 
      message: 'Tenant cancelled successfully',
      tenant 
    });
  } catch (error) {
    console.error('Delete tenant error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
