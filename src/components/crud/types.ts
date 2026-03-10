/**
 * ============================================
 * ADVANCED CRUD SYSTEM - TYPE DEFINITIONS
 * ============================================
 *
 * A comprehensive, reusable CRUD system for enterprise applications
 */

import React from "react";

// ============================================
// FIELD TYPES
// ============================================

export type FieldType =
  | "text"
  | "email"
  | "password"
  | "number"
  | "tel"
  | "url"
  | "textarea"
  | "richtext"
  | "select"
  | "multiselect"
  | "autocomplete"
  | "date"
  | "datetime"
  | "time"
  | "checkbox"
  | "switch"
  | "radio"
  | "file"
  | "image"
  | "color"
  | "range"
  | "rating"
  | "tags"
  | "json"
  | "currency"
  | "percentage"
  | "phone"
  | "mask"
  | "hidden";

export type ValidationType =
  | "required"
  | "email"
  | "minLength"
  | "maxLength"
  | "min"
  | "max"
  | "pattern"
  | "custom"
  | "unique";

export type FieldLayout = "full" | "half" | "third" | "quarter";

export type FieldVisibility = "always" | "create" | "edit" | "view";

export type ButtonVariant =
  | "default"
  | "destructive"
  | "outline"
  | "secondary"
  | "ghost"
  | "link";

export type SortDirection = "asc" | "desc";

export type CRUDMode = "create" | "edit" | "view" | "list";

// ============================================
// VALIDATION & OPTIONS
// ============================================

export interface ValidationRule {
  type: ValidationType;
  value?: unknown;
  message?: string;
  validate?: (
    value: unknown,
    formData: Record<string, unknown>,
  ) => boolean | string;
}

export interface SelectOption {
  value: string | number | boolean;
  label: string;
  disabled?: boolean;
  icon?: string;
  color?: string;
  description?: string;
}

export interface AsyncOptionsConfig {
  endpoint: string;
  valueField: string;
  labelField: string;
  searchField?: string;
  filterParams?: Record<string, string>;
  transformResponse?: (data: unknown) => SelectOption[];
}

export interface ConditionalDisplay {
  field: string;
  operator:
    | "equals"
    | "notEquals"
    | "contains"
    | "in"
    | "gt"
    | "lt"
    | "gte"
    | "lte"
    | "empty"
    | "notEmpty";
  value: unknown;
}

export interface ComputedValue {
  fields: string[];
  calculate: (values: Record<string, unknown>) => unknown;
}

// ============================================
// FIELD DEFINITIONS
// ============================================

export interface FieldDefinition {
  // Basic
  name: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  description?: string;
  helpText?: string;

  // Layout
  layout?: FieldLayout;
  order?: number;
  group?: string;
  hideLabel?: boolean;

  // Visibility
  visibility?: FieldVisibility[];
  conditionalDisplay?: ConditionalDisplay[];

  // Default & Value
  defaultValue?: unknown;
  computedValue?: ComputedValue;

  // Validation
  validation?: ValidationRule[];
  unique?: boolean;
  uniqueCheck?: {
    endpoint: string;
    excludeCurrent?: boolean;
  };

  // Type-specific
  options?: SelectOption[];
  asyncOptions?: AsyncOptionsConfig;
  min?: number;
  max?: number;
  step?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  mask?: string;
  accept?: string;
  multiple?: boolean;
  rows?: number;

  // Relationships
  relation?: {
    model: string;
    displayField: string;
    valueField?: string;
    endpoint?: string;
    createNew?: boolean;
    multi?: boolean;
  };

  // Formatting
  format?: {
    prefix?: string;
    suffix?: string;
    currency?: string;
    locale?: string;
    decimals?: number;
  };

  // UI Customization
  className?: string;
  inputClassName?: string;
  disabled?: boolean | ((formData: Record<string, unknown>) => boolean);
  readonly?: boolean;
  autoFocus?: boolean;

  // Events
  onChange?: (
    value: unknown,
    formData: Record<string, unknown>,
    setFieldValue: (field: string, value: unknown) => void,
  ) => void;
  onBlur?: (value: unknown) => void;

  // Transform
  transform?: {
    input?: (value: unknown) => unknown;
    output?: (value: unknown) => unknown;
  };
}

export interface FieldGroup {
  name: string;
  label: string;
  description?: string;
  icon?: string;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  fields: FieldDefinition[];
}

