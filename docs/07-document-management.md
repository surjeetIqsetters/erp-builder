# Document Management

## 📋 Overview

The Document Management module handles all document-related operations including upload, storage, categorization, and retrieval.

### Features
- Document upload with file validation
- Document categorization and tagging
- Version control
- Access control (public/private)
- Bulk operations
- Storage usage tracking

---

## 🗄️ Database Schema

### Prisma Model: `Document`

```prisma
model Document {
  id                    String              @id @default(cuid())
  
  // Document details
  name                  String
  type                  String              // PDF, IMAGE, DOC, etc.
  category              String              // KYC, AGREEMENT, LEGAL, FINANCIAL
  description           String?
  
  // File info
  fileUrl               String              @map("file_url")
  fileSize              Int                 @map("file_size")
  mimeType              String              @map("mime_type")
  
  // Relations
  uploadedById          String?             @map("uploaded_by_id")
  bookingId             String?             @map("booking_id")
  customerId            String?             @map("customer_id")
  projectId             String?             @map("project_id")
  
  // Visibility
  isPublic              Boolean             @default(false) @map("is_public")
  isArchived            Boolean             @default(false) @map("is_archived")
  
  // Metadata
  tags                  String?             // JSON array
  metadata              String?             // JSON object
  
  createdAt             DateTime            @default(now()) @map("created_at")
  updatedAt             DateTime            @updatedAt @map("updated_at")

  @@index([type])
  @@index([category])
  @@map("documents")
}
```

---

## 📦 Repository Layer

### File: `src/repositories/document.repository.ts`

```typescript
import { Document } from '@prisma/client';
import { BaseRepository, Filter, PaginatedResult } from './base.repository';
import { logger } from '@/lib/core/logger';

export type DocumentWithRelations = Document & {
  uploadedBy?: { id: string; name: string } | null;
  booking?: { id: string; bookingNumber: string } | null;
  customer?: { id: string; name: string } | null;
  project?: { id: string; name: string } | null;
};

export interface CreateDocumentDTO {
  name: string;
  type: string;
  category: string;
  description?: string | null;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  uploadedById?: string | null;
  bookingId?: string | null;
  customerId?: string | null;
  projectId?: string | null;
  isPublic?: boolean;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export interface UpdateDocumentDTO {
  name?: string;
  description?: string | null;
  isPublic?: boolean;
  isArchived?: boolean;
  tags?: string[];
}

export interface DocumentFilterDTO extends Filter<Document> {
  search?: string;
  type?: string | string[];
  category?: string | string[];
  uploadedById?: string;
  bookingId?: string;
  customerId?: string;
  projectId?: string;
  isPublic?: boolean;
  isArchived?: boolean;
}

export class DocumentRepository extends BaseRepository<Document, CreateDocumentDTO, UpdateDocumentDTO> {
  constructor() {
    super('document');
  }

  async findByBooking(bookingId: string): Promise<Document[]> {
    return this.findMany({ bookingId } as Filter<Document>);
  }

  async findByCustomer(customerId: string): Promise<Document[]> {
    return this.findMany({ customerId } as Filter<Document>);
  }

  async findPublic(): Promise<Document[]> {
    return this.findMany({ isPublic: true, isArchived: false } as Filter<Document>);
  }

  async archive(id: string): Promise<Document> {
    return this.update(id, { isArchived: true });
  }

  async restore(id: string): Promise<Document> {
    return this.update(id, { isArchived: false });
  }

  async getStatistics(projectId?: string) {
    const where = projectId ? { projectId } : {};

    const [total, byType, byCategory, sizeAgg] = await Promise.all([
      this.model.count({ where }),
      this.model.groupBy({ by: ['type'], where, _count: true }),
      this.model.groupBy({ by: ['category'], where, _count: true }),
      this.model.aggregate({ where, _sum: { fileSize: true } }),
    ]);

    return {
      total,
      byType: byType.map(t => ({ type: t.type, count: t._count })),
      byCategory: byCategory.map(c => ({ category: c.category, count: c._count })),
      totalSize: (sizeAgg._sum.fileSize as number) || 0,
    };
  }

  async getStorageUsage(projectId?: string) {
    const where = projectId ? { projectId } : {};
    const result = await this.model.aggregate({
      where,
      _sum: { fileSize: true },
      _count: true,
    });

    return {
      totalSize: (result._sum.fileSize as number) || 0,
      documentCount: result._count,
    };
  }

  async bulkArchive(ids: string[]): Promise<number> {
    return this.updateMany(
      { id: { in: ids } } as Filter<Document>,
      { isArchived: true }
    );
  }

  async bulkDelete(ids: string[]): Promise<number> {
    return this.deleteMany({ id: { in: ids } } as Filter<Document>);
  }
}

export const documentRepository = new DocumentRepository();
```

