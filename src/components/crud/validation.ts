/**
 * ============================================
 * ADVANCED CRUD SYSTEM - VALIDATION UTILITIES
 * ============================================
 */

import { 
  ValidationRule, 
  FormFieldError, 
  FieldDefinition, 
  FormState 
} from './types';

// ============================================
// BUILT-IN VALIDATORS
// ============================================

export const validators = {
  required: (value: unknown): boolean => {
    if (value === null || value === undefined) return false;
    if (typeof value === 'string') return value.trim().length > 0;
    if (Array.isArray(value)) return value.length > 0;
    return true;
  },

  email: (value: unknown): boolean => {
    if (!value) return true; // Let required handle empty
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(String(value));
  },

  minLength: (value: unknown, min: number): boolean => {
    if (!value) return true;
    return String(value).length >= min;
  },

  maxLength: (value: unknown, max: number): boolean => {
    if (!value) return true;
    return String(value).length <= max;
  },

  min: (value: unknown, min: number): boolean => {
    if (value === null || value === undefined || value === '') return true;
    const num = Number(value);
    return !isNaN(num) && num >= min;
  },

  max: (value: unknown, max: number): boolean => {
    if (value === null || value === undefined || value === '') return true;
    const num = Number(value);
    return !isNaN(num) && num <= max;
  },

  pattern: (value: unknown, pattern: string | RegExp): boolean => {
    if (!value) return true;
    const regex = typeof pattern === 'string' ? new RegExp(pattern) : pattern;
    return regex.test(String(value));
  },

  url: (value: unknown): boolean => {
    if (!value) return true;
    try {
      new URL(String(value));
      return true;
    } catch {
      return false;
    }
  },

  phone: (value: unknown): boolean => {
    if (!value) return true;
    const phoneRegex = /^[\d\s\-+()]{10,}$/;
    return phoneRegex.test(String(value).replace(/\s/g, ''));
  },

  numeric: (value: unknown): boolean => {
    if (!value && value !== 0) return true;
    return !isNaN(Number(value));
  },

  integer: (value: unknown): boolean => {
    if (!value && value !== 0) return true;
    return Number.isInteger(Number(value));
  },

  positiveNumber: (value: unknown): boolean => {
    if (!value && value !== 0) return true;
    const num = Number(value);
    return !isNaN(num) && num > 0;
  },

  date: (value: unknown): boolean => {
    if (!value) return true;
    const date = new Date(String(value));
    return !isNaN(date.getTime());
  },

  dateRange: (start: unknown, end: unknown): boolean => {
    if (!start || !end) return true;
    return new Date(String(start)) <= new Date(String(end));
  },

  creditCard: (value: unknown): boolean => {
    if (!value) return true;
    const cardNumber = String(value).replace(/\s/g, '');
    const cardRegex = /^[\d]{13,19}$/;
    if (!cardRegex.test(cardNumber)) return false;
    
    // Luhn algorithm
    let sum = 0;
    let isEven = false;
    for (let i = cardNumber.length - 1; i >= 0; i--) {
      let digit = parseInt(cardNumber[i], 10);
      if (isEven) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      isEven = !isEven;
    }
    return sum % 10 === 0;
  },

  pan: (value: unknown): boolean => {
    if (!value) return true;
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    return panRegex.test(String(value).toUpperCase());
  },

  aadhaar: (value: unknown): boolean => {
    if (!value) return true;
    const aadhaarRegex = /^[2-9]{1}[0-9]{11}$/;
    return aadhaarRegex.test(String(value).replace(/\s/g, ''));
  },

  gst: (value: unknown): boolean => {
    if (!value) return true;
    const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    return gstRegex.test(String(value).toUpperCase());
  },

  ifsc: (value: unknown): boolean => {
    if (!value) return true;
    const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
    return ifscRegex.test(String(value).toUpperCase());
  },
};

// ============================================
// VALIDATION ERROR MESSAGES
// ============================================

export const defaultErrorMessages: Record<string, string | ((params: Record<string, unknown>) => string)> = {
  required: 'This field is required',
  email: 'Please enter a valid email address',
  minLength: (params) => `Must be at least ${params.min} characters`,
  maxLength: (params) => `Must be no more than ${params.max} characters`,
  min: (params) => `Must be at least ${params.min}`,
  max: (params) => `Must be no more than ${params.max}`,
  pattern: 'Invalid format',
  url: 'Please enter a valid URL',
  phone: 'Please enter a valid phone number',
  numeric: 'Must be a number',
  integer: 'Must be an integer',
  positiveNumber: 'Must be a positive number',
  date: 'Please enter a valid date',
  creditCard: 'Please enter a valid credit card number',
  pan: 'Please enter a valid PAN number',
  aadhaar: 'Please enter a valid Aadhaar number',
  gst: 'Please enter a valid GST number',
  ifsc: 'Please enter a valid IFSC code',
  unique: 'This value already exists',
  custom: 'Invalid value',
};

// ============================================
// VALIDATE SINGLE FIELD
// ============================================

