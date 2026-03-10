import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/quotations/[id]/send - Send quotation via email/WhatsApp
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const channel = body.channel || 'EMAIL';

    // Get quotation with details
    const quotation = await db.quotation.findUnique({
      where: { id },
      include: {
        lead: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        property: {
          select: {
            id: true,
            unitNumber: true,
            configuration: true,
            area: true,
            totalAmount: true,
            project: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    if (!quotation) {
      return NextResponse.json(
        { success: false, error: 'Quotation not found' },
        { status: 404 }
      );
    }

    // Update quotation status to SENT
    const updatedQuotation = await db.quotation.update({
      where: { id },
      data: {
        status: 'SENT',
        sentAt: new Date(),
      },
    });

    // In a real implementation, you would send the email/WhatsApp here
    // For now, we'll just log and return success
    console.log(`Sending quotation ${quotation.quotationNumber} via ${channel}`);
    console.log(`To: ${quotation.lead.name} (${quotation.lead.email || quotation.lead.phone})`);

    return NextResponse.json({
      success: true,
      data: updatedQuotation,
      message: `Quotation sent via ${channel.toLowerCase()}`,
    });
  } catch (error) {
    console.error('Error sending quotation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send quotation' },
      { status: 500 }
    );
  }
}
