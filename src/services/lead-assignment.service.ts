/**
 * ============================================
 * LEAD ASSIGNMENT ENGINE SERVICE
 * ============================================
 * 
 * Purpose: Intelligent lead distribution and assignment system
 * 
 * Features:
 * - Auto-assignment rules engine
 * - Round-robin distribution logic
 * - Workload balancing algorithms
 * - Escalation timers for stale leads
 * - Manual reassignment with notification triggers
 * - Assignment history and analytics
 * 
 * @module services/lead-assignment.service
 */

import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { 
  NotFoundError, 
  BusinessRuleError,
  assertExists 
} from '@/lib/core/errors';
import { generateId } from '@/utils/common';

// ============================================
// TYPES
// ============================================

type AssignmentStrategy = 'ROUND_ROBIN' | 'LOAD_BALANCED' | 'SKILL_BASED' | 'MANUAL' | 'PRIORITY_BASED';
type AssignmentRuleType = 'SOURCE_BASED' | 'PROJECT_BASED' | 'LOCATION_BASED' | 'BUDGET_BASED' | 'TIME_BASED' | 'CUSTOM';
type EscalationAction = 'REASSIGN' | 'NOTIFY_MANAGER' | 'MARK_COLD' | 'TRIGGER_FOLLOWUP';

interface AssignmentRule {
  id: string;
  name: string;
  type: AssignmentRuleType;
  priority: number;
  conditions: AssignmentCondition[];
  actions: AssignmentAction[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface AssignmentCondition {
  field: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than' | 'in' | 'between';
  value: unknown;
}

interface AssignmentAction {
  type: 'ASSIGN_TO_USER' | 'ASSIGN_TO_TEAM' | 'ASSIGN_BY_RULE' | 'ROUND_ROBIN';
  targetId?: string;
  fallbackId?: string;
}

interface SalesTeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  teamId: string;
  isActive: boolean;
  currentLeadCount: number;
  maxLeadCapacity: number;
  conversionRate: number;
  averageResponseTime: number;
  skills: string[];
  lastAssignedAt?: Date;
}

interface AssignmentResult {
  leadId: string;
  assignedToId: string;
  assignedToName: string;
  assignmentType: 'AUTO' | 'MANUAL';
  ruleId?: string;
  ruleName?: string;
  assignedAt: Date;
}

interface EscalationRule {
  id: string;
  name: string;
  triggerCondition: {
    type: 'NO_CONTACT' | 'NO_FOLLOWUP' | 'STALE_LEAD' | 'HIGH_VALUE_PENDING';
    durationHours: number;
    additionalFilters?: Record<string, unknown>;
  };
  actions: Array<{
    type: EscalationAction;
    config: Record<string, unknown>;
  }>;
  isActive: boolean;
}

interface WorkloadStats {
  userId: string;
  userName: string;
  totalLeads: number;
  newLeads: number;
  hotLeads: number;
  followUpsToday: number;
  siteVisitsToday: number;
  conversionRate: number;
  averageTimeToContact: number;
}

// ============================================
// LEAD ASSIGNMENT SERVICE CLASS
// ============================================

export class LeadAssignmentService {
  private cachePrefix = 'lead_assignment';
  private cacheTTL = 300; // 5 minutes

  // ============================================
  // AUTO ASSIGNMENT
  // ============================================

  /**
   * Auto-assign a lead based on rules
   */
  async autoAssignLead(leadId: string, strategy: AssignmentStrategy = 'LOAD_BALANCED'): Promise<AssignmentResult> {
    // Get lead details
    const lead = await db.lead.findUnique({
      where: { id: leadId },
      include: {
        project: { select: { id: true, name: true } },
      },
    });

    assertExists(lead, 'Lead', leadId);

    // Check if already assigned
    if (lead.assignedToId) {
      throw new BusinessRuleError('Lead is already assigned', {
        leadId,
        currentAssignee: lead.assignedToId,
      });
    }

    // Get applicable rules
    const applicableRules = await this.getApplicableRules(lead);

    // Apply rules in priority order
    for (const rule of applicableRules) {
      const result = await this.applyAssignmentRule(lead, rule);
      if (result) {
        // Create assignment record
        await this.recordAssignment(leadId, result.assignedToId, 'AUTO', rule.id);

        // Emit event
        await eventBus.emit('lead.assigned', {
          leadId,
          assignedToId: result.assignedToId,
          assignmentType: 'AUTO',
          ruleId: rule.id,
          ruleName: rule.name,
        });

        logger.info('Lead auto-assigned via rule', {
          leadId,
          ruleId: rule.id,
          assignedToId: result.assignedToId,
        });

        return result;
      }
    }

    // No rule matched, use default strategy
    const assignee = await this.findAssigneeByStrategy(lead, strategy);

    if (!assignee) {
      throw new BusinessRuleError('No available assignee found for lead', { leadId });
    }

    // Record assignment
    await this.recordAssignment(leadId, assignee.id, 'AUTO');

    // Emit event
    await eventBus.emit('lead.assigned', {
      leadId,
      assignedToId: assignee.id,
      assignmentType: 'AUTO',
      strategy,
    });

    logger.info('Lead auto-assigned via strategy', {
      leadId,
      strategy,
      assignedToId: assignee.id,
    });

    return {
      leadId,
      assignedToId: assignee.id,
      assignedToName: assignee.name,
      assignmentType: 'AUTO',
      assignedAt: new Date(),
    };
  }

