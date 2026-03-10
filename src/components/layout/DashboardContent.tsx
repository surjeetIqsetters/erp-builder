'use client';

import { Loader2 } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

// Import comprehensive ERP modules
import { LeadManagement } from '@/components/erp/leads/LeadManagement';
import { BookingManagement } from '@/components/erp/bookings/BookingManagement';
import { PaymentManagement } from '@/components/erp/payments/PaymentManagement';
import { CommissionManagement } from '@/components/erp/commissions/CommissionManagement';
import { ReportsDashboard } from '@/components/erp/reports/ReportsDashboard';
import { HandoverManagement } from '@/components/erp/handover/HandoverManagement';
import { PostSalesManagement } from '@/components/erp/post-sales/PostSalesManagement';

// Import Platform Admin Pages
import TenantManagementPage from '@/components/platform-admin/TenantManagementPage';
import SubscriptionPlansPage from '@/components/platform-admin/SubscriptionPlansPage';

// Import Sales Executive Pages
import { MyLeadsPage, SiteVisitsPage } from '@/components/erp/sales-executive';

// Import Finance Manager Pages
import { PaymentsManagementPage, CollectionsPage, CommissionsPage } from '@/components/erp/finance-manager';

// Import Legal Manager Pages
import { KYCManagementPage, DocumentsManagementPage, CompliancePage } from '@/components/erp/legal-manager';

// Import Customer Pages
import { 
  CustomerPortalPage, MyBookingPage, MyPaymentsPage, 
  MyDocumentsPage, MyProfilePage, CustomerSupportPage 
} from '@/components/erp/customer';

// Import Channel Partner Pages
import { PartnerLeadsPage, PartnerCommissionsPage } from '@/components/erp/channel-partner';

// Import Vendor Pages (direct imports to avoid index.ts issues)
import PurchaseOrdersPage from '@/components/erp/vendor/PurchaseOrdersPage';
import VendorInvoicesPage from '@/components/erp/vendor/VendorInvoicesPage';
import VendorProfilePage from '@/components/erp/vendor/VendorProfilePage';

// Import new Phase A modules
import KYCManagement from '@/components/erp/kyc/KYCManagement';
import PaymentGatewayManagement from '@/components/erp/payments/PaymentGatewayManagement';
import AgreementManagement from '@/components/erp/agreements/AgreementManagement';
import AdminModule from '@/components/erp/admin/AdminModule';
import { QuotationGenerator } from '@/components/erp/sales';

// Import Account Switcher and Role Creator
import { AccountSwitcher } from '@/components/erp/admin/AccountSwitcher';
import { RoleCreator } from '@/components/erp/admin/RoleCreator';

// Import Role Dashboard
import { RoleDashboard, mapRoleCode } from '@/components/erp/dashboards/RoleDashboards';

// Import new advanced modules
import AnalyticsDashboard from '@/components/erp/analytics/AnalyticsDashboard';
import CustomerManagement from '@/components/erp/customers/CustomerManagement';
import FraudDetection from '@/components/erp/fraud/FraudDetection';
import CancellationsManagement from '@/components/erp/cancellations/CancellationsManagement';
import SupportTickets from '@/components/erp/support/SupportTickets';
import WarrantyManagement from '@/components/erp/warranty/WarrantyManagement';
import NotificationCenter from '@/components/erp/notifications/NotificationCenter';
import ChannelPartnerPortalEnhanced from '@/components/erp/channel-partner/ChannelPartnerPortalEnhanced';
import MonitoringDashboard from '@/components/erp/monitoring/MonitoringDashboard';
import { VendorMonitor, ChannelPartnerMonitor, SalesTeamMonitor } from '@/components/erp/monitoring';
import APIDocumentation from '@/components/erp/docs/APIDocumentation';
import { PropertyManagementPage } from '@/components/erp/property-inventory';
import { VendorManagementPage } from '@/components/erp/vendors';
import { AdvancedRBACManagement } from '@/components/erp/rbac';
import { InventoryMatrixPage } from '@/components/erp/inventory';
import { AgreementGeneratorPage, KYCDocumentManager, DigitalSignatureManagement } from '@/components/erp/legal';
import { LeadDetailPage } from '@/components/erp/leads';
import { CustomerDetailPage } from '@/components/erp/customers';
import { PropertyDetailPage } from '@/components/erp/property-inventory';
import { ProjectDetailPage, ProjectsPage } from '@/components/erp/projects';
import { SiteVisitScheduler } from '@/components/erp/sales';
import { PaymentCollectionPage, DemandLetterGenerator } from '@/components/erp/finance';
import { TallyIntegrationDashboard } from '@/components/erp/integrations';

