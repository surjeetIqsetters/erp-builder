/**
 * ============================================
 * DOCUMENTS API
 * ============================================
 * 
 * CRUD operations for document management
 */

import { NextRequest, NextResponse } from 'next/server';
import { documentService, CreateDocumentInput, DocumentQueryInput } from '@/services/document.service';
import { optionalAuth, requireAuth } from '@/lib/auth/cookies';

// GET /api/documents - List documents with filtering
export async function GET(request: NextRequest) {
  try {
    await optionalAuth(request);

    const searchParams = request.nextUrl.searchParams;
    
    const query: DocumentQueryInput = {
      page: parseInt(searchParams.get('page') || '1'),
      limit: parseInt(searchParams.get('limit') || '20'),
      sortBy: searchParams.get('sortBy') || 'createdAt',
      sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc') || 'desc',
      type: searchParams.get('type')?.split(','),
      category: searchParams.get('category')?.split(','),
      uploadedById: searchParams.get('uploadedById') || undefined,
      bookingId: searchParams.get('bookingId') || undefined,
      customerId: searchParams.get('customerId') || undefined,
      projectId: searchParams.get('projectId') || undefined,
      isPublic: searchParams.get('isPublic') === 'true' ? true : searchParams.get('isPublic') === 'false' ? false : undefined,
      isArchived: searchParams.get('isArchived') === 'true' ? true : undefined,
      search: searchParams.get('search') || undefined,
    };

    const result = await documentService.getDocuments(query);
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching documents:', error);
    return NextResponse.json(
      { error: 'Failed to fetch documents', message: (error as Error).message },
      { status: 500 }
    );
  }
}

// POST /api/documents - Create new document
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const body = await request.json();
    
    const input: CreateDocumentInput = {
      name: body.name,
      type: body.type,
      category: body.category,
      description: body.description,
      fileUrl: body.fileUrl,
      fileSize: body.fileSize,
      mimeType: body.mimeType,
      uploadedById: user.id,
      bookingId: body.bookingId,
      customerId: body.customerId,
      projectId: body.projectId,
      isPublic: body.isPublic,
      tags: body.tags,
      metadata: body.metadata,
    };

    const document = await documentService.uploadDocument(input, user.id);
    
    return NextResponse.json(document, { status: 201 });
  } catch (error) {
    console.error('Error creating document:', error);
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if ((error as Error).message?.includes('validation')) {
      return NextResponse.json(
        { error: 'Validation failed', message: (error as Error).message },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to create document', message: (error as Error).message },
      { status: 500 }
    );
  }
}

// PUT /api/documents - Bulk update
export async function PUT(request: NextRequest) {
  try {
    await requireAuth(request);

    const body = await request.json();
    const { ids, action, data } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'Document IDs required' }, { status: 400 });
    }

    let result: number;

    switch (action) {
      case 'archive':
        result = await documentService.bulkArchive(ids);
        break;
      case 'delete':
        result = await documentService.bulkDelete(ids);
        break;
      case 'updateCategory':
        result = await documentService.bulkUpdateCategory(ids, data.category);
        break;
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    return NextResponse.json({ success: true, count: result });
  } catch (error) {
    if ((error as any).code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Error in bulk operation:', error);
    return NextResponse.json(
      { error: 'Failed to perform bulk operation', message: (error as Error).message },
      { status: 500 }
    );
  }
}
