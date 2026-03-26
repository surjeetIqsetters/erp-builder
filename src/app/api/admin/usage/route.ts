import { NextRequest, NextResponse } from 'next/server';

// GET /api/admin/usage - Get usage statistics
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'month';

    // Mock usage stats
    const stats = {
      totalUsers: 1250,
      activeUsers: 892,
      apiCalls: 1250000,
      storageUsed: 125000000000, // 125GB in bytes
      bandwidthUsed: 450000000000, // 450GB in bytes
      newSignups: 45,
      churnRate: 2.3,
      mrr: 12500000, // Monthly Recurring Revenue
    };

    // Mock usage data for charts
    const usage = [
      { date: '2024-03-01', users: 856, apiCalls: 42000 },
      { date: '2024-03-02', users: 862, apiCalls: 45000 },
      { date: '2024-03-03', users: 858, apiCalls: 43000 },
      { date: '2024-03-04', users: 870, apiCalls: 48000 },
      { date: '2024-03-05', users: 875, apiCalls: 51000 },
      { date: '2024-03-06', users: 882, apiCalls: 49000 },
      { date: '2024-03-07', users: 892, apiCalls: 52000 },
    ];

    // Top features usage
    const featureUsage = [
      { feature: 'Dashboard', usage: 892 },
      { feature: 'Lead Management', usage: 756 },
      { feature: 'Property Management', usage: 623 },
      { feature: 'Document Management', usage: 589 },
      { feature: 'Reports', usage: 456 },
    ];

    return NextResponse.json({
      success: true,
      data: {
        stats,
        usage,
        featureUsage,
      },
    });
  } catch (error) {
    console.error('Error fetching usage stats:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch usage stats' },
      { status: 500 }
    );
  }
}
