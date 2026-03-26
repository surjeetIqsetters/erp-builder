import { NextRequest, NextResponse } from 'next/server';
import { reportService } from '@/services/report.service';

// GET /api/reports/sales - Get sales report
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
    const salesReport = await reportService.getSalesReport(filter);

    return NextResponse.json({
      success: true,
      data: salesReport,
      meta: {
        generatedAt: new Date().toISOString(),
        filters: filter,
        source: 'database'
      }
    });
  } catch (error) {
    console.error('Error fetching sales report:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch sales report' },
      { status: 500 }
    );
  }
}
