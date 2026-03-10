/**
 * ============================================
 * WORKFLOW SERVICE
 * ============================================
 * 
 * Purpose: Business logic layer for Workflow Automation
 * 
 * Features:
 * - Workflow definition and management
 * - Trigger-based execution
 * - Action automation
 * - Rule engine
 * - Scheduled tasks
 * 
 * @module services/workflow.service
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
 * Workflow trigger type
 */
export type WorkflowTriggerType =
  | 'EVENT' // Triggered by system events
  | 'SCHEDULE' // Scheduled time-based
  | 'CONDITION' // Condition-based
  | 'MANUAL'; // Manually triggered

/**
 * Workflow status
 */
export type WorkflowStatus = 'ACTIVE' | 'INACTIVE' | 'DRAFT' | 'ARCHIVED';

/**
 * Trigger condition
 */
export interface TriggerCondition {
  field: string;
  operator: 'equals' | 'notEquals' | 'contains' | 'greaterThan' | 'lessThan' | 'in' | 'notIn' | 'exists';
  value: unknown;
}

/**
 * Workflow trigger
 */
export interface WorkflowTrigger {
  type: WorkflowTriggerType;
  eventName?: string; // For EVENT type
  schedule?: {
    frequency: 'ONCE' | 'DAILY' | 'WEEKLY' | 'MONTHLY';
    time?: string;
    dayOfWeek?: number;
    dayOfMonth?: number;
  };
  conditions?: TriggerCondition[];
}

/**
 * Workflow action
 */
export interface WorkflowAction {
  id: string;
  type: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'UPDATE_FIELD' | 'CREATE_TASK' | 'NOTIFY_USER' | 'WEBHOOK' | 'CUSTOM';
  config: Record<string, unknown>;
  order: number;
  delay?: number; // Delay in minutes
}

/**
 * Workflow definition
 */
