/**
 * BullMQ Job Queue Configuration
 * Background job processing for the ERP system
 */

import { Queue, Worker, Job, QueueEvents } from 'bullmq';
import { redisForQueue } from './redis';

// Use the queue-specific Redis connection (with maxRetriesPerRequest: null)
const redis = redisForQueue;

// Queue names
export const QUEUE_NAMES = {
  EMAIL: 'email-queue',
  NOTIFICATION: 'notification-queue',
  REPORT: 'report-queue',
  ANALYTICS: 'analytics-queue',
  IMPORT: 'import-queue',
  EXPORT: 'export-queue',
  WEBHOOK: 'webhook-queue',
  CLEANUP: 'cleanup-queue',
} as const;

// Job types
export interface EmailJobData {
  to: string;
  subject: string;
  template: string;
  data: Record<string, any>;
  attachments?: Array<{ filename: string; content: string; contentType: string }>;
}

export interface NotificationJobData {
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, any>;
}

export interface ReportJobData {
  reportId: string;
  type: string;
  format: 'pdf' | 'excel' | 'csv';
  filters: Record<string, any>;
  userId: string;
}

export interface AnalyticsJobData {
  type: 'daily' | 'weekly' | 'monthly';
  date: string;
}

export interface ImportJobData {
  type: string;
  filePath: string;
  userId: string;
  options: Record<string, any>;
}

export interface ExportJobData {
  type: string;
  entity: string;
  filters: Record<string, any>;
  format: 'csv' | 'excel' | 'json';
  userId: string;
}

export interface WebhookJobData {
  url: string;
  event: string;
  payload: Record<string, any>;
  attempt?: number;
}

// Queue configuration
const defaultQueueOptions = {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential' as const,
      delay: 1000,
    },
    removeOnComplete: {
      count: 1000,
      age: 24 * 3600, // 24 hours
    },
    removeOnFail: {
      count: 5000,
      age: 7 * 24 * 3600, // 7 days
    },
  },
};

// Create queues
export const emailQueue = new Queue<EmailJobData>(QUEUE_NAMES.EMAIL, defaultQueueOptions);
export const notificationQueue = new Queue<NotificationJobData>(QUEUE_NAMES.NOTIFICATION, defaultQueueOptions);
export const reportQueue = new Queue<ReportJobData>(QUEUE_NAMES.REPORT, defaultQueueOptions);
export const analyticsQueue = new Queue<AnalyticsJobData>(QUEUE_NAMES.ANALYTICS, defaultQueueOptions);
export const importQueue = new Queue<ImportJobData>(QUEUE_NAMES.IMPORT, defaultQueueOptions);
export const exportQueue = new Queue<ExportJobData>(QUEUE_NAMES.EXPORT, defaultQueueOptions);
export const webhookQueue = new Queue<WebhookJobData>(QUEUE_NAMES.WEBHOOK, defaultQueueOptions);

// Queue events
export const emailQueueEvents = new QueueEvents(QUEUE_NAMES.EMAIL, { connection: redis });
export const notificationQueueEvents = new QueueEvents(QUEUE_NAMES.NOTIFICATION, { connection: redis });
export const reportQueueEvents = new QueueEvents(QUEUE_NAMES.REPORT, { connection: redis });

/**
 * Queue Service - Helper functions to add jobs
 */
export class QueueService {
  /**
   * Add email job
   */
  static async sendEmail(data: EmailJobData, delay?: number): Promise<Job<EmailJobData>> {
    return emailQueue.add('send-email', data, {
      delay: delay || 0,
      priority: data.template === 'verification' ? 1 : 5,
    });
  }

  /**
   * Add notification job
   */
  static async sendNotification(data: NotificationJobData): Promise<Job<NotificationJobData>> {
    return notificationQueue.add('send-notification', data, {
      priority: 1,
    });
  }

  /**
   * Generate report
   */
  static async generateReport(data: ReportJobData): Promise<Job<ReportJobData>> {
    return reportQueue.add('generate-report', data, {
      priority: 5,
    });
  }

  /**
   * Run analytics aggregation
   */
  static async runAnalytics(data: AnalyticsJobData): Promise<Job<AnalyticsJobData>> {
    return analyticsQueue.add('run-analytics', data, {
      priority: 10,
    });
  }

