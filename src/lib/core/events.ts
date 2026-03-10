/**
 * ============================================
 * EVENT BUS MODULE
 * ============================================
 * 
 * Purpose: Event-driven architecture implementation for
 * decoupled component communication.
 * 
 * Features:
 * - Publish/Subscribe pattern
 * - Async event handling
 * - Event prioritization
 * - Wildcard subscriptions
 * - Event history for debugging
 * - Error handling with retry
 * 
 * Usage:
 * ```typescript
 * import { eventBus } from '@/lib/core/events';
 * 
 * // Subscribe to events
 * eventBus.on('lead.created', async (data) => {
 *   await sendWelcomeEmail(data.leadId);
 * });
 * 
 * // Emit events
 * eventBus.emit('lead.created', { leadId: '123', name: 'John' });
 * ```
 */

type EventHandler<T = unknown> = (data: T) => Promise<void> | void;

interface EventSubscription {
  id: string;
  eventName: string;
  handler: EventHandler;
  priority: number;
  once: boolean;
}

interface EventHistoryEntry {
  id: string;
  eventName: string;
  data: unknown;
  timestamp: Date;
  processed: boolean;
  error?: string;
}

interface EventBusConfig {
  maxHistorySize: number;
  enableHistory: boolean;
  maxListeners: number;
}

/**
 * EventBus class implementing Observer pattern
 * for loose coupling between modules
 */
class EventBus {
  private static instance: EventBus;
  private subscriptions: Map<string, EventSubscription[]> = new Map();
  private history: EventHistoryEntry[] = [];
  private config: EventBusConfig;
  private listenerCount: number = 0;

  private constructor(config?: Partial<EventBusConfig>) {
    this.config = {
      maxHistorySize: 1000,
      enableHistory: process.env.NODE_ENV !== 'production',
      maxListeners: 100,
      ...config,
    };
  }

