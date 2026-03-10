/**
 * ============================================
 * ANALYTICS MODULE INDEX
 * ============================================
 * 
 * Consolidated analytics exports:
 * - UnifiedAnalyticsDashboard: Main analytics with all features
 * - LeadAnalytics: Specialized lead analytics
 * - SalesAnalytics: Specialized sales analytics
 */

// Main dashboards
export { default as BIDashboard } from './BIDashboard';
export { default as AnalyticsDashboard } from './AnalyticsDashboard';
export { default as AdvancedAnalyticsDashboard } from './AdvancedAnalyticsDashboard';

// Specialized analytics
export { default as LeadAnalytics } from './LeadAnalytics';
export { default as SalesAnalytics } from './SalesAnalytics';

// Re-export the BI Dashboard as the default unified dashboard
export { default as UnifiedAnalyticsDashboard } from './BIDashboard';
