/**
 * Types for Offers & Discounts Management
 */

// Offer Types
export type OfferType = 
  | 'FLAT_DISCOUNT'
  | 'PERCENTAGE_DISCOUNT'
  | 'EARLY_BIRD'
  | 'FESTIVE'
  | 'REFERRAL'
  | 'LOYALTY'
  | 'COMBO'
  | 'FREEBIE';

export type OfferCategory = 'PROPERTY' | 'PROJECT' | 'PAYMENT' | 'GENERAL';

export type OfferStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'EXPIRED' | 'DEPLETED';

export type DiscountType = 'PERCENTAGE' | 'FLAT_AMOUNT';

export type ReferenceType = 'BOOKING' | 'QUOTATION';

// Main Offer Interface
export interface Offer {
  id: string;
  offerCode: string;
  name: string;
  description?: string;
  type: OfferType;
  category: OfferCategory;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount?: number;
  minBookingAmount?: number;
  projectIds?: string;
  propertyIds?: string;
  propertyTypes?: string;
  customerSegments?: string;
  channelPartnerOnly: boolean;
  startDate: string;
  endDate: string;
  isLimitedTime: boolean;
  maxUsage?: number;
  maxUsagePerCustomer: number;
  currentUsage: number;
  isStackable: boolean;
  stackableWith?: string;
  freebies?: string;
  cashbackAmount?: number;
  cashbackType?: string;
  cashbackValue?: number;
  termsAndConditions?: string;
  disclaimer?: string;
  bannerImage?: string;
  bannerText?: string;
  showOnWebsite: boolean;
  showOnPortal: boolean;
  highlightColor?: string;
  priority: number;
  status: OfferStatus;
  requiresApproval: boolean;
  approvedById?: string;
  approvedAt?: string;
  totalSavings: number;
  totalBookings: number;
  createdById?: string;
  createdAt: string;
  updatedAt: string;
  rules?: OfferRule[];
  usages?: OfferUsage[];
  _count?: { usages: number };
}

// Offer Rule
export interface OfferRule {
  id: string;
  offerId: string;
  ruleType: string;
  ruleName: string;
  conditions: string;
  additionalDiscount?: number;
  additionalDiscountType?: string;
  priority: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Offer Usage
export interface OfferUsage {
  id: string;
  offerId: string;
  referenceType: ReferenceType;
  referenceId: string;
  customerId: string;
  discountApplied: number;
  discountType: DiscountType;
  freebiesGiven?: string;
  cashbackGiven?: number;
  status: 'APPLIED' | 'REDEEMED' | 'CANCELLED';
  isValidated: boolean;
  validatedAt?: string;
  validatedById?: string;
  appliedById?: string;
  createdAt: string;
  updatedAt: string;
}

// Stats Interface
export interface OfferStats {
  totalOffers: number;
  activeOffers: number;
  totalSavings: number;
  totalUsage: number;
}

// API Response Types
export interface OfferListResponse {
  success: boolean;
  data: Offer[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface OfferResponse {
  success: boolean;
  data: Offer;
  message?: string;
  error?: { message: string };
}

// Form Types
export interface OfferFormData {
  offerCode: string;
  name: string;
  description: string;
  type: OfferType;
  category: OfferCategory;
  discountType: DiscountType;
  discountValue: string;
  maxDiscountAmount: string;
  minBookingAmount: string;
  startDate: string;
  endDate: string;
  isLimitedTime: boolean;
  maxUsage: string;
  maxUsagePerCustomer: string;
  isStackable: boolean;
  requiresApproval: boolean;
  showOnWebsite: boolean;
  showOnPortal: boolean;
  priority: string;
  bannerText: string;
  highlightColor: string;
  termsAndConditions: string;
}

// Validation Types
export interface ValidationResult {
  valid: boolean;
  offer?: Pick<Offer, 'id' | 'name' | 'offerCode' | 'type' | 'discountType' | 'discountValue'>;
  discountAmount: number;
  error?: string;
  warnings?: string[];
}

// Constants
export const OFFER_TYPES: { value: OfferType; label: string }[] = [
  { value: 'FLAT_DISCOUNT', label: 'Flat Discount' },
  { value: 'PERCENTAGE_DISCOUNT', label: 'Percentage Discount' },
  { value: 'EARLY_BIRD', label: 'Early Bird' },
  { value: 'FESTIVE', label: 'Festive Offer' },
  { value: 'REFERRAL', label: 'Referral Bonus' },
  { value: 'LOYALTY', label: 'Loyalty Reward' },
  { value: 'COMBO', label: 'Combo Deal' },
  { value: 'FREEBIE', label: 'Free Gift' },
];

export const OFFER_CATEGORIES: { value: OfferCategory; label: string }[] = [
  { value: 'PROPERTY', label: 'Property' },
  { value: 'PROJECT', label: 'Project' },
  { value: 'PAYMENT', label: 'Payment' },
  { value: 'GENERAL', label: 'General' },
];

export const OFFER_STATUS_CONFIG: { value: OfferStatus; label: string; color: string }[] = [
  { value: 'DRAFT', label: 'Draft', color: 'bg-gray-100 text-gray-800' },
  { value: 'ACTIVE', label: 'Active', color: 'bg-green-100 text-green-800' },
  { value: 'PAUSED', label: 'Paused', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'EXPIRED', label: 'Expired', color: 'bg-red-100 text-red-800' },
  { value: 'DEPLETED', label: 'Depleted', color: 'bg-orange-100 text-orange-800' },
];

// Default form data
export const DEFAULT_FORM_DATA: OfferFormData = {
  offerCode: '',
  name: '',
  description: '',
  type: 'PERCENTAGE_DISCOUNT',
  category: 'PROPERTY',
  discountType: 'PERCENTAGE',
  discountValue: '',
  maxDiscountAmount: '',
  minBookingAmount: '',
  startDate: '',
  endDate: '',
  isLimitedTime: false,
  maxUsage: '',
  maxUsagePerCustomer: '1',
  isStackable: false,
  requiresApproval: false,
  showOnWebsite: true,
  showOnPortal: true,
  priority: '0',
  bannerText: '',
  highlightColor: '',
  termsAndConditions: '',
};
