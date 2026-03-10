/**
 * ============================================
 * APPLICATION ERRORS
 * ============================================
 * 
 * Fail fast. Fail loud in logs. Fail quiet to users.
 * Every error has a code that frontend understands.
 */

import { AppError, ErrorResponse } from './interfaces';

// ============================================
// Error Codes Registry
// ============================================

export const ErrorCodes = {
  // Auth Errors (1xxx)
  AUTH_REQUIRED: { code: 'AUTH_REQUIRED', message: 'Authentication required', status: 401 },
  AUTH_INVALID_CREDENTIALS: { code: 'AUTH_INVALID_CREDENTIALS', message: 'Invalid email or password', status: 401 },
  AUTH_TOKEN_EXPIRED: { code: 'AUTH_TOKEN_EXPIRED', message: 'Token has expired', status: 401 },
  AUTH_TOKEN_INVALID: { code: 'AUTH_TOKEN_INVALID', message: 'Invalid token', status: 401 },
  AUTH_SESSION_EXPIRED: { code: 'AUTH_SESSION_EXPIRED', message: 'Session has expired', status: 401 },
  AUTH_REFRESH_FAILED: { code: 'AUTH_REFRESH_FAILED', message: 'Failed to refresh token', status: 401 },
  AUTH_ROLE_NOT_ALLOWED: { code: 'AUTH_ROLE_NOT_ALLOWED', message: 'Role not available for this user', status: 403 },

  // Permission Errors (2xxx)
  PERMISSION_DENIED: { code: 'PERMISSION_DENIED', message: 'Permission denied', status: 403 },
  PERMISSION_INSUFFICIENT_ROLE: { code: 'PERMISSION_INSUFFICIENT_ROLE', message: 'Insufficient role privileges', status: 403 },
  PERMISSION_RESOURCE_FORBIDDEN: { code: 'PERMISSION_RESOURCE_FORBIDDEN', message: 'Access to this resource is forbidden', status: 403 },

  // Validation Errors (3xxx)
  VALIDATION_ERROR: { code: 'VALIDATION_ERROR', message: 'Validation failed', status: 400 },
  VALIDATION_REQUIRED_FIELD: { code: 'VALIDATION_REQUIRED_FIELD', message: 'Required field missing', status: 400 },
  VALIDATION_INVALID_FORMAT: { code: 'VALIDATION_INVALID_FORMAT', message: 'Invalid format', status: 400 },
  VALIDATION_OUT_OF_RANGE: { code: 'VALIDATION_OUT_OF_RANGE', message: 'Value out of range', status: 400 },

  // Rate Limit Errors (4xxx)
  RATE_LIMITED: { code: 'RATE_LIMITED', message: 'Too many requests', status: 429 },
  SEARCH_RATE_LIMITED: { code: 'SEARCH_RATE_LIMITED', message: 'Search rate limit exceeded', status: 429 },
  API_RATE_LIMITED: { code: 'API_RATE_LIMITED', message: 'API rate limit exceeded', status: 429 },
  WRITE_RATE_LIMITED: { code: 'WRITE_RATE_LIMITED', message: 'Too many write requests', status: 429 },

  // Resource Errors (5xxx)
  NOT_FOUND: { code: 'NOT_FOUND', message: 'Resource not found', status: 404 },
  RESOURCE_DELETED: { code: 'RESOURCE_DELETED', message: 'Resource has been deleted', status: 410 },
  RESOURCE_LOCKED: { code: 'RESOURCE_LOCKED', message: 'Resource is locked', status: 423 },
  RESOURCE_CONFLICT: { code: 'RESOURCE_CONFLICT', message: 'Resource conflict', status: 409 },

  // Business Logic Errors (6xxx)
  BUSINESS_RULE_VIOLATION: { code: 'BUSINESS_RULE_VIOLATION', message: 'Business rule violated', status: 422 },
  LEAD_ALREADY_CONVERTED: { code: 'LEAD_ALREADY_CONVERTED', message: 'Lead already converted', status: 422 },
  PROPERTY_NOT_AVAILABLE: { code: 'PROPERTY_NOT_AVAILABLE', message: 'Property is not available', status: 422 },
  BOOKING_NOT_CANCELABLE: { code: 'BOOKING_NOT_CANCELABLE', message: 'Booking cannot be canceled', status: 422 },
  PAYMENT_ALREADY_PROCESSED: { code: 'PAYMENT_ALREADY_PROCESSED', message: 'Payment already processed', status: 422 },

  // System Errors (9xxx)
  INTERNAL_ERROR: { code: 'INTERNAL_ERROR', message: 'Internal server error', status: 500 },
  DATABASE_ERROR: { code: 'DATABASE_ERROR', message: 'Database operation failed', status: 500 },
  CACHE_ERROR: { code: 'CACHE_ERROR', message: 'Cache operation failed', status: 500 },
  QUEUE_ERROR: { code: 'QUEUE_ERROR', message: 'Queue operation failed', status: 500 },
  SERVICE_UNAVAILABLE: { code: 'SERVICE_UNAVAILABLE', message: 'Service temporarily unavailable', status: 503 },
} as const;

// ============================================
// Custom Error Classes
// ============================================

export class AppErrorClass extends Error implements AppError {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly retryAfter?: number;

  constructor(
    code: string,
    message: string,
    statusCode: number,
    details?: Record<string, unknown>,
    retryAfter?: number
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    this.retryAfter = retryAfter;
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON(): ErrorResponse {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        retryAfter: this.retryAfter,
      },
    };
  }
}

