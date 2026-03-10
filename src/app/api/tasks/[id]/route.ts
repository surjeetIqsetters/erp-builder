/**
 * ============================================
 * SINGLE TASK API
 * ============================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { taskService } from '@/services/task.service';
import { requireAuth } from '@/lib/auth/cookies';

// GET /api/tasks/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);

    const { id } = await params;
    const task = await taskService.getTaskById(id);
    
    return NextResponse.json(task);
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('not found')) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to fetch task' }, { status: 500 });
  }
}

// PUT /api/tasks/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);

    const { id } = await params;
    const body = await request.json();
    
    const task = await taskService.updateTask(id, {
      title: body.title,
      description: body.description,
      type: body.type,
      priority: body.priority,
      status: body.status,
      assignedToId: body.assignedToId,
      dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
      estimatedHours: body.estimatedHours,
      actualHours: body.actualHours,
      tags: body.tags,
    });
    
    return NextResponse.json(task);
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('not found')) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to update task' }, { status: 500 });
  }
}

// DELETE /api/tasks/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);

    const { id } = await params;
    await taskService.deleteTask(id);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('not found')) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to delete task' }, { status: 500 });
  }
}

// PATCH /api/tasks/[id]
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);

    const { id } = await params;
    const body = await request.json();
    const { action, data } = body;

    let task;

    switch (action) {
      case 'updateStatus':
        task = await taskService.updateStatus(id, data.status);
        break;
      case 'assign':
        task = await taskService.assignTask(id, data.assignedToId, user.id);
        break;
      case 'complete':
        task = await taskService.completeTask(id, data?.actualHours);
        break;
      case 'reopen':
        task = await taskService.reopenTask(id);
        break;
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    return NextResponse.json(task);
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Failed to perform action', message: (error as Error).message }, { status: 500 });
  }
}
