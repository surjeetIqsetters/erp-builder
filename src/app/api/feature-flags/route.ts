/**
 * Feature Flags API
 * GET /api/feature-flags - Get all flags
 * POST /api/feature-flags - Update a flag
 */

import { NextRequest, NextResponse } from 'next/server';
import { featureFlags } from '@/lib/feature-flags';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId') || undefined;
  const userRole = searchParams.get('userRole') || undefined;

  const flags = featureFlags.getAllFlags().map(flag => ({
    ...flag,
    isEnabled: featureFlags.isEnabled(flag.key, { userId, userRole }),
  }));

  return NextResponse.json({
    success: true,
    data: flags,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, key, ...params } = body;

    switch (action) {
      case 'enable':
        featureFlags.enable(key);
        break;
      case 'disable':
        featureFlags.disable(key);
        break;
      case 'kill':
        featureFlags.killSwitch(key);
        break;
      case 'resetKill':
        featureFlags.resetKillSwitch(key);
        break;
      case 'setRollout':
        featureFlags.setRollout(key, params.percentage);
        break;
      case 'addTargetUser':
        featureFlags.addTargetUser(key, params.userId);
        break;
      case 'removeTargetUser':
        featureFlags.removeTargetUser(key, params.userId);
        break;
      default:
        return NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      data: featureFlags.getFlag(key),
    });
  } catch (error) {
    console.error('Feature flag update error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update feature flag' },
      { status: 500 }
    );
  }
}
