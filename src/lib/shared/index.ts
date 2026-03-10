/**
 * ============================================
 * SHARED LIBRARY INDEX
 * ============================================
 * 
 * Single entry point for all shared utilities.
 * Modules import from here, not from each other.
 */

// Core interfaces and types
export * from './interfaces';

// Error handling
export { Errors, AppErrorClass, ErrorCodes, handleError, isAppError } from './errors';
export type { AppError, ErrorResponse } from './interfaces';

// Validation
export * from './validation';

// Rate limiting
export {
  rateLimiter,
  checkRateLimit,
  enforceRateLimit,
  getRateLimitIdentifier,
  RATE_LIMIT_CONFIGS,
} from './rate-limiter';
export type { RateLimitConfig, RateLimitResult, RateLimitHeaders } from './rate-limiter';

// Analytics queue
export { AnalyticsQueue, analyticsQueue } from './analytics-queue';
export type { AnalyticsJobData, AnalyticsAggregation } from './analytics-queue';

// Search service
export { searchService } from './search-service';
