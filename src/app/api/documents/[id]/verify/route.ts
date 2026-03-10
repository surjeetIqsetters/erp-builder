/**
 * ============================================
 * DOCUMENT VERIFICATION API
 * ============================================
 * 
 * API endpoint for verifying KYC documents
 * 
 * Endpoints:
 * - POST: Verify/Approve/Reject a document
 * - GET: Get verification details
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth/cookies';

// GET /api/documents/[id]/verify - Get verification details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);

    const { id } = await params;

    const document = await db.document.findUnique({
      where: { id },
    });

    if (!document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    return NextResponse.json({
      document: {
        id: document.id,
        name: document.name,
        type: document.type,
        category: document.category,
        status: document.isVerified ? 'APPROVED' : 'PENDING',
        isVerified: document.isVerified,
        verifiedAt: document.verifiedAt,
        rejectionReason: document.rejectionReason,
        createdAt: document.createdAt,
      }
    });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Error fetching verification details:', error);
    return NextResponse.json(
      { error: 'Failed to fetch verification details' },
      { status: 500 }
    );
  }
}

// POST /api/documents/[id]/verify - Verify/Reject document
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);

    const { id } = await params;
    const body = await request.json();
    const { action, rejectionReason, verificationNotes } = body;

    // Validate action
    if (!['approve', 'reject', 'under_review'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be approve, reject, or under_review' },
        { status: 400 }
      );
    }

    // Find the document
    const existingDoc = await db.document.findUnique({
      where: { id },
    });

    if (!existingDoc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // Build update data
    const updateData: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (action === 'approve') {
      updateData.isVerified = true;
      updateData.verifiedAt = new Date();
      updateData.rejectionReason = null;
    } else if (action === 'reject') {
      if (!rejectionReason) {
        return NextResponse.json(
          { error: 'Rejection reason is required when rejecting a document' },
          { status: 400 }
        );
      }
      updateData.isVerified = false;
      updateData.verifiedAt = new Date();
      updateData.rejectionReason = rejectionReason;
    } else if (action === 'under_review') {
      updateData.isVerified = false;
    }

    // Update the document
    const updatedDoc = await db.document.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      document: updatedDoc,
      message: `Document ${action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'marked under review'} successfully`,
    });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Error verifying document:', error);
    return NextResponse.json(
      { error: 'Failed to verify document' },
      { status: 500 }
    );
  }
}
