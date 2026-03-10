// ============================================
// ROLE DEFINITIONS - ALL ROLES
// Real Estate ERP - Enterprise Grade RBAC
// ============================================

import type { RoleDefinition, Department, RoleCategory } from './index';

// ============================================
// INTERNAL ROLES - EXECUTIVE
// ============================================

export const SUPER_ADMIN_ROLE: RoleDefinition = {
  code: 'SUPER_ADMIN',
  name: 'Super Administrator',
  description: 'Full system access, manages all users, roles, and system configuration',
  category: 'INTERNAL' as RoleCategory,
  department: 'IT' as Department,
  level: 1,
  permissions: [
    'users.read.all', 'users.create.all', 'users.update.all', 'users.delete.all',
    'leads.read.all', 'leads.export.all', 'leads.delete.all',
    'properties.read.all', 'properties.create.all', 'properties.update.all', 'properties.export.all',
    'bookings.read.all', 'bookings.approve.all', 'bookings.export.all',
    'payments.read.all', 'payments.approve.all', 'payments.export.all',
    'commissions.read.all', 'commissions.approve.all',
    'projects.read.all', 'projects.create.all', 'projects.update.all',
    'reports.read.all', 'reports.export.all',
    'settings.read.all', 'settings.update.all',
    'partners.read.all', 'partners.approve.all',
    'vendors.read.all', 'vendors.approve.all',
    'customers.read.all',
    'construction.read.all', 'construction.update.all',
    'audit.read.all', 'audit.export.all',
  ],
  dashboardConfig: {
    primaryKPIs: ['total_revenue', 'active_users', 'system_health', 'pending_approvals'],
    secondaryKPIs: ['new_registrations', 'error_rate', 'api_calls', 'storage_used'],
    charts: ['revenue_trend', 'user_activity', 'system_performance', 'module_usage'],
    quickActions: ['create_user', 'assign_role', 'system_settings', 'view_logs'],
    alerts: ['system_errors', 'security_alerts', 'pending_tasks', 'expired_sessions'],
  },
  navigation: {
    primaryPages: ['dashboard', 'users', 'roles', 'permissions', 'audit', 'settings'],
    secondaryPages: ['reports', 'api-docs', 'integrations', 'monitoring'],
    hiddenPages: [],
  },
  relationships: {
    reportsTo: undefined,
    manages: ['ADMIN', 'CRM_ADMIN', 'SALES_DIRECTOR', 'FINANCE_MANAGER', 'LEGAL_MANAGER', 'CONSTRUCTION_MANAGER'],
    collaboratesWith: ['ADMIN'],
    canAssignTo: ['*'],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['welcome', 'system_overview', 'user_management_tour'],
    notificationPreferences: ['system_alerts', 'security_alerts', 'daily_summary'],
  },
};

export const MANAGING_DIRECTOR_ROLE: RoleDefinition = {
  code: 'MANAGING_DIRECTOR',
  name: 'Managing Director / CEO',
  description: 'Strategic oversight, project approvals, financial authorizations',
  category: 'INTERNAL' as RoleCategory,
  department: 'EXECUTIVE' as Department,
  level: 1,
  permissions: [
    'users.read.all', 'users.create.department', 'users.update.department',
    'leads.read.all', 'leads.export.all',
    'properties.read.all', 'properties.export.all',
    'bookings.read.all', 'bookings.approve.all', 'bookings.export.all',
    'payments.read.all', 'payments.approve.all', 'payments.export.all',
    'commissions.read.all', 'commissions.approve.all',
    'projects.read.all', 'projects.create.all', 'projects.update.all',
    'reports.read.all', 'reports.export.all',
    'settings.read.all',
    'partners.read.all', 'partners.approve.all',
    'vendors.read.all',
    'customers.read.all',
    'construction.read.all',
    'audit.read.all',
  ],
  dashboardConfig: {
    primaryKPIs: ['total_revenue', 'profit_margin', 'units_sold', 'customer_satisfaction'],
    secondaryKPIs: ['active_projects', 'occupancy_rate', 'avg_deal_size', 'collection_efficiency'],
    charts: ['revenue_trend', 'project_performance', 'sales_funnel', 'cashflow'],
    quickActions: ['approve_booking', 'approve_payment', 'view_reports', 'strategic_meeting'],
    alerts: ['high_value_bookings', 'payment_overdue', 'project_delays', 'escalated_issues'],
  },
  navigation: {
    primaryPages: ['dashboard', 'projects', 'bookings', 'payments', 'reports'],
    secondaryPages: ['leads', 'properties', 'partners', 'audit'],
    hiddenPages: ['users', 'roles', 'permissions', 'settings'],
  },
  relationships: {
    reportsTo: undefined,
    manages: ['SALES_DIRECTOR', 'FINANCE_MANAGER', 'LEGAL_MANAGER', 'CONSTRUCTION_MANAGER', 'MARKETING_MANAGER'],
    collaboratesWith: ['SUPER_ADMIN'],
    canAssignTo: ['SALES_DIRECTOR', 'FINANCE_MANAGER', 'LEGAL_MANAGER', 'CONSTRUCTION_MANAGER'],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['executive_dashboard_tour', 'approval_workflow'],
    notificationPreferences: ['approval_requests', 'escalations', 'daily_summary', 'weekly_report'],
  },
};

// ============================================
// INTERNAL ROLES - SALES DEPARTMENT
// ============================================

export const SALES_DIRECTOR_ROLE: RoleDefinition = {
  code: 'SALES_DIRECTOR',
  name: 'Sales Director',
  description: 'Sales strategy, team management, channel partner relations',
  category: 'INTERNAL' as RoleCategory,
  department: 'SALES' as Department,
  level: 2,
  permissions: [
    'users.read.department', 'users.create.team', 'users.update.team',
    'leads.read.all', 'leads.update.department', 'leads.assign.department', 'leads.transfer.team', 'leads.export.all',
    'properties.read.all', 'properties.export.all',
    'bookings.read.all', 'bookings.approve.department', 'bookings.export.all',
    'payments.read.department',
    'commissions.read.all',
    'projects.read.all',
    'reports.read.department', 'reports.export.all',
    'partners.read.all', 'partners.approve.all',
    'customers.read.department',
  ],
  dashboardConfig: {
    primaryKPIs: ['team_revenue', 'conversion_rate', 'active_leads', 'site_visits'],
    secondaryKPIs: ['hot_leads', 'channel_partner_sales', 'avg_deal_size', 'team_target_achievement'],
    charts: ['sales_trend', 'team_performance', 'lead_source_analysis', 'channel_partner_performance'],
    quickActions: ['assign_lead', 'approve_booking', 'team_meeting', 'partner_review'],
    alerts: ['hot_leads_unassigned', 'low_conversion_team', 'partner_issues', 'target_shortfall'],
  },
  navigation: {
    primaryPages: ['dashboard', 'leads', 'bookings', 'team', 'channel-partners'],
    secondaryPages: ['properties', 'reports', 'customers', 'site-visits'],
    hiddenPages: ['payments', 'commissions', 'audit', 'settings'],
  },
  relationships: {
    reportsTo: 'MANAGING_DIRECTOR',
    manages: ['SALES_MANAGER', 'CHANNEL_PARTNER_MANAGER'],
    collaboratesWith: ['FINANCE_MANAGER', 'MARKETING_MANAGER'],
    canAssignTo: ['SALES_MANAGER', 'TEAM_LEADER', 'SALES_EXECUTIVE', 'TELECALLER'],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['sales_overview', 'team_management', 'partner_relations'],
    notificationPreferences: ['team_updates', 'partner_requests', 'escalations', 'daily_report'],
  },
};

