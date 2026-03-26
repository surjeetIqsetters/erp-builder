/**
 * ============================================
 * SUPPORT TICKET COMMENTS API
 * ============================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth/cookies';

// GET /api/support-tickets/[id]/comments - Get comments for a ticket
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const includeInternal = searchParams.get('includeInternal') !== 'false';

    // Check if ticket exists
    const ticket = await db.supportTicket.findUnique({
      where: { id },
    });

    if (!ticket) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Ticket not found' } },
        { status: 404 }
      );
    }

    // Build where clause
    const where: Record<string, unknown> = { taskId: id };
    
    // Non-support users can't see internal comments
    const isSupportUser = ['SUPPORT_EXECUTIVE', 'SUPPORT_LEAD', 'SUPER_ADMIN', 'ADMIN'].includes(
      user.roleCode || ''
    );
    
    if (!includeInternal || !isSupportUser) {
      where.isInternal = false;
    }

    const [comments, total] = await Promise.all([
      db.taskComment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.taskComment.count({ where }),
    ]);

    // Get user info for each comment
    const userIds = [...new Set(comments.map(c => c.userId))];
    const users = await db.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, avatar: true },
    });
    const userMap = new Map(users.map(u => [u.id, u]));

    const commentsWithUsers = comments.map(comment => ({
      id: comment.id,
      ticketId: comment.taskId,
      author: {
        id: comment.userId,
        name: userMap.get(comment.userId)?.name || 'Unknown',
        avatar: userMap.get(comment.userId)?.avatar,
        role: isSupportUser ? 'Support' : 'Customer',
      },
      content: comment.content,
      isInternal: comment.isInternal,
      attachments: [], // Would need attachment model
      createdAt: comment.createdAt.toISOString(),
      editedAt: comment.updatedAt?.toISOString(),
    }));

    return NextResponse.json({
      success: true,
      data: commentsWithUsers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } },
        { status: 401 }
      );
    }
    console.error('Error fetching ticket comments:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch comments' } },
      { status: 500 }
    );
  }
}

// POST /api/support-tickets/[id]/comments - Add comment to ticket
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { id } = await params;
    const body = await request.json();
    const { content, isInternal = false } = body;

    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Content is required' } },
        { status: 400 }
      );
    }

    // Check if ticket exists
    const ticket = await db.supportTicket.findUnique({
      where: { id },
    });

    if (!ticket) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Ticket not found' } },
        { status: 404 }
      );
    }

    // Only support users can add internal comments
    const isSupportUser = ['SUPPORT_EXECUTIVE', 'SUPPORT_LEAD', 'SUPER_ADMIN', 'ADMIN'].includes(
      user.roleCode || ''
    );
    
    if (isInternal && !isSupportUser) {
      return NextResponse.json(
        { success: false, error: { code: 'FORBIDDEN', message: 'Only support staff can add internal notes' } },
        { status: 403 }
      );
    }

    const comment = await db.taskComment.create({
      data: {
        taskId: id,
        userId: user.id,
        content: content.trim(),
        isInternal: isInternal && isSupportUser,
      },
    });

    // Update ticket's updatedAt
    await db.supportTicket.update({
      where: { id },
      data: { updatedAt: new Date() },
    });

    // Get user info
    const commentUser = await db.user.findUnique({
      where: { id: user.id },
      select: { id: true, name: true, avatar: true },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: comment.id,
        ticketId: comment.taskId,
        author: {
          id: user.id,
          name: commentUser?.name || 'Unknown',
          avatar: commentUser?.avatar,
          role: isSupportUser ? 'Support' : 'Customer',
        },
        content: comment.content,
        isInternal: comment.isInternal,
        attachments: [],
        createdAt: comment.createdAt.toISOString(),
      },
      message: 'Comment added successfully',
    }, { status: 201 });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } },
        { status: 401 }
      );
    }
    console.error('Error creating comment:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to create comment' } },
      { status: 500 }
    );
  }
}

// PUT /api/support-tickets/[id]/comments/[commentId] - Update comment
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { id, commentId } = await params;
    const body = await request.json();
    const { content } = body;

    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Content is required' } },
        { status: 400 }
      );
    }

    // Check if comment exists and belongs to user
    const existingComment = await db.taskComment.findFirst({
      where: { id: commentId, taskId: id },
    });

    if (!existingComment) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Comment not found' } },
        { status: 404 }
      );
    }

    // Only author can edit (within 15 minutes)
    if (existingComment.userId !== user.id) {
      return NextResponse.json(
        { success: false, error: { code: 'FORBIDDEN', message: 'You can only edit your own comments' } },
        { status: 403 }
      );
    }

    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
    if (existingComment.createdAt < fifteenMinutesAgo) {
      return NextResponse.json(
        { success: false, error: { code: 'FORBIDDEN', message: 'Comments can only be edited within 15 minutes' } },
        { status: 403 }
      );
    }

    const comment = await db.taskComment.update({
      where: { id: commentId },
      data: { content: content.trim() },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: comment.id,
        content: comment.content,
        updatedAt: comment.updatedAt?.toISOString(),
      },
      message: 'Comment updated successfully',
    });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } },
        { status: 401 }
      );
    }
    console.error('Error updating comment:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to update comment' } },
      { status: 500 }
    );
  }
}

// DELETE /api/support-tickets/[id]/comments/[commentId] - Delete comment
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { id, commentId } = await params;

    // Check if comment exists
    const existingComment = await db.taskComment.findFirst({
      where: { id: commentId, taskId: id },
    });

    if (!existingComment) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Comment not found' } },
        { status: 404 }
      );
    }

    // Only author or admin can delete
    const isAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(user.roleCode || '');
    if (existingComment.userId !== user.id && !isAdmin) {
      return NextResponse.json(
        { success: false, error: { code: 'FORBIDDEN', message: 'You can only delete your own comments' } },
        { status: 403 }
      );
    }

    await db.taskComment.delete({
      where: { id: commentId },
    });

    return NextResponse.json({
      success: true,
      message: 'Comment deleted successfully',
    });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } },
        { status: 401 }
      );
    }
    console.error('Error deleting comment:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to delete comment' } },
      { status: 500 }
    );
  }
}
