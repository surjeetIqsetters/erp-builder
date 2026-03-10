import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { optionalAuth } from '@/lib/auth/cookies';

// GET /api/projects/[id]/towers - List towers for project
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Check if project exists
    const project = await db.project.findUnique({
      where: { id },
      select: { id: true, name: true, code: true, status: true },
    });
    
    if (!project) {
      return NextResponse.json(
        { success: false, error: 'Project not found' },
        { status: 404 }
      );
    }
    
    // Get towers for project with detailed stats
    const towers = await db.tower.findMany({
      where: { projectId: id },
      include: {
        _count: {
          select: { properties: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    // Get unit breakdown for each tower
    const towersWithStats = await Promise.all(towers.map(async (tower) => {
      // Get property status counts
      const statusCounts = await db.property.groupBy({
        by: ['status'],
        where: { towerId: tower.id },
        _count: { id: true },
        _sum: { totalAmount: true },
      });

      const available = statusCounts.find(s => s.status === 'AVAILABLE')?._count.id || 0;
      const booked = statusCounts.find(s => s.status === 'BOOKED')?._count.id || 0;
      const sold = statusCounts.find(s => s.status === 'SOLD')?._count.id || 0;
      const blocked = statusCounts.find(s => s.status === 'BLOCKED')?._count.id || 0;
      const reserved = statusCounts.find(s => s.status === 'RESERVED')?._count.id || 0;

      // Calculate total value
      const totalValue = statusCounts.reduce((sum, s) => sum + (s._sum.totalAmount || 0), 0);

      // Calculate occupancy rate
      const totalUnits = available + booked + sold + blocked + reserved;
      const occupancyRate = totalUnits > 0 
        ? Math.round(((booked + sold) / totalUnits) * 100) 
        : 0;

      return {
        ...tower,
        stats: {
          totalUnits,
          available,
          booked,
          sold,
          blocked,
          reserved,
          totalValue,
          occupancyRate,
        },
      };
    }));
    
    return NextResponse.json({
      success: true,
      data: towersWithStats,
      project: {
        id: project.id,
        name: project.name,
        code: project.code,
      },
    });
  } catch (error) {
    console.error('Error fetching towers:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch towers' },
      { status: 500 }
    );
  }
}

// POST /api/projects/[id]/towers - Create tower in project
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await optionalAuth(request);
    const body = await request.json();
    
    // Check if project exists
    const project = await db.project.findUnique({
      where: { id },
      select: { id: true, name: true, status: true },
    });
    
    if (!project) {
      return NextResponse.json(
        { success: false, error: 'Project not found' },
        { status: 404 }
      );
    }
    
    // Validate required fields
    if (!body.name || !body.code) {
      return NextResponse.json(
        { success: false, error: 'Tower name and code are required' },
        { status: 400 }
      );
    }
    
    // Check for duplicate tower code within project
    const existingTower = await db.tower.findFirst({
      where: {
        projectId: id,
        code: body.code,
      },
    });
    
    if (existingTower) {
      return NextResponse.json(
        { success: false, error: 'Tower code already exists in this project' },
        { status: 400 }
      );
    }
    
    // Calculate total units if not provided
    const totalFloors = parseInt(body.totalFloors) || 0;
    const unitsPerFloor = parseInt(body.unitsPerFloor) || 0;
    const totalUnits = parseInt(body.totalUnits) || (totalFloors * unitsPerFloor);
    
    // Create tower
    const tower = await db.tower.create({
      data: {
        projectId: id,
        name: body.name,
        code: body.code,
        totalFloors,
        unitsPerFloor,
        totalUnits,
        status: body.status || 'PLANNING',
        startDate: body.startDate ? new Date(body.startDate) : null,
        expectedCompletion: body.expectedCompletion ? new Date(body.expectedCompletion) : null,
      },
    });

    // Log audit trail
    await db.auditLog.create({
      data: {
        userId: user?.id || null,
        action: 'tower.create',
        module: 'projects',
        entityType: 'Tower',
        entityId: tower.id,
        newValue: JSON.stringify(tower),
        requestMethod: 'POST',
        requestPath: `/api/projects/${id}/towers`,
      },
    });
    
    return NextResponse.json({
      success: true,
      data: tower,
      message: 'Tower created successfully',
    });
  } catch (error) {
    console.error('Error creating tower:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create tower' },
      { status: 500 }
    );
  }
}
