/**
 * ============================================
 * ADVANCED CRUD SYSTEM - FORM HOOKS
 * ============================================
 */

import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { 
  CRUDSchema, 
  FieldDefinition, 
  FormState, 
  FormFieldError,
  FormContextValue,
  CRUDMode,
} from './types';
import { validateField, validateForm, isFormValid, shouldDisplayField } from './validation';

// ============================================
// FORM CONTEXT
// ============================================

const FormContext = createContext<FormContextValue | null>(null);

export function useFormContext(): FormContextValue {
  const context = useContext(FormContext);
  if (!context) {
    throw new Error('useFormContext must be used within a FormProvider');
  }
  return context;
}

// ============================================
// FORM PROVIDER
// ============================================

interface FormProviderProps {
  schema: CRUDSchema;
  initialValues?: Record<string, unknown>;
  mode?: CRUDMode;
  onSubmit?: (values: Record<string, unknown>) => Promise<void>;
  onChange?: (values: Record<string, unknown>) => void;
  children: React.ReactNode;
}

export function FormProvider({
  schema,
  initialValues = {},
  mode = 'create',
  onSubmit,
  onChange,
  children,
}: FormProviderProps) {
  // Get default values from schema
  const defaultValues = useMemo(() => {
    const defaults: Record<string, unknown> = {};
    const allFields = getAllFields(schema);
    
    for (const field of allFields) {
      if (field.defaultValue !== undefined) {
        defaults[field.name] = field.defaultValue;
      }
    }
    
    return { ...defaults, ...initialValues };
  }, [schema, initialValues]);

  const [state, setState] = useState<FormState>({
    values: defaultValues,
    errors: {},
    touched: {},
    dirty: false,
    isValid: true,
    isSubmitting: false,
    isDirty: false,
  });

  // Notify on change
  useEffect(() => {
    if (onChange) {
      onChange(state.values);
    }
  }, [state.values, onChange]);

  // Set field value
  const setFieldValue = useCallback((field: string, value: unknown) => {
    setState(prev => {
      const newValues = { ...prev.values, [field]: value };
      
      // Check for computed values that depend on this field
      const allFields = getAllFields(schema);
      for (const f of allFields) {
        if (f.computedValue && f.computedValue.fields.includes(field)) {
          newValues[f.name] = f.computedValue.calculate(newValues);
        }
      }

      return {
        ...prev,
        values: newValues,
        dirty: true,
        isDirty: true,
      };
    });
  }, [schema]);

  // Set field touched
  const setFieldTouched = useCallback((field: string, touched = true) => {
    setState(prev => ({
      ...prev,
      touched: { ...prev.touched, [field]: touched },
    }));
  }, []);

  // Set field error
  const setFieldError = useCallback((field: string, error: FormFieldError[] | null) => {
    setState(prev => {
      const newErrors = { ...prev.errors };
      if (error && error.length > 0) {
        newErrors[field] = error;
      } else {
        delete newErrors[field];
      }
      return {
        ...prev,
        errors: newErrors,
        isValid: isFormValid(newErrors),
      };
    });
  }, []);

  // Validate single field
  const validateFieldAsync = useCallback(async (field: string): Promise<boolean> => {
    const allFields = getAllFields(schema);
    const fieldDef = allFields.find(f => f.name === field);
    if (!fieldDef) return true;

    const errors = await validateField(state.values[field], fieldDef, state.values, state.values);
    setFieldError(field, errors.length > 0 ? errors : null);
    return errors.length === 0;
  }, [schema, state.values, setFieldError]);

  // Validate entire form
  const validateFormAsync = useCallback(async (): Promise<boolean> => {
    const allFields = getAllFields(schema);
    const errors = await validateForm(state.values, allFields);
    
    setState(prev => ({
      ...prev,
      errors,
      isValid: isFormValid(errors),
      touched: Object.fromEntries(allFields.map(f => [f.name, true])),
    }));
    
    return isFormValid(errors);
  }, [schema, state.values]);

  // Reset form
  const resetForm = useCallback((values?: Record<string, unknown>) => {
    setState({
      values: values || defaultValues,
      errors: {},
      touched: {},
      dirty: false,
      isValid: true,
      isSubmitting: false,
      isDirty: false,
    });
  }, [defaultValues]);

  // Submit form
  const submitForm = useCallback(async () => {
    const isValid = await validateFormAsync();
    
    if (!isValid) {
      return;
    }

    if (!onSubmit) {
      return;
    }

    setState(prev => ({ ...prev, isSubmitting: true }));

    try {
      // Transform values before submission
      const transformedValues = transformValues(state.values, getAllFields(schema));
      await onSubmit(transformedValues);
    } catch (error) {
      console.error('Form submission error:', error);
      throw error;
    } finally {
      setState(prev => ({ ...prev, isSubmitting: false }));
    }
  }, [validateFormAsync, onSubmit, state.values]);

  // Context value
  const contextValue = useMemo<FormContextValue>(() => ({
    schema,
    ...state,
    setFieldValue,
    setFieldTouched,
    setFieldError,
    validateField: validateFieldAsync,
    validateForm: validateFormAsync,
    resetForm,
    submitForm,
  }), [
    schema,
    state,
    setFieldValue,
    setFieldTouched,
    setFieldError,
    validateFieldAsync,
    validateFormAsync,
    resetForm,
    submitForm,
  ]);

  return (
    <FormContext.Provider value={contextValue}>
      {children}
    </FormContext.Provider>
  );
}