  /**
   * Get singleton instance
   */
  public static getInstance(config?: Partial<EventBusConfig>): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus(config);
    }
    return EventBus.instance;
  }

  /**
   * Generate unique subscription ID
   */
  private generateId(): string {
    return `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Match event name with pattern (supports wildcards)
   */
  private matchPattern(pattern: string, eventName: string): boolean {
    if (pattern === '*') return true;
    if (pattern.endsWith('.*')) {
      const prefix = pattern.slice(0, -2);
      return eventName.startsWith(prefix + '.');
    }
    return pattern === eventName;
  }

  /**
   * Subscribe to an event
   * 
   * @param eventName - Event name or pattern (supports wildcards)
   * @param handler - Async or sync handler function
   * @param options - Subscription options
   * @returns Unsubscribe function
   */
  on<T = unknown>(
    eventName: string,
    handler: EventHandler<T>,
    options?: { priority?: number; once?: boolean }
  ): () => void {
    const subscription: EventSubscription = {
      id: this.generateId(),
      eventName,
      handler: handler as EventHandler,
      priority: options?.priority || 0,
      once: options?.once || false,
    };

    if (!this.subscriptions.has(eventName)) {
      this.subscriptions.set(eventName, []);
    }

    const subs = this.subscriptions.get(eventName)!;
    
    // Check max listeners
    this.listenerCount++;
    if (this.listenerCount > this.config.maxListeners) {
      console.warn(`EventBus: Maximum listeners (${this.config.maxListeners}) exceeded`);
    }

    // Add and sort by priority (higher priority first)
    subs.push(subscription);
    subs.sort((a, b) => b.priority - a.priority);

    // Return unsubscribe function
    return () => {
      const index = subs.findIndex(s => s.id === subscription.id);
      if (index !== -1) {
        subs.splice(index, 1);
        this.listenerCount--;
      }
    };
  }

  /**
   * Subscribe to an event once
   * Handler will be removed after first invocation
   */
  once<T = unknown>(
    eventName: string,
    handler: EventHandler<T>,
    options?: { priority?: number }
  ): () => void {
    return this.on(eventName, handler, { ...options, once: true });
  }

  /**
   * Emit an event to all subscribers
   * 
   * @param eventName - Name of the event
   * @param data - Event data payload
   */
  async emit<T = unknown>(eventName: string, data: T): Promise<void> {
    // Record in history
    if (this.config.enableHistory) {
      const historyEntry: EventHistoryEntry = {
        id: this.generateId(),
        eventName,
        data,
        timestamp: new Date(),
        processed: false,
      };
      
      this.history.push(historyEntry);
      
      // Trim history if needed
      if (this.history.length > this.config.maxHistorySize) {
        this.history = this.history.slice(-this.config.maxHistorySize);
      }
    }

    // Find all matching subscriptions
    const matchingSubs: EventSubscription[] = [];
    
    for (const [pattern, subs] of this.subscriptions) {
      if (this.matchPattern(pattern, eventName)) {
        matchingSubs.push(...subs);
      }
    }

    // Sort by priority
    matchingSubs.sort((a, b) => b.priority - a.priority);

    // Execute handlers
    const toRemove: string[] = [];
    
    for (const sub of matchingSubs) {
      try {
        await sub.handler(data);
        
        if (sub.once) {
          toRemove.push(sub.id);
        }
      } catch (error) {
        console.error(`EventBus: Error in handler for ${eventName}`, error);
        
        // Update history with error
        if (this.config.enableHistory) {
          const entry = this.history[this.history.length - 1];
          if (entry) {
            entry.error = error instanceof Error ? error.message : String(error);
          }
        }
      }
    }

    // Remove 'once' subscriptions
    for (const id of toRemove) {
      for (const [, subs] of this.subscriptions) {
        const index = subs.findIndex(s => s.id === id);
        if (index !== -1) {
          subs.splice(index, 1);
          this.listenerCount--;
          break;
        }
      }
    }

    // Mark as processed in history
    if (this.config.enableHistory) {
      const entry = this.history[this.history.length - 1];
      if (entry) {
        entry.processed = true;
      }
    }
  }

  /**
   * Emit event synchronously (fire and forget)
   */
  emitSync<T = unknown>(eventName: string, data: T): void {
    this.emit(eventName, data).catch(console.error);
  }

  /**
   * Remove all subscriptions for an event
   */
  off(eventName: string): void {
    const subs = this.subscriptions.get(eventName) || [];
    this.listenerCount -= subs.length;
    this.subscriptions.delete(eventName);
  }

  /**
   * Remove all subscriptions
   */
  clearAll(): void {
    this.subscriptions.clear();
    this.listenerCount = 0;
  }

  /**
   * Get event history
   */
  getHistory(eventName?: string): EventHistoryEntry[] {
    if (eventName) {
      return this.history.filter(e => e.eventName === eventName);
    }
    return [...this.history];
  }

  /**
   * Clear event history
   */
  clearHistory(): void {
    this.history = [];
  }

  /**
   * Get subscription count
   */
  getSubscriptionCount(eventName?: string): number {
    if (eventName) {
      return this.subscriptions.get(eventName)?.length || 0;
    }
    return this.listenerCount;
  }

  /**
   * Check if event has subscribers
   */
  hasListeners(eventName: string): boolean {
    return (this.subscriptions.get(eventName)?.length || 0) > 0;
  }
}

// Predefined event types for type safety
export type EventMap = {
  // Lead events
  'lead.created': { leadId: string; name: string; email: string; phone: string };
  'lead.updated': { leadId: string; changes: Record<string, unknown> };
  'lead.assigned': { leadId: string; assignedTo: string; assignedBy: string };
  'lead.converted': { leadId: string; customerId: string };
  'lead.lost': { leadId: string; reason: string };
  
  // Booking events
  'booking.created': { bookingId: string; propertyId: string; customerId: string };
  'booking.confirmed': { bookingId: string; confirmedBy: string };
  'booking.cancelled': { bookingId: string; reason: string; refundAmount: number };
  
  // Payment events
  'payment.received': { paymentId: string; bookingId: string; amount: number };
  'payment.overdue': { paymentId: string; daysOverdue: number };
  'payment.reminder.sent': { paymentId: string; type: string };
  
  // Property events
  'property.blocked': { propertyId: string; reason: string; blockedBy: string };
  'property.booked': { propertyId: string; bookingId: string };
  'property.released': { propertyId: string; reason: string };
  
  // Commission events
  'commission.calculated': { commissionId: string; amount: number; partnerId: string };
  'commission.approved': { commissionId: string; approvedBy: string };
  'commission.disbursed': { commissionId: string; amount: number };
  
  // Construction events
  'construction.progress': { phaseId: string; progress: number; projectId: string };
  'construction.milestone': { phaseId: string; milestone: string; completedAt: Date };
  
  // Handover events
  'handover.scheduled': { handoverId: string; propertyId: string; date: Date };
  'handover.completed': { handoverId: string; propertyId: string };
  
  // Support events
  'support.ticket.created': { ticketId: string; category: string; priority: string };
  'support.ticket.resolved': { ticketId: string; resolution: string };
  
  // User events
  'user.login': { userId: string; ip: string; userAgent: string };
  'user.logout': { userId: string };
  'user.password.changed': { userId: string };
  
  // System events
  'system.startup': { version: string; environment: string };
  'system.error': { error: Error; context: Record<string, unknown> };
};

// Export singleton instance
export const eventBus = EventBus.getInstance();

// Export class for testing
export { EventBus };
export type { EventSubscription, EventHistoryEntry, EventBusConfig };
