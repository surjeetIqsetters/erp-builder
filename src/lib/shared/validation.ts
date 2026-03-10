/**
 * ============================================
 * ZOD VALIDATION SCHEMAS
 * ============================================
 * 
 * Single source of truth for validation.
 * Used in both API routes and services.
 */

import { z } from 'zod';

// ============================================
// Common Schemas
// ============================================

export const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
});

export const IdSchema = z.string().uuid().or(z.string().regex(/^[a-zA-Z0-9_-]+$/));

export const DateRangeSchema = z.object({
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
}).refine(data => data.startDate <= data.endDate, {
  message: 'Start date must be before or equal to end date',
});

// ============================================
// Auth Schemas
// ============================================

export const LoginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export const SelectRoleSchema = z.object({
  roleId: z.string().uuid('Invalid role ID'),
});

export const RegisterSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  phone: z.string().regex(/^[0-9]{10}$/, 'Phone must be 10 digits').optional(),
});

// ============================================
// Search Schemas
// ============================================

export const SearchSchema = z.object({
  q: z.string().min(2, 'Query must be at least 2 characters').max(100),
  types: z.array(z.enum(['leads', 'customers', 'properties', 'bookings', 'projects'])).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

// ============================================
// Lead Schemas
// ============================================

export const LeadStatusSchema = z.enum(['NEW', 'CONTACTED', 'QUALIFIED', 'SITE_VISIT', 'NEGOTIATION', 'BOOKED', 'LOST', 'JUNK']);
export const LeadPrioritySchema = z.enum(['HOT', 'WARM', 'COLD']);
export const LeadStageSchema = z.enum(['PROSPECT', 'QUALIFIED', 'SITE_VISIT_SCHEDULED', 'SITE_VISIT_DONE', 'NEGOTIATION', 'BOOKED', 'LOST']);
export const LeadSourceSchema = z.enum([
  'WEBSITE', 'REFERRAL', 'WALK_IN', 'PROPERTY_PORTAL', 'SOCIAL_MEDIA',
  'EMAIL_CAMPAIGN', 'EVENT', 'COLD_CALL', 'ADVERTISEMENT', 'OTHER'
]);

export const CreateLeadSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email format').optional().or(z.literal('')),
  phone: z.string().regex(/^[0-9]{10}$/, 'Phone must be 10 digits'),
  alternatePhone: z.string().regex(/^[0-9]{10}$/, 'Alternate phone must be 10 digits').optional().or(z.literal('')),
  source: LeadSourceSchema,
  subSource: z.string().max(50).optional(),
  campaign: z.string().max(100).optional(),
  propertyType: z.string().max(50).optional(),
  budgetMin: z.coerce.number().min(0).optional(),
  budgetMax: z.coerce.number().min(0).optional(),
  preferredLocation: z.string().max(100).optional(),
  preferredSize: z.string().max(50).optional(),
  priority: LeadPrioritySchema.optional().default('WARM'),
  projectId: z.string().uuid().optional(),
  propertyId: z.string().uuid().optional(),
  notes: z.string().max(2000).optional(),
});

export const UpdateLeadSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().regex(/^[0-9]{10}$/).optional(),
  alternatePhone: z.string().regex(/^[0-9]{10}$/).optional().or(z.literal('')),
  status: LeadStatusSchema.optional(),
  stage: LeadStageSchema.optional(),
  priority: LeadPrioritySchema.optional(),
  source: LeadSourceSchema.optional(),
  budgetMin: z.coerce.number().min(0).optional(),
  budgetMax: z.coerce.number().min(0).optional(),
  notes: z.string().max(2000).optional(),
  nextFollowUp: z.coerce.date().optional(),
  tags: z.array(z.string()).optional(),
});

// ============================================
// Property Schemas
// ============================================

export const PropertyStatusSchema = z.enum(['AVAILABLE', 'BLOCKED', 'BOOKED', 'SOLD', 'HELD']);
export const PropertyTypeSchema = z.enum(['APARTMENT', 'VILLA', 'PLOT', 'COMMERCIAL', 'ROW_HOUSE', 'DUPLEX']);
export const ConfigurationSchema = z.enum(['1BHK', '2BHK', '3BHK', '4BHK', '5BHK', 'PENTHOUSE', 'STUDIO', 'SHOP', 'OFFICE']);

export const CreatePropertySchema = z.object({
  projectId: z.string().uuid('Project ID is required'),
  towerId: z.string().uuid().optional(),
  unitNumber: z.string().min(1).max(20),
  configuration: ConfigurationSchema,
  type: PropertyTypeSchema,
  status: PropertyStatusSchema.optional().default('AVAILABLE'),
  area: z.coerce.number().min(1, 'Area must be positive'),
  areaUnit: z.enum(['SQFT', 'SQM', 'SQYD']).optional().default('SQFT'),
  carpetArea: z.coerce.number().min(0).optional(),
  builtUpArea: z.coerce.number().min(0).optional(),
  floorNumber: z.coerce.number().int().min(0).max(200),
  bedrooms: z.coerce.number().int().min(0).max(20).optional(),
  bathrooms: z.coerce.number().int().min(0).max(20).optional(),
  basePrice: z.coerce.number().min(0),
  currentPrice: z.coerce.number().min(0).optional(),
  totalAmount: z.coerce.number().min(0).optional(),
  facing: z.string().max(20).optional(),
});

// ============================================
// Booking Schemas
// ============================================

