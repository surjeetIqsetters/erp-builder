'use client';

import React from 'react';
import { useLeadScores, type LeadScore } from '@/hooks/use-analytics';

interface LeadScoringWidgetProps {
  agentId?: string;
  projectId?: string;
  limit?: number;
  showDetails?: boolean;
}

const getTemperatureColor = (temp: string) => {
  switch (temp) {
    case 'HOT': return 'bg-red-100 text-red-800 border-red-200';
    case 'WARM': return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'COLD': return 'bg-blue-100 text-blue-800 border-blue-200';
    default: return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

const getScoreBarColor = (score: number) => {
  if (score >= 75) return 'bg-red-500';
  if (score >= 50) return 'bg-orange-500';
  if (score >= 25) return 'bg-blue-500';
  return 'bg-gray-400';
};

function LeadScoreRow({ lead, showDetails }: { lead: LeadScore; showDetails: boolean }) {
  return (
    <div className="p-3 hover:bg-gray-50">
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className={`px-2 py-0.5 text-xs font-medium rounded border ${getTemperatureColor(lead.temperature)}`}>
              {lead.temperature}
            </span>
            <span className="text-sm font-medium text-gray-900">
              {lead.lead_id.slice(0, 8)}...
            </span>
            <span className="text-xs text-gray-500">{lead.lead_stage}</span>
          </div>
          
          {showDetails && (
            <div className="grid grid-cols-5 gap-1 mt-2 text-xs">
              <div className="text-center">
                <div className="font-medium">{lead.recency_score}</div>
                <div className="text-gray-400">Recency</div>
              </div>
              <div className="text-center">
                <div className="font-medium">{lead.engagement_score}</div>
                <div className="text-gray-400">Engage</div>
              </div>
              <div className="text-center">
                <div className="font-medium">{lead.source_score}</div>
                <div className="text-gray-400">Source</div>
              </div>
              <div className="text-center">
                <div className="font-medium">{lead.budget_score}</div>
                <div className="text-gray-400">Budget</div>
              </div>
              <div className="text-center">
                <div className="font-medium">{lead.stage_score}</div>
                <div className="text-gray-400">Stage</div>
              </div>
            </div>
          )}
        </div>
        
        <div className="text-right">
          <div className="text-lg font-bold text-gray-900">{lead.total_score}</div>
          <div className="w-20 bg-gray-200 rounded-full h-2 mt-1">
            <div 
              className={`h-2 rounded-full ${getScoreBarColor(lead.total_score)}`}
              style={{ width: `${lead.total_score}%` }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LeadScoringWidget({
  agentId,
  projectId,
  limit = 10,
  showDetails = true
}: LeadScoringWidgetProps) {
  const { data, isLoading, error, refetch } = useLeadScores({
    agentId,
    projectId,
    limit,
    refreshInterval: 60000 // Refresh every minute
  });

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow p-4">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-gray-100 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-4">
        <div className="text-red-600">Error loading lead scores: {error.message}</div>
        <button
          onClick={refetch}
          className="mt-2 text-blue-600 hover:underline text-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header with summary */}
      <div className="p-4 border-b">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Lead Scores</h3>
          <button
            onClick={refetch}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            Refresh
          </button>
        </div>
        
        {/* Temperature summary */}
        <div className="grid grid-cols-4 gap-2">
          <div className="text-center p-2 bg-red-50 rounded">
            <div className="text-2xl font-bold text-red-600">{data.summary.hot}</div>
            <div className="text-xs text-red-600">HOT</div>
          </div>
          <div className="text-center p-2 bg-orange-50 rounded">
            <div className="text-2xl font-bold text-orange-600">{data.summary.warm}</div>
            <div className="text-xs text-orange-600">WARM</div>
          </div>
          <div className="text-center p-2 bg-blue-50 rounded">
            <div className="text-2xl font-bold text-blue-600">{data.summary.cold}</div>
            <div className="text-xs text-blue-600">COLD</div>
          </div>
          <div className="text-center p-2 bg-gray-50 rounded">
            <div className="text-2xl font-bold text-gray-600">{data.summary.avgScore}</div>
            <div className="text-xs text-gray-600">AVG SCORE</div>
          </div>
        </div>
      </div>

      {/* Lead list */}
      <div className="divide-y max-h-96 overflow-y-auto">
        {data.leads.map((lead) => (
          <LeadScoreRow key={lead.lead_id} lead={lead} showDetails={showDetails} />
        ))}
      </div>

      {/* Algorithm info */}
      <div className="p-3 bg-gray-50 text-xs text-gray-500">
        Algorithm: {data.algorithm} | Factors: {data.scoreFactors.join(', ')}
      </div>
    </div>
  );
}

export default LeadScoringWidget;
