/**
 * ============================================
 * ANALYTICS QUEUE - FIRE AND FORGET
 * ============================================
 * 
 * Analytics should never block user flows.
 * Uses BullMQ for background processing.
 */

import { Queue, Worker, Job } from 'bullmq';
import { redisForQueue } from '@/lib/redis';
import { db } from '@/lib/db';

// Use the queue-specific Redis connection (with maxRetriesPerRequest: null)
const redis = redisForQueue;

// ============================================
// Types
// ============================================

export interface AnalyticsJobData {
  type: string;
  entityType?: string;
  entityId?: string;
  userId?: string;
  data?: Record<string, unknown>;
  timestamp: number;
}

export interface AnalyticsAggregation {
  metric: string;
  dimension?: string;
  value: number;
  date: string;
  hour?: number;
}

// ============================================
// Queue Configuration
// ============================================

const QUEUE_NAME = 'analytics';

export const analyticsQueue = new Queue<AnalyticsJobData>(QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    removeOnComplete: 100,    // Keep last 100 completed jobs
    removeOnFail: 50,         // Keep last 50 failed jobs
    attempts: 3,              // Retry 3 times
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
  },
});

// ============================================
// Job Processors
// ============================================

async function processPageView(job: Job<AnalyticsJobData>): Promise<void> {
  const { userId, data, timestamp } = job.data;
  
  // Aggregate page views by hour
  const date = new Date(timestamp);
  const dateStr = date.toISOString().split('T')[0];
  const hour = date.getHours();

  await db.pageView.create({
    data: {
      userId,
      path: data?.path as string,
      duration: data?.duration as number,
      date: dateStr,
      hour,
      createdAt: new Date(timestamp),
    },
  }).catch(() => {
    // Ignore errors - fire and forget
  });
}

async function processLeadEvent(job: Job<AnalyticsJobData>): Promise<void> {
  const { type, entityId, userId, data, timestamp } = job.data;
  
  await db.leadEvent.create({
    data: {
      leadId: entityId!,
      type,
      userId,
      oldStage: data?.oldStage as string,
      newStage: data?.newStage as string,
      notes: data?.notes as string,
      createdAt: new Date(timestamp),
    },
  }).catch(() => {});
}

async function processBookingEvent(job: Job<AnalyticsJobData>): Promise<void> {
  const { type, entityId, userId, data, timestamp } = job.data;
  
  await db.bookingEvent.create({
    data: {
      bookingId: entityId!,
      type,
      userId,
      amount: data?.amount as number,
      status: data?.status as string,
      createdAt: new Date(timestamp),
    },
  }).catch(() => {});
}

async function processPaymentEvent(job: Job<AnalyticsJobData>): Promise<void> {
  const { type, entityId, userId, data, timestamp } = job.data;
  
  // Update daily revenue aggregation
  const date = new Date(timestamp).toISOString().split('T')[0];
  
  await db.$executeRaw`
    INSERT INTO daily_revenue (date, total_amount, payment_count, created_at, updated_at)
    VALUES (${date}, ${data?.amount || 0}, 1, NOW(), NOW())
    ON CONFLICT (date) DO UPDATE SET
      total_amount = daily_revenue.total_amount + ${data?.amount || 0},
      payment_count = daily_revenue.payment_count + 1,
      updated_at = NOW()
  `.catch(() => {});
}

async function processSearchEvent(job: Job<AnalyticsJobData>): Promise<void> {
  const { userId, data, timestamp } = job.data;
  
  await db.searchLog.create({
    data: {
      userId,
      query: data?.query as string,
      results: data?.results as number,
      clicked: data?.clicked as boolean,
      clickedId: data?.clickedId as string,
      createdAt: new Date(timestamp),
    },
  }).catch(() => {});
}

async function processApiMetric(job: Job<AnalyticsJobData>): Promise<void> {
  const { type, data, timestamp } = job.data;
  
  const date = new Date(timestamp);
  const dateStr = date.toISOString().split('T')[0];
  const hour = date.getHours();

  await db.apiMetric.create({
    data: {
      endpoint: data?.endpoint as string,
      method: data?.method as string,
      statusCode: data?.statusCode as number,
      duration: data?.duration as number,
      userId: data?.userId as string,
      date: dateStr,
      hour,
      createdAt: date,
    },
  }).catch(() => {});
}

