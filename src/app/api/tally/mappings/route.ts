/**
 * Tally Ledger Mappings API
 * 
 * Manage ERP to Tally ledger mappings
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth/cookies';

/**
 * GET /api/tally/mappings
 * Get all ledger mappings
 */
export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    
    const searchParams = request.nextUrl.searchParams;
    const erpAccountType = searchParams.get('erpAccountType');
    const isActive = searchParams.get('isActive');

    const where: Record<string, unknown> = {};
    if (erpAccountType) where.erpAccountType = erpAccountType;
    if (isActive !== null) where.isActive = isActive === 'true';

    const mappings = await db.tallyLedgerMapping.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      data: mappings,
    });
  } catch (error) {
    console.error('Tally Mappings GET Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch ledger mappings' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/tally/mappings
 * Create a new ledger mapping
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();

    const {
      entityType = 'GLOBAL',
      entityId,
      erpAccountType,
      erpAccountId,
      tallyLedgerName,
      tallyLedgerParent,
      tallyGroup,
      gstRate,
      gstNature,
    } = body;

    // Validate required fields
    if (!erpAccountType || !tallyLedgerName) {
      return NextResponse.json(
        { success: false, error: 'ERP account type and Tally ledger name are required' },
        { status: 400 }
      );
    }

    // Check for existing mapping
    const existing = await db.tallyLedgerMapping.findFirst({
      where: {
        entityType,
        erpAccountType,
        erpAccountId: erpAccountId || null,
      },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: 'Mapping already exists for this ERP account' },
        { status: 400 }
      );
    }

    const mapping = await db.tallyLedgerMapping.create({
      data: {
        entityType,
        entityId,
        erpAccountType,
        erpAccountId,
        tallyLedgerName,
        tallyLedgerParent,
        tallyGroup,
        gstRate: gstRate ? parseFloat(gstRate) : null,
        gstNature,
        isActive: true,
      },
    });

    // Create audit log
    await db.auditLog.create({
      data: {
        userId: user.id,
        action: 'tally.mapping.create',
        module: 'tally',
        entityType: 'TallyLedgerMapping',
        entityId: mapping.id,
        newValue: JSON.stringify(mapping),
      },
    });

    return NextResponse.json({
      success: true,
      data: mapping,
      message: 'Ledger mapping created successfully',
    });
  } catch (error) {
    console.error('Tally Mappings POST Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create ledger mapping' },
      { status: 500 }
    );
  }
}
