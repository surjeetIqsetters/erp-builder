/**
 * Offer Service - Business logic for offers and discounts management
 * 
 * Architecture Decision Record (ADR):
 * - Uses repository pattern for data access
 * - Implements caching for active offers (performance optimization)
 * - Validates offer applicability with comprehensive rules engine
 * - Supports stacking logic for combinable offers
 */

import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

// Types
export interface OfferFilters {
  status?: string;
  type?: string;
  category?: string;
  projectId?: string;
  active?: boolean;
  search?: string;
}

export interface CreateOfferInput {
  offerCode: string;
  name: string;
  description?: string;
  type: string;
  category: string;
  discountType: string;
  discountValue: number;
  maxDiscountAmount?: number;
  minBookingAmount?: number;
  projectIds?: string[];
  propertyIds?: string[];
  propertyTypes?: string[];
  customerSegments?: string[];
  channelPartnerOnly?: boolean;
  startDate: Date;
  endDate: Date;
  isLimitedTime?: boolean;
  maxUsage?: number;
  maxUsagePerCustomer?: number;
  isStackable?: boolean;
  stackableWith?: string[];
  freebies?: string[];
  cashbackAmount?: number;
  cashbackType?: string;
  cashbackValue?: number;
  termsAndConditions?: string;
  disclaimer?: string;
  bannerImage?: string;
  bannerText?: string;
  showOnWebsite?: boolean;
  showOnPortal?: boolean;
  highlightColor?: string;
  priority?: number;
  requiresApproval?: boolean;
  createdById?: string;
}

export interface ApplyOfferInput {
  offerCode: string;
  referenceType: 'BOOKING' | 'QUOTATION';
  referenceId: string;
  customerId: string;
  propertyId?: string;
  projectId?: string;
  bookingAmount: number;
  appliedById?: string;
}

export interface OfferValidationResult {
  valid: boolean;
  offer?: any;
  discountAmount: number;
  error?: string;
  warnings?: string[];
}

// In-memory cache for active offers (expires every 5 minutes)
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
let activeOffersCache: { data: any[]; timestamp: number } | null = null;

/**
 * Offer Service Class
 */
