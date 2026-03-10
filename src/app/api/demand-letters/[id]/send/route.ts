import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/demand-letters/[id]/send - Send demand letter via specified channel
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const channel = body.channel || 'EMAIL';

    const letter = await db.demandLetter.findUnique({
      where: { id },
    });

    if (!letter) {
      return NextResponse.json(
        { success: false, error: 'Demand letter not found' },
        { status: 404 }
      );
    }

    // Get customer info for sending
    let customer = null;
    if (letter.customerId) {
      customer = await db.user.findUnique({
        where: { id: letter.customerId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      });
    }

    // In a real implementation, this would integrate with email/SMS/WhatsApp services
    // For now, we'll simulate the sending and log it
    let sendResult = {
      success: true,
      channel,
      recipient: '',
      messageId: `MSG-${Date.now()}`,
    };

    switch (channel) {
      case 'EMAIL':
        if (customer?.email) {
          sendResult.recipient = customer.email;
          // Simulate email sending
          console.log(`[DEMAND LETTER] Sending email to ${customer.email}`);
          console.log(`Subject: ${letter.subject}`);
          // In production: await sendEmail({ to: customer.email, subject: letter.subject, body: letter.content });
        } else {
          return NextResponse.json(
            { success: false, error: 'Customer email not available' },
            { status: 400 }
          );
        }
        break;

      case 'SMS':
        if (customer?.phone) {
          sendResult.recipient = customer.phone;
          // Simulate SMS sending (would need to truncate content for SMS)
          const smsContent = letter.content.substring(0, 160) + '...';
          console.log(`[DEMAND LETTER] Sending SMS to ${customer.phone}`);
          console.log(`Content: ${smsContent}`);
          // In production: await sendSMS({ to: customer.phone, message: smsContent });
        } else {
          return NextResponse.json(
            { success: false, error: 'Customer phone not available' },
            { status: 400 }
          );
        }
        break;

      case 'WHATSAPP':
        if (customer?.phone) {
          sendResult.recipient = customer.phone;
          // Simulate WhatsApp sending
          console.log(`[DEMAND LETTER] Sending WhatsApp to ${customer.phone}`);
          // In production: await sendWhatsApp({ to: customer.phone, message: letter.content });
        } else {
          return NextResponse.json(
            { success: false, error: 'Customer phone not available' },
            { status: 400 }
          );
        }
        break;

      case 'PRINT':
        // Mark for printing - in production this might add to a print queue
        sendResult.recipient = 'Print Queue';
        console.log(`[DEMAND LETTER] Added to print queue: ${letter.letterNumber}`);
        break;

      default:
        return NextResponse.json(
          { success: false, error: 'Invalid channel specified' },
          { status: 400 }
        );
    }

    // Update letter status
    const updatedLetter = await db.demandLetter.update({
      where: { id },
      data: {
        status: 'SENT',
        sentVia: channel,
        sentAt: new Date(),
      },
    });

    // Log the communication (could also create an EmailLog or SMSLog entry)
    // await db.notification.create({ ... });

    return NextResponse.json({
      success: true,
      data: {
        letter: updatedLetter,
        sendResult,
      },
      message: `Demand letter sent via ${channel}`,
    });
  } catch (error) {
    console.error('Error sending demand letter:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send demand letter' },
      { status: 500 }
    );
  }
}

// GET /api/demand-letters/[id]/send - Get sending status/history
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const letter = await db.demandLetter.findUnique({
      where: { id },
      select: {
        id: true,
        letterNumber: true,
        status: true,
        sentVia: true,
        sentAt: true,
        scheduledAt: true,
        responseReceived: true,
        responseDate: true,
      },
    });

    if (!letter) {
      return NextResponse.json(
        { success: false, error: 'Demand letter not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: letter,
    });
  } catch (error) {
    console.error('Error fetching letter status:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch letter status' },
      { status: 500 }
    );
  }
}
