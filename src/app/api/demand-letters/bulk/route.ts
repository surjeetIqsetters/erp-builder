import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/demand-letters/bulk - Send bulk demand letters
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerIds, templateType, deliveryMethod } = body;

    if (!customerIds || !Array.isArray(customerIds) || customerIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No customers selected' },
        { status: 400 }
      );
    }

    // Get overdue payments for selected customers
    const overduePayments = await db.payment.findMany({
      where: {
        status: 'OVERDUE',
        booking: {
          customerId: { in: customerIds },
        },
      },
      include: {
        booking: {
          include: {
            property: {
              include: {
                project: true,
              },
            },
          },
        },
      },
    });

    // Group payments by customer
    const paymentsByCustomer = overduePayments.reduce((acc, payment) => {
      const customerId = payment.booking?.customerId;
      if (!customerId) return acc;
      
      if (!acc[customerId]) {
        acc[customerId] = [];
      }
      acc[customerId].push(payment);
      return acc;
    }, {} as Record<string, typeof overduePayments>);

    const results = {
      sent: 0,
      failed: 0,
      errors: [] as string[],
      letters: [] as { letterNumber: string; customerId: string; status: string }[],
    };

    // Letter templates
    const templates = {
      FRIENDLY: {
        subject: 'Friendly Payment Reminder - {property_details}',
        getContent: (data: { customerName: string; propertyDetails: string; outstanding: number; dueDate: string; daysOverdue: number }) => 
          `Dear ${data.customerName},\n\nThis is a friendly reminder regarding your outstanding payment of ₹${data.outstanding.toLocaleString('en-IN')} for ${data.propertyDetails}, which was due on ${data.dueDate} (${data.daysOverdue} days overdue).\n\nWe kindly request you to clear the outstanding amount at your earliest convenience.\n\nThank you for your continued trust.\n\nWarm regards,\nFinance Team`,
      },
      FORMAL: {
        subject: 'Formal Demand for Payment - {property_details}',
        getContent: (data: { customerName: string; propertyDetails: string; outstanding: number; dueDate: string; daysOverdue: number; bookingNumber: string }) => 
          `Dear ${data.customerName},\n\nWe are writing to formally bring to your attention the outstanding payment for your property at ${data.propertyDetails}.\n\nOutstanding Amount: ₹${data.outstanding.toLocaleString('en-IN')}\nDue Date: ${data.dueDate}\nDays Overdue: ${data.daysOverdue}\n\nWe request you to clear this outstanding amount within 7 working days.\n\nRegards,\nFinance Department`,
      },
      FINAL: {
        subject: 'FINAL NOTICE - Legal Action Pending - {property_details}',
        getContent: (data: { customerName: string; propertyDetails: string; outstanding: number; dueDate: string; daysOverdue: number; bookingNumber: string }) => 
          `FINAL NOTICE\n\nDear ${data.customerName},\n\nThis is a FINAL NOTICE regarding your seriously overdue account for ${data.propertyDetails}.\n\nOutstanding Amount: ₹${data.outstanding.toLocaleString('en-IN')}\nDue Date: ${data.dueDate}\nDays Overdue: ${data.daysOverdue}\n\nYou are hereby required to clear the outstanding amount within 7 days to avoid legal proceedings.\n\nAuthorized Signatory`,
      },
    };

    const template = templates[templateType as keyof typeof templates] || templates.FRIENDLY;

    // Process each customer
    for (const [customerId, payments] of Object.entries(paymentsByCustomer)) {
      try {
        // Get customer info
        const customer = await db.user.findUnique({
          where: { id: customerId },
          select: { id: true, name: true, email: true, phone: true },
        });

        if (!customer) {
          results.failed++;
          results.errors.push(`Customer ${customerId} not found`);
          continue;
        }

        // Calculate total outstanding
        const totalOutstanding = payments.reduce((sum, p) => sum + p.outstandingAmount, 0);
        
        // Get earliest overdue payment for date info
        const earliestPayment = payments.sort((a, b) => 
          new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
        )[0];

        const booking = earliestPayment?.booking;
        const propertyDetails = booking?.property 
          ? `${booking.property.project?.name || ''} - ${booking.property.unitNumber || ''}`
          : 'Property';
        
        const dueDate = earliestPayment?.dueDate 
          ? new Date(earliestPayment.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
          : 'N/A';

        const daysOverdue = earliestPayment?.dueDate
          ? Math.ceil((Date.now() - new Date(earliestPayment.dueDate).getTime()) / (1000 * 60 * 60 * 24))
          : 0;

        // Generate letter number
        const count = await db.demandLetter.count();
        const letterNumber = `DL${String(count + results.sent + 1).padStart(6, '0')}`;

        // Generate content
        const content = template.getContent({
          customerName: customer.name || 'Customer',
          propertyDetails,
          outstanding: totalOutstanding,
          dueDate,
          daysOverdue,
          bookingNumber: booking?.bookingNumber || '',
        });

        const subject = template.subject.replace('{property_details}', propertyDetails);

        // Create demand letter
        const letter = await db.demandLetter.create({
          data: {
            letterNumber,
            bookingId: booking?.id || '',
            customerId,
            templateType,
            subject,
            content,
            totalOutstanding,
            overduePaymentIds: JSON.stringify(payments.map(p => p.id)),
            sentVia: deliveryMethod,
            sentAt: new Date(),
            status: 'SENT',
          },
        });

        results.sent++;
        results.letters.push({
          letterNumber: letter.letterNumber,
          customerId,
          status: 'sent',
        });

        // In production, also send via the specified channel here
        // if (deliveryMethod === 'EMAIL') { await sendEmail(...) }
        // if (deliveryMethod === 'SMS') { await sendSMS(...) }

      } catch (error) {
        results.failed++;
        results.errors.push(`Failed to process customer ${customerId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    return NextResponse.json({
      success: true,
      data: results,
      message: `Bulk demand letters processed: ${results.sent} sent, ${results.failed} failed`,
    });
  } catch (error) {
    console.error('Error sending bulk demand letters:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send bulk demand letters' },
      { status: 500 }
    );
  }
}
