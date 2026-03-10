/**
 * Gantt Chart API
 * 
 * Manage project timeline tasks, dependencies, and milestones
 * Supports drag-and-drop scheduling, critical path calculation
 * 
 * Architecture:
 * - Problem: Project managers need visual timeline of construction phases
 * - Users: Project Managers, Construction Managers
 * - Data: GanttTask, GanttDependency, GanttMilestone, GanttResource
 * - Performance: Virtual scrolling, efficient dependency calculation
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth, optionalAuth } from '@/lib/auth/cookies';

/**
 * GET /api/gantt/tasks
 * Get all tasks for a project
 */
export async function GET(request: NextRequest) {
  try {
    await optionalAuth();
    
    const searchParams = request.nextUrl.searchParams;
    const projectId = searchParams.get('projectId');
    const towerId = searchParams.get('towerId');
    const taskId = searchParams.get('taskId');
    const status = searchParams.get('status');
    const includeDependencies = searchParams.get('includeDependencies') === 'true';
    const includeResources = searchParams.get('includeResources') === 'true';

    // Get single task
    if (taskId) {
      const task = await db.ganttTask.findFirst({
        where: { id: taskId },
        include: {
          dependencies: includeDependencies
            ? {
                include: {
                  predecessor: true,
                },
              }
            : false,
          resources: includeResources,
        },
      });

      if (!task) {
        return NextResponse.json(
          { success: false, error: 'Task not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, data: task });
    }

    if (!projectId) {
      return NextResponse.json(
        { success: false, error: 'Project ID is required' },
        { status: 400 }
      );
    }

    const where: Record<string, unknown> = { projectId };
    if (towerId) where.towerId = towerId;
    if (status) where.status = status;

    // Get all tasks for project
    const tasks = await db.ganttTask.findMany({
      where,
      orderBy: [
        { order: 'asc' },
        { plannedStartDate: 'asc' },
      ],
      include: {
        resources: includeResources,
      },
    });

    // Get dependencies if requested
    let dependencies: unknown[] = [];
    if (includeDependencies) {
      dependencies = await db.ganttDependency.findMany({
        where: {
          predecessor: { projectId },
        },
        include: {
          predecessor: { select: { id: true, name: true } },
          successor: { select: { id: true, name: true } },
        },
      });
    }

    // Calculate project statistics
    const stats = {
      totalTasks: tasks.length,
      completedTasks: tasks.filter(t => t.status === 'COMPLETED').length,
      inProgressTasks: tasks.filter(t => t.status === 'IN_PROGRESS').length,
      notStartedTasks: tasks.filter(t => t.status === 'NOT_STARTED').length,
      onHoldTasks: tasks.filter(t => t.status === 'ON_HOLD').length,
      overallProgress: 0,
      totalDelayDays: tasks.reduce((sum, t) => sum + (t.delayDays || 0), 0),
      totalBudgetedCost: tasks.reduce((sum, t) => sum + (t.budgetedCost || 0), 0),
      totalActualCost: tasks.reduce((sum, t) => sum + (t.actualCost || 0), 0),
    };

    // Calculate overall progress
    if (tasks.length > 0) {
      const totalProgress = tasks.reduce((sum, t) => sum + (t.progress || 0), 0);
      stats.overallProgress = Math.round(totalProgress / tasks.length);
    }

    // Get project dates
    const projectStart = tasks.length > 0
      ? tasks.reduce((min, t) => 
          t.plannedStartDate < min ? t.plannedStartDate : min, 
          tasks[0].plannedStartDate)
      : null;
    const projectEnd = tasks.length > 0
      ? tasks.reduce((max, t) => 
          t.plannedEndDate > max ? t.plannedEndDate : max, 
          tasks[0].plannedEndDate)
      : null;

    return NextResponse.json({
      success: true,
      data: {
        tasks,
        dependencies,
        stats,
        projectDates: {
          start: projectStart,
          end: projectEnd,
        },
      },
    });
  } catch (error) {
    console.error('Gantt Tasks GET Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch tasks' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/gantt/tasks
 * Create a new task
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();

    const {
      projectId,
      towerId,
      name,
      description,
      type = 'TASK',
      parentId,
      order = 0,
      plannedStartDate,
      plannedEndDate,
      durationDays,
      durationType = 'WORKING',
      assignedToId,
      budgetedCost,
      color,
      constructionPhaseId,
    } = body;

    // Validation
    if (!projectId || !name || !plannedStartDate || !plannedEndDate) {
      return NextResponse.json(
        { success: false, error: 'Project, name, and dates are required' },
        { status: 400 }
      );
    }

    // Calculate duration if not provided
    const startDate = new Date(plannedStartDate);
    const endDate = new Date(plannedEndDate);
    const calculatedDuration = durationDays || 
      Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    const task = await db.ganttTask.create({
      data: {
        projectId,
        towerId,
        name,
        description,
        type,
        parentId,
        order,
        plannedStartDate: startDate,
        plannedEndDate: endDate,
        durationDays: calculatedDuration,
        durationType,
        assignedToId,
        budgetedCost,
        color,
        constructionPhaseId,
        status: 'NOT_STARTED',
        progress: 0,
      },
    });

    // Create audit log
    await db.auditLog.create({
      data: {
        userId: user.id,
        action: 'gantt_task.created',
        module: 'gantt',
        entityType: 'GanttTask',
        entityId: task.id,
        newValue: JSON.stringify(task),
      },
    });

    return NextResponse.json({
      success: true,
      data: task,
    });
  } catch (error) {
    console.error('Gantt Task Create Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create task' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/gantt/tasks
 * Update a task (for drag-and-drop, progress update, etc.)
 */
export async function PUT(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();

    const {
      taskId,
      name,
      description,
      plannedStartDate,
      plannedEndDate,
      actualStartDate,
      actualEndDate,
      progress,
      status,
      assignedToId,
      budgetedCost,
      actualCost,
      delayDays,
      delayReason,
      color,
      order,
    } = body;

    if (!taskId) {
      return NextResponse.json(
        { success: false, error: 'Task ID is required' },
        { status: 400 }
      );
    }

    // Get existing task
    const existingTask = await db.ganttTask.findUnique({
      where: { id: taskId },
    });

    if (!existingTask) {
      return NextResponse.json(
        { success: false, error: 'Task not found' },
        { status: 404 }
      );
    }

    // Build update data
    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (plannedStartDate) updateData.plannedStartDate = new Date(plannedStartDate);
    if (plannedEndDate) updateData.plannedEndDate = new Date(plannedEndDate);
    if (actualStartDate !== undefined) updateData.actualStartDate = actualStartDate ? new Date(actualStartDate) : null;
    if (actualEndDate !== undefined) updateData.actualEndDate = actualEndDate ? new Date(actualEndDate) : null;
    if (progress !== undefined) updateData.progress = progress;
    if (status) updateData.status = status;
    if (assignedToId !== undefined) updateData.assignedToId = assignedToId;
    if (budgetedCost !== undefined) updateData.budgetedCost = budgetedCost;
    if (actualCost !== undefined) updateData.actualCost = actualCost;
    if (delayDays !== undefined) updateData.delayDays = delayDays;
    if (delayReason !== undefined) updateData.delayReason = delayReason;
    if (color !== undefined) updateData.color = color;
    if (order !== undefined) updateData.order = order;

    // Auto-calculate duration when dates change
    if (plannedStartDate || plannedEndDate) {
      const start = plannedStartDate ? new Date(plannedStartDate) : existingTask.plannedStartDate;
      const end = plannedEndDate ? new Date(plannedEndDate) : existingTask.plannedEndDate;
      updateData.durationDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    }

    // Auto-set actual dates based on status
    if (status === 'IN_PROGRESS' && !existingTask.actualStartDate) {
      updateData.actualStartDate = new Date();
    }
    if (status === 'COMPLETED') {
      updateData.actualEndDate = new Date();
      updateData.progress = 100;
    }

    const updatedTask = await db.ganttTask.update({
      where: { id: taskId },
      data: updateData,
    });

    // Create audit log
    await db.auditLog.create({
      data: {
        userId: user.id,
        action: 'gantt_task.updated',
        module: 'gantt',
        entityType: 'GanttTask',
        entityId: taskId,
        oldValue: JSON.stringify(existingTask),
        newValue: JSON.stringify(updatedTask),
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedTask,
    });
  } catch (error) {
    console.error('Gantt Task Update Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update task' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/gantt/tasks
 * Delete a task
 */
export async function DELETE(request: NextRequest) {
  try {
    const user = await requireAuth();
    const searchParams = request.nextUrl.searchParams;
    const taskId = searchParams.get('taskId');

    if (!taskId) {
      return NextResponse.json(
        { success: false, error: 'Task ID is required' },
        { status: 400 }
      );
    }

    // Check for dependencies
    const dependencies = await db.ganttDependency.count({
      where: {
        OR: [
          { predecessorId: taskId },
          { successorId: taskId },
        ],
      },
    });

    if (dependencies > 0) {
      // Delete dependencies first
      await db.ganttDependency.deleteMany({
        where: {
          OR: [
            { predecessorId: taskId },
            { successorId: taskId },
          ],
        },
      });
    }

    // Delete resources
    await db.ganttResource.deleteMany({
      where: { taskId },
    });

    // Delete task
    await db.ganttTask.delete({
      where: { id: taskId },
    });

    // Create audit log
    await db.auditLog.create({
      data: {
        userId: user.id,
        action: 'gantt_task.deleted',
        module: 'gantt',
        entityType: 'GanttTask',
        entityId: taskId,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Task deleted successfully',
    });
  } catch (error) {
    console.error('Gantt Task Delete Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete task' },
      { status: 500 }
    );
  }
}
