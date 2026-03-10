import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/construction - List construction phases with project info
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const status = searchParams.get('status');

    const where: Record<string, string> = {};

    if (projectId) {
      where.projectId = projectId;
    }

    if (status) {
      where.status = status;
    }

    const phases = await db.constructionPhase.findMany({
      where,
      include: {
        project: {
          select: {
            id: true,
            name: true,
            code: true,
            status: true,
            city: true,
          }
        },
        updates: {
          orderBy: { createdAt: 'desc' },
          take: 3,
        }
      },
      orderBy: { phaseNumber: 'asc' }
    });

    // Calculate overall progress
    const totalProgress = phases.length > 0
      ? phases.reduce((sum, p) => sum + p.progress, 0) / phases.length
      : 0;

    // Get all projects for dropdown
    const projects = await db.project.findMany({
      select: {
        id: true,
        name: true,
        code: true,
        status: true,
      },
      orderBy: { name: 'asc' }
    });

    return NextResponse.json({
      success: true,
      data: {
        phases,
        projects,
        summary: {
          totalPhases: phases.length,
          completedPhases: phases.filter(p => p.status === 'COMPLETED').length,
          inProgressPhases: phases.filter(p => p.status === 'IN_PROGRESS').length,
          notStartedPhases: phases.filter(p => p.status === 'NOT_STARTED').length,
          onHoldPhases: phases.filter(p => p.status === 'ON_HOLD').length,
          delayedPhases: phases.filter(p => {
            // Phase is delayed if expected end date passed and not completed
            if (p.status === 'COMPLETED') return false;
            if (!p.endDate) return false;
            return new Date(p.endDate) < new Date();
          }).length,
          overallProgress: Math.round(totalProgress * 100) / 100,
        }
      }
    });
  } catch (error) {
    console.error('Error fetching construction data:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch construction data' },
      { status: 500 }
    );
  }
}

// POST /api/construction - Create new construction phase
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate required fields
    if (!body.projectId || !body.name || body.phaseNumber === undefined) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: projectId, name, phaseNumber' },
        { status: 400 }
      );
    }

    // Check if phase number already exists for this project
    const existingPhase = await db.constructionPhase.findFirst({
      where: {
        projectId: body.projectId,
        phaseNumber: body.phaseNumber
      }
    });

    if (existingPhase) {
      return NextResponse.json(
        { success: false, error: 'Phase number already exists for this project' },
        { status: 400 }
      );
    }

    const phase = await db.constructionPhase.create({
      data: {
        projectId: body.projectId,
        name: body.name,
        description: body.description,
        phaseNumber: body.phaseNumber,
        startDate: body.startDate ? new Date(body.startDate) : null,
        endDate: body.endDate ? new Date(body.endDate) : null,
        actualStartDate: body.actualStartDate ? new Date(body.actualStartDate) : null,
        actualEndDate: body.actualEndDate ? new Date(body.actualEndDate) : null,
        progress: body.progress || 0,
        status: body.status || 'NOT_STARTED',
        milestones: body.milestones || null,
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
      data: phase,
      message: 'Construction phase created successfully'
    });
  } catch (error) {
    console.error('Error creating construction phase:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create construction phase' },
      { status: 500 }
    );
  }
}
