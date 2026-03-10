/**
 * ============================================
 * NOTIFICATIONS API ENDPOINT
 * ============================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { notificationService } from '@/services/notification.service';
import { AppError, ValidationError } from '@/lib/core/errors';

/**
 * GET /api/notifications
 * Get user notifications
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const unreadOnly = searchParams.get('unreadOnly') === 'true';

    if (!userId) {
      throw new ValidationError('User ID is required');
    }

    const result = await notificationService.getUserNotifications(userId, page, limit, unreadOnly);

    return NextResponse.json({
      success: true,
      data: result.data,
      pagination: {
        page,
        limit,
        total: result.total,
      },
      unread: result.unread,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(error.toJSON(), { status: error.httpStatus });
    }
    
    return NextResponse.json(
      { success: false, error: { message: 'Internal server error' } },
      { status: 500 }
    );
  }
}

/**
 * POST /api/notifications
 * Send notification
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const {
      userId,
      recipientEmail,
      recipientPhone,
      recipientName,
      channels,
      templateId,
      subject,
      title,
      message,
      data,
      priority,
      scheduledAt,
      referenceType,
      referenceId,
    } = body;

    if (!channels || !Array.isArray(channels) || channels.length === 0) {
      throw new ValidationError('At least one channel is required');
    }

    if (!message && !templateId) {
      throw new ValidationError('Message or template ID is required');
    }

    const results = await notificationService.sendNotification({
      userId,
      recipientEmail,
      recipientPhone,
      recipientName,
      channels,
      templateId,
      subject,
      title,
      message,
      data,
      priority,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
      referenceType,
      referenceId,
    });

    return NextResponse.json({
      success: true,
      data: results,
      message: 'Notification sent successfully',
    }, { status: 201 });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(error.toJSON(), { status: error.httpStatus });
    }
    
    return NextResponse.json(
      { success: false, error: { message: 'Internal server error' } },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/notifications
 * Mark notification as read
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { notificationId } = body;

    if (!notificationId) {
      throw new ValidationError('Notification ID is required');
    }

    await notificationService.markAsRead(notificationId);

    return NextResponse.json({
      success: true,
      message: 'Notification marked as read',
    });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(error.toJSON(), { status: error.httpStatus });
    }
    
    return NextResponse.json(
      { success: false, error: { message: 'Internal server error' } },
      { status: 500 }
    );
  }
}
