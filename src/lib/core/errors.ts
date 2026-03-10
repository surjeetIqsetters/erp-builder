/**
 * ============================================
 * ERROR HANDLING MODULE
 * ============================================
 * 
 * Purpose: Centralized error handling with custom
 * error classes and error formatting.
 * 
 * Features:
 * - Custom error classes
 * - Error codes and messages
 * - Stack trace handling
 * - Error serialization
 * 
 * Usage:
 * ```typescript
 * import { AppError, NotFoundError, ValidationError } from '@/lib/core/errors';
 * 
 * throw new NotFoundError('Lead', leadId);
 * throw new ValidationError('Invalid email format', { field: 'email' });
 * ```
 */

// ============================================
// ERROR CODES
// ============================================

export enum ErrorCode {
  // Validation errors (1000-1999)
  VALIDATION_ERROR = 1000,
  INVALID_INPUT = 1001,
  MISSING_REQUIRED_FIELD = 1002,
  INVALID_FORMAT = 1003,
  VALUE_OUT_OF_RANGE = 1004,
  
  // Authentication errors (2000-2999)
  UNAUTHORIZED = 2000,
  INVALID_CREDENTIALS = 2001,
  TOKEN_EXPIRED = 2002,
  TOKEN_INVALID = 2003,
  SESSION_EXPIRED = 2004,
  ACCOUNT_LOCKED = 2005,
  ACCOUNT_INACTIVE = 2006,
  
  // Authorization errors (3000-3999)
  FORBIDDEN = 3000,
  INSUFFICIENT_PERMISSIONS = 3001,
  ROLE_NOT_ALLOWED = 3002,
  
  // Not found errors (4000-4999)
  NOT_FOUND = 4000,
  LEAD_NOT_FOUND = 4001,
  PROPERTY_NOT_FOUND = 4002,
  BOOKING_NOT_FOUND = 4003,
  CUSTOMER_NOT_FOUND = 4004,
  PROJECT_NOT_FOUND = 4005,
  USER_NOT_FOUND = 4006,
  
  // Conflict errors (5000-5999)
  CONFLICT = 5000,
  DUPLICATE_ENTRY = 5001,
  PROPERTY_ALREADY_BOOKED = 5002,
  PROPERTY_ALREADY_BLOCKED = 5003,
  LEAD_ALREADY_CONVERTED = 5004,
  
  // Business logic errors (6000-6999)
  BUSINESS_RULE_VIOLATION = 6000,
  INVALID_STATUS_TRANSITION = 6001,
  PAYMENT_ALREADY_PROCESSED = 6002,
  BOOKING_ALREADY_CANCELLED = 6003,
  CANNOT_DELETE_WITH_DEPENDENCIES = 6004,
  
  // External service errors (7000-7999)
  EXTERNAL_SERVICE_ERROR = 7000,
  EMAIL_SERVICE_ERROR = 7001,
  SMS_SERVICE_ERROR = 7002,
  PAYMENT_GATEWAY_ERROR = 7003,
  
  // System errors (8000-8999)
  INTERNAL_ERROR = 8000,
  DATABASE_ERROR = 8001,
  CACHE_ERROR = 8002,
  FILE_UPLOAD_ERROR = 8003,
  RATE_LIMIT_EXCEEDED = 8004,
}

// ============================================
// ERROR MESSAGE MAP
// ============================================

