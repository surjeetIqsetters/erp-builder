import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/construction/[id] - Get single phase with updates
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const phase = await db.constructionPhase.findUnique({
      where: { id },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            code: true,
            status: true,
            city: true,
            location: true,
          }
        },
        updates: {
          orderBy: { createdAt: 'desc' },
        }
      }
    });

    if (!phase) {
      return NextResponse.json(
        { success: false, error: 'Construction phase not found' },
        { status: 404 }
      );
    }

    // Check if phase is delayed
    const isDelayed = phase.status !== 'COMPLETED' && 
                      phase.endDate && 
                      new Date(phase.endDate) < new Date();

    return NextResponse.json({
      success: true,
      data: {
        ...phase,
        isDelayed,
        delayDays: isDelayed 
          ? Math.floor((new Date().getTime() - new Date(phase.endDate!).getTime()) / (1000 * 60 * 60 * 24))
          : 0
      }
    });
  } catch (error) {
    console.error('Error fetching construction phase:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch construction phase' },
      { status: 500 }
    );
  }
}

// PUT /api/construction/[id] - Update phase
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Check if phase exists
    const existingPhase = await db.constructionPhase.findUnique({
      where: { id }
    });

    if (!existingPhase) {
      return NextResponse.json(
        { success: false, error: 'Construction phase not found' },
        { status: 404 }
      );
    }

    // If phase number is being changed, check for duplicates
    if (body.phaseNumber && body.phaseNumber !== existingPhase.phaseNumber) {
      const duplicate = await db.constructionPhase.findFirst({
        where: {
          projectId: body.projectId || existingPhase.projectId,
          phaseNumber: body.phaseNumber,
          id: { not: id }
        }
      });

      if (duplicate) {
        return NextResponse.json(
          { success: false, error: 'Phase number already exists for this project' },
          { status: 400 }
        );
      }
    }

    const updateData: Record<string, unknown> = {};
    
    if (body.name !== undefined) updateData.name = body.name;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.phaseNumber !== undefined) updateData.phaseNumber = body.phaseNumber;
    if (body.startDate !== undefined) updateData.startDate = body.startDate ? new Date(body.startDate) : null;
    if (body.endDate !== undefined) updateData.endDate = body.endDate ? new Date(body.endDate) : null;
    if (body.actualStartDate !== undefined) updateData.actualStartDate = body.actualStartDate ? new Date(body.actualStartDate) : null;
    if (body.actualEndDate !== undefined) updateData.actualEndDate = body.actualEndDate ? new Date(body.actualEndDate) : null;
    if (body.progress !== undefined) updateData.progress = body.progress;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.milestones !== undefined) updateData.milestones = body.milestones;

    const phase = await db.constructionPhase.update({
      where: { id },
      data: updateData,
      include: {
        project: {
          select: {
            id: true,
            name: true,
            code: true,
          }
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: phase,
      message: 'Construction phase updated successfully'
    });
  } catch (error) {
    console.error('Error updating construction phase:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update construction phase' },
      { status: 500 }
    );
  }
}

// DELETE /api/construction/[id] - Delete phase
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Check if phase exists
    const existingPhase = await db.constructionPhase.findUnique({
      where: { id },
      include: {
        _count: {
          select: { updates: true }
        }
      }
    });

    if (!existingPhase) {
      return NextResponse.json(
        { success: false, error: 'Construction phase not found' },
        { status: 404 }
      );
    }

    // Delete associated updates first (cascade should handle this, but being explicit)
    await db.constructionUpdate.deleteMany({
      where: { phaseId: id }
    });

    // Delete the phase
    await db.constructionPhase.delete({
      where: { id }
    });

    return NextResponse.json({
      success: true,
      message: 'Construction phase deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting construction phase:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete construction phase' },
      { status: 500 }
    );
  }
}
