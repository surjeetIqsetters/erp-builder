// Real Estate ERP - Type Definitions

// ============================================
// USER & AUTHENTICATION TYPES
// ============================================

export type UserRole = 
  | 'SUPER_ADMIN' | 'MANAGING_DIRECTOR' | 'SALES_DIRECTOR' | 'SALES_MANAGER' 
  | 'TEAM_LEADER' | 'SENIOR_SALES_EXECUTIVE' | 'SALES_EXECUTIVE' | 'TELECALLER'
  | 'CHANNEL_PARTNER_MANAGER' | 'FINANCE_DIRECTOR' | 'FINANCE_MANAGER' 
  | 'ACCOUNTANT' | 'COLLECTIONS_EXECUTIVE' | 'LEGAL_MANAGER' | 'LEGAL_EXECUTIVE'
  | 'COMPLIANCE_OFFICER' | 'CONSTRUCTION_MANAGER' | 'SITE_ENGINEER'
  | 'CHANNEL_PARTNER_ADMIN' | 'CHANNEL_PARTNER_AGENT' | 'CUSTOMER' | 'INVESTOR';

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  alternatePhone?: string;
  role: UserRole;
  employeeId?: string;
  department?: string;
  designation?: string;
  avatar?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  profile?: UserProfile;
}

export interface UserProfile {
  id: string;
  userId: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  dateOfBirth?: string;
  gender?: string;
  panNumber?: string;
  aadhaarNumber?: string;
}

// ============================================
// PROJECT & PROPERTY TYPES
// ============================================

export type ProjectStatus = 'PLANNING' | 'PRE_LAUNCH' | 'LAUNCHED' | 'UNDER_CONSTRUCTION' | 'READY_TO_MOVE' | 'COMPLETED' | 'ON_HOLD';
export type PropertyType = 'APARTMENT' | 'VILLA' | 'PLOT' | 'COMMERCIAL_OFFICE' | 'COMMERCIAL_SHOP' | 'COMMERCIAL_SHOWROOM' | 'INDUSTRIAL';
export type PropertyStatus = 'AVAILABLE' | 'BLOCKED' | 'BOOKED' | 'SOLD' | 'HELD' | 'UNDER_CONSTRUCTION' | 'READY_TO_MOVE';
export type UnitConfiguration = 'ONE_BHK' | 'ONE_BHK_STUDY' | 'TWO_BHK' | 'TWO_BHK_STUDY' | 'THREE_BHK' | 'THREE_BHK_STUDY' | 'FOUR_BHK' | 'FOUR_BHK_PLUS' | 'DUPLEX' | 'PENTHOUSE' | 'SHOP' | 'OFFICE' | 'SHOWROOM';

export interface Project {
  id: string;
  name: string;
  code: string;
  description?: string;
  type?: string;
  status: ProjectStatus;
  reraNumber?: string;
  reraWebsite?: string;
  totalArea?: number;
  totalUnits?: number;
  totalFloors?: number;
  startDate?: string;
  expectedCompletion?: string;
  actualCompletion?: string;
  location?: string;
  city: string;
  state: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  amenities?: string;
  specifications?: string;
  brochure?: string;
  videoUrl?: string;
  virtualTourUrl?: string;
  developerName?: string;
  priceRangeMin?: number;
  priceRangeMax?: number;
  createdAt: string;
  updatedAt: string;
  towers?: Tower[];
  properties?: Property[];
  milestones?: ProjectMilestone[];
}