export const BookingStatusSchema = z.enum([
  'PENDING', 'CONFIRMED', 'APPROVED', 'AGREEMENT_PENDING',
  'AGREEMENT_SENT', 'AGREEMENT_SIGNED', 'REGISTERED',
  'CANCELLED', 'REFUNDED'
]);

export const PaymentPlanTypeSchema = z.enum([
  'CONSTRUCTION_LINKED', 'TIME_LINKED', 'DOWN_PAYMENT', 'FLEXIBLE', 'CUSTOM'
]);

export const CreateBookingSchema = z.object({
  propertyId: z.string().uuid('Property ID is required'),
  customerId: z.string().uuid('Customer ID is required'),
  paymentPlanType: PaymentPlanTypeSchema,
  baseAmount: z.coerce.number().min(1),
  plcAmount: z.coerce.number().min(0).optional().default(0),
  otherCharges: z.coerce.number().min(0).optional().default(0),
  discountAmount: z.coerce.number().min(0).optional().default(0),
  discountReason: z.string().max(500).optional(),
  bookingAmount: z.coerce.number().min(0, 'Booking amount is required'),
  notes: z.string().max(2000).optional(),
});

// ============================================
// Payment Schemas
// ============================================

export const PaymentStatusSchema = z.enum(['PENDING', 'PAID', 'OVERDUE', 'CANCELLED', 'REFUNDED']);
export const PaymentMethodSchema = z.enum([
  'CASH', 'CHEQUE', 'NEFT', 'RTGS', 'IMPS', 'UPI', 
  'CARD', 'NETBANKING', 'WALLET', 'EMI', 'OTHER'
]);
export const PaymentTypeSchema = z.enum([
  'BOOKING_AMOUNT', 'INSTALLMENT', 'DOWN_PAYMENT', 
  'FINAL_PAYMENT', 'MAINTENANCE', 'OTHER'
]);

export const CreatePaymentSchema = z.object({
  bookingId: z.string().uuid('Booking ID is required'),
  paymentType: PaymentTypeSchema,
  installmentNumber: z.coerce.number().int().min(1).optional(),
  dueAmount: z.coerce.number().min(0, 'Due amount is required'),
  dueDate: z.coerce.date(),
  paymentMethod: PaymentMethodSchema.optional(),
});

export const RecordPaymentSchema = z.object({
  paidAmount: z.coerce.number().min(0, 'Paid amount is required'),
  paymentMethod: PaymentMethodSchema,
  transactionReference: z.string().min(1).max(100),
  bankName: z.string().max(100).optional(),
  chequeNumber: z.string().max(50).optional(),
  chequeDate: z.coerce.date().optional(),
  paidDate: z.coerce.date().optional(),
  notes: z.string().max(500).optional(),
});

// ============================================
// Customer Schemas
// ============================================

export const CustomerTypeSchema = z.enum(['INDIVIDUAL', 'COMPANY', 'NRI', 'TRUST']);
export const CustomerStatusSchema = z.enum(['ACTIVE', 'INACTIVE', 'BLACKLISTED']);

export const CreateCustomerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(200),
  email: z.string().email('Invalid email format').optional().or(z.literal('')),
  phone: z.string().regex(/^[0-9]{10}$/, 'Phone must be 10 digits'),
  alternatePhone: z.string().regex(/^[0-9]{10}$/).optional().or(z.literal('')),
  type: CustomerTypeSchema.optional().default('INDIVIDUAL'),
  panNumber: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/).optional(),
  aadhaarNumber: z.string().regex(/^[0-9]{12}$/).optional(),
  gstNumber: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/).optional(),
  address: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  pincode: z.string().regex(/^[0-9]{6}$/).optional(),
});

// ============================================
// Analytics Schemas
// ============================================

export const AnalyticsEventSchema = z.object({
  type: z.string().min(1).max(50),
  entity: z.string().max(50).optional(),
  entityId: z.string().max(100).optional(),
  data: z.record(z.unknown()).optional(),
});

export const AnalyticsQuerySchema = z.object({
  metrics: z.array(z.string().min(1)).min(1).max(20),
  dimensions: z.array(z.string().min(1)).max(10).optional(),
  filters: z.record(z.unknown()).optional(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
});

// ============================================
// Export Types
// ============================================

export type LoginInput = z.infer<typeof LoginSchema>;
export type RefreshTokenInput = z.infer<typeof RefreshTokenSchema>;
export type SelectRoleInput = z.infer<typeof SelectRoleSchema>;
export type RegisterInput = z.infer<typeof RegisterSchema>;
export type SearchInput = z.infer<typeof SearchSchema>;
export type CreateLeadInput = z.infer<typeof CreateLeadSchema>;
export type UpdateLeadInput = z.infer<typeof UpdateLeadSchema>;
export type CreatePropertyInput = z.infer<typeof CreatePropertySchema>;
export type CreateBookingInput = z.infer<typeof CreateBookingSchema>;
export type CreatePaymentInput = z.infer<typeof CreatePaymentSchema>;
export type RecordPaymentInput = z.infer<typeof RecordPaymentSchema>;
export type CreateCustomerInput = z.infer<typeof CreateCustomerSchema>;
export type AnalyticsEventInput = z.infer<typeof AnalyticsEventSchema>;
export type AnalyticsQueryInput = z.infer<typeof AnalyticsQuerySchema>;
export type PaginationInput = z.infer<typeof PaginationSchema>;
