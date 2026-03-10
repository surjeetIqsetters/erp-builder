/**
 * ============================================
 * APPLICATION CONSTANTS
 * ============================================
 * 
 * Purpose: Centralized application constants
 * for consistent usage across the application.
 * 
 * @module constants/app.constants
 */

// ============================================
// LEAD STATUSES
// ============================================

export const LEAD_STATUSES = {
  NEW: 'NEW',
  CONTACTED: 'CONTACTED',
  INTERESTED: 'INTERESTED',
  SITE_VISIT: 'SITE_VISIT',
  NEGOTIATION: 'NEGOTIATION',
  BOOKED: 'BOOKED',
  LOST: 'LOST',
  INACTIVE: 'INACTIVE',
} as const;

export const LEAD_STATUS_LABELS: Record<string, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  INTERESTED: 'Interested',
  SITE_VISIT: 'Site Visit',
  NEGOTIATION: 'Negotiation',
  BOOKED: 'Booked',
  LOST: 'Lost',
  INACTIVE: 'Inactive',
};

export const LEAD_STATUS_COLORS: Record<string, string> = {
  NEW: 'bg-blue-500',
  CONTACTED: 'bg-yellow-500',
  INTERESTED: 'bg-green-500',
  SITE_VISIT: 'bg-purple-500',
  NEGOTIATION: 'bg-orange-500',
  BOOKED: 'bg-emerald-500',
  LOST: 'bg-red-500',
  INACTIVE: 'bg-gray-500',
};

// ============================================
// LEAD STAGES
// ============================================

export const LEAD_STAGES = {
  NEW: 'NEW',
  CONTACTED: 'CONTACTED',
  INTERESTED: 'INTERESTED',
  SITE_VISIT_SCHEDULED: 'SITE_VISIT_SCHEDULED',
  SITE_VISIT_DONE: 'SITE_VISIT_DONE',
  NEGOTIATION: 'NEGOTIATION',
  BOOKED: 'BOOKED',
  LOST: 'LOST',
} as const;

// ============================================
// LEAD PRIORITIES
// ============================================

export const LEAD_PRIORITIES = {
  HIGH: 'HIGH',
  MEDIUM: 'MEDIUM',
  LOW: 'LOW',
} as const;

export const LEAD_PRIORITY_COLORS: Record<string, string> = {
  HIGH: 'destructive',
  MEDIUM: 'default',
  LOW: 'secondary',
};

// ============================================
// LEAD SOURCES
// ============================================

export const LEAD_SOURCES = {
  WEBSITE: 'WEBSITE',
  FACEBOOK: 'FACEBOOK',
  INSTAGRAM: 'INSTAGRAM',
  GOOGLE_ADS: 'GOOGLE_ADS',
  NEWSPAPER: 'NEWSPAPER',
  TV_AD: 'TV_AD',
  RADIO: 'RADIO',
  BILLBOARD: 'BILLBOARD',
  EVENT: 'EVENT',
  WALK_IN: 'WALK_IN',
  REFERRAL: 'REFERRAL',
  CHANNEL_PARTNER: 'CHANNEL_PARTNER',
  COLD_CALL: 'COLD_CALL',
  EXISTING_CUSTOMER: 'EXISTING_CUSTOMER',
  OTHER: 'OTHER',
} as const;

export const LEAD_SOURCE_LABELS: Record<string, string> = {
  WEBSITE: 'Website',
  FACEBOOK: 'Facebook',
  INSTAGRAM: 'Instagram',
  GOOGLE_ADS: 'Google Ads',
  NEWSPAPER: 'Newspaper',
  TV_AD: 'TV Advertisement',
  RADIO: 'Radio',
  BILLBOARD: 'Billboard',
  EVENT: 'Event',
  WALK_IN: 'Walk-in',
  REFERRAL: 'Referral',
  CHANNEL_PARTNER: 'Channel Partner',
  COLD_CALL: 'Cold Call',
  EXISTING_CUSTOMER: 'Existing Customer',
  OTHER: 'Other',
};

