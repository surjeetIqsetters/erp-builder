import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/items/[id] - Get a single item
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const item = await db.item.findUnique({
      where: { id },
      include: {
        columnValues: {
          include: {
            column: true,
          },
        },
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
        activities: {
          include: {
            user: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!item) {
      return NextResponse.json(
        { success: false, error: 'Item not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch item' },
      { status: 500 }
    );
  }
}

// PUT /api/items/[id] - Update an item
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { columnValues, ...itemData } = body;
    
    // Update item
    const item = await db.item.update({
      where: { id },
      data: {
        ...itemData,
        dueDate: itemData.dueDate ? new Date(itemData.dueDate) : itemData.dueDate === null ? null : undefined,
        startDate: itemData.startDate ? new Date(itemData.startDate) : itemData.startDate === null ? null : undefined,
      },
    });

    // Update column values if provided
    if (columnValues && Array.isArray(columnValues)) {
      for (const cv of columnValues) {
        if (cv.id) {
          await db.columnValue.update({
            where: { id: cv.id },
            data: { value: cv.value },
          });
        } else {
          await db.columnValue.create({
            data: {
              itemId: id,
              columnId: cv.columnId,
              value: cv.value,
            },
          });
        }
      }
    }

    // Create activity
    await db.activity.create({
      data: {
        action: 'updated',
        entityType: 'item',
        entityId: id,
        details: JSON.stringify({ updates: Object.keys(itemData) }),
        userId: 'demo-user',
        itemId: id,
      },
    });

    return NextResponse.json({ success: true, data: item });
  } catch (error) {
    console.error('Error updating item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update item' },
      { status: 500 }
    );
  }
}

// DELETE /api/items/[id] - Delete an item
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Create activity before deletion
    await db.activity.create({
      data: {
        action: 'deleted',
        entityType: 'item',
        entityId: id,
        details: JSON.stringify({ deletedAt: new Date().toISOString() }),
        userId: 'demo-user',
        itemId: null,
      },
    });

    await db.item.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete item' },
      { status: 500 }
    );
  }
}