export const SALES_MANAGER_ROLE: RoleDefinition = {
  code: 'SALES_MANAGER',
  name: 'Sales Manager',
  description: 'Team supervision, lead distribution, performance tracking',
  category: 'INTERNAL' as RoleCategory,
  department: 'SALES' as Department,
  level: 3,
  permissions: [
    'users.read.team',
    'leads.read.department', 'leads.update.team', 'leads.assign.team', 'leads.transfer.team',
    'properties.read.project', 'properties.export.all',
    'bookings.read.department', 'bookings.approve.team',
    'payments.read.team',
    'projects.read.own',
    'reports.read.team', 'reports.export.all',
    'customers.read.team',
  ],
  dashboardConfig: {
    primaryKPIs: ['team_bookings', 'team_revenue', 'lead_conversion', 'site_visits_scheduled'],
    secondaryKPIs: ['team_leads', 'follow_ups_pending', 'team_target_progress', 'avg_response_time'],
    charts: ['team_performance', 'lead_pipeline', 'booking_trend', 'individual_rankings'],
    quickActions: ['distribute_leads', 'schedule_meeting', 'approve_booking', 'performance_review'],
    alerts: ['unassigned_leads', 'overdue_followups', 'low_performers', 'booking_approvals'],
  },
  navigation: {
    primaryPages: ['dashboard', 'my-leads', 'team-leads', 'bookings', 'site-visits'],
    secondaryPages: ['properties', 'reports', 'my-team'],
    hiddenPages: ['payments', 'commissions', 'partners', 'audit', 'settings'],
  },
  relationships: {
    reportsTo: 'SALES_DIRECTOR',
    manages: ['TEAM_LEADER', 'SALES_EXECUTIVE', 'TELECALLER'],
    collaboratesWith: ['CHANNEL_PARTNER_MANAGER', 'FINANCE_MANAGER'],
    canAssignTo: ['TEAM_LEADER', 'SALES_EXECUTIVE', 'TELECALLER'],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['team_overview', 'lead_management', 'performance_tools'],
    notificationPreferences: ['team_updates', 'lead_alerts', 'booking_requests', 'daily_summary'],
  },
};

