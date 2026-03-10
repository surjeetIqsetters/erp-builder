/**
 * ============================================
 * SINGLE DOCUMENT API
 * ============================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { documentService } from '@/services/document.service';
import { requireAuth } from '@/lib/auth/cookies';

// GET /api/documents/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);

    const { id } = await params;
    const document = await documentService.getDocumentById(id);
    
    return NextResponse.json(document);
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('not found')) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to fetch document' }, { status: 500 });
  }
}

// PUT /api/documents/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);

    const { id } = await params;
    const body = await request.json();
    
    const document = await documentService.updateDocument(id, {
      name: body.name,
      description: body.description,
      isPublic: body.isPublic,
      tags: body.tags,
      metadata: body.metadata,
    });
    
    return NextResponse.json(document);
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('not found')) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to update document' }, { status: 500 });
  }
}

// DELETE /api/documents/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);

    const { id } = await params;
    await documentService.deleteDocument(id);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('not found')) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }
    if ((error as Error).message?.includes('Cannot delete')) {
      return NextResponse.json({ error: (error as Error).message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to delete document' }, { status: 500 });
  }
}

// PATCH /api/documents/[id] - Archive/Restore/Visibility
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(request);

    const { id } = await params;
    const body = await request.json();
    const { action } = body;

    let document;

    switch (action) {
      case 'archive':
        document = await documentService.archiveDocument(id);
        break;
      case 'restore':
        document = await documentService.restoreDocument(id);
        break;
      case 'makePublic':
        document = await documentService.makePublic(id);
        break;
      case 'makePrivate':
        document = await documentService.makePrivate(id);
        break;
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    return NextResponse.json(document);
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Failed to perform action' }, { status: 500 });
  }
}
