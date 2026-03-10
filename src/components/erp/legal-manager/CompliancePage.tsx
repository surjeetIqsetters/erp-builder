'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  ClipboardCheck, Search, Eye, CheckCircle, XCircle, AlertTriangle,
  Clock, Shield, FileText, Building, Calendar, AlertCircle, ExternalLink,
  Bell, RefreshCw, Download
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';

// Types
interface ComplianceItem {
  id: string;
  category: string;
  title: string;
  description: string;
  projectId?: string;
  projectName?: string;
  status: 'COMPLIANT' | 'PENDING' | 'NON_COMPLIANT' | 'EXPIRING';
  dueDate?: Date;
  expiryDate?: Date;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  assignedTo?: string;
  completedAt?: Date;
  documents: string[];
  remarks?: string;
}

// Mock data
const mockComplianceItems: ComplianceItem[] = [
  {
    id: '1',
    category: 'RERA',
    title: 'RERA Registration',
    description: 'Project registration with Real Estate Regulatory Authority',
    projectId: 'P001',
    projectName: 'Green Valley',
    status: 'COMPLIANT',
    dueDate: new Date('2024-01-01'),
    priority: 'HIGH',
    completedAt: new Date('2023-12-15'),
    documents: ['RERA Certificate.pdf'],
  },
  {
    id: '2',
    category: 'RERA',
    title: 'Quarterly Update Submission',
    description: 'Submit quarterly progress update to RERA',
    projectId: 'P001',
    projectName: 'Green Valley',
    status: 'PENDING',
    dueDate: new Date('2024-03-31'),
    priority: 'HIGH',
    documents: [],
  },
  {
    id: '3',
    category: 'ENVIRONMENTAL',
    title: 'Environmental Clearance',
    description: 'Environmental impact assessment clearance',
    projectId: 'P002',
    projectName: 'Sunrise Heights',
    status: 'COMPLIANT',
    priority: 'HIGH',
    completedAt: new Date('2023-06-01'),
    documents: ['Environmental Clearance.pdf'],
    expiryDate: new Date('2025-06-01'),
  },
  {
    id: '4',
    category: 'BUILDING',
    title: 'Building Plan Approval',
    description: 'Municipal building plan approval',
    projectId: 'P001',
    projectName: 'Green Valley',
    status: 'COMPLIANT',
    priority: 'HIGH',
    completedAt: new Date('2023-03-01'),
    documents: ['Building Approval.pdf'],
  },
  {
    id: '5',
    category: 'FIRE',
    title: 'Fire Safety Certificate',
    description: 'Fire department safety compliance certificate',
    projectId: 'P003',
    projectName: 'Urban Oasis',
    status: 'EXPIRING',
    priority: 'MEDIUM',
    expiryDate: new Date('2024-04-15'),
    documents: ['Fire Safety Cert.pdf'],
  },
  {
    id: '6',
    category: 'LEGAL',
    title: 'Title Verification',
    description: 'Property title verification and due diligence',
    projectId: 'P002',
    projectName: 'Sunrise Heights',
    status: 'NON_COMPLIANT',
    priority: 'HIGH',
    remarks: 'Pending document submission from land owner',
    documents: [],
  },
];

const categories = ['RERA', 'ENVIRONMENTAL', 'BUILDING', 'FIRE', 'LEGAL', 'TAXATION', 'OTHER'];

