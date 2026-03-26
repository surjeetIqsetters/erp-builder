/**
 * GET /api/analytics/agent-performance
 * 
 * Returns agent performance scores using multi-dimensional scoring
 * Combines activity, effectiveness, and target achievement metrics
 */

import { NextRequest, NextResponse } from 'next/server';
import { SQLAnalyticsService } from '@/lib/analytics/sql-analytics';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const agentId = searchParams.get('agentId') || undefined;
    const team = searchParams.get('team') || undefined;
    const minScore = searchParams.get('minScore') ? parseInt(searchParams.get('minScore')!) : undefined;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50;
    
    const agents = await SQLAnalyticsService.getAgentPerformance({
      agentId,
      team,
      minScore
    });
    
    // Limit results
    const limitedAgents = agents.slice(0, limit);
    
    // Calculate team statistics
    const teamStats = {
      totalAgents: limitedAgents.length,
      avgCompositeScore: limitedAgents.length > 0
        ? Math.round(limitedAgents.reduce((sum, a) => sum + a.composite_score, 0) / limitedAgents.length * 10) / 10
        : 0,
      avgActivityScore: limitedAgents.length > 0
        ? Math.round(limitedAgents.reduce((sum, a) => sum + a.activity_score, 0) / limitedAgents.length * 10) / 10
        : 0,
      avgEffectivenessScore: limitedAgents.length > 0
        ? Math.round(limitedAgents.reduce((sum, a) => sum + a.effectiveness_score, 0) / limitedAgents.length * 10) / 10
        : 0,
      totalRevenue: limitedAgents.reduce((sum, a) => sum + a.revenue_this_month, 0),
      totalBookings: limitedAgents.reduce((sum, a) => sum + a.bookings_this_month, 0),
      targetAchievement: limitedAgents.length > 0
        ? Math.round(limitedAgents.reduce((sum, a) => sum + a.target_achievement_pct, 0) / limitedAgents.length * 10) / 10
        : 0
    };
    
    // Identify top performers
    const topPerformers = limitedAgents.slice(0, 3).map((a, index) => ({
      rank: index + 1,
      agent_id: a.agent_id,
      agent_name: a.agent_name,
      composite_score: a.composite_score,
      revenue_this_month: a.revenue_this_month,
      bookings_this_month: a.bookings_this_month,
      target_achievement_pct: a.target_achievement_pct
    }));
    
    // Identify agents needing attention (score < 50)
    const needsAttention = limitedAgents
      .filter(a => a.composite_score < 50)
      .map(a => ({
        agent_id: a.agent_id,
        agent_name: a.agent_name,
        composite_score: a.composite_score,
        issues: [
          a.activity_score < 40 ? 'Low activity' : null,
          a.effectiveness_score < 40 ? 'Low effectiveness' : null,
          a.target_achievement_pct < 50 ? 'Below target' : null
        ].filter(Boolean)
      }));
    
    // Score distribution
    const scoreDistribution = {
      excellent: limitedAgents.filter(a => a.composite_score >= 80).length,
      good: limitedAgents.filter(a => a.composite_score >= 60 && a.composite_score < 80).length,
      average: limitedAgents.filter(a => a.composite_score >= 40 && a.composite_score < 60).length,
      poor: limitedAgents.filter(a => a.composite_score < 40).length
    };
    
    return NextResponse.json({
      success: true,
      data: {
        agents: limitedAgents,
        teamStats,
        topPerformers,
        needsAttention,
        scoreDistribution,
        algorithm: 'multi-dimensional-performance-scoring',
        scoringDimensions: {
          activity: {
            weight: '30%',
            metrics: ['calls', 'emails', 'meetings', 'site_visits']
          },
          effectiveness: {
            weight: '40%',
            metrics: ['conversion_rate', 'response_time', 'lead_qualification']
          },
          targetAchievement: {
            weight: '30%',
            metrics: ['revenue_vs_target', 'bookings_vs_target']
          }
        }
      },
      meta: {
        generatedAt: new Date().toISOString(),
        filters: { agentId, team, minScore, limit },
        period: 'Last 30/90 days'
      }
    });
    
  } catch (error) {
    console.error('Agent performance API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch agent performance' },
      { status: 500 }
    );
  }
}
