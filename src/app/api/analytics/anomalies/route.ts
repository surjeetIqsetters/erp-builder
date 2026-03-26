/**
 * GET /api/analytics/anomalies
 * 
 * Returns sales anomalies detected using Z-score statistical analysis
 * Detects unusual patterns in revenue, leads, or bookings
 */

import { NextRequest, NextResponse } from 'next/server';
import { SQLAnalyticsService } from '@/lib/analytics/sql-analytics';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const projectId = searchParams.get('projectId') || undefined;
    const status = searchParams.get('status') as 'ANOMALY' | 'NORMAL' | undefined;
    const days = searchParams.get('days') ? parseInt(searchParams.get('days')!) : 7;
    
    const anomalies = await SQLAnalyticsService.getSalesAnomalies({
      projectId,
      status
    });
    
    // Filter to recent anomalies only if days specified
    const recentAnomalies = anomalies.slice(0, days);
    
    // Categorize anomalies
    const revenueAnomalies = recentAnomalies.filter(a => a.is_revenue_anomaly === 1);
    const leadAnomalies = recentAnomalies.filter(a => a.is_leads_anomaly === 1);
    const bookingAnomalies = recentAnomalies.filter(a => a.is_bookings_anomaly === 1);
    
    // Calculate summary
    const summary = {
      totalDays: recentAnomalies.length,
      anomalyDays: recentAnomalies.filter(a => a.overall_status === 'ANOMALY').length,
      normalDays: recentAnomalies.filter(a => a.overall_status === 'NORMAL').length,
      revenueAnomalies: revenueAnomalies.length,
      leadAnomalies: leadAnomalies.length,
      bookingAnomalies: bookingAnomalies.length,
      avgZScore: recentAnomalies.length > 0
        ? Math.round(recentAnomalies.reduce((sum, a) => sum + Math.abs(a.revenue_z_score), 0) / recentAnomalies.length * 100) / 100
        : 0
    };
    
    // Get extreme anomalies (|z-score| > 3)
    const extremeAnomalies = recentAnomalies.filter(a => 
      Math.abs(a.revenue_z_score) > 3 || 
      Math.abs(a.leads_z_score) > 3 || 
      Math.abs(a.bookings_z_score) > 3
    );
    
    return NextResponse.json({
      success: true,
      data: {
        anomalies: recentAnomalies,
        summary,
        extremeAnomalies,
        algorithm: 'z-score-statistical-analysis',
        thresholds: {
          warning: 2.0,  // |z| > 2 is unusual
          critical: 3.0  // |z| > 3 is extreme
        },
        interpretation: {
          positiveZ: 'Above average (good for revenue, investigate for costs)',
          negativeZ: 'Below average (concern for revenue, good for costs)',
          highZ: 'Statistically significant deviation from normal'
        }
      },
      meta: {
        generatedAt: new Date().toISOString(),
        filters: { projectId, status, days },
        dataRange: `Last ${days} days`
      }
    });
    
  } catch (error) {
    console.error('Anomalies API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch anomalies' },
      { status: 500 }
    );
  }
}
