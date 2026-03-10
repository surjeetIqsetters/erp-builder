/**
 * ============================================
 * REPOSITORIES INDEX
 * ============================================
 * 
 * Central export for all data access repositories
 * 
 * Repositories provide:
 * - Data access abstraction
 * - Query building
 * - Pagination support
 * - Transaction support
 * 
 * @module repositories
 */

// ============================================
// BASE REPOSITORY
// ============================================

export { BaseRepository } from './base.repository';
export type {
  PaginatedResult,
  PaginationParams,
  SortParams,
  TransactionClient,
} from './base.repository';

// ============================================
// LEAD REPOSITORY
// ============================================

export { leadRepository, LeadRepository } from './lead.repository';
export type {
  LeadWithRelations,
  CreateLeadDTO,
  UpdateLeadDTO,
  LeadFilterDTO,
  LeadStatistics,
} from './lead.repository';

// ============================================
// BOOKING REPOSITORY
// ============================================

export { bookingRepository, BookingRepository } from './booking.repository';
export type {
  BookingWithRelations,
  CreateBookingDTO,
  UpdateBookingDTO,
  BookingFilterDTO,
  BookingStatistics,
} from './booking.repository';

// ============================================
// CUSTOMER REPOSITORY
// ============================================

export { customerRepository, CustomerRepository } from './customer.repository';
export type {
  CustomerWithRelations,
  CreateCustomerDTO,
  UpdateCustomerDTO,
  CustomerFilterDTO,
  CustomerStatistics,
} from './customer.repository';

// ============================================
// USER REPOSITORY
// ============================================

export { userRepository, UserRepository } from './user.repository';
export type {
  UserWithRelations,
  CreateUserDTO,
  UpdateUserDTO,
  UserFilterDTO,
  UserStatistics,
} from './user.repository';

// ============================================
// PROPERTY REPOSITORY
// ============================================

export { propertyRepository, PropertyRepository } from './property.repository';
export type {
  PropertyWithRelations,
  CreatePropertyDTO,
  UpdatePropertyDTO,
  PropertyFilterDTO,
  PropertyStatistics,
} from './property.repository';

// ============================================
// DOCUMENT REPOSITORY
// ============================================

export { documentRepository, DocumentRepository } from './document.repository';
export type {
  DocumentWithRelations,
  CreateDocumentDTO,
  UpdateDocumentDTO,
  DocumentFilterDTO,
  DocumentStatistics,
} from './document.repository';

// ============================================
// TASK REPOSITORY
// ============================================

export { taskRepository, TaskRepository } from './task.repository';
export type {
  TaskWithRelations,
  CreateTaskDTO,
  UpdateTaskDTO,
  TaskFilterDTO,
  TaskStatistics,
} from './task.repository';

// ============================================
// SITE VISIT REPOSITORY
// ============================================

export { siteVisitRepository, SiteVisitRepository } from './site-visit.repository';
export type {
  SiteVisitWithRelations,
  CreateSiteVisitDTO,
  UpdateSiteVisitDTO,
  SiteVisitFilterDTO,
  SiteVisitStatistics,
} from './site-visit.repository';

// ============================================
// PROJECT REPOSITORY
// ============================================

export { projectRepository, ProjectRepository } from './project.repository';
export type {
  ProjectWithRelations,
  CreateProjectDTO,
  UpdateProjectDTO,
  ProjectFilterDTO,
  ProjectStatistics,
} from './project.repository';

// ============================================
// PAYMENT REPOSITORY
// ============================================

export { paymentRepository, PaymentRepository } from './payment.repository';
export type {
  PaymentWithRelations,
  CreatePaymentDTO,
  UpdatePaymentDTO,
  PaymentFilterDTO,
  PaymentStatistics,
} from './payment.repository';

// ============================================
// SUPPORT TICKET REPOSITORY
// ============================================

export { supportTicketRepository, SupportTicketRepository } from './support-ticket.repository';
export type {
  SupportTicketWithRelations,
  CreateSupportTicketDTO,
  UpdateSupportTicketDTO,
  SupportTicketFilterDTO,
  SupportTicketStatistics,
} from './support-ticket.repository';

// ============================================
// WARRANTY REPOSITORY
// ============================================

export { warrantyRepository, WarrantyRepository } from './warranty.repository';
export type {
  WarrantyWithRelations,
  CreateWarrantyDTO,
  UpdateWarrantyDTO,
  WarrantyFilterDTO,
  CreateWarrantyClaimDTO,
  UpdateWarrantyClaimDTO,
  WarrantyStatistics,
} from './warranty.repository';
