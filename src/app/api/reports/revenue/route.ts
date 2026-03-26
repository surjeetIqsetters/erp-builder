import { NextRequest, NextResponse } from 'next/server';
import { reportService } from '@/services/report.service';

// GET /api/reports/revenue - Get revenue report
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const projectId = searchParams.get('projectId');

    const filter = {
      projectId: projectId || undefined,
      dateRange: startDate && endDate ? {
        startDate: new Date(startDate),
        endDate: new Date(endDate)
      } : undefined
    };

    // Use real report service
    const revenueReport = await reportService.getRevenueReport(filter);

    return NextResponse.json({
      success: true,
      data: revenueReport,
      meta: {
        generatedAt: new Date().toISOString(),
        filters: filter,
        source: 'database'
      }
    });
  } catch (error) {
    console.error('Error fetching revenue report:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch revenue report' },
      { status: 500 }
    );
  }
}
