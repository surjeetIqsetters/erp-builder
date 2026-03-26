/**
 * WhatsApp Automations API
 * 
 * Manage automation rules for WhatsApp messaging
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth/cookies';

/**
 * GET /api/whatsapp/automations
 * List all automation rules
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    
    const searchParams = request.nextUrl.searchParams;
    const activeOnly = searchParams.get('activeOnly') === 'true';
    const triggerType = searchParams.get('trigger');

    const where: Record<string, unknown> = {};
    if (activeOnly) where.isActive = true;
    if (triggerType) where.triggerType = triggerType;

    const automations = await db.whatsAppAutomation.findMany({
      where,
      include: {
        template: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Get execution stats for each automation
    const automationsWithStats = await Promise.all(
      automations.map(async (automation) => {
        const stats = await db.whatsAppMessage.count({
          where: { automationRule: automation.name },
        });
        
        const lastExecuted = await db.whatsAppMessage.findFirst({
          where: { automationRule: automation.name },
          orderBy: { createdAt: 'desc' },
          select: { createdAt: true },
        });

        return {
          ...automation,
          stats: {
            totalExecutions: stats,
            lastExecuted: lastExecuted?.createdAt,
          },
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: automationsWithStats,
    });
  } catch (error) {
    console.error('WhatsApp Automations GET Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch automations' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/whatsapp/automations
 * Create a new automation rule
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();

    const {
      name,
      description,
      trigger,
      triggerConditions,
      templateId,
      delayMinutes = 0,
      delayUnit = 'minutes',
      isActive = true,
      targetAudience,
    } = body;

    // Validation
    if (!name || !trigger || !templateId) {
      return NextResponse.json(
        { success: false, error: 'Name, trigger, and templateId are required' },
        { status: 400 }
      );
    }

    // Verify template exists and is approved
    const template = await db.whatsAppTemplate.findFirst({
      where: {
        OR: [{ id: templateId }, { templateId }],
        status: 'APPROVED',
      },
    });

    if (!template) {
      return NextResponse.json(
        { success: false, error: 'Template not found or not approved' },
        { status: 400 }
      );
    }

    // Create automation
    const automation = await db.whatsAppAutomation.create({
      data: {
        name,
        description,
        triggerType: trigger,
        triggerConditions: triggerConditions ? JSON.stringify(triggerConditions) : null,
        templateId: template.id,
        delayMinutes,
        delayUnit,
        isActive,
        targetAudience: targetAudience ? JSON.stringify(targetAudience) : null,
        createdById: user.id,
      },
      include: {
        template: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: automation,
      message: 'Automation created successfully',
    }, { status: 201 });
  } catch (error) {
    console.error('WhatsApp Automations POST Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create automation' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/whatsapp/automations
 * Update an automation rule
 */
export async function PUT(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();

    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Automation ID is required' },
        { status: 400 }
      );
    }

    // Prepare update data
    const updateData: Record<string, unknown> = {};
    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.trigger !== undefined) updateData.triggerType = updates.trigger;
    if (updates.triggerConditions !== undefined) {
      updateData.triggerConditions = JSON.stringify(updates.triggerConditions);
    }
    if (updates.templateId !== undefined) updateData.templateId = updates.templateId;
    if (updates.delayMinutes !== undefined) updateData.delayMinutes = updates.delayMinutes;
    if (updates.delayUnit !== undefined) updateData.delayUnit = updates.delayUnit;
    if (updates.isActive !== undefined) updateData.isActive = updates.isActive;
    if (updates.targetAudience !== undefined) {
      updateData.targetAudience = JSON.stringify(updates.targetAudience);
    }

    const automation = await db.whatsAppAutomation.update({
      where: { id },
      data: updateData,
      include: {
        template: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: automation,
      message: 'Automation updated successfully',
    });
  } catch (error) {
    console.error('WhatsApp Automations PUT Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update automation' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/whatsapp/automations?id=xxx
 * Delete an automation rule
 */
export async function DELETE(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const id = request.nextUrl.searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Automation ID is required' },
        { status: 400 }
      );
    }

    await db.whatsAppAutomation.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Automation deleted successfully',
    });
  } catch (error) {
    console.error('WhatsApp Automations DELETE Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete automation' },
      { status: 500 }
    );
  }
}