// ============================================
// PROPERTY STATUSES
// ============================================

export const PROPERTY_STATUSES = {
  AVAILABLE: 'AVAILABLE',
  BLOCKED: 'BLOCKED',
  BOOKED: 'BOOKED',
  SOLD: 'SOLD',
} as const;

export const PROPERTY_STATUS_LABELS: Record<string, string> = {
  AVAILABLE: 'Available',
  BLOCKED: 'Blocked',
  BOOKED: 'Booked',
  SOLD: 'Sold',
};

export const PROPERTY_STATUS_COLORS: Record<string, string> = {
  AVAILABLE: 'bg-green-500',
  BLOCKED: 'bg-yellow-500',
  BOOKED: 'bg-blue-500',
  SOLD: 'bg-gray-500',
};

// ============================================
// PROPERTY TYPES
// ============================================

export const PROPERTY_TYPES = {
  APARTMENT: 'APARTMENT',
  VILLA: 'VILLA',
  PLOT: 'PLOT',
  COMMERCIAL: 'COMMERCIAL',
  SHOP: 'SHOP',
  OFFICE: 'OFFICE',
  OTHER: 'OTHER',
} as const;

export const PROPERTY_TYPE_LABELS: Record<string, string> = {
  APARTMENT: 'Apartment',
  VILLA: 'Villa',
  PLOT: 'Plot',
  COMMERCIAL: 'Commercial',
  SHOP: 'Shop',
  OFFICE: 'Office',
  OTHER: 'Other',
};

// ============================================
// PROPERTY CONFIGURATIONS
// ============================================

export const PROPERTY_CONFIGURATIONS = [
  '1BHK',
  '1.5BHK',
  '2BHK',
  '2.5BHK',
  '3BHK',
  '3.5BHK',
  '4BHK',
  '4.5BHK',
  '5BHK',
  'PENTHOUSE',
  'STUDIO',
  'SHOP',
  'OFFICE',
] as const;

// ============================================
// PROJECT STATUSES
// ============================================

export const PROJECT_STATUSES = {
  PLANNING: 'PLANNING',
  PRE_LAUNCH: 'PRE_LAUNCH',
  LAUNCHED: 'LAUNCHED',
  UNDER_CONSTRUCTION: 'UNDER_CONSTRUCTION',
  READY_TO_MOVE: 'READY_TO_MOVE',
  COMPLETED: 'COMPLETED',
  ON_HOLD: 'ON_HOLD',
} as const;

export const PROJECT_STATUS_LABELS: Record<string, string> = {
  PLANNING: 'Planning',
  PRE_LAUNCH: 'Pre-Launch',
  LAUNCHED: 'Launched',
  UNDER_CONSTRUCTION: 'Under Construction',
  READY_TO_MOVE: 'Ready to Move',
  COMPLETED: 'Completed',
  ON_HOLD: 'On Hold',
};

// ============================================
// BOOKING STATUSES
// ============================================

export const BOOKING_STATUSES = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  AGREEMENT_SENT: 'AGREEMENT_SENT',
  AGREEMENT_SIGNED: 'AGREEMENT_SIGNED',
  ACTIVE: 'ACTIVE',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

export const BOOKING_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  AGREEMENT_SENT: 'Agreement Sent',
  AGREEMENT_SIGNED: 'Agreement Signed',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

// ============================================
// PAYMENT STATUSES
// ============================================

export const PAYMENT_STATUSES = {
  PENDING: 'PENDING',
  PARTIALLY_PAID: 'PARTIALLY_PAID',
  COMPLETED: 'COMPLETED',
  OVERDUE: 'OVERDUE',
  CANCELLED: 'CANCELLED',
  REFUNDED: 'REFUNDED',
} as const;

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  PARTIALLY_PAID: 'Partially Paid',
  COMPLETED: 'Completed',
  OVERDUE: 'Overdue',
  CANCELLED: 'Cancelled',
  REFUNDED: 'Refunded',
};

// ============================================
// PAYMENT METHODS
// ============================================

