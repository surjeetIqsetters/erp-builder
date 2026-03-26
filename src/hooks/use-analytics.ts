/**
 * ============================================
 * ANALYTICS ALGORITHMS HOOKS
 * ============================================
 * 
 * Custom hooks for SQL analytics algorithms
 */

'use client';

import { useState, useEffect, useCallback } from 'react';

const API_BASE = '/api';

// ============================================
// TYPES
// ============================================

export interface LeadScore {
  lead_id: string;
  customer_id: string | null;
  project_id: string | null;
  agent_id: string | null;
  lead_status: string;
  lead_stage: string;
  priority: string;
  recency_score: number;
  engagement_score: number;
  source_score: number;
  budget_score: number;
  stage_score: number;
  total_score: number;
  temperature: 'HOT' | 'WARM' | 'COLD' | 'INACTIVE';
  days_since_last_contact: number;
}

export interface LeadScoresResponse {
  success: boolean;
  data: {
    leads: LeadScore[];
    summary: {
      total: number;
      hot: number;
      warm: number;
      cold: number;
      inactive: number;
      avgScore: number;
    };
    algorithm: string;
    scoreFactors: string[];
  };
}

export interface NextAction {
  lead_id: string;
  lead_name: string;
  phone: string;
  email: string | null;
  agent_id: string | null;
  project_id: string | null;
  status: string;
  stage: string;
  priority: string;
  source: string;
  lead_created_at: string;
  last_contacted_at: string | null;
  next_follow_up: string | null;
  followup_urgency: number;
  days_since_contact: number;
  recommended_action: string;
  action_priority_score: number;
  action_reason: string;
}

export interface NextActionsResponse {
  success: boolean;
  data: {
    actions: NextAction[];
    summary: {
      total: number;
      byActionType: Record<string, number>;
      urgentCount: number;
    };
    algorithm: string;
    actionTypes: string[];
  };
}

export interface RiskScore {
  customer_id: string;
  customer_name: string;
  phone: string;
  email: string | null;
  segment: string | null;
  payment_history_score: number;
  delay_severity_score: number;
  recency_score: number;
  financial_score: number;
  total_risk_score: number;
  risk_category: 'HIGH' | 'MEDIUM' | 'LOW';
  total_payments: number;
  overdue_count: number;
  avg_days_overdue: number | null;
  total_late_fees: number;
}

export interface RiskScoresResponse {
  success: boolean;
  data: {
    customers: RiskScore[];
    summary: {
      total: number;
      highRisk: number;
      mediumRisk: number;
      lowRisk: number;
      totalOutstanding: number;
      avgRiskScore: number;
    };
    topRisky: Array<{
      customer_id: string;
      customer_name: string;
      risk_score: number;
      overdue_count: number;
      avg_days_overdue: number | null;
    }>;
    algorithm: string;
    riskFactors: string[];
  };
}

export interface SalesAnomaly {
  project_id: string;
  project_name: string | null;
  analysis_date: string;
  today_revenue: number;
  avg_revenue_60d: number;
  revenue_z_score: number;
  is_revenue_anomaly: number;
  today_leads: number;
  avg_leads_60d: number;
  leads_z_score: number;
  is_leads_anomaly: number;
  today_bookings: number;
  avg_bookings_60d: number;
  bookings_z_score: number;
  is_bookings_anomaly: number;
  overall_status: 'ANOMALY' | 'NORMAL';
  anomaly_description: string;
}

export interface AnomaliesResponse {
  success: boolean;
  data: {
    anomalies: SalesAnomaly[];
    summary: {
      totalDays: number;
      anomalyDays: number;
      normalDays: number;
      revenueAnomalies: number;
      leadAnomalies: number;
      bookingAnomalies: number;
      avgZScore: number;
    };
    extremeAnomalies: SalesAnomaly[];
    algorithm: string;
    thresholds: { warning: number; critical: number };
  };
}

export interface ForecastPrediction {
  date: string;
  predicted_revenue: number;
  confidence_lower: number;
  confidence_upper: number;
}

