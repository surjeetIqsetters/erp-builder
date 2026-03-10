import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

// GET /api/bookings/[id] - Get a single booking
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const booking = await db.booking.findUnique({
      where: { id },
      include: {
        customer: {
          select: {
            id: true,
            customerNumber: true,
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
            kycStatus: true,
            address: true,
          }
        },
        property: {
          select: {
            id: true,
            unitNumber: true,
            configuration: true,
            area: true,
            floorNumber: true,
            facing: true,
            tower: { select: { id: true, name: true } }
          }
        },
        project: {
          select: { id: true, name: true, code: true }
        },
        saleExecutive: {
          select: { id: true, name: true, email: true }
        },
        channelPartner: {
          select: { id: true, companyName: true, partnerCode: true }
        },
        agreement: {
          select: { id: true, status: true, agreementNumber: true, signedAt: true }
        },
        payments: {
          select: {
            id: true,
            paymentNumber: true,
            paymentType: true,
            amount: true,
            status: true,
            paidDate: true,
            dueDate: true,
          },
          orderBy: { dueDate: 'asc' }
        },
        schedule: {
          select: {
            id: true,
            installmentNumber: true,
            description: true,
            amount: true,
            dueDate: true,
            status: true,
          },
          orderBy: { installmentNumber: 'asc' }
        },
        documents: {
          select: {
            id: true,
            name: true,
            type: true,
            url: true,
            uploadedAt: true,
          }
        },
        _count: {
          select: { payments: true, schedule: true }
        }
      },
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Calculate payment progress
    const paidPayments = await db.payment.findMany({
      where: { bookingId: id, status: 'COMPLETED' },
      select: { amount: true }
    });
    const paidAmount = paidPayments.reduce((sum, p) => sum + p.amount, 0);
    
    // Get pending schedules
    const pendingSchedules = await db.paymentSchedule.count({
      where: { bookingId: id, status: 'PENDING' }
    });

    const bookingWithProgress = {
      ...booking,
      paidAmount,
      pendingAmount: ((booking as any).grandTotal || 0) - paidAmount,
      paymentProgress: ((booking as any).grandTotal > 0 ? (paidAmount / ((booking as any).grandTotal || 1)) * 100 : 0),
      pendingInstallments: pendingSchedules,
    };

    return NextResponse.json({ success: true, data: bookingWithProgress });
  } catch (error) {
    console.error('Error fetching booking:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch booking' },
      { status: 500 }
    );
  }
}

// PUT /api/bookings/[id] - Update a booking
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    // Get current booking state
    const currentBooking = await db.booking.findUnique({
      where: { id },
      select: { status: true, discountAmount: true, propertyId: true },
    });
    
    if (!currentBooking) {
      return NextResponse.json(
        { success: false, error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Prepare update data
    const updateData: Record<string, unknown> = { ...body };
    
    // Handle status changes
    if (body.status && currentBooking.status !== body.status) {
      if (body.status === 'CANCELLED') {
        updateData.cancelledAt = new Date();
        updateData.cancelledById = body.cancelledById;
        updateData.cancellationReason = body.cancellationReason;
        
        // Update property status back to available
        await db.property.update({
          where: { id: currentBooking.propertyId },
          data: { status: 'AVAILABLE' },
        });
        
        // Log inventory action
        await db.inventoryLog.create({
          data: {
            propertyId: currentBooking.propertyId,
            action: 'CANCELLED',
            oldStatus: 'BOOKED',
            newStatus: 'AVAILABLE',
            reason: `Booking ${id} cancelled`,
            performedBy: body.cancelledById || 'system',
          },
        });
      } else if (body.status === 'CONFIRMED') {
        updateData.confirmedAt = new Date();
        updateData.confirmedById = body.confirmedById;
      }
    }

    // Handle discount approval
    if (body.discountApprovedById && body.discountAmount !== undefined) {
      updateData.discountApprovedAt = new Date();
    }

    const booking = await db.booking.update({
      where: { id },
      data: updateData,
      include: {
        customer: true,
        property: true,
        project: true,
      },
    });

    return NextResponse.json({ 
      success: true, 
      data: booking,
      message: 'Booking updated successfully'
    });
  } catch (error) {
    console.error('Error updating booking:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        return NextResponse.json(
          { success: false, error: 'Booking not found' },
          { status: 404 }
        );
      }
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update booking' },
      { status: 500 }
    );
  }
}

// DELETE /api/bookings/[id] - Delete a booking (soft delete/cancel)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Get booking details
    const booking = await db.booking.findUnique({
      where: { id },
      select: { propertyId: true, status: true, bookingNumber: true },
    });
    
    if (!booking) {
      return NextResponse.json(
        { success: false, error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Only allow deletion of pending bookings
    if (booking.status === 'CONFIRMED') {
      return NextResponse.json(
        { success: false, error: 'Cannot delete confirmed booking. Use cancellation instead.' },
        { status: 400 }
      );
    }

    // Delete related records first
    await db.payment.deleteMany({ where: { bookingId: id } });
    await db.paymentSchedule.deleteMany({ where: { bookingId: id } });
    
    // Delete booking
    await db.booking.delete({
      where: { id },
    });

    // Update property status
    await db.property.update({
      where: { id: booking.propertyId },
      data: { status: 'AVAILABLE' },
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Booking deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting booking:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete booking' },
      { status: 500 }
    );
  }
}