export const ErrorMessages: Record<ErrorCode, string> = {
  [ErrorCode.VALIDATION_ERROR]: 'Validation failed',
  [ErrorCode.INVALID_INPUT]: 'Invalid input provided',
  [ErrorCode.MISSING_REQUIRED_FIELD]: 'Required field is missing',
  [ErrorCode.INVALID_FORMAT]: 'Invalid format',
  [ErrorCode.VALUE_OUT_OF_RANGE]: 'Value is out of acceptable range',
  
  [ErrorCode.UNAUTHORIZED]: 'Authentication required',
  [ErrorCode.INVALID_CREDENTIALS]: 'Invalid email or password',
  [ErrorCode.TOKEN_EXPIRED]: 'Your session has expired',
  [ErrorCode.TOKEN_INVALID]: 'Invalid authentication token',
  [ErrorCode.SESSION_EXPIRED]: 'Session has expired',
  [ErrorCode.ACCOUNT_LOCKED]: 'Account is temporarily locked',
  [ErrorCode.ACCOUNT_INACTIVE]: 'Account is inactive',
  
  [ErrorCode.FORBIDDEN]: 'Access denied',
  [ErrorCode.INSUFFICIENT_PERMISSIONS]: 'Insufficient permissions',
  [ErrorCode.ROLE_NOT_ALLOWED]: 'Role not allowed for this action',
  
  [ErrorCode.NOT_FOUND]: 'Resource not found',
  [ErrorCode.LEAD_NOT_FOUND]: 'Lead not found',
  [ErrorCode.PROPERTY_NOT_FOUND]: 'Property not found',
  [ErrorCode.BOOKING_NOT_FOUND]: 'Booking not found',
  [ErrorCode.CUSTOMER_NOT_FOUND]: 'Customer not found',
  [ErrorCode.PROJECT_NOT_FOUND]: 'Project not found',
  [ErrorCode.USER_NOT_FOUND]: 'User not found',
  
  [ErrorCode.CONFLICT]: 'Resource conflict',
  [ErrorCode.DUPLICATE_ENTRY]: 'Duplicate entry exists',
  [ErrorCode.PROPERTY_ALREADY_BOOKED]: 'Property is already booked',
  [ErrorCode.PROPERTY_ALREADY_BLOCKED]: 'Property is already blocked',
  [ErrorCode.LEAD_ALREADY_CONVERTED]: 'Lead is already converted',
  
  [ErrorCode.BUSINESS_RULE_VIOLATION]: 'Business rule violation',
  [ErrorCode.INVALID_STATUS_TRANSITION]: 'Invalid status transition',
  [ErrorCode.PAYMENT_ALREADY_PROCESSED]: 'Payment is already processed',
  [ErrorCode.BOOKING_ALREADY_CANCELLED]: 'Booking is already cancelled',
  [ErrorCode.CANNOT_DELETE_WITH_DEPENDENCIES]: 'Cannot delete: resource has dependencies',
  
  [ErrorCode.EXTERNAL_SERVICE_ERROR]: 'External service error',
  [ErrorCode.EMAIL_SERVICE_ERROR]: 'Email service error',
  [ErrorCode.SMS_SERVICE_ERROR]: 'SMS service error',
  [ErrorCode.PAYMENT_GATEWAY_ERROR]: 'Payment gateway error',
  
  [ErrorCode.INTERNAL_ERROR]: 'Internal server error',
  [ErrorCode.DATABASE_ERROR]: 'Database error',
  [ErrorCode.CACHE_ERROR]: 'Cache error',
  [ErrorCode.FILE_UPLOAD_ERROR]: 'File upload error',
  [ErrorCode.RATE_LIMIT_EXCEEDED]: 'Rate limit exceeded',
};

// ============================================
// BASE APPLICATION ERROR
// ============================================

/**
 * Base application error class
 * All custom errors should extend this class
 */
export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly httpStatus: number;
  public readonly details?: Record<string, unknown>;
  public readonly isOperational: boolean;
  public readonly timestamp: Date;

  constructor(
    code: ErrorCode,
    message?: string,
    httpStatus: number = 500,
    details?: Record<string, unknown>,
    isOperational: boolean = true
  ) {
    super(message || ErrorMessages[code]);
    this.name = this.constructor.name;
    this.code = code;
    this.httpStatus = httpStatus;
    this.details = details;
    this.isOperational = isOperational;
    this.timestamp = new Date();

    // Ensure proper prototype chain
    Object.setPrototypeOf(this, AppError.prototype);

    // Capture stack trace
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /**
   * Serialize error for API response
   */
  toJSON(): Record<string, unknown> {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        details: this.details,
        timestamp: this.timestamp.toISOString(),
        ...(process.env.NODE_ENV !== 'production' && { stack: this.stack }),
      },
    };
  }
}

// ============================================
// VALIDATION ERROR
// ============================================

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(ErrorCode.VALIDATION_ERROR, message, 400, details);
  }

  static fromZodError(errors: Array<{ field: string; message: string; code: string }>): ValidationError {
    return new ValidationError('Validation failed', {
      fields: errors.map(e => ({
        field: e.field,
        message: e.message,
        code: e.code,
      })),
    });
  }
}

// ============================================
// NOT FOUND ERROR
// ============================================

export class NotFoundError extends AppError {
  constructor(resource: string, identifier?: string | Record<string, unknown>) {
    const details = identifier 
      ? typeof identifier === 'string' 
        ? { resource, id: identifier }
        : { resource, ...identifier }
      : { resource };
    
    super(
      ErrorCode.NOT_FOUND,
      `${resource} not found`,
      404,
      details
    );
  }
}

