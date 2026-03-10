/**
 * WhatsApp Integration API
 * 
 * Send messages, manage conversations, and track communications
 * Integrates with WhatsApp Business API
 * 
 * Architecture:
 * - Problem: Sales team spends 40% time on manual follow-ups
 * - Users: Sales Executives, Telecallers, Marketing Team
 * - Data: WhatsAppMessage, WhatsAppConversation, WhatsAppTemplate, WhatsAppCampaign
 * - Performance: Message queuing, batch sending, rate limiting
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth, optionalAuth } from '@/lib/auth/cookies';

// Generate unique IDs
function generateMessageId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 6);
  return `WAM${timestamp}${random}`.toUpperCase();
}

function generateConversationId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 6);
  return `WAC${timestamp}${random}`.toUpperCase();
}

/**
 * POST /api/whatsapp/send
 * Send a WhatsApp message
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();

    const {
      recipientPhone,
      recipientName,
      message,
      messageType = 'TEXT',
      templateId,
      templateVariables,
      mediaUrl,
      mediaType,
      leadId,
      customerId,
      bookingId,
      isAutomated = false,
      automationRule,
    } = body;

    // Validation
    if (!recipientPhone) {
      return NextResponse.json(
        { success: false, error: 'Recipient phone is required' },
        { status: 400 }
      );
    }

    // Clean phone number (remove spaces, dashes, etc.)
    const cleanPhone = recipientPhone.replace(/[\s\-\(\)]/g, '');

    // Find or create conversation
    let conversation = await db.whatsAppConversation.findFirst({
      where: { phone: cleanPhone },
    });

    if (!conversation) {
      conversation = await db.whatsAppConversation.create({
        data: {
          conversationId: generateConversationId(),
          phone: cleanPhone,
          name: recipientName,
          leadId,
          customerId,
          assignedToId: user.id,
          status: 'ACTIVE',
        },
      });
    }

    // Get template if specified
    let template: { id: string; body: string; variables: string | null } | null = null;
    if (templateId) {
      template = await db.whatsAppTemplate.findFirst({
        where: { 
          OR: [
            { templateId },
            { id: templateId },
          ],
          status: 'APPROVED',
        },
      });

      if (!template) {
        return NextResponse.json(
          { success: false, error: 'Template not found or not approved' },
          { status: 400 }
        );
      }
    }

    // Prepare message content
    let finalMessage = message;
    if (template && templateVariables) {
      finalMessage = template.body;
      // Replace variables in template
      Object.entries(templateVariables).forEach(([key, value]) => {
        finalMessage = finalMessage.replace(new RegExp(`{{${key}}}`, 'g'), String(value));
      });
    }

    const messageId = generateMessageId();

    // In production, this would call the WhatsApp Business API
    // For demo, we simulate a successful send
    const metaMessageId = `wamid.HBgM${Date.now()}`;

    // Create message record
    const messageRecord = await db.whatsAppMessage.create({
      data: {
        messageId,
        conversationId: conversation.conversationId,
        recipientPhone: cleanPhone,
        recipientName: recipientName || conversation.name,
        leadId: leadId || conversation.leadId,
        customerId: customerId || conversation.customerId,
        bookingId,
        senderId: user.id,
        senderType: 'USER',
        direction: 'OUTBOUND',
        messageType,
        templateId: template?.id,
        content: JSON.stringify({
          text: finalMessage,
          media: mediaUrl,
        }),
        mediaUrl,
        mediaType,
        status: 'SENT',
        metaMessageId,
        sentAt: new Date(),
        isAutomated,
        automationRule,
      },
    });

    // Update template usage count
    if (template) {
      await db.whatsAppTemplate.update({
        where: { id: template.id },
        data: { usageCount: { increment: 1 } },
      });
    }

    // Update conversation
    await db.whatsAppConversation.update({
      where: { id: conversation.id },
      data: {
        lastMessageAt: new Date(),
        lastMessagePreview: finalMessage?.substring(0, 100),
      },
    });

    // Create activity if linked to lead
    if (leadId) {
      await db.leadActivity.create({
        data: {
          leadId,
          type: 'WHATSAPP',
          subject: `WhatsApp message sent`,
          description: finalMessage?.substring(0, 500),
          performedById: user.id,
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        message: messageRecord,
        conversation,
        preview: finalMessage?.substring(0, 200),
      },
    });
  } catch (error) {
    console.error('WhatsApp Send Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send message' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/whatsapp/send
 * Get message sending status and logs
 */
export async function GET(request: NextRequest) {
  try {
    await optionalAuth();
    
    const searchParams = request.nextUrl.searchParams;
    const messageId = searchParams.get('messageId');
    const phone = searchParams.get('phone');
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '50');

    if (messageId) {
      const message = await db.whatsAppMessage.findFirst({
        where: { messageId },
      });
      return NextResponse.json({ success: true, data: message });
    }

    const where: Record<string, unknown> = {};
    if (phone) where.recipientPhone = phone;
    if (status) where.status = status;

    const messages = await db.whatsAppMessage.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return NextResponse.json({
      success: true,
      data: messages,
    });
  } catch (error) {
    console.error('WhatsApp GET Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch messages' },
      { status: 500 }
    );
  }
}
