/**
 * ============================================
 * VALIDATION MODULE
 * ============================================
 * 
 * Purpose: Schema validation with Zod for request
 * validation and type safety.
 * 
 * Features:
 * - Zod schema integration
 * - Custom validators
 * - Error formatting
 * - Request/Response validation
 * - Form validation helpers
 * 
 * Usage:
 * ```typescript
 * import { validate, schemas } from '@/lib/core/validation';
 * 
 * const result = validate(data, schemas.createLead);
 * if (!result.success) {
 *   // Handle validation errors
 * }
 * ```
 */

import { z } from 'zod';

// ============================================
// VALIDATION RESULT TYPES
// ============================================

export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  errors?: ValidationError[];
}

export interface ValidationError {
  field: string;
  message: string;
  code: string;
  value?: unknown;
}

// ============================================
// ERROR FORMATTER
// ============================================

/**
 * Format Zod errors into consistent structure
 */
export function formatZodErrors(error: z.ZodError): ValidationError[] {
  return error.errors.map((err) => ({
    field: err.path.join('.'),
    message: err.message,
    code: err.code,
    value: 'input' in err ? err.input : undefined,
  }));
}

// ============================================
// VALIDATION FUNCTION
// ============================================

/**
 * Validate data against a Zod schema
 */
export function validate<T>(data: unknown, schema: z.ZodSchema<T>): ValidationResult<T> {
  try {
    const result = schema.parse(data);
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        errors: formatZodErrors(error),
      };
    }
    throw error;
  }
}

/**
 * Validate data asynchronously
 */
export async function validateAsync<T>(
  data: unknown,
  schema: z.ZodSchema<T>
): Promise<ValidationResult<T>> {
  try {
    const result = await schema.parseAsync(data);
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        errors: formatZodErrors(error),
      };
    }
    throw error;
  }
}

/**
 * Safe parse that never throws
 */
export function safeParse<T>(data: unknown, schema: z.ZodSchema<T>): ValidationResult<T> {
  const result = schema.safeParse(data);
  if (result.success) {
    return {
      success: true,
      data: result.data,
    };
  }
  return {
    success: false,
    errors: formatZodErrors(result.error),
  };
}

// ============================================
// CUSTOM VALIDATORS
// ============================================

/**
 * Indian mobile number validation
 */
export const indianPhoneRegex = /^[6-9]\d{9}$/;
export const indianPhone = z.string().regex(indianPhoneRegex, 'Invalid Indian mobile number');

/**
 * PAN card validation
 */
export const panCardRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
export const panCard = z.string().regex(panCardRegex, 'Invalid PAN card number');

/**
 * Aadhaar card validation
 */
export const aadhaarRegex = /^\d{12}$/;
export const aadhaar = z.string().regex(aadhaarRegex, 'Invalid Aadhaar number');

/**
 * GST number validation
 */
export const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
export const gstNumber = z.string().regex(gstRegex, 'Invalid GST number');

/**
 * IFSC code validation
 */
export const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const ifscCode = z.string().regex(ifscRegex, 'Invalid IFSC code');

/**
 * Pincode validation
 */
export const pincodeRegex = /^[1-9][0-9]{5}$/;
export const pincode = z.string().regex(pincodeRegex, 'Invalid pincode');

/**
 * Price/Amount validation (positive number)
 */
export const positiveAmount = z.number().positive('Amount must be positive');

/**
 * Percentage validation (0-100)
 */
export const percentage = z.number().min(0).max(100);

/**
 * Date string validation
 */
export const dateString = z.string().datetime() || z.string().date();

// ============================================
// COMMON SCHEMAS
// ============================================

/**
 * Pagination schema
 */
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

/**
 * ID parameter schema
 */
export const idParamSchema = z.object({
  id: z.string().cuid(),
});

/**
 * Date range schema
 */
export const dateRangeSchema = z.object({
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
}).refine(data => data.endDate >= data.startDate, {
  message: 'End date must be after start date',
  path: ['endDate'],
});

/**
 * Search schema
 */
export const searchSchema = z.object({
  query: z.string().min(1).max(100),
  fields: z.array(z.string()).optional(),
});

// ============================================
// BUSINESS ENTITY SCHEMAS
// ============================================

