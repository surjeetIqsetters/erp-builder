import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

// GET /api/customers/[id] - Get a single customer with all related data
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const customer = await db.customer.findUnique({
      where: { id },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            code: true,
            location: true,
            city: true,
          }
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          }
        },
        bookings: {
          select: {
            id: true,
            bookingNumber: true,
            status: true,
            bookingDate: true,
            totalAmount: true,
            grandTotal: true,
            property: {
              select: {
                id: true,
                unitNumber: true,
                configuration: true,
                area: true,
              }
            },
            project: {
              select: {
                id: true,
                name: true,
              }
            }
          },
          orderBy: { bookingDate: 'desc' }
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
            booking: {
              select: {
                id: true,
                bookingNumber: true,
              }
            }
          },
          orderBy: { dueDate: 'desc' }
        },
        _count: {
          select: { 
            bookings: true, 
            supportTickets: true,
          }
        }
      },
    });

    if (!customer) {
      return NextResponse.json(
        { success: false, error: 'Customer not found' },
        { status: 404 }
      );
    }

    // Calculate total booking value and payment statistics
    const totalBookingValue = customer.bookings.reduce((sum, b) => {
      const amount = (b as any).grandTotal || (b as any).totalAmount || 0;
      return sum + amount;
    }, 0);

    const totalPaidAmount = customer.payments
      .filter(p => p.status === 'PAID' || p.status === 'COMPLETED')
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    const pendingPayments = customer.payments.filter(
      p => p.status === 'PENDING' || p.status === 'OVERDUE'
    ).length;

    const activeBookings = customer.bookings.filter(
      b => b.status === 'PENDING' || b.status === 'CONFIRMED'
    ).length;

    const customerWithStats = {
      ...customer,
      totalBookingValue,
      totalPaidAmount,
      pendingPayments,
      activeBookings,
    };

    return NextResponse.json({ success: true, data: customerWithStats });
  } catch (error) {
    console.error('Error fetching customer:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch customer' },
      { status: 500 }
    );
  }
}

// PUT /api/customers/[id] - Update a customer
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    // Get current customer state
    const currentCustomer = await db.customer.findUnique({
      where: { id },
      select: { 
        id: true,
        kycStatus: true,
        isActive: true,
      },
    });
    
    if (!currentCustomer) {
      return NextResponse.json(
        { success: false, error: 'Customer not found' },
        { status: 404 }
      );
    }

    // Prepare update data
    const updateData: Record<string, unknown> = { ...body };
    
    // Handle KYC status changes
    if (body.kycStatus && currentCustomer.kycStatus !== body.kycStatus) {
      if (body.kycStatus === 'VERIFIED' || body.kycStatus === 'APPROVED') {
        updateData.kycVerifiedAt = new Date();
        if (body.kycVerifiedBy) {
          updateData.kycVerifiedBy = body.kycVerifiedBy;
        }
      } else if (body.kycStatus === 'PENDING' || body.kycStatus === 'REJECTED') {
        // Reset verification details if status is changed back to pending or rejected
        updateData.kycVerifiedAt = null;
        updateData.kycVerifiedBy = null;
      }
    }

    // Handle date fields
    if (body.dateOfBirth) {
      updateData.dateOfBirth = new Date(body.dateOfBirth);
    }

    // Remove fields that shouldn't be directly updated
    delete updateData.id;
    delete updateData.createdAt;
    delete updateData.updatedAt;
    delete updateData.customerNumber; // Don't allow changing customer number

    const customer = await db.customer.update({
      where: { id },
      data: updateData,
      include: {
        project: {
          select: { id: true, name: true }
        },
        assignedTo: {
          select: { id: true, name: true }
        },
        bookings: {
          select: { 
            id: true, 
            bookingNumber: true, 
            status: true,
            totalAmount: true,
          }
        },
        _count: {
          select: { bookings: true, supportTickets: true }
        }
      },
    });

    return NextResponse.json({ 
      success: true, 
      data: customer,
      message: 'Customer updated successfully'
    });
  } catch (error) {
    console.error('Error updating customer:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        return NextResponse.json(
          { success: false, error: 'Customer not found' },
          { status: 404 }
        );
      }
      if (error.code === 'P2002') {
        return NextResponse.json(
          { success: false, error: 'A customer with this information already exists' },
          { status: 400 }
        );
      }
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update customer' },
      { status: 500 }
    );
  }
}

// DELETE /api/customers/[id] - Delete a customer (check for active bookings first)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Get customer details with booking information
    const customer = await db.customer.findUnique({
      where: { id },
      select: { 
        id: true, 
        customerNumber: true,
        firstName: true,
        lastName: true,
        isActive: true,
        bookings: {
          where: {
            status: { in: ['PENDING', 'CONFIRMED'] }
          },
          select: { 
            id: true, 
            bookingNumber: true, 
            status: true 
          }
        }
      },
    });
    
    if (!customer) {
      return NextResponse.json(
        { success: false, error: 'Customer not found' },
        { status: 404 }
      );
    }

    // Check for active bookings
    if (customer.bookings.length > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Cannot delete customer with active bookings. Please cancel or complete all bookings first.',
          data: {
            activeBookings: customer.bookings,
            activeBookingsCount: customer.bookings.length
          }
        },
        { status: 400 }
      );
    }

    // Check for any pending payments
    const pendingPayments = await db.payment.findFirst({
      where: {
        booking: { customerId: id },
        status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] }
      }
    });

    if (pendingPayments) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Cannot delete customer with pending payments. Please clear all pending payments first.'
        },
        { status: 400 }
      );
    }

    // Soft delete: Mark customer as inactive instead of hard delete
    // This preserves data integrity for historical records
    const deletedCustomer = await db.customer.update({
      where: { id },
      data: { 
        isActive: false,
      },
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Customer deleted successfully',
      data: { id: deletedCustomer.id }
    });
  } catch (error) {
    console.error('Error deleting customer:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        return NextResponse.json(
          { success: false, error: 'Customer not found' },
          { status: 404 }
        );
      }
    }
    return NextResponse.json(
      { success: false, error: 'Failed to delete customer' },
      { status: 500 }
    );
  }
}
