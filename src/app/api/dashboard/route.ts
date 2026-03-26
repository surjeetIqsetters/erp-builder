/**
 * Dashboard API
 * 
 * Provides consolidated dashboard data for different user roles
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');

    // Build where clause for project filtering
    const projectWhere = projectId ? { projectId } : {};

    // Get today's date boundaries
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // Fetch all dashboard data in parallel
    const [
      leadsTotal,
      leadsNew,
      leadsHot,
      leadsToday,
      totalUnits,
      availableUnits,
      bookedUnits,
      soldUnits,
      bookingsTotal,
      bookingsThisMonth,
      payments,
      recentActivities,
      overdueFollowUps,
      expiringBlocks,
    ] = await Promise.all([
      db.lead.count(),
      db.lead.count({ where: { status: 'NEW' } }),
      db.lead.count({ where: { isHotLead: true } }),
      db.lead.count({ where: { createdAt: { gte: today } } }),
      db.property.count({ where: projectWhere }),
      db.property.count({ where: { ...projectWhere, status: 'AVAILABLE' } }),
      db.property.count({ where: { ...projectWhere, status: 'BOOKED' } }),
      db.property.count({ where: { ...projectWhere, status: 'SOLD' } }),
      db.booking.count({ where: projectWhere }),
      db.booking.count({ where: { ...projectWhere, createdAt: { gte: thisMonth } } }),
      db.payment.findMany({
        select: { amount: true, status: true, dueAmount: true, paidAmount: true, outstandingAmount: true },
      }),
      db.activity.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
        },
      }),
      db.activity.count({ where: { type: 'FOLLOW_UP', createdAt: { lt: today } } }),
      db.propertyBlock.count({
        where: {
          releasedAt: null,
          validUntil: {
            gte: new Date(),
            lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),
    ]);

    // Calculate revenue stats
    const totalRevenue = payments.reduce((sum: number, p: any) => sum + (p.amount || 0), 0);
    const collectedAmount = payments
      .filter((p: any) => p.status === 'COMPLETED' || p.status === 'PAID')
      .reduce((sum: number, p: any) => sum + (p.paidAmount || p.amount || 0), 0);
    const pendingAmount = payments
      .filter((p: any) => p.status === 'PENDING')
      .reduce((sum: number, p: any) => sum + (p.dueAmount || p.amount || 0), 0);
    const overdueAmount = payments
      .filter((p: any) => p.status === 'OVERDUE')
      .reduce((sum: number, p: any) => sum + (p.outstandingAmount || p.amount || 0), 0);

    // Get booking value
    const bookingValue = await db.booking.aggregate({
      where: { ...projectWhere, createdAt: { gte: thisMonth } },
      _sum: { totalAmount: true, agreementValue: true },
    });
    const avgBookingValue = await db.booking.aggregate({
      where: projectWhere,
      _avg: { totalAmount: true, agreementValue: true },
    });

    // Build alerts
    const alerts: Array<{ type: string; message: string; severity: 'low' | 'medium' | 'high' }> = [];

    if (overdueFollowUps > 0) {
      alerts.push({
        type: 'follow_up',
        message: `${overdueFollowUps} overdue follow-ups`,
        severity: overdueFollowUps > 50 ? 'high' : overdueFollowUps > 20 ? 'medium' : 'low',
      });
    }

    if (overdueAmount > 0) {
      alerts.push({
        type: 'payment',
        message: `₹${(overdueAmount / 100000).toFixed(1)}L in overdue payments`,
        severity: 'high',
      });
    }

    if (expiringBlocks > 0) {
      alerts.push({
        type: 'block_expiry',
        message: `${expiringBlocks} property blocks expiring soon`,
        severity: 'medium',
      });
    }

    // Format recent activities
    const formattedActivities = recentActivities.map((activity: any) => ({
      id: activity.id,
      type: activity.type,
      description: activity.subject || activity.description,
      timestamp: activity.createdAt.toISOString(),
      user: activity.user?.name || 'System',
    }));

    return NextResponse.json({
      success: true,
      data: {
        stats: {
          leads: {
            total: leadsTotal,
            new: leadsNew,
            hot: leadsHot,
            today: leadsToday,
          },
          bookings: {
            total: bookingsTotal,
            thisMonth: bookingsThisMonth,
            value: bookingValue._sum.totalAmount || bookingValue._sum.agreementValue || 0,
            avgValue: avgBookingValue._avg.totalAmount || avgBookingValue._avg.agreementValue || 0,
          },
          revenue: {
            collected: collectedAmount,
            pending: pendingAmount,
            overdue: overdueAmount,
          },
          inventory: {
            total: totalUnits,
            available: availableUnits,
            booked: bookedUnits,
            sold: soldUnits,
          },
          activities: {
            today: 0,
            pending: 0,
            overdue: overdueFollowUps,
          },
        },
        recentActivity: formattedActivities,
        alerts,
        meta: {
          generatedAt: new Date().toISOString(),
          projectId: projectId || 'all',
        },
      },
    });
  } catch (error) {
    console.error('Dashboard API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch dashboard data' },
      { status: 500 }
    );
  }
}
