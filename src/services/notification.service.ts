/**
 * ============================================
 * NOTIFICATION SERVICE
 * ============================================
 * 
 * Purpose: Business logic layer for multi-channel notifications
 * 
 * Features:
 * - Multi-channel notifications (Email, SMS, WhatsApp, Push)
 * - Template management
 * - Notification preferences
 * - Delivery tracking
 * - Scheduled notifications
 * 
 * @module services/notification.service
 */

import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { generateId } from '@/utils/common';

// ============================================
// TYPES
// ============================================

/**
 * Notification channel
 */
export type NotificationChannel = 'EMAIL' | 'SMS' | 'WHATSAPP' | 'PUSH' | 'IN_APP';

/**
 * Notification priority
 */
export type NotificationPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

/**
 * Notification status
 */
export type NotificationStatus = 'PENDING' | 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED' | 'READ';

/**
 * Notification input
 */
export interface SendNotificationInput {
  userId?: string;
  recipientEmail?: string;
  recipientPhone?: string;
  recipientName?: string;
  channels: NotificationChannel[];
  templateId?: string;
  subject?: string;
  title?: string;
  message: string;
  data?: Record<string, unknown>;
  priority?: NotificationPriority;
  scheduledAt?: Date;
  referenceType?: string;
  referenceId?: string;
}

/**
 * Notification template
 */
export interface NotificationTemplate {
  id: string;
  name: string;
  code: string;
  channels: NotificationChannel[];
  subject?: string;
  title?: string;
  body: string;
  variables: string[];
  isActive: boolean;
}

/**
 * Notification preferences
 */
export interface NotificationPreferences {
  channels: {
    email: boolean;
    sms: boolean;
    whatsapp: boolean;
    push: boolean;
  };
  types: {
    booking: boolean;
    payment: boolean;
    followUp: boolean;
    marketing: boolean;
    system: boolean;
  };
  quietHours: {
    enabled: boolean;
    start: string;
    end: string;
  };
}

/**
 * Notification result
 */
export interface NotificationResult {
  notificationId: string;
  channel: NotificationChannel;
  status: NotificationStatus;
  message?: string;
  deliveredAt?: Date;
  error?: string;
}

/**
 * Notification statistics
 */
export interface NotificationStatistics {
  total: number;
  sent: number;
  delivered: number;
  failed: number;
  read: number;
  byChannel: Record<NotificationChannel, { sent: number; delivered: number; failed: number }>;
  byType: Array<{ type: string; count: number }>;
  deliveryRate: number;
  openRate: number;
}

// ============================================
// NOTIFICATION SERVICE CLASS
// ============================================

export class NotificationService {
  private cachePrefix = 'notification';
  private cacheTTL = 300;

  // ============================================
  // SEND NOTIFICATION
  // ============================================

  /**
   * Send notification through specified channels
   */
  async sendNotification(input: SendNotificationInput): Promise<NotificationResult[]> {
    const {
      userId,
      recipientEmail,
      recipientPhone,
      recipientName,
      channels,
      templateId,
      subject,
      title,
      message,
      data,
      priority = 'NORMAL',
      scheduledAt,
      referenceType,
      referenceId,
    } = input;

    // Get template if specified
    let finalMessage = message;
    let finalSubject = subject;
    let finalTitle = title;

    if (templateId) {
      const template = await this.getTemplate(templateId);
      if (template) {
        finalMessage = this.renderTemplate(template.body, data || {});
        finalSubject = template.subject ? this.renderTemplate(template.subject, data || {}) : subject;
        finalTitle = template.title ? this.renderTemplate(template.title, data || {}) : title;
      }
    }

    // Check user preferences if userId provided
    if (userId) {
      const preferences = await this.getUserPreferences(userId);
      const filteredChannels = channels.filter(channel => {
        if (channel === 'EMAIL') return preferences.channels.email;
        if (channel === 'SMS') return preferences.channels.sms;
        if (channel === 'WHATSAPP') return preferences.channels.whatsapp;
        if (channel === 'PUSH') return preferences.channels.push;
        return true;
      });

      // Check quiet hours
      if (this.isQuietHours(preferences)) {
        // Schedule for later or skip
        if (scheduledAt) {
          // Already scheduled
        } else {
          // Log that notification was deferred
          logger.info('Notification deferred due to quiet hours', { userId });
        }
      }
    }

    // Create notification record
    const notificationId = generateId('NOTIF');

    // Send through each channel
    const results: NotificationResult[] = [];

    for (const channel of channels) {
      const result = await this.sendToChannel(notificationId, channel, {
        recipientEmail,
        recipientPhone,
        recipientName,
        subject: finalSubject,
        title: finalTitle,
        message: finalMessage,
        priority,
      });

      results.push(result);
    }

    // Store notification
    await db.notification.create({
      data: {
        id: notificationId,
        userId,
        channels: channels.join(','),
        subject: finalSubject,
        title: finalTitle,
        message: finalMessage,
        status: results.every(r => r.status === 'SENT') ? 'SENT' : 'FAILED',
        priority,
        referenceType,
        referenceId,
        createdAt: new Date(),
      },
    });

    // Emit event
    await eventBus.emit('notification.sent', {
      notificationId,
      channels,
      userId,
    });

    logger.info('Notification sent', { notificationId, channels });

    return results;
  }

