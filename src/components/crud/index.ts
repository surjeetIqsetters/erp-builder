/**
 * ============================================
 * ADVANCED CRUD SYSTEM - INDEX
 * ============================================
 * 
 * A comprehensive, reusable CRUD system for enterprise applications
 * 
 * Features:
 * - Dynamic form generation from schema
 * - Multiple field types (20+ types)
 * - Built-in validation
 * - Multiple form layouts (single, tabs, wizard, accordion)
 * - Advanced data table with sorting, filtering, pagination
 * - Inline editing support
 * - Bulk operations
 * - Row actions with confirmations
 * - Responsive design
 * - TypeScript support
 * 
 * Usage:
 * 
 * 1. Define your schema:
 * 
 * const leadSchema: CRUDSchema = {
 *   entityName: 'Lead',
 *   entityLabel: 'Lead',
 *   entityLabelPlural: 'Leads',
 *   apiEndpoint: '/api/leads',
 *   fields: [
 *     { name: 'name', label: 'Name', type: 'text', validation: [{ type: 'required' }] },
 *     { name: 'email', label: 'Email', type: 'email', validation: [{ type: 'required' }, { type: 'email' }] },
 *     { name: 'phone', label: 'Phone', type: 'tel' },
 *     { name: 'status', label: 'Status', type: 'select', options: [...] },
 *     { name: 'budget', label: 'Budget', type: 'currency' },
 *   ],
 *   table: {
 *     columns: [
 *       { field: 'name', label: 'Name', sortable: true },
 *       { field: 'email', label: 'Email' },
 *       { field: 'status', label: 'Status', type: 'status', statusConfig: {...} },
 *     ],
 *   },
 * };
 * 
 * 2. Use the CRUD Page:
 * 
 * <AdvancedCRUDPage
 *   schema={leadSchema}
 *   onFetch={fetchLeads}
 *   onCreate={createLead}
 *   onUpdate={updateLead}
 *   onDelete={deleteLead}
 * />
 * 
 * 3. Or use individual components:
 * 
 * <AdvancedCRUDForm schema={schema} mode="create" onSubmit={handleSubmit} />
 * <AdvancedCRUDTable schema={schema} onFetch={fetchData} />
 */

// Main components
export { AdvancedCRUDPage } from './AdvancedCRUDPage';
export { AdvancedCRUDForm, FormSkeleton } from './AdvancedCRUDForm';
export { AdvancedCRUDTable } from './AdvancedCRUDTable';

// Field components
export {
  DynamicField,
  FieldWrapper,
  TextField,
  TextareaField,
  NumberField,
  CurrencyField,
  PercentageField,
  SelectField,
  MultiSelectField,
  AutocompleteField,
  DateField,
  DateTimeField,
  CheckboxField,
  SwitchField,
  RadioGroupField,
  SliderField,
  RatingField,
  FileField,
  ImageField,
  ColorField,
  TagsField,
  ProgressField,
} from './fields';

// Hooks
export {
  useFormContext,
  useField,
  useAsyncOptions,
  useFieldVisibility,
  useConfirmOnDirty,
  FormProvider,
} from './hooks';

// Validation
export {
  validators,
  validateField,
  validateForm,
  isFormValid,
  hasFieldError,
  getFieldError,
  getFirstError,
  shouldDisplayField,
} from './validation';

// Types
export type {
  // Main types
  CRUDSchema,
  FieldDefinition,
  FieldGroup,
  FormStep,
  CRUDMode,
  ApiResponse,
  
  // Table types
  TableColumn,
  RowAction,
  BulkAction,
  FilterDefinition,
  TableState,
  
  // Form types
  FormState,
  FormFieldError,
  FormContextValue,
  
  // Field types
  FieldType,
  ValidationType,
  FieldLayout,
  FieldVisibility,
  
  // Option types
  SelectOption,
  AsyncOptionsConfig,
  
  // Validation types
  ValidationRule,
  ConditionalDisplay,
  ComputedValue,
} from './types';