export const PAYMENT_METHODS = {
  CASH: 'CASH',
  CHEQUE: 'CHEQUE',
  DD: 'DD',
  NEFT: 'NEFT',
  RTGS: 'RTGS',
  IMPS: 'IMPS',
  UPI: 'UPI',
  CARD: 'CARD',
  NET_BANKING: 'NET_BANKING',
  WALLET: 'WALLET',
  OTHER: 'OTHER',
} as const;

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: 'Cash',
  CHEQUE: 'Cheque',
  DD: 'Demand Draft',
  NEFT: 'NEFT',
  RTGS: 'RTGS',
  IMPS: 'IMPS',
  UPI: 'UPI',
  CARD: 'Card',
  NET_BANKING: 'Net Banking',
  WALLET: 'Wallet',
  OTHER: 'Other',
};

// ============================================
// PAYMENT PLAN TYPES
// ============================================

export const PAYMENT_PLAN_TYPES = {
  CLP: 'CLP',
  PLP: 'PLP',
  TIME_LINKED: 'TIME_LINKED',
  CUSTOM: 'CUSTOM',
} as const;

export const PAYMENT_PLAN_LABELS: Record<string, string> = {
  CLP: 'Construction Linked Plan',
  PLP: 'Possession Linked Plan',
  TIME_LINKED: 'Time Linked Plan',
  CUSTOM: 'Custom Plan',
};

// ============================================
// COMMISSION STATUSES
// ============================================

export const COMMISSION_STATUSES = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  PARTIALLY_PAID: 'PARTIALLY_PAID',
  PAID: 'PAID',
  ON_HOLD: 'ON_HOLD',
  CANCELLED: 'CANCELLED',
} as const;

export const COMMISSION_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  PARTIALLY_PAID: 'Partially Paid',
  PAID: 'Paid',
  ON_HOLD: 'On Hold',
  CANCELLED: 'Cancelled',
};

// ============================================
// CONSTRUCTION STATUSES
// ============================================

export const CONSTRUCTION_STATUSES = {
  NOT_STARTED: 'NOT_STARTED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  ON_HOLD: 'ON_HOLD',
  DELAYED: 'DELAYED',
} as const;

export const CONSTRUCTION_STATUS_LABELS: Record<string, string> = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  ON_HOLD: 'On Hold',
  DELAYED: 'Delayed',
};

// ============================================
// SUPPORT TICKET PRIORITIES
// ============================================

export const TICKET_PRIORITIES = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
} as const;

export const TICKET_PRIORITY_COLORS: Record<string, string> = {
  LOW: 'bg-gray-500',
  MEDIUM: 'bg-blue-500',
  HIGH: 'bg-orange-500',
  CRITICAL: 'bg-red-500',
};

// ============================================
// SUPPORT TICKET STATUSES
// ============================================

export const TICKET_STATUSES = {
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  PENDING_CUSTOMER: 'PENDING_CUSTOMER',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
} as const;

// ============================================
// SUPPORT TICKET CATEGORIES
// ============================================

export const TICKET_CATEGORIES = {
  MAINTENANCE: 'MAINTENANCE',
  WARRANTY: 'WARRANTY',
  COMPLAINT: 'COMPLAINT',
  QUERY: 'QUERY',
  FEEDBACK: 'FEEDBACK',
  OTHER: 'OTHER',
} as const;

// ============================================
// WARRANTY TYPES
// ============================================

export const WARRANTY_TYPES = {
  STRUCTURAL: 'STRUCTURAL',
  PLUMBING: 'PLUMBING',
  ELECTRICAL: 'ELECTRICAL',
  PAINT: 'PAINT',
  FIXTURES: 'FIXTURES',
  APPLIANCES: 'APPLIANCES',
  OTHER: 'OTHER',
} as const;

export const WARRANTY_PERIODS: Record<string, { duration: number; unit: string }> = {
  STRUCTURAL: { duration: 10, unit: 'years' },
  PLUMBING: { duration: 2, unit: 'years' },
  ELECTRICAL: { duration: 2, unit: 'years' },
  PAINT: { duration: 1, unit: 'year' },
  FIXTURES: { duration: 1, unit: 'year' },
  APPLIANCES: { duration: 5, unit: 'years' },
  OTHER: { duration: 1, unit: 'year' },
};

