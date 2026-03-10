/**
 * Tally Configuration API
 * 
 * Manage Tally connection configuration
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth/cookies';

/**
 * GET /api/tally/config
 * Get current Tally configuration
 */
export async function GET() {
  try {
    await requireAuth();
    
    const config = await db.tallyConfiguration.findFirst({
      where: { isActive: true },
    });

    return NextResponse.json({
      success: true,
      data: config,
    });
  } catch (error) {
    console.error('Tally Config GET Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch Tally configuration' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/tally/config
 * Create or update Tally configuration
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();

    const {
      tallyHost,
      tallyPort,
      companyName,
      autoSyncEnabled,
      syncIntervalMinutes,
      syncPayments,
      syncInvoices,
      syncReceipts,
      syncJournals,
      gstin,
    } = body;

    // Validate required fields
    if (!tallyHost || !tallyPort || !companyName) {
      return NextResponse.json(
        { success: false, error: 'Host, port, and company name are required' },
        { status: 400 }
      );
    }

    // Check for existing config
    const existingConfig = await db.tallyConfiguration.findFirst({
      where: { isActive: true },
    });

    let config;

    if (existingConfig) {
      // Update existing config
      config = await db.tallyConfiguration.update({
        where: { id: existingConfig.id },
        data: {
          tallyHost,
          tallyPort: parseInt(tallyPort),
          companyName,
          autoSyncEnabled: autoSyncEnabled || false,
          syncIntervalMinutes: syncIntervalMinutes ? parseInt(syncIntervalMinutes) : 60,
          syncPayments: syncPayments ?? true,
          syncInvoices: syncInvoices ?? true,
          syncReceipts: syncReceipts ?? true,
          syncJournals: syncJournals ?? false,
          gstin: gstin || null,
        },
      });
    } else {
      // Create new config
      config = await db.tallyConfiguration.create({
        data: {
          tallyHost,
          tallyPort: parseInt(tallyPort),
          companyName,
          autoSyncEnabled: autoSyncEnabled || false,
          syncIntervalMinutes: syncIntervalMinutes ? parseInt(syncIntervalMinutes) : 60,
          syncPayments: syncPayments ?? true,
          syncInvoices: syncInvoices ?? true,
          syncReceipts: syncReceipts ?? true,
          syncJournals: syncJournals ?? false,
          gstin: gstin || null,
          isActive: true,
        },
      });
    }

    // Create audit log
    await db.auditLog.create({
      data: {
        userId: user.id,
        action: 'tally.config.update',
        module: 'tally',
        entityType: 'TallyConfiguration',
        entityId: config.id,
        newValue: JSON.stringify(config),
      },
    });

    return NextResponse.json({
      success: true,
      data: config,
      message: 'Tally configuration saved successfully',
    });
  } catch (error) {
    console.error('Tally Config POST Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to save Tally configuration' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/tally/config
 * Deactivate Tally configuration
 */
export async function DELETE() {
  try {
    const user = await requireAuth();
    
    const existingConfig = await db.tallyConfiguration.findFirst({
      where: { isActive: true },
    });

    if (!existingConfig) {
      return NextResponse.json(
        { success: false, error: 'No active configuration found' },
        { status: 404 }
      );
    }

    await db.tallyConfiguration.update({
      where: { id: existingConfig.id },
      data: { isActive: false },
    });

    // Create audit log
    await db.auditLog.create({
      data: {
        userId: user.id,
        action: 'tally.config.deactivate',
        module: 'tally',
        entityType: 'TallyConfiguration',
        entityId: existingConfig.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Tally configuration deactivated',
    });
  } catch (error) {
    console.error('Tally Config DELETE Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to deactivate Tally configuration' },
      { status: 500 }
    );
  }
}
