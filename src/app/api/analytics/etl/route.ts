/**
 * POST /api/analytics/etl
 * 
 * Triggers ETL (Extract, Transform, Load) process
 * to populate analytics data warehouse
 * 
 * GET /api/analytics/etl
 * 
 * Returns ETL status and statistics
 */

import { NextRequest, NextResponse } from 'next/server';
import { AnalyticsETLService } from '@/lib/analytics/etl-service';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const full = searchParams.get('full') === 'true';
    
    if (full) {
      // Run full ETL
      console.log('Starting full ETL process...');
      await AnalyticsETLService.runFullETL();
      
      return NextResponse.json({
        success: true,
        message: 'Full ETL completed successfully',
        timestamp: new Date().toISOString()
      });
    } else {
      // Run incremental ETL (just update today's data)
      console.log('Starting incremental ETL...');
      
      await AnalyticsETLService.initializeTables();
      await AnalyticsETLService.runAggregations();
      
      return NextResponse.json({
        success: true,
        message: 'Incremental ETL completed successfully',
        timestamp: new Date().toISOString()
      });
    }
    
  } catch (error: any) {
    console.error('ETL error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'ETL failed' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Get analytics table stats
    const [
      dateCount,
      projectCount,
      agentCount,
      customerCount,
      leadEventCount,
      bookingCount,
      paymentCount,
      dailyMetricsCount
    ] = await Promise.all([
      db.$queryRaw`SELECT COUNT(*) as count FROM dim_date`.then((r: any) => r[0]?.count || 0),
      db.$queryRaw`SELECT COUNT(*) as count FROM dim_project`.then((r: any) => r[0]?.count || 0),
      db.$queryRaw`SELECT COUNT(*) as count FROM dim_agent`.then((r: any) => r[0]?.count || 0),
      db.$queryRaw`SELECT COUNT(*) as count FROM dim_customer`.then((r: any) => r[0]?.count || 0),
      db.$queryRaw`SELECT COUNT(*) as count FROM fact_lead_event`.then((r: any) => r[0]?.count || 0),
      db.$queryRaw`SELECT COUNT(*) as count FROM fact_booking`.then((r: any) => r[0]?.count || 0),
      db.$queryRaw`SELECT COUNT(*) as count FROM fact_payment`.then((r: any) => r[0]?.count || 0),
      db.$queryRaw`SELECT COUNT(*) as count FROM agg_daily_metrics`.then((r: any) => r[0]?.count || 0)
    ]);
    
    const totalRecords = dateCount + projectCount + agentCount + customerCount + 
                         leadEventCount + bookingCount + paymentCount + dailyMetricsCount;
    
    return NextResponse.json({
      success: true,
      data: {
        status: totalRecords > 0 ? 'POPULATED' : 'EMPTY',
        tables: {
          dim_date: dateCount,
          dim_project: projectCount,
          dim_agent: agentCount,
          dim_customer: customerCount,
          fact_lead_event: leadEventCount,
          fact_booking: bookingCount,
          fact_payment: paymentCount,
          agg_daily_metrics: dailyMetricsCount
        },
        totalRecords,
        lastChecked: new Date().toISOString()
      }
    });
    
  } catch (error: any) {
    // Tables might not exist yet
    return NextResponse.json({
      success: true,
      data: {
        status: 'NOT_INITIALIZED',
        message: 'Analytics tables not yet created. Run POST /api/analytics/etl to initialize.',
        tables: {},
        totalRecords: 0
      }
    });
  }
}