  /**
   * Get applicable assignment rules for a lead
   */
  private async getApplicableRules(lead: Record<string, unknown>): Promise<AssignmentRule[]> {
    // In production, fetch from database
    // For now, return empty array
    return [];
  }

  /**
   * Apply assignment rule to lead
   */
  private async applyAssignmentRule(
    lead: Record<string, unknown>,
    rule: AssignmentRule
  ): Promise<AssignmentResult | null> {
    // Check if all conditions match
    const matchesAllConditions = rule.conditions.every(condition => {
      return this.evaluateCondition(lead, condition);
    });

    if (!matchesAllConditions) {
      return null;
    }

    // Execute actions
    for (const action of rule.actions) {
      switch (action.type) {
        case 'ASSIGN_TO_USER':
          if (action.targetId) {
            const user = await db.user.findUnique({
              where: { id: action.targetId },
            });
            if (user) {
              return {
                leadId: lead.id as string,
                assignedToId: user.id,
                assignedToName: user.name,
                assignmentType: 'AUTO',
                ruleId: rule.id,
                ruleName: rule.name,
                assignedAt: new Date(),
              };
            }
          }
          break;

        case 'ROUND_ROBIN':
          const assignee = await this.roundRobinAssign(lead.projectId as string);
          if (assignee) {
            return {
              leadId: lead.id as string,
              assignedToId: assignee.id,
              assignedToName: assignee.name,
              assignmentType: 'AUTO',
              ruleId: rule.id,
              ruleName: rule.name,
              assignedAt: new Date(),
            };
          }
          break;
      }
    }

    return null;
  }

  /**
   * Find assignee based on strategy
   */
  private async findAssigneeByStrategy(
    lead: Record<string, unknown>,
    strategy: AssignmentStrategy
  ): Promise<SalesTeamMember | null> {
    switch (strategy) {
      case 'ROUND_ROBIN':
        return this.roundRobinAssign(lead.projectId as string);

      case 'LOAD_BALANCED':
        return this.loadBalancedAssign(lead.projectId as string);

      case 'SKILL_BASED':
        return this.skillBasedAssign(lead);

      case 'PRIORITY_BASED':
        return this.priorityBasedAssign(lead);

      default:
        return this.roundRobinAssign(lead.projectId as string);
    }
  }

  // ============================================
  // ASSIGNMENT STRATEGIES
  // ============================================

  /**
   * Round-robin assignment
   */
  private async roundRobinAssign(projectId?: string): Promise<SalesTeamMember | null> {
    // Get all active sales team members
    const teamMembers = await this.getAvailableTeamMembers(projectId);

    if (teamMembers.length === 0) {
      return null;
    }

    // Sort by last assigned time (oldest first)
    const sortedMembers = teamMembers.sort((a, b) => {
      if (!a.lastAssignedAt) return -1;
      if (!b.lastAssignedAt) return 1;
      return new Date(a.lastAssignedAt).getTime() - new Date(b.lastAssignedAt).getTime();
    });

    // Return the member who was assigned longest ago
    return sortedMembers[0];
  }

  /**
   * Load-balanced assignment
   */
  private async loadBalancedAssign(projectId?: string): Promise<SalesTeamMember | null> {
    const teamMembers = await this.getAvailableTeamMembers(projectId);

    if (teamMembers.length === 0) {
      return null;
    }

    // Calculate capacity percentage for each member
    const membersWithCapacity = teamMembers.map(member => ({
      ...member,
      capacityPercentage: member.currentLeadCount / member.maxLeadCapacity,
    }));

    // Sort by capacity percentage (lowest first)
    const sortedMembers = membersWithCapacity.sort(
      (a, b) => a.capacityPercentage - b.capacityPercentage
    );

    // Return the member with lowest capacity
    return sortedMembers[0];
  }