export interface ForecastResponse {
  success: boolean;
  data: {
    model: {
      type: string;
      equation: string;
      slope: number;
      intercept: number;
      avg_daily_revenue: number;
      stddev_revenue: number;
    };
    trend: {
      direction: 'UPWARD' | 'DOWNWARD' | 'STABLE';
      daily_slope: number;
      daily_change_pct: string;
      interpretation: string;
    };
    predictions: ForecastPrediction[];
    summary: {
      days_forecasted: number;
      total_predicted_revenue: number;
      avg_daily_revenue: number;
      confidence_interval: string;
    };
    modelQuality: {
      r_squared: number;
      reliability: 'HIGH' | 'MEDIUM' | 'LOW';
      sample_size: number;
      sufficient_data: boolean;
    };
  };
}

export interface AgentPerformanceData {
  agent_id: string;
  user_id: string;
  agent_name: string;
  role: string;
  team: string | null;
  department: string | null;
  target_monthly: number;
  calls_30d: number;
  emails_30d: number;
  meetings_30d: number;
  site_visits_30d: number;
  total_activities_30d: number;
  total_leads_90d: number;
  qualified_leads_90d: number;
  converted_leads_90d: number;
  avg_response_days: number;
  total_bookings_90d: number;
  total_revenue_90d: number;
  avg_deal_size: number;
  bookings_this_month: number;
  revenue_this_month: number;
  conversion_rate: number;
  revenue_per_lead: number;
  activity_score: number;
  effectiveness_score: number;
  composite_score: number;
  target_achievement_pct: number;
  performance_rank: number;
}

export interface AgentPerformanceResponse {
  success: boolean;
  data: {
    agents: AgentPerformanceData[];
    teamStats: {
      totalAgents: number;
      avgCompositeScore: number;
      avgActivityScore: number;
      avgEffectivenessScore: number;
      totalRevenue: number;
      totalBookings: number;
      targetAchievement: number;
    };
    topPerformers: Array<{
      rank: number;
      agent_id: string;
      agent_name: string;
      composite_score: number;
      revenue_this_month: number;
      bookings_this_month: number;
      target_achievement_pct: number;
    }>;
    needsAttention: Array<{
      agent_id: string;
      agent_name: string;
      composite_score: number;
      issues: string[];
    }>;
    scoreDistribution: {
      excellent: number;
      good: number;
      average: number;
      poor: number;
    };
    algorithm: string;
  };
}

// ============================================
// API CLIENT
// ============================================

async function fetchAnalytics<T>(endpoint: string, params?: Record<string, string | number | boolean | undefined>): Promise<T> {
  let url = `${API_BASE}/analytics/${endpoint}`;
  
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }
  
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
  });
  
  if (!response.ok) {
    throw new Error(`Analytics API error: ${response.status}`);
  }
  
  return response.json();
}

// ============================================
// HOOKS
// ============================================

/**
 * Hook for Lead Scoring
 * Returns leads ranked by score with temperature classification
 */
export function useLeadScores(options?: {
  projectId?: string;
  agentId?: string;
  temperature?: 'HOT' | 'WARM' | 'COLD';
  limit?: number;
  refreshInterval?: number;
}) {
  const [data, setData] = useState<LeadScoresResponse['data'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await fetchAnalytics<LeadScoresResponse>('lead-scores', {
        projectId: options?.projectId,
        agentId: options?.agentId,
        temperature: options?.temperature,
        limit: options?.limit,
      });
      setData(result.data);
      setError(null);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [options?.projectId, options?.agentId, options?.temperature, options?.limit]);
  
  useEffect(() => {
    fetchData();
    
    if (options?.refreshInterval) {
      const interval = setInterval(fetchData, options.refreshInterval);
      return () => clearInterval(interval);
    }
  }, [fetchData, options?.refreshInterval]);
  
  return { data, isLoading, error, refetch: fetchData };
}

/**
 * Hook for Next Best Actions
 * Returns recommended actions for sales agents
 */
export function useNextActions(options?: {
  agentId?: string;
  projectId?: string;
  action?: string;
  limit?: number;
  refreshInterval?: number;
}) {
  const [data, setData] = useState<NextActionsResponse['data'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await fetchAnalytics<NextActionsResponse>('next-actions', {
        agentId: options?.agentId,
        projectId: options?.projectId,
        action: options?.action,
        limit: options?.limit,
      });
      setData(result.data);
      setError(null);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [options?.agentId, options?.projectId, options?.action, options?.limit]);
  
  useEffect(() => {
    fetchData();
    
    if (options?.refreshInterval) {
      const interval = setInterval(fetchData, options.refreshInterval);
      return () => clearInterval(interval);
    }
  }, [fetchData, options?.refreshInterval]);
  
  return { data, isLoading, error, refetch: fetchData };
}