// ============================================
// TASK TYPES
// ============================================

export const TASK_TYPES = {
  FOLLOW_UP: 'FOLLOW_UP',
  DOCUMENT_COLLECTION: 'DOCUMENT_COLLECTION',
  PAYMENT_REMINDER: 'PAYMENT_REMINDER',
  SITE_VISIT: 'SITE_VISIT',
  MEETING: 'MEETING',
  CALL: 'CALL',
  EMAIL: 'EMAIL',
  OTHER: 'OTHER',
} as const;

// ============================================
// TASK PRIORITIES
// ============================================

export const TASK_PRIORITIES = {
  HIGH: 'HIGH',
  MEDIUM: 'MEDIUM',
  LOW: 'LOW',
} as const;

// ============================================
// TASK STATUSES
// ============================================

export const TASK_STATUSES = {
  PENDING: 'PENDING',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

// ============================================
// USER ROLES
// ============================================

export const USER_ROLES = {
  // Internal Roles
  SUPER_ADMIN: 'SUPER_ADMIN',
  SALES_DIRECTOR: 'SALES_DIRECTOR',
  SALES_MANAGER: 'SALES_MANAGER',
  TEAM_LEADER: 'TEAM_LEADER',
  SENIOR_SALES_EXECUTIVE: 'SENIOR_SALES_EXECUTIVE',
  SALES_EXECUTIVE: 'SALES_EXECUTIVE',
  TELECALLER: 'TELECALLER',
  
  // External Roles
  CHANNEL_PARTNER: 'CHANNEL_PARTNER',
  MASTER_CHANNEL_PARTNER: 'MASTER_CHANNEL_PARTNER',
  REFERRAL_PARTNER: 'REFERRAL_PARTNER',
  
  // Customer Roles
  CUSTOMER: 'CUSTOMER',
  CO_APPLICANT: 'CO_APPLICANT',
  NOMINEE: 'NOMINEE',
} as const;

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  SALES_DIRECTOR: 'Sales Director',
  SALES_MANAGER: 'Sales Manager',
  TEAM_LEADER: 'Team Leader',
  SENIOR_SALES_EXECUTIVE: 'Senior Sales Executive',
  SALES_EXECUTIVE: 'Sales Executive',
  TELECALLER: 'Telecaller',
  CHANNEL_PARTNER: 'Channel Partner',
  MASTER_CHANNEL_PARTNER: 'Master Channel Partner',
  REFERRAL_PARTNER: 'Referral Partner',
  CUSTOMER: 'Customer',
  CO_APPLICANT: 'Co-Applicant',
  NOMINEE: 'Nominee',
};

// ============================================
// ROLE TYPES
// ============================================

export const ROLE_TYPES = {
  INTERNAL: 'INTERNAL',
  EXTERNAL: 'EXTERNAL',
  CUSTOMER: 'CUSTOMER',
} as const;

// ============================================
// ENTITY TYPES
// ============================================

export const ENTITY_TYPES = {
  LEAD: 'LEAD',
  CUSTOMER: 'CUSTOMER',
  PROPERTY: 'PROPERTY',
  BOOKING: 'BOOKING',
  PAYMENT: 'PAYMENT',
  PROJECT: 'PROJECT',
  TASK: 'TASK',
  TICKET: 'TICKET',
} as const;

// ============================================
// FACING DIRECTIONS
// ============================================

export const FACING_DIRECTIONS = {
  NORTH: 'NORTH',
  SOUTH: 'SOUTH',
  EAST: 'EAST',
  WEST: 'WEST',
  NORTH_EAST: 'NORTH_EAST',
  NORTH_WEST: 'NORTH_WEST',
  SOUTH_EAST: 'SOUTH_EAST',
  SOUTH_WEST: 'SOUTH_WEST',
} as const;

// ============================================
// INDIAN STATES
// ============================================

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  // Union Territories
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
] as const;