export default function CompliancePage() {
  const [items, setItems] = useState<ComplianceItem[]>(mockComplianceItems);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedItem, setSelectedItem] = useState<ComplianceItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Filter items
  const filteredItems = items.filter(item => {
    const matchesSearch = 
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.projectName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
    
    return matchesSearch && matchesStatus && matchesCategory;
  });

  // Stats
  const stats = {
    total: items.length,
    compliant: items.filter(i => i.status === 'COMPLIANT').length,
    pending: items.filter(i => i.status === 'PENDING').length,
    nonCompliant: items.filter(i => i.status === 'NON_COMPLIANT').length,
    expiring: items.filter(i => i.status === 'EXPIRING').length,
  };

  // Calculate compliance score
  const complianceScore = Math.round((stats.compliant / stats.total) * 100);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLIANT': return 'bg-green-100 text-green-800';
      case 'PENDING': return 'bg-yellow-100 text-yellow-800';
      case 'NON_COMPLIANT': return 'bg-red-100 text-red-800';
      case 'EXPIRING': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'bg-red-100 text-red-800';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800';
      case 'LOW': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'RERA': return <Building className="h-4 w-4" />;
      case 'ENVIRONMENTAL': return <Shield className="h-4 w-4" />;
      case 'LEGAL': return <FileText className="h-4 w-4" />;
      default: return <ClipboardCheck className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Compliance Management</h1>
          <p className="text-gray-500">Track regulatory and legal compliance</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh Status
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Compliance Score Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Overall Compliance Score
          </CardTitle>
          <CardDescription>Based on {stats.total} compliance items</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div className="relative w-32 h-32">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r="56"
                  stroke="currentColor"
                  strokeWidth="12"
                  fill="transparent"
                  className="text-gray-200"
                />
                <circle
                  cx="64"
                  cy="64"
                  r="56"
                  stroke="currentColor"
                  strokeWidth="12"
                  fill="transparent"
                  strokeDasharray={`${complianceScore * 3.52} 352`}
                  className={complianceScore >= 80 ? 'text-green-500' : complianceScore >= 60 ? 'text-yellow-500' : 'text-red-500'}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-3xl font-bold">{complianceScore}%</span>
              </div>
            </div>
            <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-3 bg-green-50 rounded-lg">
                <p className="text-sm text-muted-foreground">Compliant</p>
                <p className="text-xl font-bold text-green-600">{stats.compliant}</p>
              </div>
              <div className="p-3 bg-yellow-50 rounded-lg">
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
              <div className="p-3 bg-orange-50 rounded-lg">
                <p className="text-sm text-muted-foreground">Expiring Soon</p>
                <p className="text-xl font-bold text-orange-600">{stats.expiring}</p>
              </div>
              <div className="p-3 bg-red-50 rounded-lg">
                <p className="text-sm text-muted-foreground">Non-Compliant</p>
                <p className="text-xl font-bold text-red-600">{stats.nonCompliant}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search compliance items..."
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
                <SelectItem value="COMPLIANT">Compliant</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="NON_COMPLIANT">Non-Compliant</SelectItem>
                <SelectItem value="EXPIRING">Expiring</SelectItem>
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

      {/* Compliance Items Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                    No compliance items found
                  </TableCell>
                </TableRow>
              ) : (
                filteredItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-muted rounded">
                          {getCategoryIcon(item.category)}
                        </div>
                        <div>
                          <p className="font-medium">{item.title}</p>
                          <p className="text-sm text-muted-foreground">{item.category}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">{item.projectName || 'General'}</p>
                    </TableCell>
                    <TableCell>
                      {item.dueDate ? (
                        <div>
                          <p className="font-medium">{format(new Date(item.dueDate), 'dd MMM yyyy')}</p>
                          {item.status === 'PENDING' && (
                            <p className="text-sm text-orange-600">
                              {differenceInDays(new Date(item.dueDate), new Date())} days left
                            </p>
                          )}
                        </div>
                      ) : item.expiryDate ? (
                        <div>
                          <p className="text-sm text-muted-foreground">Expires</p>
                          <p className="font-medium">{format(new Date(item.expiryDate), 'dd MMM yyyy')}</p>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={getPriorityColor(item.priority)}>
                        {item.priority}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(item.status)}>
                        {item.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedItem(item);
                            setIsDetailOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {item.status === 'PENDING' && (
                          <Button variant="ghost" size="sm" className="text-green-600">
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

      {/* Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Compliance Details</DialogTitle>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-muted rounded-lg">
                  {getCategoryIcon(selectedItem.category)}
                </div>
                <div>
                  <p className="font-semibold text-lg">{selectedItem.title}</p>
                  <p className="text-sm text-muted-foreground">{selectedItem.category}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Description</p>
                <p className="mt-1">{selectedItem.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Project</p>
                  <p className="font-medium">{selectedItem.projectName || 'General'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Priority</p>
                  <Badge className={getPriorityColor(selectedItem.priority)}>
                    {selectedItem.priority}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge className={getStatusColor(selectedItem.status)}>
                    {selectedItem.status.replace('_', ' ')}
                  </Badge>
                </div>
                {selectedItem.dueDate && (
                  <div>
                    <p className="text-sm text-muted-foreground">Due Date</p>
                    <p className="font-medium">{format(new Date(selectedItem.dueDate), 'dd MMM yyyy')}</p>
                  </div>
                )}
                {selectedItem.expiryDate && (
                  <div>
                    <p className="text-sm text-muted-foreground">Expiry Date</p>
                    <p className="font-medium">{format(new Date(selectedItem.expiryDate), 'dd MMM yyyy')}</p>
                  </div>
                )}
                {selectedItem.completedAt && (
                  <div>
                    <p className="text-sm text-muted-foreground">Completed On</p>
                    <p className="font-medium">{format(new Date(selectedItem.completedAt), 'dd MMM yyyy')}</p>
                  </div>
                )}
              </div>

              {selectedItem.documents.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Documents</p>
                  <div className="space-y-2">
                    {selectedItem.documents.map((doc, i) => (
                      <div key={i} className="flex items-center gap-2 p-2 bg-muted rounded">
                        <FileText className="h-4 w-4" />
                        <span className="text-sm flex-1">{doc}</span>
                        <Button variant="ghost" size="sm">
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedItem.remarks && (
                <div>
                  <p className="text-sm text-muted-foreground">Remarks</p>
                  <p className="mt-1 p-3 bg-muted rounded-lg text-sm">{selectedItem.remarks}</p>
                </div>
              )}

              {selectedItem.status !== 'COMPLIANT' && (
                <div className="flex gap-2 pt-4">
                  <Button className="flex-1">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Mark Compliant
                  </Button>
                  <Button variant="outline" className="flex-1">
                    <Bell className="h-4 w-4 mr-2" />
                    Send Reminder
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
