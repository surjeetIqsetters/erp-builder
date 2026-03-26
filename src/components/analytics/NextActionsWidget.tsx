'use client';

import React from 'react';
import { useNextActions, type NextAction } from '@/hooks/use-analytics';

interface NextActionsWidgetProps {
  agentId?: string;
  projectId?: string;
  limit?: number;
  onActionClick?: (action: NextAction) => void;
}

const getActionIcon = (action: string) => {
  switch (action) {
    case 'URGENT_CALL': return 'red';
    case 'FOLLOW_UP_TODAY': return 'orange';
    case 'RE_ENGAGEMENT_CALL': return 'yellow';
    case 'SCHEDULE_SITE_VISIT': return 'blue';
    case 'NEGOTIATION_FOLLOWUP': return 'indigo';
    case 'HOT_LEAD_NURTURE': return 'purple';
    case 'INITIAL_CONTACT': return 'green';
    case 'CALL_BACK_DIFFERENT_TIME': return 'pink';
    case 'STANDARD_FOLLOWUP': return 'gray';
    default: return 'gray';
  }
};

const getActionLabel = (action: string) => {
  return action.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
};

const getUrgencyColor = (urgency: number) => {
  if (urgency >= 80) return 'text-red-600 bg-red-50';
  if (urgency >= 60) return 'text-orange-600 bg-orange-50';
  if (urgency >= 40) return 'text-yellow-600 bg-yellow-50';
  return 'text-gray-600 bg-gray-50';
};

function ActionRow({ action, onClick }: { action: NextAction; onClick?: () => void }) {
  const color = getActionIcon(action.recommended_action);
  
  return (
    <div 
      className={`p-4 hover:bg-gray-50 cursor-pointer border-l-4 border-${color}-500`}
      onClick={onClick}
    >
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className={`px-2 py-1 text-xs font-semibold rounded text-white bg-${color}-500`}>
              {getActionLabel(action.recommended_action)}
            </span>
            {action.followup_urgency >= 80 && (
              <span className="px-2 py-0.5 text-xs font-medium rounded bg-red-100 text-red-800">
                URGENT
              </span>
            )}
          </div>
          
          <div className="text-sm font-medium text-gray-900 mb-1">
            {action.lead_name || `Lead ${action.lead_id.slice(0, 8)}...`}
          </div>
          
          <div className="text-xs text-gray-500 mb-2">
            {action.action_reason}
          </div>
          
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span>📞 {action.phone}</span>
            <span>📍 {action.stage}</span>
            <span>⏰ {action.days_since_contact} days ago</span>
            {action.next_follow_up && (
              <span>📅 Due: {new Date(action.next_follow_up).toLocaleDateString()}</span>
            )}
          </div>
        </div>
        
        <div className="text-right">
          <div className={`px-3 py-1 rounded-full text-sm font-bold ${getUrgencyColor(action.followup_urgency)}`}>
            {action.followup_urgency}
          </div>
          <div className="text-xs text-gray-400 mt-1">Priority</div>
        </div>
      </div>
    </div>
  );
}

export function NextActionsWidget({
  agentId,
  projectId,
  limit = 20,
  onActionClick
}: NextActionsWidgetProps) {
  const { data, isLoading, error, refetch } = useNextActions({
    agentId,
    projectId,
    limit,
    refreshInterval: 30000 // Refresh every 30 seconds
  });

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow p-4">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-gray-100 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-4">
        <div className="text-red-600">Error loading actions: {error.message}</div>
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

  const urgentActions = data.actions.filter(a => a.followup_urgency >= 80);
  const todayActions = data.actions.filter(a => a.followup_urgency >= 60 && a.followup_urgency < 80);

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Next Actions</h3>
          <button
            onClick={refetch}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            Refresh
          </button>
        </div>
        
        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-3 bg-red-50 rounded-lg">
            <div className="text-2xl font-bold text-red-600">{urgentActions.length}</div>
            <div className="text-xs text-red-600 font-medium">Urgent</div>
          </div>
          <div className="text-center p-3 bg-orange-50 rounded-lg">
            <div className="text-2xl font-bold text-orange-600">{todayActions.length}</div>
            <div className="text-xs text-orange-600 font-medium">Today</div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-600">{data.summary.total}</div>
            <div className="text-xs text-gray-600 font-medium">Total</div>
          </div>
        </div>
      </div>

      {/* Action type breakdown */}
      <div className="p-3 bg-gray-50 border-b">
        <div className="text-xs text-gray-500 mb-2">Action Types:</div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(data.summary.byActionType).map(([type, count]) => (
            <span key={type} className="px-2 py-1 text-xs bg-white rounded border">
              {getActionLabel(type)}: <strong>{count}</strong>
            </span>
          ))}
        </div>
      </div>

      {/* Actions list */}
      <div className="divide-y max-h-[500px] overflow-y-auto">
        {data.actions.map((action) => (
          <ActionRow 
            key={action.lead_id} 
            action={action} 
            onClick={() => onActionClick?.(action)}
          />
        ))}
      </div>

      {/* Algorithm info */}
      <div className="p-3 bg-gray-50 text-xs text-gray-500">
        Algorithm: {data.algorithm}
      </div>
    </div>
  );
}

export default NextActionsWidget;
