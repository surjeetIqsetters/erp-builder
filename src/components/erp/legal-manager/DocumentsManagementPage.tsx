'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  FileText, Upload, Search, Eye, Download, Trash2, CheckCircle, XCircle,
  Clock, AlertTriangle, Folder, File, FileCheck, FileX, Filter, Plus,
  FileSignature, Shield, Scan, Send, MoreHorizontal
} from 'lucide-react';
import { format } from 'date-fns';

// Types
interface Document {
  id: string;
  name: string;
  type: string;
  category: string;
  customerId: string;
  customerName: string;
  bookingId?: string;
  bookingNumber?: string;
  size: number;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'EXPIRED';
  uploadedAt: Date;
  verifiedAt?: Date;
  verifiedBy?: string;
  expiryDate?: Date;
  notes?: string;
  tags: string[];
}

// Mock data
const mockDocuments: Document[] = [
  {
    id: '1',
    name: 'PAN Card',
    type: 'PDF',
    category: 'KYC',
    customerId: 'C001',
    customerName: 'Rajesh Kumar',
    bookingId: 'B001',
    bookingNumber: 'BK-2024-001',
    size: 1024000,
    status: 'VERIFIED',
    uploadedAt: new Date('2024-03-01'),
    verifiedAt: new Date('2024-03-02'),
    verifiedBy: 'Legal Manager',
    tags: ['Identity', 'KYC'],
  },
  {
    id: '2',
    name: 'Aadhaar Card',
    type: 'PDF',
    category: 'KYC',
    customerId: 'C001',
    customerName: 'Rajesh Kumar',
    bookingId: 'B001',
    bookingNumber: 'BK-2024-001',
    size: 2048000,
    status: 'VERIFIED',
    uploadedAt: new Date('2024-03-01'),
    verifiedAt: new Date('2024-03-02'),
    verifiedBy: 'Legal Manager',
    tags: ['Identity', 'KYC'],
  },
  {
    id: '3',
    name: 'Income Proof - Salary Slips',
    type: 'PDF',
    category: 'FINANCIAL',
    customerId: 'C002',
    customerName: 'Priya Sharma',
    bookingId: 'B002',
    bookingNumber: 'BK-2024-002',
    size: 3072000,
    status: 'PENDING',
    uploadedAt: new Date('2024-03-15'),
    tags: ['Income', 'Financial'],
  },
  {
    id: '4',
    name: 'Passport Size Photo',
    type: 'JPG',
    category: 'KYC',
    customerId: 'C003',
    customerName: 'Amit Patel',
    bookingId: 'B003',
    bookingNumber: 'BK-2024-003',
    size: 512000,
    status: 'REJECTED',
    uploadedAt: new Date('2024-03-10'),
    notes: 'Image quality too low. Please upload a clearer photo.',
    tags: ['Identity', 'Photo'],
  },
  {
    id: '5',
    name: 'Bank Statement - 6 Months',
    type: 'PDF',
    category: 'FINANCIAL',
    customerId: 'C001',
    customerName: 'Rajesh Kumar',
    bookingId: 'B001',
    bookingNumber: 'BK-2024-001',
    size: 5120000,
    status: 'EXPIRED',
    uploadedAt: new Date('2023-09-01'),
    expiryDate: new Date('2024-03-01'),
    tags: ['Bank', 'Financial'],
  },
];

