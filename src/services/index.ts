/**
 * ============================================
 * SERVICES INDEX
 * ============================================
 * 
 * Central export for all business logic services
 * 
 * Services provide:
 * - Business logic encapsulation
 * - Data validation
 * - Event emission
 * - Caching
 * - Error handling
 * 
 * @module services
 */

// ============================================
// LEAD SERVICE
// ============================================

export { leadService, LeadService } from './lead.service';
export type { 
  CreateLeadInput, 
  UpdateLeadInput, 
  LeadQueryInput, 
  LeadScore,
  PaginatedLeads,
  AddActivityInput 
} from './lead.service';

// ============================================
// BOOKING SERVICE
// ============================================

export { bookingService, BookingService } from './booking.service';
export type {
  CreateBookingInput,
  UpdateBookingInput,
  PaymentSchedule,
  QuotationDetails,
  BookingFilter,
  BookingStatistics,
} from './booking.service';

// ============================================
// PAYMENT SERVICE
// ============================================

export { paymentService, PaymentService } from './payment.service';
export type {
  RecordPaymentInput,
  PaymentFilter,
  PaymentStatistics,
  DemandLetter,
} from './payment.service';

// ============================================
// COMMISSION SERVICE
// ============================================

export { commissionService, CommissionService } from './commission.service';
export type {
  CommissionTier,
  CalculateCommissionInput,
  CommissionCalculationResult,
  CreateCommissionInput,
  UpdateCommissionInput,
  CommissionFilter,
  CommissionStatistics,
  ApprovalResult,
  ClawbackInput,
} from './commission.service';

// ============================================
// CUSTOMER SERVICE
// ============================================

export { customerService, CustomerService } from './customer.service';
export type {
  CreateCustomerInput,
  UpdateCustomerInput,
  CustomerFilter,
  CustomerStatistics,
  KYCDocumentInput,
  CoApplicantInput,
  NomineeInput,
  CommunicationPreferences,
  CustomerWithRelations,
} from './customer.service';

// ============================================
// PROPERTY SERVICE
// ============================================

export { propertyService, PropertyService } from './property.service';
export type {
  CreatePropertyInput,
  UpdatePropertyInput,
  PropertyFilter,
  PropertyStatistics,
  BlockPropertyInput,
  PriceCalculationInput,
  PriceCalculationResult,
  PropertyWithRelations,
} from './property.service';

// ============================================
// REPORT SERVICE
// ============================================

export { reportService, ReportService } from './report.service';
export type {
  DateRangeFilter,
  SalesReport,
  RevenueReport,
  InventoryReport,
  TeamPerformanceReport,
  ChannelPartnerReport,
  LeadAnalytics,
  PaymentCollectionReport,
  DashboardStats,
  ReportFilter,
} from './report.service';

// ============================================
// HANDOVER SERVICE
// ============================================

export { handoverService, HandoverService } from './handover.service';
export type {
  CreateHandoverInput,
  UpdateHandoverInput,
  InspectionItem,
  InspectionChecklist,
  RequiredDocument,
  KeyHandoverInput,
  HandoverFilter,
  HandoverStatistics,
  HandoverWithRelations,
} from './handover.service';

// ============================================
// NOTIFICATION SERVICE
// ============================================

export { notificationService, NotificationService } from './notification.service';
export type {
  NotificationChannel,
  NotificationPriority,
  NotificationStatus,
  SendNotificationInput,
  NotificationTemplate,
  NotificationPreferences,
  NotificationResult,
  NotificationStatistics,
} from './notification.service';

// ============================================
// WORKFLOW SERVICE
// ============================================

export { workflowService, WorkflowService } from './workflow.service';
export type {
  WorkflowTriggerType,
  WorkflowStatus,
  TriggerCondition,
  WorkflowTrigger,
  WorkflowAction,
  WorkflowDefinition,
  WorkflowExecution,
  CreateWorkflowInput,
  UpdateWorkflowInput,
  ExecuteWorkflowInput,
} from './workflow.service';

// ============================================
// DOCUMENT SERVICE
// ============================================

export { documentService, DocumentService } from './document.service';
export type {
  CreateDocumentInput,
  UpdateDocumentInput,
  DocumentQueryInput,
  PaginatedDocuments,
} from './document.service';

// ============================================
// TASK SERVICE
// ============================================

export { taskService, TaskService } from './task.service';
export type {
  CreateTaskInput,
  UpdateTaskInput,
  TaskQueryInput,
  PaginatedTasks,
} from './task.service';

// ============================================
// SITE VISIT SERVICE
// ============================================

export { siteVisitService, SiteVisitService } from './site-visit.service';
export type {
  CreateSiteVisitInput,
  UpdateSiteVisitInput,
  CompleteSiteVisitInput,
  SiteVisitQueryInput,
  PaginatedSiteVisits,
} from './site-visit.service';

// ============================================
// PROJECT SERVICE
// ============================================

export { projectService, ProjectService } from './project.service';
export type {
  CreateProjectInput,
  UpdateProjectInput,
  ProjectQueryInput,
  PaginatedProjects,
  ProjectAvailability,
} from './project.service';

// ============================================
// SUPPORT TICKET SERVICE
// ============================================

export { supportTicketService, SupportTicketService } from './support-ticket.service';
export type {
  CreateTicketInput,
  UpdateTicketInput,
  TicketQueryInput,
  PaginatedTickets,
} from './support-ticket.service';

// ============================================
// WARRANTY SERVICE
// ============================================

export { warrantyService, WarrantyService } from './warranty.service';
export type {
  CreateWarrantyInput,
  UpdateWarrantyInput,
  WarrantyQueryInput,
  CreateClaimInput,
  UpdateClaimInput,
  PaginatedWarranties,
} from './warranty.service';
