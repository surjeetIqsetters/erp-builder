/**
 * ============================================
 * SQL ANALYTICS SERVICE
 * ============================================
 * 
 * Real algorithm implementations for analytics
 * These use SQL views/functions for computation
 * 
 * Algorithms:
 * 1. Lead Scoring - Multi-factor scoring model (0-100)
 * 2. Sales Forecasting - Linear regression
 * 3. Payment Risk Scoring - Risk assessment model
 * 4. Anomaly Detection - Z-score statistical analysis
 * 5. Next Best Action - Decision tree logic
 * 6. Conversion Funnel - Stage analysis
 * 7. Agent Performance - Multi-dimensional scoring
 * 8. Collection Aging - Payment aging buckets
 */

import { db } from '@/lib/db';
import { CacheService, CACHE_PREFIXES, CACHE_TTL } from '@/lib/redis';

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

export interface SalesForecast {
  forecast_type: string;
  slope: number;
  intercept: number;
  r_squared: number;
  avg_daily_revenue: number;
  stddev_revenue: number;
  sample_size: number;
  trend_direction: 'UPWARD' | 'DOWNWARD' | 'STABLE';
}

export interface PaymentRiskScore {
  customer_id: string;
  customer_name: string;
  phone: string | null;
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

export interface NextBestAction {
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

export interface ConversionFunnel {
  project_id: string;
  project_name: string;
  city: string | null;
  total_leads: number;
  contacted: number;
  qualified: number;
  site_visit_completed: number;
  negotiation: number;
  booked: number;
  lost: number;
  conv_total_to_contacted: number;
  conv_contacted_to_qualified: number;
  conv_qualified_to_sitevisit: number;
  conv_sitevisit_to_negotiation: number;
  conv_negotiation_to_booked: number;
  overall_conversion_rate: number;
  dropoff_new: number;
  dropoff_contacted: number;
  dropoff_qualified: number;
  dropoff_sitevisit: number;
  dropoff_negotiation: number;
  overall_loss_rate: number;
}

export interface AgentPerformance {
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

export interface CollectionAging {
  project_id: string;
  project_name: string;
  customer_id: string;
  customer_name: string;
  phone: string;
  email: string | null;
  segment: string | null;
  current_count: number;
  bucket_1_30_count: number;
  bucket_31_60_count: number;
  bucket_61_90_count: number;
  bucket_91_120_count: number;
  bucket_120_plus_count: number;
  current_amount: number;
  bucket_1_30_amount: number;
  bucket_31_60_amount: number;
  bucket_61_90_amount: number;
  bucket_91_120_amount: number;
  bucket_120_plus_amount: number;
  total_outstanding: number;
  total_overdue_payments: number;
  collection_priority: 'HIGH_RISK' | 'MEDIUM_RISK' | 'LOW_RISK';
  recommended_action: string;
}

export interface ForecastPrediction {
  date: string;
  predicted_revenue: number;
  confidence_lower: number;
  confidence_upper: number;
}

// ============================================
// SQL ANALYTICS SERVICE
// ============================================

export class SQLAnalyticsService {
  
  // ============================================
  // ALGORITHM 1: LEAD SCORING
  // ============================================
  
  /**
   * Get lead scores for prioritization
   * Returns leads ranked by score with temperature classification
   */
  static async getLeadScores(filters?: {
    projectId?: string;
    agentId?: string;
    temperature?: 'HOT' | 'WARM' | 'COLD';
    limit?: number;
  }): Promise<LeadScore[]> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}lead-scores:${JSON.stringify(filters || {})}`;
    
    return CacheService.getOrSet(
      cacheKey,
      async () => {
        let query = `
          SELECT * FROM v_lead_scoring 
          WHERE 1=1
        `;
        const params: any[] = [];
        
        if (filters?.projectId) {
          query += ` AND project_id = ?`;
          params.push(filters.projectId);
        }
        
        if (filters?.agentId) {
          query += ` AND agent_id = ?`;
          params.push(filters.agentId);
        }
        
        if (filters?.temperature) {
          query += ` AND temperature = ?`;
          params.push(filters.temperature);
        }
        
        query += ` ORDER BY total_score DESC`;
        
        if (filters?.limit) {
          query += ` LIMIT ?`;
          params.push(filters.limit);
        }
        
        return db.$queryRawUnsafe(query, ...params) as Promise<LeadScore[]>;
      },
      CACHE_TTL.SHORT
    );
  }
  
  /**
   * Get lead score for a specific lead
   */
  static async getLeadScore(leadId: string): Promise<LeadScore | null> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}lead-score:${leadId}`;
    