---

## 🔧 Service Layer

### File: `src/services/document.service.ts`

```typescript
import { Document } from '@prisma/client';
import { 
  documentRepository, 
  DocumentRepository, 
  CreateDocumentDTO, 
  UpdateDocumentDTO,
  DocumentFilterDTO 
} from '@/repositories/document.repository';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { NotFoundError, ValidationError, BusinessRuleError, assertExists } from '@/lib/core/errors';

export interface CreateDocumentInput {
  name: string;
  type: string;
  category: string;
  description?: string | null;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  uploadedById?: string | null;
  bookingId?: string | null;
  customerId?: string | null;
  projectId?: string | null;
  isPublic?: boolean;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export const DOCUMENT_CATEGORIES = {
  KYC: 'KYC Documents',
  AGREEMENT: 'Agreements',
  LEGAL: 'Legal Documents',
  FINANCIAL: 'Financial Documents',
  TECHNICAL: 'Technical Documents',
  MARKETING: 'Marketing Materials',
  OTHER: 'Other',
} as const;

export class DocumentService {
  private repository: DocumentRepository;
  private cachePrefix = 'document';
  private cacheTTL = 600;

  constructor(repository: DocumentRepository = documentRepository) {
    this.repository = repository;
  }

  /**
   * Upload a new document
   */
  async uploadDocument(input: CreateDocumentInput, userId?: string): Promise<Document> {
    // Validate file size (max 50MB)
    const maxSize = 50 * 1024 * 1024;
    if (input.fileSize > maxSize) {
      throw new ValidationError('File size exceeds maximum allowed (50MB)', { 
        fileSize: input.fileSize 
      });
    }

    const document = await this.repository.create({
      ...input,
      uploadedById: userId || input.uploadedById,
      isPublic: input.isPublic ?? false,
      isArchived: false,
    });

    await eventBus.emit('document.uploaded', {
      documentId: document.id,
      name: document.name,
      type: document.type,
    });

    logger.info('Document uploaded', { documentId: document.id, name: document.name });

    return document;
  }

  /**
   * Get document by ID
   */
  async getDocumentById(id: string) {
    const cacheKey = `${this.cachePrefix}:${id}`;
    const cached = await cache.get(cacheKey);
    if (cached) return cached;

    const document = await this.repository.findByIdWithRelations(id);
    assertExists(document, 'Document', id);

    await cache.set(cacheKey, document, this.cacheTTL);
    return document;
  }

  /**
   * Get documents with filtering
   */
  async getDocuments(query: DocumentQueryInput): Promise<PaginatedDocuments> {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = query;

    const filter: DocumentFilterDTO = {
      type: query.type,
      category: query.category,
      uploadedById: query.uploadedById,
      bookingId: query.bookingId,
      customerId: query.customerId,
      projectId: query.projectId,
      isPublic: query.isPublic,
      isArchived: query.isArchived,
      search: query.search,
    };

    return this.repository.findWithFilter(filter, page, limit, sortBy, sortOrder);
  }

  /**
   * Update document
   */
  async updateDocument(id: string, input: UpdateDocumentInput): Promise<Document> {
    const document = await this.repository.findById(id);
    assertExists(document, 'Document', id);

    const updated = await this.repository.update(id, input);

    await cache.delete(`${this.cachePrefix}:${id}`);
    await eventBus.emit('document.updated', { documentId: id, changes: input });

    return updated;
  }

  /**
   * Archive document
   */
  async archiveDocument(id: string): Promise<Document> {
    const document = await this.repository.archive(id);
    await cache.delete(`${this.cachePrefix}:${id}`);
    await eventBus.emit('document.archived', { documentId: id });
    return document;
  }

  /**
   * Delete document
   */
  async deleteDocument(id: string): Promise<void> {
    const document = await this.repository.findById(id);
    assertExists(document, 'Document', id);

    if (document.bookingId) {
      throw new BusinessRuleError('Cannot delete document linked to an active booking', { 
        documentId: id 
      });
    }

    await this.repository.delete(id);
    await cache.delete(`${this.cachePrefix}:${id}`);
    await eventBus.emit('document.deleted', { documentId: id });
  }

  /**
   * Get storage usage
   */
  async getStorageUsage(projectId?: string) {
    return this.repository.getStorageUsage(projectId);
  }

  /**
   * Bulk archive documents
   */
  async bulkArchive(ids: string[]): Promise<number> {
    const count = await this.repository.bulkArchive(ids);
    await Promise.all(ids.map(id => cache.delete(`${this.cachePrefix}:${id}`)));
    return count;
  }
}

export const documentService = new DocumentService();
```

