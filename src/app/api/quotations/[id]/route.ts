import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/quotations/[id] - Get a single quotation
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const quotation = await db.quotation.findUnique({
      where: { id },
      include: {
        lead: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            alternatePhone: true,
            address: true,
            city: true,
            state: true,
            pincode: true,
          },
        },
        property: {
          select: {
            id: true,
            unitNumber: true,
            configuration: true,
            type: true,
            area: true,
            carpetArea: true,
            facing: true,
            bedrooms: true,
            bathrooms: true,
            floorNumber: true,
            basePrice: true,
            currentPrice: true,
            totalAmount: true,
            plcCharges: true,
            project: {
              select: { id: true, name: true, location: true, city: true },
            },
            tower: {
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

    return NextResponse.json({
      success: true,
      data: quotation,
    });
  } catch (error) {
    console.error('Error fetching quotation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch quotation' },
      { status: 500 }
    );
  }
}

// PUT /api/quotations/[id] - Update a quotation
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const quotation = await db.quotation.findUnique({
      where: { id },
    });

    if (!quotation) {
      return NextResponse.json(
        { success: false, error: 'Quotation not found' },
        { status: 404 }
      );
    }

    const updateData: Record<string, unknown> = {};

    // Update allowed fields
    if (body.baseAmount !== undefined) updateData.baseAmount = body.baseAmount;
    if (body.plcAmount !== undefined) updateData.plcAmount = body.plcAmount;
    if (body.otherCharges !== undefined) updateData.otherCharges = body.otherCharges;
    if (body.otherChargesDescription !== undefined) updateData.otherChargesDesc = body.otherChargesDescription;
    if (body.discountAmount !== undefined) updateData.discountAmount = body.discountAmount;
    if (body.discountReason !== undefined) updateData.discountReason = body.discountReason;
    if (body.gstPercentage !== undefined) updateData.gstPercentage = body.gstPercentage;
    if (body.gstAmount !== undefined) updateData.gstAmount = body.gstAmount;
    if (body.totalAmount !== undefined) updateData.totalAmount = body.totalAmount;
    if (body.paymentPlanType !== undefined) updateData.paymentPlanType = body.paymentPlanType;
    if (body.paymentMilestones !== undefined) updateData.paymentMilestones = JSON.stringify(body.paymentMilestones);
    if (body.terms !== undefined) updateData.terms = JSON.stringify(body.terms);
    if (body.specialNotes !== undefined) updateData.specialNotes = body.specialNotes;
    if (body.validityDate !== undefined) updateData.validityDate = new Date(body.validityDate);
    if (body.status !== undefined) updateData.status = body.status;
    if (body.notes !== undefined) updateData.notes = body.notes;

    // Handle status-specific timestamps
    if (body.status === 'ACCEPTED') {
      updateData.acceptedAt = new Date();
    } else if (body.status === 'REJECTED') {
      updateData.rejectedAt = new Date();
      if (body.rejectionReason) updateData.rejectionReason = body.rejectionReason;
    }

    const updatedQuotation = await db.quotation.update({
      where: { id },
      data: updateData,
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
            project: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedQuotation,
      message: 'Quotation updated successfully',
    });
  } catch (error) {
    console.error('Error updating quotation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update quotation' },
      { status: 500 }
    );
  }
}

// DELETE /api/quotations/[id] - Delete a quotation
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const quotation = await db.quotation.findUnique({
      where: { id },
    });

    if (!quotation) {
      return NextResponse.json(
        { success: false, error: 'Quotation not found' },
        { status: 404 }
      );
    }

    // Only allow deletion of DRAFT quotations
    if (quotation.status !== 'DRAFT') {
      return NextResponse.json(
        { success: false, error: 'Cannot delete a quotation that has been sent' },
        { status: 400 }
      );
    }

    await db.quotation.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Quotation deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting quotation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete quotation' },
      { status: 500 }
    );
  }
}