    return CacheService.getOrSet(
      cacheKey,
      async () => {
        const results = await db.$queryRawUnsafe(
          `SELECT * FROM v_lead_scoring WHERE lead_id = ?`,
          leadId
        ) as LeadScore[];
        
        return results[0] || null;
      },
      CACHE_TTL.SHORT
    );
  }
  
  // ============================================
  // ALGORITHM 2: SALES FORECASTING
  // ============================================
  
  /**
   * Get sales forecast using linear regression
   * Returns slope, intercept, and trend analysis
   */
  static async getSalesForecast(): Promise<SalesForecast> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}sales-forecast`;
    
    return CacheService.getOrSet(
      cacheKey,
      async () => {
        const results = await db.$queryRawUnsafe(
          `SELECT * FROM v_sales_forecast`
        ) as SalesForecast[];
        
        return results[0] || {
          forecast_type: 'LINEAR_REGRESSION',
          slope: 0,
          intercept: 0,
          r_squared: 0,
          avg_daily_revenue: 0,
          stddev_revenue: 0,
          sample_size: 0,
          trend_direction: 'STABLE'
        };
      },
      CACHE_TTL.MEDIUM
    );
  }
  
  /**
   * Generate revenue predictions for future days
   */
  static async getRevenuePredictions(days: number = 30): Promise<ForecastPrediction[]> {
    const forecast = await this.getSalesForecast();
    const predictions: ForecastPrediction[] = [];
    
    // Get current day number (days since start of historical data)
    const currentDay = forecast.sample_size;
    
    for (let i = 1; i <= days; i++) {
      const dayNumber = currentDay + i;
      const predictedRevenue = forecast.intercept + forecast.slope * dayNumber;
      
      // Calculate confidence interval (±2 standard deviations)
      const marginOfError = 2 * forecast.stddev_revenue;
      
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + i);
      
      predictions.push({
        date: futureDate.toISOString().split('T')[0],
        predicted_revenue: Math.max(0, predictedRevenue),
        confidence_lower: Math.max(0, predictedRevenue - marginOfError),
        confidence_upper: predictedRevenue + marginOfError
      });
    }
    
    return predictions;
  }
  
  // ============================================
  // ALGORITHM 3: PAYMENT RISK SCORING
  // ============================================
  
  /**
   * Get payment risk scores for customers
   * Identifies customers likely to have payment issues
   */
  static async getPaymentRiskScores(filters?: {
    riskCategory?: 'HIGH' | 'MEDIUM' | 'LOW';
    projectId?: string;
    limit?: number;
  }): Promise<PaymentRiskScore[]> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}risk-scores:${JSON.stringify(filters || {})}`;
    