---

## 🌐 API Routes

### File: `src/app/api/documents/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { documentService, CreateDocumentInput } from '@/services/document.service';
import { getAuthContext } from '@/lib/auth/cookies';

// GET /api/documents
export async function GET(request: NextRequest) {
  try {
    const { user } = await getAuthContext(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const searchParams = request.nextUrl.searchParams;
    
    const query = {
      page: parseInt(searchParams.get('page') || '1'),
      limit: parseInt(searchParams.get('limit') || '20'),
      sortBy: searchParams.get('sortBy') || 'createdAt',
      sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc') || 'desc',
      type: searchParams.get('type')?.split(','),
      category: searchParams.get('category')?.split(','),
      bookingId: searchParams.get('bookingId') || undefined,
      customerId: searchParams.get('customerId') || undefined,
      projectId: searchParams.get('projectId') || undefined,
      search: searchParams.get('search') || undefined,
    };

    const result = await documentService.getDocuments(query);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch documents' }, { status: 500 });
  }
}

// POST /api/documents
export async function POST(request: NextRequest) {
  try {
    const { user } = await getAuthContext(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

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
    };

    const document = await documentService.uploadDocument(input, user.id);
    return NextResponse.json(document, { status: 201 });
  } catch (error) {
    if ((error as Error).message.includes('validation')) {
      return NextResponse.json({ error: (error as Error).message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to upload document' }, { status: 500 });
  }
}

// PUT /api/documents - Bulk operations
export async function PUT(request: NextRequest) {
  try {
    const { user } = await getAuthContext(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { ids, action, data } = body;

    let result: number;

    switch (action) {
      case 'archive':
        result = await documentService.bulkArchive(ids);
        break;
      case 'delete':
        result = await documentService.bulkDelete(ids);
        break;
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    return NextResponse.json({ success: true, count: result });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to perform bulk operation' }, { status: 500 });
  }
}
```

---

## 🖥️ Frontend Component

### File: `src/components/erp/documents/DocumentList.tsx`

```tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from '@/components/ui/table';
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger 
} from '@/components/ui/dialog';
import { 
  FileText, Upload, Download, Trash2, Archive, Search, Filter 
} from 'lucide-react';

interface Document {
  id: string;
  name: string;
  type: string;
  category: string;
  fileSize: number;
  isPublic: boolean;
  isArchived: boolean;
  createdAt: string;
  uploadedBy?: { name: string } | null;
}

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

const CategoryBadge = ({ category }: { category: string }) => {
  const colors: Record<string, string> = {
    KYC: 'bg-blue-100 text-blue-700',
    AGREEMENT: 'bg-green-100 text-green-700',
    LEGAL: 'bg-red-100 text-red-700',
    FINANCIAL: 'bg-yellow-100 text-yellow-700',
    MARKETING: 'bg-purple-100 text-purple-700',
  };
  
  return (
    <Badge className={colors[category] || 'bg-gray-100 text-gray-700'}>
      {category}
    </Badge>
  );
};

export default function DocumentList() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const fetchDocuments = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (categoryFilter) params.append('category', categoryFilter);
      
      const response = await fetch(`/api/documents?${params.toString()}`);
      const data = await response.json();
      setDocuments(data.data || []);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [search, categoryFilter]);

  const deleteDocument = async (id: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    
    try {
      await fetch(`/api/documents/${id}`, { method: 'DELETE' });
      fetchDocuments();
    } catch (error) {
      console.error('Failed to delete document:', error);
    }
  };

  const archiveDocument = async (id: string) => {
    try {
      await fetch(`/api/documents/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'archive' }),
      });
      fetchDocuments();
    } catch (error) {
      console.error('Failed to archive document:', error);
    }
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Documents</h1>
          <p className="text-gray-500">Manage all documents</p>
        </div>
        <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Upload className="h-4 w-4 mr-2" />
              Upload Document
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload Document</DialogTitle>
            </DialogHeader>
            <UploadForm onSuccess={() => { setIsUploadOpen(false); fetchDocuments(); }} />
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search documents..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="border rounded-md px-3 py-2"
            >
              <option value="">All Categories</option>
              <option value="KYC">KYC Documents</option>
              <option value="AGREEMENT">Agreements</option>
              <option value="LEGAL">Legal Documents</option>
              <option value="FINANCIAL">Financial Documents</option>
              <option value="MARKETING">Marketing Materials</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Documents Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Uploaded By</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : documents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    No documents found
                  </TableCell>
                </TableRow>
              ) : (
                documents.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-gray-400" />
                        <span className="font-medium">{doc.name}</span>
                        {doc.isArchived && (
                          <Badge variant="outline" className="text-xs">Archived</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <CategoryBadge category={doc.category} />
                    </TableCell>
                    <TableCell>{doc.type}</TableCell>
                    <TableCell>{formatFileSize(doc.fileSize)}</TableCell>
                    <TableCell>{doc.uploadedBy?.name || '-'}</TableCell>
                    <TableCell>{new Date(doc.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => archiveDocument(doc.id)}
                        >
                          <Archive className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => deleteDocument(doc.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function UploadForm({ onSuccess }: { onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    name: '',
    category: 'KYC',
    description: '',
  });
  const [file, setFile] = useState<File | null>(null);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // In production, upload file to storage first
    // Then create document record with file URL
    
    try {
      const response = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          fileUrl: '/uploads/' + (file?.name || 'document.pdf'),
          fileSize: file?.size || 0,
          mimeType: file?.type || 'application/pdf',
          type: file?.name?.split('.').pop()?.toUpperCase() || 'PDF',
        }),
      });
      
      if (response.ok) {
        onSuccess();
      }
    } catch (error) {
      console.error('Failed to upload document:', error);
    }
  };

  return (
    <form onSubmit={handleUpload} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Document Name *</label>
        <Input
          required
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Category</label>
        <select
          value={formData.category}
          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
          className="w-full border rounded-md px-3 py-2"
        >
          <option value="KYC">KYC Documents</option>
          <option value="AGREEMENT">Agreements</option>
          <option value="LEGAL">Legal Documents</option>
          <option value="FINANCIAL">Financial Documents</option>
          <option value="MARKETING">Marketing Materials</option>
          <option value="OTHER">Other</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">File</label>
        <Input
          type="file"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          className="w-full border rounded-md px-3 py-2"
          rows={3}
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline">Cancel</Button>
        <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
          Upload
        </Button>
      </div>
    </form>
  );
}
```

---

## 📊 Document Categories

| Category | Description | File Types |
|----------|-------------|------------|
| KYC | Identity verification documents | PDF, JPG, PNG |
| AGREEMENT | Sales and legal agreements | PDF, DOC |
| LEGAL | Legal notices, court orders | PDF, DOC |
| FINANCIAL | Payment proofs, invoices | PDF, XLS |
| TECHNICAL | Building plans, specifications | PDF, DWG |
| MARKETING | Brochures, promotional materials | PDF, JPG, MP4 |
| OTHER | Miscellaneous documents | All types |

---

## 🔒 Access Control

### Document Visibility
- **Public**: Accessible to all authenticated users
- **Private**: Only accessible to uploader and admins
- **Archived**: Hidden from default views, accessible to admins

### Permissions
| Role | View | Upload | Delete | Archive |
|------|------|--------|--------|---------|
| Admin | ✅ | ✅ | ✅ | ✅ |
| Manager | ✅ | ✅ | ❌ | ✅ |
| Executive | ✅ | ✅ | ❌ | ❌ |
| Customer | Own Only | ✅ | Own Only | ❌ |