export interface WorkflowDefinition {
  id: string;
  name: string;
  code: string;
  description?: string;
  module: string; // e.g., 'leads', 'bookings', 'payments'
  status: WorkflowStatus;
  trigger: WorkflowTrigger;
  actions: WorkflowAction[];
  conditions?: TriggerCondition[];
  priority: number;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Workflow execution record
 */
export interface WorkflowExecution {
  id: string;
  workflowId: string;
  triggerType: string;
  triggerData: Record<string, unknown>;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  startedAt: Date;
  completedAt?: Date;
  actionsExecuted: number;
  errors?: string[];
  entityId?: string;
  entityType?: string;
}

/**
 * Create workflow input
 */
export interface CreateWorkflowInput {
  name: string;
  code: string;
  description?: string;
  module: string;
  trigger: WorkflowTrigger;
  actions: Omit<WorkflowAction, 'id'>[];
  conditions?: TriggerCondition[];
  priority?: number;
}

/**
 * Update workflow input
 */
export interface UpdateWorkflowInput {
  name?: string;
  description?: string;
  status?: WorkflowStatus;
  trigger?: WorkflowTrigger;
  actions?: WorkflowAction[];
  conditions?: TriggerCondition[];
  priority?: number;
}

/**
 * Execute workflow input
 */
export interface ExecuteWorkflowInput {
  workflowId?: string;
  workflowCode?: string;
  triggerType: WorkflowTriggerType;
  triggerData: Record<string, unknown>;
  entityId?: string;
  entityType?: string;
}

// ============================================
// PREDEFINED WORKFLOW TEMPLATES
// ============================================

const WORKFLOW_TEMPLATES: CreateWorkflowInput[] = [
  {
    name: 'New Lead Assignment',
    code: 'NEW_LEAD_ASSIGNMENT',
    module: 'leads',
    trigger: {
      type: 'EVENT',
      eventName: 'lead.created',
    },
    actions: [
      {
        type: 'NOTIFY_USER',
        config: { template: 'NEW_LEAD_ASSIGNED', recipients: ['sales_manager'] },
        order: 1,
      },
    ],
    priority: 10,
  },
  {
    name: 'Lead Follow-up Reminder',
    code: 'LEAD_FOLLOWUP_REMINDER',
    module: 'leads',
    trigger: {
      type: 'SCHEDULE',
      schedule: { frequency: 'DAILY', time: '09:00' },
    },
    conditions: [
      { field: 'nextFollowUp', operator: 'lessThan', value: new Date() },
      { field: 'status', operator: 'notEquals', value: 'BOOKED' },
    ],
    actions: [
      {
        type: 'NOTIFY_USER',
        config: { template: 'FOLLOW_UP_DUE', recipients: ['assigned_user'] },
        order: 1,
      },
    ],
    priority: 5,
  },
  {
    name: 'Booking Confirmation Email',
    code: 'BOOKING_CONFIRMATION_EMAIL',
    module: 'bookings',
    trigger: {
      type: 'EVENT',
      eventName: 'booking.confirmed',
    },
    actions: [
      {
        type: 'EMAIL',
        config: { template: 'BOOKING_CONFIRMATION', to: '{{customer.email}}' },
        order: 1,
      },
      {
        type: 'SMS',
        config: { template: 'BOOKING_SMS', to: '{{customer.phone}}' },
        order: 2,
      },
    ],
    priority: 10,
  },
  {
    name: 'Payment Overdue Alert',
    code: 'PAYMENT_OVERDUE_ALERT',
    module: 'payments',
    trigger: {
      type: 'SCHEDULE',
      schedule: { frequency: 'DAILY', time: '10:00' },
    },
    conditions: [
      { field: 'dueDate', operator: 'lessThan', value: new Date() },
      { field: 'status', operator: 'equals', value: 'PENDING' },
    ],
    actions: [
      {
        type: 'EMAIL',
        config: { template: 'PAYMENT_OVERDUE', to: '{{customer.email}}' },
        order: 1,
      },
      {
        type: 'NOTIFY_USER',
        config: { template: 'PAYMENT_OVERDUE_ALERT', recipients: ['sales_person', 'manager'] },
        order: 2,
      },
    ],
    priority: 8,
  },
  {
    name: 'Commission Approval Notification',
    code: 'COMMISSION_APPROVAL_NEEDED',
    module: 'commissions',
    trigger: {
      type: 'EVENT',
      eventName: 'commission.created',
    },
    actions: [
      {
        type: 'NOTIFY_USER',
        config: { template: 'COMMISSION_APPROVAL', recipients: ['finance_manager'] },
        order: 1,
      },
    ],
    priority: 7,
  },
  {
    name: 'Property Block Expiry Alert',
    code: 'PROPERTY_BLOCK_EXPIRY',
    module: 'properties',
    trigger: {
      type: 'SCHEDULE',
      schedule: { frequency: 'DAILY', time: '08:00' },
    },
    conditions: [
      { field: 'status', operator: 'equals', value: 'BLOCKED' },
      { field: 'blockExpiry', operator: 'lessThan', value: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    ],
    actions: [
      {
        type: 'NOTIFY_USER',
        config: { template: 'BLOCK_EXPIRING', recipients: ['sales_manager'] },
        order: 1,
      },
    ],
    priority: 9,
  },
  {
    name: 'Site Visit Reminder',
    code: 'SITE_VISIT_REMINDER',
    module: 'leads',
    trigger: {
      type: 'SCHEDULE',
      schedule: { frequency: 'DAILY', time: '08:00' },
    },
    conditions: [
      { field: 'scheduledDate', operator: 'equals', value: new Date() },
      { field: 'status', operator: 'equals', value: 'SCHEDULED' },
    ],
    actions: [
      {
        type: 'SMS',
        config: { template: 'SITE_VISIT_REMINDER', to: '{{customer.phone}}' },
        order: 1,
      },
      {
        type: 'NOTIFY_USER',
        config: { template: 'SITE_VISIT_TODAY', recipients: ['assigned_user'] },
        order: 2,
      },
    ],
    priority: 6,
  },
  {
    name: 'Handover Preparation Workflow',
    code: 'HANDOVER_PREPARATION',
    module: 'handover',
    trigger: {
      type: 'CONDITION',
      conditions: [
        { field: 'booking.status', operator: 'equals', value: 'AGREEMENT_SIGNED' },
        { field: 'property.possessionDate', operator: 'lessThan', value: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
      ],
    },
    actions: [
      {
        type: 'CREATE_TASK',
        config: { title: 'Prepare Handover Documents', assignTo: 'operations_team' },
        order: 1,
      },
      {
        type: 'NOTIFY_USER',
        config: { template: 'HANDOVER_UPCOMING', recipients: ['operations_manager'] },
        order: 2,
      },
    ],
    priority: 5,
  },
];

// ============================================
// WORKFLOW SERVICE CLASS
// ============================================

export class WorkflowService {
  private cachePrefix = 'workflow';
  private cacheTTL = 300;

  // ============================================
  // WORKFLOW MANAGEMENT
  // ============================================

  /**
   * Create workflow
   */
  async createWorkflow(input: CreateWorkflowInput, userId?: string): Promise<WorkflowDefinition> {
    const id = generateId('WF');
    const actions = input.actions.map((action, index) => ({
      ...action,
      id: generateId('ACT'),
      order: action.order || index + 1,
    }));

    const workflow = await db.workflow.create({
      data: {
        id,
        name: input.name,
        code: input.code,
        description: input.description,
        module: input.module,
        status: 'DRAFT',
        trigger: JSON.stringify(input.trigger),
        actions: JSON.stringify(actions),
        conditions: JSON.stringify(input.conditions || []),
        priority: input.priority || 5,
        createdBy: userId,
      },
    });

    logger.info('Workflow created', { workflowId: id, code: input.code });

    return this.mapToDefinition(workflow);
  }

  /**
   * Get workflow by ID or code
   */
  async getWorkflow(idOrCode: string): Promise<WorkflowDefinition | null> {
    const cacheKey = `${this.cachePrefix}:${idOrCode}`;
    const cached = await cache.get<WorkflowDefinition>(cacheKey);

    if (cached) return cached;

    const workflow = await db.workflow.findFirst({
      where: {
        OR: [{ id: idOrCode }, { code: idOrCode }],
      },
    });

    if (!workflow) return null;

    const definition = this.mapToDefinition(workflow);
    await cache.set(cacheKey, definition, this.cacheTTL);

    return definition;
  }

  /**
   * Get all workflows
   */
  async getWorkflows(module?: string, status?: WorkflowStatus): Promise<WorkflowDefinition[]> {
    const where: Record<string, unknown> = {};
    if (module) where.module = module;
    if (status) where.status = status;

    const workflows = await db.workflow.findMany({
      where,
      orderBy: { priority: 'desc' },
    });

    return workflows.map(this.mapToDefinition);
  }

  /**
   * Update workflow
   */
  async updateWorkflow(id: string, input: UpdateWorkflowInput): Promise<WorkflowDefinition> {
    const updateData: Record<string, unknown> = { updatedAt: new Date() };

    if (input.name) updateData.name = input.name;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.status) updateData.status = input.status;
    if (input.trigger) updateData.trigger = JSON.stringify(input.trigger);
    if (input.actions) updateData.actions = JSON.stringify(input.actions);
    if (input.conditions) updateData.conditions = JSON.stringify(input.conditions);
    if (input.priority !== undefined) updateData.priority = input.priority;

    const workflow = await db.workflow.update({
      where: { id },
      data: updateData,
    });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);
    await cache.delete(`${this.cachePrefix}:${workflow.code}`);

    logger.info('Workflow updated', { workflowId: id });

    return this.mapToDefinition(workflow);
  }

  /**
   * Activate workflow
   */
  async activateWorkflow(id: string): Promise<WorkflowDefinition> {
    const workflow = await this.updateWorkflow(id, { status: 'ACTIVE' });

    // Subscribe to events if event-triggered
    if (workflow.trigger.type === 'EVENT' && workflow.trigger.eventName) {
      eventBus.subscribe(workflow.trigger.eventName, async (data) => {
        await this.executeWorkflow({
          workflowId: id,
          triggerType: 'EVENT',
          triggerData: data,
        });
      });
    }

    logger.info('Workflow activated', { workflowId: id });

    return workflow;
  }

  /**
   * Deactivate workflow
   */
  async deactivateWorkflow(id: string): Promise<WorkflowDefinition> {
    return this.updateWorkflow(id, { status: 'INACTIVE' });
  }

  /**
   * Delete workflow
   */
  async deleteWorkflow(id: string): Promise<void> {
    await db.workflow.delete({ where: { id } });

    // Invalidate cache
    await cache.delete(`${this.cachePrefix}:${id}`);

    logger.info('Workflow deleted', { workflowId: id });
  }

  // ============================================
  // WORKFLOW EXECUTION
  // ============================================

  /**
   * Execute workflow
   */
  async executeWorkflow(input: ExecuteWorkflowInput): Promise<WorkflowExecution> {
    const { workflowId, workflowCode, triggerType, triggerData, entityId, entityType } = input;

    // Get workflow
    const workflow = await this.getWorkflow(workflowId || workflowCode || '');
    if (!workflow) {
      throw new Error(`Workflow not found: ${workflowId || workflowCode}`);
    }

    if (workflow.status !== 'ACTIVE') {
      throw new Error(`Workflow is not active: ${workflow.code}`);
    }

    // Create execution record
    const executionId = generateId('EXE');
    const execution = await db.workflowExecution.create({
      data: {
        id: executionId,
        workflowId: workflow.id,
        triggerType,
        triggerData: JSON.stringify(triggerData),
        status: 'RUNNING',
        startedAt: new Date(),
        entityId,
        entityType,
        actionsExecuted: 0,
      },
    });

    try {
      // Evaluate conditions
      if (workflow.conditions && workflow.conditions.length > 0) {
        const conditionsMet = await this.evaluateConditions(workflow.conditions, triggerData);
        if (!conditionsMet) {
          await this.completeExecution(executionId, 'COMPLETED', 0, ['Conditions not met']);
          return this.getExecution(executionId);
        }
      }

      // Execute actions
      const sortedActions = [...workflow.actions].sort((a, b) => a.order - b.order);
      let actionsExecuted = 0;
      const errors: string[] = [];

      for (const action of sortedActions) {
        try {
          await this.executeAction(action, triggerData);
          actionsExecuted++;
        } catch (error) {
          errors.push(`Action ${action.id} failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
          logger.error('Action execution failed', {
            actionId: action.id,
            workflowId: workflow.id,
            error,
          });
        }
      }

      await this.completeExecution(executionId, 'COMPLETED', actionsExecuted, errors);

      logger.info('Workflow executed', {
        workflowId: workflow.id,
        executionId,
        actionsExecuted,
      });

      return this.getExecution(executionId);
    } catch (error) {
      await this.completeExecution(executionId, 'FAILED', 0, [error instanceof Error ? error.message : 'Unknown error']);

      throw error;
    }
  }

  /**
   * Execute action
   */
  private async executeAction(action: WorkflowAction, data: Record<string, unknown>): Promise<void> {
    switch (action.type) {
      case 'EMAIL':
        await this.executeEmailAction(action.config, data);
        break;
      case 'SMS':
        await this.executeSMSAction(action.config, data);
        break;
      case 'WHATSAPP':
        await this.executeWhatsAppAction(action.config, data);
        break;
      case 'NOTIFY_USER':
        await this.executeNotifyAction(action.config, data);
        break;
      case 'UPDATE_FIELD':
        await this.executeUpdateAction(action.config, data);
        break;
      case 'CREATE_TASK':
        await this.executeCreateTaskAction(action.config, data);
        break;
      case 'WEBHOOK':
        await this.executeWebhookAction(action.config, data);
        break;
      default:
        logger.warn('Unknown action type', { actionType: action.type });
    }
  }

  /**
   * Execute email action
   */
  private async executeEmailAction(config: Record<string, unknown>, data: Record<string, unknown>): Promise<void> {
    const to = this.interpolateString(config.to as string, data);
    const template = config.template as string;

    logger.info('Email action executed', { to, template });
    // In production, integrate with email service
  }

  /**
   * Execute SMS action
   */
  private async executeSMSAction(config: Record<string, unknown>, data: Record<string, unknown>): Promise<void> {
    const to = this.interpolateString(config.to as string, data);
    const template = config.template as string;

    logger.info('SMS action executed', { to, template });
    // In production, integrate with SMS gateway
  }

  /**
   * Execute WhatsApp action
   */
  private async executeWhatsAppAction(config: Record<string, unknown>, data: Record<string, unknown>): Promise<void> {
    const to = this.interpolateString(config.to as string, data);
    const template = config.template as string;

    logger.info('WhatsApp action executed', { to, template });
    // In production, integrate with WhatsApp Business API
  }

  /**
   * Execute notify action
   */
  private async executeNotifyAction(config: Record<string, unknown>, data: Record<string, unknown>): Promise<void> {
    const template = config.template as string;
    const recipients = config.recipients as string[];

    logger.info('Notify action executed', { template, recipients });
    // In production, create in-app notifications
  }

  /**
   * Execute update action
   */
  private async executeUpdateAction(config: Record<string, unknown>, data: Record<string, unknown>): Promise<void> {
    const entity = config.entity as string;
    const entityId = this.interpolateString(config.entityId as string, data);
    const field = config.field as string;
    const value = this.interpolateString(config.value as string, data);

    logger.info('Update action executed', { entity, entityId, field, value });
    // In production, update the database
  }

  /**
   * Execute create task action
   */
  private async executeCreateTaskAction(config: Record<string, unknown>, data: Record<string, unknown>): Promise<void> {
    const title = this.interpolateString(config.title as string, data);
    const assignTo = config.assignTo as string;

    logger.info('Create task action executed', { title, assignTo });
    // In production, create task in database
  }

  /**
   * Execute webhook action
   */
  private async executeWebhookAction(config: Record<string, unknown>, data: Record<string, unknown>): Promise<void> {
    const url = config.url as string;
    const method = (config.method as string) || 'POST';

    logger.info('Webhook action executed', { url, method });
    // In production, make HTTP request
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  /**
   * Map database record to definition
   */
  private mapToDefinition(workflow: Record<string, unknown>): WorkflowDefinition {
    return {
      id: workflow.id as string,
      name: workflow.name as string,
      code: workflow.code as string,
      description: workflow.description as string | undefined,
      module: workflow.module as string,
      status: workflow.status as WorkflowStatus,
      trigger: JSON.parse(workflow.trigger as string) as WorkflowTrigger,
      actions: JSON.parse(workflow.actions as string) as WorkflowAction[],
      conditions: JSON.parse(workflow.conditions as string) as TriggerCondition[] | undefined,
      priority: workflow.priority as number,
      createdBy: workflow.createdBy as string | undefined,
      createdAt: workflow.createdAt as Date,
      updatedAt: workflow.updatedAt as Date,
    };
  }

  /**
   * Evaluate conditions
   */
  private async evaluateConditions(
    conditions: TriggerCondition[],
    data: Record<string, unknown>
  ): Promise<boolean> {
    for (const condition of conditions) {
      const fieldValue = this.getNestedValue(data, condition.field);

      switch (condition.operator) {
        case 'equals':
          if (fieldValue !== condition.value) return false;
          break;
        case 'notEquals':
          if (fieldValue === condition.value) return false;
          break;
        case 'contains':
          if (!String(fieldValue).includes(String(condition.value))) return false;
          break;
        case 'greaterThan':
          if (!(Number(fieldValue) > Number(condition.value))) return false;
          break;
        case 'lessThan':
          if (!(Number(fieldValue) < Number(condition.value))) return false;
          break;
        case 'in':
          if (!Array.isArray(condition.value) || !condition.value.includes(fieldValue)) return false;
          break;
        case 'notIn':
          if (Array.isArray(condition.value) && condition.value.includes(fieldValue)) return false;
          break;
        case 'exists':
          if (fieldValue === undefined || fieldValue === null) return false;
          break;
      }
    }

    return true;
  }

  /**
   * Get nested value from object
   */
  private getNestedValue(obj: Record<string, unknown>, path: string): unknown {
    return path.split('.').reduce((current, key) => {
      return current && typeof current === 'object' ? (current as Record<string, unknown>)[key] : undefined;
    }, obj as unknown);
  }

  /**
   * Interpolate string with data
   */
  private interpolateString(template: string, data: Record<string, unknown>): string {
    return template.replace(/\{\{([^}]+)\}\}/g, (_, path) => {
      const value = this.getNestedValue(data, path.trim());
      return value !== undefined ? String(value) : '';
    });
  }

  /**
   * Complete execution
   */
  private async completeExecution(
    id: string,
    status: 'COMPLETED' | 'FAILED',
    actionsExecuted: number,
    errors?: string[]
  ): Promise<void> {
    await db.workflowExecution.update({
      where: { id },
      data: {
        status,
        completedAt: new Date(),
        actionsExecuted,
        errors: errors ? JSON.stringify(errors) : null,
      },
    });
  }

  /**
   * Get execution
   */
  private async getExecution(id: string): Promise<WorkflowExecution> {
    const execution = await db.workflowExecution.findUnique({ where: { id } });

    return {
      id: execution!.id,
      workflowId: execution!.workflowId,
      triggerType: execution!.triggerType,
      triggerData: JSON.parse(execution!.triggerData as string),
      status: execution!.status as WorkflowExecution['status'],
      startedAt: execution!.startedAt,
      completedAt: execution!.completedAt || undefined,
      actionsExecuted: execution!.actionsExecuted,
      errors: execution!.errors ? JSON.parse(execution!.errors) : undefined,
      entityId: execution!.entityId || undefined,
      entityType: execution!.entityType || undefined,
    };
  }

  // ============================================
  // INITIALIZATION
  // ============================================

  /**
   * Initialize default workflows
   */
  async initializeDefaultWorkflows(): Promise<void> {
    for (const template of WORKFLOW_TEMPLATES) {
      const existing = await db.workflow.findFirst({
        where: { code: template.code },
      });

      if (!existing) {
        await this.createWorkflow(template);
        logger.info('Default workflow created', { code: template.code });
      }
    }

    logger.info('Default workflows initialized');
  }

  /**
   * Start scheduled workflows
   */
  async startScheduledWorkflows(): Promise<void> {
    const workflows = await this.getWorkflows(undefined, 'ACTIVE');

    for (const workflow of workflows) {
      if (workflow.trigger.type === 'SCHEDULE') {
        // In production, set up cron jobs or similar
        logger.info('Scheduled workflow ready', { code: workflow.code, schedule: workflow.trigger.schedule });
      }
    }

    // Subscribe to event-triggered workflows
    for (const workflow of workflows) {
      if (workflow.trigger.type === 'EVENT' && workflow.trigger.eventName) {
        eventBus.subscribe(workflow.trigger.eventName, async (data) => {
          try {
            await this.executeWorkflow({
              workflowId: workflow.id,
              triggerType: 'EVENT',
              triggerData: data,
            });
          } catch (error) {
            logger.error('Workflow execution failed', { workflowId: workflow.id, error });
          }
        });

        logger.info('Subscribed to event', { event: workflow.trigger.eventName, workflow: workflow.code });
      }
    }
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const workflowService = new WorkflowService();