export interface Tower {
  id: string;
  projectId: string;
  name: string;
  code?: string;
  totalFloors: number;
  unitsPerFloor?: number;
  totalUnits: number;
  status: string;
  startDate?: string;
  expectedCompletion?: string;
  actualCompletion?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Property {
  id: string;
  projectId: string;
  towerId?: string;
  floorId?: string;
  unitNumber: string;
  configuration: UnitConfiguration;
  type: PropertyType;
  status: PropertyStatus;
  area: number;
  areaUnit: string;
  carpetArea?: number;
  builtUpArea?: number;
  superBuiltUpArea?: number;
  plotArea?: number;
  facing?: string;
  bedrooms?: number;
  bathrooms?: number;
  balconies?: number;
  parkingSlots?: number;
  floorNumber?: number;
  basePrice: number;
  currentPrice?: number;
  premium?: number;
  pricePerSqFt?: number;
  totalAmount?: number;
  plcCharges?: number;
  edmCCharges?: number;
  clubCharges?: number;
  parkingCharges?: number;
  otherCharges?: number;
  gstPercentage?: number;
  stampDutyPercentage?: number;
  registrationAmount?: number;
  maintenanceCharges?: number;
  possessionDate?: string;
  expectedDelivery?: string;
  notes?: string;
  images?: string;
  virtualTourUrl?: string;
  createdAt: string;
  updatedAt: string;
  project?: Project;
  bookings?: Booking[];
}

export interface ProjectMilestone {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  plannedDate: string;
  actualDate?: string;
  status: string;
  paymentPercentage?: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================
// LEAD MANAGEMENT TYPES
// ============================================

export type LeadSource = 'WEBSITE' | 'PORTAL' | 'REFERRAL' | 'WALK_IN' | 'TELECALL' | 'CHANNEL_PARTNER' | 'SOCIAL_MEDIA' | 'NEWSPAPER' | 'HOARDING' | 'EVENT' | 'OTHER';
export type LeadStatus = 'NEW' | 'CONTACTED' | 'INTERESTED' | 'SITE_VISIT_SCHEDULED' | 'SITE_VISITED' | 'NEGOTIATION' | 'BOOKED' | 'LOST' | 'JUNK';

export interface Lead {
  id: string;
  leadNumber: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone: string;
  alternatePhone?: string;
  source: LeadSource;
  sourceDetail?: string;
  campaign?: string;
  status: LeadStatus;
  priority?: string;
  rating?: number;
  budgetMin?: number;
  budgetMax?: number;
  preferredLocation?: string;
  preferredConfiguration?: string;
  preferredSizeMin?: number;
  preferredSizeMax?: number;
  purpose?: string;
  timeline?: string;
  profession?: string;
  companyName?: string;
  designation?: string;
  annualIncome?: number;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  notes?: string;
  tags?: string;
  projectId?: string;
  interestedProjects?: string;
  assignedToId?: string;
  createdById?: string;
  channelId?: string;
  firstContactDate?: string;
  lastContactDate?: string;
  nextFollowUpDate?: string;
  totalInteractions: number;
  siteVisitCount: number;
  lastSiteVisit?: string;
  convertedAt?: string;
  convertedToCustomerId?: string;
  isHotLead: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  assignedTo?: User;
  project?: Project;
  activities?: LeadActivity[];
  followUps?: FollowUp[];
  siteVisits?: SiteVisit[];
}

export interface LeadActivity {
  id: string;
  leadId: string;
  userId: string;
  type: string;
  description: string;
  oldStatus?: string;
  newStatus?: string;
  metadata?: string;
  createdAt: string;
  user?: User;
}

export interface FollowUp {
  id: string;
  leadId: string;
  scheduledAt: string;
  type: string;
  notes?: string;
  status: string;
  completedAt?: string;
  completedBy?: string;
  outcome?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SiteVisit {
  id: string;
  leadId: string;
  projectId: string;
  scheduledAt: string;
  conductedAt?: string;
  conductedBy?: string;
  status: string;
  feedback?: string;
  rating?: number;
  interestedUnits?: string;
  followUpRequired: boolean;
  followUpNotes?: string;
  createdAt: string;
}

// ============================================
// CUSTOMER MANAGEMENT TYPES
// ============================================

export type CustomerType = 'INDIVIDUAL' | 'JOINT' | 'COMPANY' | 'NRI';
export type KYCStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'UNDER_REVIEW';

export interface Customer {
  id: string;
  customerNumber: string;
  type: CustomerType;
  firstName: string;
  lastName: string;
  email?: string;
  phone: string;
  alternatePhone?: string;
  dateOfBirth?: string;
  gender?: string;
  panNumber?: string;
  aadhaarNumber?: string;
  passportNumber?: string;
  nationality?: string;
  occupation?: string;
  companyName?: string;
  designation?: string;
  annualIncome?: number;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  permanentAddress?: string;
  permanentCity?: string;
  permanentState?: string;
  permanentPincode?: string;
  permanentCountry?: string;
  gstNumber?: string;
  cinNumber?: string;
  kycStatus: KYCStatus;
  kycVerifiedAt?: string;
  kycVerifiedBy?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  bankName?: string;
  bankBranch?: string;
  notes?: string;
  tags?: string;
  source?: string;
  projectId?: string;
  assignedToId?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  bookings?: Booking[];
  payments?: Payment[];
  documents?: CustomerDocument[];
  nominees?: Nominee[];
  coApplicants?: CoApplicant[];
}

export interface CustomerDocument {
  id: string;
  customerId: string;
  type: string;
  name: string;
  documentUrl: string;
  status: string;
  verifiedAt?: string;
  verifiedBy?: string;
  remarks?: string;
  uploadedAt: string;
}

export interface Nominee {
  id: string;
  customerId: string;
  relation: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  address?: string;
  sharePercentage?: number;
  createdAt: string;
}

export interface CoApplicant {
  id: string;
  customerId: string;
  relation: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  panNumber?: string;
  aadhaarNumber?: string;
  address?: string;
  sharePercentage?: number;
  createdAt: string;
}

// ============================================
// BOOKING & AGREEMENT TYPES
// ============================================

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'AGREEMENT_SENT' | 'AGREEMENT_SIGNED' | 'REGISTRATION_PENDING' | 'REGISTERED' | 'CANCELLED' | 'EXPIRED';
export type AgreementStatus = 'DRAFT' | 'SENT_FOR_REVIEW' | 'REVIEWED' | 'SENT_FOR_SIGNING' | 'SIGNED_BY_CUSTOMER' | 'SIGNED_BY_BUILDER' | 'EXECUTED' | 'CANCELLED';

export interface Booking {
  id: string;
  bookingNumber: string;
  customerId: string;
  propertyId: string;
  projectId: string;
  unitNumber: string;
  configuration: string;
  area: number;
  ratePerSqFt: number;
  baseAmount: number;
  plcCharges: number;
  otherCharges: number;
  gstAmount: number;
  gstPercentage: number;
  grandTotal: number;
  discountAmount?: number;
  discountPercentage?: number;
  discountReason?: string;
  netAmount: number;
  bookingAmount: number;
  bookingDate: string;
  status: BookingStatus;
  paymentPlanId?: string;
  paymentPlanName?: string;
  possessionDate?: string;
  expectedDelivery?: string;
  agreementDate?: string;
  registrationDate?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  saleExecutiveId?: string;
  channelId?: string;
  notes?: string;
  termsConditions?: string;
  createdAt: string;
  updatedAt: string;
  customer?: Customer;
  property?: Property;
  project?: Project;
  saleExecutive?: User;
  payments?: Payment[];
  agreement?: Agreement;
  schedule?: PaymentSchedule[];
}

export interface Agreement {
  id: string;
  bookingId: string;
  agreementNumber: string;
  type: string;
  status: AgreementStatus;
  draftDate?: string;
  sentDate?: string;
  signedByCustomer?: string;
  signedByBuilder?: string;
  executionDate?: string;
  registrationDate?: string;
  documentUrl?: string;
  signedDocumentUrl?: string;
  registeredDocumentUrl?: string;
  terms?: string;
  specialConditions?: string;
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentSchedule {
  id: string;
  bookingId: string;
  installmentNumber: number;
  description: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: string;
  paidAt?: string;
  paymentId?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================
// PAYMENT TYPES
// ============================================

export type PaymentStatus = 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'OVERDUE' | 'CANCELLED' | 'REFUNDED';
export type PaymentType = 'BOOKING_AMOUNT' | 'DOWN_PAYMENT' | 'CONSTRUCTION_LINKED' | 'TIME_LINKED' | 'POSSESSION' | 'MAINTENANCE' | 'OTHER';
export type PaymentMode = 'CASH' | 'CHEQUE' | 'DD' | 'NEFT' | 'RTGS' | 'IMPS' | 'UPI' | 'CARD' | 'WALLET';

export interface Payment {
  id: string;
  receiptNumber: string;
  bookingId?: string;
  customerId: string;
  propertyId?: string;
  projectId?: string;
  amount: number;
  type: PaymentType;
  mode: PaymentMode;
  transactionId?: string;
  chequeNumber?: string;
  chequeDate?: string;
  bankName?: string;
  branchName?: string;
  status: PaymentStatus;
  paymentDate: string;
  receivedById?: string;
  approvedById?: string;
  approvedAt?: string;
  depositedAt?: string;
  clearedAt?: string;
  bouncedAt?: string;
  bounceReason?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  booking?: Booking;
  customer?: Customer;
  property?: Property;
  project?: Project;
  receivedBy?: User;
  approvedBy?: User;
}

// ============================================
// CHANNEL PARTNER TYPES
// ============================================

export interface ChannelPartner {
  id: string;
  userId: string;
  partnerCode: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gstNumber?: string;
  panNumber?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  bankName?: string;
  status: string;
  rating?: number;
  totalLeads: number;
  convertedLeads: number;
  totalBookings: number;
  totalCommission: number;
  paidCommission: number;
  pendingCommission: number;
  registrationDate: string;
  agreementStartDate?: string;
  agreementEndDate?: string;
  agreementDocument?: string;
  assignedManagerId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  user?: User;
  assignedManager?: User;
  leads?: Lead[];
  bookings?: Booking[];
  commissions?: Commission[];
}

// ============================================
// COMMISSION TYPES
// ============================================

export type CommissionStatus = 'PENDING' | 'APPROVED' | 'PAID' | 'PARTIAL' | 'ON_HOLD' | 'REJECTED';

export interface Commission {
  id: string;
  bookingId: string;
  channelId?: string;
  salesExecutiveId?: string;
  channelCommission?: number;
  salesCommission?: number;
  channelCommissionRate?: number;
  salesCommissionRate?: number;
  totalCommission: number;
  paidAmount: number;
  pendingAmount: number;
  status: CommissionStatus;
  calculationDate: string;
  approvedBy?: string;
  approvedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  booking?: Booking;
  channelPartner?: ChannelPartner;
}

// ============================================
// CONSTRUCTION TYPES
// ============================================

export type ConstructionStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'ON_HOLD' | 'COMPLETED' | 'DELAYED';
export type MilestoneStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'DELAYED';

export interface ConstructionPhase {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  actualStartDate?: string;
  actualEndDate?: string;
  progress: number;
  status: ConstructionStatus;
  sequence: number;
  createdAt: string;
  updatedAt: string;
  milestones?: ConstructionMilestone[];
  updates?: ConstructionUpdate[];
}

export interface ConstructionMilestone {
  id: string;
  phaseId: string;
  name: string;
  description?: string;
  plannedDate: string;
  actualDate?: string;
  progress: number;
  status: MilestoneStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ConstructionUpdate {
  id: string;
  phaseId: string;
  date: string;
  progress: number;
  description: string;
  images?: string;
  updatedBy: string;
  createdAt: string;
}

// ============================================
// TASK & ACTIVITY TYPES
// ============================================

export interface Task {
  id: string;
  title: string;
  description?: string;
  type?: string;
  priority: string;
  status: string;
  dueDate?: string;
  completedAt?: string;
  assignedToId: string;
  createdById: string;
  relatedType?: string;
  relatedId?: string;
  projectId?: string;
  createdAt: string;
  updatedAt: string;
  assignedTo?: User;
  createdBy?: User;
}

export interface Activity {
  id: string;
  userId: string;
  type: string;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
  metadata?: string;
  createdAt: string;
  user?: User;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

// ============================================
// DASHBOARD & STATS TYPES
// ============================================

export interface DashboardStats {
  // Sales Stats
  totalLeads: number;
  newLeads: number;
  hotLeads: number;
  convertedLeads: number;
  leadsBySource: Record<string, number>;
  leadsByStatus: Record<string, number>;
  
  // Booking Stats
  totalBookings: number;
  confirmedBookings: number;
  pendingBookings: number;
  cancelledBookings: number;
  bookingValue: number;
  
  // Revenue Stats
  totalRevenue: number;
  collectedAmount: number;
  pendingAmount: number;
  overdueAmount: number;
  
  // Property Stats
  totalUnits: number;
  availableUnits: number;
  bookedUnits: number;
  soldUnits: number;
  
  // Project Stats
  activeProjects: number;
  completedProjects: number;
  constructionProgress: number;
}

export interface SalesDashboard {
  myLeads: number;
  myBookings: number;
  myConversions: number;
  conversionRate: number;
  upcomingFollowUps: number;
  todaySiteVisits: number;
  monthlyTarget: number;
  achievedAmount: number;
}

// ============================================
// API RESPONSE TYPES
// ============================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ============================================
// FORM TYPES
// ============================================

export interface LeadCaptureFormData {
  firstName: string;
  lastName: string;
  email?: string;
  phone: string;
  alternatePhone?: string;
  source: LeadSource;
  sourceDetail?: string;
  campaign?: string;
  budgetMin?: number;
  budgetMax?: number;
  preferredLocation?: string;
  preferredConfiguration?: string;
  purpose?: string;
  timeline?: string;
  profession?: string;
  companyName?: string;
  notes?: string;
  projectId?: string;
  assignedToId?: string;
}

export interface BookingFormData {
  customerId: string;
  propertyId: string;
  projectId: string;
  ratePerSqFt: number;
  plcCharges?: number;
  otherCharges?: number;
  discountAmount?: number;
  discountReason?: string;
  bookingAmount: number;
  paymentPlanId?: string;
  notes?: string;
}

export interface PaymentFormData {
  bookingId?: string;
  customerId: string;
  propertyId?: string;
  projectId?: string;
  amount: number;
  type: PaymentType;
  mode: PaymentMode;
  transactionId?: string;
  chequeNumber?: string;
  chequeDate?: string;
  bankName?: string;
  branchName?: string;
  notes?: string;
}
