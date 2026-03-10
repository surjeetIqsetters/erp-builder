import { NextRequest, NextResponse } from 'next/server';

// POST /api/signatures/[id]/initiate - Initiate signing process
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));

    // In production, this would:
    // 1. Validate the signature request exists and is in PENDING status
    // 2. Send notifications (email/SMS) to all signers
    // 3. Update the status to SENT
    // 4. Log the action in audit trail

    // Mock response
    const initiatedRequest = {
      id,
      status: 'SENT',
      initiatedAt: new Date().toISOString(),
      signers: [
        {
          id: 'signer-001',
          name: 'Rajesh Kumar',
          email: 'rajesh.kumar@email.com',
          phone: '+91-98765-43210',
          status: 'NOTIFIED',
          notifiedAt: new Date().toISOString(),
        },
      ],
      auditLog: [
        {
          id: `log-${Date.now()}`,
          action: 'Signing initiated',
          performedBy: 'Current User',
          performedAt: new Date().toISOString(),
          details: 'Sent notifications to all signers via email and SMS',
        },
      ],
    };

    return NextResponse.json({
      success: true,
      data: initiatedRequest,
      message: 'Signing process initiated successfully. Notifications sent to all signers.',
    });
  } catch (error) {
    console.error('Error initiating signing:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to initiate signing process' },
      { status: 500 }
    );
  }
}
