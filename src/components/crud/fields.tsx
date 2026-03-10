/**
 * ============================================
 * ADVANCED CRUD SYSTEM - FIELD COMPONENTS
 * ============================================
 */

'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { useField, useAsyncOptions } from './hooks';
import { FieldDefinition, SelectOption } from './types';
import { format } from 'date-fns';
import { 
  CalendarIcon, ChevronDown, X, Upload, Star, StarOff, 
  Eye, EyeOff, Image as ImageIcon, File, Check
} from 'lucide-react';

// ============================================
// BASE FIELD WRAPPER
// ============================================

interface FieldWrapperProps {
  name: string;
  label?: string;
  description?: string;
  helpText?: string;
  error?: string | null;
  touched?: boolean;
  required?: boolean;
  disabled?: boolean;
  hideLabel?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function FieldWrapper({
  name,
  label,
  description,
  helpText,
  error,
  touched,
  required,
  disabled,
  hideLabel,
  className,
  children,
}: FieldWrapperProps) {
  const showError = touched && error;
  
  return (
    <div className={cn('space-y-2', className)}>
      {!hideLabel && label && (
        <Label 
          htmlFor={name} 
          className={cn(
            'flex items-center gap-1',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          {label}
          {required && <span className="text-red-500">*</span>}
        </Label>
      )}
      {children}
      {description && !showError && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
      {showError && (
        <p className="text-sm text-red-500">{error}</p>
      )}
      {helpText && !showError && !description && (
        <p className="text-xs text-muted-foreground">{helpText}</p>
      )}
    </div>
  );
}

// ============================================
// TEXT INPUT
// ============================================

export function TextField({ name, type = 'text', placeholder, ...props }: { 
  name: string; 
  type?: 'text' | 'email' | 'password' | 'tel' | 'url' | 'number';
  placeholder?: string;
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  const [showPassword, setShowPassword] = useState(false);
  
  const inputType = type === 'password' && showPassword ? 'text' : type;
  
  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <div className="relative">
        <Input
          id={name}
          type={inputType}
          value={value ?? ''}
          onChange={(e) => onChange(type === 'number' ? e.target.valueAsNumber : e.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          className={cn(error && touched && 'border-red-500')}
        />
        {type === 'password' && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute right-0 top-0 h-full px-3"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        )}
      </div>
    </FieldWrapper>
  );
}

// ============================================
// TEXTAREA
// ============================================

export function TextareaField({ name, placeholder, rows = 4, ...props }: { 
  name: string; 
  placeholder?: string;
  rows?: number;
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  
  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <Textarea
        id={name}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        rows={rows}
        disabled={disabled}
        className={cn(error && touched && 'border-red-500')}
      />
    </FieldWrapper>
  );
}

// ============================================
// NUMBER INPUT
// ============================================

export function NumberField({ name, placeholder, min, max, step = 1, format: formatConfig, ...props }: { 
  name: string; 
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  format?: FieldDefinition['format'];
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  
  const displayValue = useMemo(() => {
    if (value === null || value === undefined || value === '') return '';
    if (formatConfig?.currency) {
      return new Intl.NumberFormat(formatConfig.locale || 'en-IN', {
        style: 'currency',
        currency: formatConfig.currency,
        maximumFractionDigits: formatConfig.decimals ?? 0,
      }).format(Number(value));
    }
    return String(value);
  }, [value, formatConfig]);

  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <div className="relative">
        {formatConfig?.prefix && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            {formatConfig.prefix}
          </span>
        )}
        <Input
          id={name}
          type="number"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.valueAsNumber || 0)}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
          className={cn(
            error && touched && 'border-red-500',
            formatConfig?.prefix && 'pl-8',
            formatConfig?.suffix && 'pr-8'
          )}
        />
        {formatConfig?.suffix && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            {formatConfig.suffix}
          </span>
        )}
      </div>
    </FieldWrapper>
  );
}

// ============================================
// CURRENCY INPUT
// ============================================

export function CurrencyField({ name, currency = 'INR', locale = 'en-IN', ...props }: { 
  name: string; 
  currency?: string;
  locale?: string;
} & Partial<FieldDefinition>) {
  return (
    <NumberField 
      name={name} 
      format={{ currency, locale, decimals: 0 }}
      {...props} 
    />
  );
}

// ============================================
// PERCENTAGE INPUT
// ============================================

export function PercentageField({ name, ...props }: { name: string } & Partial<FieldDefinition>) {
  return (
    <NumberField 
      name={name} 
      min={0} 
      max={100} 
      step={0.1}
      format={{ suffix: '%', decimals: 2 }}
      {...props} 
    />
  );
}

// ============================================
// SELECT
// ============================================

export function SelectField({ name, options, placeholder = 'Select...', ...props }: { 
  name: string; 
  options: SelectOption[];
  placeholder?: string;
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  
  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <Select
        value={String(value ?? '')}
        onValueChange={(val) => onChange(val)}
        onOpenChange={(open) => !open && onBlur()}
        disabled={disabled}
      >
        <SelectTrigger className={cn(error && touched && 'border-red-500')}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem 
              key={String(option.value)} 
              value={String(option.value)}
              disabled={option.disabled}
            >
              <div className="flex items-center gap-2">
                {option.color && (
                  <div 
                    className="w-2 h-2 rounded-full" 
                    style={{ backgroundColor: option.color }}
                  />
                )}
                {option.icon && <span>{option.icon}</span>}
                <span>{option.label}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldWrapper>
  );
}

// ============================================
// MULTI-SELECT
// ============================================

export function MultiSelectField({ name, options, placeholder = 'Select...', ...props }: { 
  name: string; 
  options: SelectOption[];
  placeholder?: string;
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  const [open, setOpen] = useState(false);
  
  const selectedValues = useMemo(() => {
    if (!value) return [];
    return Array.isArray(value) ? value.map(String) : [String(value)];
  }, [value]);

  const toggleValue = useCallback((val: string) => {
    const newValues = selectedValues.includes(val)
      ? selectedValues.filter(v => v !== val)
      : [...selectedValues, val];
    onChange(newValues);
  }, [selectedValues, onChange]);

  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) onBlur(); }}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className={cn(
              'w-full justify-between h-auto min-h-[40px]',
              error && touched && 'border-red-500'
            )}
          >
            <div className="flex flex-wrap gap-1">
              {selectedValues.length === 0 ? (
                <span className="text-muted-foreground">{placeholder}</span>
              ) : (
                selectedValues.map(val => {
                  const option = options.find(o => String(o.value) === val);
                  return (
                    <Badge key={val} variant="secondary" className="mr-1">
                      {option?.label || val}
                      <button
                        type="button"
                        className="ml-1 ring-offset-background rounded-full outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                        onKeyDown={(e) => e.key === 'Enter' && toggleValue(val)}
                        onClick={(e) => { e.stopPropagation(); toggleValue(val); }}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  );
                })
              )}
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command>
            <CommandInput placeholder="Search..." />
            <CommandList>
              <CommandEmpty>No options found.</CommandEmpty>
              <CommandGroup>
                {options.map(option => {
                  const isSelected = selectedValues.includes(String(option.value));
                  return (
                    <CommandItem
                      key={String(option.value)}
                      onSelect={() => toggleValue(String(option.value))}
                    >
                      <div className={cn(
                        'mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary',
                        isSelected ? 'bg-primary text-primary-foreground' : 'opacity-50'
                      )}>
                        {isSelected && <Check className="h-3 w-3" />}
                      </div>
                      <span>{option.label}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </FieldWrapper>
  );
}

// ============================================
// AUTOCOMPLETE
// ============================================

export function AutocompleteField({ name, asyncOptions, options: staticOptions, placeholder = 'Search...', ...props }: { 
  name: string; 
  asyncOptions?: FieldDefinition['asyncOptions'];
  options?: SelectOption[];
  placeholder?: string;
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  const { options: asyncOptionsData, loading, handleSearch } = useAsyncOptions(asyncOptions);
  const [open, setOpen] = useState(false);
  
  const options = asyncOptions ? asyncOptionsData : staticOptions || [];

  // Compute display value from current selection
  const displayValue = useMemo(() => {
    if (value) {
      const selectedOption = options.find(o => String(o.value) === String(value));
      return selectedOption?.label || String(value);
    }
    return '';
  }, [value, options]);
  
  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) onBlur(); }}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className={cn(
              'w-full justify-between',
              error && touched && 'border-red-500'
            )}
          >
            {displayValue || value || (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command shouldFilter={!asyncOptions}>
            <CommandInput 
              placeholder="Search..." 
              onValueChange={asyncOptions ? handleSearch : undefined}
            />
            <CommandList>
              {loading ? (
                <div className="py-6 text-center text-sm">Loading...</div>
              ) : (
                <>
                  <CommandEmpty>No results found.</CommandEmpty>
                  <CommandGroup>
                    {options.map(option => (
                      <CommandItem
                        key={String(option.value)}
                        value={String(option.value)}
                        onSelect={() => {
                          onChange(option.value);
                          setOpen(false);
                        }}
                      >
                        <Check 
                          className={cn(
                            'mr-2 h-4 w-4',
                            String(value) === String(option.value) ? 'opacity-100' : 'opacity-0'
                          )} 
                        />
                        {option.label}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </FieldWrapper>
  );
}

// ============================================
// DATE PICKER
// ============================================

export function DateField({ name, placeholder = 'Pick a date', ...props }: { 
  name: string; 
  placeholder?: string;
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  const [open, setOpen] = useState(false);
  
  const date = value ? new Date(value as string) : undefined;
  
  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) onBlur(); }}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            disabled={disabled}
            className={cn(
              'w-full justify-start text-left font-normal',
              !date && 'text-muted-foreground',
              error && touched && 'border-red-500'
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date ? format(date, 'PPP') : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={date}
            onSelect={(d) => {
              onChange(d?.toISOString());
              setOpen(false);
            }}
            initialFocus
          />
        </PopoverContent>
      </Popover>
    </FieldWrapper>
  );
}

// ============================================
// DATETIME PICKER
// ============================================

export function DateTimeField({ name, placeholder = 'Pick date and time', ...props }: { 
  name: string; 
  placeholder?: string;
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  const [dateOpen, setDateOpen] = useState(false);
  
  const dateValue = value ? new Date(value as string) : undefined;
  const timeValue = dateValue ? format(dateValue, 'HH:mm') : '';
  
  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <div className="flex gap-2">
        <Popover open={dateOpen} onOpenChange={(o) => { setDateOpen(o); if (!o) onBlur(); }}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              disabled={disabled}
              className={cn(
                'flex-1 justify-start text-left font-normal',
                !dateValue && 'text-muted-foreground',
                error && touched && 'border-red-500'
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateValue ? format(dateValue, 'PP') : 'Pick date'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={dateValue}
              onSelect={(d) => {
                if (d) {
                  const newDate = new Date(d);
                  if (timeValue) {
                    const [hours, minutes] = timeValue.split(':').map(Number);
                    newDate.setHours(hours, minutes);
                  }
                  onChange(newDate.toISOString());
                }
              }}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        <Input
          type="time"
          value={timeValue}
          onChange={(e) => {
            const [hours, minutes] = e.target.value.split(':').map(Number);
            const newDate = dateValue ? new Date(dateValue) : new Date();
            newDate.setHours(hours, minutes);
            onChange(newDate.toISOString());
          }}
          disabled={disabled || !dateValue}
          className="w-32"
        />
      </div>
    </FieldWrapper>
  );
}

// ============================================
// CHECKBOX
// ============================================

export function CheckboxField({ name, label, ...props }: { 
  name: string; 
  label?: string;
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  
  return (
    <div className="flex items-center space-x-2">
      <Checkbox
        id={name}
        checked={Boolean(value)}
        onCheckedChange={(checked) => onChange(checked)}
        onBlur={onBlur}
        disabled={disabled}
        className={cn(error && touched && 'border-red-500')}
      />
      {label && (
        <Label 
          htmlFor={name} 
          className={cn('text-sm font-normal', disabled && 'opacity-50 cursor-not-allowed')}
        >
          {label}
        </Label>
      )}
    </div>
  );
}

// ============================================
// SWITCH
// ============================================

export function SwitchField({ name, label, ...props }: { 
  name: string; 
  label?: string;
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  
  return (
    <div className="flex items-center space-x-2">
      <Switch
        id={name}
        checked={Boolean(value)}
        onCheckedChange={(checked) => onChange(checked)}
        onBlur={onBlur}
        disabled={disabled}
      />
      {label && (
        <Label 
          htmlFor={name} 
          className={cn('text-sm font-normal', disabled && 'opacity-50 cursor-not-allowed')}
        >
          {label}
        </Label>
      )}
    </div>
  );
}

// ============================================
// RADIO GROUP
// ============================================

export function RadioGroupField({ name, options, ...props }: { 
  name: string; 
  options: SelectOption[];
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  
  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <RadioGroup
        value={String(value ?? '')}
        onValueChange={(val) => onChange(val)}
        onBlur={onBlur}
        disabled={disabled}
        className="flex flex-col space-y-1"
      >
        {options.map((option) => (
          <div key={String(option.value)} className="flex items-center space-x-2">
            <RadioGroupItem value={String(option.value)} id={`${name}-${option.value}`} />
            <Label htmlFor={`${name}-${option.value}`} className="font-normal">
              {option.label}
            </Label>
          </div>
        ))}
      </RadioGroup>
    </FieldWrapper>
  );
}

// ============================================
// SLIDER / RANGE
// ============================================

export function SliderField({ name, min = 0, max = 100, step = 1, ...props }: { 
  name: string; 
  min?: number;
  max?: number;
  step?: number;
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  
  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <div className="space-y-4">
        <Slider
          value={[(value as number) ?? min]}
          onValueChange={([val]) => onChange(val)}
          onBlur={onBlur}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
        />
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>{min}</span>
          <span className="font-medium">{value ?? min}</span>
          <span>{max}</span>
        </div>
      </div>
    </FieldWrapper>
  );
}

// ============================================
// RATING
// ============================================

export function RatingField({ name, max = 5, ...props }: { 
  name: string; 
  max?: number;
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  
  const currentValue = hoverValue ?? (value as number) ?? 0;
  
  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <div 
        className="flex gap-1" 
        onMouseLeave={() => setHoverValue(null)}
        onBlur={onBlur}
      >
        {Array.from({ length: max }).map((_, i) => (
          <button
            key={i}
            type="button"
            disabled={disabled}
            className="focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={() => onChange(i + 1)}
            onMouseEnter={() => setHoverValue(i + 1)}
          >
            {i < currentValue ? (
              <Star className="h-6 w-6 fill-yellow-400 text-yellow-400" />
            ) : (
              <StarOff className="h-6 w-6 text-gray-300" />
            )}
          </button>
        ))}
      </div>
    </FieldWrapper>
  );
}

// ============================================
// FILE UPLOAD
// ============================================

export function FileField({ name, accept, multiple, ...props }: { 
  name: string; 
  accept?: string;
  multiple?: boolean;
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  
  const handleFiles = useCallback((files: FileList) => {
    if (multiple) {
      onChange(Array.from(files));
    } else {
      onChange(files[0]);
    }
  }, [multiple, onChange]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  const files = multiple ? (value as File[]) : value ? [value as File] : [];
  
  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <div
        className={cn(
          'border-2 border-dashed rounded-lg p-6 text-center transition-colors',
          dragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => !disabled && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
          disabled={disabled}
          className="hidden"
        />
        <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">
          Drag and drop files here, or click to select
        </p>
      </div>
      {files.length > 0 && (
        <div className="mt-2 space-y-1">
          {files.map((file, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <File className="h-4 w-4" />
              <span>{file.name}</span>
              <button
                type="button"
                onClick={() => {
                  if (multiple) {
                    onChange(files.filter((_, idx) => idx !== i));
                  } else {
                    onChange(null);
                  }
                }}
                className="ml-auto text-red-500 hover:text-red-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </FieldWrapper>
  );
}

// ============================================
// IMAGE UPLOAD
// ============================================

export function ImageField({ name, accept = 'image/*', multiple, ...props }: { 
  name: string; 
  accept?: string;
  multiple?: boolean;
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  
  // Compute preview URL using useMemo for proper cleanup
  const preview = useMemo(() => {
    if (value instanceof File) {
      return URL.createObjectURL(value);
    } else if (typeof value === 'string' && value) {
      return value;
    }
    return null;
  }, [value]);
  
  // Cleanup object URLs
  useEffect(() => {
    return () => {
      if (preview && value instanceof File) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview, value]);
  
  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <div className="space-y-2">
        {preview ? (
          <div className="relative inline-block">
            <img src={preview} alt="Preview" className="max-w-xs rounded-lg border" />
            <button
              type="button"
              onClick={() => onChange(null)}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <FileField name={name} accept={accept} multiple={multiple} hideLabel />
        )}
      </div>
    </FieldWrapper>
  );
}

// ============================================
// COLOR PICKER
// ============================================

export function ColorField({ name, ...props }: { name: string } & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  
  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={String(value ?? '#000000')}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          disabled={disabled}
          className="w-12 h-10 rounded cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        />
        <Input
          value={String(value ?? '#000000')}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          disabled={disabled}
          className="flex-1"
        />
      </div>
    </FieldWrapper>
  );
}

// ============================================
// TAGS INPUT
// ============================================

export function TagsField({ name, placeholder = 'Add tag...', ...props }: { 
  name: string; 
  placeholder?: string;
} & Partial<FieldDefinition>) {
  const { value, error, touched, disabled, onChange, onBlur } = useField(name);
  const [inputValue, setInputValue] = useState('');
  
  const tags = (Array.isArray(value) ? value : []) as string[];
  
  const addTag = useCallback((tag: string) => {
    const trimmed = tag.trim();
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed]);
    }
    setInputValue('');
  }, [tags, onChange]);
  
  const removeTag = useCallback((tag: string) => {
    onChange(tags.filter(t => t !== tag));
  }, [tags, onChange]);
  
  return (
    <FieldWrapper name={name} error={error} touched={touched} disabled={disabled} {...props}>
      <div className={cn(
        'flex flex-wrap gap-2 p-2 border rounded-md min-h-[40px]',
        error && touched && 'border-red-500',
        disabled && 'opacity-50 bg-muted'
      )}>
        {tags.map((tag) => (
          <Badge key={tag} variant="secondary" className="gap-1">
            {tag}
            <button
              type="button"
              onClick={() => !disabled && removeTag(tag)}
              disabled={disabled}
              className="ml-1 hover:text-red-500"
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
        <input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTag(inputValue);
            } else if (e.key === 'Backspace' && !inputValue && tags.length > 0) {
              removeTag(tags[tags.length - 1]);
            }
          }}
          onBlur={() => {
            if (inputValue) {
              addTag(inputValue);
            }
            onBlur();
          }}
          placeholder={placeholder}
          disabled={disabled}
          className="flex-1 min-w-[100px] bg-transparent outline-none placeholder:text-muted-foreground"
        />
      </div>
    </FieldWrapper>
  );
}

// ============================================
// PROGRESS FIELD (READ-ONLY DISPLAY)
// ============================================

export function ProgressField({ name, ...props }: { name: string } & Partial<FieldDefinition>) {
  const { value } = useField(name);
  
  return (
    <FieldWrapper name={name} {...props}>
      <div className="space-y-2">
        <Progress value={Number(value) || 0} className="h-2" />
        <p className="text-sm text-muted-foreground text-right">{Number(value) || 0}%</p>
      </div>
    </FieldWrapper>
  );
}

// ============================================
// DYNAMIC FIELD RENDERER
// ============================================

export function DynamicField({ field }: { field: FieldDefinition }) {
  const { name, type, label, description, helpText, required, hideLabel, validation, className } = field;
  
  const commonProps = {
    name,
    label,
    description,
    helpText,
    required: validation?.some(v => v.type === 'required'),
    hideLabel,
    className,
    ...field,
  };

  switch (type) {
    case 'text':
    case 'email':
    case 'password':
    case 'tel':
    case 'url':
      return <TextField {...commonProps} type={type} />;
    case 'number':
      return <NumberField {...commonProps} />;
    case 'currency':
      return <CurrencyField {...commonProps} />;
    case 'percentage':
      return <PercentageField {...commonProps} />;
    case 'textarea':
      return <TextareaField {...commonProps} />;
    case 'select':
      return <SelectField {...commonProps} options={field.options || []} />;
    case 'multiselect':
      return <MultiSelectField {...commonProps} options={field.options || []} />;
    case 'autocomplete':
      return <AutocompleteField {...commonProps} asyncOptions={field.asyncOptions} options={field.options} />;
    case 'date':
      return <DateField {...commonProps} />;
    case 'datetime':
      return <DateTimeField {...commonProps} />;
    case 'checkbox':
      return <CheckboxField {...commonProps} />;
    case 'switch':
      return <SwitchField {...commonProps} />;
    case 'radio':
      return <RadioGroupField {...commonProps} options={field.options || []} />;
    case 'range':
      return <SliderField {...commonProps} />;
    case 'rating':
      return <RatingField {...commonProps} />;
    case 'file':
      return <FileField {...commonProps} />;
    case 'image':
      return <ImageField {...commonProps} />;
    case 'color':
      return <ColorField {...commonProps} />;
    case 'tags':
      return <TagsField {...commonProps} />;
    case 'progress':
      return <ProgressField {...commonProps} />;
    case 'hidden':
      return null;
    default:
      return <TextField {...commonProps} />;
  }
}