  /**
   * Send notification to multiple recipients
   */
  async sendBulkNotifications(
    recipients: Array<{
      userId?: string;
      email?: string;
      phone?: string;
      name?: string;
    }>,
    input: Omit<SendNotificationInput, 'userId' | 'recipientEmail' | 'recipientPhone' | 'recipientName'>
  ): Promise<{ success: number; failed: number }> {
    let success = 0;
    let failed = 0;

    for (const recipient of recipients) {
      try {
        await this.sendNotification({
          ...input,
          userId: recipient.userId,
          recipientEmail: recipient.email,
          recipientPhone: recipient.phone,
          recipientName: recipient.name,
        });
        success++;
      } catch (error) {
        logger.error('Failed to send notification to recipient', {
          recipient,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
        failed++;
      }
    }

    return { success, failed };
  }

  // ============================================
  // TEMPLATE MANAGEMENT
  // ============================================

  /**
   * Get notification template
   */
  async getTemplate(templateIdOrCode: string): Promise<NotificationTemplate | null> {
    const cacheKey = `template:${templateIdOrCode}`;
    const cached = await cache.get<NotificationTemplate>(cacheKey);

    if (cached) return cached;

    const template = await db.notificationTemplate.findFirst({
      where: {
        OR: [
          { id: templateIdOrCode },
          { code: templateIdOrCode },
        ],
      },
    });

    if (!template) return null;

    const result: NotificationTemplate = {
      id: template.id,
      name: template.name,
      code: template.code,
      channels: template.channels.split(',') as NotificationChannel[],
      subject: template.subject || undefined,
      title: template.title || undefined,
      body: template.body,
      variables: template.variables ? JSON.parse(template.variables) : [],
      isActive: template.isActive,
    };

    await cache.set(cacheKey, result, 3600); // 1 hour

    return result;
  }

  /**
   * Create notification template
   */
  async createTemplate(input: {
    name: string;
    code: string;
    channels: NotificationChannel[];
    subject?: string;
    title?: string;
    body: string;
    variables?: string[];
  }): Promise<NotificationTemplate> {
    const template = await db.notificationTemplate.create({
      data: {
        id: generateId('TMPL'),
        name: input.name,
        code: input.code,
        channels: input.channels.join(','),
        subject: input.subject,
        title: input.title,
        body: input.body,
        variables: JSON.stringify(input.variables || []),
        isActive: true,
      },
    });

    return {
      id: template.id,
      name: template.name,
      code: template.code,
      channels: input.channels,
      subject: input.subject,
      title: input.title,
      body: input.body,
      variables: input.variables || [],
      isActive: true,
    };
  }

  // ============================================
  // USER PREFERENCES
  // ============================================

  /**
   * Get user notification preferences
   */
  async getUserPreferences(userId: string): Promise<NotificationPreferences> {
    const cacheKey = `prefs:${userId}`;
    const cached = await cache.get<NotificationPreferences>(cacheKey);

    if (cached) return cached;

    const user = await db.user.findUnique({
      where: { id: userId },
      select: { notificationPreferences: true },
    });

    const defaultPrefs: NotificationPreferences = {
      channels: { email: true, sms: true, whatsapp: true, push: true },
      types: { booking: true, payment: true, followUp: true, marketing: false, system: true },
      quietHours: { enabled: false, start: '22:00', end: '08:00' },
    };

    if (!user?.notificationPreferences) {
      return defaultPrefs;
    }

    const prefs = typeof user.notificationPreferences === 'string'
      ? JSON.parse(user.notificationPreferences)
      : user.notificationPreferences;

    return { ...defaultPrefs, ...prefs };
  }

  /**
   * Update user notification preferences
   */
  async updateUserPreferences(
    userId: string,
    preferences: Partial<NotificationPreferences>
  ): Promise<NotificationPreferences> {
    const current = await this.getUserPreferences(userId);
    const updated = { ...current, ...preferences };

    await db.user.update({
      where: { id: userId },
      data: { notificationPreferences: JSON.stringify(updated) },
    });

    // Invalidate cache
    await cache.delete(`prefs:${userId}`);

    return updated;
  }

  // ============================================
  // NOTIFICATION STATUS
  // ============================================

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    await db.notification.update({
      where: { id: notificationId },
      data: { status: 'READ', readAt: new Date() },
    });
  }

  /**
   * Get user notifications
   */
  async getUserNotifications(
    userId: string,
    page: number = 1,
    limit: number = 20,
    unreadOnly: boolean = false
  ): Promise<{ data: Array<Record<string, unknown>>; total: number; unread: number }> {
    const where: Record<string, unknown> = { userId };
    if (unreadOnly) {
      where.status = { not: 'READ' };
    }

    const [data, total, unread] = await Promise.all([
      db.notification.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.notification.count({ where }),
      db.notification.count({ where: { userId, status: { not: 'READ' } } }),
    ]);

    return { data, total, unread };
  }

  // ============================================
  // STATISTICS
  // ============================================

  /**
   * Get notification statistics
   */
  async getStatistics(dateFrom?: Date, dateTo?: Date): Promise<NotificationStatistics> {
    const where: Record<string, unknown> = {};
    if (dateFrom || dateTo) {
      where.createdAt = {
        ...(dateFrom && { gte: dateFrom }),
        ...(dateTo && { lte: dateTo }),
      };
    }

    const [total, sent, delivered, failed, read] = await Promise.all([
      db.notification.count({ where }),
      db.notification.count({ where: { ...where, status: 'SENT' } }),
      db.notification.count({ where: { ...where, status: 'DELIVERED' } }),
      db.notification.count({ where: { ...where, status: 'FAILED' } }),
      db.notification.count({ where: { ...where, status: 'READ' } }),
    ]);

    const byChannel: Record<NotificationChannel, { sent: number; delivered: number; failed: number }> = {
      EMAIL: { sent: 0, delivered: 0, failed: 0 },
      SMS: { sent: 0, delivered: 0, failed: 0 },
      WHATSAPP: { sent: 0, delivered: 0, failed: 0 },
      PUSH: { sent: 0, delivered: 0, failed: 0 },
      IN_APP: { sent: 0, delivered: 0, failed: 0 },
    };

    // Simplified delivery rate
    const deliveryRate = sent > 0 ? (delivered / sent) * 100 : 0;
    const openRate = delivered > 0 ? (read / delivered) * 100 : 0;

    return {
      total,
      sent,
      delivered,
      failed,
      read,
      byChannel,
      byType: [],
      deliveryRate,
      openRate,
    };
  }

  // ============================================
  // PRIVATE HELPER METHODS
  // ============================================

  /**
   * Send to specific channel
   */
  private async sendToChannel(
    notificationId: string,
    channel: NotificationChannel,
    data: {
      recipientEmail?: string;
      recipientPhone?: string;
      recipientName?: string;
      subject?: string;
      title?: string;
      message: string;
      priority: NotificationPriority;
    }
  ): Promise<NotificationResult> {
    try {
      switch (channel) {
        case 'EMAIL':
          return await this.sendEmail(notificationId, data);
        case 'SMS':
          return await this.sendSMS(notificationId, data);
        case 'WHATSAPP':
          return await this.sendWhatsApp(notificationId, data);
        case 'PUSH':
          return await this.sendPush(notificationId, data);
        case 'IN_APP':
          return await this.sendInApp(notificationId, data);
        default:
          throw new Error(`Unknown channel: ${channel}`);
      }
    } catch (error) {
      logger.error(`Failed to send via ${channel}`, {
        notificationId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      return {
        notificationId,
        channel,
        status: 'FAILED',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Send email
   */
  private async sendEmail(
    notificationId: string,
    data: { recipientEmail?: string; subject?: string; message: string }
  ): Promise<NotificationResult> {
    if (!data.recipientEmail) {
      return {
        notificationId,
        channel: 'EMAIL',
        status: 'FAILED',
        error: 'No recipient email provided',
      };
    }

    // In production, integrate with email service (SendGrid, AWS SES, etc.)
    // For now, simulate success
    logger.info('Email sent', {
      notificationId,
      to: data.recipientEmail,
      subject: data.subject,
    });

    return {
      notificationId,
      channel: 'EMAIL',
      status: 'SENT',
      deliveredAt: new Date(),
    };
  }

  /**
   * Send SMS
   */
  private async sendSMS(
    notificationId: string,
    data: { recipientPhone?: string; message: string }
  ): Promise<NotificationResult> {
    if (!data.recipientPhone) {
      return {
        notificationId,
        channel: 'SMS',
        status: 'FAILED',
        error: 'No recipient phone provided',
      };
    }

    // In production, integrate with SMS gateway (Twilio, MSG91, etc.)
    logger.info('SMS sent', {
      notificationId,
      to: data.recipientPhone,
    });

    return {
      notificationId,
      channel: 'SMS',
      status: 'SENT',
      deliveredAt: new Date(),
    };
  }

  /**
   * Send WhatsApp
   */
  private async sendWhatsApp(
    notificationId: string,
    data: { recipientPhone?: string; message: string }
  ): Promise<NotificationResult> {
    if (!data.recipientPhone) {
      return {
        notificationId,
        channel: 'WHATSAPP',
        status: 'FAILED',
        error: 'No recipient phone provided',
      };
    }

    // In production, integrate with WhatsApp Business API
    logger.info('WhatsApp sent', {
      notificationId,
      to: data.recipientPhone,
    });

    return {
      notificationId,
      channel: 'WHATSAPP',
      status: 'SENT',
      deliveredAt: new Date(),
    };
  }

  /**
   * Send push notification
   */
  private async sendPush(
    notificationId: string,
    data: { title?: string; message: string }
  ): Promise<NotificationResult> {
    // In production, integrate with FCM, APNs, etc.
    logger.info('Push notification sent', { notificationId });

    return {
      notificationId,
      channel: 'PUSH',
      status: 'SENT',
      deliveredAt: new Date(),
    };
  }

  /**
   * Send in-app notification
   */
  private async sendInApp(
    notificationId: string,
    data: { title?: string; message: string }
  ): Promise<NotificationResult> {
    // In-app notifications are stored in database and retrieved by client
    return {
      notificationId,
      channel: 'IN_APP',
      status: 'SENT',
      deliveredAt: new Date(),
    };
  }

  /**
   * Render template with variables
   */
  private renderTemplate(template: string, variables: Record<string, unknown>): string {
    let result = template;
    for (const [key, value] of Object.entries(variables)) {
      result = result.replace(new RegExp(`{{${key}}}`, 'g'), String(value));
    }
    return result;
  }

  /**
   * Check if current time is in quiet hours
   */
  private isQuietHours(preferences: NotificationPreferences): boolean {
    if (!preferences.quietHours.enabled) return false;

    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    return currentTime >= preferences.quietHours.start && currentTime <= preferences.quietHours.end;
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const notificationService = new NotificationService();