// ============================================
// Worker
// ============================================

const worker = new Worker<AnalyticsJobData>(
  QUEUE_NAME,
  async (job) => {
    const { type } = job.data;

    switch (type) {
      case 'page_view':
        await processPageView(job);
        break;
      case 'lead_stage_change':
      case 'lead_created':
      case 'lead_updated':
        await processLeadEvent(job);
        break;
      case 'booking_created':
      case 'booking_updated':
      case 'booking_cancelled':
        await processBookingEvent(job);
        break;
      case 'payment_received':
      case 'payment_failed':
        await processPaymentEvent(job);
        break;
      case 'search':
        await processSearchEvent(job);
        break;
      case 'api_request':
        await processApiMetric(job);
        break;
      default:
        console.warn(`[AnalyticsQueue] Unknown event type: ${type}`);
    }
  },
  {
    connection: redis,
    concurrency: 5, // Process 5 jobs at a time
  }
);

worker.on('completed', () => {
  // Job completed - silent in production
});

worker.on('failed', () => {
  // Job failed - silent (Redis may be unavailable)
});

// Handle worker errors (connection issues, etc.)
worker.on('error', () => {
  // Silent - Redis may be unavailable
});

// Handle queue errors
analyticsQueue.on('error', () => {
  // Silent - Redis may be unavailable
});

// ============================================
// Public API
// ============================================

export const AnalyticsQueue = {
  /**
   * Track an analytics event (fire and forget)
   */
  async track(
    type: string,
    options?: {
      entityType?: string;
      entityId?: string;
      userId?: string;
      data?: Record<string, unknown>;
    }
  ): Promise<void> {
    try {
      await analyticsQueue.add('analytics-event', {
        type,
        entityType: options?.entityType,
        entityId: options?.entityId,
        userId: options?.userId,
        data: options?.data,
        timestamp: Date.now(),
      });
    } catch {
      // Silently fail - analytics should never block
    }
  },

  /**
   * Track page view
   */
  async trackPageView(
    userId: string | undefined,
    path: string,
    duration?: number
  ): Promise<void> {
    await this.track('page_view', {
      userId,
      data: { path, duration },
    });
  },

  /**
   * Track lead event
   */
  async trackLeadEvent(
    type: string,
    leadId: string,
    userId: string,
    data?: Record<string, unknown>
  ): Promise<void> {
    await this.track(type, {
      entityType: 'lead',
      entityId: leadId,
      userId,
      data,
    });
  },

  /**
   * Track booking event
   */
  async trackBookingEvent(
    type: string,
    bookingId: string,
    userId: string,
    data?: Record<string, unknown>
  ): Promise<void> {
    await this.track(type, {
      entityType: 'booking',
      entityId: bookingId,
      userId,
      data,
    });
  },

  /**
   * Track payment event
   */
  async trackPaymentEvent(
    type: string,
    paymentId: string,
    amount: number,
    userId?: string
  ): Promise<void> {
    await this.track(type, {
      entityType: 'payment',
      entityId: paymentId,
      userId,
      data: { amount },
    });
  },

  /**
   * Track search event
   */
  async trackSearch(
    query: string,
    results: number,
    userId?: string
  ): Promise<void> {
    await this.track('search', {
      userId,
      data: { query, results },
    });
  },

  /**
   * Track API metrics
   */
  async trackApiRequest(
    endpoint: string,
    method: string,
    statusCode: number,
    duration: number,
    userId?: string
  ): Promise<void> {
    await this.track('api_request', {
      userId,
      data: { endpoint, method, statusCode, duration, userId },
    });
  },

  /**
   * Get queue stats
   */
  async getStats(): Promise<{
    waiting: number;
    active: number;
    completed: number;
    failed: number;
  }> {
    const [waiting, active, completed, failed] = await Promise.all([
      analyticsQueue.getWaitingCount(),
      analyticsQueue.getActiveCount(),
      analyticsQueue.getCompletedCount(),
      analyticsQueue.getFailedCount(),
    ]);

    return { waiting, active, completed, failed };
  },

  /**
   * Graceful shutdown
   */
  async close(): Promise<void> {
    await worker.close();
    await analyticsQueue.close();
  },
};

export default AnalyticsQueue;
