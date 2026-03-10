/**
 * API Route: Unit State Machine Operations
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const propertyId = searchParams.get('propertyId');
    const projectId = searchParams.get('projectId');

    if (propertyId) {
      // Get single property status
      const property = await db.property.findUnique({
        where: { id: propertyId },
        select: {
          id: true,
          unitNumber: true,
          status: true,
          blockedAt: true,
          blockedBy: true,
          blockedUntil: true,
          blockReason: true,
        },
      });

      return NextResponse.json({ success: true, data: property });
    }

    // Get blocked units summary
    const where: Record<string, unknown> = { status: 'BLOCKED' };
    if (projectId) where.projectId = projectId;

    const blockedProperties = await db.property.findMany({
      where,
      select: {
        id: true,
        unitNumber: true,
        blockedBy: true,
        blockedUntil: true,
        blockReason: true,
      },
    });

    const summary = blockedProperties.map(p => ({
      propertyId: p.id,
      unitNumber: p.unitNumber,
      blockedBy: p.blockedBy || 'Unknown',
      blockedUntil: p.blockedUntil || new Date(),
      blockReason: p.blockReason || 'Unknown',
      timeRemaining: p.blockedUntil
        ? Math.max(0, Math.floor((new Date(p.blockedUntil).getTime() - Date.now()) / 1000 / 60))
        : 0,
    }));

    return NextResponse.json({ success: true, data: summary });
  } catch (error) {
    console.error('Error fetching unit state:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch unit state' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { propertyId, action, userId, reason, durationMinutes } = body;

    let updateData: Record<string, unknown> = {};

    switch (action) {
      case 'BLOCK':
        const blockedUntil = new Date(Date.now() + (durationMinutes || 30) * 60 * 1000);
        updateData = {
          status: 'BLOCKED',
          blockedAt: new Date(),
          blockedBy: userId,
          blockedUntil,
          blockReason: reason || 'MANUAL_HOLD',
        };
        break;

      case 'RELEASE':
        updateData = {
          status: 'AVAILABLE',
          blockedAt: null,
          blockedBy: null,
          blockedUntil: null,
          blockReason: null,
        };
        break;

      case 'BOOK':
        updateData = {
          status: 'BOOKED',
          bookedAt: new Date(),
        };
        break;

      case 'SELL':
        updateData = {
          status: 'SOLD',
          soldAt: new Date(),
        };
        break;
    }

    const property = await db.property.update({
      where: { id: propertyId },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      data: property,
      message: `Unit ${action.toLowerCase()}ed successfully`,
    });
  } catch (error) {
    console.error('Error updating unit state:', error);
    return NextResponse.json({ success: false, error: 'Failed to update unit state' }, { status: 500 });
  }
}