export const TEAM_LEADER_ROLE: RoleDefinition = {
  code: 'TEAM_LEADER',
  name: 'Team Leader',
  description: 'Daily operations, lead follow-up, customer engagement',
  category: 'INTERNAL' as RoleCategory,
  department: 'SALES' as Department,
  level: 4,
  permissions: [
    'users.read.team',
    'leads.read.team', 'leads.update.team', 'leads.assign.team',
    'properties.read.project',
    'bookings.read.team', 'bookings.create.own',
    'payments.read.team',
    'projects.read.own',
    'reports.read.team',
    'customers.read.team',
  ],
  dashboardConfig: {
    primaryKPIs: ['my_bookings', 'my_revenue', 'team_leads', 'follow_ups_today'],
    secondaryKPIs: ['site_visits_week', 'hot_leads', 'conversion_rate', 'target_progress'],
    charts: ['my_performance', 'lead_status', 'booking_pipeline', 'activity_log'],
    quickActions: ['add_lead', 'schedule_visit', 'create_booking', 'call_lead'],
    alerts: ['overdue_followups', 'hot_lead_alerts', 'site_visit_reminders', 'target_warning'],
  },
  navigation: {
    primaryPages: ['dashboard', 'my-leads', 'my-bookings', 'site-visits', 'tasks'],
    secondaryPages: ['properties', 'reports'],
    hiddenPages: ['payments', 'commissions', 'partners', 'team-management', 'audit', 'settings'],
  },
  relationships: {
    reportsTo: 'SALES_MANAGER',
    manages: ['SALES_EXECUTIVE'],
    collaboratesWith: ['SALES_MANAGER', 'TELECALLER'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['sales_tools', 'lead_workflow', 'booking_process'],
    notificationPreferences: ['lead_assignments', 'follow_up_reminders', 'booking_updates'],
  },
};

export const SALES_EXECUTIVE_ROLE: RoleDefinition = {
  code: 'SALES_EXECUTIVE',
  name: 'Sales Executive',
  description: 'Lead handling, site visits, booking creation',
  category: 'INTERNAL' as RoleCategory,
  department: 'SALES' as Department,
  level: 5,
  permissions: [
    'leads.read.own', 'leads.create.own', 'leads.update.own',
    'properties.read.project',
    'bookings.read.own', 'bookings.create.own', 'bookings.update.own',
    'customers.read.own',
    'projects.read.own',
  ],
  dashboardConfig: {
    primaryKPIs: ['my_leads', 'my_bookings', 'my_revenue', 'site_visits'],
    secondaryKPIs: ['follow_ups_today', 'hot_leads', 'target_progress', 'commission_earned'],
    charts: ['my_pipeline', 'lead_status', 'activity_calendar', 'performance_trend'],
    quickActions: ['add_lead', 'schedule_visit', 'create_booking', 'record_followup'],
    alerts: ['overdue_followups', 'site_visit_today', 'hot_lead_reminder', 'new_lead_assigned'],
  },
  navigation: {
    primaryPages: ['dashboard', 'my-leads', 'my-bookings', 'site-visits'],
    secondaryPages: ['properties', 'my-commission', 'tasks'],
    hiddenPages: ['payments', 'partners', 'team-management', 'reports', 'audit', 'settings'],
  },
  relationships: {
    reportsTo: 'TEAM_LEADER',
    manages: [],
    collaboratesWith: ['TEAM_LEADER', 'TELECALLER'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'my-leads',
    onboardingPages: ['lead_management', 'site_visit_process', 'booking_creation'],
    notificationPreferences: ['lead_updates', 'visit_reminders', 'booking_confirmations'],
  },
};

export const TELECALLER_ROLE: RoleDefinition = {
  code: 'TELECALLER',
  name: 'Telecaller / BDE',
  description: 'Outbound calling, lead qualification, appointment setting',
  category: 'INTERNAL' as RoleCategory,
  department: 'SALES' as Department,
  level: 6,
  permissions: [
    'leads.read.own', 'leads.create.own', 'leads.update.own',
    'properties.read.project',
    'customers.read.own',
  ],
  dashboardConfig: {
    primaryKPIs: ['calls_today', 'appointments_set', 'qualified_leads', 'connect_rate'],
    secondaryKPIs: ['talk_time', 'callbacks_scheduled', 'lead_response_time', 'conversion_rate'],
    charts: ['call_performance', 'hourly_activity', 'qualification_rate', 'appointment_trend'],
    quickActions: ['start_calling', 'add_lead', 'schedule_callback', 'qualify_lead'],
    alerts: ['pending_callbacks', 'hot_lead_found', 'daily_target', 'script_updates'],
  },
  navigation: {
    primaryPages: ['dashboard', 'call-queue', 'my-leads', 'appointments'],
    secondaryPages: ['properties', 'call-scripts'],
    hiddenPages: ['bookings', 'payments', 'commissions', 'partners', 'reports', 'audit', 'settings'],
  },
  relationships: {
    reportsTo: 'SALES_MANAGER',
    manages: [],
    collaboratesWith: ['SALES_EXECUTIVE', 'TEAM_LEADER'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'call-queue',
    onboardingPages: ['calling_tools', 'lead_qualification', 'appointment_setting'],
    notificationPreferences: ['call_reminders', 'lead_assignments', 'callback_alerts'],
  },
};

export const CHANNEL_PARTNER_MANAGER_ROLE: RoleDefinition = {
  code: 'CHANNEL_PARTNER_MANAGER',
  name: 'Channel Partner Manager',
  description: 'Channel partner onboarding, support, performance tracking',
  category: 'INTERNAL' as RoleCategory,
  department: 'SALES' as Department,
  level: 3,
  permissions: [
    'leads.read.department', 'leads.assign.department',
    'properties.read.all',
    'bookings.read.department',
    'commissions.read.all',
    'partners.read.all', 'partners.approve.all',
    'reports.read.department',
  ],
  dashboardConfig: {
    primaryKPIs: ['partner_count', 'partner_sales', 'active_partners', 'commission_payouts'],
    secondaryKPIs: ['new_partners', 'partner_satisfaction', 'lead_submissions', 'avg_partner_revenue'],
    charts: ['partner_performance', 'partner_growth', 'commission_trend', 'partner_distribution'],
    quickActions: ['onboard_partner', 'approve_partner', 'commission_review', 'partner_support'],
    alerts: ['partner_requests', 'commission_disputes', 'inactive_partners', 'document_expiries'],
  },
  navigation: {
    primaryPages: ['dashboard', 'partners', 'partner-leads', 'commissions'],
    secondaryPages: ['properties', 'reports', 'partner-onboarding'],
    hiddenPages: ['bookings', 'payments', 'audit', 'settings'],
  },
  relationships: {
    reportsTo: 'SALES_DIRECTOR',
    manages: ['MASTER_CHANNEL_PARTNER', 'CHANNEL_PARTNER'],
    collaboratesWith: ['SALES_MANAGER', 'FINANCE_MANAGER'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['partner_management', 'commission_structure', 'support_tools'],
    notificationPreferences: ['partner_requests', 'commission_alerts', 'partner_issues'],
  },
};

// ============================================
// INTERNAL ROLES - FINANCE DEPARTMENT
// ============================================

export const FINANCE_MANAGER_ROLE: RoleDefinition = {
  code: 'FINANCE_MANAGER',
  name: 'Finance Manager',
  description: 'Payment processing, collections, commission disbursement',
  category: 'INTERNAL' as RoleCategory,
  department: 'FINANCE' as Department,
  level: 3,
  permissions: [
    'bookings.read.all',
    'payments.read.all', 'payments.approve.all', 'payments.export.all',
    'commissions.read.all', 'commissions.approve.all',
    'reports.read.all', 'reports.export.all',
    'customers.read.all',
  ],
  dashboardConfig: {
    primaryKPIs: ['total_collections', 'outstanding_dues', 'overdue_amount', 'commission_payable'],
    secondaryKPIs: ['payment_received_today', 'bounced_payments', 'collection_rate', 'avg_collection_time'],
    charts: ['collection_trend', 'payment_breakdown', 'outstanding_aging', 'commission_trend'],
    quickActions: ['record_payment', 'approve_payment', 'process_commission', 'send_reminder'],
    alerts: ['payment_overdue', 'large_transactions', 'commission_due', 'bounced_payments'],
  },
  navigation: {
    primaryPages: ['dashboard', 'payments', 'collections', 'commissions', 'reports'],
    secondaryPages: ['bookings', 'customers', 'invoices'],
    hiddenPages: ['leads', 'properties', 'partners', 'audit', 'settings'],
  },
  relationships: {
    reportsTo: 'MANAGING_DIRECTOR',
    manages: ['ACCOUNTANT', 'COLLECTIONS_EXECUTIVE'],
    collaboratesWith: ['SALES_DIRECTOR', 'LEGAL_MANAGER'],
    canAssignTo: ['ACCOUNTANT', 'COLLECTIONS_EXECUTIVE'],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['payment_processing', 'collection_tools', 'commission_management'],
    notificationPreferences: ['payment_alerts', 'collection_reminders', 'approval_requests'],
  },
};

export const ACCOUNTANT_ROLE: RoleDefinition = {
  code: 'ACCOUNTANT',
  name: 'Accountant',
  description: 'Invoice generation, payment recording, reconciliation',
  category: 'INTERNAL' as RoleCategory,
  department: 'FINANCE' as Department,
  level: 5,
  permissions: [
    'bookings.read.department',
    'payments.read.department', 'payments.create.own',
    'reports.read.team',
    'customers.read.team',
  ],
  dashboardConfig: {
    primaryKPIs: ['invoices_generated', 'payments_recorded', 'reconciliation_pending', 'receipts_today'],
    secondaryKPIs: ['pending_invoices', 'partial_payments', 'tally_sync_status', 'error_count'],
    charts: ['invoice_trend', 'payment_records', 'reconciliation_status', 'daily_activity'],
    quickActions: ['generate_invoice', 'record_payment', 'send_receipt', 'reconcile'],
    alerts: ['overdue_invoices', 'payment_discrepancies', 'sync_errors', 'pending_reconciliation'],
  },
  navigation: {
    primaryPages: ['dashboard', 'invoices', 'payments', 'receipts'],
    secondaryPages: ['reports', 'reconciliation'],
    hiddenPages: ['leads', 'properties', 'bookings', 'commissions', 'partners', 'audit', 'settings'],
  },
  relationships: {
    reportsTo: 'FINANCE_MANAGER',
    manages: [],
    collaboratesWith: ['COLLECTIONS_EXECUTIVE'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['invoice_process', 'payment_recording', 'reconciliation'],
    notificationPreferences: ['invoice_alerts', 'payment_confirmations', 'sync_notifications'],
  },
};

export const COLLECTIONS_EXECUTIVE_ROLE: RoleDefinition = {
  code: 'COLLECTIONS_EXECUTIVE',
  name: 'Collections Executive',
  description: 'Follow-up on overdue payments, customer communication',
  category: 'INTERNAL' as RoleCategory,
  department: 'FINANCE' as Department,
  level: 6,
  permissions: [
    'bookings.read.own',
    'payments.read.own', 'payments.create.own',
    'customers.read.own',
  ],
  dashboardConfig: {
    primaryKPIs: ['collections_today', 'overdue_accounts', 'follow_ups_done', 'recovery_rate'],
    secondaryKPIs: ['calls_made', 'promises_to_pay', 'escalations', 'accounts_resolved'],
    charts: ['collection_progress', 'aging_analysis', 'follow_up_status', 'recovery_trend'],
    quickActions: ['call_customer', 'send_reminder', 'record_promise', 'escalate_case'],
    alerts: ['overdue_alerts', 'broken_promises', 'escalation_due', 'high_value_accounts'],
  },
  navigation: {
    primaryPages: ['dashboard', 'collections', 'follow-ups', 'customers'],
    secondaryPages: ['payments', 'escalations'],
    hiddenPages: ['leads', 'properties', 'bookings', 'commissions', 'partners', 'reports', 'audit', 'settings'],
  },
  relationships: {
    reportsTo: 'FINANCE_MANAGER',
    manages: [],
    collaboratesWith: ['ACCOUNTANT', 'SALES_EXECUTIVE'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'collections',
    onboardingPages: ['collection_process', 'customer_communication', 'escalation_workflow'],
    notificationPreferences: ['overdue_alerts', 'payment_received', 'escalation_updates'],
  },
};

// ============================================
// INTERNAL ROLES - LEGAL DEPARTMENT
// ============================================

export const LEGAL_MANAGER_ROLE: RoleDefinition = {
  code: 'LEGAL_MANAGER',
  name: 'Legal Manager',
  description: 'Contract management, compliance oversight, dispute resolution',
  category: 'INTERNAL' as RoleCategory,
  department: 'LEGAL' as Department,
  level: 3,
  permissions: [
    'bookings.read.all',
    'customers.read.all',
    'audit.read.department',
    'reports.read.department',
  ],
  dashboardConfig: {
    primaryKPIs: ['agreements_pending', 'compliance_score', 'active_disputes', 'rera_status'],
    secondaryKPIs: ['agreements_executed', 'kyc_pending', 'legal_notices', 'court_cases'],
    charts: ['agreement_status', 'compliance_trend', 'dispute_resolution', 'document_expiry'],
    quickActions: ['review_agreement', 'approve_kyc', 'create_notice', 'escalate_dispute'],
    alerts: ['agreement_expiry', 'kyc_overdue', 'dispute_escalation', 'compliance_violations'],
  },
  navigation: {
    primaryPages: ['dashboard', 'agreements', 'kyc', 'compliance', 'disputes'],
    secondaryPages: ['reports', 'notices', 'rera'],
    hiddenPages: ['leads', 'properties', 'payments', 'commissions', 'partners', 'settings'],
  },
  relationships: {
    reportsTo: 'MANAGING_DIRECTOR',
    manages: ['LEGAL_EXECUTIVE', 'COMPLIANCE_OFFICER'],
    collaboratesWith: ['FINANCE_MANAGER', 'SALES_DIRECTOR'],
    canAssignTo: ['LEGAL_EXECUTIVE', 'COMPLIANCE_OFFICER'],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['legal_workflow', 'compliance_requirements', 'dispute_handling'],
    notificationPreferences: ['agreement_alerts', 'compliance_alerts', 'dispute_updates'],
  },
};

export const COMPLIANCE_OFFICER_ROLE: RoleDefinition = {
  code: 'COMPLIANCE_OFFICER',
  name: 'Compliance Officer',
  description: 'RERA compliance, regulatory filings, policy adherence',
  category: 'INTERNAL' as RoleCategory,
  department: 'LEGAL' as Department,
  level: 4,
  permissions: [
    'bookings.read.department',
    'customers.read.department',
    'audit.read.department',
  ],
  dashboardConfig: {
    primaryKPIs: ['rera_compliance', 'pending_filings', 'policy_violations', 'audit_score'],
    secondaryKPIs: ['document_verifications', 'training_completion', 'inspection_schedule', 'certificates'],
    charts: ['compliance_score', 'filing_status', 'violation_trend', 'audit_findings'],
    quickActions: ['file_return', 'schedule_inspection', 'update_policy', 'verify_document'],
    alerts: ['filing_due', 'inspection_due', 'policy_violation', 'certificate_expiry'],
  },
  navigation: {
    primaryPages: ['dashboard', 'compliance', 'rera', 'audits'],
    secondaryPages: ['policies', 'filings', 'certificates'],
    hiddenPages: ['leads', 'properties', 'payments', 'commissions', 'partners', 'agreements', 'settings'],
  },
  relationships: {
    reportsTo: 'LEGAL_MANAGER',
    manages: [],
    collaboratesWith: ['LEGAL_EXECUTIVE'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['compliance_framework', 'rera_requirements', 'audit_process'],
    notificationPreferences: ['compliance_alerts', 'filing_reminders', 'audit_notifications'],
  },
};

export const LEGAL_EXECUTIVE_ROLE: RoleDefinition = {
  code: 'LEGAL_EXECUTIVE',
  name: 'Legal Executive',
  description: 'Document preparation, agreement drafting, legal support',
  category: 'INTERNAL' as RoleCategory,
  department: 'LEGAL' as Department,
  level: 5,
  permissions: [
    'bookings.read.department',
    'customers.read.department',
    'audit.read.department',
  ],
  dashboardConfig: {
    primaryKPIs: ['documents_prepared', 'agreements_drafted', 'reviews_pending', 'verifications_done'],
    secondaryKPIs: ['noting_pending', 'drafts_in_progress', 'customer_queries', 'turnaround_time'],
    charts: ['document_status', 'agreement_pipeline', 'review_queue', 'productivity'],
    quickActions: ['prepare_document', 'draft_agreement', 'verify_kyc', 'respond_query'],
    alerts: ['urgent_documents', 'review_overdue', 'customer_followup', 'draft_deadline'],
  },
  navigation: {
    primaryPages: ['dashboard', 'documents', 'agreements', 'kyc'],
    secondaryPages: ['reports', 'templates'],
    hiddenPages: ['leads', 'properties', 'payments', 'commissions', 'partners', 'compliance', 'settings'],
  },
  relationships: {
    reportsTo: 'LEGAL_MANAGER',
    manages: [],
    collaboratesWith: ['COMPLIANCE_OFFICER'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'documents',
    onboardingPages: ['document_workflow', 'agreement_templates', 'kyc_process'],
    notificationPreferences: ['document_requests', 'review_alerts', 'customer_queries'],
  },
};

// ============================================
// INTERNAL ROLES - CONSTRUCTION
// ============================================

export const CONSTRUCTION_MANAGER_ROLE: RoleDefinition = {
  code: 'CONSTRUCTION_MANAGER',
  name: 'Construction Manager',
  description: 'Project timeline, milestone tracking, quality assurance',
  category: 'INTERNAL' as RoleCategory,
  department: 'CONSTRUCTION' as Department,
  level: 3,
  permissions: [
    'projects.read.all', 'projects.update.all',
    'properties.read.all',
    'construction.read.all', 'construction.update.all',
    'reports.read.department',
  ],
  dashboardConfig: {
    primaryKPIs: ['project_progress', 'milestones_achieved', 'quality_score', 'handovers'],
    secondaryKPIs: ['delayed_tasks', 'material_status', 'labor_strength', 'safety_incidents'],
    charts: ['project_timeline', 'milestone_progress', 'quality_trend', 'resource_utilization'],
    quickActions: ['update_progress', 'add_milestone', 'quality_check', 'schedule_inspection'],
    alerts: ['schedule_delays', 'quality_issues', 'material_shortage', 'safety_alerts'],
  },
  navigation: {
    primaryPages: ['dashboard', 'projects', 'milestones', 'quality', 'resources'],
    secondaryPages: ['reports', 'inspections', 'handovers'],
    hiddenPages: ['leads', 'payments', 'commissions', 'partners', 'audit', 'settings'],
  },
  relationships: {
    reportsTo: 'MANAGING_DIRECTOR',
    manages: ['SITE_ENGINEER'],
    collaboratesWith: ['SALES_DIRECTOR', 'FINANCE_MANAGER'],
    canAssignTo: ['SITE_ENGINEER'],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['project_overview', 'milestone_management', 'quality_process'],
    notificationPreferences: ['progress_updates', 'milestone_alerts', 'quality_issues'],
  },
};

export const SITE_ENGINEER_ROLE: RoleDefinition = {
  code: 'SITE_ENGINEER',
  name: 'Site Engineer',
  description: 'Daily progress updates, quality checks, material management',
  category: 'INTERNAL' as RoleCategory,
  department: 'CONSTRUCTION' as Department,
  level: 5,
  permissions: [
    'projects.read.own',
    'properties.read.project',
    'construction.read.project', 'construction.update.project',
  ],
  dashboardConfig: {
    primaryKPIs: ['daily_progress', 'tasks_completed', 'quality_checks', 'material_used'],
    secondaryKPIs: ['pending_tasks', 'rework_items', 'safety_compliance', 'team_productivity'],
    charts: ['daily_progress', 'task_status', 'quality_score', 'material_consumption'],
    quickActions: ['update_progress', 'log_issue', 'quality_check', 'material_request'],
    alerts: ['task_overdue', 'quality_failure', 'material_low', 'safety_violation'],
  },
  navigation: {
    primaryPages: ['dashboard', 'my-tasks', 'progress', 'quality', 'materials'],
    secondaryPages: ['reports', 'issues'],
    hiddenPages: ['leads', 'payments', 'commissions', 'partners', 'projects', 'audit', 'settings'],
  },
  relationships: {
    reportsTo: 'CONSTRUCTION_MANAGER',
    manages: [],
    collaboratesWith: [],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'my-tasks',
    onboardingPages: ['task_management', 'progress_reporting', 'quality_checklist'],
    notificationPreferences: ['task_assignments', 'quality_alerts', 'material_updates'],
  },
};

// ============================================
// INTERNAL ROLES - OTHER
// ============================================

export const CRM_ADMIN_ROLE: RoleDefinition = {
  code: 'CRM_ADMIN',
  name: 'CRM Administrator',
  description: 'System configuration, data management, user support',
  category: 'INTERNAL' as RoleCategory,
  department: 'IT' as Department,
  level: 3,
  permissions: [
    'users.read.all', 'users.update.department',
    'leads.read.all', 'leads.update.department',
    'properties.read.all',
    'settings.read.all', 'settings.update.own',
    'reports.read.all',
  ],
  dashboardConfig: {
    primaryKPIs: ['active_users', 'data_quality', 'system_issues', 'support_tickets'],
    secondaryKPIs: ['new_users_today', 'duplicate_records', 'pending_requests', 'avg_resolution_time'],
    charts: ['user_activity', 'data_quality_trend', 'support_metrics', 'system_usage'],
    quickActions: ['create_user', 'fix_data', 'resolve_ticket', 'run_report'],
    alerts: ['data_issues', 'user_requests', 'system_alerts', 'integration_errors'],
  },
  navigation: {
    primaryPages: ['dashboard', 'users', 'data-management', 'support', 'reports'],
    secondaryPages: ['settings', 'integrations', 'logs'],
    hiddenPages: ['leads', 'bookings', 'payments', 'commissions', 'partners'],
  },
  relationships: {
    reportsTo: 'SUPER_ADMIN',
    manages: [],
    collaboratesWith: ['SALES_MANAGER', 'FINANCE_MANAGER'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['system_overview', 'user_management', 'data_tools'],
    notificationPreferences: ['system_alerts', 'user_requests', 'daily_summary'],
  },
};

export const MARKETING_MANAGER_ROLE: RoleDefinition = {
  code: 'MARKETING_MANAGER',
  name: 'Marketing Manager',
  description: 'Campaign management, lead generation, brand visibility',
  category: 'INTERNAL' as RoleCategory,
  department: 'MARKETING' as Department,
  level: 3,
  permissions: [
    'leads.read.all', 'leads.create.own',
    'properties.read.all',
    'reports.read.department',
    'customers.read.department',
  ],
  dashboardConfig: {
    primaryKPIs: ['campaigns_active', 'leads_generated', 'cost_per_lead', 'conversion_rate'],
    secondaryKPIs: ['website_traffic', 'social_engagement', 'email_opens', 'event_registrations'],
    charts: ['campaign_performance', 'lead_source', 'channel_roi', 'engagement_trend'],
    quickActions: ['create_campaign', 'launch_email', 'schedule_event', 'analyze_results'],
    alerts: ['campaign_ending', 'budget_alert', 'low_performance', 'lead_spike'],
  },
  navigation: {
    primaryPages: ['dashboard', 'campaigns', 'leads', 'analytics', 'events'],
    secondaryPages: ['reports', 'content', 'social'],
    hiddenPages: ['bookings', 'payments', 'commissions', 'partners', 'audit', 'settings'],
  },
  relationships: {
    reportsTo: 'MANAGING_DIRECTOR',
    manages: [],
    collaboratesWith: ['SALES_DIRECTOR', 'CHANNEL_PARTNER_MANAGER'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['campaign_tools', 'lead_tracking', 'analytics_dashboard'],
    notificationPreferences: ['campaign_alerts', 'lead_notifications', 'weekly_report'],
  },
};

export const CUSTOMER_SUPPORT_LEAD_ROLE: RoleDefinition = {
  code: 'CUSTOMER_SUPPORT_LEAD',
  name: 'Customer Support Lead',
  description: 'Ticket management, escalations, customer satisfaction',
  category: 'INTERNAL' as RoleCategory,
  department: 'SUPPORT' as Department,
  level: 4,
  permissions: [
    'bookings.read.department',
    'customers.read.department',
    'reports.read.team',
  ],
  dashboardConfig: {
    primaryKPIs: ['tickets_open', 'avg_resolution_time', 'customer_satisfaction', 'escalations'],
    secondaryKPIs: ['tickets_today', 'first_response_time', 'reopened_tickets', 'team_performance'],
    charts: ['ticket_trend', 'category_breakdown', 'resolution_time', 'satisfaction_trend'],
    quickActions: ['assign_ticket', 'escalate', 'create_template', 'team_review'],
    alerts: ['high_priority', 'overdue_tickets', 'escalation_needed', 'low_satisfaction'],
  },
  navigation: {
    primaryPages: ['dashboard', 'tickets', 'escalations', 'customers', 'team'],
    secondaryPages: ['reports', 'templates', 'knowledge-base'],
    hiddenPages: ['leads', 'properties', 'payments', 'commissions', 'partners', 'audit', 'settings'],
  },
  relationships: {
    reportsTo: 'MANAGING_DIRECTOR',
    manages: ['CUSTOMER_SUPPORT_EXECUTIVE'],
    collaboratesWith: ['SALES_MANAGER', 'FINANCE_MANAGER', 'CONSTRUCTION_MANAGER'],
    canAssignTo: ['CUSTOMER_SUPPORT_EXECUTIVE'],
  },
  userFlow: {
    defaultLandingPage: 'tickets',
    onboardingPages: ['ticket_system', 'escalation_process', 'customer_handling'],
    notificationPreferences: ['new_tickets', 'escalations', 'daily_summary'],
  },
};

export const CUSTOMER_SUPPORT_EXECUTIVE_ROLE: RoleDefinition = {
  code: 'CUSTOMER_SUPPORT_EXECUTIVE',
  name: 'Customer Support Executive',
  description: 'Ticket resolution, customer communication, query handling',
  category: 'INTERNAL' as RoleCategory,
  department: 'SUPPORT' as Department,
  level: 6,
  permissions: [
    'bookings.read.own',
    'customers.read.own',
  ],
  dashboardConfig: {
    primaryKPIs: ['my_tickets', 'resolved_today', 'avg_resolution', 'satisfaction_score'],
    secondaryKPIs: ['pending_tickets', 'overdue_tickets', 'escalated', 'callbacks'],
    charts: ['my_performance', 'ticket_status', 'response_time', 'satisfaction'],
    quickActions: ['resolve_ticket', 'call_customer', 'escalate', 'create_followup'],
    alerts: ['new_ticket', 'overdue_alert', 'escalation_update', 'callback_due'],
  },
  navigation: {
    primaryPages: ['dashboard', 'my-tickets', 'customers', 'knowledge-base'],
    secondaryPages: ['templates', 'my-performance'],
    hiddenPages: ['leads', 'properties', 'payments', 'commissions', 'partners', 'reports', 'audit', 'settings'],
  },
  relationships: {
    reportsTo: 'CUSTOMER_SUPPORT_LEAD',
    manages: [],
    collaboratesWith: [],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'my-tickets',
    onboardingPages: ['ticket_handling', 'customer_communication', 'escalation_rules'],
    notificationPreferences: ['ticket_assignments', 'customer_replies', 'overdue_alerts'],
  },
};

// ============================================
// EXTERNAL PARTNER ROLES
// ============================================

export const MASTER_CHANNEL_PARTNER_ROLE: RoleDefinition = {
  code: 'MASTER_CHANNEL_PARTNER',
  name: 'Master Channel Partner',
  description: 'Network management, sub-broker coordination, territory management',
  category: 'EXTERNAL_PARTNER' as RoleCategory,
  department: 'PARTNER' as Department,
  level: 2,
  permissions: [
    'leads.read.own', 'leads.create.own',
    'properties.read.project',
    'bookings.read.own',
    'commissions.read.own',
    'partners.read.own', 'partners.update.own',
  ],
  dashboardConfig: {
    primaryKPIs: ['network_bookings', 'network_revenue', 'my_commission', 'active_sub_brokers'],
    secondaryKPIs: ['leads_submitted', 'conversion_rate', 'territory_performance', 'team_size'],
    charts: ['network_performance', 'commission_earnings', 'sub_broker_rankings', 'territory_map'],
    quickActions: ['register_lead', 'add_sub_broker', 'view_properties', 'commission_statement'],
    alerts: ['new_booking', 'commission_credited', 'sub_broker_activity', 'target_achievement'],
  },
  navigation: {
    primaryPages: ['dashboard', 'my-leads', 'my-bookings', 'my-network', 'commissions'],
    secondaryPages: ['properties', 'my-profile', 'documents'],
    hiddenPages: ['payments', 'reports', 'users', 'settings'],
  },
  relationships: {
    reportsTo: 'CHANNEL_PARTNER_MANAGER',
    manages: ['CHANNEL_PARTNER', 'INDIVIDUAL_AGENT'],
    collaboratesWith: ['SALES_MANAGER'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['partner_portal', 'lead_submission', 'network_management'],
    notificationPreferences: ['booking_updates', 'commission_alerts', 'network_updates'],
  },
};

export const CHANNEL_PARTNER_ROLE: RoleDefinition = {
  code: 'CHANNEL_PARTNER',
  name: 'Channel Partner / Broker',
  description: 'Lead generation, deal facilitation, commission tracking',
  category: 'EXTERNAL_PARTNER' as RoleCategory,
  department: 'PARTNER' as Department,
  level: 3,
  permissions: [
    'leads.read.own', 'leads.create.own',
    'properties.read.project',
    'bookings.read.own',
    'commissions.read.own',
    'partners.read.own', 'partners.update.own',
  ],
  dashboardConfig: {
    primaryKPIs: ['my_bookings', 'my_revenue', 'my_commission', 'leads_submitted'],
    secondaryKPIs: ['conversion_rate', 'active_customers', 'pending_payouts', 'target_progress'],
    charts: ['booking_trend', 'commission_history', 'lead_status', 'performance'],
    quickActions: ['register_lead', 'view_properties', 'track_commission', 'update_profile'],
    alerts: ['new_booking', 'commission_update', 'lead_status_change', 'document_expiry'],
  },
  navigation: {
    primaryPages: ['dashboard', 'my-leads', 'my-bookings', 'commissions'],
    secondaryPages: ['properties', 'my-profile', 'documents'],
    hiddenPages: ['payments', 'reports', 'users', 'network', 'settings'],
  },
  relationships: {
    reportsTo: 'MASTER_CHANNEL_PARTNER',
    manages: [],
    collaboratesWith: ['SALES_EXECUTIVE'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['partner_portal', 'lead_submission', 'commission_tracking'],
    notificationPreferences: ['booking_confirmations', 'commission_alerts', 'lead_updates'],
  },
};

export const INDIVIDUAL_AGENT_ROLE: RoleDefinition = {
  code: 'INDIVIDUAL_AGENT',
  name: 'Individual Agent',
  description: 'Direct customer engagement, referral-based acquisition',
  category: 'EXTERNAL_PARTNER' as RoleCategory,
  department: 'PARTNER' as Department,
  level: 4,
  permissions: [
    'leads.read.own', 'leads.create.own',
    'properties.read.project',
    'bookings.read.own',
    'commissions.read.own',
    'partners.read.own', 'partners.update.own',
  ],
  dashboardConfig: {
    primaryKPIs: ['my_leads', 'my_bookings', 'my_commission', 'referrals'],
    secondaryKPIs: ['conversion_rate', 'active_customers', 'pending_commission'],
    charts: ['my_performance', 'commission_trend', 'lead_pipeline'],
    quickActions: ['add_lead', 'browse_properties', 'view_commission', 'customer_referral'],
    alerts: ['new_lead_status', 'commission_credited', 'property_launch'],
  },
  navigation: {
    primaryPages: ['dashboard', 'my-leads', 'my-bookings', 'commissions'],
    secondaryPages: ['properties', 'my-profile'],
    hiddenPages: ['payments', 'reports', 'users', 'network', 'settings'],
  },
  relationships: {
    reportsTo: 'CHANNEL_PARTNER',
    manages: [],
    collaboratesWith: ['SALES_EXECUTIVE'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['agent_portal', 'lead_management', 'commission_overview'],
    notificationPreferences: ['lead_updates', 'commission_alerts'],
  },
};

export const REFERRAL_PARTNER_ROLE: RoleDefinition = {
  code: 'REFERRAL_PARTNER',
  name: 'Referral Partner',
  description: 'Lead referral, incentive-based acquisition',
  category: 'EXTERNAL_PARTNER' as RoleCategory,
  department: 'PARTNER' as Department,
  level: 5,
  permissions: [
    'leads.create.own',
    'properties.read.project',
    'commissions.read.own',
    'partners.read.own', 'partners.update.own',
  ],
  dashboardConfig: {
    primaryKPIs: ['referrals_made', 'successful_conversions', 'referral_bonus', 'active_referrals'],
    secondaryKPIs: ['pending_referrals', 'conversion_rate', 'total_earned'],
    charts: ['referral_status', 'earnings_trend', 'conversion_funnel'],
    quickActions: ['submit_referral', 'track_status', 'view_earnings'],
    alerts: ['referral_converted', 'bonus_credited', 'new_campaign'],
  },
  navigation: {
    primaryPages: ['dashboard', 'submit-referral', 'my-referrals', 'earnings'],
    secondaryPages: ['properties', 'my-profile'],
    hiddenPages: ['leads', 'bookings', 'payments', 'reports', 'settings'],
  },
  relationships: {
    reportsTo: 'CHANNEL_PARTNER_MANAGER',
    manages: [],
    collaboratesWith: [],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['referral_process', 'earning_potential', 'tracking_tools'],
    notificationPreferences: ['referral_updates', 'bonus_alerts'],
  },
};

export const BANK_PARTNER_ROLE: RoleDefinition = {
  code: 'BANK_PARTNER',
  name: 'Bank / Financial Partner',
  description: 'Home loan processing, payment verification',
  category: 'EXTERNAL_PARTNER' as RoleCategory,
  department: 'PARTNER' as Department,
  level: 3,
  permissions: [
    'bookings.read.own',
    'payments.read.own',
    'customers.read.own',
  ],
  dashboardConfig: {
    primaryKPIs: ['loans_processed', 'disbursements', 'pending_verifications', 'avg_processing_time'],
    secondaryKPIs: ['approved_loans', 'rejected_loans', 'total_disbursed', 'active_applications'],
    charts: ['loan_trend', 'processing_time', 'disbursement_status', 'bank_performance'],
    quickActions: ['verify_application', 'update_status', 'request_documents', 'disburse_loan'],
    alerts: ['new_application', 'verification_due', 'document_pending', 'disbursement_scheduled'],
  },
  navigation: {
    primaryPages: ['dashboard', 'applications', 'verifications', 'disbursements'],
    secondaryPages: ['reports', 'my-profile'],
    hiddenPages: ['leads', 'properties', 'commissions', 'payments', 'settings'],
  },
  relationships: {
    reportsTo: 'FINANCE_MANAGER',
    manages: [],
    collaboratesWith: ['SALES_EXECUTIVE', 'FINANCE_MANAGER'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'applications',
    onboardingPages: ['loan_process', 'verification_workflow', 'disbursement'],
    notificationPreferences: ['application_alerts', 'verification_requests'],
  },
};

export const VENDOR_ROLE: RoleDefinition = {
  code: 'VENDOR',
  name: 'Vendor / Supplier',
  description: 'Material supply, service delivery, invoice management',
  category: 'EXTERNAL_PARTNER' as RoleCategory,
  department: 'PARTNER' as Department,
  level: 4,
  permissions: [
    'vendors.read.own', 'vendors.update.own',
    'projects.read.own',
  ],
  dashboardConfig: {
    primaryKPIs: ['active_orders', 'deliveries_made', 'pending_payments', 'quality_score'],
    secondaryKPIs: ['total_invoices', 'overdue_payments', 'upcoming_deliveries', 'performance_rating'],
    charts: ['order_status', 'delivery_history', 'payment_status', 'quality_trend'],
    quickActions: ['submit_invoice', 'update_delivery', 'view_orders', 'request_payment'],
    alerts: ['new_order', 'payment_received', 'delivery_due', 'quality_feedback'],
  },
  navigation: {
    primaryPages: ['dashboard', 'purchase-orders', 'invoices', 'deliveries'],
    secondaryPages: ['my-profile', 'contracts', 'performance'],
    hiddenPages: ['leads', 'properties', 'bookings', 'payments', 'commissions', 'settings'],
  },
  relationships: {
    reportsTo: 'CONSTRUCTION_MANAGER',
    manages: [],
    collaboratesWith: ['SITE_ENGINEER'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['vendor_portal', 'order_management', 'invoice_submission'],
    notificationPreferences: ['order_alerts', 'payment_updates'],
  },
};

// ============================================
// CUSTOMER ROLES
// ============================================

export const PROSPECTIVE_BUYER_ROLE: RoleDefinition = {
  code: 'PROSPECTIVE_BUYER',
  name: 'Prospective Buyer',
  description: 'Property search, inquiry submission, site visit scheduling',
  category: 'CUSTOMER' as RoleCategory,
  department: 'CUSTOMER' as Department,
  level: 6,
  permissions: [
    'leads.create.own',
    'properties.read.project',
    'customers.read.own', 'customers.update.own',
  ],
  dashboardConfig: {
    primaryKPIs: ['saved_properties', 'inquiries_made', 'site_visits', 'shortlisted'],
    secondaryKPIs: ['price_alerts', 'new_launches', 'offers_available', 'emi_estimates'],
    charts: ['search_history', 'price_trends', 'area_comparison', 'property_views'],
    quickActions: ['search_property', 'schedule_visit', 'request_callback', 'calculate_emi'],
    alerts: ['price_drop', 'new_launch', 'visit_reminder', 'offer_expiry'],
  },
  navigation: {
    primaryPages: ['dashboard', 'properties', 'my-inquiries', 'site-visits'],
    secondaryPages: ['saved-searches', 'emi-calculator', 'my-profile'],
    hiddenPages: ['leads', 'bookings', 'payments', 'commissions', 'reports', 'settings'],
  },
  relationships: {
    reportsTo: undefined,
    manages: [],
    collaboratesWith: ['SALES_EXECUTIVE'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'properties',
    onboardingPages: ['property_search', 'inquiry_process', 'site_visit_booking'],
    notificationPreferences: ['property_alerts', 'visit_reminders', 'price_updates'],
  },
};

export const BOOKED_CUSTOMER_ROLE: RoleDefinition = {
  code: 'BOOKED_CUSTOMER',
  name: 'Booked Customer',
  description: 'Payment tracking, document submission, construction updates',
  category: 'CUSTOMER' as RoleCategory,
  department: 'CUSTOMER' as Department,
  level: 5,
  permissions: [
    'bookings.read.own', 'bookings.update.own',
    'payments.read.own', 'payments.create.own',
    'customers.read.own', 'customers.update.own',
    'projects.read.own',
  ],
  dashboardConfig: {
    primaryKPIs: ['booking_status', 'payment_progress', 'construction_stage', 'possession_date'],
    secondaryKPIs: ['next_payment', 'documents_pending', 'loan_status', 'agreement_status'],
    charts: ['payment_schedule', 'construction_progress', 'milestone_timeline', 'investment_value'],
    quickActions: ['make_payment', 'upload_document', 'track_construction', 'contact_support'],
    alerts: ['payment_due', 'construction_update', 'document_request', 'possession_update'],
  },
  navigation: {
    primaryPages: ['dashboard', 'my-booking', 'payments', 'documents', 'construction'],
    secondaryPages: ['my-profile', 'support', 'agreement'],
    hiddenPages: ['leads', 'properties', 'commissions', 'reports', 'settings'],
  },
  relationships: {
    reportsTo: undefined,
    manages: [],
    collaboratesWith: ['SALES_EXECUTIVE', 'FINANCE_MANAGER', 'CUSTOMER_SUPPORT_EXECUTIVE'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['booking_overview', 'payment_process', 'document_requirements'],
    notificationPreferences: ['payment_reminders', 'construction_updates', 'support_responses'],
  },
};

export const INVESTOR_ROLE: RoleDefinition = {
  code: 'INVESTOR',
  name: 'Investor / NRI Buyer',
  description: 'Remote property management, portfolio tracking, virtual visits',
  category: 'CUSTOMER' as RoleCategory,
  department: 'CUSTOMER' as Department,
  level: 5,
  permissions: [
    'bookings.read.own', 'bookings.update.own',
    'payments.read.own', 'payments.create.own',
    'customers.read.own', 'customers.update.own',
    'projects.read.own',
    'properties.read.project',
  ],
  dashboardConfig: {
    primaryKPIs: ['portfolio_value', 'property_count', 'roi_percentage', 'appreciation'],
    secondaryKPIs: ['rental_income', 'vacancy_status', 'market_trend', 'investment_score'],
    charts: ['portfolio_performance', 'value_appreciation', 'rental_yield', 'market_comparison'],
    quickActions: ['virtual_visit', 'view_portfolio', 'market_analysis', 'sell_request'],
    alerts: ['market_update', 'rental_due', 'appreciation_alert', 'maintenance_due'],
  },
  navigation: {
    primaryPages: ['dashboard', 'my-portfolio', 'properties', 'virtual-visits', 'analytics'],
    secondaryPages: ['payments', 'documents', 'my-profile'],
    hiddenPages: ['leads', 'commissions', 'reports', 'settings'],
  },
  relationships: {
    reportsTo: undefined,
    manages: [],
    collaboratesWith: ['SALES_EXECUTIVE', 'FINANCE_MANAGER'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['portfolio_overview', 'virtual_tools', 'investment_analytics'],
    notificationPreferences: ['portfolio_alerts', 'market_updates', 'payment_reminders'],
  },
};

export const CO_APPLICANT_ROLE: RoleDefinition = {
  code: 'CO_APPLICANT',
  name: 'Co-Applicant',
  description: 'Joint ownership, shared payment responsibility',
  category: 'CUSTOMER' as RoleCategory,
  department: 'CUSTOMER' as Department,
  level: 5,
  permissions: [
    'bookings.read.own',
    'payments.read.own', 'payments.create.own',
    'customers.read.own', 'customers.update.own',
  ],
  dashboardConfig: {
    primaryKPIs: ['shared_booking', 'payment_share', 'documents_submitted', 'loan_contribution'],
    secondaryKPIs: ['next_payment', 'emi_status', 'agreement_status'],
    charts: ['payment_contribution', 'document_status', 'timeline'],
    quickActions: ['make_payment', 'upload_document', 'view_agreement', 'contact_support'],
    alerts: ['payment_due', 'document_request', 'co_applicant_update'],
  },
  navigation: {
    primaryPages: ['dashboard', 'my-booking', 'payments', 'documents'],
    secondaryPages: ['my-profile', 'support'],
    hiddenPages: ['leads', 'properties', 'commissions', 'reports', 'settings'],
  },
  relationships: {
    reportsTo: undefined,
    manages: [],
    collaboratesWith: ['BOOKED_CUSTOMER'],
    canAssignTo: [],
  },
  userFlow: {
    defaultLandingPage: 'dashboard',
    onboardingPages: ['co_appointment_overview', 'payment_share', 'document_requirements'],
    notificationPreferences: ['payment_alerts', 'document_requests'],
  },
};

// ============================================
// ALL ROLES EXPORT
// ============================================

export const ALL_ROLES: Record<string, RoleDefinition> = {
  // Internal - Executive
  SUPER_ADMIN: SUPER_ADMIN_ROLE,
  MANAGING_DIRECTOR: MANAGING_DIRECTOR_ROLE,
  
  // Internal - Sales
  SALES_DIRECTOR: SALES_DIRECTOR_ROLE,
  SALES_MANAGER: SALES_MANAGER_ROLE,
  TEAM_LEADER: TEAM_LEADER_ROLE,
  SALES_EXECUTIVE: SALES_EXECUTIVE_ROLE,
  TELECALLER: TELECALLER_ROLE,
  CHANNEL_PARTNER_MANAGER: CHANNEL_PARTNER_MANAGER_ROLE,
  
  // Internal - Finance
  FINANCE_MANAGER: FINANCE_MANAGER_ROLE,
  ACCOUNTANT: ACCOUNTANT_ROLE,
  COLLECTIONS_EXECUTIVE: COLLECTIONS_EXECUTIVE_ROLE,
  
  // Internal - Legal
  LEGAL_MANAGER: LEGAL_MANAGER_ROLE,
  COMPLIANCE_OFFICER: COMPLIANCE_OFFICER_ROLE,
  LEGAL_EXECUTIVE: LEGAL_EXECUTIVE_ROLE,
  
  // Internal - Construction
  CONSTRUCTION_MANAGER: CONSTRUCTION_MANAGER_ROLE,
  SITE_ENGINEER: SITE_ENGINEER_ROLE,
  
  // Internal - Other
  CRM_ADMIN: CRM_ADMIN_ROLE,
  MARKETING_MANAGER: MARKETING_MANAGER_ROLE,
  CUSTOMER_SUPPORT_LEAD: CUSTOMER_SUPPORT_LEAD_ROLE,
  CUSTOMER_SUPPORT_EXECUTIVE: CUSTOMER_SUPPORT_EXECUTIVE_ROLE,
  
  // External Partners
  MASTER_CHANNEL_PARTNER: MASTER_CHANNEL_PARTNER_ROLE,
  CHANNEL_PARTNER: CHANNEL_PARTNER_ROLE,
  INDIVIDUAL_AGENT: INDIVIDUAL_AGENT_ROLE,
  REFERRAL_PARTNER: REFERRAL_PARTNER_ROLE,
  BANK_PARTNER: BANK_PARTNER_ROLE,
  VENDOR: VENDOR_ROLE,
  
  // Customers
  PROSPECTIVE_BUYER: PROSPECTIVE_BUYER_ROLE,
  BOOKED_CUSTOMER: BOOKED_CUSTOMER_ROLE,
  INVESTOR: INVESTOR_ROLE,
  CO_APPLICANT: CO_APPLICANT_ROLE,
};

// ============================================
// HELPER FUNCTIONS
// ============================================

export function getRoleByCode(code: string): RoleDefinition | undefined {
  return ALL_ROLES[code];
}

export function getRolesByDepartment(department: Department): RoleDefinition[] {
  return Object.values(ALL_ROLES).filter(role => role.department === department);
}

export function getRolesByCategory(category: RoleCategory): RoleDefinition[] {
  return Object.values(ALL_ROLES).filter(role => role.category === category);
}

export function getManagedRoles(roleCode: string): string[] {
  const role = ALL_ROLES[roleCode];
  return role?.relationships.manages || [];
}

export function getReportingLine(roleCode: string): string[] {
  const line: string[] = [];
  let current = roleCode;
  
  while (current) {
    const role = ALL_ROLES[current];
    if (role?.relationships.reportsTo) {
      line.push(role.relationships.reportsTo);
      current = role.relationships.reportsTo;
    } else {
      break;
    }
  }
  
  return line;
}

export function hasPermission(roleCode: string, permissionCode: string): boolean {
  const role = ALL_ROLES[roleCode];
  return role?.permissions.includes(permissionCode) || false;
}

export function canAssignRole(assignerRole: string, targetRole: string): boolean {
  const role = ALL_ROLES[assignerRole];
  if (!role) return false;
  
  if (role.relationships.canAssignTo.includes('*')) return true;
  return role.relationships.canAssignTo.includes(targetRole);
}

export default ALL_ROLES;
