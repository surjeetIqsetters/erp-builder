'use client';

import { memo, useCallback } from 'react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import type { OfferFormData } from '@/types/offers';
import { OFFER_TYPES, OFFER_CATEGORIES } from '@/types/offers';

interface OfferFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
  formData: OfferFormData;
  errors: Partial<Record<keyof OfferFormData, string>>;
  saving: boolean;
  onUpdateField: <K extends keyof OfferFormData>(field: K, value: OfferFormData[K]) => void;
  onSubmit: () => void;
}

export const OfferForm = memo(function OfferForm({
  open,
  onOpenChange,
  mode,
  formData,
  errors,
  saving,
  onUpdateField,
  onSubmit,
}: OfferFormProps) {
  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  }, [onSubmit]);
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{mode === 'edit' ? 'Edit Offer' : 'Create New Offer'}</DialogTitle>
            <DialogDescription>
              {mode === 'edit'
                ? 'Update the offer details below'
                : 'Fill in the details to create a new promotional offer'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-5 py-4">
            {/* Basic Info Section */}
            <FormSection title="Basic Information">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  id="offerCode"
                  label="Offer Code *"
                  error={errors.offerCode}
                >
                  <Input
                    id="offerCode"
                    placeholder="e.g., SUMMER2024"
                    value={formData.offerCode}
                    onChange={(e) => onUpdateField('offerCode', e.target.value.toUpperCase())}
                    disabled={mode === 'edit'}
                    className={errors.offerCode ? 'border-red-500' : ''}
                  />
                  {!errors.offerCode && (
                    <p className="text-xs text-muted-foreground mt-1">
                      3-20 uppercase letters, numbers, or underscores
                    </p>
                  )}
                </FormField>
                
                <FormField
                  id="name"
                  label="Offer Name *"
                  error={errors.name}
                >
                  <Input
                    id="name"
                    placeholder="e.g., Summer Special Discount"
                    value={formData.name}
                    onChange={(e) => onUpdateField('name', e.target.value)}
                    className={errors.name ? 'border-red-500' : ''}
                  />
                </FormField>
              </div>
              
              <FormField id="description" label="Description">
                <Textarea
                  id="description"
                  placeholder="Describe this offer..."
                  value={formData.description}
                  onChange={(e) => onUpdateField('description', e.target.value)}
                  rows={2}
                />
              </FormField>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField id="type" label="Offer Type *">
                  <Select
                    value={formData.type}
                    onValueChange={(value) => onUpdateField('type', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {OFFER_TYPES.map(type => (
                        <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
                
                <FormField id="category" label="Category *">
                  <Select
                    value={formData.category}
                    onValueChange={(value) => onUpdateField('category', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {OFFER_CATEGORIES.map(cat => (
                        <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              </div>
            </FormSection>
            
            <Separator />
            
            {/* Discount Section */}
            <FormSection title="Discount Details">
              <div className="grid grid-cols-3 gap-4">
                <FormField id="discountType" label="Discount Type *">
                  <Select
                    value={formData.discountType}
                    onValueChange={(value) => onUpdateField('discountType', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                      <SelectItem value="FLAT_AMOUNT">Flat Amount (₹)</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
                
                <FormField
                  id="discountValue"
                  label="Discount Value *"
                  error={errors.discountValue}
                >
                  <Input
                    id="discountValue"
                    type="number"
                    min="0"
                    step={formData.discountType === 'PERCENTAGE' ? '0.1' : '1'}
                    placeholder={formData.discountType === 'PERCENTAGE' ? 'e.g., 10' : 'e.g., 50000'}
                    value={formData.discountValue}
                    onChange={(e) => onUpdateField('discountValue', e.target.value)}
                    className={errors.discountValue ? 'border-red-500' : ''}
                  />
                </FormField>
                
                <FormField id="maxDiscountAmount" label="Max Discount (₹)">
                  <Input
                    id="maxDiscountAmount"
                    type="number"
                    min="0"
                    placeholder="Optional cap"
                    value={formData.maxDiscountAmount}
                    onChange={(e) => onUpdateField('maxDiscountAmount', e.target.value)}
                  />
                </FormField>
              </div>
              
              <FormField id="minBookingAmount" label="Minimum Booking Amount (₹)">
                <Input
                  id="minBookingAmount"
                  type="number"
                  min="0"
                  placeholder="Optional minimum"
                  value={formData.minBookingAmount}
                  onChange={(e) => onUpdateField('minBookingAmount', e.target.value)}
                />
              </FormField>
            </FormSection>
            
            <Separator />
            
            {/* Validity Section */}
            <FormSection title="Validity Period">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  id="startDate"
                  label="Start Date *"
                  error={errors.startDate}
                >
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => onUpdateField('startDate', e.target.value)}
                    className={errors.startDate ? 'border-red-500' : ''}
                  />
                </FormField>
                
                <FormField
                  id="endDate"
                  label="End Date *"
                  error={errors.endDate}
                >
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => onUpdateField('endDate', e.target.value)}
                    className={errors.endDate ? 'border-red-500' : ''}
                  />
                </FormField>
              </div>
              
              <div className="flex items-center gap-2 pt-2">
                <Switch
                  id="isLimitedTime"
                  checked={formData.isLimitedTime}
                  onCheckedChange={(checked) => onUpdateField('isLimitedTime', checked)}
                />
                <Label htmlFor="isLimitedTime" className="cursor-pointer">
                  Mark as Limited Time Offer
                </Label>
              </div>
            </FormSection>
            
            <Separator />
            
            {/* Usage Limits Section */}
            <FormSection title="Usage Limits">
              <div className="grid grid-cols-2 gap-4">
                <FormField id="maxUsage" label="Maximum Total Uses">
                  <Input
                    id="maxUsage"
                    type="number"
                    min="1"
                    placeholder="Leave empty for unlimited"
                    value={formData.maxUsage}
                    onChange={(e) => onUpdateField('maxUsage', e.target.value)}
                  />
                </FormField>
                
                <FormField id="maxUsagePerCustomer" label="Uses Per Customer">
                  <Input
                    id="maxUsagePerCustomer"
                    type="number"
                    min="1"
                    value={formData.maxUsagePerCustomer}
                    onChange={(e) => onUpdateField('maxUsagePerCustomer', e.target.value)}
                  />
                </FormField>
              </div>
            </FormSection>
            
            <Separator />
            
            {/* Settings Section */}
            <FormSection title="Settings">
              <div className="grid grid-cols-2 gap-3">
                <SwitchField
                  id="isStackable"
                  label="Stackable with other offers"
                  checked={formData.isStackable}
                  onChange={(checked) => onUpdateField('isStackable', checked)}
                />
                
                <SwitchField
                  id="requiresApproval"
                  label="Requires approval"
                  checked={formData.requiresApproval}
                  onChange={(checked) => onUpdateField('requiresApproval', checked)}
                />
                
                <SwitchField
                  id="showOnWebsite"
                  label="Show on website"
                  checked={formData.showOnWebsite}
                  onChange={(checked) => onUpdateField('showOnWebsite', checked)}
                />
                
                <SwitchField
                  id="showOnPortal"
                  label="Show on portal"
                  checked={formData.showOnPortal}
                  onChange={(checked) => onUpdateField('showOnPortal', checked)}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4 pt-3">
                <FormField id="priority" label="Priority">
                  <Input
                    id="priority"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={formData.priority}
                    onChange={(e) => onUpdateField('priority', e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Higher priority offers are applied first
                  </p>
                </FormField>
                
                <FormField id="highlightColor" label="Highlight Color">
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={formData.highlightColor || '#f97316'}
                      onChange={(e) => onUpdateField('highlightColor', e.target.value)}
                      className="w-12 h-10 p-1"
                    />
                    <Input
                      value={formData.highlightColor || '#f97316'}
                      onChange={(e) => onUpdateField('highlightColor', e.target.value)}
                      placeholder="#f97316"
                    />
                  </div>
                </FormField>
              </div>
            </FormSection>
            
            <Separator />
            
            {/* Terms Section */}
            <FormSection title="Terms & Conditions">
              <FormField id="termsAndConditions" label="Terms & Conditions">
                <Textarea
                  id="termsAndConditions"
                  placeholder="Enter terms and conditions..."
                  value={formData.termsAndConditions}
                  onChange={(e) => onUpdateField('termsAndConditions', e.target.value)}
                  rows={3}
                />
              </FormField>
            </FormSection>
          </div>
          
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : (mode === 'edit' ? 'Update Offer' : 'Create Offer')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
});

// Helper Components
const FormSection = memo(function FormSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <h4 className="font-medium text-sm">{title}</h4>
      {children}
    </div>
  );
});

const FormField = memo(function FormField({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
});

const SwitchField = memo(function SwitchField({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
      />
      <Label htmlFor={id} className="cursor-pointer text-sm">
        {label}
      </Label>
    </div>
  );
});
