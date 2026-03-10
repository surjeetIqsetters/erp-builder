import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { optionalAuth } from '@/lib/auth/cookies';

// GET /api/properties/[id]/history - Get status change history
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Check if property exists
    const property = await db.property.findUnique({
      where: { id },
      select: {
        id: true,
        unitNumber: true,
        status: true,
        project: { select: { id: true, name: true } },
        tower: { select: { id: true, name: true } },
      },
    });

    if (!property) {
      return NextResponse.json(
        { success: false, error: 'Property not found' },
        { status: 404 }
      );
    }

    // Get audit logs for this property (status changes and updates)
    const auditLogs = await db.auditLog.findMany({
      where: {
        entityType: 'Property',
        entityId: id,
        action: { in: ['property.patch', 'property.update', 'property.create', 'property.status_change'] },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    // Get bookings history for this property
    const bookings = await db.booking.findMany({
      where: { propertyId: id },
      select: {
        id: true,
        bookingNumber: true,
        status: true,
        bookingDate: true,
        createdAt: true,
        cancelledAt: true,
        cancellationReason: true,
        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
        salesPerson: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Parse and format history entries
    const history = auditLogs.map(log => {
      let oldStatus = null;
      let newStatus = null;
      let changes: Record<string, { old: unknown; new: unknown }> = {};

      try {
        if (log.oldValue) {
          const oldData = JSON.parse(log.oldValue);
          oldStatus = oldData.status;
        }
        if (log.newValue) {
          const newData = JSON.parse(log.newValue);
          newStatus = newData.status;
          
          // Extract all changes
          if (log.oldValue) {
            const oldData = JSON.parse(log.oldValue);
            const allKeys = new Set([...Object.keys(oldData), ...Object.keys(newData)]);
            for (const key of allKeys) {
              if (JSON.stringify(oldData[key]) !== JSON.stringify(newData[key])) {
                changes[key] = {
                  old: oldData[key],
                  new: newData[key],
                };
              }
            }
          }
        }
      } catch {
        // Ignore parse errors
      }

      return {
        id: log.id,
        type: 'STATUS_CHANGE',
        action: log.action,
        oldStatus,
        newStatus,
        changes,
        performedBy: log.user,
        performedAt: log.createdAt,
        notes: log.errorMessage || null,
      };
    });

    // Add booking events to history
    const bookingHistory = bookings.flatMap(booking => {
      const events = [];
      
      // Booking created
      events.push({
        id: `booking-${booking.id}-created`,
        type: 'BOOKING_CREATED',
        action: 'booking.create',
        bookingId: booking.id,
        bookingNumber: booking.bookingNumber,
        status: booking.status,
        customer: booking.customer,
        salesPerson: booking.salesPerson,
        performedAt: booking.createdAt,
        notes: null,
      });

      // If cancelled, add cancellation event
      if (booking.cancelledAt && booking.cancellationReason) {
        events.push({
          id: `booking-${booking.id}-cancelled`,
          type: 'BOOKING_CANCELLED',
          action: 'booking.cancel',
          bookingId: booking.id,
          bookingNumber: booking.bookingNumber,
          cancellationReason: booking.cancellationReason,
          performedAt: booking.cancelledAt,
          notes: booking.cancellationReason,
        });
      }

      return events;
    });

    // Combine and sort all history
    const allHistory = [...history, ...bookingHistory].sort(
      (a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime()
    );

    // Get status summary
    const statusSummary = {
      currentStatus: property.status,
      totalChanges: history.filter(h => h.oldStatus !== h.newStatus).length,
      totalBookings: bookings.length,
      activeBooking: bookings.find(b => b.status === 'PENDING' || b.status === 'CONFIRMED') || null,
    };

    return NextResponse.json({
      success: true,
      data: {
        property,
        statusSummary,
        history: allHistory,
        bookings,
      },
    });
  } catch (error) {
    console.error('Error fetching property history:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch property history' },
      { status: 500 }
    );
  }
}

// POST /api/properties/[id]/history - Add status change record
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await optionalAuth(request);
    const body = await request.json();

    // Check if property exists
    const property = await db.property.findUnique({
      where: { id },
      select: { id: true, status: true, unitNumber: true },
    });

    if (!property) {
      return NextResponse.json(
        { success: false, error: 'Property not found' },
        { status: 404 }
      );
    }

    // Validate required fields
    if (!body.newStatus) {
      return NextResponse.json(
        { success: false, error: 'New status is required' },
        { status: 400 }
      );
    }

    // Create audit log entry for status change
    const auditLog = await db.auditLog.create({
      data: {
        userId: user?.id || null,
        action: 'property.status_change',
        module: 'properties',
        entityType: 'Property',
        entityId: id,
        oldValue: JSON.stringify({ status: property.status }),
        newValue: JSON.stringify({ status: body.newStatus }),
        errorMessage: body.reason || body.notes || null,
        requestMethod: 'POST',
        requestPath: `/api/properties/${id}/history`,
      },
    });

    // Update property status if requested
    if (body.updateProperty === true) {
      await db.property.update({
        where: { id },
        data: { status: body.newStatus },
      });
    }

    return NextResponse.json({
      success: true,
      data: auditLog,
      message: 'Status change recorded successfully',
    });
  } catch (error) {
    console.error('Error recording status change:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to record status change' },
      { status: 500 }
    );
  }
}
