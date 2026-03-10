import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/boards - Get all boards
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get('workspaceId');
    
    const where = workspaceId ? { workspaceId } : {};
    
    const boards = await db.board.findMany({
      where,
      include: {
        columns: {
          orderBy: { order: 'asc' },
        },
        items: {
          include: {
            columnValues: true,
            assignees: {
              include: {
                user: true,
              },
            },
            tags: {
              include: {
                tag: true,
              },
            },
          },
          orderBy: { position: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, data: boards });
  } catch (error) {
    console.error('Error fetching boards:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch boards' },
      { status: 500 }
    );
  }
}

// POST /api/boards - Create a new board
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, type, color, workspaceId, ownerId } = body;

    const board = await db.board.create({
      data: {
        name,
        description,
        type: type || 'CUSTOM',
        color: color || '#3b82f6',
        workspaceId,
        ownerId: ownerId || 'demo-user',
      },
      include: {
        columns: true,
      },
    });

    return NextResponse.json({ success: true, data: board });
  } catch (error) {
    console.error('Error creating board:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create board' },
      { status: 500 }
    );
  }
}
