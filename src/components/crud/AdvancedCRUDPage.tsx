/**
 * ============================================
 * ADVANCED CRUD PAGE TEMPLATE
 * ============================================
 * 
 * A complete CRUD page with table, form dialog, and all features
 */

'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { AdvancedCRUDForm, FormSkeleton } from './AdvancedCRUDForm';
import { AdvancedCRUDTable } from './AdvancedCRUDTable';
import { CRUDSchema, CRUDMode, ApiResponse } from './types';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';

// ============================================
// CRUD PAGE PROPS
// ============================================

interface AdvancedCRUDPageProps {
  schema: CRUDSchema;
  
  // Data fetching
  onFetch?: (params: {
    page: number;
    pageSize: number;
    search: string;
    filters: Record<string, unknown>;
    sorting: { field: string; direction: 'asc' | 'desc' };
  }) => Promise<ApiResponse<Record<string, unknown>[]>>;
  
  // CRUD operations
  onCreate?: (data: Record<string, unknown>) => Promise<ApiResponse>;
  onRead?: (id: string) => Promise<ApiResponse<Record<string, unknown>>>;
  onUpdate?: (id: string, data: Record<string, unknown>) => Promise<ApiResponse>;
  onDelete?: (id: string) => Promise<ApiResponse>;
  onBulkDelete?: (ids: string[]) => Promise<ApiResponse>;
  
  // Custom actions
  onExport?: (format: 'csv' | 'excel' | 'pdf') => Promise<void>;
  onImport?: (file: File) => Promise<void>;
  
  // UI customization
  formMode?: 'dialog' | 'sheet' | 'page';
  formPosition?: 'right' | 'bottom' | 'center';
  showViewButton?: boolean;
  showEditButton?: boolean;
  showDeleteButton?: boolean;
  showDuplicateButton?: boolean;
  confirmDelete?: boolean;
  defaultPageSize?: number;
  className?: string;
  
  // Additional components
  customActions?: React.ReactNode;
  filters?: React.ReactNode;
  headerContent?: React.ReactNode;
  emptyState?: React.ReactNode;
}

// ============================================
// MAIN CRUD PAGE COMPONENT
// ============================================

