import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/super-admin/tenants/[id]/usage - Get tenant usage stats
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const searchParams = request.nextUrl.searchParams;
    const days = parseInt(searchParams.get('days') || '30');

    // Check if tenant exists
    const tenant = await db.tenant.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        maxUsers: true,
        maxProjects: true,
        maxProperties: true,
        maxStorageMB: true,
      },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    // Get usage records for the specified days
    const usageRecords = await db.tenantUsage.findMany({
      where: {
        tenantId: id,
        date: {
          gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000),
        },
      },
      orderBy: { date: 'asc' },
    });

    // Get latest usage record
    const latestUsage = usageRecords[usageRecords.length - 1];

    // Calculate totals and averages
    const totals = {
      apiCalls: usageRecords.reduce((sum, u) => sum + u.apiCalls, 0),
      emailsSent: usageRecords.reduce((sum, u) => sum + u.emailsSent, 0),
      smsSent: usageRecords.reduce((sum, u) => sum + u.smsSent, 0),
      reportsGenerated: usageRecords.reduce((sum, u) => sum + u.reportsGenerated, 0),
    };

    const averages = {
      activeUsers: usageRecords.length > 0 
        ? Math.round(usageRecords.reduce((sum, u) => sum + u.activeUsers, 0) / usageRecords.length)
        : 0,
      apiCallsPerDay: usageRecords.length > 0 
        ? Math.round(totals.apiCalls / usageRecords.length)
        : 0,
    };

    return NextResponse.json({
      tenant,
      limits: {
        maxUsers: tenant.maxUsers,
        maxProjects: tenant.maxProjects,
        maxProperties: tenant.maxProperties,
        maxStorageMB: tenant.maxStorageMB,
      },
      current: {
        users: latestUsage?.activeUsers || 0,
        properties: latestUsage?.propertyCount || 0,
        projects: latestUsage?.projectCount || 0,
        storageMB: latestUsage?.storageUsedMB || 0,
      },
      usageRecords,
      totals,
      averages,
      utilization: {
        users: ((latestUsage?.activeUsers || 0) / tenant.maxUsers) * 100,
        properties: ((latestUsage?.propertyCount || 0) / tenant.maxProperties) * 100,
        storage: ((latestUsage?.storageUsedMB || 0) / tenant.maxStorageMB) * 100,
      },
    });
  } catch (error: any) {
    console.error('Error fetching tenant usage:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tenant usage', details: error.message },
      { status: 500 }
    );
  }
}
