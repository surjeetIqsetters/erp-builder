// Real Estate ERP - Component Exports
// Enterprise-grade Real Estate Management System
// Complete Implementation with all modules

// Core Modules
export { LeadManagement } from './leads/LeadManagement';
export { BookingManagement } from './bookings/BookingManagement';
export { PaymentManagement } from './payments/PaymentManagement';
export { CommissionManagement } from './commissions/CommissionManagement';
export { ReportsDashboard } from './reports/ReportsDashboard';
export { HandoverManagement } from './handover/HandoverManagement';
export { PostSalesManagement } from './post-sales/PostSalesManagement';

// Phase A Modules
export { default as KYCManagement } from './kyc/KYCManagement';
export { default as PaymentGatewayManagement } from './payments/PaymentGatewayManagement';
export { default as AgreementManagement } from './agreements/AgreementManagement';
export { default as AdminModule } from './admin/AdminModule';

// Advanced Modules
export { default as AnalyticsDashboard } from './analytics/AnalyticsDashboard';
export { default as CustomerManagement } from './customers/CustomerManagement';
export { default as FraudDetection } from './fraud/FraudDetection';
export { default as CancellationsManagement } from './cancellations/CancellationsManagement';
export { default as SupportTickets } from './support/SupportTickets';
export { default as WarrantyManagement } from './warranty/WarrantyManagement';
export { default as NotificationCenter } from './notifications/NotificationCenter';
export { default as ChannelPartnerPortalEnhanced } from './channel-partner/ChannelPartnerPortalEnhanced';
export { default as MonitoringDashboard } from './monitoring/MonitoringDashboard';
export { default as APIDocumentation } from './docs/APIDocumentation';

// Property & Inventory
export { PropertyManagementPage } from './property-inventory';

// Vendor Management
export { VendorManagementPage } from './vendors';

// RBAC Management
export { AdvancedRBACManagement } from './rbac';

// Common Components
export { UniversalTable } from './common';
export type { ColumnDef, TableAction, TableConfig } from './common';
