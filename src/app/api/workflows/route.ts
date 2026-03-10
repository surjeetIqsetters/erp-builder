/**
 * ============================================
 * WORKFLOWS API ENDPOINT
 * ============================================
 * 
 * Workflow management and automation endpoints
 */

import { NextRequest, NextResponse } from 'next/server';
import { workflowService } from '@/services/workflow.service';
import { AppError, ValidationError, NotFoundError } from '@/lib/core/errors';

/**
 * GET /api/workflows
 * Get all workflows or specific workflow
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');
    const code = searchParams.get('code');
    const workflowModule = searchParams.get('module') || undefined;
    const status = searchParams.get('status') as 'ACTIVE' | 'INACTIVE' | 'DRAFT' | undefined;

    if (id || code) {
      const workflow = await workflowService.getWorkflow(id || code || '');
      
      if (!workflow) {
        throw new NotFoundError('Workflow', id || code || '');
      }

      return NextResponse.json({
        success: true,
        data: workflow,
      });
    }

    const workflows = await workflowService.getWorkflows(workflowModule, status);

    return NextResponse.json({
      success: true,
      data: workflows,
      meta: {
        count: workflows.length,
        module,
        status,
      },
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

/**
 * POST /api/workflows
 * Create new workflow
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const {
      name,
      code,
      description,
      module,
      trigger,
      actions,
      conditions,
      priority,
    } = body;

    if (!name || !code || !module || !trigger || !actions) {
      throw new ValidationError('Missing required fields: name, code, module, trigger, actions');
    }

    const workflow = await workflowService.createWorkflow({
      name,
      code,
      description,
      module,
      trigger,
      actions,
      conditions,
      priority,
    });

    return NextResponse.json({
      success: true,
      data: workflow,
      message: 'Workflow created successfully',
    }, { status: 201 });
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

/**
 * PUT /api/workflows
 * Update workflow
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      throw new ValidationError('Workflow ID is required');
    }

    const workflow = await workflowService.updateWorkflow(id, updateData);

    return NextResponse.json({
      success: true,
      data: workflow,
      message: 'Workflow updated successfully',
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

/**
 * DELETE /api/workflows
 * Delete workflow
 */
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id) {
      throw new ValidationError('Workflow ID is required');
    }

    await workflowService.deleteWorkflow(id);

    return NextResponse.json({
      success: true,
      message: 'Workflow deleted successfully',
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
