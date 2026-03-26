import { NextRequest, NextResponse } from 'next/server';

// GET /api/finance/stats - Get finance statistics
export async function GET(request: NextRequest) {
  try {
    // Mock finance stats
    const stats = {
      totalRevenue: 125000000,
      monthlyRevenue: 12500000,
      pendingCollection: 45000000,
      overdueAmount: 8500000,
      totalBookings: 125,
      pendingBookings: 15,
      avgDealSize: 8500000,
      collectionRate: 75.5,
      topProjects: [
        { name: 'Prestige Lakeside', revenue: 45000000, bookings: 35 },
        { name: 'Brigade Gateway', revenue: 35000000, bookings: 28 },
        { name: 'Urban Heights', revenue: 25000000, bookings: 22 },
        { name: 'Sobha Dream Acres', revenue: 20000000, bookings: 18 },
      ],
      monthlyTrend: [
        { month: 'Oct', revenue: 8500000, collections: 9200000 },
        { month: 'Nov', revenue: 9200000, collections: 8800000 },
        { month: 'Dec', revenue: 11500000, collections: 10500000 },
        { month: 'Jan', revenue: 10800000, collections: 12000000 },
        { month: 'Feb', revenue: 12500000, collections: 11800000 },
        { month: 'Mar', revenue: 13200000, collections: 12500000 },
      ],
    };

    return NextResponse.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Error fetching finance stats:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch finance stats' },
      { status: 500 }
    );
  }
}
