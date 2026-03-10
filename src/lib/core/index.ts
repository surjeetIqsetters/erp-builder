/**
 * ============================================
 * CORE MODULE INDEX
 * ============================================
 * 
 * Central export for all core infrastructure modules.
 * This provides a single entry point for importing
 * core utilities throughout the application.
 */

// Logger
export { logger, Logger } from './logger';
export type { LogLevel, LogEntry, LoggerConfig } from './logger';

// Event Bus
export { eventBus, EventBus } from './events';
export type { EventMap, EventSubscription, EventHistoryEntry, EventBusConfig } from './events';

// Cache
export { cache, Cache, Cached } from './cache';
export type { CacheEntry, CacheStats, CacheConfig } from './cache';

// Validation
export {
  validate,
  validateAsync,
  safeParse,
  formatZodErrors,
  validateRequest,
  schemas,
  z,
} from './validation';
export type { ValidationResult, ValidationError } from './validation';

// Errors
export {
  AppError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  InvalidCredentialsError,
  TokenExpiredError,
  TokenInvalidError,
  AccountLockedError,
  ForbiddenError,
  InsufficientPermissionsError,
  ConflictError,
  DuplicateEntryError,
  BusinessRuleError,
  InvalidStatusTransitionError,
  ExternalServiceError,
  RateLimitError,
  createErrorFromUnknown,
  withErrorHandling,
  assert,
  assertDefined,
  assertExists,
  ErrorCode,
  ErrorMessages,
} from './errors';
