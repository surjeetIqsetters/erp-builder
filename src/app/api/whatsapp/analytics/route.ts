/**
 * WhatsApp Analytics API
 * 
 * Provide analytics and metrics for WhatsApp communications
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth/cookies';

/**
 * GET /api/whatsapp/analytics
 * Get WhatsApp analytics and metrics
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    
    const searchParams = request.nextUrl.searchParams;
    const period = searchParams.get('period') || '7d';
    const projectId = searchParams.get('projectId');

    // Calculate date range
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case 'today':
        startDate = new Date(now.setHours(0, 0, 0, 0));
        break;
      case '7d':
        startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    }

    // Build base where clause
    const messageWhere: Record<string, unknown> = {
      createdAt: { gte: startDate },
    };
    
    const conversationWhere: Record<string, unknown> = {
      createdAt: { gte: startDate },
    };

    if (projectId) {
      messageWhere.lead = { projectId };
    }

    // Get message stats
    const [totalMessages, sentMessages, receivedMessages, deliveredMessages, readMessages] = await Promise.all([
      db.whatsAppMessage.count({ where: messageWhere }),
      db.whatsAppMessage.count({ where: { ...messageWhere, direction: 'OUTBOUND' } }),
      db.whatsAppMessage.count({ where: { ...messageWhere, direction: 'INBOUND' } }),
      db.whatsAppMessage.count({ where: { ...messageWhere, status: { in: ['DELIVERED', 'READ'] } } }),
      db.whatsAppMessage.count({ where: { ...messageWhere, status: 'READ' } }),
    ]);

    // Calculate rates
    const deliveryRate = sentMessages > 0 ? (deliveredMessages / sentMessages) * 100 : 0;
    const readRate = deliveredMessages > 0 ? (readMessages / deliveredMessages) * 100 : 0;
    
    // Response rate (inbound replies within 24h of outbound)
    const recentOutbound = await db.whatsAppMessage.findMany({
      where: { ...messageWhere, direction: 'OUTBOUND' },
      select: { conversationId: true, createdAt: true },
      take: 100,
      orderBy: { createdAt: 'desc' },
    });

    let responseCount = 0;
    for (const msg of recentOutbound) {
      const reply = await db.whatsAppMessage.findFirst({
        where: {
          conversationId: msg.conversationId,
          direction: 'INBOUND',
          createdAt: {
            gt: msg.createdAt,
            lt: new Date(msg.createdAt.getTime() + 24 * 60 * 60 * 1000),
          },
        },
      });
      if (reply) responseCount++;
    }
    const responseRate = recentOutbound.length > 0 ? (responseCount / recentOutbound.length) * 100 : 0;

    // Active conversations
    const activeConversations = await db.whatsAppConversation.count({
      where: {
        ...conversationWhere,
        status: 'ACTIVE',
        lastMessageAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      },
    });

    // Daily activity
    const dailyActivity: Array<{ date: string; sent: number; received: number }> = [];
    const dayCount = period === 'today' ? 1 : period === '7d' ? 7 : period === '30d' ? 30 : 90;
    
    for (let i = dayCount - 1; i >= 0; i--) {
      const dayStart = new Date();
      dayStart.setDate(dayStart.getDate() - i);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const [sent, received] = await Promise.all([
        db.whatsAppMessage.count({
          where: {
            direction: 'OUTBOUND',
            createdAt: { gte: dayStart, lte: dayEnd },
          },
        }),
        db.whatsAppMessage.count({
          where: {
            direction: 'INBOUND',
            createdAt: { gte: dayStart, lte: dayEnd },
          },
        }),
      ]);

      dailyActivity.push({
        date: dayStart.toISOString().split('T')[0],
        sent,
        received,
      });
    }

    // Template usage
    const templateUsage = await db.whatsAppMessage.groupBy({
      by: ['templateId'],
      where: { ...messageWhere, direction: 'OUTBOUND', templateId: { not: null } },
      _count: true,
    });

    const templateDetails = await Promise.all(
      templateUsage.slice(0, 10).map(async (tu) => {
        const template = await db.whatsAppTemplate.findUnique({
          where: { id: tu.templateId! },
          select: { name: true },
        });
        
        const delivered = await db.whatsAppMessage.count({
          where: {
            ...messageWhere,
            templateId: tu.templateId,
            status: { in: ['DELIVERED', 'READ'] },
          },
        });

        return {
          templateId: tu.templateId,
          templateName: template?.name || 'Unknown',
          usageCount: tu._count,
          deliveryRate: tu._count > 0 ? (delivered / tu._count) * 100 : 0,
        };
      })
    );

    // Conversation status breakdown
    const conversationStatus = await db.whatsAppConversation.groupBy({
      by: ['status'],
      _count: true,
    });

    return NextResponse.json({
      success: true,
      data: {
        period,
        stats: {
          activeConversations,
          messagesSent: sentMessages,
          messagesReceived: receivedMessages,
          deliveryRate,
          readRate,
          responseRate,
        },
        dailyActivity,
        templateUsage: templateDetails,
        conversationStatus: conversationStatus.map(cs => ({
          status: cs.status,
          count: cs._count,
        })),
      },
    });
  } catch (error) {
    console.error('WhatsApp Analytics GET Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch analytics' },
      { status: 500 }
    );
  }
}
