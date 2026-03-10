import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/boards/[id] - Get a single board
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const board = await db.board.findUnique({
      where: { id },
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
            comments: {
              include: {
                author: true,
              },
              orderBy: { createdAt: 'desc' },
            },
            tags: {
              include: {
                tag: true,
              },
            },
            subtasks: {
              orderBy: { order: 'asc' },
            },
          },
          orderBy: { position: 'asc' },
        },
      },
    });

    if (!board) {
      return NextResponse.json(
        { success: false, error: 'Board not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: board });
  } catch (error) {
    console.error('Error fetching board:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch board' },
      { status: 500 }
    );
  }
}

// PUT /api/boards/[id] - Update a board
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    const board = await db.board.update({
      where: { id },
      data: body,
    });

    return NextResponse.json({ success: true, data: board });
  } catch (error) {
    console.error('Error updating board:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update board' },
      { status: 500 }
    );
  }
}

// DELETE /api/boards/[id] - Delete a board
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    await db.board.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting board:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete board' },
      { status: 500 }
    );
  }
}
