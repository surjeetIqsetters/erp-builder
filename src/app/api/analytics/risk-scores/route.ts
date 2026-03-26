/**
 * GET /api/analytics/risk-scores
 * 
 * Returns payment risk scores for customers
 * Uses multi-factor risk scoring algorithm (0-100)
 */

import { NextRequest, NextResponse } from 'next/server';
import { SQLAnalyticsService } from '@/lib/analytics/sql-analytics';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const riskCategory = searchParams.get('riskCategory') as 'HIGH' | 'MEDIUM' | 'LOW' | undefined;
    const projectId = searchParams.get('projectId') || undefined;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50;
    
    const riskScores = await SQLAnalyticsService.getPaymentRiskScores({
      riskCategory,
      projectId,
      limit
    });
    
    // Calculate summary statistics
    const summary = {
      total: riskScores.length,
      highRisk: riskScores.filter(r => r.risk_category === 'HIGH').length,
      mediumRisk: riskScores.filter(r => r.risk_category === 'MEDIUM').length,
      lowRisk: riskScores.filter(r => r.risk_category === 'LOW').length,
      totalOutstanding: riskScores.reduce((sum, r) => sum + (r.total_late_fees || 0), 0),
      avgRiskScore: riskScores.length > 0 
        ? Math.round(riskScores.reduce((sum, r) => sum + r.total_risk_score, 0) / riskScores.length * 10) / 10
        : 0
    };
    
    // Get top risky customers
    const topRisky = riskScores
      .filter(r => r.risk_category === 'HIGH')
      .slice(0, 5)
      .map(r => ({
        customer_id: r.customer_id,
        customer_name: r.customer_name,
        risk_score: r.total_risk_score,
        overdue_count: r.overdue_count,
        avg_days_overdue: r.avg_days_overdue
      }));
    
    return NextResponse.json({
      success: true,
      data: {
        customers: riskScores,
        summary,
        topRisky,
        algorithm: 'multi-factor-risk-scoring',
        riskFactors: ['payment_history', 'delay_severity', 'recency', 'financial_indicators']
      },
      meta: {
        generatedAt: new Date().toISOString(),
        filters: { riskCategory, projectId, limit }
      }
    });
    
  } catch (error) {
    console.error('Risk scores API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch risk scores' },
      { status: 500 }
    );
  }
}