/**
 * Hook for Payment Risk Scores
 * Returns customers with payment risk assessment
 */
export function useRiskScores(options?: {
  riskCategory?: 'HIGH' | 'MEDIUM' | 'LOW';
  projectId?: string;
  limit?: number;
  refreshInterval?: number;
}) {
  const [data, setData] = useState<RiskScoresResponse['data'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await fetchAnalytics<RiskScoresResponse>('risk-scores', {
        riskCategory: options?.riskCategory,
        projectId: options?.projectId,
        limit: options?.limit,
      });
      setData(result.data);
      setError(null);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [options?.riskCategory, options?.projectId, options?.limit]);
  
  useEffect(() => {
    fetchData();
    
    if (options?.refreshInterval) {
      const interval = setInterval(fetchData, options.refreshInterval);
      return () => clearInterval(interval);
    }
  }, [fetchData, options?.refreshInterval]);
  
  return { data, isLoading, error, refetch: fetchData };
}

/**
 * Hook for Sales Anomalies
 * Returns detected anomalies using Z-score analysis
 */
export function useSalesAnomalies(options?: {
  projectId?: string;
  status?: 'ANOMALY' | 'NORMAL';
  days?: number;
  refreshInterval?: number;
}) {
  const [data, setData] = useState<AnomaliesResponse['data'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await fetchAnalytics<AnomaliesResponse>('anomalies', {
        projectId: options?.projectId,
        status: options?.status,
        days: options?.days,
      });
      setData(result.data);
      setError(null);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [options?.projectId, options?.status, options?.days]);
  
  useEffect(() => {
    fetchData();
    
    if (options?.refreshInterval) {
      const interval = setInterval(fetchData, options.refreshInterval);
      return () => clearInterval(interval);
    }
  }, [fetchData, options?.refreshInterval]);
  
  return { data, isLoading, error, refetch: fetchData };
}

/**
 * Hook for Sales Forecast
 * Returns sales forecast using linear regression
 */
export function useSalesForecast(options?: {
  days?: number;
  refreshInterval?: number;
}) {
  const [data, setData] = useState<ForecastResponse['data'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await fetchAnalytics<ForecastResponse>('forecast', {
        days: options?.days,
      });
      setData(result.data);
      setError(null);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [options?.days]);
  
  useEffect(() => {
    fetchData();
    
    if (options?.refreshInterval) {
      const interval = setInterval(fetchData, options.refreshInterval);
      return () => clearInterval(interval);
    }
  }, [fetchData, options?.refreshInterval]);
  
  return { data, isLoading, error, refetch: fetchData };
}

/**
 * Hook for Agent Performance
 * Returns agent performance scores and rankings
 */
export function useAgentPerformance(options?: {
  agentId?: string;
  team?: string;
  minScore?: number;
  limit?: number;
  refreshInterval?: number;
}) {
  const [data, setData] = useState<AgentPerformanceResponse['data'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await fetchAnalytics<AgentPerformanceResponse>('agent-performance', {
        agentId: options?.agentId,
        team: options?.team,
        minScore: options?.minScore,
        limit: options?.limit,
      });
      setData(result.data);
      setError(null);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [options?.agentId, options?.team, options?.minScore, options?.limit]);
  
  useEffect(() => {
    fetchData();
    
    if (options?.refreshInterval) {
      const interval = setInterval(fetchData, options.refreshInterval);
      return () => clearInterval(interval);
    }
  }, [fetchData, options?.refreshInterval]);
  
  return { data, isLoading, error, refetch: fetchData };
}

/**
 * Hook for ETL status
 * Returns analytics table status and record counts
 */
export function useETLStatus() {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`${API_BASE}/analytics/etl`);
      const result = await response.json();
      setData(result.data);
      setError(null);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  const runETL = useCallback(async (full?: boolean) => {
    try {
      setIsLoading(true);
      const response = await fetch(`${API_BASE}/analytics/etl${full ? '?full=true' : ''}`, {
        method: 'POST',
      });
      const result = await response.json();
      await fetchData(); // Refresh status
      return result;
    } catch (err) {
      setError(err as Error);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [fetchData]);
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  return { data, isLoading, error, refetch: fetchData, runETL };
}