// ============================================
// Error Factory Functions
// ============================================

export const Errors = {
  // Auth Errors
  authRequired: () => new AppErrorClass(
    ErrorCodes.AUTH_REQUIRED.code,
    ErrorCodes.AUTH_REQUIRED.message,
    ErrorCodes.AUTH_REQUIRED.status
  ),

  invalidCredentials: () => new AppErrorClass(
    ErrorCodes.AUTH_INVALID_CREDENTIALS.code,
    ErrorCodes.AUTH_INVALID_CREDENTIALS.message,
    ErrorCodes.AUTH_INVALID_CREDENTIALS.status
  ),

  tokenExpired: () => new AppErrorClass(
    ErrorCodes.AUTH_TOKEN_EXPIRED.code,
    ErrorCodes.AUTH_TOKEN_EXPIRED.message,
    ErrorCodes.AUTH_TOKEN_EXPIRED.status
  ),

  sessionExpired: () => new AppErrorClass(
    ErrorCodes.AUTH_SESSION_EXPIRED.code,
    ErrorCodes.AUTH_SESSION_EXPIRED.message,
    ErrorCodes.AUTH_SESSION_EXPIRED.status
  ),

  // Permission Errors
  permissionDenied: (permission?: string) => new AppErrorClass(
    ErrorCodes.PERMISSION_DENIED.code,
    permission ? `Missing permission: ${permission}` : ErrorCodes.PERMISSION_DENIED.message,
    ErrorCodes.PERMISSION_DENIED.status
  ),

  insufficientRole: (required: string) => new AppErrorClass(
    ErrorCodes.PERMISSION_INSUFFICIENT_ROLE.code,
    `Requires role: ${required}`,
    ErrorCodes.PERMISSION_INSUFFICIENT_ROLE.status
  ),

  // Validation Errors
  validationError: (details: Record<string, unknown>) => new AppErrorClass(
    ErrorCodes.VALIDATION_ERROR.code,
    ErrorCodes.VALIDATION_ERROR.message,
    ErrorCodes.VALIDATION_ERROR.status,
    details
  ),

  requiredField: (field: string) => new AppErrorClass(
    ErrorCodes.VALIDATION_REQUIRED_FIELD.code,
    `Field '${field}' is required`,
    ErrorCodes.VALIDATION_REQUIRED_FIELD.status,
    { field }
  ),

  // Rate Limit Errors
  rateLimited: (retryAfter: number, type: 'search' | 'api' | 'write' = 'api') => {
    const code = type === 'search' ? ErrorCodes.SEARCH_RATE_LIMITED :
                 type === 'write' ? ErrorCodes.WRITE_RATE_LIMITED :
                 ErrorCodes.API_RATE_LIMITED;
    return new AppErrorClass(code.code, code.message, code.status, undefined, retryAfter);
  },

  // Resource Errors
  notFound: (resource: string, id?: string) => new AppErrorClass(
    ErrorCodes.NOT_FOUND.code,
    `${resource}${id ? ` with id '${id}'` : ''} not found`,
    ErrorCodes.NOT_FOUND.status
  ),

  resourceConflict: (resource: string, reason?: string) => new AppErrorClass(
    ErrorCodes.RESOURCE_CONFLICT.code,
    reason || `${resource} already exists`,
    ErrorCodes.RESOURCE_CONFLICT.status
  ),

  // Business Logic Errors
  businessRuleViolation: (message: string, details?: Record<string, unknown>) => new AppErrorClass(
    ErrorCodes.BUSINESS_RULE_VIOLATION.code,
    message,
    ErrorCodes.BUSINESS_RULE_VIOLATION.status,
    details
  ),

  propertyNotAvailable: (id: string) => new AppErrorClass(
    ErrorCodes.PROPERTY_NOT_AVAILABLE.code,
    `Property '${id}' is not available for booking`,
    ErrorCodes.PROPERTY_NOT_AVAILABLE.status
  ),

  // System Errors
  internal: (message?: string) => new AppErrorClass(
    ErrorCodes.INTERNAL_ERROR.code,
    message || ErrorCodes.INTERNAL_ERROR.message,
    ErrorCodes.INTERNAL_ERROR.status
  ),

  databaseError: (operation: string) => new AppErrorClass(
    ErrorCodes.DATABASE_ERROR.code,
    `Database operation failed: ${operation}`,
    ErrorCodes.DATABASE_ERROR.status
  ),

  serviceUnavailable: (retryAfter: number = 60) => new AppErrorClass(
    ErrorCodes.SERVICE_UNAVAILABLE.code,
    ErrorCodes.SERVICE_UNAVAILABLE.message,
    ErrorCodes.SERVICE_UNAVAILABLE.status,
    undefined,
    retryAfter
  ),
};

// ============================================
// Error Handler Helper
// ============================================

export function handleError(error: unknown): AppErrorClass {
  if (error instanceof AppErrorClass) {
    return error;
  }

  if (error instanceof Error) {
    console.error('[Error]', {
      name: error.name,
      message: error.message,
      stack: error.stack,
    });
    return Errors.internal(error.message);
  }

  console.error('[Unknown Error]', error);
  return Errors.internal();
}

export function isAppError(error: unknown): error is AppErrorClass {
  return error instanceof AppErrorClass;
}
