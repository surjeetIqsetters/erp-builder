import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/workspaces - Get all workspaces
export async function GET() {
  try {
    const workspaces = await db.workspace.findMany({
      include: {
        members: {
          include: {
            user: true,
          },
        },
        boards: {
          where: { isArchived: false },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, data: workspaces });
  } catch (error) {
    console.error('Error fetching workspaces:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch workspaces' },
      { status: 500 }
    );
  }
}

// POST /api/workspaces - Create a new workspace
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, color, userId } = body;

    const workspace = await db.workspace.create({
      data: {
        name,
        description,
        color: color || '#6366f1',
      },
    });

    // Add user as member
    if (userId) {
      await db.workspaceMember.create({
        data: {
          userId,
          workspaceId: workspace.id,
          role: 'ADMIN',
        },
      });
    }

    return NextResponse.json({ success: true, data: workspace });
  } catch (error) {
    console.error('Error creating workspace:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create workspace' },
      { status: 500 }
    );
  }
}