export interface FormStep {
  name: string;
  label: string;
  description?: string;
  icon?: string;
  groups: (FieldGroup | FieldDefinition)[];
  isValid?: (formData: Record<string, unknown>) => boolean | string;
}

// ============================================
// TABLE TYPES
// ============================================

export interface TableColumn {
  field: string;
  label: string;
  sortable?: boolean;
  width?: string;
  minWidth?: number;
  align?: "left" | "center" | "right";
  fixed?: "left" | "right";

  // Cell rendering
  render?: (value: unknown, row: Record<string, unknown>) => React.ReactNode;
  type?:
    | "text"
    | "number"
    | "date"
    | "datetime"
    | "currency"
    | "status"
    | "badge"
    | "avatar"
    | "image"
    | "boolean"
    | "progress"
    | "actions";

  // Type-specific config
  statusConfig?: Record<
    string,
    { label: string; color: string; icon?: string }
  >;
  badgeConfig?: Record<string, { label: string; variant: string }>;
  format?: {
    currency?: string;
    locale?: string;
    decimals?: number;
    dateFormat?: string;
  };

  // Inline editing
  editable?: boolean;
  editorType?: FieldType;
  editorOptions?: SelectOption[];

  // Visibility
  visible?: boolean;
  responsive?: ("sm" | "md" | "lg" | "xl")[];
}

export interface RowAction {
  name: string;
  label: string;
  icon?: React.ReactNode;
  color?: string;
  variant?: ButtonVariant;
  onClick: (row: Record<string, unknown>) => Promise<void> | void;
  show?: (row: Record<string, unknown>) => boolean;
  disabled?: (row: Record<string, unknown>) => boolean;
  confirm?: {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
  };
}

export interface BulkAction {
  name: string;
  label: string;
  icon?: React.ReactNode;
  onClick: (rows: Record<string, unknown>[]) => Promise<void> | void;
  show?: (rows: Record<string, unknown>[]) => boolean;
  confirm?: {
    title: string;
    message: string;
  };
}

export interface FilterDefinition {
  field: string;
  label: string;
  type:
    | "text"
    | "select"
    | "multiselect"
    | "date"
    | "daterange"
    | "number"
    | "numberrange"
    | "boolean";
  options?: SelectOption[];
  asyncOptions?: AsyncOptionsConfig;
  operator?:
    | "equals"
    | "contains"
    | "startsWith"
    | "endsWith"
    | "gt"
    | "lt"
    | "gte"
    | "lte"
    | "in"
    | "between";
  defaultValue?: unknown;
}

export interface TableConfig {
  columns: TableColumn[];
  defaultSort?: { field: string; direction: SortDirection };
  rowActions?: RowAction[];
  bulkActions?: BulkAction[];
  expandableRows?: boolean;
  selectableRows?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
}

export interface TableState {
  data: Record<string, unknown>[];
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  sorting: {
    field: string;
    direction: SortDirection;
  };
  filters: Record<string, unknown>;
  search: string;
  selectedRows: string[];
  expandedRows: string[];
}

// ============================================
// FORM TYPES
// ============================================

export interface FormFieldError {
  type: string;
  message: string;
}

export interface FormState {
  values: Record<string, unknown>;
  errors: Record<string, FormFieldError[]>;
  touched: Record<string, boolean>;
  dirty: boolean;
  isValid: boolean;
  isSubmitting: boolean;
  isDirty: boolean;
}

export interface FormContextValue extends FormState {
  schema: CRUDSchema;
  setFieldValue: (field: string, value: unknown) => void;
  setFieldTouched: (field: string, touched?: boolean) => void;
  setFieldError: (field: string, error: FormFieldError[] | null) => void;
  validateField: (field: string) => Promise<boolean>;
  validateForm: () => Promise<boolean>;
  resetForm: (values?: Record<string, unknown>) => void;
  submitForm: () => Promise<void>;
}

export interface FormConfig {
  layout?: "single" | "tabs" | "wizard" | "accordion";
  columns?: 1 | 2 | 3 | 4;
  stickyFooter?: boolean;
  showProgress?: boolean;
  confirmOnCancel?: boolean;
  confirmOnSubmit?: boolean;
  submitLabel?: string;
  cancelLabel?: string;
}

