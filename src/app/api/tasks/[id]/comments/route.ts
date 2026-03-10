/**
 * ============================================
 * TASK COMMENTS API
 * ============================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth/cookies';

// GET /api/tasks/[id]/comments - Get comments for a task
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);

    const { id } = await params;

    // Check if task exists
    const task = await db.task.findUnique({
      where: { id },
    });

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    const comments = await db.taskComment.findMany({
      where: { taskId: id },
      orderBy: { createdAt: 'desc' },
    });

    // Get user info for each comment
    const userIds = [...new Set(comments.map(c => c.userId))];
    const users = await db.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, avatar: true },
    });
    const userMap = new Map(users.map(u => [u.id, u]));
    const commentsWithUsers = comments.map(comment => ({
      ...comment,
      user: userMap.get(comment.userId) || { id: comment.userId, name: 'Unknown', avatar: null },
    }));

    return NextResponse.json(commentsWithUsers);
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Error fetching comments:', error);
    return NextResponse.json({ error: 'Failed to fetch comments' }, { status: 500 });
  }
}

// POST /api/tasks/[id]/comments - Add comment to task
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);

    const { id } = await params;
    const body = await request.json();
    const { content } = body;

    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }
    // Check if task exists
    const task = await db.task.findUnique({
      where: { id },
    });

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }
    const comment = await db.taskComment.create({
      data: {
        taskId: id,
        userId: user.id,
        content: content.trim(),
      },
    });
    // Get user info
    const commentUser = await db.user.findUnique({
      where: { id: user.id },
      select: { id: true, name: true, avatar: true },
    });
    return NextResponse.json({
      ...comment,
      user: commentUser || { id: user.id, name: 'Unknown', avatar: null },
    }, { status: 201 });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Error creating comment:', error);
    return NextResponse.json({ error: 'Failed to create comment' }, { status: 500 });
  }
}
