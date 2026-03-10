'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Shield, Search, Eye, CheckCircle2, XCircle, Clock, AlertTriangle,
  FileText, Upload, User, Phone, Mail, Building2, Calendar,
  ChevronRight, Filter, MoreHorizontal, FileCheck
} from 'lucide-react';

interface KYCRecord {
  id: string;
  customerName: string;
  customerNumber: string;
  email: string;
  phone: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'VERIFIED' | 'REJECTED';
  documentsSubmitted: string[];
  documentsVerified: string[];
  pendingDocuments: string[];
  submittedAt: string;
  verifiedAt?: string;
  verifiedBy?: string;
  notes?: string;
}

const MOCK_KYC_RECORDS: KYCRecord[] = [
  {
    id: '1',
    customerName: 'Rajesh Kumar',
    customerNumber: 'CUST-001',
    email: 'rajesh.kumar@email.com',
    phone: '+91-98765-43210',
    status: 'VERIFIED',
    documentsSubmitted: ['PAN Card', 'Aadhaar Card', 'Passport Photo', 'Address Proof'],
    documentsVerified: ['PAN Card', 'Aadhaar Card', 'Passport Photo', 'Address Proof'],
    pendingDocuments: [],
    submittedAt: '2024-02-15',
    verifiedAt: '2024-02-18',
    verifiedBy: 'Legal Manager',
  },
  {
    id: '2',
    customerName: 'Priya Sharma',
    customerNumber: 'CUST-002',
    email: 'priya.sharma@email.com',
    phone: '+91-87654-32109',
    status: 'IN_PROGRESS',
    documentsSubmitted: ['PAN Card', 'Aadhaar Card', 'Passport Photo'],
    documentsVerified: ['PAN Card', 'Passport Photo'],
    pendingDocuments: ['Address Proof', 'Income Proof'],
    submittedAt: '2024-03-01',
    notes: 'Waiting for address proof document',
  },
  {
    id: '3',
    customerName: 'Amit Patel',
    customerNumber: 'CUST-003',
    email: 'amit.patel@email.com',
    phone: '+91-76543-21098',
    status: 'PENDING',
    documentsSubmitted: ['PAN Card'],
    documentsVerified: [],
    pendingDocuments: ['Aadhaar Card', 'Passport Photo', 'Address Proof', 'Income Proof'],
    submittedAt: '2024-03-10',
  },
  {
    id: '4',
    customerName: 'Sunita Reddy',
    customerNumber: 'CUST-004',
    email: 'sunita.reddy@email.com',
    phone: '+91-65432-10987',
    status: 'REJECTED',
    documentsSubmitted: ['PAN Card', 'Aadhaar Card'],
    documentsVerified: [],
    pendingDocuments: ['Valid PAN Card', 'Aadhaar Card (Clear Copy)'],
    submittedAt: '2024-02-25',
    notes: 'PAN card copy is blurry. Aadhaar card has incorrect details. Please resubmit.',
  },
];

const STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  VERIFIED: { label: 'Verified', color: 'text-green-600', bgColor: 'bg-green-100' },
  IN_PROGRESS: { label: 'In Progress', color: 'text-blue-600', bgColor: 'bg-blue-100' },
  PENDING: { label: 'Pending', color: 'text-yellow-600', bgColor: 'bg-yellow-100' },
  REJECTED: { label: 'Rejected', color: 'text-red-600', bgColor: 'bg-red-100' },
};

const ALL_DOCUMENTS = [
  'PAN Card',
  'Aadhaar Card',
  'Passport Photo',
  'Address Proof',
  'Income Proof',
  'Bank Statement',
  'Photograph',
  'Signature Proof',
];

