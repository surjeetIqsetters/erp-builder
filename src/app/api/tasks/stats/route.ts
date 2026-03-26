import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const [total, pending, inProgress, completed, overdue] = await Promise.all([
      db.task.count(),
      db.task.count({ where: { status: 'PENDING' } }),
      db.task.count({ where: { status: 'IN_PROGRESS' } }),
      db.task.count({ where: { status: 'COMPLETED' } }),
      db.task.count({
        where: {
          status: { notIn: ['COMPLETED', 'CANCELLED'] },
          dueDate: { lt: new Date() },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        total,
        pending,
        inProgress,
        completed,
        overdue,
      },
    });
  } catch (error) {
    console.error('Error fetching task stats:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch task stats' },
      { status: 500 }
    );
  }
}
