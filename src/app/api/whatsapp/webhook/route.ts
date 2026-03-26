/**
 * WhatsApp Webhook Handler
 * 
 * Handles incoming webhooks from WhatsApp Business API
 * - Incoming messages
 * - Status updates (sent, delivered, read)
 * - Opt-outs
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// WhatsApp verification token (should be in env vars in production)
const WHATSAPP_VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'erp-verify-token-2024';

/**
 * GET /api/whatsapp/webhook
 * Verify webhook subscription (called by WhatsApp during setup)
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const mode = searchParams.get('hub.mode');
    const token = searchParams.get('hub.verify_token');
    const challenge = searchParams.get('hub.challenge');

    // Verify the webhook
    if (mode === 'subscribe' && token === WHATSAPP_VERIFY_TOKEN) {
      console.log('WhatsApp webhook verified successfully');
      return new Response(challenge, { status: 200 });
    }

    return NextResponse.json(
      { error: 'Verification failed' },
      { status: 403 }
    );
  } catch (error) {
    console.error('WhatsApp Webhook Verification Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/whatsapp/webhook
 * Handle incoming WhatsApp events
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Verify signature (in production)
    // const signature = request.headers.get('x-hub-signature-256');
    // if (!verifySignature(body, signature)) {
    //   return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    // }

    const { object, entry } = body;

    if (object !== 'whatsapp_business_account') {
      return NextResponse.json({ success: true, message: 'Ignored' });
    }

    // Process each entry
    for (const entryItem of entry) {
      for (const change of entryItem.changes) {
        const { value, field } = change;

        if (field === 'messages') {
          // Handle incoming messages
          if (value.messages) {
            for (const message of value.messages) {
              await handleIncomingMessage(message, value.metadata);
            }
          }

          // Handle status updates
          if (value.statuses) {
            for (const status of value.statuses) {
              await handleStatusUpdate(status);
            }
          }
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('WhatsApp Webhook Processing Error:', error);
    // Return 200 to prevent WhatsApp from retrying
    return NextResponse.json({ success: true });
  }
}

/**
 * Handle incoming message from WhatsApp
 */
async function handleIncomingMessage(message: any, metadata: any) {
  const phone = message.from;
  const messageId = message.id;
  const timestamp = new Date(parseInt(message.timestamp) * 1000);

  // Extract message content
  let content = '';
  let messageType = 'TEXT';

  if (message.type === 'text') {
    content = message.text.body;
  } else if (message.type === 'image') {
    content = message.image.caption || '[Image]';
    messageType = 'IMAGE';
  } else if (message.type === 'document') {
    content = message.document.filename || '[Document]';
    messageType = 'DOCUMENT';
  } else if (message.type === 'template') {
    content = '[Template Response]';
    messageType = 'TEMPLATE';
  }

  // Check for opt-out keywords
  const optOutKeywords = ['STOP', 'UNSUBSCRIBE', 'OPT OUT', 'QUIT', 'CANCEL'];
  if (optOutKeywords.some(keyword => content.toUpperCase().includes(keyword))) {
    await handleOptOut(phone);
    return;
  }

  // Find or create conversation
  let conversation = await db.whatsAppConversation.findFirst({
    where: { phone },
  });

  if (!conversation) {
    // Try to link to existing lead or customer
    const lead = await db.lead.findFirst({
      where: { phone: { contains: phone.slice(-10) } },
    });

    const customer = await db.customer.findFirst({
      where: { phone: { contains: phone.slice(-10) } },
    });

    conversation = await db.whatsAppConversation.create({
      data: {
        conversationId: `WAC${Date.now().toString(36)}`,
        phone,
        name: lead?.name || customer?.name || phone,
        leadId: lead?.id,
        customerId: customer?.id,
        status: 'ACTIVE',
      },
    });
  }

  // Save message
  await db.whatsAppMessage.create({
    data: {
      messageId: `WAM${Date.now().toString(36)}`,
      conversationId: conversation.conversationId,
      recipientPhone: phone,
      recipientName: conversation.name,
      leadId: conversation.leadId,
      customerId: conversation.customerId,
      direction: 'INBOUND',
      messageType,
      content: JSON.stringify({ text: content }),
      status: 'RECEIVED',
      metaMessageId: messageId,
      receivedAt: timestamp,
    },
  });

  // Update conversation
  await db.whatsAppConversation.update({
    where: { id: conversation.id },
    data: {
      lastMessageAt: timestamp,
      lastMessagePreview: content.substring(0, 100),
    },
  });

  // Create activity for linked lead
  if (conversation.leadId) {
    await db.leadActivity.create({
      data: {
        leadId: conversation.leadId,
        type: 'WHATSAPP',
        subject: 'WhatsApp message received',
        description: content.substring(0, 500),
        performedById: 'system',
      },
    });
  }

  console.log(`Inbound WhatsApp message processed: ${phone}`);
}

/**
 * Handle status updates from WhatsApp
 */
async function handleStatusUpdate(status: any) {
  const messageId = status.id;
  const statusType = status.status; // sent, delivered, read, failed
  const timestamp = new Date(parseInt(status.timestamp) * 1000);

  // Find message by meta message ID
  const message = await db.whatsAppMessage.findFirst({
    where: { metaMessageId: messageId },
  });

  if (!message) {
    console.log(`Message not found for status update: ${messageId}`);
    return;
  }

  // Update message status
  const updateData: any = {
    status: statusType.toUpperCase(),
  };

  if (statusType === 'sent') {
    updateData.sentAt = timestamp;
  } else if (statusType === 'delivered') {
    updateData.deliveredAt = timestamp;
  } else if (statusType === 'read') {
    updateData.readAt = timestamp;
  }

  await db.whatsAppMessage.update({
    where: { id: message.id },
    data: updateData,
  });

  // Handle failed messages
  if (statusType === 'failed' && status.errors) {
    await db.whatsAppMessage.update({
      where: { id: message.id },
      data: {
        failureReason: JSON.stringify(status.errors),
      },
    });
  }

  console.log(`Message status updated: ${messageId} -> ${statusType}`);
}

/**
 * Handle opt-out request
 */
async function handleOptOut(phone: string) {
  // Add to opt-out list
  await db.whatsAppOptOut.upsert({
    where: { phone },
    create: {
      phone,
      optedOutAt: new Date(),
    },
    update: {
      optedOutAt: new Date(),
    },
  });

  // Update conversation status
  await db.whatsAppConversation.updateMany({
    where: { phone },
    data: { status: 'OPTED_OUT' },
  });

  console.log(`Phone opted out: ${phone}`);
}
