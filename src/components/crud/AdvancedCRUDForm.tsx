/**
 * ============================================
 * ADVANCED CRUD FORM COMPONENT
 * ============================================
 */

'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { FormProvider, useFormContext, useConfirmOnDirty } from './hooks';
import { DynamicField } from './fields';
import { CRUDSchema, FieldDefinition, FieldGroup, FormStep, CRUDMode } from './types';
import { 
  AlertCircle, ChevronLeft, ChevronRight, Save, X, ChevronDown,
  CheckCircle, Loader2
} from 'lucide-react';

// ============================================
// FORM HEADER
// ============================================

interface FormHeaderProps {
  title: string;
  description?: string;
  mode: CRUDMode;
  entityLabel: string;
}

function FormHeader({ title, description, mode, entityLabel }: FormHeaderProps) {
  const modeColors = {
    create: 'bg-green-500',
    edit: 'bg-blue-500',
    view: 'bg-gray-500',
    list: 'bg-purple-500',
  };

  const modeLabels = {
    create: 'New',
    edit: 'Edit',
    view: 'View',
    list: 'List',
  };

  return (
    <div className="flex items-center justify-between">
      <div>
        <div className="flex items-center gap-2">
          <Badge className={modeColors[mode]}>
            {modeLabels[mode]} {entityLabel}
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        </div>
        {description && (
          <p className="text-muted-foreground mt-1">{description}</p>
        )}
      </div>
    </div>
  );
}

// ============================================
// FIELD GROUP COMPONENT
// ============================================

interface FieldGroupComponentProps {
  group: FieldGroup;
  columns?: number;
}