// ============================================
// API & RESPONSE TYPES
// ============================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
  meta?: {
    page?: number;
    pageSize?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface FetchParams {
  page: number;
  pageSize: number;
  search: string;
  filters: Record<string, unknown>;
  sorting: { field: string; direction: SortDirection };
}

// ============================================
// PERMISSIONS & HOOKS
// ============================================

export interface Permissions {
  canCreate?: boolean | (() => boolean);
  canRead?: boolean | (() => boolean);
  canUpdate?: boolean | (() => boolean);
  canDelete?: boolean | (() => boolean);
}

export interface CRUDHooks {
  beforeCreate?: (
    data: Record<string, unknown>,
  ) => Promise<Record<string, unknown>>;
  afterCreate?: (data: Record<string, unknown>) => Promise<void>;
  beforeUpdate?: (
    data: Record<string, unknown>,
    original: Record<string, unknown>,
  ) => Promise<Record<string, unknown>>;
  afterUpdate?: (
    data: Record<string, unknown>,
    original: Record<string, unknown>,
  ) => Promise<void>;
  beforeDelete?: (id: string) => Promise<boolean>;
  afterDelete?: (id: string) => Promise<void>;
  beforeFetch?: (params: FetchParams) => Promise<FetchParams>;
  afterFetch?: (response: ApiResponse) => Promise<void>;
}

// ============================================
// MAIN CRUD SCHEMA
// ============================================

export interface CRUDSchema {
  // Entity info
  entityName: string;
  entityLabel: string;
  entityLabelPlural: string;

  // API
  apiEndpoint: string;

  // Fields
  fields: FieldDefinition[];
  groups?: FieldGroup[];
  steps?: FormStep[];

  // Table configuration
  table?: TableConfig;

  // Search configuration
  search?: {
    fields: string[];
    placeholder?: string;
    debounceMs?: number;
  };

  // Filter configuration
  filters?: FilterDefinition[];

  // Form configuration
  form?: FormConfig;

  // Permissions
  permissions?: Permissions;

  // Hooks
  hooks?: CRUDHooks;
}

// ============================================
// TABLE-SPECIFIC SCHEMA (for AdvancedCRUDTable)
// ============================================

export interface TableCRUDSchema {
  entityLabel: string;
  entityLabelPlural: string;
  table?: TableConfig;
  search?: {
    fields?: string[];
    placeholder?: string;
    debounceMs?: number;
  };
  filters?: FilterDefinition[];
}

// ============================================
// CONTEXT & REDUCER TYPES
// ============================================

export interface CRUDAction {
  type:
    | "SET_MODE"
    | "SET_DATA"
    | "SET_LOADING"
    | "SET_ERROR"
    | "SET_FIELD"
    | "SET_FIELDS"
    | "SET_PAGINATION"
    | "SET_SORTING"
    | "SET_FILTERS"
    | "SET_SEARCH"
    | "SET_SELECTED_ROWS"
    | "RESET";
  payload?: unknown;
}

export interface CRUDContextValue {
  schema: CRUDSchema;
  mode: CRUDMode;
  state: TableState;
  formState: FormState;

  // Table actions
  fetchData: (params?: Partial<FetchParams>) => Promise<void>;
  setSorting: (field: string, direction: SortDirection) => void;
  setFilters: (filters: Record<string, unknown>) => void;
  setSearch: (search: string) => void;
  setSelectedRows: (rows: string[]) => void;
  toggleRowSelection: (id: string) => void;
  toggleAllRows: () => void;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  refresh: () => Promise<void>;

  // Form actions
  setFieldValue: (field: string, value: unknown) => void;
  setFieldTouched: (field: string, touched?: boolean) => void;
  validateForm: () => Promise<boolean>;
  submitForm: (mode: "create" | "edit") => Promise<void>;
  resetForm: (values?: Record<string, unknown>) => void;

  // CRUD actions
  create: (data: Record<string, unknown>) => Promise<ApiResponse>;
  update: (id: string, data: Record<string, unknown>) => Promise<ApiResponse>;
  delete: (id: string) => Promise<ApiResponse>;
  bulkDelete: (ids: string[]) => Promise<ApiResponse>;

  // Permissions
  can: (action: "create" | "read" | "update" | "delete") => boolean;
}

// ============================================
// UTILITY TYPES
// ============================================

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type OmitByType<T, U> = {
  [P in keyof T as T[P] extends U ? never : P]: T[P];
};

export type RequireAtLeastOne<T, Keys extends keyof T = keyof T> = Pick<
  T,
  Exclude<keyof T, Keys>
> &
  {
    [K in Keys]-?: Required<Pick<T, K>> & Partial<Pick<T, Exclude<Keys, K>>>;
  }[Keys];

export type Nullable<T> = T | null;

export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

// ============================================
// EXPORTS
// ============================================