  /**
   * Skill-based assignment
   */
  private async skillBasedAssign(lead: Record<string, unknown>): Promise<SalesTeamMember | null> {
    const teamMembers = await this.getAvailableTeamMembers(lead.projectId as string);

    if (teamMembers.length === 0) {
      return null;
    }

    // Determine required skills based on lead attributes
    const requiredSkills: string[] = [];

    // High budget leads need experienced sales staff
    if ((lead.budgetMax as number) > 10000000) {
      requiredSkills.push('HIGH_VALUE');
    }

    // NRI leads need NRI handling skills
    // if (lead.customerType === 'NRI') {
    //   requiredSkills.push('NRI_HANDLING');
    // }

    // Find member with matching skills
    const matchingMembers = teamMembers.filter(member => {
      if (requiredSkills.length === 0) return true;
      return requiredSkills.some(skill => member.skills.includes(skill));
    });

    // Among matching members, return the one with lowest load
    if (matchingMembers.length > 0) {
      return matchingMembers.reduce((lowest, current) =>
        current.currentLeadCount < lowest.currentLeadCount ? current : lowest
      );
    }

    // Fallback to load balanced
    return this.loadBalancedAssign(lead.projectId as string);
  }

  /**
   * Priority-based assignment
   */
  private async priorityBasedAssign(lead: Record<string, unknown>): Promise<SalesTeamMember | null> {
    const teamMembers = await this.getAvailableTeamMembers(lead.projectId as string);

    if (teamMembers.length === 0) {
      return null;
    }

    // High priority leads go to top performers
    const sortedByPerformance = teamMembers.sort(
      (a, b) => b.conversionRate - a.conversionRate
    );

    // Return the top performer with capacity
    const availablePerformers = sortedByPerformance.filter(
      m => m.currentLeadCount < m.maxLeadCapacity
    );

    return availablePerformers[0] || null;
  }

  // ============================================
  // MANUAL ASSIGNMENT
  // ============================================

  /**
   * Manually assign lead to user
   */
  async manualAssign(
    leadId: string,
    assignedToId: string,
    assignedById: string,
    reason?: string
  ): Promise<AssignmentResult> {
    const lead = await db.lead.findUnique({
      where: { id: leadId },
    });

    assertExists(lead, 'Lead', leadId);

    const assignee = await db.user.findUnique({
      where: { id: assignedToId },
    });

    assertExists(assignee, 'User', assignedToId);

    const previousAssigneeId = lead.assignedToId;

    // Update lead
    await db.lead.update({
      where: { id: leadId },
      data: {
        assignedToId,
        assignedById,
        assignedAt: new Date(),
      },
    });

    // Record assignment
    await this.recordAssignment(leadId, assignedToId, 'MANUAL', undefined, assignedById, reason);

    // Emit event
    await eventBus.emit('lead.manually_assigned', {
      leadId,
      previousAssigneeId,
      newAssigneeId: assignedToId,
      assignedBy: assignedById,
      reason,
    });

    logger.info('Lead manually assigned', {
      leadId,
      assignedToId,
      assignedById,
      previousAssigneeId,
    });

    return {
      leadId,
      assignedToId,
      assignedToName: assignee.name,
      assignmentType: 'MANUAL',
      assignedAt: new Date(),
    };
  }

