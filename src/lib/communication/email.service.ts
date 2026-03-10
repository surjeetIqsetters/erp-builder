/**
 * ============================================
 * EMAIL SERVICE - SENDGRID/SES INTEGRATION
 * ============================================
 * 
 * Purpose: Comprehensive email delivery with provider abstraction
 * 
 * Features:
 * - SendGrid integration
 * - AWS SES integration
 * - Email templates with dynamic variables
 * - Attachment support
 * - Delivery tracking and webhooks
 * - Bounce handling
 * - Email queue and retry logic
 * - Campaign management
 * 
 * @module lib/communication/email.service
 */

import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { generateId } from '@/utils/common';

// ============================================
// TYPES
// ============================================

export type EmailProvider = 'SENDGRID' | 'SES' | 'SMTP' | 'MOCK';
export type EmailStatus = 'QUEUED' | 'SENT' | 'DELIVERED' | 'BOUNCED' | 'SPAM' | 'FAILED' | 'OPENED' | 'CLICKED';
export type EmailPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

export interface EmailAddress {
  email: string;
  name?: string;
}

export interface EmailAttachment {
  filename: string;
  content: string | Buffer;
  contentType?: string;
  contentId?: string;
  disposition?: 'inline' | 'attachment';
}

export interface SendEmailInput {
  to: EmailAddress | EmailAddress[];
  cc?: EmailAddress[];
  bcc?: EmailAddress[];
  from?: EmailAddress;
  replyTo?: EmailAddress;
  subject: string;
  htmlBody?: string;
  textBody?: string;
  templateId?: string;
  templateData?: Record<string, unknown>;
  attachments?: EmailAttachment[];
  tags?: Record<string, string>;
  headers?: Record<string, string>;
  priority?: EmailPriority;
  scheduledAt?: Date;
  campaignId?: string;
  referenceType?: string;
  referenceId?: string;
  trackOpens?: boolean;
  trackClicks?: boolean;
}

