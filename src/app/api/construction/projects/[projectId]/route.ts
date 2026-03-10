import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/construction/projects/[projectId] - Get all phases for a project
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params;

    // Check if project exists
    const project = await db.project.findUnique({
      where: { id: projectId },
      select: {
        id: true,
        name: true,
        code: true,
        status: true,
        startDate: true,
        expectedCompletion: true,
        totalUnits: true,
        city: true,
        location: true,
      }
    });

    if (!project) {
      return NextResponse.json(
        { success: false, error: 'Project not found' },
        { status: 404 }
      );
    }

    // Get all phases for the project
    const phases = await db.constructionPhase.findMany({
      where: { projectId },
      include: {
        updates: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        }
      },
      orderBy: { phaseNumber: 'asc' }
    });

    // Calculate project progress
    const overallProgress = phases.length > 0
      ? phases.reduce((sum, p) => sum + p.progress, 0) / phases.length
      : 0;

    // Build milestone timeline (from milestones JSON in each phase)
    const milestones: Array<{
      id: string;
      phaseId: string;
      phaseName: string;
      milestone: string;
      status: string;
      progress: number;
      startDate: Date | null;
      endDate: Date | null;
    }> = [];

    phases.forEach(phase => {
      if (phase.milestones) {
        try {
          const parsed = JSON.parse(phase.milestones as string);
          if (Array.isArray(parsed)) {
            parsed.forEach((m: { name?: string; status?: string }, idx: number) => {
              milestones.push({
                id: `${phase.id}-${idx}`,
                phaseId: phase.id,
                phaseName: phase.name,
                milestone: m.name || `Milestone ${idx + 1}`,
                status: m.status || phase.status,
                progress: phase.progress,
                startDate: phase.startDate,
                endDate: phase.endDate,
              });
            });
          }
        } catch {
          // Invalid JSON, skip
        }
      }
    });

    // Get recent updates across all phases
    const recentUpdates = await db.constructionUpdate.findMany({
      where: {
        phase: { projectId }
      },
      include: {
        phase: {
          select: { id: true, name: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    return NextResponse.json({
      success: true,
      data: {
        project,
        phases,
        milestones,
        recentUpdates,
        summary: {
          totalPhases: phases.length,
          completedPhases: phases.filter(p => p.status === 'COMPLETED').length,
          inProgressPhases: phases.filter(p => p.status === 'IN_PROGRESS').length,
          notStartedPhases: phases.filter(p => p.status === 'NOT_STARTED').length,
          onHoldPhases: phases.filter(p => p.status === 'ON_HOLD').length,
          overallProgress: Math.round(overallProgress * 100) / 100,
          isDelayed: phases.some(p => 
            p.status !== 'COMPLETED' && 
            p.endDate && 
            new Date(p.endDate) < new Date()
          ),
        }
      }
    });
  } catch (error) {
    console.error('Error fetching project construction data:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch project construction data' },
      { status: 500 }
    );
  }
}
