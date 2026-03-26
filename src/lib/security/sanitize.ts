/**
 * ============================================
 * INPUT SANITIZATION UTILITIES
 * ============================================
 * 
 * Security utilities for sanitizing user input:
 * - XSS prevention
 * - SQL injection prevention
 * - HTML sanitization
 * - Email validation
 * - Phone number validation
 * - URL validation
 */

// ============================================
// XSS Prevention
// ============================================

/**
 * HTML entities that need to be escaped
 */
const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#x27;",
  "/": "&#x2F;",
  "`": "&#96;",
};

/**
 * Escape HTML entities to prevent XSS
 */
export function escapeHtml(str: string): string {
  return str.replace(/[&<>"'`/]/g, (char) => HTML_ENTITIES[char] || char);
}

/**
 * Remove HTML tags from string
 */
export function stripHtml(str: string): string {
  return str.replace(/<[^>]*>/g, "");
}

/**
 * Sanitize HTML with allowlist of tags
 */
export function sanitizeHtml(
  str: string,
  allowedTags: string[] = ["b", "i", "em", "strong", "a", "p", "br"]
): string {
  // Remove all tags not in allowlist
  const tagPattern = /<\/?([a-z][a-z0-9]*)\b[^>]*>/gi;
  
  return str.replace(tagPattern, (match, tagName) => {
    const lowerTag = tagName.toLowerCase();
    if (allowedTags.includes(lowerTag)) {
      return match;
    }
    return "";
  });
}

/**
 * Remove potentially dangerous patterns from string
 */
export function removeDangerousPatterns(str: string): string {
  const dangerousPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /data:\s*text\/html/gi,
    /vbscript:/gi,
    /<iframe/gi,
    /<object/gi,
    /<embed/gi,
    /<applet/gi,
    /<meta/gi,
    /<link/gi,
    /expression\s*\(/gi,
    /url\s*\(/gi,
  ];
  
  let sanitized = str;
  for (const pattern of dangerousPatterns) {
    sanitized = sanitized.replace(pattern, "");
  }
  return sanitized;
}

// ============================================
// SQL Injection Prevention
// ============================================

/**
 * Characters that might indicate SQL injection
 */
const SQL_KEYWORDS = [
  "union",
  "select",
  "insert",
  "update",
  "delete",
  "drop",
  "alter",
  "create",
  "exec",
  "execute",
  "truncate",
  "rename",
  "replace",
  "show",
  "describe",
  "explain",
  "load",
  "dump",
  "backup",
  "restore",
];

/**
 * Check if string contains SQL injection patterns
 */
export function containsSqlInjection(str: string): boolean {
  const lowerStr = str.toLowerCase();
  
  // Check for SQL keywords
  for (const keyword of SQL_KEYWORDS) {
    const pattern = new RegExp(`\\b${keyword}\\b`, "i");
    if (pattern.test(lowerStr)) {
      return true;
    }
  }
  
  // Check for common SQL injection patterns
  const sqlPatterns = [
    /'\s*or\s*'1'\s*=\s*'1/i,
    /'\s*or\s*1\s*=\s*1/i,
    /'\s*or\s*'true'\s*=\s*'true/i,
    /--\s*$/i,
    /;\s*(drop|delete|update|insert)/i,
    /\/\*.*\*\//i,
    /union\s+select/i,
    /into\s+outfile/i,
    /load_file/i,
    /benchmark\s*\(/i,
    /sleep\s*\(/i,
  ];
  
  for (const pattern of sqlPatterns) {
    if (pattern.test(str)) {
      return true;
    }
  }
  
  return false;
}

/**
 * Sanitize string for safe SQL use (still use parameterized queries!)
 * This is a defense-in-depth measure
 */
export function sanitizeForSql(str: string): string {
  return str
    .replace(/'/g, "''")  // Escape single quotes
    .replace(/\\/g, "\\\\")  // Escape backslashes
    .replace(/\0/g, "");  // Remove null bytes
}

// ============================================
// Validation Functions
// ============================================

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate phone number format (Indian)
 */
export function isValidIndianPhone(phone: string): boolean {
  // Remove spaces, dashes, parentheses
  const cleaned = phone.replace(/[\s\-\(\)]/g, "");
  
  // Check for valid Indian phone number
  const phoneRegex = /^(\+91|91)?[6-9]\d{9}$/;
  return phoneRegex.test(cleaned);
}

/**
 * Validate URL format
 */
export function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return ["http:", "https:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}

/**
 * Validate password strength
 */
export interface PasswordValidation {
  isValid: boolean;
  errors: string[];
  score: number; // 0-100
}

export function validatePassword(password: string): PasswordValidation {
  const errors: string[] = [];
  let score = 0;
  
  // Length check
  if (password.length < 8) {
    errors.push("Password must be at least 8 characters long");
  } else if (password.length >= 12) {
    score += 25;
  } else {
    score += 15;
  }
  
  // Uppercase check
  if (!/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter");
  } else {
    score += 15;
  }
  
  // Lowercase check
  if (!/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter");
  } else {
    score += 15;
  }
  
  // Number check
  if (!/[0-9]/.test(password)) {
    errors.push("Password must contain at least one number");
  } else {
    score += 15;
  }
  
  // Special character check
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push("Password must contain at least one special character");
  } else {
    score += 15;
  }
  
  // Common password check
  const commonPasswords = [
    "password", "12345678", "qwerty", "abc123", "111111",
    "master", "123456789", "1234567890", "letmein", "welcome",
  ];
  
  if (commonPasswords.includes(password.toLowerCase())) {
    errors.push("Password is too common");
    score = 0;
  }
  
  // Sequential characters check
  const sequential = /(abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz|012|123|234|345|456|567|678|789)/i;
  if (sequential.test(password)) {
    score -= 10;
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    score: Math.max(0, Math.min(100, score)),
  };
}

/**
 * Validate PAN card number (Indian)
 */
export function isValidPAN(pan: string): boolean {
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
  return panRegex.test(pan.toUpperCase());
}

/**
 * Validate Aadhaar number (Indian)
 */
export function isValidAadhaar(aadhaar: string): boolean {
  const cleaned = aadhaar.replace(/\s/g, "");
  const aadhaarRegex = /^\d{12}$/;
  return aadhaarRegex.test(cleaned);
}

/**
 * Validate PIN code (Indian)
 */
export function isValidPinCode(pin: string): boolean {
  const pinRegex = /^[1-9][0-9]{5}$/;
  return pinRegex.test(pin);
}

// ============================================
// Sanitization Functions
// ============================================

/**
 * Sanitize user input for display
 */
export function sanitizeForDisplay(str: string): string {
  return removeDangerousPatterns(escapeHtml(str.trim()));
}

/**
 * Sanitize user input for storage
 */
export function sanitizeForStorage(str: string): string {
  // Remove null bytes
  let sanitized = str.replace(/\0/g, "");
  
  // Trim whitespace
  sanitized = sanitized.trim();
  
  // Remove control characters (except newline and tab)
  sanitized = sanitized.replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
  
  return sanitized;
}

/**
 * Sanitize filename for safe storage
 */
export function sanitizeFilename(filename: string): string {
  // Remove path separators
  let sanitized = filename.replace(/[/\\?%*:|"<>]/g, "");
  
  // Remove control characters
  sanitized = sanitized.replace(/[\x00-\x1F\x7F]/g, "");
  
  // Trim and limit length
  sanitized = sanitized.trim().substring(0, 255);
  
  // Remove leading dots (hidden files)
  sanitized = sanitized.replace(/^\.+/, "");
  
  // Default if empty
  if (!sanitized) {
    sanitized = "file";
  }
  
  return sanitized;
}

/**
 * Sanitize search query
 */
export function sanitizeSearchQuery(query: string): string {
  // Remove SQL injection attempts
  let sanitized = query.replace(/['";\\]/g, "");
  
  // Remove excessive whitespace
  sanitized = sanitized.replace(/\s+/g, " ").trim();
  
  // Limit length
  sanitized = sanitized.substring(0, 100);
  
  return sanitized;
}

/**
 * Sanitize phone number
 */
export function sanitizePhone(phone: string): string {
  // Keep only digits and plus sign
  let sanitized = phone.replace(/[^\d+]/g, "");
  
  // Limit length
  sanitized = sanitized.substring(0, 15);
  
  return sanitized;
}

// ============================================
// Type Guards
// ============================================

/**
 * Check if value is a non-empty string
 */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Check if value is a valid number string
 */
export function isNumericString(value: unknown): boolean {
  if (typeof value !== "string") return false;
  return !isNaN(Number(value)) && !isNaN(parseFloat(value));
}

// ============================================
// Sanitization Middleware
// ============================================

export interface SanitizationOptions {
  trim?: boolean;
  escapeHtml?: boolean;
  removeSql?: boolean;
  maxLength?: number;
}

/**
 * Sanitize object recursively
 */
export function sanitizeObject<T extends Record<string, unknown>>(
  obj: T,
  options: SanitizationOptions = {}
): T {
  const sanitized = { ...obj } as Record<string, unknown>;
  
  for (const key in sanitized) {
    const value = sanitized[key];
    
    if (typeof value === "string") {
      let str = value;
      
      if (options.trim) {
        str = str.trim();
      }
      
      if (options.escapeHtml) {
        str = escapeHtml(str);
      }
      
      if (options.removeSql) {
        str = sanitizeForSql(str);
      }
      
      if (options.maxLength && str.length > options.maxLength) {
        str = str.substring(0, options.maxLength);
      }
      
      sanitized[key] = str;
    } else if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      sanitized[key] = sanitizeObject(value as Record<string, unknown>, options);
    }
  }
  
  return sanitized as T;
}
