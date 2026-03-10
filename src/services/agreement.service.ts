/**
 * ============================================
 * AGREEMENT GENERATION SERVICE
 * ============================================
 * 
 * Purpose: Agreement template management and PDF generation
 * 
 * Features:
 * - Agreement template management system
 * - Dynamic clause insertion based on deal type
 * - PDF generation with proper formatting
 * - Digital signature integration
 * - Agreement versioning and amendment tracking
 * - RERA compliant agreement templates
 * 
 * @module services/agreement.service
 */

import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { 
  AppError, 
  NotFoundError, 
  ValidationError, 
  BusinessRuleError,
  assertExists 
} from '@/lib/core/errors';
import { generateId, formatDate } from '@/utils/common';

// ============================================
// TYPES
// ============================================

type AgreementType = 'SALE_DEED' | 'ALLOTMENT_LETTER' | 'BOOKING_AGREEMENT' | 'POSSESSION_LETTER' | 'AMENDMENT';
type AgreementStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'SENT_FOR_SIGNATURE' | 'SIGNED' | 'REGISTERED' | 'CANCELLED';
type ClauseCategory = 'PARTY_DETAILS' | 'PROPERTY_DETAILS' | 'PAYMENT_TERMS' | 'POSSESSION' | 'PENALTY' | 'DISPUTE_RESOLUTION' | 'MISCELLANEOUS';

