/**
 * ============================================
 * WORKFLOW AUTOMATION ENGINE
 * ============================================
 * 
 * Purpose: Automated workflow execution for business processes
 * 
 * Features:
 * - Rule-based automation
 * - Event-triggered workflows
 * - Scheduled tasks
 * - Action execution
 * 
 * @module lib/workflow/engine
 */

import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';

// ============================================
// TYPES
// ============================================

type WorkflowTrigger = 'EVENT' | 'SCHEDULE' | 'CONDITION';
type WorkflowStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'FAILED';
type ActionType = 'EMAIL' | 'SMS' | 'NOTIFICATION' | 'UPDATE_RECORD' | 'CREATE_TASK' | 'WEBHOOK' | 'DELAY';

interface WorkflowRule {
  id: string;
  name: string;
  description?: string;
  trigger: WorkflowTrigger;
  triggerConfig: Record<string, unknown>;
  conditions: WorkflowCondition[];
  actions: WorkflowAction[];
  priority: number;
  isActive: boolean;
}

interface WorkflowCondition {
  field: string;
  operator: string;
  value: unknown;
}

interface WorkflowAction {
  type: ActionType;
  config: Record<string, unknown>;
  order: number;
}

interface WorkflowExecution {
  id: string;
  workflowId: string;
  triggerData: Record<string, unknown>;
  status: WorkflowStatus;
  executedActions: string[];
  error?: string;
  startedAt: Date;
  completedAt?: Date;
}

// ============================================
// WORKFLOW ENGINE CLASS
// ============================================

class WorkflowEngine {
  private rules: Map<string, WorkflowRule> = new Map();
  private executions: Map<string, WorkflowExecution> = new Map();
  private initialized: boolean = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;
    this.registerEventListeners();
    this.initialized = true;
    logger.info('Workflow engine initialized');
  }

  private registerEventListeners(): void {
    eventBus.on('*', async (data: unknown, eventName: string) => {
      await this.handleEvent(eventName, data);
    });
  }

  registerRule(rule: WorkflowRule): void {
    this.rules.set(rule.id, rule);
    logger.info('Workflow rule registered', { ruleId: rule.id, name: rule.name });
  }

  private async handleEvent(eventName: string, data: unknown): Promise<void> {
    const matchingRules = Array.from(this.rules.values()).filter(
      rule => rule.isActive && rule.trigger === 'EVENT' && rule.triggerConfig.event === eventName
    );

    for (const rule of matchingRules) {
      try {
        await this.executeWorkflow(rule, { event: eventName, data });
      } catch (error) {
        logger.error(`Error executing workflow ${rule.id}`, error as Error);
      }
    }
  }

  async executeWorkflow(rule: WorkflowRule, triggerData: Record<string, unknown>): Promise<WorkflowExecution> {
    const execution: WorkflowExecution = {
      id: `exec_${Date.now()}`,
      workflowId: rule.id,
      triggerData,
      status: 'ACTIVE',
      executedActions: [],
      startedAt: new Date(),
    };

    this.executions.set(execution.id, execution);

    try {
      const sortedActions = [...rule.actions].sort((a, b) => a.order - b.order);
      
      for (const action of sortedActions) {
        await this.executeAction(action, triggerData);
        execution.executedActions.push(action.type);
      }

      execution.status = 'COMPLETED';
      execution.completedAt = new Date();
      logger.info('Workflow execution completed', { executionId: execution.id });

    } catch (error) {
      execution.status = 'FAILED';
      execution.error = error instanceof Error ? error.message : 'Unknown error';
      execution.completedAt = new Date();
      logger.error('Workflow execution failed', error as Error);
    }

    return execution;
  }

  private async executeAction(action: WorkflowAction, context: Record<string, unknown>): Promise<void> {
    switch (action.type) {
      case 'EMAIL':
        logger.info('Sending email', action.config);
        break;
      case 'SMS':
        logger.info('Sending SMS', action.config);
        break;
      case 'NOTIFICATION':
        logger.info('Creating notification', action.config);
        break;
      case 'CREATE_TASK':
        logger.info('Creating task', action.config);
        break;
      case 'DELAY':
        const ms = (action.config.seconds as number || 0) * 1000;
        await new Promise(resolve => setTimeout(resolve, ms));
        break;
      default:
        logger.debug('Executing action', { type: action.type });
    }
  }

  getExecution(executionId: string): WorkflowExecution | undefined {
    return this.executions.get(executionId);
  }
}

// ============================================
// EXPORT
// ============================================

export const workflowEngine = new WorkflowEngine();
export { WorkflowEngine };
export type { WorkflowRule, WorkflowAction, WorkflowExecution };