const categories = ['KYC', 'FINANCIAL', 'LEGAL', 'AGREEMENT', 'PROPERTY', 'OTHER'];

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export default function DocumentsManagementPage() {
  const [documents, setDocuments] = useState<Document[]>(mockDocuments);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isVerifyOpen, setIsVerifyOpen] = useState(false);

  // Filter documents
  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = 
      doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.bookingNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || doc.category === categoryFilter;
    
    return matchesSearch && matchesStatus && matchesCategory;
  });

  // Stats
  const stats = {
    total: documents.length,
    verified: documents.filter(d => d.status === 'VERIFIED').length,
    pending: documents.filter(d => d.status === 'PENDING').length,
    rejected: documents.filter(d => d.status === 'REJECTED').length,
    expired: documents.filter(d => d.status === 'EXPIRED').length,
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'VERIFIED': return 'bg-green-100 text-green-800';
      case 'PENDING': return 'bg-yellow-100 text-yellow-800';
      case 'REJECTED': return 'bg-red-100 text-red-800';
      case 'EXPIRED': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'KYC': return 'bg-blue-100 text-blue-800';
      case 'FINANCIAL': return 'bg-green-100 text-green-800';
      case 'LEGAL': return 'bg-purple-100 text-purple-800';
      case 'AGREEMENT': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleVerify = (docId: string, status: 'VERIFIED' | 'REJECTED', notes?: string) => {
    setDocuments(documents.map(d => 
      d.id === docId 
        ? { ...d, status, verifiedAt: new Date(), verifiedBy: 'Current User', notes }
        : d
    ));
    setIsVerifyOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Documents Management</h1>
          <p className="text-gray-500">Verify and manage customer documents</p>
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
              <DialogDescription>
                Upload a new document for verification
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Document Name *</Label>
                <Input placeholder="e.g., PAN Card, Aadhaar Card" />
              </div>
              <div className="space-y-2">
                <Label>Category *</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Customer</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="C001">Rajesh Kumar</SelectItem>
                    <SelectItem value="C002">Priya Sharma</SelectItem>
                    <SelectItem value="C003">Amit Patel</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>File</Label>
                <div className="border-2 border-dashed rounded-lg p-8 text-center">
                  <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm text-gray-500">Click to upload or drag and drop</p>
                  <p className="text-xs text-gray-400">PDF, JPG, PNG up to 10MB</p>
                </div>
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
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total</p>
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
                <p className="text-sm text-muted-foreground">Rejected</p>
                <p className="text-2xl font-bold text-red-600">{stats.rejected}</p>
              </div>
              <XCircle className="h-8 w-8 text-red-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Expired</p>
                <p className="text-2xl font-bold text-gray-600">{stats.expired}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search documents..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="VERIFIED">Verified</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
                <SelectItem value="EXPIRED">Expired</SelectItem>
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Documents Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Document</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDocuments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                    No documents found
                  </TableCell>
                </TableRow>
              ) : (
                filteredDocuments.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-muted rounded">
                          <FileText className="h-5 w-5 text-gray-600" />
                        </div>
                        <div>
                          <p className="font-medium">{doc.name}</p>
                          <p className="text-sm text-muted-foreground">{formatFileSize(doc.size)} • {doc.type}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{doc.customerName}</p>
                        <p className="text-sm text-muted-foreground">{doc.bookingNumber}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getCategoryColor(doc.category)}>
                        {doc.category}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm">{format(new Date(doc.uploadedAt), 'dd MMM yyyy')}</p>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(doc.status)}>
                        {doc.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedDoc(doc);
                            setIsDetailOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                        {doc.status === 'PENDING' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-green-600"
                            onClick={() => {
                              setSelectedDoc(doc);
                              setIsVerifyOpen(true);
                            }}
                          >
                            <CheckCircle className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Document Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Document Details</DialogTitle>
          </DialogHeader>
          {selectedDoc && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-muted rounded-lg">
                  <FileText className="h-8 w-8 text-gray-600" />
                </div>
                <div>
                  <p className="font-semibold text-lg">{selectedDoc.name}</p>
                  <p className="text-sm text-muted-foreground">{formatFileSize(selectedDoc.size)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Category</p>
                  <Badge className={getCategoryColor(selectedDoc.category)}>
                    {selectedDoc.category}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge className={getStatusColor(selectedDoc.status)}>
                    {selectedDoc.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Customer</p>
                  <p className="font-medium">{selectedDoc.customerName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Booking</p>
                  <p className="font-medium">{selectedDoc.bookingNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Uploaded</p>
                  <p className="font-medium">{format(new Date(selectedDoc.uploadedAt), 'dd MMM yyyy')}</p>
                </div>
                {selectedDoc.verifiedAt && (
                  <div>
                    <p className="text-sm text-muted-foreground">Verified</p>
                    <p className="font-medium">{format(new Date(selectedDoc.verifiedAt), 'dd MMM yyyy')}</p>
                  </div>
                )}
              </div>

              {selectedDoc.notes && (
                <div>
                  <p className="text-sm text-muted-foreground">Notes</p>
                  <p className="mt-1 p-3 bg-muted rounded-lg text-sm">{selectedDoc.notes}</p>
                </div>
              )}

              {selectedDoc.tags.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Tags</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedDoc.tags.map((tag, i) => (
                      <Badge key={i} variant="outline">{tag}</Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <Button className="flex-1">
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
                <Button variant="outline" className="flex-1">
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Verify Dialog */}
      <Dialog open={isVerifyOpen} onOpenChange={setIsVerifyOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Verify Document</DialogTitle>
            <DialogDescription>
              Review and verify this document
            </DialogDescription>
          </DialogHeader>
          {selectedDoc && (
            <div className="space-y-4 py-4">
              <div className="bg-muted p-3 rounded-lg">
                <p className="font-medium">{selectedDoc.name}</p>
                <p className="text-sm text-muted-foreground">{selectedDoc.customerName}</p>
              </div>
              <div className="space-y-2">
                <Label>Notes (optional)</Label>
                <Textarea placeholder="Add verification notes..." rows={3} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsVerifyOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => selectedDoc && handleVerify(selectedDoc.id, 'REJECTED')}>
              Reject
            </Button>
            <Button onClick={() => selectedDoc && handleVerify(selectedDoc.id, 'VERIFIED')}>
              Verify
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
