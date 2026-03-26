/**
 * ============================================
 * REPORTS API ENDPOINT
 * ============================================
 * 
 * Comprehensive analytics and reporting endpoints
 */

import { NextRequest, NextResponse } from 'next/server';
import { reportService } from '@/services/report.service';
import { AppError, ValidationError } from '@/lib/core/errors';

/**
 * GET /api/reports/[type]
 * Get various report types
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ type: string }> }
) {
  try {
    const { type } = await params;
    const searchParams = request.nextUrl.searchParams;
    
    // Parse date range
    const startDate = searchParams.get('startDate') 
      ? new Date(searchParams.get('startDate')!)
      : undefined;
    const endDate = searchParams.get('endDate')
      ? new Date(searchParams.get('endDate')!)
      : undefined;
    
    const projectId = searchParams.get('projectId') || undefined;
    const userId = searchParams.get('userId') || undefined;
    const channelPartnerId = searchParams.get('channelPartnerId') || undefined;

    const filter = {
      projectId,
      userId,
      channelPartnerId,
      dateRange: startDate && endDate ? { startDate, endDate } : undefined,
    };

    let report;

    switch (type) {
      case 'sales':
        report = await reportService.getSalesReport(filter);
        break;
      
      case 'revenue':
        report = await reportService.getRevenueReport(filter);
        break;
      
      case 'inventory':
        report = await reportService.getInventoryReport(filter);
        break;
      
      case 'team':
        report = await reportService.getTeamPerformanceReport(filter);
        break;
      
      case 'channel-partners':
        report = await reportService.getChannelPartnerReport(filter);
        break;
      
      case 'dashboard':
        report = await reportService.getDashboardStats(projectId);
        break;
      
      case 'aging':
        report = await reportService.getAgingReport({
          asOfDate: searchParams.get('asOfDate') ? new Date(searchParams.get('asOfDate')!) : undefined,
          projectId,
          customerId: searchParams.get('customerId') || undefined,
          includeDetails: searchParams.get('includeDetails') === 'true',
        });
        break;
      
      case 'collection-summary':
        report = await reportService.getCollectionSummary({
          period: (searchParams.get('period') as 'daily' | 'weekly' | 'monthly' | 'quarterly') || 'monthly',
          dateFrom: new Date(searchParams.get('dateFrom') || new Date().toISOString()),
          dateTo: new Date(searchParams.get('dateTo') || new Date().toISOString()),
          projectId,
        });
        break;
      
      default:
        throw new ValidationError(`Unknown report type: ${type}`);
    }

    return NextResponse.json({
      success: true,
      data: report,
      meta: {
        type,
        generatedAt: new Date().toISOString(),
        filters: filter,
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(error.toJSON(), { status: error.httpStatus });
    }
    
    return NextResponse.json(
      { success: false, error: { message: 'Internal server error' } },
      { status: 500 }
    );
  }
}
