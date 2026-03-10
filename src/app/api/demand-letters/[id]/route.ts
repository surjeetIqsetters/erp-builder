import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/demand-letters/[id] - Get single demand letter
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const letter = await db.demandLetter.findUnique({
      where: { id },
    });

    if (!letter) {
      return NextResponse.json(
        { success: false, error: 'Demand letter not found' },
        { status: 404 }
      );
    }

    // Get related booking info
    const booking = await db.booking.findUnique({
      where: { id: letter.bookingId },
      include: {
        property: {
          include: {
            project: true,
            tower: true,
          },
        },
      },
    });

    // Get customer info from user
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

    // Get overdue payments if stored
    let overduePayments = [];
    if (letter.overduePaymentIds) {
      const paymentIds = JSON.parse(letter.overduePaymentIds);
      if (Array.isArray(paymentIds) && paymentIds.length > 0) {
        overduePayments = await db.payment.findMany({
          where: {
            id: { in: paymentIds },
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        ...letter,
        booking,
        customer,
        overduePayments,
      },
    });
  } catch (error) {
    console.error('Error fetching demand letter:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch demand letter' },
      { status: 500 }
    );
  }
}

// PUT /api/demand-letters/[id] - Update demand letter
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existingLetter = await db.demandLetter.findUnique({
      where: { id },
    });

    if (!existingLetter) {
      return NextResponse.json(
        { success: false, error: 'Demand letter not found' },
        { status: 404 }
      );
    }

    const updateData: Record<string, unknown> = {};

    if (body.subject !== undefined) updateData.subject = body.subject;
    if (body.content !== undefined) updateData.content = body.content;
    if (body.templateType !== undefined) updateData.templateType = body.templateType;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.sentVia !== undefined) updateData.sentVia = body.sentVia;
    if (body.sentAt !== undefined) updateData.sentAt = body.sentAt ? new Date(body.sentAt) : null;
    if (body.scheduledAt !== undefined) updateData.scheduledAt = body.scheduledAt ? new Date(body.scheduledAt) : null;
    if (body.responseReceived !== undefined) updateData.responseReceived = body.responseReceived;
    if (body.responseDate !== undefined) updateData.responseDate = body.responseDate ? new Date(body.responseDate) : null;
    if (body.responseNotes !== undefined) updateData.responseNotes = body.responseNotes;
    if (body.paymentReceivedAfter !== undefined) updateData.paymentReceivedAfter = body.paymentReceivedAfter;
    if (body.amountReceivedAfter !== undefined) updateData.amountReceivedAfter = body.amountReceivedAfter;
    if (body.additionalNotes !== undefined) updateData.additionalNotes = body.additionalNotes;

    const letter = await db.demandLetter.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      data: letter,
      message: 'Demand letter updated successfully',
    });
  } catch (error) {
    console.error('Error updating demand letter:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update demand letter' },
      { status: 500 }
    );
  }
}

// DELETE /api/demand-letters/[id] - Delete demand letter (only drafts)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const letter = await db.demandLetter.findUnique({
      where: { id },
    });

    if (!letter) {
      return NextResponse.json(
        { success: false, error: 'Demand letter not found' },
        { status: 404 }
      );
    }

    if (letter.status !== 'DRAFT') {
      return NextResponse.json(
        { success: false, error: 'Only draft letters can be deleted' },
        { status: 400 }
      );
    }

    await db.demandLetter.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Demand letter deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting demand letter:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete demand letter' },
      { status: 500 }
    );
  }
}
