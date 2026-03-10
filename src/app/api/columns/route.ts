import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/columns - Get all columns
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const boardId = searchParams.get('boardId');
    
    const where = boardId ? { boardId } : {};
    
    const columns = await db.column.findMany({
      where,
      orderBy: { order: 'asc' },
    });

    return NextResponse.json({ success: true, data: columns });
  } catch (error) {
    console.error('Error fetching columns:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch columns' },
      { status: 500 }
    );
  }
}

// POST /api/columns - Create a new column
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, type, width, boardId, config, isRequired } = body;

    // Get max order for the board
    const maxOrder = await db.column.aggregate({
      where: { boardId },
      _max: { order: true },
    });

    const column = await db.column.create({
      data: {
        title,
        type: type || 'TEXT',
        width: width || 150,
        boardId,
        config: config ? JSON.stringify(config) : null,
        isRequired: isRequired || false,
        order: (maxOrder._max.order || 0) + 1,
      },
    });

    return NextResponse.json({ success: true, data: column });
  } catch (error) {
    console.error('Error creating column:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create column' },
      { status: 500 }
    );
  }
}