  /**
   * Bulk assign leads
   */
  async bulkAssign(
    leadIds: string[],
    assignedToId: string,
    assignedById: string
  ): Promise<{ successful: string[]; failed: Array<{ leadId: string; error: string }> }> {
    const results = await Promise.all(
      leadIds.map(async leadId => {
        try {
          await this.manualAssign(leadId, assignedToId, assignedById);
          return { leadId, success: true };
        } catch (error) {
          return {
            leadId,
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      })
    );

    const successful = results.filter(r => r.success).map(r => r.leadId);
    const failed = results
      .filter(r => !r.success)
      .map(r => ({ leadId: r.leadId, error: (r as { error: string }).error }));

    return { successful, failed };
  }

  // ============================================
  // ESCALATION MANAGEMENT
  // ============================================

  /**
   * Check for escalation triggers
   */
  async checkEscalations(): Promise<Array<{ leadId: string; escalation: EscalationRule }>> {
    const escalations: Array<{ leadId: string; escalation: EscalationRule }> = [];

    // Get escalation rules
    const rules = await this.getEscalationRules();

    for (const rule of rules) {
      if (!rule.isActive) continue;

      // Find leads matching escalation condition
      const leads = await this.findLeadsForEscalation(rule);

      for (const lead of leads) {
        escalations.push({
          leadId: lead.id,
          escalation: rule,
        });
      }
    }

    return escalations;
  }

  /**
   * Execute escalation action
   */
  async executeEscalation(
    leadId: string,
    escalation: EscalationRule
  ): Promise<void> {
    for (const action of escalation.actions) {
      switch (action.type) {
        case 'REASSIGN':
          // Reassign to manager or another team member
          const managerId = action.config.managerId as string;
          if (managerId) {
            await this.manualAssign(
              leadId,
              managerId,
              'SYSTEM',
              `Escalation: ${escalation.name}`
            );
          }
          break;

        case 'NOTIFY_MANAGER':
          // Send notification to manager
          await eventBus.emit('lead.escalation', {
            leadId,
            escalationName: escalation.name,
            action: 'NOTIFY_MANAGER',
          });
          break;

        case 'MARK_COLD':
          // Mark lead as cold
          await db.lead.update({
            where: { id: leadId },
            data: {
              stage: 'COLD',
              priority: 'LOW',
            },
          });
          break;

        case 'TRIGGER_FOLLOWUP':
          // Create follow-up task
          await eventBus.emit('lead.followup_required', {
            leadId,
            reason: escalation.name,
          });
          break;
      }
    }

    logger.info('Escalation executed', {
      leadId,
      escalationId: escalation.id,
    });
  }

  /**
   * Get escalation rules
   */
  private async getEscalationRules(): Promise<EscalationRule[]> {
    // In production, fetch from database
    return [
      {
        id: 'ESC001',
        name: 'No Contact in 24 Hours',
        triggerCondition: {
          type: 'NO_CONTACT',
          durationHours: 24,
        },
        actions: [
          { type: 'NOTIFY_MANAGER', config: {} },
          { type: 'TRIGGER_FOLLOWUP', config: {} },
        ],
        isActive: true,
      },
      {
        id: 'ESC002',
        name: 'Stale Lead - 7 Days',
        triggerCondition: {
          type: 'STALE_LEAD',
          durationHours: 168, // 7 days
        },
        actions: [
          { type: 'MARK_COLD', config: {} },
        ],
        isActive: true,
      },
    ];
  }

  /**
   * Find leads for escalation
   */
  private async findLeadsForEscalation(rule: EscalationRule): Promise<Array<{ id: string }>> {
    const { type, durationHours } = rule.triggerCondition;
    const cutoffDate = new Date(Date.now() - durationHours * 60 * 60 * 1000);

    switch (type) {
      case 'NO_CONTACT':
        return db.lead.findMany({
          where: {
            lastContactedAt: { lt: cutoffDate },
            status: { notIn: ['BOOKED', 'LOST', 'JUNK'] },
          },
          select: { id: true },
        });

      case 'NO_FOLLOWUP':
        return db.lead.findMany({
          where: {
            nextFollowUp: { lt: new Date() },
            status: { notIn: ['BOOKED', 'LOST', 'JUNK'] },
          },
          select: { id: true },
        });

      case 'STALE_LEAD':
        return db.lead.findMany({
          where: {
            updatedAt: { lt: cutoffDate },
            status: { notIn: ['BOOKED', 'LOST', 'JUNK'] },
          },
          select: { id: true },
        });

      default:
        return [];
    }
  }

  // ============================================
  // WORKLOAD MANAGEMENT
  // ============================================

  /**
   * Get workload statistics for team
   */
  async getWorkloadStats(projectId?: string): Promise<WorkloadStats[]> {
    // Get all active sales team members
    const whereClause: Record<string, unknown> = {
      isActive: true,
      // Would filter by role = sales
    };

    const users = await db.user.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        leads: {
          where: {
            status: { notIn: ['BOOKED', 'LOST', 'JUNK'] },
            ...(projectId && { projectId }),
          },
          select: {
            id: true,
            status: true,
            stage: true,
            nextFollowUp: true,
            siteVisits: {
              where: {
                scheduledDate: {
                  gte: new Date(new Date().setHours(0, 0, 0, 0)),
                  lt: new Date(new Date().setHours(23, 59, 59, 999)),
                },
              },
            },
          },
        },
      },
    });

    return users.map(user => {
      const leads = user.leads;
      const totalLeads = leads.length;
      const newLeads = leads.filter(l => l.status === 'NEW').length;
      const hotLeads = leads.filter(l => l.stage === 'HOT').length;
      const followUpsToday = leads.filter(
        l => l.nextFollowUp && new Date(l.nextFollowUp).toDateString() === new Date().toDateString()
      ).length;

      return {
        userId: user.id,
        userName: user.name,
        totalLeads,
        newLeads,
        hotLeads,
        followUpsToday,
        siteVisitsToday: 0, // Would calculate from site visits
        conversionRate: 0, // Would calculate from historical data
        averageTimeToContact: 0, // Would calculate from activity logs
      };
    });
  }

