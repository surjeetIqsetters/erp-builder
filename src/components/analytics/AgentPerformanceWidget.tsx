'use client';

import React from 'react';
import { useAgentPerformance, type AgentPerformanceData } from '@/hooks/use-analytics';

interface AgentPerformanceWidgetProps {
  team?: string;
  limit?: number;
  showDetails?: boolean;
}

const getScoreColor = (score: number) => {
  if (score >= 80) return 'text-green-600 bg-green-50';
  if (score >= 60) return 'text-blue-600 bg-blue-50';
  if (score >= 40) return 'text-yellow-600 bg-yellow-50';
  return 'text-red-600 bg-red-50';
};

const getRankBadge = (rank: number) => {
  if (rank === 1) return 'bg-yellow-400 text-yellow-900';
  if (rank === 2) return 'bg-gray-300 text-gray-700';
  if (rank === 3) return 'bg-orange-400 text-orange-900';
  return 'bg-gray-100 text-gray-600';
};

function AgentRow({ agent, rank }: { agent: AgentPerformanceData; rank: number }) {
  return (
    <div className="p-4 hover:bg-gray-50 flex items-center gap-4">
      {/* Rank */}
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${getRankBadge(rank)}`}>
        {rank}
      </div>
      
      {/* Agent info */}
      <div className="flex-1">
        <div className="font-medium text-gray-900">{agent.agent_name}</div>
        <div className="text-xs text-gray-500">
          {agent.role.replace('_', ' ')} {agent.team && `• ${agent.team}`}
        </div>
      </div>
      
      {/* Metrics */}
      <div className="flex gap-6 text-sm">
        <div className="text-center">
          <div className="font-medium text-gray-900">{agent.calls_30d}</div>
          <div className="text-xs text-gray-400">Calls</div>
        </div>
        <div className="text-center">
          <div className="font-medium text-gray-900">{agent.conversion_rate.toFixed(1)}%</div>
          <div className="text-xs text-gray-400">Conv.</div>
        </div>
        <div className="text-center">
          <div className="font-medium text-gray-900">{agent.bookings_this_month}</div>
          <div className="text-xs text-gray-400">Bookings</div>
        </div>
        <div className="text-center">
          <div className="font-medium text-gray-900">₹{(agent.revenue_this_month / 100000).toFixed(1)}L</div>
          <div className="text-xs text-gray-400">Revenue</div>
        </div>
      </div>
      
      {/* Score */}
      <div className={`px-4 py-2 rounded-lg ${getScoreColor(agent.composite_score)}`}>
        <div className="text-xl font-bold">{Math.round(agent.composite_score)}</div>
        <div className="text-xs text-center">Score</div>
      </div>
    </div>
  );
}

export function AgentPerformanceWidget({
  team,
  limit = 10,
  showDetails = true
}: AgentPerformanceWidgetProps) {
  const { data, isLoading, error, refetch } = useAgentPerformance({
    team,
    limit,
    refreshInterval: 300000 // Refresh every 5 minutes
  });

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow p-4">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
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
        <div className="text-red-600">Error: {error.message}</div>
        <button onClick={refetch} className="mt-2 text-blue-600 hover:underline text-sm">
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header with team stats */}
      <div className="p-4 border-b">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Agent Performance</h3>
          <button onClick={refetch} className="text-sm text-blue-600 hover:text-blue-800">
            Refresh
          </button>
        </div>
        
        {/* Team summary */}
        <div className="grid grid-cols-4 gap-3">
          <div className="text-center p-2 bg-gray-50 rounded">
            <div className="text-xl font-bold text-gray-900">{data.teamStats.totalAgents}</div>
            <div className="text-xs text-gray-500">Agents</div>
          </div>
          <div className="text-center p-2 bg-gray-50 rounded">
            <div className="text-xl font-bold text-gray-900">{data.teamStats.avgCompositeScore.toFixed(0)}</div>
            <div className="text-xs text-gray-500">Avg Score</div>
          </div>
          <div className="text-center p-2 bg-gray-50 rounded">
            <div className="text-xl font-bold text-gray-900">₹{(data.teamStats.totalRevenue / 10000000).toFixed(2)}Cr</div>
            <div className="text-xs text-gray-500">Total Revenue</div>
          </div>
          <div className="text-center p-2 bg-gray-50 rounded">
            <div className="text-xl font-bold text-gray-900">{data.teamStats.targetAchievement.toFixed(0)}%</div>
            <div className="text-xs text-gray-500">Target Hit</div>
          </div>
        </div>
      </div>

      {/* Score distribution */}
      <div className="p-3 bg-gray-50 border-b flex gap-2">
        <span className="text-xs text-gray-500">Distribution:</span>
        <span className="px-2 py-0.5 text-xs bg-green-100 text-green-800 rounded">
          Excellent (80+): {data.scoreDistribution.excellent}
        </span>
        <span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-800 rounded">
          Good (60-79): {data.scoreDistribution.good}
        </span>
        <span className="px-2 py-0.5 text-xs bg-yellow-100 text-yellow-800 rounded">
          Avg (40-59): {data.scoreDistribution.average}
        </span>
        <span className="px-2 py-0.5 text-xs bg-red-100 text-red-800 rounded">
          Poor (&lt;40): {data.scoreDistribution.poor}
        </span>
      </div>

      {/* Top performers */}
      <div className="p-3 border-b bg-yellow-50">
        <div className="text-xs text-yellow-700 font-medium mb-2">Top Performers</div>
        <div className="flex gap-4">
          {data.topPerformers.map((performer) => (
            <div key={performer.agent_id} className="flex items-center gap-2">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${getRankBadge(performer.rank)}`}>
                {performer.rank}
              </span>
              <span className="text-sm font-medium">{performer.agent_name}</span>
              <span className="text-xs text-gray-500">({performer.composite_score.toFixed(0)})</span>
            </div>
          ))}
        </div>
      </div>

      {/* Needs attention */}
      {data.needsAttention.length > 0 && (
        <div className="p-3 border-b bg-red-50">
          <div className="text-xs text-red-700 font-medium mb-2">Needs Attention</div>
          <div className="flex flex-wrap gap-2">
            {data.needsAttention.map((agent) => (
              <span key={agent.agent_id} className="px-2 py-1 text-xs bg-white rounded border">
                {agent.agent_name} ({agent.composite_score.toFixed(0)}): {agent.issues.join(', ')}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Leaderboard */}
      <div className="divide-y max-h-96 overflow-y-auto">
        {data.agents.map((agent, i) => (
          <AgentRow key={agent.agent_id} agent={agent} rank={i + 1} />
        ))}
      </div>

      {/* Algorithm info */}
      <div className="p-3 bg-gray-50 text-xs text-gray-500">
        Algorithm: {data.algorithm} | Dimensions: Activity (30%), Effectiveness (40%), Target (30%)
      </div>
    </div>
  );
}

export default AgentPerformanceWidget;
