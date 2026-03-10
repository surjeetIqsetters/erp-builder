import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/construction/[id]/updates - Get all updates for a phase
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');

    const phase = await db.constructionPhase.findUnique({
      where: { id },
      select: { id: true, name: true, progress: true }
    });

    if (!phase) {
      return NextResponse.json(
        { success: false, error: 'Construction phase not found' },
        { status: 404 }
      );
    }

    const updates = await db.constructionUpdate.findMany({
      where: { phaseId: id },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });

    const total = await db.constructionUpdate.count({
      where: { phaseId: id }
    });

    return NextResponse.json({
      success: true,
      data: {
        phase,
        updates,
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total
        }
      }
    });
  } catch (error) {
    console.error('Error fetching construction updates:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch construction updates' },
      { status: 500 }
    );
  }
}

// POST /api/construction/[id]/updates - Add progress update
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Validate required fields
    if (body.newProgress === undefined || body.newProgress === null) {
      return NextResponse.json(
        { success: false, error: 'Missing required field: newProgress' },
        { status: 400 }
      );
    }

    // Get current phase
    const phase = await db.constructionPhase.findUnique({
      where: { id }
    });

    if (!phase) {
      return NextResponse.json(
        { success: false, error: 'Construction phase not found' },
        { status: 404 }
      );
    }

    const previousProgress = phase.progress;
    const newProgress = Math.min(100, Math.max(0, parseFloat(body.newProgress)));

    // Create the update
    const update = await db.constructionUpdate.create({
      data: {
        phaseId: id,
        title: body.title || `Progress Update - ${newProgress}%`,
        description: body.description,
        previousProgress: previousProgress,
        newProgress: newProgress,
        images: body.images ? JSON.stringify(body.images) : null,
        videos: body.videos ? JSON.stringify(body.videos) : null,
        updatedById: body.updatedById || null,
      }
    });

    // Determine new status
    let newStatus = phase.status;
    if (newProgress >= 100) {
      newStatus = 'COMPLETED';
    } else if (newProgress > 0 && phase.status === 'NOT_STARTED') {
      newStatus = 'IN_PROGRESS';
    }

    // Update phase progress and status
    const updatedPhase = await db.constructionPhase.update({
      where: { id },
      data: {
        progress: newProgress,
        status: newStatus,
        actualStartDate: phase.actualStartDate || (newProgress > 0 ? new Date() : null),
        actualEndDate: newProgress >= 100 ? new Date() : null,
      },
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
      data: {
        update,
        phase: updatedPhase
      },
      message: 'Progress update added successfully'
    });
  } catch (error) {
    console.error('Error adding construction update:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to add construction update' },
      { status: 500 }
    );
  }
}
