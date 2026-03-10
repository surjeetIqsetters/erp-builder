/**
 * API Route: Single Agreement Operations
 * GET /api/agreements/[id] - Get agreement details
 * PUT /api/agreements/[id] - Update agreement (status, content, etc.)
 * DELETE /api/agreements/[id] - Delete draft agreement
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/agreements/[id] - Get a single agreement
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const agreement = await db.agreement.findUnique({
      where: { id },
      include: {
        booking: {
          include: {
            property: {
              include: {
                project: { select: { id: true, name: true, location: true, reraNumber: true } },
                tower: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    });

    if (!agreement) {
      return NextResponse.json(
        { success: false, error: 'Agreement not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: agreement,
    });
  } catch (error) {
    console.error('Error fetching agreement:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch agreement' },
      { status: 500 }
    );
  }
}

// PUT /api/agreements/[id] - Update agreement
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Check if agreement exists
    const existingAgreement = await db.agreement.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!existingAgreement) {
      return NextResponse.json(
        { success: false, error: 'Agreement not found' },
        { status: 404 }
      );
    }

    // Prepare update data
    const updateData: Record<string, unknown> = {};

    // Handle status changes
    if (body.status) {
      updateData.status = body.status;

      // Add timestamp based on status
      if (body.status === 'SIGNED') {
        updateData.signedAt = new Date();
      } else if (body.status === 'REGISTERED') {
        updateData.registeredAt = new Date();
      } else if (body.status === 'SENT_FOR_SIGNATURE') {
        updateData.sentForSignatureAt = new Date();
      }
    }

    // Handle content updates
    if (body.content !== undefined) {
      updateData.content = body.content;
    }

    if (body.variables !== undefined) {
      updateData.variables = body.variables;
    }

    if (body.clauses !== undefined) {
      updateData.clauses = body.clauses;
    }

    if (body.specialConditions !== undefined) {
      updateData.specialConditions = body.specialConditions;
    }

    if (body.witnesses !== undefined) {
      updateData.witnesses = body.witnesses;
    }

    if (body.coApplicants !== undefined) {
      updateData.coApplicants = body.coApplicants;
    }

    if (body.pdfUrl !== undefined) {
      updateData.pdfUrl = body.pdfUrl;
    }

    if (body.signedPdfUrl !== undefined) {
      updateData.signedPdfUrl = body.signedPdfUrl;
    }

    // Increment version on content changes
    if (body.content || body.clauses || body.specialConditions) {
      updateData.version = (existingAgreement.version || 1) + 1;
    }

    const agreement = await db.agreement.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      data: agreement,
      message: 'Agreement updated successfully',
    });
  } catch (error) {
    console.error('Error updating agreement:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update agreement' },
      { status: 500 }
    );
  }
}

// DELETE /api/agreements/[id] - Delete draft agreement
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Check if agreement exists and is a draft
    const agreement = await db.agreement.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!agreement) {
      return NextResponse.json(
        { success: false, error: 'Agreement not found' },
        { status: 404 }
      );
    }

    // Only allow deletion of draft agreements
    if (agreement.status !== 'DRAFT') {
      return NextResponse.json(
        { success: false, error: 'Only draft agreements can be deleted' },
        { status: 400 }
      );
    }

    await db.agreement.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Agreement deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting agreement:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete agreement' },
      { status: 500 }
    );
  }
}
