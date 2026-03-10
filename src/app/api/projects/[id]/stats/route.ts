import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/projects/[id]/stats - Get project statistics
// Returns unit distribution, revenue, occupancy rate, construction progress
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'all'; // all, month, quarter, year

    // Check if project exists
    const project = await db.project.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        code: true,
        status: true,
        totalUnits: true,
        totalArea: true,
        priceRangeMin: true,
        priceRangeMax: true,
        expectedCompletion: true,
      },
    });

    if (!project) {
      return NextResponse.json(
        { success: false, error: 'Project not found' },
        { status: 404 }
      );
    }

    // Calculate date filter based on period
    let dateFilter: Date | null = null;
    if (period !== 'all') {
      dateFilter = new Date();
      switch (period) {
        case 'month':
          dateFilter.setMonth(dateFilter.getMonth() - 1);
          break;
        case 'quarter':
          dateFilter.setMonth(dateFilter.getMonth() - 3);
          break;
        case 'year':
          dateFilter.setFullYear(dateFilter.getFullYear() - 1);
          break;
      }
    }

    // ========== Unit Distribution ==========
    const unitDistribution = await db.property.groupBy({
      by: ['status'],
      where: { projectId: id },
      _count: { id: true },
      _sum: { totalAmount: true, area: true },
    });

    const totalUnitsCount = unitDistribution.reduce((sum, u) => sum + u._count.id, 0);
    const bookedCount = unitDistribution.find(u => u.status === 'BOOKED')?._count.id || 0;
    const soldCount = unitDistribution.find(u => u.status === 'SOLD')?._count.id || 0;
    const availableCount = unitDistribution.find(u => u.status === 'AVAILABLE')?._count.id || 0;

    // ========== Configuration Breakdown ==========
    const configurationBreakdown = await db.property.groupBy({
      by: ['configuration'],
      where: { projectId: id },
      _count: { id: true },
      _sum: { totalAmount: true },
      _avg: { totalAmount: true, area: true, pricePerSqFt: true },
    });

    // ========== Type Breakdown ==========
    const typeBreakdown = await db.property.groupBy({
      by: ['type'],
      where: { projectId: id },
      _count: { id: true },
    });

    // ========== Floor Distribution ==========
    const floorDistribution = await db.property.groupBy({
      by: ['floorNumber'],
      where: { projectId: id },
      _count: { id: true },
    });

    // ========== Facing Distribution ==========
    const facingDistribution = await db.property.groupBy({
      by: ['facing'],
      where: { 
        projectId: id,
        facing: { not: null },
      },
      _count: { id: true },
    });

    // ========== Revenue Statistics ==========
    const revenueWhere: Record<string, unknown> = {
      property: { projectId: id },
      status: { in: ['CONFIRMED', 'PENDING'] },
    };
    if (dateFilter) {
      revenueWhere.bookingDate = { gte: dateFilter };
    }

    const revenueStats = await db.booking.aggregate({
      where: revenueWhere,
      _count: true,
      _sum: {
        totalAmount: true,
        baseAmount: true,
        discountAmount: true,
        bookingAmount: true,
      },
    });

    // ========== Payment Statistics ==========
    const paymentWhere: Record<string, unknown> = {
      booking: { property: { projectId: id } },
    };
    if (dateFilter) {
      paymentWhere.paidDate = { gte: dateFilter };
    }

    const paymentStats = await db.payment.aggregate({
      where: paymentWhere,
      _sum: {
        dueAmount: true,
        paidAmount: true,
        outstandingAmount: true,
      },
      _count: {
        id: true,
      },
    });

    // ========== Payment Status Breakdown ==========
    const paymentStatusBreakdown = await db.payment.groupBy({
      by: ['status'],
      where: {
        booking: { property: { projectId: id } },
      },
      _count: { id: true },
      _sum: { dueAmount: true, paidAmount: true },
    });

    // ========== Collection Rate ==========
    const totalDueAmount = paymentStats._sum.dueAmount || 0;
    const totalPaidAmount = paymentStats._sum.paidAmount || 0;
    const collectionRate = totalDueAmount > 0 
      ? Math.round((totalPaidAmount / totalDueAmount) * 100) 
      : 0;

    // ========== Occupancy Rate ==========
    const occupancyRate = totalUnitsCount > 0 
      ? Math.round(((bookedCount + soldCount) / totalUnitsCount) * 100) 
      : 0;

    // ========== Construction Progress ==========
    const constructionPhases = await db.constructionPhase.findMany({
      where: { projectId: id },
      orderBy: { phaseNumber: 'asc' },
    });

    const overallProgress = constructionPhases.length > 0
      ? Math.round(constructionPhases.reduce((sum, phase) => sum + (phase.progress || 0), 0) / constructionPhases.length)
      : 0;

    const phaseProgress = constructionPhases.map(phase => ({
      id: phase.id,
      name: phase.name,
      phaseNumber: phase.phaseNumber,
      progress: phase.progress || 0,
      status: phase.status,
      startDate: phase.startDate,
      endDate: phase.endDate,
    }));

    // ========== Inventory Value ==========
    const inventoryStats = await db.property.aggregate({
      where: { projectId: id, status: 'AVAILABLE' },
      _count: { id: true },
      _sum: { totalAmount: true },
    });

    // ========== Average Price Per Sq Ft ==========
    const priceStats = await db.property.aggregate({
      where: { projectId: id },
      _avg: { pricePerSqFt: true },
      _min: { pricePerSqFt: true },
      _max: { pricePerSqFt: true },
    });

    // ========== Tower-wise Statistics ==========
    const towers = await db.tower.findMany({
      where: { projectId: id },
      select: {
        id: true,
        name: true,
        code: true,
        totalUnits: true,
        status: true,
      },
    });

    const towerStats = await Promise.all(towers.map(async (tower) => {
      const towerUnits = await db.property.groupBy({
        by: ['status'],
        where: { towerId: tower.id },
        _count: { id: true },
      });

      const available = towerUnits.find(u => u.status === 'AVAILABLE')?._count.id || 0;
      const booked = towerUnits.find(u => u.status === 'BOOKED')?._count.id || 0;
      const sold = towerUnits.find(u => u.status === 'SOLD')?._count.id || 0;
      const blocked = towerUnits.find(u => u.status === 'BLOCKED')?._count.id || 0;

      return {
        ...tower,
        unitBreakdown: {
          available,
          booked,
          sold,
          blocked,
          total: available + booked + sold + blocked,
        },
        occupancyRate: tower.totalUnits > 0 
          ? Math.round(((booked + sold) / tower.totalUnits) * 100) 
          : 0,
      };
    }));

    // ========== Lead Statistics ==========
    const leadWhere: Record<string, unknown> = { projectId: id };
    if (dateFilter) {
      leadWhere.createdAt = { gte: dateFilter };
    }

    const leadStats = await db.lead.aggregate({
      where: leadWhere,
      _count: { id: true },
    });

    const leadStatusBreakdown = await db.lead.groupBy({
      by: ['status'],
      where: leadWhere,
      _count: { id: true },
    });

    // ========== Monthly Trend (Last 12 months) ==========
    const monthlyTrend = [];
    for (let i = 11; i >= 0; i--) {
      const monthStart = new Date();
      monthStart.setMonth(monthStart.getMonth() - i);
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);
      
      const monthEnd = new Date(monthStart);
      monthEnd.setMonth(monthEnd.getMonth() + 1);

      const monthBookings = await db.booking.count({
        where: {
          property: { projectId: id },
          bookingDate: { gte: monthStart, lt: monthEnd },
        },
      });

      const monthRevenue = await db.booking.aggregate({
        where: {
          property: { projectId: id },
          bookingDate: { gte: monthStart, lt: monthEnd },
          status: { in: ['CONFIRMED', 'PENDING'] },
        },
        _sum: { totalAmount: true },
      });

      const monthPayments = await db.payment.aggregate({
        where: {
          booking: { property: { projectId: id } },
          paidDate: { gte: monthStart, lt: monthEnd },
          status: 'PAID',
        },
        _sum: { paidAmount: true },
      });

      monthlyTrend.push({
        month: monthStart.toISOString().slice(0, 7),
        bookings: monthBookings,
        revenue: monthRevenue._sum.totalAmount || 0,
        collections: monthPayments._sum.paidAmount || 0,
      });
    }

    // ========== Compile Final Response ==========
    const stats = {
      project: {
        id: project.id,
        name: project.name,
        code: project.code,
        status: project.status,
      },
      summary: {
        totalUnits: totalUnitsCount,
        availableUnits: availableCount,
        bookedUnits: bookedCount,
        soldUnits: soldCount,
        occupancyRate,
        collectionRate,
        overallProgress,
      },
      units: {
        distribution: unitDistribution.map(u => ({
          status: u.status,
          count: u._count.id,
          value: u._sum.totalAmount || 0,
          area: u._sum.area || 0,
        })),
        byConfiguration: configurationBreakdown.map(c => ({
          configuration: c.configuration,
          count: c._count.id,
          totalValue: c._sum.totalAmount || 0,
          avgPrice: c._avg.totalAmount || 0,
          avgArea: c._avg.area || 0,
          avgPricePerSqFt: c._avg.pricePerSqFt || 0,
        })),
        byType: typeBreakdown.map(t => ({
          type: t.type,
          count: t._count.id,
        })),
        byFloor: floorDistribution.map(f => ({
          floor: f.floorNumber,
          count: f._count.id,
        })),
        byFacing: facingDistribution.map(f => ({
          facing: f.facing,
          count: f._count.id,
        })),
      },
      revenue: {
        totalBookings: revenueStats._count,
        totalAmount: revenueStats._sum.totalAmount || 0,
        baseAmount: revenueStats._sum.baseAmount || 0,
        totalDiscount: revenueStats._sum.discountAmount || 0,
        avgBookingValue: revenueStats._count > 0 
          ? (revenueStats._sum.totalAmount || 0) / revenueStats._count 
          : 0,
      },
      payments: {
        totalDue: totalDueAmount,
        totalPaid: totalPaidAmount,
        totalOutstanding: paymentStats._sum.outstandingAmount || 0,
        collectionRate,
        statusBreakdown: paymentStatusBreakdown.map(p => ({
          status: p.status,
          count: p._count.id,
          dueAmount: p._sum.dueAmount || 0,
          paidAmount: p._sum.paidAmount || 0,
        })),
      },
      inventory: {
        availableUnits: inventoryStats._count.id,
        availableValue: inventoryStats._sum.totalAmount || 0,
      },
      pricing: {
        avgPricePerSqFt: priceStats._avg.pricePerSqFt || 0,
        minPricePerSqFt: priceStats._min.pricePerSqFt || 0,
        maxPricePerSqFt: priceStats._max.pricePerSqFt || 0,
        priceRangeMin: project.priceRangeMin,
        priceRangeMax: project.priceRangeMax,
      },
      construction: {
        overallProgress,
        phases: phaseProgress,
      },
      towers: towerStats,
      leads: {
        total: leadStats._count.id,
        statusBreakdown: leadStatusBreakdown.map(l => ({
          status: l.status,
          count: l._count.id,
        })),
      },
      monthlyTrend,
    };

    return NextResponse.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Error fetching project stats:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch project statistics' },
      { status: 500 }
    );
  }
}
