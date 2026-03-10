import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/dashboard - Get dashboard statistics
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    
    // Build where clause for project filter
    const projectWhere = projectId ? { projectId } : {};
    
    // Get lead statistics
    const leadsTotal = await db.lead.count();
    const leadsNew = await db.lead.count({ where: { status: 'NEW' } });
    const leadsHot = await db.lead.count({ where: { isHotLead: true } });
    const leadsConverted = await db.lead.count({ where: { status: 'BOOKED' } });
    
    const leadsBySource = await db.lead.groupBy({
      by: ['source'],
      _count: true,
    });
    
    const leadsByStatus = await db.lead.groupBy({
      by: ['status'],
      _count: true,
    });
    
    // Get property statistics
    const totalUnits = await db.property.count();
    const availableUnits = await db.property.count({ where: { status: 'AVAILABLE' } });
    const bookedUnits = await db.property.count({ where: { status: 'BOOKED' } });
    const soldUnits = await db.property.count({ where: { status: 'SOLD' } });
    
    // Get booking statistics
    const bookingsTotal = await db.booking.count();
    const bookingsConfirmed = await db.booking.count({ where: { status: 'CONFIRMED' } });
    const bookingsPending = await db.booking.count({ where: { status: 'PENDING' } });
    const bookingsCancelled = await db.booking.count({ where: { status: 'CANCELLED' } });
    
    // Get payment statistics
    const payments = await db.payment.findMany({
      select: { amount: true, status: true },
    });
    
    const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
    const collectedAmount = payments
      .filter(p => p.status === 'COMPLETED')
      .reduce((sum, p) => sum + p.amount, 0);
    const pendingAmount = payments
      .filter(p => p.status === 'PENDING' || p.status === 'PARTIAL')
      .reduce((sum, p) => sum + p.amount, 0);
    const overdueAmount = payments
      .filter(p => p.status === 'OVERDUE')
      .reduce((sum, p) => sum + p.amount, 0);
    
    // Get booking value
    const bookings = await db.booking.findMany({
      select: { grandTotal: true },
    });
    const bookingValue = bookings.reduce((sum, b) => sum + b.grandTotal, 0);
    
    // Get project statistics
    const activeProjects = await db.project.count({
      where: { status: { in: ['LAUNCHED', 'UNDER_CONSTRUCTION'] } },
    });
    const completedProjects = await db.project.count({
      where: { status: 'COMPLETED' },
    });
    
    // Get construction progress
    const constructionPhases = await db.constructionPhase.findMany({
      where: { status: 'IN_PROGRESS' },
      select: { progress: true },
    });
    const avgProgress = constructionPhases.length > 0
      ? constructionPhases.reduce((sum, p) => sum + p.progress, 0) / constructionPhases.length
      : 0;
    
    // Recent activities
    const recentLeads = await db.lead.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        leadNumber: true,
        firstName: true,
        lastName: true,
        status: true,
        createdAt: true,
        project: { select: { name: true } },
      },
    });
    
    const recentBookings = await db.booking.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        bookingNumber: true,
        unitNumber: true,
        grandTotal: true,
        status: true,
        createdAt: true,
        customer: { select: { firstName: true, lastName: true } },
        project: { select: { name: true } },
      },
    });
    
    const upcomingFollowUps = await db.followUp.findMany({
      where: {
        scheduledAt: { gte: new Date() },
        status: 'SCHEDULED',
      },
      take: 5,
      orderBy: { scheduledAt: 'asc' },
      select: {
        id: true,
        scheduledAt: true,
        type: true,
        notes: true,
        lead: {
          select: {
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
    });

    return NextResponse.json({ 
      success: true, 
      data: {
        // Lead Stats
        totalLeads: leadsTotal,
        newLeads: leadsNew,
        hotLeads: leadsHot,
        convertedLeads: leadsConverted,
        leadsBySource: Object.fromEntries(leadsBySource.map(l => [l.source, l._count])),
        leadsByStatus: Object.fromEntries(leadsByStatus.map(l => [l.status, l._count])),
        
        // Property Stats
        totalUnits,
        availableUnits,
        bookedUnits,
        soldUnits,
        
        // Booking Stats
        totalBookings: bookingsTotal,
        confirmedBookings: bookingsConfirmed,
        pendingBookings: bookingsPending,
        cancelledBookings: bookingsCancelled,
        bookingValue,
        
        // Revenue Stats
        totalRevenue,
        collectedAmount,
        pendingAmount,
        overdueAmount,
        
        // Project Stats
        activeProjects,
        completedProjects,
        constructionProgress: avgProgress,
        
        // Recent Data
        recentLeads,
        recentBookings,
        upcomingFollowUps,
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch dashboard data' },
      { status: 500 }
    );
  }
}