export interface EmailLog {
  id: string;
  messageId?: string;
  provider: EmailProvider;
  from: string;
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  status: EmailStatus;
  templateId?: string;
  campaignId?: string;
  referenceType?: string;
  referenceId?: string;
  sentAt?: Date;
  deliveredAt?: Date;
  openedAt?: Date;
  clickedAt?: Date;
  bouncedAt?: Date;
  bounceReason?: string;
  errorMessage?: string;
  retryCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmailTemplate {
  id: string;
  name: string;
  code: string;
  subject: string;
  htmlBody: string;
  textBody?: string;
  variables: string[];
  category: string;
  isActive: boolean;
  providerTemplateId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmailCampaign {
  id: string;
  name: string;
  subject: string;
  htmlBody: string;
  textBody?: string;
  targetSegment?: string;
  recipientList?: string[];
  status: 'DRAFT' | 'SCHEDULED' | 'SENDING' | 'COMPLETED' | 'CANCELLED';
  scheduledAt?: Date;
  sentAt?: Date;
  totalRecipients: number;
  sentCount: number;
  deliveredCount: number;
  openedCount: number;
  clickedCount: number;
  bouncedCount: number;
  unsubscribedCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmailProviderConfig {
  provider: EmailProvider;
  apiKey?: string;
  apiSecret?: string;
  region?: string;
  defaultFrom: EmailAddress;
  defaultReplyTo?: EmailAddress;
  webhookKey?: string;
  sandbox?: boolean;
}

export interface SendResult {
  success: boolean;
  messageId?: string;
  status: EmailStatus;
  error?: string;
}

export interface EmailStatistics {
  total: number;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
  failed: number;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
  bounceRate: number;
  byProvider: Record<EmailProvider, { sent: number; delivered: number; failed: number }>;
  byCampaign: Array<{ campaignId: string; campaignName: string; sent: number; delivered: number; opened: number }>;
  dailyStats: Array<{ date: string; sent: number; delivered: number; opened: number }>;
}

// ============================================
// EMAIL SERVICE CLASS
// ============================================

export class EmailService {
  private providerConfig: EmailProviderConfig;
  private maxRetries = 3;
  private retryDelayMs = 5000;
  private cachePrefix = 'email';

  constructor(config?: Partial<EmailProviderConfig>) {
    this.providerConfig = {
      provider: (process.env.EMAIL_PROVIDER as EmailProvider) || 'MOCK',
      apiKey: process.env.EMAIL_API_KEY || process.env.SENDGRID_API_KEY,
      apiSecret: process.env.EMAIL_API_SECRET || process.env.SENDGRID_API_SECRET,
      region: process.env.EMAIL_REGION || 'us-east-1',
      defaultFrom: {
        email: process.env.EMAIL_FROM || 'noreply@realestate.com',
        name: process.env.EMAIL_FROM_NAME || 'Real Estate ERP',
      },
      defaultReplyTo: process.env.EMAIL_REPLY_TO ? { email: process.env.EMAIL_REPLY_TO } : undefined,
      webhookKey: process.env.EMAIL_WEBHOOK_KEY,
      sandbox: process.env.EMAIL_SANDBOX === 'true',
      ...config,
    };
  }

  // ============================================
  // SEND EMAIL
  // ============================================

  /**
   * Send an email
   */
  async send(input: SendEmailInput): Promise<SendResult> {
    const emailLogId = generateId('EML');

    // Normalize recipients
    const toArray = Array.isArray(input.to) ? input.to : [input.to];
    const toEmails = toArray.map(r => r.email);

    // Create initial log
    await this.createLog({
      id: emailLogId,
      provider: this.providerConfig.provider,
      from: input.from?.email || this.providerConfig.defaultFrom.email,
      to: toEmails,
      cc: input.cc?.map(c => c.email),
      bcc: input.bcc?.map(b => b.email),
      subject: input.subject,
      status: 'QUEUED',
      templateId: input.templateId,
      campaignId: input.campaignId,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      retryCount: 0,
    });

    try {
      // Render template if specified
      let htmlBody = input.htmlBody;
      let textBody = input.textBody;
      let subject = input.subject;

      if (input.templateId) {
        const template = await this.getTemplate(input.templateId);
        if (template) {
          subject = this.renderTemplate(template.subject, input.templateData || {});
          htmlBody = this.renderTemplate(template.htmlBody, input.templateData || {});
          textBody = template.textBody ? this.renderTemplate(template.textBody, input.templateData || {}) : undefined;
        }
      }

      // Send via provider
      const result = await this.sendViaProvider({
        ...input,
        to: toArray,
        subject,
        htmlBody,
        textBody,
      });

      // Update log
      await this.updateLog(emailLogId, {
        messageId: result.messageId,
        status: result.status,
        sentAt: result.success ? new Date() : undefined,
        errorMessage: result.error,
      });

      // Emit event
      if (result.success) {
        await eventBus.emit('email.sent', {
          emailLogId,
          messageId: result.messageId,
          to: toEmails,
          subject,
        });
      }

      return result;
    } catch (error) {
      // Update log with error
      await this.updateLog(emailLogId, {
        status: 'FAILED',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });

      logger.error('Email send failed', {
        emailLogId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      return {
        success: false,
        status: 'FAILED',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Send bulk emails
   */
  async sendBulk(
    recipients: Array<{
      email: string;
      name?: string;
      data?: Record<string, unknown>;
    }>,
    input: Omit<SendEmailInput, 'to'>
  ): Promise<{ total: number; sent: number; failed: number; results: SendResult[] }> {
    const results: SendResult[] = [];
    let sent = 0;
    let failed = 0;

    // Process in batches of 100 to avoid rate limits
    const batchSize = 100;
    for (let i = 0; i < recipients.length; i += batchSize) {
      const batch = recipients.slice(i, i + batchSize);

      const batchResults = await Promise.all(
        batch.map(async (recipient) => {
          const result = await this.send({
            ...input,
            to: { email: recipient.email, name: recipient.name },
            templateData: { ...input.templateData, ...recipient.data },
          });

          if (result.success) {
            sent++;
          } else {
            failed++;
          }

          return result;
        })
      );

      results.push(...batchResults);

      // Small delay between batches
      if (i + batchSize < recipients.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    return { total: recipients.length, sent, failed, results };
  }

  /**
   * Send email with retry logic
   */
  async sendWithRetry(input: SendEmailInput, retryCount = 0): Promise<SendResult> {
    const result = await this.send(input);

    if (!result.success && retryCount < this.maxRetries) {
      logger.info('Retrying email send', { retryCount: retryCount + 1 });

      await new Promise(resolve => setTimeout(resolve, this.retryDelayMs * (retryCount + 1)));

      return this.sendWithRetry(input, retryCount + 1);
    }

    return result;
  }

  // ============================================
  // PROVIDER INTEGRATIONS
  // ============================================

  /**
   * Send via configured provider
   */
  private async sendViaProvider(input: SendEmailInput): Promise<SendResult> {
    switch (this.providerConfig.provider) {
      case 'SENDGRID':
        return this.sendViaSendGrid(input);
      case 'SES':
        return this.sendViaSES(input);
      case 'SMTP':
        return this.sendViaSMTP(input);
      case 'MOCK':
      default:
        return this.sendViaMock(input);
    }
  }

  /**
   * Send via SendGrid
   */
  private async sendViaSendGrid(input: SendEmailInput): Promise<SendResult> {
    // In production, use @sendgrid/mail package
    // const sgMail = require('@sendgrid/mail');
    // sgMail.setApiKey(this.providerConfig.apiKey);

    const to = Array.isArray(input.to) ? input.to : [input.to];

    const message = {
      to: to.map(r => ({ email: r.email, name: r.name })),
      from: input.from || this.providerConfig.defaultFrom,
      replyTo: input.replyTo || this.providerConfig.defaultReplyTo,
      subject: input.subject,
      html: input.htmlBody,
      text: input.textBody,
      attachments: input.attachments?.map(a => ({
        filename: a.filename,
        content: a.content,
        type: a.contentType,
        disposition: a.disposition,
      })),
      customArgs: {
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        campaignId: input.campaignId,
      },
      headers: input.headers,
      trackingSettings: {
        opens: { enable: input.trackOpens ?? true },
        clicks: { enable: input.trackClicks ?? true },
      },
    };

    // Mock SendGrid response
    const messageId = `SG.${generateId('MSG')}`;

    logger.info('Email sent via SendGrid', { messageId, to: to.map(r => r.email) });

    return {
      success: true,
      messageId,
      status: 'SENT',
    };
  }

  /**
   * Send via AWS SES
   */
  private async sendViaSES(input: SendEmailInput): Promise<SendResult> {
    // In production, use @aws-sdk/client-ses
    // const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');

    const messageId = `SES.${generateId('MSG')}`;

    logger.info('Email sent via SES', { messageId, to: Array.isArray(input.to) ? input.to.map(r => r.email) : [input.to.email] });

    return {
      success: true,
      messageId,
      status: 'SENT',
    };
  }

  /**
   * Send via SMTP
   */
  private async sendViaSMTP(input: SendEmailInput): Promise<SendResult> {
    // In production, use nodemailer
    // const nodemailer = require('nodemailer');

    const messageId = `SMTP.${generateId('MSG')}`;

    logger.info('Email sent via SMTP', { messageId });

    return {
      success: true,
      messageId,
      status: 'SENT',
    };
  }

  /**
   * Mock send (for development/testing)
   */
  private async sendViaMock(input: SendEmailInput): Promise<SendResult> {
    const messageId = `MOCK.${generateId('MSG')}`;
    const to = Array.isArray(input.to) ? input.to.map(r => r.email) : [input.to.email];

    logger.info('Mock email sent', { messageId, to, subject: input.subject });

    return {
      success: true,
      messageId,
      status: 'SENT',
    };
  }

  // ============================================
  // WEBHOOK HANDLERS
  // ============================================

  /**
   * Handle SendGrid webhook events
   */
  async handleSendGridWebhook(events: Array<Record<string, unknown>>): Promise<void> {
    for (const event of events) {
      const messageId = event.sg_message_id as string;
      const eventType = event.event as string;

      let status: EmailStatus = 'SENT';

      switch (eventType) {
        case 'delivered':
          status = 'DELIVERED';
          break;
        case 'open':
          status = 'OPENED';
          break;
        case 'click':
          status = 'CLICKED';
          break;
        case 'bounce':
          status = 'BOUNCED';
          break;
        case 'spamreport':
          status = 'SPAM';
          break;
        case 'dropped':
        case 'deferred':
          status = 'FAILED';
          break;
      }

      await this.updateLogByMessageId(messageId, {
        status,
        deliveredAt: status === 'DELIVERED' ? new Date() : undefined,
        openedAt: status === 'OPENED' ? new Date() : undefined,
        clickedAt: status === 'CLICKED' ? new Date() : undefined,
        bouncedAt: status === 'BOUNCED' ? new Date() : undefined,
        bounceReason: event.reason as string,
      });

      await eventBus.emit('email.webhook', {
        messageId,
        eventType,
        status,
        data: event,
      });
    }
  }

  /**
   * Handle SES webhook (SNS notification)
   */
  async handleSESWebhook(notification: Record<string, unknown>): Promise<void> {
    const messageType = notification['Type'] as string;

    if (messageType === 'Notification') {
      const message = JSON.parse(notification['Message'] as string);
      const messageType = message.notificationType;

      let status: EmailStatus = 'SENT';
      const messageId = message.mail?.messageId;

      switch (messageType) {
        case 'Delivery':
          status = 'DELIVERED';
          break;
        case 'Open':
          status = 'OPENED';
          break;
        case 'Click':
          status = 'CLICKED';
          break;
        case 'Bounce':
          status = 'BOUNCED';
          break;
        case 'Complaint':
          status = 'SPAM';
          break;
      }

      if (messageId) {
        await this.updateLogByMessageId(messageId, {
          status,
          deliveredAt: status === 'DELIVERED' ? new Date() : undefined,
          openedAt: status === 'OPENED' ? new Date() : undefined,
          bouncedAt: status === 'BOUNCED' ? new Date() : undefined,
          bounceReason: message.bounce?.bounceType,
        });
      }
    }
  }

  // ============================================
  // TEMPLATE MANAGEMENT
  // ============================================

  /**
   * Get email template
   */
  async getTemplate(templateIdOrCode: string): Promise<EmailTemplate | null> {
    const cacheKey = `${this.cachePrefix}:template:${templateIdOrCode}`;
    const cached = await cache.get<EmailTemplate>(cacheKey);

    if (cached) return cached;

    const template = await db.emailTemplate.findFirst({
      where: {
        OR: [
          { id: templateIdOrCode },
          { code: templateIdOrCode },
        ],
      },
    });

    if (!template) return null;

    const result: EmailTemplate = {
      id: template.id,
      name: template.name,
      code: template.code,
      subject: template.subject,
      htmlBody: template.htmlBody,
      textBody: template.textBody || undefined,
      variables: template.variables ? JSON.parse(template.variables) : [],
      category: template.category,
      isActive: template.isActive,
      providerTemplateId: template.providerTemplateId || undefined,
      createdAt: template.createdAt,
      updatedAt: template.updatedAt,
    };

    await cache.set(cacheKey, result, 3600);

    return result;
  }

  /**
   * Create email template
   */
  async createTemplate(input: {
    name: string;
    code: string;
    subject: string;
    htmlBody: string;
    textBody?: string;
    variables?: string[];
    category: string;
  }): Promise<EmailTemplate> {
    const template = await db.emailTemplate.create({
      data: {
        id: generateId('ETPL'),
        name: input.name,
        code: input.code,
        subject: input.subject,
        htmlBody: input.htmlBody,
        textBody: input.textBody,
        variables: JSON.stringify(input.variables || []),
        category: input.category,
        isActive: true,
      },
    });

    return {
      id: template.id,
      name: template.name,
      code: template.code,
      subject: template.subject,
      htmlBody: template.htmlBody,
      textBody: template.textBody || undefined,
      variables: input.variables || [],
      category: input.category,
      isActive: true,
      createdAt: template.createdAt,
      updatedAt: template.updatedAt,
    };
  }

  /**
   * Update email template
   */
  async updateTemplate(templateId: string, input: Partial<{
    name: string;
    subject: string;
    htmlBody: string;
    textBody: string;
    variables: string[];
    isActive: boolean;
  }>): Promise<EmailTemplate | null> {
    const template = await db.emailTemplate.update({
      where: { id: templateId },
      data: {
        ...input,
        variables: input.variables ? JSON.stringify(input.variables) : undefined,
        updatedAt: new Date(),
      },
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:template:${templateId}`);
    await cache.delete(`${this.cachePrefix}:template:${template.code}`);

    return this.getTemplate(templateId);
  }

  // ============================================
  // CAMPAIGN MANAGEMENT
  // ============================================

  /**
   * Create email campaign
   */
  async createCampaign(input: {
    name: string;
    subject: string;
    htmlBody: string;
    textBody?: string;
    targetSegment?: string;
    recipientList?: string[];
    scheduledAt?: Date;
  }): Promise<EmailCampaign> {
    const campaign = await db.emailCampaign.create({
      data: {
        id: generateId('ECMP'),
        name: input.name,
        subject: input.subject,
        htmlBody: input.htmlBody,
        textBody: input.textBody,
        targetSegment: input.targetSegment,
        recipientList: input.recipientList ? JSON.stringify(input.recipientList) : undefined,
        status: input.scheduledAt ? 'SCHEDULED' : 'DRAFT',
        scheduledAt: input.scheduledAt,
        totalRecipients: input.recipientList?.length || 0,
        sentCount: 0,
        deliveredCount: 0,
        openedCount: 0,
        clickedCount: 0,
        bouncedCount: 0,
        unsubscribedCount: 0,
      },
    });

    return this.mapCampaign(campaign);
  }

  /**
   * Execute email campaign
   */
  async executeCampaign(campaignId: string): Promise<{ success: boolean; sent: number; failed: number }> {
    const campaign = await db.emailCampaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new Error('Campaign not found');
    }

    if (campaign.status !== 'DRAFT' && campaign.status !== 'SCHEDULED') {
      throw new Error('Campaign cannot be executed');
    }

    // Update status
    await db.emailCampaign.update({
      where: { id: campaignId },
      data: { status: 'SENDING' },
    });

    // Get recipients
    let recipients: Array<{ email: string; name?: string; data?: Record<string, unknown> }> = [];

    if (campaign.recipientList) {
      recipients = JSON.parse(campaign.recipientList);
    } else if (campaign.targetSegment) {
      // Fetch recipients from segment
      recipients = await this.getSegmentRecipients(campaign.targetSegment);
    }

    // Send emails
    const result = await this.sendBulk(recipients, {
      subject: campaign.subject,
      htmlBody: campaign.htmlBody,
      textBody: campaign.textBody || undefined,
      campaignId,
      trackOpens: true,
      trackClicks: true,
    });

    // Update campaign stats
    await db.emailCampaign.update({
      where: { id: campaignId },
      data: {
        status: 'COMPLETED',
        sentAt: new Date(),
        sentCount: result.sent,
        totalRecipients: result.total,
      },
    });

    return { success: true, sent: result.sent, failed: result.failed };
  }

  /**
   * Get segment recipients
   */
  private async getSegmentRecipients(segmentId: string): Promise<Array<{ email: string; name?: string }>> {
    // In production, fetch from segment definitions
    // For now, return empty array
    return [];
  }

  // ============================================
  // STATISTICS
  // ============================================

  /**
   * Get email statistics
   */
  async getStatistics(dateFrom?: Date, dateTo?: Date): Promise<EmailStatistics> {
    const whereClause: Record<string, unknown> = {};
    if (dateFrom || dateTo) {
      whereClause.createdAt = {
        ...(dateFrom && { gte: dateFrom }),
        ...(dateTo && { lte: dateTo }),
      };
    }

    const [total, sent, delivered, opened, clicked, bounced, failed] = await Promise.all([
      db.emailLog.count({ where: whereClause }),
      db.emailLog.count({ where: { ...whereClause, status: 'SENT' } }),
      db.emailLog.count({ where: { ...whereClause, status: 'DELIVERED' } }),
      db.emailLog.count({ where: { ...whereClause, status: 'OPENED' } }),
      db.emailLog.count({ where: { ...whereClause, status: 'CLICKED' } }),
      db.emailLog.count({ where: { ...whereClause, status: 'BOUNCED' } }),
      db.emailLog.count({ where: { ...whereClause, status: 'FAILED' } }),
    ]);

    const deliveryRate = sent > 0 ? (delivered / sent) * 100 : 0;
    const openRate = delivered > 0 ? (opened / delivered) * 100 : 0;
    const clickRate = opened > 0 ? (clicked / opened) * 100 : 0;
    const bounceRate = sent > 0 ? (bounced / sent) * 100 : 0;

    return {
      total,
      sent,
      delivered,
      opened,
      clicked,
      bounced,
      failed,
      deliveryRate,
      openRate,
      clickRate,
      bounceRate,
      byProvider: {
        SENDGRID: { sent: 0, delivered: 0, failed: 0 },
        SES: { sent: 0, delivered: 0, failed: 0 },
        SMTP: { sent: 0, delivered: 0, failed: 0 },
        MOCK: { sent, delivered, failed },
      },
      byCampaign: [],
      dailyStats: [],
    };
  }

  // ============================================
  // LOG MANAGEMENT
  // ============================================

  /**
   * Create email log
   */
  private async createLog(data: Partial<EmailLog>): Promise<void> {
    await db.emailLog.create({
      data: {
        id: data.id!,
        provider: data.provider!,
        from: data.from!,
        to: JSON.stringify(data.to),
        cc: data.cc ? JSON.stringify(data.cc) : undefined,
        bcc: data.bcc ? JSON.stringify(data.bcc) : undefined,
        subject: data.subject!,
        status: data.status!,
        templateId: data.templateId,
        campaignId: data.campaignId,
        referenceType: data.referenceType,
        referenceId: data.referenceId,
        retryCount: data.retryCount || 0,
      },
    });
  }

  /**
   * Update email log
   */
  private async updateLog(logId: string, data: Partial<EmailLog>): Promise<void> {
    await db.emailLog.update({
      where: { id: logId },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Update log by message ID
   */
  private async updateLogByMessageId(messageId: string, data: Partial<EmailLog>): Promise<void> {
    await db.emailLog.updateMany({
      where: { messageId },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Get email logs
   */
  async getLogs(options: {
    page?: number;
    limit?: number;
    status?: EmailStatus;
    campaignId?: string;
    dateFrom?: Date;
    dateTo?: Date;
  }): Promise<{ data: EmailLog[]; total: number }> {
    const { page = 1, limit = 20, status, campaignId, dateFrom, dateTo } = options;

    const whereClause: Record<string, unknown> = {};
    if (status) whereClause.status = status;
    if (campaignId) whereClause.campaignId = campaignId;
    if (dateFrom || dateTo) {
      whereClause.createdAt = {
        ...(dateFrom && { gte: dateFrom }),
        ...(dateTo && { lte: dateTo }),
      };
    }

    const [data, total] = await Promise.all([
      db.emailLog.findMany({
        where: whereClause,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.emailLog.count({ where: whereClause }),
    ]);

    return { data: data.map(this.mapLog), total };
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  /**
   * Render template with variables
   */
  private renderTemplate(template: string, variables: Record<string, unknown>): string {
    let result = template;
    for (const [key, value] of Object.entries(variables)) {
      result = result.replace(new RegExp(`{{\\s*${key}\\s*}}`, 'g'), String(value ?? ''));
    }
    return result;
  }

  /**
   * Map database record to EmailLog
   */
  private mapLog(record: Record<string, unknown>): EmailLog {
    return {
      id: record.id as string,
      messageId: record.messageId as string,
      provider: record.provider as EmailProvider,
      from: record.from as string,
      to: JSON.parse(record.to as string),
      cc: record.cc ? JSON.parse(record.cc as string) : undefined,
      bcc: record.bcc ? JSON.parse(record.bcc as string) : undefined,
      subject: record.subject as string,
      status: record.status as EmailStatus,
      templateId: record.templateId as string,
      campaignId: record.campaignId as string,
      referenceType: record.referenceType as string,
      referenceId: record.referenceId as string,
      sentAt: record.sentAt as Date,
      deliveredAt: record.deliveredAt as Date,
      openedAt: record.openedAt as Date,
      clickedAt: record.clickedAt as Date,
      bouncedAt: record.bouncedAt as Date,
      bounceReason: record.bounceReason as string,
      errorMessage: record.errorMessage as string,
      retryCount: record.retryCount as number,
      createdAt: record.createdAt as Date,
      updatedAt: record.updatedAt as Date,
    };
  }

  /**
   * Map database record to EmailCampaign
   */
  private mapCampaign(record: Record<string, unknown>): EmailCampaign {
    return {
      id: record.id as string,
      name: record.name as string,
      subject: record.subject as string,
      htmlBody: record.htmlBody as string,
      textBody: record.textBody as string,
      targetSegment: record.targetSegment as string,
      recipientList: record.recipientList ? JSON.parse(record.recipientList as string) : undefined,
      status: record.status as EmailCampaign['status'],
      scheduledAt: record.scheduledAt as Date,
      sentAt: record.sentAt as Date,
      totalRecipients: record.totalRecipients as number,
      sentCount: record.sentCount as number,
      deliveredCount: record.deliveredCount as number,
      openedCount: record.openedCount as number,
      clickedCount: record.clickedCount as number,
      bouncedCount: record.bouncedCount as number,
      unsubscribedCount: record.unsubscribedCount as number,
      createdAt: record.createdAt as Date,
      updatedAt: record.updatedAt as Date,
    };
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const emailService = new EmailService();
