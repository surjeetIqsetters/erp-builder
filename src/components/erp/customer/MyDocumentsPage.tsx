'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  FileText, Upload, Download, Eye, Trash2, Folder, File, CheckCircle,
  Clock, XCircle, Search, Filter, Plus
} from 'lucide-react';
import { format } from 'date-fns';

// Types
interface Document {
  id: string;
  name: string;
  type: string;
  category: string;
  size: number;
  status: 'VERIFIED' | 'PENDING' | 'REJECTED' | 'REQUIRED';
  uploadedAt?: Date;
  verifiedAt?: Date;
  remarks?: string;
  required?: boolean;
}

// Mock data
const mockDocuments: Document[] = [
  { id: '1', name: 'Booking Receipt', type: 'PDF', category: 'Booking', size: 1024000, status: 'VERIFIED', uploadedAt: new Date('2024-01-16'), verifiedAt: new Date('2024-01-16') },
  { id: '2', name: 'Agreement Copy - Sale Deed', type: 'PDF', category: 'Legal', size: 2048000, status: 'VERIFIED', uploadedAt: new Date('2024-02-20'), verifiedAt: new Date('2024-02-21') },
  { id: '3', name: 'Payment Receipt - Booking', type: 'PDF', category: 'Finance', size: 512000, status: 'VERIFIED', uploadedAt: new Date('2024-01-15'), verifiedAt: new Date('2024-01-15') },
  { id: '4', name: 'Payment Receipt - Installment 1', type: 'PDF', category: 'Finance', size: 512000, status: 'VERIFIED', uploadedAt: new Date('2024-02-15'), verifiedAt: new Date('2024-02-15') },
  { id: '5', name: 'Payment Receipt - Installment 2', type: 'PDF', category: 'Finance', size: 512000, status: 'VERIFIED', uploadedAt: new Date('2024-03-20'), verifiedAt: new Date('2024-03-20') },
  { id: '6', name: 'Allotment Letter', type: 'PDF', category: 'Booking', size: 307200, status: 'VERIFIED', uploadedAt: new Date('2024-01-20'), verifiedAt: new Date('2024-01-20') },
  { id: '7', name: 'Possession Letter', type: 'PDF', category: 'Legal', size: 256000, status: 'REQUIRED', required: true },
  { id: '8', name: 'NOC from Bank', type: 'PDF', category: 'Legal', size: 0, status: 'PENDING', uploadedAt: new Date('2024-03-25'), remarks: 'Document under verification' },
];

const requiredDocuments = [
  { name: 'PAN Card', status: 'uploaded' },
  { name: 'Aadhaar Card', status: 'uploaded' },
  { name: 'Passport Photo', status: 'uploaded' },
  { name: 'Address Proof', status: 'uploaded' },
  { name: 'Income Proof', status: 'uploaded' },
  { name: 'Bank Statement', status: 'required' },
];

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export default function MyDocumentsPage() {
  const [documents] = useState<Document[]>(mockDocuments);
  const [searchTerm, setSearchTerm] = useState('');
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const filteredDocuments = documents.filter(doc =>
    doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    total: documents.length,
    verified: documents.filter(d => d.status === 'VERIFIED').length,
    pending: documents.filter(d => d.status === 'PENDING').length,
    required: documents.filter(d => d.status === 'REQUIRED').length,
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'VERIFIED': return 'bg-green-100 text-green-800';
      case 'PENDING': return 'bg-yellow-100 text-yellow-800';
      case 'REJECTED': return 'bg-red-100 text-red-800';
      case 'REQUIRED': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Booking': return 'bg-blue-100 text-blue-800';
      case 'Legal': return 'bg-purple-100 text-purple-800';
      case 'Finance': return 'bg-green-100 text-green-800';
      case 'KYC': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Documents</h1>
          <p className="text-gray-500">Access and manage your documents</p>
        </div>
        <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
          <DialogTrigger asChild>
            <Button>
              <Upload className="h-4 w-4 mr-2" />
              Upload Document
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Upload Document</DialogTitle>
              <DialogDescription>Upload a new document</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Document Type</Label>
                <select className="w-full border rounded-md p-2">
                  <option>Bank Statement</option>
                  <option>NOC from Bank</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="border-2 border-dashed rounded-lg p-8 text-center">
                <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm text-gray-500">Click to upload or drag and drop</p>
                <p className="text-xs text-gray-400">PDF, JPG, PNG up to 10MB</p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsUploadOpen(false)}>Cancel</Button>
              <Button onClick={() => setIsUploadOpen(false)}>Upload</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Documents</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Folder className="h-8 w-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Verified</p>
                <p className="text-2xl font-bold text-green-600">{stats.verified}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Required</p>
                <p className="text-2xl font-bold text-blue-600">{stats.required}</p>
              </div>
              <FileText className="h-8 w-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Required Documents Alert */}
      {stats.required > 0 && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-blue-600" />
              <div className="flex-1">
                <p className="font-medium text-blue-800">Required Documents Pending</p>
                <p className="text-sm text-blue-600">Please upload the required documents to complete your file</p>
              </div>
              <Button variant="outline" size="sm">
                View Required
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search documents..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDocuments.map((doc) => (
          <Card key={doc.id} className="hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => { setSelectedDoc(doc); setIsDetailOpen(true); }}>
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-muted rounded">
                  <FileText className="h-6 w-6 text-gray-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{doc.name}</p>
                  <p className="text-sm text-muted-foreground">{doc.size > 0 ? formatFileSize(doc.size) : 'Not uploaded'}</p>
                </div>
                <Badge className={getStatusColor(doc.status)}>
                  {doc.status}
                </Badge>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <Badge variant="outline" className={getCategoryColor(doc.category)}>
                  {doc.category}
                </Badge>
                {doc.uploadedAt && (
                  <span className="text-xs text-muted-foreground">
                    {format(doc.uploadedAt, 'dd MMM yyyy')}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Document Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Document Details</DialogTitle>
          </DialogHeader>
          {selectedDoc && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-muted rounded-lg">
                  <FileText className="h-8 w-8 text-gray-600" />
                </div>
                <div>
                  <p className="font-semibold">{selectedDoc.name}</p>
                  <p className="text-sm text-muted-foreground">{selectedDoc.size > 0 ? formatFileSize(selectedDoc.size) : 'Not uploaded'}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Category</p>
                  <Badge className={getCategoryColor(selectedDoc.category)}>{selectedDoc.category}</Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge className={getStatusColor(selectedDoc.status)}>{selectedDoc.status}</Badge>
                </div>
              </div>

              {selectedDoc.uploadedAt && (
                <div>
                  <p className="text-sm text-muted-foreground">Uploaded</p>
                  <p className="font-medium">{format(selectedDoc.uploadedAt, 'dd MMMM yyyy')}</p>
                </div>
              )}

              {selectedDoc.remarks && (
                <div>
                  <p className="text-sm text-muted-foreground">Remarks</p>
                  <p className="text-sm bg-muted p-2 rounded">{selectedDoc.remarks}</p>
                </div>
              )}

              {selectedDoc.status !== 'REQUIRED' && (
                <div className="flex gap-2">
                  <Button className="flex-1" variant="outline">
                    <Eye className="h-4 w-4 mr-2" />
                    View
                  </Button>
                  <Button className="flex-1">
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
              )}

              {selectedDoc.status === 'REQUIRED' && (
                <Button className="w-full">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Document
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