// Import portals
import { CustomerPortal, VendorPortal, ChannelPartnerPortal } from '@/components/erp/portals';
import { SalesExecutivePortal, SalesManagerPortal, TeamLeaderPortal, TelecallerPortal } from '@/components/erp/sales';
import AuditManagement from '@/components/erp/audit/AuditManagement';
import { FinanceManagerPortal, AccountantPortal, CollectionsExecutivePortal } from '@/components/erp/finance';
import { LegalManagerPortal, LegalExecutivePortal, ComplianceOfficerPortal } from '@/components/erp/legal';
import { ConstructionManagerPortal, SiteEngineerPortal, ConstructionManagement, ConstructionProgressPage } from '@/components/erp/construction';
import { SupportLeadPortal, SupportExecutivePortal } from '@/components/erp/support';
import { MarketingManagerPortal } from '@/components/erp/marketing';
import { CommunicationManagement, WhatsAppIntegration } from '@/components/erp/communication';
import { TaskManagement } from '@/components/erp/tasks';
import { ProjectManagement } from '@/components/erp/projects';
import { SuperAdminDashboard, TenantManagement } from '@/components/erp/super-admin';

// Import CRUD Demo
import { CRUDDemo } from '@/components/crud/CRUDDemo';

// Import advanced features
import GanttChartTimeline from '@/components/erp/gantt/GanttChartTimeline';

// Import Offers Management
import { OffersManagement } from '@/components/erp/offers';

