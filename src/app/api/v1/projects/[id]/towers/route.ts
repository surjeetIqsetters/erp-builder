import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/v1/projects/[id]/towers - Get towers for a project
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Check if project exists
    const project = await db.project.findUnique({
      where: { id },
      select: { id: true, name: true },
    });
    
    if (!project) {
      return NextResponse.json(
        { success: false, error: 'Project not found' },
        { status: 404 }
      );
    }
    
    // Get towers for project with property counts
    const towers = await db.tower.findMany({
      where: { projectId: id },
      include: {
        _count: {
          select: { properties: true },
        },
      },
      orderBy: { name: 'asc' },
    });
    
    return NextResponse.json({
      success: true,
      data: towers,
    });
  } catch (error) {
    console.error('Error fetching towers:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch towers' },
      { status: 500 }
    );
  }
}

// POST /api/v1/projects/[id]/towers - Create a new tower for a project
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    // Check if project exists
    const project = await db.project.findUnique({
      where: { id },
      select: { id: true, name: true },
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
    
    // Create tower
    const tower = await db.tower.create({
      data: {
        projectId: id,
        name: body.name,
        code: body.code,
        totalFloors: parseInt(body.totalFloors) || 0,
        unitsPerFloor: parseInt(body.unitsPerFloor) || 0,
        totalUnits: parseInt(body.totalUnits) || (parseInt(body.totalFloors) || 0) * (parseInt(body.unitsPerFloor) || 0),
        status: body.status || 'PLANNING',
        startDate: body.startDate ? new Date(body.startDate) : null,
        expectedCompletion: body.expectedCompletion ? new Date(body.expectedCompletion) : null,
      },
    });
    
    return NextResponse.json({
      success: true,
      data: tower,
    });
  } catch (error) {
    console.error('Error creating tower:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create tower' },
      { status: 500 }
    );
  }
}
