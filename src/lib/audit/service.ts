// ============================================
// AUDIT LOG SERVICE
// Enterprise-grade audit trail management
// ============================================

import { db } from '@/lib/db';
import type { AuditLogEntry } from '@/types/auth';

export interface CreateAuditLogParams {
  userId?: string;
  sessionId?: string;
  action: string;
  module: string;
  entityType: string;
  entityId?: string;
  oldValue?: string;
  newValue?: string;
  ipAddress?: string;
  userAgent?: string;
  requestMethod?: string;
  requestPath?: string;
  requestParams?: string;
  statusCode?: number;
  errorMessage?: string;
  duration?: number;
}

/**
 * Create an audit log entry
 */
export async function createAuditLog(params: CreateAuditLogParams): Promise<AuditLogEntry> {
  const log = await db.auditLog.create({
    data: {
      userId: params.userId,
      sessionId: params.sessionId,
      action: params.action,
      module: params.module,
      entityType: params.entityType,
      entityId: params.entityId,
      oldValue: params.oldValue,
      newValue: params.newValue,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      requestMethod: params.requestMethod,
      requestPath: params.requestPath,
      requestParams: params.requestParams,
      statusCode: params.statusCode,
      errorMessage: params.errorMessage,
      duration: params.duration,
    },
  });
  
  return log;
}

/**
 * Log user action
 */
export async function logUserAction(
  userId: string,
  action: string,
  module: string,
  details: {
    entityType: string;
    entityId?: string;
    oldValue?: unknown;
    newValue?: unknown;
    request?: Request;
  }
): Promise<void> {
  const oldValue = details.oldValue ? JSON.stringify(details.oldValue) : undefined;
  const newValue = details.newValue ? JSON.stringify(details.newValue) : undefined;
  
  await createAuditLog({
    userId,
    action,
    module,
    entityType: details.entityType,
    entityId: details.entityId,
    oldValue,
    newValue,
    ipAddress: details.request ? extractIP(details.request) : undefined,
    userAgent: details.request?.headers.get('user-agent') || undefined,
  });
}

/**
 * Log authentication event
 */
export async function logAuthEvent(
  action: 'login' | 'logout' | 'login_failed' | 'password_reset' | 'two_factor_enabled',
  params: {
    userId?: string;
    sessionId?: string;
    request?: Request;
    errorMessage?: string;
  }
): Promise<void> {
  await createAuditLog({
    userId: params.userId,
    sessionId: params.sessionId,
    action: `user.${action}`,
    module: 'auth',
    entityType: 'User',
    entityId: params.userId,
    ipAddress: params.request ? extractIP(params.request) : undefined,
    userAgent: params.request?.headers.get('user-agent') || undefined,
    errorMessage: params.errorMessage,
  });
}

/**
 * Log data change
 */
export async function logDataChange(
  params: {
    userId: string;
    sessionId?: string;
    action: string;
    module: string;
    entityType: string;
    entityId: string;
    oldValue: unknown;
    newValue: unknown;
    request?: Request;
  }
): Promise<void> {
  await createAuditLog({
    userId: params.userId,
    sessionId: params.sessionId,
    action: params.action,
    module: params.module,
    entityType: params.entityType,
    entityId: params.entityId,
    oldValue: JSON.stringify(params.oldValue),
    newValue: JSON.stringify(params.newValue),
    ipAddress: params.request ? extractIP(params.request) : undefined,
    userAgent: params.request?.headers.get('user-agent') || undefined,
  });
}

/**
 * Get audit logs with filtering
 */
export async function getAuditLogs(params: {
  userId?: string;
  module?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
}): Promise<{ logs: AuditLogEntry[]; total: number }> {
  const page = params.page || 1;
  const limit = params.limit || 50;
  const skip = (page - 1) * limit;
  
  const where: any = {};
  
  if (params.userId) where.userId = params.userId;
  if (params.module) where.module = params.module;
  if (params.action) where.action = params.action;
  if (params.entityType) where.entityType = params.entityType;
  if (params.entityId) where.entityId = params.entityId;
  
  if (params.startDate || params.endDate) {
    where.createdAt = {};
    if (params.startDate) where.createdAt.gte = params.startDate;
    if (params.endDate) where.createdAt.lte = params.endDate;
  }
  
  const [logs, total] = await Promise.all([
    db.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    db.auditLog.count({ where }),
  ]);
  
  return { logs, total };
}

/**
 * Export audit logs
 */
export async function exportAuditLogs(params: {
  userId?: string;
  module?: string;
  startDate?: Date;
  endDate?: Date;
  format: 'json' | 'csv';
}): Promise<string> {
  const { logs } = await getAuditLogs({
    ...params,
    limit: 10000, // Max export limit
  });
  
  if (params.format === 'json') {
    return JSON.stringify(logs, null, 2);
  }
  
  // CSV format
  const headers = [
    'ID', 'User ID', 'Action', 'Module', 'Entity Type', 'Entity ID',
    'IP Address', 'Status Code', 'Created At'
  ];
  
  const rows = logs.map(log => [
    log.id,
    log.userId || '',
    log.action,
    log.module,
    log.entityType,
    log.entityId || '',
    log.ipAddress || '',
    log.statusCode?.toString() || '',
    log.createdAt.toISOString(),
  ]);
  
  return [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
  ].join('\n');
}

/**
 * Clean up old audit logs
 */
export async function cleanupOldAuditLogs(retentionDays: number = 365): Promise<number> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
  
  const result = await db.auditLog.deleteMany({
    where: {
      createdAt: { lt: cutoffDate },
    },
  });
  
  return result.count;
}

/**
 * Extract IP address from request
 */
function extractIP(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  const realIP = request.headers.get('x-real-ip');
  if (realIP) {
    return realIP;
  }
  
  return 'unknown';
}

/**
 * Audit middleware wrapper
 */
export function withAudit(
  action: string,
  module: string,
  entityType: string
) {
  return async (
    request: Request,
    handler: () => Promise<Response>,
    context?: {
      userId?: string;
      sessionId?: string;
      entityId?: string;
    }
  ): Promise<Response> => {
    const startTime = Date.now();
    let statusCode = 200;
    let errorMessage: string | undefined;
    
    try {
      const response = await handler();
      statusCode = response.status;
      return response;
    } catch (error: any) {
      statusCode = 500;
      errorMessage = error.message;
      throw error;
    } finally {
      await createAuditLog({
        userId: context?.userId,
        sessionId: context?.sessionId,
        action,
        module,
        entityType,
        entityId: context?.entityId,
        ipAddress: extractIP(request),
        userAgent: request.headers.get('user-agent') || undefined,
        requestMethod: request.method,
        requestPath: new URL(request.url).pathname,
        statusCode,
        errorMessage,
        duration: Date.now() - startTime,
      });
    }
  };
}
