/**
 * ============================================
 * TASKS API
 * ============================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { taskService, CreateTaskInput, TaskQueryInput } from '@/services/task.service';
import { optionalAuth, requireAuth } from '@/lib/auth/cookies';

// GET /api/tasks
export async function GET(request: NextRequest) {
  try {
    const user = await optionalAuth(request);

    const searchParams = request.nextUrl.searchParams;
    
    const query: TaskQueryInput = {
      page: parseInt(searchParams.get('page') || '1'),
      limit: parseInt(searchParams.get('limit') || '20'),
      sortBy: searchParams.get('sortBy') || 'createdAt',
      sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc') || 'desc',
      type: searchParams.get('type')?.split(','),
      priority: searchParams.get('priority')?.split(','),
      status: searchParams.get('status')?.split(','),
      assignedToId: searchParams.get('assignedToId')?.split(','),
      projectId: searchParams.get('projectId') || undefined,
      bookingId: searchParams.get('bookingId') || undefined,
      leadId: searchParams.get('leadId') || undefined,
      customerId: searchParams.get('customerId') || undefined,
      isOverdue: searchParams.get('isOverdue') === 'true' ? true : undefined,
      search: searchParams.get('search') || undefined,
    };

    const result = await taskService.getTasks(query);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch tasks' }, { status: 500 });
  }
}

// POST /api/tasks
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const body = await request.json();
    
    const input: CreateTaskInput = {
      title: body.title,
      description: body.description,
      type: body.type,
      priority: body.priority || 'MEDIUM',
      status: body.status,
      assignedToId: body.assignedToId,
      assignedById: user.id,
      projectId: body.projectId,
      bookingId: body.bookingId,
      leadId: body.leadId,
      customerId: body.customerId,
      dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
      startDate: body.startDate ? new Date(body.startDate) : undefined,
      estimatedHours: body.estimatedHours,
      tags: body.tags,
      metadata: body.metadata,
    };

    const task = await taskService.createTask(input, user.id);
    return NextResponse.json(task, { status: 201 });
  } catch (error) {
    if ((error as Error).message?.includes('validation')) {
      return NextResponse.json({ error: 'Validation failed', message: (error as Error).message }, { status: 400 });
    }
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Failed to create task' }, { status: 500 });
  }
}

// PUT /api/tasks - Bulk update
export async function PUT(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const body = await request.json();
    const { ids, action, data } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'Task IDs required' }, { status: 400 });
    }

    let result: number;

    switch (action) {
      case 'assign':
        result = await taskService.bulkAssign(ids, data.assignedToId);
        break;
      case 'updateStatus':
        result = await taskService.bulkUpdateStatus(ids, data.status);
        break;
      case 'updatePriority':
        result = await taskService.bulkUpdatePriority(ids, data.priority);
        break;
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    return NextResponse.json({ success: true, count: result });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Failed to perform bulk operation' }, { status: 500 });
  }
}
