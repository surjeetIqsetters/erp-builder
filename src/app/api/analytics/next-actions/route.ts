/**
 * GET /api/analytics/next-actions
 * 
 * Returns recommended next actions for sales agents
 * Uses decision tree algorithm for action prioritization
 */

import { NextRequest, NextResponse } from 'next/server';
import { SQLAnalyticsService } from '@/lib/analytics/sql-analytics';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const agentId = searchParams.get('agentId') || undefined;
    const projectId = searchParams.get('projectId') || undefined;
    const action = searchParams.get('action') || undefined;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20;
    
    const actions = await SQLAnalyticsService.getNextBestActions({
      agentId,
      projectId,
      action,
      limit
    });
    
    // Group by action type for summary
    const actionSummary = actions.reduce((acc, item) => {
      acc[item.recommended_action] = (acc[item.recommended_action] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return NextResponse.json({
      success: true,
      data: {
        actions,
        summary: {
          total: actions.length,
          byActionType: actionSummary,
          urgentCount: actions.filter(a => a.followup_urgency >= 80).length
        },
        algorithm: 'decision-tree',
        actionTypes: [
          'URGENT_CALL',
          'FOLLOW_UP_TODAY', 
          'RE_ENGAGEMENT_CALL',
          'SCHEDULE_SITE_VISIT',
          'NEGOTIATION_FOLLOWUP',
          'HOT_LEAD_NURTURE',
          'INITIAL_CONTACT',
          'CALL_BACK_DIFFERENT_TIME',
          'STANDARD_FOLLOWUP',
          'NURTURE_SEQUENCE'
        ]
      },
      meta: {
        generatedAt: new Date().toISOString(),
        filters: { agentId, projectId, action, limit }
      }
    });
    
  } catch (error) {
    console.error('Next actions API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch next actions' },
      { status: 500 }
    );
  }
}