  /**
   * Process import
   */
  static async processImport(data: ImportJobData): Promise<Job<ImportJobData>> {
    return importQueue.add('process-import', data, {
      priority: 5,
    });
  }

  /**
   * Process export
   */
  static async processExport(data: ExportJobData): Promise<Job<ExportJobData>> {
    return exportQueue.add('process-export', data, {
      priority: 5,
    });
  }

  /**
   * Send webhook
   */
  static async sendWebhook(data: WebhookJobData): Promise<Job<WebhookJobData>> {
    return webhookQueue.add('send-webhook', data, {
      attempts: 5,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
    });
  }

  /**
   * Get queue statistics
   */
  static async getQueueStats(queueName: string): Promise<{
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    delayed: number;
  }> {
    const queue = new Queue(queueName, { connection: redis });
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      queue.getWaitingCount(),
      queue.getActiveCount(),
      queue.getCompletedCount(),
      queue.getFailedCount(),
      queue.getDelayedCount(),
    ]);

    return { waiting, active, completed, failed, delayed };
  }

  /**
   * Get all queues statistics
   */
  static async getAllQueuesStats(): Promise<Record<string, any>> {
    const stats: Record<string, any> = {};
    for (const name of Object.values(QUEUE_NAMES)) {
      stats[name] = await this.getQueueStats(name);
    }
    return stats;
  }

  /**
   * Clear completed jobs from all queues
   */
  static async clearCompletedJobs(): Promise<void> {
    const queues = [emailQueue, notificationQueue, reportQueue, analyticsQueue, importQueue, exportQueue, webhookQueue];
    await Promise.all(queues.map(q => q.clean(0, 1000, 'completed')));
  }

  /**
   * Pause all queues
   */
  static async pauseAll(): Promise<void> {
    const queues = [emailQueue, notificationQueue, reportQueue, analyticsQueue, importQueue, exportQueue, webhookQueue];
    await Promise.all(queues.map(q => q.pause()));
  }

  /**
   * Resume all queues
   */
  static async resumeAll(): Promise<void> {
    const queues = [emailQueue, notificationQueue, reportQueue, analyticsQueue, importQueue, exportQueue, webhookQueue];
    await Promise.all(queues.map(q => q.resume()));
  }
}

/**
 * Job Processors - These will be used by workers
 */
export const jobProcessors = {
  /**
   * Process email job
   */
  async processEmail(job: Job<EmailJobData>): Promise<void> {
    console.log(`Processing email job ${job.id}:`, job.data.to);
    // Email sending logic will be implemented by email service
    // This is a placeholder for the worker
  },

  /**
   * Process notification job
   */
  async processNotification(job: Job<NotificationJobData>): Promise<void> {
    console.log(`Processing notification job ${job.id}:`, job.data.userId);
    // Notification logic will be implemented
  },

  /**
   * Process report generation job
   */
  async processReport(job: Job<ReportJobData>): Promise<string> {
    console.log(`Processing report job ${job.id}:`, job.data.type);
    // Report generation logic
    return `/reports/${job.data.reportId}.pdf`;
  },

  /**
   * Process analytics job
   */
  async processAnalytics(job: Job<AnalyticsJobData>): Promise<void> {
    console.log(`Processing analytics job ${job.id}:`, job.data.type);
    // Analytics aggregation logic
  },

  /**
   * Process import job
   */
  async processImport(job: Job<ImportJobData>): Promise<{ success: number; failed: number }> {
    console.log(`Processing import job ${job.id}:`, job.data.type);
    // Import logic
    return { success: 0, failed: 0 };
  },

  /**
   * Process export job
   */
  async processExport(job: Job<ExportJobData>): Promise<string> {
    console.log(`Processing export job ${job.id}:`, job.data.entity);
    // Export logic
    return `/exports/${job.id}.csv`;
  },

  /**
   * Process webhook job
   */
  async processWebhook(job: Job<WebhookJobData>): Promise<void> {
    console.log(`Processing webhook job ${job.id}:`, job.data.url);
    // Webhook sending logic
    const response = await fetch(job.data.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(job.data.payload),
    });
    
    if (!response.ok) {
      throw new Error(`Webhook failed with status ${response.status}`);
    }
  },
};

export default QueueService;