// ============================================
// AUTHENTICATION ERRORS
// ============================================

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(ErrorCode.UNAUTHORIZED, message, 401);
  }
}

export class InvalidCredentialsError extends AppError {
  constructor() {
    super(ErrorCode.INVALID_CREDENTIALS, 'Invalid email or password', 401);
  }
}

export class TokenExpiredError extends AppError {
  constructor() {
    super(ErrorCode.TOKEN_EXPIRED, 'Your session has expired', 401);
  }
}

export class TokenInvalidError extends AppError {
  constructor() {
    super(ErrorCode.TOKEN_INVALID, 'Invalid authentication token', 401);
  }
}

export class AccountLockedError extends AppError {
  constructor(until?: Date) {
    super(ErrorCode.ACCOUNT_LOCKED, 'Account is temporarily locked', 403, {
      lockedUntil: until?.toISOString(),
    });
  }
}

// ============================================
// AUTHORIZATION ERRORS
// ============================================

export class ForbiddenError extends AppError {
  constructor(message: string = 'Access denied') {
    super(ErrorCode.FORBIDDEN, message, 403);
  }
}

export class InsufficientPermissionsError extends AppError {
  constructor(requiredPermission?: string) {
    super(ErrorCode.INSUFFICIENT_PERMISSIONS, 'Insufficient permissions', 403, {
      requiredPermission,
    });
  }
}

// ============================================
// CONFLICT ERRORS
// ============================================

export class ConflictError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(ErrorCode.CONFLICT, message, 409, details);
  }
}

export class DuplicateEntryError extends AppError {
  constructor(field: string, value: string) {
    super(ErrorCode.DUPLICATE_ENTRY, `${field} already exists`, 409, { field, value });
  }
}

// ============================================
// BUSINESS LOGIC ERRORS
// ============================================

export class BusinessRuleError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(ErrorCode.BUSINESS_RULE_VIOLATION, message, 422, details);
  }
}

export class InvalidStatusTransitionError extends AppError {
  constructor(entity: string, fromStatus: string, toStatus: string) {
    super(ErrorCode.INVALID_STATUS_TRANSITION, 
      `Cannot transition ${entity} from ${fromStatus} to ${toStatus}`, 
      422,
      { entity, fromStatus, toStatus }
    );
  }
}

// ============================================
// EXTERNAL SERVICE ERRORS
// ============================================

export class ExternalServiceError extends AppError {
  constructor(service: string, message?: string) {
    super(ErrorCode.EXTERNAL_SERVICE_ERROR, 
      message || `${service} service error`, 
      502,
      { service }
    );
  }
}

// ============================================
// RATE LIMIT ERROR
// ============================================

export class RateLimitError extends AppError {
  constructor(retryAfter?: number) {
    super(ErrorCode.RATE_LIMIT_EXCEEDED, 'Rate limit exceeded', 429, { retryAfter });
  }
}

// ============================================
// ERROR FACTORY
// ============================================

/**
 * Create appropriate error from unknown error
 */
export function createErrorFromUnknown(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof Error) {
    return new AppError(
      ErrorCode.INTERNAL_ERROR,
      error.message,
      500,
      { originalError: error.name },
      false
    );
  }

  return new AppError(
    ErrorCode.INTERNAL_ERROR,
    'An unexpected error occurred',
    500,
    { originalError: String(error) },
    false
  );
}

// ============================================
// ERROR HANDLER HELPER
// ============================================

/**
 * Wrap async function with error handling
 */
export function withErrorHandling<T extends (...args: unknown[]) => Promise<unknown>>(
  fn: T
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args);
    } catch (error) {
      throw createErrorFromUnknown(error);
    }
  }) as T;
}

// ============================================
// ASSERTION HELPERS
// ============================================

/**
 * Assert condition is true, throw error if false
 */
export function assert(condition: boolean, error: AppError | string): asserts condition {
  if (!condition) {
    throw typeof error === 'string' ? new AppError(ErrorCode.INTERNAL_ERROR, error, 500) : error;
  }
}

/**
 * Assert value is not null/undefined
 */
export function assertDefined<T>(value: T | null | undefined, message?: string): asserts value is T {
  if (value === null || value === undefined) {
    throw new AppError(ErrorCode.NOT_FOUND, message || 'Value is required', 404);
  }
}

/**
 * Assert entity exists
 */
export function assertExists<T>(entity: T | null | undefined, resource: string, id?: string): asserts entity is T {
  if (!entity) {
    throw new NotFoundError(resource, id);
  }
}