export const schemas = {
  // Lead schemas
  createLead: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().email('Invalid email address').optional().or(z.literal('')),
    phone: indianPhone,
    alternatePhone: indianPhone.optional().or(z.literal('')),
    source: z.enum([
      'WEBSITE', 'FACEBOOK', 'INSTAGRAM', 'GOOGLE_ADS', 'NEWSPAPER',
      'TV_AD', 'RADIO', 'BILLBOARD', 'EVENT', 'WALK_IN', 'REFERRAL',
      'CHANNEL_PARTNER', 'COLD_CALL', 'EXISTING_CUSTOMER', 'OTHER'
    ]),
    subSource: z.string().max(50).optional(),
    campaign: z.string().max(100).optional(),
    propertyType: z.enum(['APARTMENT', 'VILLA', 'PLOT', 'COMMERCIAL', 'SHOP', 'OFFICE', 'OTHER']).optional(),
    budgetMin: positiveAmount.optional(),
    budgetMax: positiveAmount.optional(),
    preferredLocation: z.string().max(200).optional(),
    preferredSize: z.string().max(50).optional(),
    preferredProjects: z.array(z.string()).optional(),
    notes: z.string().max(2000).optional(),
    tags: z.array(z.string()).optional(),
    projectId: z.string().cuid().optional(),
    propertyId: z.string().cuid().optional(),
    channelPartnerId: z.string().cuid().optional(),
    priority: z.enum(['HIGH', 'MEDIUM', 'LOW']).default('MEDIUM'),
  }),

  updateLead: z.object({
    name: z.string().min(2).max(100).optional(),
    email: z.string().email().optional().or(z.literal('')),
    phone: indianPhone.optional(),
    status: z.enum([
      'NEW', 'CONTACTED', 'INTERESTED', 'SITE_VISIT',
      'NEGOTIATION', 'BOOKED', 'LOST', 'INACTIVE'
    ]).optional(),
    stage: z.enum([
      'NEW', 'CONTACTED', 'INTERESTED', 'SITE_VISIT_SCHEDULED',
      'SITE_VISIT_DONE', 'NEGOTIATION', 'BOOKED', 'LOST'
    ]).optional(),
    priority: z.enum(['HIGH', 'MEDIUM', 'LOW']).optional(),
    notes: z.string().max(2000).optional(),
    assignedToId: z.string().cuid().optional().nullable(),
    projectId: z.string().cuid().optional().nullable(),
    propertyId: z.string().cuid().optional().nullable(),
  }),

  leadFilter: paginationSchema.extend({
    status: z.string().optional(),
    stage: z.string().optional(),
    priority: z.string().optional(),
    source: z.string().optional(),
    projectId: z.string().optional(),
    assignedToId: z.string().optional(),
    search: z.string().optional(),
    dateFrom: z.coerce.date().optional(),
    dateTo: z.coerce.date().optional(),
  }),

  // Customer schemas
  createCustomer: z.object({
    name: z.string().min(2).max(100),
    email: z.string().email(),
    phone: indianPhone,
    alternatePhone: indianPhone.optional(),
    dateOfBirth: z.coerce.date().optional(),
    gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
    panNumber: panCard.optional(),
    aadhaarNumber: aadhaar.optional(),
    occupation: z.string().max(100).optional(),
    companyName: z.string().max(100).optional(),
    annualIncome: z.string().max(50).optional(),
    permanentAddress: z.string().max(500).optional(),
    permanentCity: z.string().max(100).optional(),
    permanentState: z.string().max(100).optional(),
    permanentPincode: pincode.optional(),
  }),

  // Booking schemas
  createBooking: z.object({
    propertyId: z.string().cuid(),
    customerId: z.string().cuid(),
    baseAmount: positiveAmount,
    plcAmount: z.number().min(0).default(0),
    otherCharges: z.number().min(0).default(0),
    discountAmount: z.number().min(0).default(0),
    discountReason: z.string().max(500).optional(),
    paymentPlanType: z.enum(['CLP', 'PLP', 'TIME_LINKED', 'CUSTOM']),
    paymentPlanDetails: z.record(z.unknown()).optional(),
    bookingAmount: positiveAmount,
    expectedPossessionDate: z.coerce.date(),
    notes: z.string().max(1000).optional(),
  }),

  // Payment schemas
  recordPayment: z.object({
    bookingId: z.string().cuid(),
    paymentType: z.enum(['BOOKING_AMOUNT', 'INSTALLMENT', 'MAINTENANCE', 'OTHER']),
    amount: positiveAmount,
    paymentMethod: z.enum([
      'CASH', 'CHEQUE', 'DD', 'NEFT', 'RTGS', 'IMPS',
      'UPI', 'CARD', 'NET_BANKING', 'WALLET', 'OTHER'
    ]),
    transactionReference: z.string().max(100).optional(),
    bankName: z.string().max(100).optional(),
    chequeNumber: z.string().max(50).optional(),
    chequeDate: z.coerce.date().optional(),
    notes: z.string().max(500).optional(),
  }),

  // Project schemas
  createProject: z.object({
    name: z.string().min(2).max(200),
    code: z.string().min(2).max(20).regex(/^[A-Z0-9]+$/),
    description: z.string().max(2000).optional(),
    type: z.enum(['RESIDENTIAL', 'COMMERCIAL', 'MIXED_USE', 'PLOT', 'VILLA']),
    totalUnits: z.number().int().positive(),
    totalFloors: z.number().int().positive(),
    totalArea: z.number().positive(),
    location: z.string().max(500),
    city: z.string().max(100),
    state: z.string().max(100),
    pincode: pincode,
    reraNumber: z.string().max(50).optional(),
    priceRangeMin: positiveAmount,
    priceRangeMax: positiveAmount,
    expectedCompletion: z.coerce.date().optional(),
  }),

  // Property schemas
  createProperty: z.object({
    projectId: z.string().cuid(),
    towerId: z.string().cuid().optional(),
    unitNumber: z.string().min(1).max(20),
    configuration: z.string().max(20),
    type: z.enum(['APARTMENT', 'VILLA', 'PLOT', 'SHOP', 'OFFICE', 'OTHER']),
    floorNumber: z.number().int().min(-5).max(100),
    area: z.number().positive(),
    carpetArea: z.number().positive().optional(),
    builtUpArea: z.number().positive().optional(),
    bedrooms: z.number().int().min(0).max(20).optional(),
    bathrooms: z.number().int().min(0).max(20).optional(),
    totalAmount: positiveAmount,
    basePrice: z.number().positive().optional(),
    facing: z.enum(['NORTH', 'SOUTH', 'EAST', 'WEST', 'NORTH_EAST', 'NORTH_WEST', 'SOUTH_EAST', 'SOUTH_WEST']).optional(),
  }),

  // Support ticket schemas
  createSupportTicket: z.object({
    customerId: z.string().cuid(),
    propertyId: z.string().cuid().optional(),
    category: z.enum(['MAINTENANCE', 'WARRANTY', 'COMPLAINT', 'QUERY', 'FEEDBACK', 'OTHER']),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    subject: z.string().min(5).max(200),
    description: z.string().min(10).max(5000),
  }),

  // User schemas
  createUser: z.object({
    email: z.string().email(),
    name: z.string().min(2).max(100),
    phone: indianPhone.optional(),
    password: z.string().min(8).max(100)
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    roleIds: z.array(z.string().cuid()).min(1),
  }),

  // Login schema
  login: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
};

// ============================================
// FORM VALIDATION HELPER
// ============================================

/**
 * Create form validation rules for react-hook-form
 */
export function createFormRules<T extends z.ZodSchema>(schema: z.ZodType<z.infer<T>>) {
  return {
    validate: (value: unknown, path: string) => {
      const result = schema.safeParse(value);
      if (result.success) return true;
      const error = result.error.errors.find(e => e.path.join('.') === path);
      return error?.message || true;
    },
  };
}

// ============================================
// REQUEST VALIDATION MIDDLEWARE FACTORY
// ============================================

/**
 * Create validation middleware for API routes
 */
export function validateRequest<T extends z.ZodSchema>(schema: T) {
  return async (data: unknown): Promise<z.infer<T>> => {
    const result = await validateAsync(data, schema);
    if (!result.success) {
      const error = new Error('Validation failed');
      (error as unknown as Record<string, unknown>).validationErrors = result.errors;
      throw error;
    }
    return result.data!;
  };
}

// Export Zod for external use
export { z };
