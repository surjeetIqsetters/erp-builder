/**
 * WhatsApp Conversations API
 * 
 * Manage conversations and retrieve conversation history
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth/cookies';

/**
 * GET /api/whatsapp/conversations
 * List all conversations with filters
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    
    const searchParams = request.nextUrl.searchParams;
    const conversationId = searchParams.get('conversationId');
    const phone = searchParams.get('phone');
    const leadId = searchParams.get('leadId');
    const customerId = searchParams.get('customerId');
    const assignedToId = searchParams.get('assignedToId');
    const status = searchParams.get('status');
    const includeMessages = searchParams.get('includeMessages') === 'true';
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Get single conversation with messages
    if (conversationId) {
      const conversation = await db.whatsAppConversation.findFirst({
        where: {
          OR: [
            { conversationId },
            { id: conversationId },
          ],
        },
      });

      if (!conversation) {
        return NextResponse.json(
          { success: false, error: 'Conversation not found' },
          { status: 404 }
        );
      }

      let messages: unknown[] = [];
      if (includeMessages) {
        messages = await db.whatsAppMessage.findMany({
          where: { conversationId: conversation.conversationId },
          orderBy: { createdAt: 'asc' },
          take: 100,
        });
      }

      return NextResponse.json({
        success: true,
        data: {
          conversation,
          messages,
        },
      });
    }

    // Build query
    const where: Record<string, unknown> = {};
    if (phone) where.phone = { contains: phone };
    if (leadId) where.leadId = leadId;
    if (customerId) where.customerId = customerId;
    if (assignedToId) where.assignedToId = assignedToId;
    if (status) where.status = status;

    const [conversations, total] = await Promise.all([
      db.whatsAppConversation.findMany({
        where,
        orderBy: { lastMessageAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      db.whatsAppConversation.count({ where }),
    ]);

    // Get unread counts
    const unreadCounts = await db.whatsAppMessage.groupBy({
      by: ['conversationId'],
      where: {
        direction: 'INBOUND',
        status: { not: 'READ' },
      },
      _count: true,
    });

    const unreadMap = new Map(
      unreadCounts.map(u => [u.conversationId, u._count])
    );

    const conversationsWithUnread = conversations.map(c => ({
      ...c,
      unreadCount: unreadMap.get(c.conversationId) || 0,
    }));

    return NextResponse.json({
      success: true,
      data: {
        conversations: conversationsWithUnread,
        total,
      },
    });
  } catch (error) {
    console.error('Conversations GET Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch conversations' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/whatsapp/conversations
 * Update conversation (assign, close, etc.)
 */
export async function PUT(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();

    const { conversationId, assignedToId, status, notes } = body;

    if (!conversationId) {
      return NextResponse.json(
        { success: false, error: 'Conversation ID is required' },
        { status: 400 }
      );
    }

    const updateData: Record<string, unknown> = {};
    if (assignedToId !== undefined) updateData.assignedToId = assignedToId;
    if (status) updateData.status = status;

    const conversation = await db.whatsAppConversation.update({
      where: { conversationId },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      data: conversation,
    });
  } catch (error) {
    console.error('Conversation Update Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update conversation' },
      { status: 500 }
    );
  }
}