export async function validateField(
  value: unknown,
  field: FieldDefinition,
  formData: Record<string, unknown>,
  allValues?: Record<string, unknown>
): Promise<FormFieldError[]> {
  const errors: FormFieldError[] = [];

  if (!field.validation || field.validation.length === 0) {
    return errors;
  }

  for (const rule of field.validation) {
    let isValid = true;
    let errorMessage = rule.message;

    switch (rule.type) {
      case 'required':
        isValid = validators.required(value);
        if (!errorMessage) errorMessage = getDefaultMessage('required');
        break;

      case 'email':
        isValid = validators.email(value);
        if (!errorMessage) errorMessage = getDefaultMessage('email');
        break;

      case 'minLength':
        isValid = validators.minLength(value, rule.value as number);
        if (!errorMessage) errorMessage = getDefaultMessage('minLength', { min: rule.value });
        break;

      case 'maxLength':
        isValid = validators.maxLength(value, rule.value as number);
        if (!errorMessage) errorMessage = getDefaultMessage('maxLength', { max: rule.value });
        break;

      case 'min':
        isValid = validators.min(value, rule.value as number);
        if (!errorMessage) errorMessage = getDefaultMessage('min', { min: rule.value });
        break;

      case 'max':
        isValid = validators.max(value, rule.value as number);
        if (!errorMessage) errorMessage = getDefaultMessage('max', { max: rule.value });
        break;

      case 'pattern':
        isValid = validators.pattern(value, rule.value as string | RegExp);
        if (!errorMessage) errorMessage = getDefaultMessage('pattern');
        break;

      case 'custom':
        if (rule.validate) {
          const result = rule.validate(value, allValues || formData);
          isValid = result === true;
          if (typeof result === 'string') {
            errorMessage = result;
          }
        }
        break;

      case 'unique':
        // Async validation - handled separately
        if (field.uniqueCheck) {
          // Will be handled by async validation
          continue;
        }
        break;
    }

    if (!isValid) {
      errors.push({
        type: rule.type,
        message: errorMessage || 'Invalid value',
      });
    }
  }

  // Async unique check
  if (field.uniqueCheck) {
    const uniqueRule = field.validation?.find(r => r.type === 'unique');
    if (uniqueRule && value) {
      try {
        const response = await fetch(field.uniqueCheck.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            field: field.name,
            value,
            excludeId: field.uniqueCheck.excludeCurrent ? (formData as { id?: string }).id : undefined,
          }),
        });
        const data = await response.json();
        if (!data.available) {
          errors.push({
            type: 'unique',
            message: uniqueRule.message || getDefaultMessage('unique'),
          });
        }
      } catch (error) {
        console.error('Unique check failed:', error);
      }
    }
  }

  return errors;
}

// ============================================
// VALIDATE ENTIRE FORM
// ============================================

export async function validateForm(
  values: Record<string, unknown>,
  fields: FieldDefinition[],
  groups?: { fields: FieldDefinition[] }[]
): Promise<Record<string, FormFieldError[]>> {
  const errors: Record<string, FormFieldError[]> = {};
  
  // Get all fields including from groups
  const allFields: FieldDefinition[] = [...fields];
  if (groups) {
    for (const group of groups) {
      allFields.push(...group.fields);
    }
  }

  for (const field of allFields) {
    const value = values[field.name];
    const fieldErrors = await validateField(value, field, values, values);
    if (fieldErrors.length > 0) {
      errors[field.name] = fieldErrors;
    }
  }

  return errors;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function getDefaultMessage(type: string, params?: Record<string, unknown>): string {
  const message = defaultErrorMessages[type];
  if (typeof message === 'function') {
    return message(params || {});
  }
  return message;
}

// ============================================
// FORM STATE HELPERS
// ============================================

export function isFormValid(errors: Record<string, FormFieldError[]>): boolean {
  return Object.keys(errors).length === 0;
}

export function hasFieldError(errors: Record<string, FormFieldError[]>, field: string): boolean {
  return errors[field] && errors[field].length > 0;
}

export function getFieldError(errors: Record<string, FormFieldError[]>, field: string): string | null {
  if (!errors[field] || errors[field].length === 0) return null;
  return errors[field][0].message;
}

export function getFirstError(formState: FormState): string | null {
  const errorFields = Object.keys(formState.errors);
  if (errorFields.length === 0) return null;
  const firstField = errorFields[0];
  const errors = formState.errors[firstField];
  return errors && errors.length > 0 ? errors[0].message : null;
}

// ============================================
// CONDITIONAL DISPLAY HELPERS
// ============================================

import { ConditionalDisplay } from './types';

export function shouldDisplayField(
  field: FieldDefinition,
  values: Record<string, unknown>
): boolean {
  if (!field.conditionalDisplay || field.conditionalDisplay.length === 0) {
    return true;
  }

  return field.conditionalDisplay.every(condition => evaluateCondition(condition, values));
}

export function evaluateCondition(
  condition: ConditionalDisplay,
  values: Record<string, unknown>
): boolean {
  const fieldValue = values[condition.field];
  const targetValue = condition.value;

  switch (condition.operator) {
    case 'equals':
      return fieldValue === targetValue;
    case 'notEquals':
      return fieldValue !== targetValue;
    case 'contains':
      if (Array.isArray(fieldValue)) {
        return fieldValue.includes(targetValue);
      }
      return String(fieldValue).includes(String(targetValue));
    case 'in':
      if (Array.isArray(targetValue)) {
        return targetValue.includes(fieldValue);
      }
      return false;
    case 'gt':
      return Number(fieldValue) > Number(targetValue);
    case 'lt':
      return Number(fieldValue) < Number(targetValue);
    case 'gte':
      return Number(fieldValue) >= Number(targetValue);
    case 'lte':
      return Number(fieldValue) <= Number(targetValue);
    case 'empty':
      return !fieldValue || (Array.isArray(fieldValue) && fieldValue.length === 0);
    case 'notEmpty':
      return !!fieldValue && !(Array.isArray(fieldValue) && fieldValue.length === 0);
    default:
      return true;
  }
}
