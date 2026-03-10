/**
 * ============================================
 * WORKFLOW EXECUTE API ENDPOINT
 * ============================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { workflowService } from '@/services/workflow.service';
import { AppError, ValidationError } from '@/lib/core/errors';

/**
 * POST /api/workflows/execute
 * Execute a workflow manually
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const {
      workflowId,
      workflowCode,
      triggerType,
      triggerData,
      entityId,
      entityType,
    } = body;

    if (!triggerType) {
      throw new ValidationError('Trigger type is required');
    }

    if (!workflowId && !workflowCode) {
      throw new ValidationError('Workflow ID or code is required');
    }

    const execution = await workflowService.executeWorkflow({
      workflowId,
      workflowCode,
      triggerType,
      triggerData: triggerData || {},
      entityId,
      entityType,
    });

    return NextResponse.json({
      success: true,
      data: execution,
      message: 'Workflow executed successfully',
    });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(error.toJSON(), { status: error.httpStatus });
    }
    
    return NextResponse.json(
      { success: false, error: { message: 'Internal server error' } },
      { status: 500 }
    );
  }
}
