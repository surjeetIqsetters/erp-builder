/**
 * GET /api/analytics/lead-scores
 * 
 * Returns lead scores with temperature classification
 * Uses multi-factor scoring algorithm (0-100 points)
 */

import { NextRequest, NextResponse } from 'next/server';
import { SQLAnalyticsService } from '@/lib/analytics/sql-analytics';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const projectId = searchParams.get('projectId') || undefined;
    const agentId = searchParams.get('agentId') || undefined;
    const temperature = searchParams.get('temperature') as 'HOT' | 'WARM' | 'COLD' | undefined;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
    
    const leadScores = await SQLAnalyticsService.getLeadScores({
      projectId,
      agentId,
      temperature,
      limit
    });
    
    // Calculate summary statistics
    const summary = {
      total: leadScores.length,
      hot: leadScores.filter(l => l.temperature === 'HOT').length,
      warm: leadScores.filter(l => l.temperature === 'WARM').length,
      cold: leadScores.filter(l => l.temperature === 'COLD').length,
      inactive: leadScores.filter(l => l.temperature === 'INACTIVE').length,
      avgScore: leadScores.length > 0 
        ? Math.round(leadScores.reduce((sum, l) => sum + l.total_score, 0) / leadScores.length * 10) / 10
        : 0
    };
    
    return NextResponse.json({
      success: true,
      data: {
        leads: leadScores,
        summary,
        algorithm: 'multi-factor-scoring',
        scoreFactors: ['recency', 'engagement', 'source_quality', 'budget_match', 'funnel_stage']
      },
      meta: {
        generatedAt: new Date().toISOString(),
        filters: { projectId, agentId, temperature, limit }
      }
    });
    
  } catch (error) {
    console.error('Lead scores API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch lead scores' },
      { status: 500 }
    );
  }
}
