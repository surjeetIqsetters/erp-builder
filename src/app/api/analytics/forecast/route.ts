/**
 * GET /api/analytics/forecast
 * 
 * Returns sales forecast using Linear Regression algorithm
 * Provides trend analysis and future predictions
 */

import { NextRequest, NextResponse } from 'next/server';
import { SQLAnalyticsService } from '@/lib/analytics/sql-analytics';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const days = searchParams.get('days') ? parseInt(searchParams.get('days')!) : 30;
    
    // Get the base forecast
    const forecast = await SQLAnalyticsService.getSalesForecast();
    
    // Get predictions for future days
    const predictions = await SQLAnalyticsService.getRevenuePredictions(days);
    
    // Calculate summary statistics
    const avgPredictedRevenue = predictions.length > 0
      ? predictions.reduce((sum, p) => sum + p.predicted_revenue, 0) / predictions.length
      : 0;
    
    const totalPredictedRevenue = predictions.reduce((sum, p) => sum + p.predicted_revenue, 0);
    
    // Model quality assessment
    const modelQuality = {
      r_squared: forecast.r_squared,
      reliability: forecast.r_squared >= 0.7 ? 'HIGH' : forecast.r_squared >= 0.4 ? 'MEDIUM' : 'LOW',
      sample_size: forecast.sample_size,
      sufficient_data: forecast.sample_size >= 30
    };
    
    // Trend interpretation
    const trendAnalysis = {
      direction: forecast.trend_direction,
      daily_slope: forecast.slope,
      daily_change_pct: forecast.avg_daily_revenue > 0 
        ? (forecast.slope / forecast.avg_daily_revenue * 100).toFixed(2) + '%'
        : '0%',
      interpretation: forecast.trend_direction === 'UPWARD' 
        ? 'Revenue is trending upward. Consider increasing inventory and staffing.'
        : forecast.trend_direction === 'DOWNWARD'
        ? 'Revenue is trending downward. Review sales strategies and marketing.'
        : 'Revenue is stable. Maintain current operations.'
    };
    
    return NextResponse.json({
      success: true,
      data: {
        model: {
          type: 'LINEAR_REGRESSION',
          equation: `y = ${forecast.slope.toFixed(2)}x + ${forecast.intercept.toFixed(2)}`,
          slope: forecast.slope,
          intercept: forecast.intercept,
          avg_daily_revenue: forecast.avg_daily_revenue,
          stddev_revenue: forecast.stddev_revenue
        },
        trend: trendAnalysis,
        predictions: predictions.slice(0, days),
        summary: {
          days_forecasted: days,
          total_predicted_revenue: totalPredictedRevenue,
          avg_daily_revenue: avgPredictedRevenue,
          confidence_interval: `±${(2 * forecast.stddev_revenue).toFixed(0)}`
        },
        modelQuality,
        algorithm: 'ordinary-least-squares-regression',
        interpretation: {
          slope_positive: 'Each day, revenue increases by the slope amount on average',
          r_squared_high: 'Model explains most of the variance (reliable)',
          r_squared_low: 'High variability in data (less reliable forecast)'
        }
      },
      meta: {
        generatedAt: new Date().toISOString(),
        historical_days: forecast.sample_size,
        forecast_days: days
      }
    });
    
  } catch (error) {
    console.error('Forecast API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate forecast' },
      { status: 500 }
    );
  }
}
