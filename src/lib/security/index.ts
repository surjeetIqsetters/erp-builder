/**
 * ============================================
 * SECURITY MODULE
 * ============================================
 * 
 * Central export for all security utilities
 */

// Sanitization utilities
export {
  // XSS Prevention
  escapeHtml,
  stripHtml,
  sanitizeHtml,
  removeDangerousPatterns,
  
  // SQL Injection Prevention
  containsSqlInjection,
  sanitizeForSql,
  
  // Validation
  isValidEmail,
  isValidIndianPhone,
  isValidUrl,
  validatePassword,
  isValidPAN,
  isValidAadhaar,
  isValidPinCode,
  
  // Sanitization
  sanitizeForDisplay,
  sanitizeForStorage,
  sanitizeFilename,
  sanitizeSearchQuery,
  sanitizePhone,
  sanitizeObject,
  
  // Type Guards
  isNonEmptyString,
  isNumericString,
  
  // Types
  type PasswordValidation,
  type SanitizationOptions,
} from "./sanitize";

// Re-export validation from core if needed
export {
  validate,
  schemas,
} from "@/lib/core/validation";
