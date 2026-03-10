import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/items - Get all items
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const boardId = searchParams.get('boardId');
    
    const where = boardId ? { boardId } : {};
    
    const items = await db.item.findMany({
      where,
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
    });

    return NextResponse.json({ success: true, data: items });
  } catch (error) {
    console.error('Error fetching items:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch items' },
      { status: 500 }
    );
  }
}

// POST /api/items - Create a new item
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, priority, boardId, dueDate, columnValues, assigneeIds } = body;

    // Get max position for the board
    const maxPosition = await db.item.aggregate({
      where: { boardId },
      _max: { position: true },
    });

    const item = await db.item.create({
      data: {
        name,
        description,
        priority: priority || 'MEDIUM',
        boardId,
        dueDate: dueDate ? new Date(dueDate) : null,
        position: (maxPosition._max.position || 0) + 1,
      },
      include: {
        columnValues: true,
      },
    });

    // Create column values if provided
    if (columnValues && Array.isArray(columnValues)) {
      for (const cv of columnValues) {
        await db.columnValue.create({
          data: {
            itemId: item.id,
            columnId: cv.columnId,
            value: cv.value,
          },
        });
      }
    }

    // Add assignees if provided
    if (assigneeIds && Array.isArray(assigneeIds)) {
      for (const userId of assigneeIds) {
        await db.itemAssignee.create({
          data: {
            itemId: item.id,
            userId,
          },
        });
      }
    }

    // Create activity
    await db.activity.create({
      data: {
        action: 'created',
        entityType: 'item',
        entityId: item.id,
        details: JSON.stringify({ name: item.name }),
        userId: 'demo-user',
        itemId: item.id,
      },
    });

    return NextResponse.json({ success: true, data: item });
  } catch (error) {
    console.error('Error creating item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create item' },
      { status: 500 }
    );
  }
}