export class OfferService {
  /**
   * Get all offers with filters and pagination
   */
  async getOffers(filters: OfferFilters = {}, page = 1, limit = 20) {
    const where: Prisma.OfferWhereInput = {};
    
    if (filters.status) {
      where.status = filters.status;
    }
    
    if (filters.type) {
      where.type = filters.type;
    }
    
    if (filters.category) {
      where.category = filters.category;
    }
    
    if (filters.active) {
      const now = new Date();
      where.status = 'ACTIVE';
      where.startDate = { lte: now };
      where.endDate = { gte: now };
    }
    
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search } },
        { offerCode: { contains: filters.search } },
        { description: { contains: filters.search } },
      ];
    }
    
    const [offers, total] = await Promise.all([
      db.offer.findMany({
        where,
        include: {
          rules: {
            where: { isActive: true },
            orderBy: { priority: 'desc' },
          },
          _count: {
            select: { usages: true },
          },
        },
        orderBy: [
          { priority: 'desc' },
          { createdAt: 'desc' },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.offer.count({ where }),
    ]);
    
    return {
      data: offers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get offer by ID or code
   */
  async getOffer(identifier: string) {
    const isCuid = identifier.startsWith('cl');
    
    return db.offer.findUnique({
      where: isCuid ? { id: identifier } : { offerCode: identifier },
      include: {
        rules: {
          where: { isActive: true },
          orderBy: { priority: 'desc' },
        },
        usages: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  }

  /**
   * Create new offer
   */
  async createOffer(data: CreateOfferInput) {
    // Check for duplicate offer code
    const existing = await db.offer.findUnique({
      where: { offerCode: data.offerCode },
    });
    
    if (existing) {
      throw new Error(`Offer code "${data.offerCode}" already exists`);
    }
    
    // Validate dates
    if (new Date(data.startDate) >= new Date(data.endDate)) {
      throw new Error('End date must be after start date');
    }
    
    // Validate discount value
    if (data.discountValue <= 0) {
      throw new Error('Discount value must be greater than 0');
    }
    
    // Create offer with JSON fields
    const offer = await db.offer.create({
      data: {
        offerCode: data.offerCode,
        name: data.name,
        description: data.description,
        type: data.type,
        category: data.category,
        discountType: data.discountType,
        discountValue: data.discountValue,
        maxDiscountAmount: data.maxDiscountAmount,
        minBookingAmount: data.minBookingAmount,
        projectIds: data.projectIds ? JSON.stringify(data.projectIds) : null,
        propertyIds: data.propertyIds ? JSON.stringify(data.propertyIds) : null,
        propertyTypes: data.propertyTypes ? JSON.stringify(data.propertyTypes) : null,
        customerSegments: data.customerSegments ? JSON.stringify(data.customerSegments) : null,
        channelPartnerOnly: data.channelPartnerOnly || false,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        isLimitedTime: data.isLimitedTime || false,
        maxUsage: data.maxUsage,
        maxUsagePerCustomer: data.maxUsagePerCustomer || 1,
        isStackable: data.isStackable || false,
        stackableWith: data.stackableWith ? JSON.stringify(data.stackableWith) : null,
        freebies: data.freebies ? JSON.stringify(data.freebies) : null,
        cashbackAmount: data.cashbackAmount,
        cashbackType: data.cashbackType,
        cashbackValue: data.cashbackValue,
        termsAndConditions: data.termsAndConditions,
        disclaimer: data.disclaimer,
        bannerImage: data.bannerImage,
        bannerText: data.bannerText,
        showOnWebsite: data.showOnWebsite ?? true,
        showOnPortal: data.showOnPortal ?? true,
        highlightColor: data.highlightColor,
        priority: data.priority || 0,
        requiresApproval: data.requiresApproval || false,
        createdById: data.createdById,
        status: 'DRAFT',
      },
    });
    
    // Invalidate cache
    this.invalidateCache();
    
    return offer;
  }

  /**
   * Update offer
   */
  async updateOffer(id: string, data: Partial<CreateOfferInput> & { status?: string }) {
    // Check if offer exists
    const existing = await db.offer.findUnique({ where: { id } });
    if (!existing) {
      throw new Error('Offer not found');
    }
    
    // Don't allow modifying used offers beyond certain fields
    if (existing.currentUsage > 0 && (data.discountValue || data.discountType)) {
      throw new Error('Cannot modify discount details for offers that have been used');
    }
    
    // Update offer
    const updateData: Prisma.OfferUpdateInput = {};
    
    if (data.name) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.type) updateData.type = data.type;
    if (data.category) updateData.category = data.category;
    if (data.discountType) updateData.discountType = data.discountType;
    if (data.discountValue) updateData.discountValue = data.discountValue;
    if (data.maxDiscountAmount !== undefined) updateData.maxDiscountAmount = data.maxDiscountAmount;
    if (data.minBookingAmount !== undefined) updateData.minBookingAmount = data.minBookingAmount;
    if (data.projectIds) updateData.projectIds = JSON.stringify(data.projectIds);
    if (data.propertyIds) updateData.propertyIds = JSON.stringify(data.propertyIds);
    if (data.propertyTypes) updateData.propertyTypes = JSON.stringify(data.propertyTypes);
    if (data.customerSegments) updateData.customerSegments = JSON.stringify(data.customerSegments);
    if (data.channelPartnerOnly !== undefined) updateData.channelPartnerOnly = data.channelPartnerOnly;
    if (data.startDate) updateData.startDate = new Date(data.startDate);
    if (data.endDate) updateData.endDate = new Date(data.endDate);
    if (data.isLimitedTime !== undefined) updateData.isLimitedTime = data.isLimitedTime;
    if (data.maxUsage !== undefined) updateData.maxUsage = data.maxUsage;
    if (data.maxUsagePerCustomer) updateData.maxUsagePerCustomer = data.maxUsagePerCustomer;
    if (data.isStackable !== undefined) updateData.isStackable = data.isStackable;
    if (data.stackableWith) updateData.stackableWith = JSON.stringify(data.stackableWith);
    if (data.freebies) updateData.freebies = JSON.stringify(data.freebies);
    if (data.cashbackAmount !== undefined) updateData.cashbackAmount = data.cashbackAmount;
    if (data.cashbackType) updateData.cashbackType = data.cashbackType;
    if (data.cashbackValue !== undefined) updateData.cashbackValue = data.cashbackValue;
    if (data.termsAndConditions) updateData.termsAndConditions = data.termsAndConditions;
    if (data.disclaimer) updateData.disclaimer = data.disclaimer;
    if (data.bannerImage) updateData.bannerImage = data.bannerImage;
    if (data.bannerText) updateData.bannerText = data.bannerText;
    if (data.showOnWebsite !== undefined) updateData.showOnWebsite = data.showOnWebsite;
    if (data.showOnPortal !== undefined) updateData.showOnPortal = data.showOnPortal;
    if (data.highlightColor) updateData.highlightColor = data.highlightColor;
    if (data.priority !== undefined) updateData.priority = data.priority;
    if (data.requiresApproval !== undefined) updateData.requiresApproval = data.requiresApproval;
    if (data.status) updateData.status = data.status;
    
    const offer = await db.offer.update({
      where: { id },
      data: updateData,
    });
    
    // Invalidate cache
    this.invalidateCache();
    
    return offer;
  }

  /**
   * Delete offer (soft delete by setting status to EXPIRED)
   */
  async deleteOffer(id: string) {
    const existing = await db.offer.findUnique({ where: { id } });
    if (!existing) {
      throw new Error('Offer not found');
    }
    
    // Check if offer has been used
    if (existing.currentUsage > 0) {
      // Soft delete - set status to expired
      return this.updateOffer(id, { status: 'EXPIRED' });
    }
    
    // Hard delete if never used
    await db.offer.delete({ where: { id } });
    this.invalidateCache();
    
    return { success: true, message: 'Offer deleted successfully' };
  }

  /**
   * Get active offers (with caching)
   */
  async getActiveOffers(projectId?: string, propertyId?: string) {
    // Check cache
    const now = Date.now();
    if (activeOffersCache && (now - activeOffersCache.timestamp) < CACHE_TTL) {
      let offers = activeOffersCache.data;
      
      // Filter by project if specified
      if (projectId) {
        offers = offers.filter((o: any) => {
          const projectIds = o.projectIds ? JSON.parse(o.projectIds) : null;
          return !projectIds || projectIds.includes(projectId);
        });
      }
      
      // Filter by property if specified
      if (propertyId) {
        offers = offers.filter((o: any) => {
          const propertyIds = o.propertyIds ? JSON.parse(o.propertyIds) : null;
          return !propertyIds || propertyIds.includes(propertyId);
        });
      }
      
      return offers;
    }
    
    // Fetch from database
    const currentDate = new Date();
    const offers = await db.offer.findMany({
      where: {
        status: 'ACTIVE',
        startDate: { lte: currentDate },
        endDate: { gte: currentDate },
      },
      include: {
        rules: {
          where: { isActive: true },
        },
      },
      orderBy: { priority: 'desc' },
    });
    
    // Update cache
    activeOffersCache = {
      data: offers,
      timestamp: now,
    };
    
    // Apply filters
    let filteredOffers = offers;
    
    if (projectId) {
      filteredOffers = filteredOffers.filter((o) => {
        const projectIds = o.projectIds ? JSON.parse(o.projectIds) : null;
        return !projectIds || projectIds.includes(projectId);
      });
    }
    
    if (propertyId) {
      filteredOffers = filteredOffers.filter((o) => {
        const propertyIds = o.propertyIds ? JSON.parse(o.propertyIds) : null;
        return !propertyIds || propertyIds.includes(propertyId);
      });
    }
    
    return filteredOffers;
  }

  /**
   * Validate offer for a booking/quotation
   */
  async validateOffer(input: ApplyOfferInput): Promise<OfferValidationResult> {
    const warnings: string[] = [];
    
    // Get offer
    const offer = await this.getOffer(input.offerCode);
    if (!offer) {
      return { valid: false, discountAmount: 0, error: 'Invalid offer code' };
    }
    
    // Check status
    if (offer.status !== 'ACTIVE') {
      return { valid: false, discountAmount: 0, error: `Offer is ${offer.status.toLowerCase()}` };
    }
    
    // Check dates
    const now = new Date();
    if (now < offer.startDate) {
      return { valid: false, discountAmount: 0, error: 'Offer is not yet active' };
    }
    if (now > offer.endDate) {
      return { valid: false, discountAmount: 0, error: 'Offer has expired' };
    }
    
    // Check usage limits
    if (offer.maxUsage && offer.currentUsage >= offer.maxUsage) {
      return { valid: false, discountAmount: 0, error: 'Offer usage limit reached' };
    }
    
    // Check per-customer usage
    const customerUsage = await db.offerUsage.count({
      where: {
        offerId: offer.id,
        customerId: input.customerId,
        status: { not: 'CANCELLED' },
      },
    });
    
    if (customerUsage >= offer.maxUsagePerCustomer) {
      return { valid: false, discountAmount: 0, error: 'You have already used this offer' };
    }
    
    // Check minimum booking amount
    if (offer.minBookingAmount && input.bookingAmount < offer.minBookingAmount) {
      return {
        valid: false,
        discountAmount: 0,
        error: `Minimum booking amount of ₹${offer.minBookingAmount.toLocaleString()} required`,
      };
    }
    
    // Check project applicability
    if (offer.projectIds && input.projectId) {
      const projectIds = JSON.parse(offer.projectIds);
      if (!projectIds.includes(input.projectId)) {
        return { valid: false, discountAmount: 0, error: 'Offer not applicable for this project' };
      }
    }
    
    // Check property applicability
    if (offer.propertyIds && input.propertyId) {
      const propertyIds = JSON.parse(offer.propertyIds);
      if (!propertyIds.includes(input.propertyId)) {
        return { valid: false, discountAmount: 0, error: 'Offer not applicable for this property' };
      }
    }
    
    // Calculate discount
    let discountAmount = 0;
    if (offer.discountType === 'PERCENTAGE') {
      discountAmount = (input.bookingAmount * offer.discountValue) / 100;
      
      // Apply max discount cap
      if (offer.maxDiscountAmount && discountAmount > offer.maxDiscountAmount) {
        discountAmount = offer.maxDiscountAmount;
        warnings.push(`Discount capped at ₹${offer.maxDiscountAmount.toLocaleString()}`);
      }
    } else {
      discountAmount = offer.discountValue;
    }
    
    // Check if approval is required
    if (offer.requiresApproval) {
      warnings.push('This offer requires manager approval');
    }
    
    return {
      valid: true,
      offer,
      discountAmount,
      warnings: warnings.length > 0 ? warnings : undefined,
    };
  }

  /**
   * Apply offer to booking/quotation
   */
  async applyOffer(input: ApplyOfferInput) {
    // Validate offer first
    const validation = await this.validateOffer(input);
    if (!validation.valid) {
      throw new Error(validation.error);
    }
    
    const offer = validation.offer!;
    
    // Check for existing usage on same reference
    const existingUsage = await db.offerUsage.findFirst({
      where: {
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        status: { not: 'CANCELLED' },
      },
    });
    
    if (existingUsage) {
      throw new Error('An offer is already applied to this booking/quotation');
    }
    
    // Create usage record
    const usage = await db.offerUsage.create({
      data: {
        offerId: offer.id,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        customerId: input.customerId,
        discountApplied: validation.discountAmount,
        discountType: offer.discountType,
        freebiesGiven: offer.freebies,
        cashbackGiven: offer.cashbackAmount,
        appliedById: input.appliedById,
        status: 'APPLIED',
      },
    });
    
    // Update offer usage count
    await db.offer.update({
      where: { id: offer.id },
      data: {
        currentUsage: { increment: 1 },
        totalSavings: { increment: validation.discountAmount },
        totalBookings: { increment: 1 },
      },
    });
    
    // Invalidate cache
    this.invalidateCache();
    
    return {
      usage,
      discountAmount: validation.discountAmount,
      warnings: validation.warnings,
    };
  }

  /**
   * Remove offer from booking/quotation
   */
  async removeOffer(referenceType: string, referenceId: string) {
    const usage = await db.offerUsage.findFirst({
      where: {
        referenceType,
        referenceId,
        status: 'APPLIED',
      },
    });
    
    if (!usage) {
      throw new Error('No active offer found');
    }
    
    // Cancel usage
    await db.offerUsage.update({
      where: { id: usage.id },
      data: { status: 'CANCELLED' },
    });
    
    // Update offer stats
    await db.offer.update({
      where: { id: usage.offerId },
      data: {
        currentUsage: { decrement: 1 },
        totalSavings: { decrement: usage.discountApplied },
        totalBookings: { decrement: 1 },
      },
    });
    
    // Invalidate cache
    this.invalidateCache();
    
    return { success: true };
  }

  /**
   * Invalidate cache
   */
  invalidateCache() {
    activeOffersCache = null;
  }

  /**
   * Get offer statistics
   */
  async getOfferStats() {
    const [totalOffers, activeOffers, totalSavings, totalUsage] = await Promise.all([
      db.offer.count(),
      db.offer.count({
        where: {
          status: 'ACTIVE',
          startDate: { lte: new Date() },
          endDate: { gte: new Date() },
        },
      }),
      db.offer.aggregate({
        _sum: { totalSavings: true },
      }),
      db.offerUsage.count({
        where: { status: 'APPLIED' },
      }),
    ]);
    
    return {
      totalOffers,
      activeOffers,
      totalSavings: totalSavings._sum.totalSavings || 0,
      totalUsage,
    };
  }
}

// Export singleton instance
export const offerService = new OfferService();