  /**
   * Rebalance workload across team
   */
  async rebalanceWorkload(projectId: string): Promise<Array<{ fromUserId: string; toUserId: string; leadCount: number }>> {
    const workloadStats = await this.getWorkloadStats(projectId);

    if (workloadStats.length < 2) {
      return [];
    }

    // Calculate average load
    const totalLeads = workloadStats.reduce((sum, s) => sum + s.totalLeads, 0);
    const averageLoad = Math.floor(totalLeads / workloadStats.length);

    // Identify overloaded and underloaded members
    const overloaded = workloadStats.filter(s => s.totalLeads > averageLoad + 2);
    const underloaded = workloadStats.filter(s => s.totalLeads < averageLoad - 2);

    const transfers: Array<{ fromUserId: string; toUserId: string; leadCount: number }> = [];

    // Plan transfers
    for (const over of overloaded) {
      const excess = over.totalLeads - averageLoad;

      for (const under of underloaded) {
        if (excess <= 0) break;

        const capacity = averageLoad - under.totalLeads;
        const transferCount = Math.min(excess, capacity);

        if (transferCount > 0) {
          transfers.push({
            fromUserId: over.userId,
            toUserId: under.userId,
            leadCount: transferCount,
          });
        }
      }
    }

    return transfers;
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  /**
   * Get available team members for assignment
   */
  private async getAvailableTeamMembers(projectId?: string): Promise<SalesTeamMember[]> {
    // In production, fetch from database with proper filters
    // For now, return mock data
    return [
      {
        id: 'USR003',
        name: 'Priya Sharma',
        email: 'sales.manager@realestate.com',
        role: 'SALES_MANAGER',
        teamId: 'TEAM001',
        isActive: true,
        currentLeadCount: 12,
        maxLeadCapacity: 25,
        conversionRate: 0.18,
        averageResponseTime: 45,
        skills: ['HIGH_VALUE', 'NRI_HANDLING'],
        lastAssignedAt: new Date('2024-01-22T08:00:00'),
      },
      {
        id: 'USR004',
        name: 'Rahul Verma',
        email: 'team.leader@realestate.com',
        role: 'TEAM_LEADER',
        teamId: 'TEAM001',
        isActive: true,
        currentLeadCount: 15,
        maxLeadCapacity: 20,
        conversionRate: 0.15,
        averageResponseTime: 30,
        skills: [],
        lastAssignedAt: new Date('2024-01-22T07:30:00'),
      },
      {
        id: 'USR005',
        name: 'Anjali Patel',
        email: 'sales.exec@realestate.com',
        role: 'SALES_EXECUTIVE',
        teamId: 'TEAM001',
        isActive: true,
        currentLeadCount: 8,
        maxLeadCapacity: 20,
        conversionRate: 0.12,
        averageResponseTime: 60,
        skills: [],
        lastAssignedAt: new Date('2024-01-21T16:00:00'),
      },
    ];
  }

  /**
   * Record assignment in history
   */
  private async recordAssignment(
    leadId: string,
    assignedToId: string,
    assignmentType: 'AUTO' | 'MANUAL',
    ruleId?: string,
    assignedById?: string,
    reason?: string
  ): Promise<void> {
    // Update lead with assignment
    await db.lead.update({
      where: { id: leadId },
      data: {
        assignedToId,
        assignedById,
        assignedAt: new Date(),
      },
    });

    // In production, also create audit record
    logger.info('Assignment recorded', {
      leadId,
      assignedToId,
      assignmentType,
      ruleId,
    });
  }

  /**
   * Evaluate condition against lead
   */
  private evaluateCondition(lead: Record<string, unknown>, condition: AssignmentCondition): boolean {
    const value = lead[condition.field];

    switch (condition.operator) {
      case 'equals':
        return value === condition.value;
      case 'not_equals':
        return value !== condition.value;
      case 'contains':
        return String(value).includes(String(condition.value));
      case 'greater_than':
        return Number(value) > Number(condition.value);
      case 'less_than':
        return Number(value) < Number(condition.value);
      case 'in':
        return Array.isArray(condition.value) && condition.value.includes(value);
      case 'between':
        const [min, max] = condition.value as [number, number];
        return Number(value) >= min && Number(value) <= max;
      default:
        return false;
    }
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const leadAssignmentService = new LeadAssignmentService();