// ============================================
// FIELD HOOK
// ============================================

export function useField(name: string): {
  value: unknown;
  error: string | null;
  touched: boolean;
  disabled: boolean;
  onChange: (value: unknown) => void;
  onBlur: () => void;
  fieldDef: FieldDefinition | undefined;
} {
  const { schema, values, errors, touched, setFieldValue, setFieldTouched } = useFormContext();
  
  const allFields = getAllFields(schema);
  const fieldDef = allFields.find(f => f.name === name);
  
  const value = values[name];
  const error = errors[name]?.[0]?.message || null;
  const isTouched = touched[name] || false;
  
  const isDisabled = useMemo(() => {
    if (!fieldDef?.disabled) return false;
    if (typeof fieldDef.disabled === 'function') {
      return fieldDef.disabled(values);
    }
    return fieldDef.disabled;
  }, [fieldDef, values]);

  const handleChange = useCallback((newValue: unknown) => {
    // Apply transform if defined
    let transformedValue = newValue;
    if (fieldDef?.transform?.input) {
      transformedValue = fieldDef.transform.input(newValue);
    }
    
    setFieldValue(name, transformedValue);
    
    // Call field onChange handler
    if (fieldDef?.onChange) {
      fieldDef.onChange(transformedValue, values, setFieldValue);
    }
  }, [name, fieldDef, setFieldValue, values]);

  const handleBlur = useCallback(() => {
    setFieldTouched(name, true);
    if (fieldDef?.onBlur) {
      fieldDef.onBlur(value);
    }
  }, [name, fieldDef, setFieldTouched, value]);

  return {
    value,
    error,
    touched: isTouched,
    disabled: isDisabled,
    onChange: handleChange,
    onBlur: handleBlur,
    fieldDef,
  };
}

// ============================================
// OPTIONS HOOK FOR ASYNC OPTIONS
// ============================================

export function useAsyncOptions(config: { endpoint: string; searchField?: string } | undefined) {
  const [options, setOptions] = useState<{ value: string | number; label: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const fetchOptions = useCallback(async (searchTerm?: string) => {
    if (!config) return;
    
    setLoading(true);
    try {
      const url = new URL(config.endpoint, window.location.origin);
      if (searchTerm && config.searchField) {
        url.searchParams.set(config.searchField, searchTerm);
      }
      
      const response = await fetch(url.toString());
      const data = await response.json();
      setOptions(data.data || data || []);
    } catch (error) {
      console.error('Failed to fetch options:', error);
      setOptions([]);
    } finally {
      setLoading(false);
    }
  }, [config]);

  useEffect(() => {
    fetchOptions();
  }, [fetchOptions]);

  const handleSearch = useCallback((term: string) => {
    setSearch(term);
    fetchOptions(term);
  }, [fetchOptions]);

  return { options, loading, search, handleSearch, refetch: fetchOptions };
}

// ============================================
// CONDITIONAL DISPLAY HOOK
// ============================================

export function useFieldVisibility(field: FieldDefinition): boolean {
  const { values } = useFormContext();
  return shouldDisplayField(field, values);
}

// ============================================
// FORM DIRTY CHECK HOOK
// ============================================

export function useConfirmOnDirty(isDirty: boolean, message = 'You have unsaved changes. Are you sure you want to leave?') {
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = message;
        return message;
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, message]);
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function getAllFields(schema: CRUDSchema): FieldDefinition[] {
  const fields: FieldDefinition[] = [...schema.fields];
  
  if (schema.groups) {
    for (const group of schema.groups) {
      fields.push(...group.fields);
    }
  }
  
  if (schema.steps) {
    for (const step of schema.steps) {
      for (const item of step.groups) {
        if ('fields' in item) {
          fields.push(...item.fields);
        } else {
          fields.push(item);
        }
      }
    }
  }
  
  return fields;
}

function transformValues(values: Record<string, unknown>, fields: FieldDefinition[]): Record<string, unknown> {
  const transformed: Record<string, unknown> = {};
  
  for (const [key, value] of Object.entries(values)) {
    const fieldDef = fields.find(f => f.name === key);
    
    if (fieldDef?.transform?.output) {
      transformed[key] = fieldDef.transform.output(value);
    } else {
      transformed[key] = value;
    }
  }
  
  return transformed;
}