function FieldGroupComponent({ group, columns = 2 }: FieldGroupComponentProps) {
  const [isOpen, setIsOpen] = useState(!group.defaultCollapsed);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">{group.label}</CardTitle>
                {group.description && (
                  <CardDescription>{group.description}</CardDescription>
                )}
              </div>
              <ChevronDown className={cn(
                'h-5 w-5 transition-transform',
                isOpen && 'transform rotate-180'
              )} />
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="pt-4">
            <div className={cn(
              'grid gap-4',
              columns === 1 && 'grid-cols-1',
              columns === 2 && 'grid-cols-1 md:grid-cols-2',
              columns === 3 && 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
              columns === 4 && 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
            )}>
              {group.fields.map((field) => (
                <FieldRenderer key={field.name} field={field} columns={columns} />
              ))}
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

// ============================================
// FIELD RENDERER
// ============================================

interface FieldRendererProps {
  field: FieldDefinition;
  columns?: number;
}

function FieldRenderer({ field, columns = 2 }: FieldRendererProps) {
  const { values } = useFormContext();
  
  // Calculate layout width - must be before any conditional returns
  const layoutWidth = useMemo(() => {
    if (field.layout === 'full' || columns === 1) return 'col-span-full';
    if (field.layout === 'half') return 'col-span-1 md:col-span-1';
    if (field.layout === 'third') return 'col-span-1';
    if (field.layout === 'quarter') return 'col-span-1';
    return undefined;
  }, [field.layout, columns]);
  
  // Check conditional display
  if (field.conditionalDisplay && field.conditionalDisplay.length > 0) {
    const shouldShow = field.conditionalDisplay.every(condition => {
      const fieldValue = values[condition.field];
      switch (condition.operator) {
        case 'equals':
          return fieldValue === condition.value;
        case 'notEquals':
          return fieldValue !== condition.value;
        case 'contains':
          return Array.isArray(fieldValue) 
            ? fieldValue.includes(condition.value)
            : String(fieldValue || '').includes(String(condition.value));
        case 'empty':
          return !fieldValue || (Array.isArray(fieldValue) && fieldValue.length === 0);
        case 'notEmpty':
          return !!fieldValue && !(Array.isArray(fieldValue) && fieldValue.length === 0);
        default:
          return true;
      }
    });
    
    if (!shouldShow) return null;
  }

  return (
    <div className={layoutWidth}>
      <DynamicField field={field} />
    </div>
  );
}

// ============================================
// SINGLE FORM LAYOUT
// ============================================

interface SingleFormLayoutProps {
  schema: CRUDSchema;
  columns?: number;
}

function SingleFormLayout({ schema, columns = 2 }: SingleFormLayoutProps) {
  // If groups are defined, use group layout
  if (schema.groups && schema.groups.length > 0) {
    return (
      <div className="space-y-4">
        {schema.groups.map((group) => (
          <FieldGroupComponent key={group.name} group={group} columns={columns} />
        ))}
        {/* Render fields not in groups */}
        {schema.fields.filter(f => !schema.groups?.some(g => g.fields.some(gf => gf.name === f.name)))
          .map((field) => (
            <FieldRenderer key={field.name} field={field} columns={columns} />
          ))}
      </div>
    );
  }

  // Otherwise, render fields directly
  return (
    <Card>
      <CardContent className="pt-6">
        <div className={cn(
          'grid gap-4',
          columns === 1 && 'grid-cols-1',
          columns === 2 && 'grid-cols-1 md:grid-cols-2',
          columns === 3 && 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
          columns === 4 && 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
        )}>
          {schema.fields
            .sort((a, b) => (a.order || 0) - (b.order || 0))
            .map((field) => (
              <FieldRenderer key={field.name} field={field} columns={columns} />
            ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================
// TABS FORM LAYOUT
// ============================================

interface TabsFormLayoutProps {
  schema: CRUDSchema;
}

function TabsFormLayout({ schema }: TabsFormLayoutProps) {
  const groups = schema.groups || [];
  const ungroupedFields = schema.fields.filter(
    f => !groups.some(g => g.fields.some(gf => gf.name === f.name))
  );

  return (
    <Tabs defaultValue={groups[0]?.name || 'general'} className="space-y-4">
      <TabsList className="w-full justify-start">
        {groups.map((group) => (
          <TabsTrigger key={group.name} value={group.name}>
            {group.label}
          </TabsTrigger>
        ))}
        {ungroupedFields.length > 0 && (
          <TabsTrigger value="general">General</TabsTrigger>
        )}
      </TabsList>

      {groups.map((group) => (
        <TabsContent key={group.name} value={group.name}>
          <Card>
            <CardHeader>
              <CardTitle>{group.label}</CardTitle>
              {group.description && (
                <CardDescription>{group.description}</CardDescription>
              )}
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {group.fields.map((field) => (
                  <FieldRenderer key={field.name} field={field} />
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      ))}

      {ungroupedFields.length > 0 && (
        <TabsContent value="general">
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ungroupedFields.map((field) => (
                  <FieldRenderer key={field.name} field={field} />
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      )}
    </Tabs>
  );
}

// ============================================
// WIZARD FORM LAYOUT
// ============================================

interface WizardFormLayoutProps {
  schema: CRUDSchema;
}

function WizardFormLayout({ schema }: WizardFormLayoutProps) {
  const { values, errors, isValid } = useFormContext();
  const [currentStep, setCurrentStep] = useState(0);
  const steps = schema.steps || [];

  const currentStepData = steps[currentStep];
  const progress = ((currentStep + 1) / steps.length) * 100;

  const canProceed = useMemo(() => {
    if (!currentStepData?.isValid) return true;
    const result = currentStepData.isValid(values);
    return result === true;
  }, [currentStepData, values]);

  const handleNext = useCallback(() => {
    if (currentStep < steps.length - 1 && canProceed) {
      setCurrentStep(prev => prev + 1);
    }
  }, [currentStep, steps.length, canProceed]);

  const handlePrev = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  }, [currentStep]);

  const renderStepFields = (step: FormStep) => {
    return step.groups.map((item, idx) => {
      if ('fields' in item) {
        return (
          <FieldGroupComponent 
            key={`group-${idx}`} 
            group={item as FieldGroup} 
          />
        );
      } else {
        return (
          <FieldRenderer 
            key={(item as FieldDefinition).name} 
            field={item as FieldDefinition} 
          />
        );
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Progress */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span>Step {currentStep + 1} of {steps.length}</span>
          <span>{Math.round(progress)}% Complete</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* Step Indicators */}
      <div className="flex items-center justify-between">
        {steps.map((step, idx) => (
          <div
            key={step.name}
            className={cn(
              'flex items-center gap-2 cursor-pointer',
              idx <= currentStep ? 'text-primary' : 'text-muted-foreground'
            )}
            onClick={() => idx < currentStep && setCurrentStep(idx)}
          >
            <div className={cn(
              'w-8 h-8 rounded-full flex items-center justify-center border-2',
              idx < currentStep && 'bg-primary border-primary text-primary-foreground',
              idx === currentStep && 'border-primary bg-background',
              idx > currentStep && 'border-muted-foreground/30'
            )}>
              {idx < currentStep ? (
                <CheckCircle className="h-5 w-5" />
              ) : (
                <span>{idx + 1}</span>
              )}
            </div>
            <span className="hidden md:inline text-sm font-medium">
              {step.label}
            </span>
          </div>
        ))}
      </div>

      {/* Current Step Content */}
      <Card>
        <CardHeader>
          <CardTitle>{currentStepData?.label}</CardTitle>
          {currentStepData?.description && (
            <CardDescription>{currentStepData.description}</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentStepData && renderStepFields(currentStepData)}
          </div>
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={handlePrev}
          disabled={currentStep === 0}
        >
          <ChevronLeft className="mr-2 h-4 w-4" />
          Previous
        </Button>
        {currentStep < steps.length - 1 ? (
          <Button
            type="button"
            onClick={handleNext}
            disabled={!canProceed}
          >
            Next
            <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}

// ============================================
// ACCORDION FORM LAYOUT
// ============================================

interface AccordionFormLayoutProps {
  schema: CRUDSchema;
}

function AccordionFormLayout({ schema }: AccordionFormLayoutProps) {
  const [openSections, setOpenSections] = useState<string[]>([]);
  const groups = schema.groups || [];

  const toggleSection = (name: string) => {
    setOpenSections(prev => 
      prev.includes(name) 
        ? prev.filter(n => n !== name)
        : [...prev, name]
    );
  };

  return (
    <div className="space-y-2">
      {groups.map((group) => (
        <Card key={group.name}>
          <CardHeader
            className="cursor-pointer hover:bg-muted/50"
            onClick={() => toggleSection(group.name)}
          >
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{group.label}</CardTitle>
              <ChevronDown className={cn(
                'h-5 w-5 transition-transform',
                openSections.includes(group.name) && 'transform rotate-180'
              )} />
            </div>
          </CardHeader>
          {openSections.includes(group.name) && (
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {group.fields.map((field) => (
                  <FieldRenderer key={field.name} field={field} />
                ))}
              </div>
            </CardContent>
          )}
        </Card>
      ))}
    </div>
  );
}

// ============================================
// FORM FOOTER
// ============================================

interface FormFooterProps {
  mode: CRUDMode;
  isSubmitting: boolean;
  isDirty: boolean;
  isValid: boolean;
  submitLabel?: string;
  cancelLabel?: string;
  onCancel: () => void;
  onReset?: () => void;
  sticky?: boolean;
}

function FormFooter({
  mode,
  isSubmitting,
  isDirty,
  isValid,
  submitLabel,
  cancelLabel,
  onCancel,
  onReset,
  sticky,
}: FormFooterProps) {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const handleCancel = () => {
    if (isDirty) {
      setShowConfirmDialog(true);
    } else {
      onCancel();
    }
  };

  const confirmCancel = () => {
    setShowConfirmDialog(false);
    onCancel();
  };

  const defaultSubmitLabel = mode === 'create' ? 'Create' : mode === 'edit' ? 'Save Changes' : 'Save';
  const defaultCancelLabel = 'Cancel';

  return (
    <>
      <div className={cn(
        'flex items-center justify-between gap-4 pt-4',
        sticky && 'sticky bottom-0 bg-background border-t py-4 px-6 -mx-6'
      )}>
        <div className="flex items-center gap-2">
          {isDirty && (
            <Badge variant="outline" className="text-yellow-600 border-yellow-600">
              Unsaved Changes
            </Badge>
          )}
          {onReset && (
            <Button
              type="button"
              variant="ghost"
              onClick={onReset}
              disabled={!isDirty || isSubmitting}
            >
              Reset
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isSubmitting}
          >
            <X className="mr-2 h-4 w-4" />
            {cancelLabel || defaultCancelLabel}
          </Button>
          {mode !== 'view' && (
            <Button
              type="submit"
              disabled={isSubmitting || !isValid}
            >
              {isSubmitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              {submitLabel || defaultSubmitLabel}
            </Button>
          )}
        </div>
      </div>

      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard Changes?</DialogTitle>
            <DialogDescription>
              You have unsaved changes. Are you sure you want to discard them?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
              Keep Editing
            </Button>
            <Button variant="destructive" onClick={confirmCancel}>
              Discard Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ============================================
// MAIN FORM COMPONENT
// ============================================

interface AdvancedCRUDFormProps {
  schema: CRUDSchema;
  initialValues?: Record<string, unknown>;
  mode?: CRUDMode;
  onSubmit?: (values: Record<string, unknown>) => Promise<void>;
  onCancel?: () => void;
  onReset?: () => void;
  onChange?: (values: Record<string, unknown>) => void;
  showHeader?: boolean;
  customHeader?: React.ReactNode;
  className?: string;
}

export function AdvancedCRUDForm({
  schema,
  initialValues,
  mode = 'create',
  onSubmit,
  onCancel,
  onReset,
  onChange,
  showHeader = true,
  customHeader,
  className,
}: AdvancedCRUDFormProps) {
  const [globalError, setGlobalError] = useState<string | null>(null);

  const handleSubmit = async (values: Record<string, unknown>) => {
    setGlobalError(null);
    try {
      // Apply hooks if defined
      let data = values;
      if (mode === 'create' && schema.hooks?.beforeCreate) {
        data = await schema.hooks.beforeCreate(values);
      } else if (mode === 'edit' && schema.hooks?.beforeUpdate) {
        data = await schema.hooks.beforeUpdate(values, initialValues || {});
      }

      if (onSubmit) {
        await onSubmit(data);
      }

      // After hooks
      if (mode === 'create' && schema.hooks?.afterCreate) {
        await schema.hooks.afterCreate(data);
      } else if (mode === 'edit' && schema.hooks?.afterUpdate) {
        await schema.hooks.afterUpdate(data, initialValues || {});
      }
    } catch (error) {
      console.error('Form submission error:', error);
      setGlobalError((error as Error).message || 'An error occurred while saving');
      throw error;
    }
  };

  const formLayout = schema.form?.layout || 'single';
  const columns = schema.form?.columns || 2;

  return (
    <FormProvider
      schema={schema}
      initialValues={initialValues}
      mode={mode}
      onSubmit={handleSubmit}
      onChange={onChange}
    >
      <FormContent
        schema={schema}
        mode={mode}
        formLayout={formLayout}
        columns={columns}
        showHeader={showHeader}
        customHeader={customHeader}
        globalError={globalError}
        onCancel={onCancel}
        onReset={onReset}
        className={className}
      />
    </FormProvider>
  );
}

// ============================================
// FORM CONTENT (Internal)
// ============================================

interface FormContentProps {
  schema: CRUDSchema;
  mode: CRUDMode;
  formLayout: string;
  columns: number;
  showHeader: boolean;
  customHeader?: React.ReactNode;
  globalError: string | null;
  onCancel?: () => void;
  onReset?: () => void;
  className?: string;
}

function FormContent({
  schema,
  mode,
  formLayout,
  columns,
  showHeader,
  customHeader,
  globalError,
  onCancel,
  onReset,
  className,
}: FormContentProps) {
  const { isSubmitting, isDirty, isValid, resetForm, submitForm } = useFormContext();

  // Confirm on dirty
  useConfirmOnDirty(isDirty);

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    }
  };

  const handleReset = () => {
    resetForm();
    if (onReset) {
      onReset();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitForm();
  };

  return (
    <form onSubmit={handleSubmit} className={cn('space-y-6', className)}>
      {/* Header */}
      {showHeader && (
        customHeader || (
          <FormHeader
            title={mode === 'create' ? `New ${schema.entityLabel}` : `Edit ${schema.entityLabel}`}
            description={schema.entityLabelPlural}
            mode={mode}
            entityLabel={schema.entityLabel}
          />
        )
      )}

      {/* Global Error */}
      {globalError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{globalError}</AlertDescription>
        </Alert>
      )}

      {/* Form Layout */}
      {formLayout === 'tabs' ? (
        <TabsFormLayout schema={schema} />
      ) : formLayout === 'wizard' ? (
        <WizardFormLayout schema={schema} />
      ) : formLayout === 'accordion' ? (
        <AccordionFormLayout schema={schema} />
      ) : (
        <SingleFormLayout schema={schema} columns={columns} />
      )}

      {/* Footer */}
      <Separator />
      <FormFooter
        mode={mode}
        isSubmitting={isSubmitting}
        isDirty={isDirty}
        isValid={isValid}
        submitLabel={schema.form?.submitLabel}
        cancelLabel={schema.form?.cancelLabel}
        onCancel={handleCancel}
        onReset={handleReset}
        sticky={schema.form?.stickyFooter}
      />
    </form>
  );
}

// ============================================
// LOADING SKELETON
// ============================================

export function FormSkeleton({ columns = 2, rows = 4 }: { columns?: number; rows?: number }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className={cn(
          'grid gap-4',
          columns === 1 && 'grid-cols-1',
          columns === 2 && 'grid-cols-1 md:grid-cols-2',
          columns === 3 && 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
          columns === 4 && 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
        )}>
          {Array.from({ length: columns * rows }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================
// EXPORTS
// ============================================

export { useFormContext, useField } from './hooks';
export { DynamicField } from './fields';
export type { CRUDSchema, FieldDefinition, FieldGroup, FormStep, TableColumn, SelectOption } from './types';