// Types
import { RoleAccessResult } from '@/hooks/useRoleAccess';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Format currency
const formatCurrency = (amount: number) => {
  if (!amount && amount !== 0) return '-';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

// Format date
const formatDate = (date: string | Date) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

interface DashboardStats {
  leads: { total: number; new: number; byStatus: { status: string; _count: number }[] };
  properties: { total: number; available: number; booked: number };
  bookings: { total: number; revenue: number };
  payments: { pending: number };
  projects: { active: number };
  tasks: { pending: number };
}

interface User {
  id: string;
  email: string;
  name: string;
  currentRole?: {
    code: string;
  };
}

interface DashboardContentProps {
  activeModule: string;
  dataLoading: boolean;
  dashboardStats: DashboardStats | null;
  user: User | null;
  roleAccess: RoleAccessResult;
  onModuleChange?: (moduleId: string) => void;
}

export function DashboardContent({
  activeModule,
  dataLoading,
  dashboardStats,
  user,
  roleAccess,
  onModuleChange,
}: DashboardContentProps) {
  if (dataLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  const renderContent = () => {
    switch (activeModule) {
      case 'dashboard':
        return (
          <div className="space-y-6">
            {/* Role-Specific Dashboard */}
            {user?.currentRole?.code && (
              <RoleDashboard role={mapRoleCode(user.currentRole.code)} onModuleChange={onModuleChange} />
            )}

            {/* Page Header with Tabs */}
            <div className="space-y-4">
              {/* Tabs Navigation */}
              <div className="border-b border-gray-200 dark:border-gray-700">
                <div className="flex gap-6 -mb-px overflow-x-auto">
                  {['Overview', 'Analytics', 'Reports', 'Settings'].map((tab, idx) => (
                    <button
                      key={tab}
                      className={cn(
                        "pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                        idx === 0
                          ? "border-gray-900 dark:border-white text-gray-900 dark:text-white"
                          : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                      )}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3">
                {roleAccess.canPerformAction('leads.export') && (
                  <Button variant="outline" size="sm">
                    Export
                  </Button>
                )}
                {roleAccess.canPerformAction('leads.create') && (
                  <Button size="sm">
                    Add New
                  </Button>
                )}
              </div>
            </div>

            {/* Stats Grid */}
            {dashboardStats && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Total Leads</CardDescription>
                    <CardTitle className="text-3xl">{dashboardStats.leads.total}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Badge variant="secondary">+{dashboardStats.leads.new} new</Badge>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Available Properties</CardDescription>
                    <CardTitle className="text-3xl">{dashboardStats.properties.available}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Progress value={dashboardStats.properties.available / dashboardStats.properties.total * 100} />
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Total Revenue</CardDescription>
                    <CardTitle className="text-3xl">{formatCurrency(dashboardStats.bookings.revenue)}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Badge variant="secondary">{dashboardStats.bookings.total} bookings</Badge>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Pending Payments</CardDescription>
                    <CardTitle className="text-3xl">{dashboardStats.payments.pending}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Badge variant="destructive">Action Required</Badge>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        );

      case 'analytics':
        return <AnalyticsDashboard />;
      
      case 'leads':
        return <LeadManagement />;
      
      case 'customers':
        return <CustomerManagement />;
      
      case 'properties':
        return <PropertyManagementPage />;
      
      case 'inventory-matrix':
        return <InventoryMatrixPage />;
      
      case 'projects':
        return <ProjectsPage />;
      
      case 'bookings':
        return <BookingManagement />;
      
      case 'payments':
        return <PaymentManagement />;
      
      case 'payment-gateway':
        return <PaymentGatewayManagement />;
      
      case 'commissions':
        return <CommissionManagement />;
      
      case 'channel-partners':
        return <ChannelPartnerPortalEnhanced />;
      
      case 'vendors':
        return <VendorManagementPage />;
      
      case 'kyc':
        return <KYCManagement />;
      
      case 'agreements':
        return <AgreementManagement />;
      
      case 'agreement-generator':
        return <AgreementGeneratorPage />;
      
      case 'cancellations':
        return <CancellationsManagement />;
      
      case 'fraud':
        return <FraudDetection />;
      
      case 'tasks':
        return <TaskManagement />;
      
      case 'construction':
        return <ConstructionManagement />;
      
      case 'construction-progress':
        return <ConstructionProgressPage />;
      
      case 'handover':
        return <HandoverManagement />;
      
      case 'warranty':
        return <WarrantyManagement />;
      
      case 'post-sales':
        return <PostSalesManagement />;
      
      case 'support':
        return <SupportTickets />;
      
      case 'notifications':
        return <NotificationCenter />;
      
      case 'reports':
        return <ReportsDashboard />;
      
      case 'api-docs':
        return <APIDocumentation />;
      
      case 'rbac':
        return <AdvancedRBACManagement />;
      
      case 'users':
        return <AdvancedRBACManagement />;
      
      case 'user-management':
        return <AdvancedRBACManagement />;
      
      case 'audit-logs':
        return <AuditManagement />;
      
      case 'project-management':
        return <ProjectManagement />;
      
      case 'system-settings':
        return <AdminModule />;
      
      case 'accounts':
        return <AccountSwitcher />;
      
      case 'roles':
        return <RoleCreator />;
      
      case 'admin':
        return <AdminModule />;
      
      case 'monitoring':
        return <MonitoringDashboard />;
      
      case 'crud-demo':
        return <CRUDDemo />;
      
      // SuperAdmin Monitoring Routes
      case 'vendor-monitor':
        return <VendorMonitor />;
      
      case 'partner-monitor':
        return <ChannelPartnerMonitor />;
      
      case 'sales-monitor':
        return <SalesTeamMonitor />;
      
      // Portal routes for external users
      case 'customer-portal':
        return <CustomerPortal />;
      
      case 'vendor-portal':
        return <VendorPortal />;
      
      case 'cp-portal':
        return <ChannelPartnerPortal />;
      
      // Sales role portals
      case 'sales-exec-portal':
        return <SalesExecutivePortal />;
      
      case 'sales-manager-portal':
        return <SalesManagerPortal />;
      
      case 'team-leader-portal':
        return <TeamLeaderPortal />;
      
      case 'telecaller-portal':
        return <TelecallerPortal />;
      
      // Finance role portals
      case 'finance-manager-portal':
        return <FinanceManagerPortal />;
      
      case 'accountant-portal':
        return <AccountantPortal />;
      
      case 'collections-exec-portal':
        return <CollectionsExecutivePortal />;
      
      // Legal role portals
      case 'legal-manager-portal':
        return <LegalManagerPortal />;
      
      case 'legal-exec-portal':
        return <LegalExecutivePortal />;
      
      case 'compliance-officer-portal':
        return <ComplianceOfficerPortal />;
      
      // Construction role portals
      case 'construction-manager-portal':
        return <ConstructionManagerPortal />;
      
      case 'site-engineer-portal':
        return <SiteEngineerPortal />;
      
      // Support role portals
      case 'support-lead-portal':
        return <SupportLeadPortal />;
      
      case 'support-exec-portal':
        return <SupportExecutivePortal />;
      
      // Marketing role portal
      case 'marketing-manager-portal':
        return <MarketingManagerPortal />;
      
      // Communication
      case 'communication':
        return <CommunicationManagement />;
      
      // Super Admin (SaaS Management)
      case 'super-admin':
        return <SuperAdminDashboard />;
      
      case 'tenants':
        return <TenantManagement />;
      
      // Platform Admin Routes
      case 'tenant-management':
        return <TenantManagementPage />;
      
      case 'subscription-plans':
        return <SubscriptionPlansPage />;
      
      // Sales Executive Routes
      case 'my-leads':
        return <MyLeadsPage />;
      
      case 'my-customers':
        return <CustomerManagement />;
      
      case 'my-bookings':
        return <BookingManagement />;
      
      case 'site-visits':
        return <SiteVisitsPage />;
      
      case 'site-visit-scheduler':
        return <SiteVisitScheduler />;
      
      case 'quotation-generator':
        return <QuotationGenerator />;
      
      // Detail Pages
      case 'lead-detail':
        return <LeadDetailPage />;
      
      case 'customer-detail':
        return <CustomerDetailPage />;
      
      case 'property-detail':
        return <PropertyDetailPage />;
      
      case 'project-detail':
        return <ProjectDetailPage />;
      
      // Finance Manager Routes
      case 'payments-management':
        return <PaymentsManagementPage />;
      
      case 'commissions-management':
        return <CommissionsPage />;
      
      case 'collections':
        return <CollectionsPage />;
      
      case 'payment-collection':
        return <PaymentCollectionPage />;
      
      case 'demand-letter':
        return <DemandLetterGenerator />;
      
      // Tally Integration
      case 'tally-integration':
        return <TallyIntegrationDashboard />;
      
      // Legal Manager Routes
      case 'kyc-management':
        return <KYCManagementPage />;
      
      case 'agreements-management':
        return <AgreementManagement />;
      
      case 'documents-management':
        return <DocumentsManagementPage />;
      
      case 'compliance':
        return <CompliancePage />;
      
      case 'kyc-documents':
        return <KYCDocumentManager />;
      
      case 'digital-signatures':
        return <DigitalSignatureManagement />;
      
      // Customer Portal Routes
      case 'my-booking':
        return <MyBookingPage />;
      
      case 'my-payments':
        return <MyPaymentsPage />;
      
      case 'my-documents':
        return <MyDocumentsPage />;
      
      case 'my-support':
        return <CustomerSupportPage />;
      
      case 'my-profile':
        return <MyProfilePage />;
      
      // Channel Partner Routes
      case 'partner-leads':
        return <PartnerLeadsPage />;
      
      case 'partner-bookings':
        return <BookingManagement />;
      
      case 'partner-commissions':
        return <PartnerCommissionsPage />;
      
      case 'partner-documents':
        return <MyDocumentsPage />;
      
      // Vendor Routes
      case 'purchase-orders':
        return <PurchaseOrdersPage />;
      
      case 'invoices':
        return <VendorInvoicesPage />;
      
      case 'vendor-payments':
        return <MyPaymentsPage />;
      
      case 'vendor-documents':
        return <MyDocumentsPage />;
      
      case 'vendor-profile':
        return <VendorProfilePage />;
      
      // Gantt Chart / Project Timeline
      case 'gantt-chart':
      case 'project-timeline':
      case 'gantt-timeline':
        return <GanttChartTimeline />;
      
      // WhatsApp Integration
      case 'whatsapp-integration':
        return <WhatsAppIntegration />;
      
      // Offers & Discounts
      case 'offers':
      case 'offers-management':
        return <OffersManagement />;
      
      default:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="capitalize">{activeModule.replace(/-/g, ' ')}</CardTitle>
              <CardDescription>Module under development</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-gray-500">This module is currently being developed.</p>
            </CardContent>
          </Card>
        );
    }
  };

  return (
    <ScrollArea className="flex-1 p-6 scrollbar-thin">
      <div className="max-w-7xl mx-auto space-y-6 pb-8 animate-fadeIn">
        {renderContent()}
      </div>
    </ScrollArea>
  );
}

export default DashboardContent;