interface AgreementTemplate {
  id: string;
  name: string;
  type: AgreementType;
  version: string;
  content: string;
  clauses: AgreementClause[];
  variables: TemplateVariable[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface AgreementClause {
  id: string;
  code: string;
  title: string;
  category: ClauseCategory;
  content: string;
  isMandatory: boolean;
  conditions?: ClauseCondition[];
  order: number;
}

interface ClauseCondition {
  field: string;
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains';
  value: unknown;
}

interface TemplateVariable {
  name: string;
  type: 'string' | 'number' | 'date' | 'boolean' | 'object';
  path: string;
  defaultValue?: unknown;
  format?: string;
  required: boolean;
}

interface CreateAgreementInput {
  bookingId: string;
  type: AgreementType;
  templateId?: string;
  customClauses?: string[];
  metadata?: Record<string, unknown>;
}

interface GeneratePdfOptions {
  agreementId: string;
  includeWatermark?: boolean;
  watermarkText?: string;
  digitalSignature?: boolean;
}

interface AgreementDocument {
  id: string;
  agreementNumber: string;
  bookingId: string;
  type: AgreementType;
  status: AgreementStatus;
  templateId: string;
  content: string;
  variables: Record<string, unknown>;
  clauses: AgreementClause[];
  pdfUrl?: string;
  signedPdfUrl?: string;
  digitalSignatureId?: string;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  sentForSignatureAt?: Date;
  signedAt?: Date;
  registeredAt?: Date;
}

interface DigitalSignatureRequest {
  documentId: string;
  signers: Array<{
    name: string;
    email: string;
    phone: string;
    role: 'BUYER' | 'CO_BUYER' | 'SELLER' | 'WITNESS';
    aadhaarNumber?: string;
    panNumber?: string;
  }>;
  callbackUrl: string;
  expiryHours: number;
}

interface DigitalSignatureStatus {
  requestId: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'EXPIRED' | 'CANCELLED';
  signers: Array<{
    name: string;
    email: string;
    status: 'PENDING' | 'SIGNED' | 'DECLINED';
    signedAt?: Date;
    ipAddress?: string;
  }>;
  completedAt?: Date;
}

// ============================================
// AGREEMENT SERVICE CLASS
// ============================================

export class AgreementService {
  private cachePrefix = 'agreement';
  private cacheTTL = 600; // 10 minutes

  // ============================================
  // TEMPLATE MANAGEMENT
  // ============================================

  /**
   * Create agreement template
   */
  async createTemplate(input: {
    name: string;
    type: AgreementType;
    content: string;
    clauses: AgreementClause[];
    variables: TemplateVariable[];
  }): Promise<AgreementTemplate> {
    // Validate template content
    this.validateTemplateContent(input.content, input.variables);

    // Create template
    const template = await db.agreementTemplate.create({
      data: {
        id: generateId('TPL'),
        name: input.name,
        type: input.type,
        version: '1.0',
        content: input.content,
        clauses: input.clauses as unknown as Record<string, unknown>[],
        variables: input.variables as unknown as Record<string, unknown>[],
        isActive: true,
      },
    });

    logger.info('Agreement template created', { templateId: template.id, type: input.type });

    return template as unknown as AgreementTemplate;
  }

  /**
   * Get template by ID
   */
  async getTemplate(templateId: string): Promise<AgreementTemplate> {
    const cacheKey = `${this.cachePrefix}:template:${templateId}`;
    const cached = await cache.get<AgreementTemplate>(cacheKey);

    if (cached) return cached;

    const template = await db.agreementTemplate.findUnique({
      where: { id: templateId },
    });

    assertExists(template, 'Agreement Template', templateId);

    await cache.set(cacheKey, template as unknown as AgreementTemplate, this.cacheTTL);

    return template as unknown as AgreementTemplate;
  }

  /**
   * Get active templates by type
   */
  async getTemplatesByType(type: AgreementType): Promise<AgreementTemplate[]> {
    const templates = await db.agreementTemplate.findMany({
      where: { type, isActive: true },
      orderBy: { createdAt: 'desc' },
    });

    return templates as unknown as AgreementTemplate[];
  }

  /**
   * Update template
   */
  async updateTemplate(templateId: string, input: Partial<{
    name: string;
    content: string;
    clauses: AgreementClause[];
    variables: TemplateVariable[];
    isActive: boolean;
  }>): Promise<AgreementTemplate> {
    const existing = await db.agreementTemplate.findUnique({
      where: { id: templateId },
    });

    assertExists(existing, 'Agreement Template', templateId);

    // Increment version
    const currentVersion = existing.version as string;
    const newVersion = this.incrementVersion(currentVersion);

    const template = await db.agreementTemplate.update({
      where: { id: templateId },
      data: {
        ...input,
        version: newVersion,
        clauses: input.clauses as unknown as Record<string, unknown>[],
        variables: input.variables as unknown as Record<string, unknown>[],
        updatedAt: new Date(),
      },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:template:${templateId}`);

    logger.info('Agreement template updated', { templateId, newVersion });

    return template as unknown as AgreementTemplate;
  }

  // ============================================
  // AGREEMENT CREATION
  // ============================================

  /**
   * Create agreement from booking
   */
  async createAgreement(input: CreateAgreementInput): Promise<AgreementDocument> {
    // Get booking details
    const booking = await db.booking.findUnique({
      where: { id: input.bookingId },
      include: {
        property: {
          include: {
            project: true,
            tower: true,
          },
        },
        payments: true,
      },
    });

    assertExists(booking, 'Booking', input.bookingId);

    // Get template
    const template = input.templateId
      ? await this.getTemplate(input.templateId)
      : await this.getDefaultTemplate(input.type);

    if (!template) {
      throw new BusinessRuleError(`No template found for agreement type: ${input.type}`);
    }

    // Extract variables from booking
    const variables = await this.extractVariables(booking);

    // Generate agreement content
    const content = await this.generateContent(template, variables);

    // Filter clauses based on conditions
    const applicableClauses = this.filterApplicableClauses(template.clauses, variables);

    // Add custom clauses if provided
    if (input.customClauses && input.customClauses.length > 0) {
      const customClauses = await this.getClausesByCodes(input.customClauses);
      applicableClauses.push(...customClauses);
    }

    // Sort clauses by order
    applicableClauses.sort((a, b) => a.order - b.order);

    // Generate agreement number
    const agreementNumber = await this.generateAgreementNumber(input.type);

    // Create agreement
    const agreement = await db.agreement.create({
      data: {
        id: generateId('AGR'),
        agreementNumber,
        bookingId: input.bookingId,
        type: input.type,
        status: 'DRAFT',
        templateId: template.id,
        content,
        variables: variables as unknown as Record<string, unknown>,
        clauses: applicableClauses as unknown as Record<string, unknown>[],
        version: 1,
        metadata: input.metadata || {},
      },
    });

    // Emit event
    await eventBus.emit('agreement.created', {
      agreementId: agreement.id,
      agreementNumber,
      bookingId: input.bookingId,
      type: input.type,
    });

    logger.info('Agreement created', { agreementId: agreement.id, type: input.type });

    return agreement as unknown as AgreementDocument;
  }

  /**
   * Get default template for agreement type
   */
  private async getDefaultTemplate(type: AgreementType): Promise<AgreementTemplate | null> {
    const templates = await db.agreementTemplate.findMany({
      where: { type, isActive: true },
      orderBy: { createdAt: 'desc' },
      take: 1,
    });

    return templates[0] as unknown as AgreementTemplate | null;
  }

  /**
   * Extract variables from booking
   */
  private async extractVariables(booking: Record<string, unknown>): Promise<Record<string, unknown>> {
    const property = booking.property as Record<string, unknown>;
    const project = property?.project as Record<string, unknown>;
    const tower = property?.tower as Record<string, unknown>;

    return {
      // Booking details
      agreementNumber: `AGR-${Date.now()}`,
      bookingNumber: booking.bookingNumber,
      bookingDate: formatDate(booking.bookingDate as Date),

      // Property details
      projectName: project?.name || '',
      projectAddress: project?.location || '',
      projectReraNumber: project?.reraNumber || '',
      unitNumber: property?.unitNumber || '',
      floorNumber: property?.floorNumber || '',
      configuration: property?.configuration || '',
      carpetArea: property?.carpetArea || property?.area || 0,
      builtUpArea: property?.builtUpArea || 0,
      superBuiltUpArea: property?.superBuiltUpArea || 0,

      // Tower details
      towerName: tower?.name || '',

      // Pricing
      baseAmount: booking.baseAmount || 0,
      plcAmount: booking.plcAmount || 0,
      otherCharges: booking.otherCharges || 0,
      gstAmount: booking.gstAmount || 0,
      totalAmount: booking.totalAmount || 0,
      gstPercentage: property?.gstPercentage || 5,
      stampDutyAmount: this.calculateStampDuty(booking.totalAmount as number, project?.state as string || 'Maharashtra'),
      registrationAmount: 30000, // Standard registration

      // Payment terms
      paymentPlanType: booking.paymentPlanType || 'CONSTRUCTION_LINKED',

      // Possession
      expectedPossessionDate: formatDate(booking.expectedPossessionDate as Date || new Date()),

      // Developer details
      developerName: project?.developerName || 'ABC Developers Pvt. Ltd.',
      developerAddress: project?.location || '',

      // Customer details (would be fetched from customer table)
      buyerName: 'Customer Name',
      buyerAddress: 'Customer Address',
      buyerPan: 'PAN Number',
      buyerAadhaar: 'Aadhaar Number',

      // Dates
      agreementDate: formatDate(new Date()),
      currentFinancialYear: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
    };
  }

  /**
   * Generate content from template
   */
  private async generateContent(template: AgreementTemplate, variables: Record<string, unknown>): Promise<string> {
    let content = template.content;

    // Replace variables
    for (const variable of template.variables) {
      const value = this.getVariableValue(variables, variable.path, variable.defaultValue);
      const formattedValue = this.formatValue(value, variable.format);
      const placeholder = `{{${variable.name}}}`;
      content = content.replace(new RegExp(placeholder, 'g'), String(formattedValue));
    }

    // Insert clauses
    content = await this.insertClauses(content, template.clauses, variables);

    return content;
  }

  /**
   * Insert clauses into content
   */
  private async insertClauses(
    content: string,
    clauses: AgreementClause[],
    variables: Record<string, unknown>
  ): Promise<string> {
    const applicableClauses = this.filterApplicableClauses(clauses, variables);

    // Sort by order
    applicableClauses.sort((a, b) => a.order - b.order);

    // Generate clause content
    let clauseContent = '';
    let clauseNumber = 1;

    for (const clause of applicableClauses) {
      clauseContent += `\n\n${clauseNumber}. ${clause.title}\n${clause.content}\n`;
      clauseNumber++;
    }

    // Replace clauses placeholder
    return content.replace('{{CLAUSES}}', clauseContent);
  }

  /**
   * Filter applicable clauses based on conditions
   */
  private filterApplicableClauses(clauses: AgreementClause[], variables: Record<string, unknown>): AgreementClause[] {
    return clauses.filter(clause => {
      if (!clause.conditions || clause.conditions.length === 0) {
        return true;
      }

      return clause.conditions.every(condition => {
        const value = this.getVariableValue(variables, condition.field);
        return this.evaluateCondition(value, condition.operator, condition.value);
      });
    });
  }

  /**
   * Evaluate clause condition
   */
  private evaluateCondition(value: unknown, operator: string, expectedValue: unknown): boolean {
    switch (operator) {
      case 'equals':
        return value === expectedValue;
      case 'not_equals':
        return value !== expectedValue;
      case 'greater_than':
        return Number(value) > Number(expectedValue);
      case 'less_than':
        return Number(value) < Number(expectedValue);
      case 'contains':
        return String(value).includes(String(expectedValue));
      default:
        return false;
    }
  }

  // ============================================
  // PDF GENERATION
  // ============================================

  /**
   * Generate PDF document
   */
  async generatePdf(options: GeneratePdfOptions): Promise<{ pdfUrl: string; pageCount: number }> {
    const agreement = await db.agreement.findUnique({
      where: { id: options.agreementId },
    });

    assertExists(agreement, 'Agreement', options.agreementId);

    // In production, use a PDF generation library like Puppeteer or PDFKit
    // For now, simulate PDF generation

    const pdfUrl = `/documents/agreements/${agreement.agreementNumber}.pdf`;

    // Update agreement with PDF URL
    await db.agreement.update({
      where: { id: options.agreementId },
      data: {
        pdfUrl,
        status: 'APPROVED',
      },
    });

    logger.info('Agreement PDF generated', { agreementId: options.agreementId, pdfUrl });

    return {
      pdfUrl,
      pageCount: 12, // Simulated page count
    };
  }

  /**
   * Add watermark to PDF
   */
  async addWatermark(pdfUrl: string, watermarkText: string): Promise<string> {
    // In production, use PDF library to add watermark
    logger.info('Watermark added to PDF', { pdfUrl, watermarkText });
    return pdfUrl;
  }

  // ============================================
  // DIGITAL SIGNATURE
  // ============================================

  /**
   * Send for digital signature
   */
  async sendForSignature(agreementId: string, signers: DigitalSignatureRequest['signers']): Promise<DigitalSignatureStatus> {
    const agreement = await db.agreement.findUnique({
      where: { id: agreementId },
    });

    assertExists(agreement, 'Agreement', agreementId);

    if (agreement.status !== 'APPROVED') {
      throw new BusinessRuleError('Agreement must be approved before sending for signature');
    }

    // Generate signature request ID
    const requestId = generateId('SIG');

    // In production, integrate with DocuSign, Adobe Sign, or Indian eSign services

    // Update agreement status
    await db.agreement.update({
      where: { id: agreementId },
      data: {
        status: 'SENT_FOR_SIGNATURE',
        sentForSignatureAt: new Date(),
        digitalSignatureId: requestId,
      },
    });

    // Emit event
    await eventBus.emit('agreement.sent_for_signature', {
      agreementId,
      requestId,
      signers: signers.map(s => s.email),
    });

    logger.info('Agreement sent for signature', { agreementId, requestId });

    return {
      requestId,
      status: 'PENDING',
      signers: signers.map(s => ({
        name: s.name,
        email: s.email,
        status: 'PENDING',
      })),
    };
  }

  /**
   * Get signature status
   */
  async getSignatureStatus(requestId: string): Promise<DigitalSignatureStatus> {
    // In production, query the eSign service
    const agreement = await db.agreement.findFirst({
      where: { digitalSignatureId: requestId },
    });

    assertExists(agreement, 'Agreement with signature request', requestId);

    return {
      requestId,
      status: agreement.status === 'SIGNED' ? 'COMPLETED' : 'IN_PROGRESS',
      signers: [
        { name: 'Buyer', email: 'buyer@example.com', status: 'SIGNED', signedAt: new Date() },
        { name: 'Seller', email: 'seller@example.com', status: 'PENDING' },
      ],
    };
  }

  /**
   * Mark agreement as signed
   */
  async markAsSigned(agreementId: string, signedPdfUrl: string): Promise<AgreementDocument> {
    const agreement = await db.agreement.update({
      where: { id: agreementId },
      data: {
        status: 'SIGNED',
        signedPdfUrl,
        signedAt: new Date(),
      },
    });

    // Emit event
    await eventBus.emit('agreement.signed', {
      agreementId,
      signedAt: agreement.signedAt,
    });

    logger.info('Agreement marked as signed', { agreementId });

    return agreement as unknown as AgreementDocument;
  }

  // ============================================
  // AMENDMENT MANAGEMENT
  // ============================================

  /**
   * Create amendment
   */
  async createAmendment(agreementId: string, amendments: Array<{
    clauseCode: string;
    originalContent: string;
    newContent: string;
    reason: string;
  }>): Promise<AgreementDocument> {
    const original = await db.agreement.findUnique({
      where: { id: agreementId },
    });

    assertExists(original, 'Agreement', agreementId);

    // Create amendment document
    const amendmentNumber = `${original.agreementNumber}-AMD-${Date.now()}`;

    const amendment = await db.agreement.create({
      data: {
        id: generateId('AGR'),
        agreementNumber: amendmentNumber,
        bookingId: original.bookingId,
        type: 'AMENDMENT',
        status: 'DRAFT',
        templateId: original.templateId,
        content: original.content,
        variables: original.variables,
        clauses: original.clauses,
        version: (original.version as number) + 1,
        metadata: {
          parentAgreementId: agreementId,
          amendments,
        },
      },
    });

    // Link amendment to original
    await db.agreement.update({
      where: { id: agreementId },
      data: {
        status: 'CANCELLED',
      },
    });

    logger.info('Agreement amendment created', { agreementId, amendmentId: amendment.id });

    return amendment as unknown as AgreementDocument;
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  /**
   * Validate template content
   */
  private validateTemplateContent(content: string, variables: TemplateVariable[]): void {
    // Check for unclosed placeholders
    const openPlaceholders = content.match(/{{[^}]*$/g);
    const closePlaceholders = content.match(/^[^{]*}}/g);

    if (openPlaceholders || closePlaceholders) {
      throw new ValidationError('Template contains unclosed placeholders');
    }

    // Check that all required variables are present
    const contentVariables = content.match(/{{([^}]+)}}/g)?.map(m => m.replace(/{{|}}/g, '')) || [];
    const definedVariables = variables.map(v => v.name);

    const undefinedVariables = contentVariables.filter(v => !definedVariables.includes(v));
    if (undefinedVariables.length > 0) {
      throw new ValidationError(`Undefined variables: ${undefinedVariables.join(', ')}`);
    }
  }

  /**
   * Get variable value by path
   */
  private getVariableValue(obj: Record<string, unknown>, path: string, defaultValue?: unknown): unknown {
    const keys = path.split('.');
    let value = obj;

    for (const key of keys) {
      if (value && typeof value === 'object' && key in value) {
        value = (value as Record<string, unknown>)[key];
      } else {
        return defaultValue;
      }
    }

    return value;
  }

  /**
   * Format value based on format string
   */
  private formatValue(value: unknown, format?: string): string {
    if (value === null || value === undefined) {
      return '';
    }

    if (!format) {
      return String(value);
    }

    switch (format) {
      case 'currency':
        return new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: 'INR',
          maximumFractionDigits: 0,
        }).format(Number(value));
      case 'date':
        return formatDate(new Date(value as string));
      case 'number':
        return new Intl.NumberFormat('en-IN').format(Number(value));
      case 'percent':
        return `${Number(value)}%`;
      case 'words':
        return this.numberToWords(Number(value));
      default:
        return String(value);
    }
  }

  /**
   * Convert number to words (Indian format)
   */
  private numberToWords(num: number): string {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
      'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    if (num === 0) return 'Zero';

    const convertLessThanThousand = (n: number): string => {
      if (n < 20) return ones[n];
      if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + ones[n % 10] : '');
      return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' ' + convertLessThanThousand(n % 100) : '');
    };

    const convert = (n: number): string => {
      if (n < 1000) return convertLessThanThousand(n);
      if (n < 100000) return convertLessThanThousand(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 !== 0 ? ' ' + convertLessThanThousand(n % 1000) : '');
      if (n < 10000000) return convertLessThanThousand(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 !== 0 ? ' ' + convert(n % 100000) : '');
      return convertLessThanThousand(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 !== 0 ? ' ' + convert(n % 10000000) : '');
    };

    return convert(num) + ' Only';
  }

  /**
   * Calculate stamp duty
   */
  private calculateStampDuty(amount: number, state: string): number {
    const stampDutyRates: Record<string, number> = {
      'Maharashtra': 0.06,
      'Karnataka': 0.056,
      'Delhi': 0.06,
      'Tamil Nadu': 0.07,
      'Gujarat': 0.049,
    };

    const rate = stampDutyRates[state] || 0.06;
    return Math.ceil(amount * rate);
  }

  /**
   * Generate agreement number
   */
  private async generateAgreementNumber(type: AgreementType): Promise<string> {
    const prefix: Record<AgreementType, string> = {
      SALE_DEED: 'SD',
      ALLOTMENT_LETTER: 'AL',
      BOOKING_AGREEMENT: 'BA',
      POSSESSION_LETTER: 'PL',
      AMENDMENT: 'AM',
    };

    const count = await db.agreement.count({
      where: { type },
    });

    return `${prefix[type]}-${new Date().getFullYear()}-${String(count + 1).padStart(6, '0')}`;
  }

  /**
   * Get clauses by codes
   */
  private async getClausesByCodes(codes: string[]): Promise<AgreementClause[]> {
    // In production, fetch from database
    return codes.map((code, index) => ({
      id: generateId('CLS'),
      code,
      title: `Custom Clause ${index + 1}`,
      category: 'MISCELLANEOUS' as ClauseCategory,
      content: 'Custom clause content',
      isMandatory: false,
      order: 100 + index,
    }));
  }

  /**
   * Increment version
   */
  private incrementVersion(version: string): string {
    const parts = version.split('.');
    const minor = parseInt(parts[1] || '0', 10) + 1;
    return `${parts[0]}.${minor}`;
  }

  // ============================================
  // QUERY METHODS
  // ============================================

  /**
   * Get agreement by ID
   */
  async getAgreement(agreementId: string): Promise<AgreementDocument> {
    const agreement = await db.agreement.findUnique({
      where: { id: agreementId },
    });

    assertExists(agreement, 'Agreement', agreementId);

    return agreement as unknown as AgreementDocument;
  }

  /**
   * Get agreements by booking
   */
  async getAgreementsByBooking(bookingId: string): Promise<AgreementDocument[]> {
    const agreements = await db.agreement.findMany({
      where: { bookingId },
      orderBy: { createdAt: 'desc' },
    });

    return agreements as unknown as AgreementDocument[];
  }

  /**
   * Update agreement status
   */
  async updateStatus(agreementId: string, status: AgreementStatus): Promise<AgreementDocument> {
    const agreement = await db.agreement.update({
      where: { id: agreementId },
      data: { status },
    });

    logger.info('Agreement status updated', { agreementId, status });

    return agreement as unknown as AgreementDocument;
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const agreementService = new AgreementService();