export function AdvancedCRUDPage({
  schema,
  onFetch,
  onCreate,
  onRead,
  onUpdate,
  onDelete,
  onBulkDelete,
  onExport,
  onImport,
  formMode = 'dialog',
  formPosition = 'right',
  showViewButton = true,
  showEditButton = true,
  showDeleteButton = true,
  showDuplicateButton = false,
  confirmDelete = true,
  defaultPageSize,
  className,
  customActions,
  filters,
  headerContent,
  emptyState,
}: AdvancedCRUDPageProps) {
  // State
  const [mode, setMode] = useState<CRUDMode>('list');
  const [selectedItem, setSelectedItem] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Auto-hide messages
  useEffect(() => {
    if (error || success) {
      const timer = setTimeout(() => {
        setError(null);
        setSuccess(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error, success]);

  // Handlers
  const handleCreate = useCallback(() => {
    setSelectedItem(null);
    setMode('create');
  }, []);

  const handleEdit = useCallback(async (row: Record<string, unknown>) => {
    setLoading(true);
    try {
      if (onRead) {
        const response = await onRead(String(row.id));
        if (response.success && response.data) {
          setSelectedItem(response.data);
          setMode('edit');
        } else {
          setError(response.error?.message || 'Failed to load item');
        }
      } else {
        setSelectedItem(row);
        setMode('edit');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [onRead]);

  const handleView = useCallback(async (row: Record<string, unknown>) => {
    setLoading(true);
    try {
      if (onRead) {
        const response = await onRead(String(row.id));
        if (response.success && response.data) {
          setSelectedItem(response.data);
          setMode('view');
        } else {
          setError(response.error?.message || 'Failed to load item');
        }
      } else {
        setSelectedItem(row);
        setMode('view');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [onRead]);

  const handleDelete = useCallback(async (row: Record<string, unknown>) => {
    if (!onDelete) return;

    try {
      const response = await onDelete(String(row.id));
      if (response.success) {
        setSuccess(`${schema.entityLabel} deleted successfully`);
        setRefreshKey(prev => prev + 1);
      } else {
        setError(response.error?.message || 'Failed to delete');
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }, [onDelete, schema.entityLabel]);

  const handleBulkDelete = useCallback(async (rows: Record<string, unknown>[]) => {
    if (!onBulkDelete) return;

    try {
      const ids = rows.map(r => String(r.id));
      const response = await onBulkDelete(ids);
      if (response.success) {
        setSuccess(`${rows.length} ${schema.entityLabelPlural} deleted successfully`);
        setRefreshKey(prev => prev + 1);
      } else {
        setError(response.error?.message || 'Failed to delete');
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }, [onBulkDelete, schema.entityLabelPlural]);

  const handleDuplicate = useCallback(async (row: Record<string, unknown>) => {
    setSelectedItem({ ...row, id: undefined });
    setMode('create');
  }, []);

  const handleFormSubmit = useCallback(async (data: Record<string, unknown>) => {
    try {
      let response: ApiResponse;
      
      if (mode === 'create') {
        if (!onCreate) throw new Error('Create handler not provided');
        response = await onCreate(data);
      } else if (mode === 'edit') {
        if (!onUpdate) throw new Error('Update handler not provided');
        response = await onUpdate(String(selectedItem?.id), data);
      } else {
        return;
      }

      if (response.success) {
        setSuccess(
          mode === 'create'
            ? `${schema.entityLabel} created successfully`
            : `${schema.entityLabel} updated successfully`
        );
        setMode('list');
        setSelectedItem(null);
        setRefreshKey(prev => prev + 1);
      } else {
        setError(response.error?.message || 'Operation failed');
        throw new Error(response.error?.message);
      }
    } catch (err) {
      setError((err as Error).message);
      throw err;
    }
  }, [mode, onCreate, onUpdate, selectedItem, schema.entityLabel]);

  const handleClose = useCallback(() => {
    setMode('list');
    setSelectedItem(null);
    setError(null);
  }, []);

  // Build row actions
  const rowActions = [];
  if (showViewButton) {
    rowActions.push({
      name: 'view',
      label: 'View',
      icon: '👁️',
      onClick: handleView,
    });
  }
  if (showEditButton) {
    rowActions.push({
      name: 'edit',
      label: 'Edit',
      icon: '✏️',
      onClick: handleEdit,
    });
  }
  if (showDuplicateButton) {
    rowActions.push({
      name: 'duplicate',
      label: 'Duplicate',
      icon: '📋',
      onClick: handleDuplicate,
    });
  }
  if (showDeleteButton) {
    rowActions.push({
      name: 'delete',
      label: 'Delete',
      icon: '🗑️',
      variant: 'destructive' as const,
      onClick: handleDelete,
      confirm: confirmDelete ? {
        title: `Delete ${schema.entityLabel}`,
        message: `Are you sure you want to delete this ${schema.entityLabel.toLowerCase()}? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
      } : undefined,
    });
  }

  // Build bulk actions
  const bulkActions = [];
  if (onBulkDelete) {
    bulkActions.push({
      name: 'delete',
      label: 'Delete Selected',
      icon: <Trash2 className="h-4 w-4" />,
      onClick: handleBulkDelete,
      confirm: {
        title: 'Delete Selected Items',
        message: 'Are you sure you want to delete the selected items? This action cannot be undone.',
      },
    });
  }

  // Update schema with actions
  const enhancedSchema: CRUDSchema = {
    ...schema,
    table: {
      ...schema.table,
      rowActions: [...(schema.table?.rowActions || []), ...rowActions].slice(0, 4),
      bulkActions: [...(schema.table?.bulkActions || []), ...bulkActions],
      pageSize: defaultPageSize || schema.table?.pageSize,
    },
  };

  // Render form
  const renderForm = () => {
    if (formMode === 'sheet') {
      return (
        <Sheet open={mode !== 'list'} onOpenChange={(open) => !open && handleClose()}>
          <SheetContent 
            side={formPosition === 'right' ? 'right' : formPosition === 'bottom' ? 'bottom' : 'right'}
            className={cn(
              'w-full sm:max-w-2xl overflow-y-auto',
              formPosition === 'bottom' && 'h-[80vh]'
            )}
          >
            <SheetHeader>
              <SheetTitle>
                {mode === 'create' ? `New ${schema.entityLabel}` : 
                 mode === 'edit' ? `Edit ${schema.entityLabel}` : 
                 schema.entityLabel}
              </SheetTitle>
              <SheetDescription>
                {mode === 'create' ? `Create a new ${schema.entityLabel.toLowerCase()}` :
                 mode === 'edit' ? `Update the ${schema.entityLabel.toLowerCase()} details` :
                 `View ${schema.entityLabel.toLowerCase()} details`}
              </SheetDescription>
            </SheetHeader>
            <div className="mt-6">
              {loading ? (
                <FormSkeleton columns={2} rows={4} />
              ) : (
                <AdvancedCRUDForm
                  schema={enhancedSchema}
                  initialValues={selectedItem || {}}
                  mode={mode === 'list' ? 'create' : mode}
                  onSubmit={handleFormSubmit}
                  onCancel={handleClose}
                  showHeader={false}
                />
              )}
            </div>
          </SheetContent>
        </Sheet>
      );
    }

    return (
      <Dialog open={mode !== 'list'} onOpenChange={(open) => !open && handleClose()}>
        <DialogContent className={cn(
          'max-w-2xl max-h-[90vh] overflow-y-auto',
          formPosition === 'center' && 'top-1/2 -translate-y-1/2'
        )}>
          <DialogHeader>
            <DialogTitle>
              {mode === 'create' ? `New ${schema.entityLabel}` : 
               mode === 'edit' ? `Edit ${schema.entityLabel}` : 
               schema.entityLabel}
            </DialogTitle>
            <DialogDescription>
              {mode === 'create' ? `Create a new ${schema.entityLabel.toLowerCase()}` :
               mode === 'edit' ? `Update the ${schema.entityLabel.toLowerCase()} details` :
               `View ${schema.entityLabel.toLowerCase()} details`}
            </DialogDescription>
          </DialogHeader>
          {loading ? (
            <FormSkeleton columns={2} rows={4} />
          ) : (
            <AdvancedCRUDForm
              schema={enhancedSchema}
              initialValues={selectedItem || {}}
              mode={mode === 'list' ? 'create' : mode}
              onSubmit={handleFormSubmit}
              onCancel={handleClose}
              showHeader={false}
            />
          )}
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <div className={cn('space-y-6', className)}>
      {/* Alerts */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {success && (
        <Alert className="border-green-500 text-green-700 bg-green-50">
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {/* Header Content */}
      {headerContent}

      {/* Table */}
      <AdvancedCRUDTable
        key={refreshKey}
        schema={enhancedSchema}
        onFetch={onFetch}
        onCreate={handleCreate}
        onEdit={handleEdit}
        onView={handleView}
        onDelete={showDeleteButton ? handleDelete : undefined}
      />

      {/* Form Modal/Sheet */}
      {renderForm()}
    </div>
  );
}

// ============================================
// EXPORTS
// ============================================

export { AdvancedCRUDForm } from './AdvancedCRUDForm';
export { AdvancedCRUDTable } from './AdvancedCRUDTable';
export { DynamicField, FieldWrapper } from './fields';
export { useFormContext, useField, FormProvider } from './hooks';
export { validateField, validateForm } from './validation';
export type { 
  CRUDSchema, 
  FieldDefinition, 
  FieldGroup, 
  FormStep,
  TableColumn,
  RowAction,
  BulkAction,
  FilterDefinition,
  SelectOption,
  CRUDMode,
  ApiResponse,
} from './types';