export function KYCManagementPage() {
  const [records, setRecords] = useState<KYCRecord[]>(MOCK_KYC_RECORDS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedRecord, setSelectedRecord] = useState<KYCRecord | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [verifyDialogOpen, setVerifyDialogOpen] = useState(false);

  const filteredRecords = records.filter(record => {
    const matchesSearch = record.customerName.toLowerCase().includes(search.toLowerCase()) ||
      record.customerNumber.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || record.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Stats
  const stats = {
    total: records.length,
    verified: records.filter(r => r.status === 'VERIFIED').length,
    pending: records.filter(r => r.status === 'PENDING').length,
    inProgress: records.filter(r => r.status === 'IN_PROGRESS').length,
    rejected: records.filter(r => r.status === 'REJECTED').length,
  };

  const handleVerify = () => {
    if (selectedRecord) {
      setRecords(records.map(r => 
        r.id === selectedRecord.id 
          ? { ...r, status: 'VERIFIED', verifiedAt: new Date().toISOString().split('T')[0], verifiedBy: 'Current User' }
          : r
      ));
      setVerifyDialogOpen(false);
      setDetailDialogOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">KYC Management</h2>
          <p className="text-muted-foreground">Verify customer documents and KYC status</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Shield className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Records</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Verified</p>
                <p className="text-2xl font-bold text-green-600">{stats.verified}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">In Progress</p>
                <p className="text-2xl font-bold text-blue-600">{stats.inProgress}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-8 w-8 text-yellow-600" />
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <XCircle className="h-8 w-8 text-red-600" />
              <div>
                <p className="text-sm text-muted-foreground">Rejected</p>
                <p className="text-2xl font-bold text-red-600">{stats.rejected}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Priority Queue */}
      <Card className="border-yellow-200 bg-yellow-50/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-yellow-700">
            <AlertTriangle className="h-5 w-5" />
            Priority Verification Queue
          </CardTitle>
          <CardDescription>Records requiring immediate attention</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {records.filter(r => r.status === 'IN_PROGRESS' || r.status === 'PENDING').slice(0, 3).map(record => (
              <div
                key={record.id}
                className="flex-shrink-0 w-72 p-4 bg-white rounded-lg border cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => { setSelectedRecord(record); setDetailDialogOpen(true); }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>{record.customerName.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-sm">{record.customerName}</p>
                    <p className="text-xs text-muted-foreground">{record.customerNumber}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                  <FileText className="h-3 w-3" />
                  {record.documentsVerified.length}/{record.documentsSubmitted.length} docs verified
                </div>
                <div className="flex gap-1">
                  {record.pendingDocuments.slice(0, 2).map(doc => (
                    <Badge key={doc} variant="outline" className="text-xs">{doc}</Badge>
                  ))}
                  {record.pendingDocuments.length > 2 && (
                    <Badge variant="outline" className="text-xs">+{record.pendingDocuments.length - 2}</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by customer name or number..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="VERIFIED">Verified</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* KYC Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Documents</TableHead>
                <TableHead>Pending</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRecords.map(record => (
                <TableRow key={record.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setSelectedRecord(record); setDetailDialogOpen(true); }}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{record.customerName.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{record.customerName}</p>
                        <p className="text-sm text-muted-foreground">{record.customerNumber}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <FileCheck className="h-4 w-4 text-muted-foreground" />
                      <span>{record.documentsVerified.length}/{record.documentsSubmitted.length}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {record.pendingDocuments.slice(0, 2).map(doc => (
                        <Badge key={doc} variant="destructive" className="text-xs">{doc}</Badge>
                      ))}
                      {record.pendingDocuments.length > 2 && (
                        <Badge variant="outline" className="text-xs">+{record.pendingDocuments.length - 2}</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{new Date(record.submittedAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Badge className={`${STATUS_CONFIG[record.status].bgColor} ${STATUS_CONFIG[record.status].color}`}>
                      {STATUS_CONFIG[record.status].label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {record.verifiedAt ? new Date(record.verifiedAt).toLocaleDateString() : '-'}
                  </TableCell>
                  <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm"><Eye className="h-4 w-4" /></Button>
                      {record.status !== 'VERIFIED' && (
                        <Button variant="ghost" size="sm"><CheckCircle2 className="h-4 w-4" /></Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>KYC Details - {selectedRecord?.customerName}</DialogTitle>
            <DialogDescription>Document verification status</DialogDescription>
          </DialogHeader>
          {selectedRecord && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Customer Number</p>
                  <p className="font-medium">{selectedRecord.customerNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{selectedRecord.email}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{selectedRecord.phone}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge className={`${STATUS_CONFIG[selectedRecord.status].bgColor} ${STATUS_CONFIG[selectedRecord.status].color}`}>
                    {STATUS_CONFIG[selectedRecord.status].label}
                  </Badge>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-3">Documents Status</h4>
                <div className="space-y-2">
                  {ALL_DOCUMENTS.map(doc => {
                    const isSubmitted = selectedRecord.documentsSubmitted.includes(doc);
                    const isVerified = selectedRecord.documentsVerified.includes(doc);
                    return (
                      <div key={doc} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                          <span>{doc}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {isVerified ? (
                            <Badge className="bg-green-600">Verified</Badge>
                          ) : isSubmitted ? (
                            <Badge variant="secondary">Submitted</Badge>
                          ) : (
                            <Badge variant="outline">Not Submitted</Badge>
                          )}
                          {isSubmitted && !isVerified && (
                            <Button variant="ghost" size="sm">
                              {isSubmitted ? <Eye className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {selectedRecord.notes && (
                <div>
                  <h4 className="font-medium mb-2">Notes</h4>
                  <p className="text-sm text-muted-foreground p-3 bg-muted rounded-lg">{selectedRecord.notes}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            {selectedRecord?.status !== 'VERIFIED' && (
              <>
                <Button variant="destructive" onClick={() => { setDetailDialogOpen(false); }}>Reject</Button>
                <Button onClick={() => setVerifyDialogOpen(true)}>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Verify KYC
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Verify Confirmation Dialog */}
      <Dialog open={verifyDialogOpen} onOpenChange={setVerifyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm KYC Verification</DialogTitle>
            <DialogDescription>Are you sure you want to verify this customer's KYC?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVerifyDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleVerify}>Confirm Verification</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default KYCManagementPage;