// ============================================
// CITIES (Major)
// ============================================

export const MAJOR_CITIES = [
  'Mumbai',
  'Delhi',
  'Bangalore',
  'Hyderabad',
  'Chennai',
  'Kolkata',
  'Pune',
  'Ahmedabad',
  'Jaipur',
  'Lucknow',
  'Chandigarh',
  'Noida',
  'Gurgaon',
  'Kochi',
  'Indore',
  'Coimbatore',
  'Nagpur',
  'Surat',
  'Bhopal',
  'Visakhapatnam',
] as const;

// ============================================
// APPLICATION CONFIG
// ============================================

export const APP_CONFIG = {
  // Pagination
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  
  // Cache
  CACHE_TTL: 300, // 5 minutes
  LONG_CACHE_TTL: 3600, // 1 hour
  
  // Session
  SESSION_TIMEOUT: 15 * 60, // 15 minutes
  REFRESH_TOKEN_EXPIRY: 7 * 24 * 60 * 60, // 7 days
  
  // File Upload
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  ALLOWED_DOC_TYPES: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  
  // Booking
  BLOCKING_PERIOD_DAYS: 7,
  MAX_BLOCKING_DAYS: 14,
  
  // Payment
  LATE_FEE_RATE: 0.02, // 2% per month
  GRACE_PERIOD_DAYS: 7,
  MAX_LATE_FEE_PERCENTAGE: 24, // 24% per annum
  
  // Cancellation (RERA)
  MAX_CANCELLATION_CHARGE_PERCENTAGE: 2,
  REFUND_PROCESSING_DAYS: 45,
  
  // Commission
  DEFAULT_TDS_RATE: 0.10, // 10% TDS
  COMMISSION_CLAWBACK_MONTHS: 6,
  
  // Rate Limiting
  RATE_LIMIT_WINDOW: 60, // 60 seconds
  RATE_LIMIT_MAX_REQUESTS: 100,
  LOGIN_RATE_LIMIT_MAX: 5,
  LOGIN_LOCKOUT_MINUTES: 15,
} as const;

// ============================================
// ERROR CODES
// ============================================

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
} as const;

// ============================================
// SUCCESS MESSAGES
// ============================================

export const SUCCESS_MESSAGES = {
  LEAD_CREATED: 'Lead created successfully',
  LEAD_UPDATED: 'Lead updated successfully',
  LEAD_DELETED: 'Lead deleted successfully',
  LEAD_CONVERTED: 'Lead converted to customer successfully',
  LEAD_ASSIGNED: 'Lead assigned successfully',
  
  BOOKING_CREATED: 'Booking created successfully',
  BOOKING_CONFIRMED: 'Booking confirmed successfully',
  BOOKING_CANCELLED: 'Booking cancelled successfully',
  
  PAYMENT_RECORDED: 'Payment recorded successfully',
  PAYMENT_UPDATED: 'Payment updated successfully',
  
  PROPERTY_BLOCKED: 'Property blocked successfully',
  PROPERTY_RELEASED: 'Property released successfully',
  
  TASK_CREATED: 'Task created successfully',
  TASK_UPDATED: 'Task updated successfully',
  TASK_COMPLETED: 'Task completed successfully',
  
  TICKET_CREATED: 'Support ticket created successfully',
  TICKET_RESOLVED: 'Support ticket resolved successfully',
  
  USER_CREATED: 'User created successfully',
  USER_UPDATED: 'User updated successfully',
  PASSWORD_CHANGED: 'Password changed successfully',
  
  LOGIN_SUCCESS: 'Login successful',
  LOGOUT_SUCCESS: 'Logout successful',
} as const;

// ============================================
// VALIDATION RULES
// ============================================

export const VALIDATION_RULES = {
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 100,
  EMAIL_MAX_LENGTH: 255,
  PHONE_LENGTH: 10,
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_MAX_LENGTH: 100,
  NOTES_MAX_LENGTH: 2000,
  DESCRIPTION_MAX_LENGTH: 5000,
} as const;
