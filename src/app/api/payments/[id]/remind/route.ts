import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/payments/[id]/remind - Send payment reminder
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    const payment = await db.payment.findUnique({
      where: { id },
      include: {
        booking: {
          include: {
            property: {
              include: {
                project: { select: { id: true, name: true } }
              }
            }
          }
        }
      }
    });

    if (!payment) {
      return NextResponse.json(
        { success: false, error: 'Payment not found' },
        { status: 404 }
      );
    }

    const customerPhone = payment.booking?.property?.project?.name ? payment.booking.property.project.name : 'Customer';
    const channel = body.channel || 'EMAIL';
    const message = body.message || '';
    const scheduleDate = body.scheduleDate;
    const scheduleTime = body.scheduleTime;

    // In a real implementation, this would:
    // 1. Send email via email service
    // 2. Send SMS via SMS gateway
    // 3. Send WhatsApp via WhatsApp Business API
    // 4. Schedule the reminder if scheduleDate is provided

    // For now, we'll just log the reminder and create a notification record
    // In production, integrate with actual communication services

    const reminderLog = {
      paymentId: id,
      channel,
      message,
      scheduledAt: scheduleDate ? new Date(`${scheduleDate}T${scheduleTime || '09:00'}`) : null,
      sentAt: scheduleDate ? null : new Date(),
      status: scheduleDate ? 'SCHEDULED' : 'SENT',
      createdAt: new Date(),
    };

    // Log the reminder (in production, save to database)
    console.log('Payment Reminder:', {
      paymentNumber: payment.paymentNumber,
      customer: payment.booking?.property,
      channel,
      scheduled: !!scheduleDate,
      reminderLog
    });

    // Create notification for the customer
    // In a real implementation, you would have a Notification model
    // await db.notification.create({
    //   data: {
    //     userId: payment.booking?.customerId,
    //     type: 'PAYMENT_REMINDER',
    //     title: 'Payment Reminder',
    //     message: `Reminder for payment ${payment.paymentNumber}`,
    //     data: JSON.stringify({ paymentId: id }),
    //   }
    // });

    return NextResponse.json({
      success: true,
      message: scheduleDate 
        ? 'Reminder scheduled successfully' 
        : 'Reminder sent successfully',
      data: {
        paymentId: id,
        channel,
        scheduledAt: reminderLog.scheduledAt,
        sentAt: reminderLog.sentAt,
        status: reminderLog.status
      }
    });
  } catch (error) {
    console.error('Error sending reminder:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send reminder' },
      { status: 500 }
    );
  }
}

// GET /api/payments/[id]/remind - Get reminder history
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const payment = await db.payment.findUnique({
      where: { id }
    });

    if (!payment) {
      return NextResponse.json(
        { success: false, error: 'Payment not found' },
        { status: 404 }
      );
    }

    // In production, fetch from a ReminderLog model
    // For now, return mock reminder history
    const reminderHistory = [
      {
        id: '1',
        channel: 'EMAIL',
        sentAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'DELIVERED',
        message: 'Initial payment reminder sent'
      }
    ];

    return NextResponse.json({
      success: true,
      data: reminderHistory
    });
  } catch (error) {
    console.error('Error fetching reminder history:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch reminder history' },
      { status: 500 }
    );
  }
}