    return CacheService.getOrSet(
      cacheKey,
      async () => {
        let query = `
          SELECT * FROM v_payment_risk_scores 
          WHERE 1=1
        `;
        const params: any[] = [];
        
        if (filters?.riskCategory) {
          query += ` AND risk_category = ?`;
          params.push(filters.riskCategory);
        }
        
        if (filters?.projectId) {
          query += ` AND customer_id IN (
            SELECT DISTINCT customer_id FROM fact_payment WHERE project_id = ?
          )`;
          params.push(filters.projectId);
        }
        
        query += ` ORDER BY total_risk_score DESC`;
        
        if (filters?.limit) {
          query += ` LIMIT ?`;
          params.push(filters.limit);
        }
        
        return db.$queryRawUnsafe(query, ...params) as Promise<PaymentRiskScore[]>;
      },
      CACHE_TTL.MEDIUM
    );
  }
  
  // ============================================
  // ALGORITHM 4: ANOMALY DETECTION
  // ============================================
  
  /**
   * Detect sales anomalies using Z-score analysis
   * Identifies unusual patterns in revenue, leads, or bookings
   */
  static async getSalesAnomalies(filters?: {
    projectId?: string;
    status?: 'ANOMALY' | 'NORMAL';
  }): Promise<SalesAnomaly[]> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}anomalies:${JSON.stringify(filters || {})}`;
    
    return CacheService.getOrSet(
      cacheKey,
      async () => {
        let query = `
          SELECT * FROM v_sales_anomaly_detection 
          WHERE 1=1
        `;
        const params: any[] = [];
        
        if (filters?.projectId) {
          query += ` AND project_id = ?`;
          params.push(filters.projectId);
        }
        
        if (filters?.status) {
          query += ` AND overall_status = ?`;
          params.push(filters.status);
        }
        
        query += ` ORDER BY analysis_date DESC`;
        
        return db.$queryRawUnsafe(query, ...params) as Promise<SalesAnomaly[]>;
      },
      CACHE_TTL.SHORT
    );
  }
  
  // ============================================
  // ALGORITHM 5: NEXT BEST ACTION
  // ============================================
  
  /**
   * Get recommended next actions for sales agents
   * Uses decision tree logic to prioritize leads
   */
  static async getNextBestActions(filters?: {
    agentId?: string;
    projectId?: string;
    action?: string;
    limit?: number;
  }): Promise<NextBestAction[]> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}next-action:${JSON.stringify(filters || {})}`;
    
    return CacheService.getOrSet(
      cacheKey,
      async () => {
        let query = `
          SELECT * FROM v_next_best_action 
          WHERE 1=1
        `;
        const params: any[] = [];
        
        if (filters?.agentId) {
          query += ` AND agent_id = ?`;
          params.push(filters.agentId);
        }
        
        if (filters?.projectId) {
          query += ` AND project_id = ?`;
          params.push(filters.projectId);
        }
        
        if (filters?.action) {
          query += ` AND recommended_action = ?`;
          params.push(filters.action);
        }
        
        query += ` ORDER BY action_priority_score DESC`;
        
        if (filters?.limit) {
          query += ` LIMIT ?`;
          params.push(filters.limit);
        }
        
        return db.$queryRawUnsafe(query, ...params) as Promise<NextBestAction[]>;
      },
      CACHE_TTL.SHORT
    );
  }
  
  // ============================================
  // ALGORITHM 6: CONVERSION FUNNEL
  // ============================================
  
  /**
   * Get conversion funnel analysis by project
   * Shows stage-by-stage conversion rates
   */
  static async getConversionFunnel(filters?: {
    projectId?: string;
  }): Promise<ConversionFunnel[]> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}funnel:${JSON.stringify(filters || {})}`;
    
    return CacheService.getOrSet(
      cacheKey,
      async () => {
        let query = `SELECT * FROM v_conversion_funnel_analysis`;
        const params: any[] = [];
        
        if (filters?.projectId) {
          query += ` WHERE project_id = ?`;
          params.push(filters.projectId);
        }
        
        query += ` ORDER BY total_leads DESC`;
        
        return db.$queryRawUnsafe(query, ...params) as Promise<ConversionFunnel[]>;
      },
      CACHE_TTL.MEDIUM
    );
  }
  
  // ============================================
  // ALGORITHM 7: AGENT PERFORMANCE
  // ============================================
  
  /**
   * Get agent performance scores
   * Multi-dimensional scoring for sales agents
   */
  static async getAgentPerformance(filters?: {
    agentId?: string;
    team?: string;
    minScore?: number;
  }): Promise<AgentPerformance[]> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}agent-performance:${JSON.stringify(filters || {})}`;
    
    return CacheService.getOrSet(
      cacheKey,
      async () => {
        let query = `SELECT * FROM v_agent_performance_scoring WHERE 1=1`;
        const params: any[] = [];
        
        if (filters?.agentId) {
          query += ` AND agent_id = ?`;
          params.push(filters.agentId);
        }
        
        if (filters?.team) {
          query += ` AND team = ?`;
          params.push(filters.team);
        }
        
        if (filters?.minScore) {
          query += ` AND composite_score >= ?`;
          params.push(filters.minScore);
        }
        
        query += ` ORDER BY performance_rank ASC`;
        
        return db.$queryRawUnsafe(query, ...params) as Promise<AgentPerformance[]>;
      },
      CACHE_TTL.MEDIUM
    );
  }
  
  // ============================================
  // ALGORITHM 8: COLLECTION AGING
  // ============================================
  
  /**
   * Get collection aging analysis
   * Payment aging buckets for collections team
   */
  static async getCollectionAging(filters?: {
    projectId?: string;
    customerId?: string;
    priority?: 'HIGH_RISK' | 'MEDIUM_RISK' | 'LOW_RISK';
  }): Promise<CollectionAging[]> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}collection-aging:${JSON.stringify(filters || {})}`;
    
    return CacheService.getOrSet(
      cacheKey,
      async () => {
        let query = `SELECT * FROM v_collection_aging_analysis WHERE 1=1`;
        const params: any[] = [];
        
        if (filters?.projectId) {
          query += ` AND project_id = ?`;
          params.push(filters.projectId);
        }
        
        if (filters?.customerId) {
          query += ` AND customer_id = ?`;
          params.push(filters.customerId);
        }
        
        if (filters?.priority) {
          query += ` AND collection_priority = ?`;
          params.push(filters.priority);
        }
        
        query += ` ORDER BY total_outstanding DESC`;
        
        return db.$queryRawUnsafe(query, ...params) as Promise<CollectionAging[]>;
      },
      CACHE_TTL.MEDIUM
    );
  }
  
  // ============================================
  // COMBINED ANALYTICS
  // ============================================
  
  /**
   * Get comprehensive dashboard analytics
   * Combines multiple algorithms for a complete view
   */
  static async getDashboardAnalytics(options?: {
    agentId?: string;
    projectId?: string;
  }): Promise<{
    leadScores: { hot: number; warm: number; cold: number; inactive: number };
    anomalies: SalesAnomaly[];
    forecast: SalesForecast;
    topActions: NextBestAction[];
    agentRanking?: AgentPerformance[];
  }> {
    const cacheKey = `${CACHE_PREFIXES.ANALYTICS}dashboard-analytics:${JSON.stringify(options || {})}`;
    
    return CacheService.getOrSet(
      cacheKey,
      async () => {
        // Execute queries in parallel for performance
        const [leadScoresRaw, anomalies, forecast, topActions] = await Promise.all([
          this.getLeadScores({ agentId: options?.agentId, limit: 1000 }),
          this.getSalesAnomalies({ projectId: options?.projectId }),
          this.getSalesForecast(),
          this.getNextBestActions({ agentId: options?.agentId, limit: 10 })
        ]);
        
        // Aggregate lead scores
        const leadScores = {
          hot: leadScoresRaw.filter(l => l.temperature === 'HOT').length,
          warm: leadScoresRaw.filter(l => l.temperature === 'WARM').length,
          cold: leadScoresRaw.filter(l => l.temperature === 'COLD').length,
          inactive: leadScoresRaw.filter(l => l.temperature === 'INACTIVE').length
        };
        
        // Get agent ranking if requested
        let agentRanking: AgentPerformance[] | undefined;
        if (options?.agentId) {
          agentRanking = await this.getAgentPerformance({ agentId: options.agentId });
        }
        
        return {
          leadScores,
          anomalies,
          forecast,
          topActions,
          agentRanking
        };
      },
      CACHE_TTL.SHORT
    );
  }
}

export default SQLAnalyticsService;
