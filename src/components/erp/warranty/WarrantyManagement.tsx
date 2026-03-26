'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Shield, Search, Plus, Filter, MoreHorizontal, Eye, Edit, Trash2,
  Phone, Mail, AlertTriangle, CheckCircle, Clock, FileCheck, Calendar,
  TrendingUp, User, Building, RefreshCw, FileText, AlertCircle,
  Upload, Download, XCircle, Wrench, Home, Loader2
} from 'lucide-react';
import { useWarranties } from '@/hooks/use-erp-api';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Format currency
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

// Format date
const formatDate = (date: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

// Mock warranty data
const mockWarranties = [
  { id: 'WAR001', unit: 'A-404, Tower A', customer: 'Rajesh Kumar', project: 'Prestige Lakeside', handoverDate: '2024-01-15', warrantyType: 'STRUCTURAL', expiryDate: '2034-01-15', status: 'ACTIVE', claims: 0 },
  { id: 'WAR002', unit: 'B-201, Tower B', customer: 'Priya Patel', project: 'Brigade Gateway', handoverDate: '2023-06-20', warrantyType: 'COMPREHENSIVE', expiryDate: '2026-06-20', status: 'ACTIVE', claims: 2 },
  { id: 'WAR003', unit: 'C-505, Tower C', customer: 'Tech Innovations', project: 'Sobha Dream Acres', handoverDate: '2023-11-10', warrantyType: 'STRUCTURAL', expiryDate: '2033-11-10', status: 'ACTIVE', claims: 1 },
  { id: 'WAR004', unit: 'A-102, Tower A', customer: 'Suresh Reddy', project: 'Phoenix One', handoverDate: '2022-03-05', warrantyType: 'COMPREHENSIVE', expiryDate: '2025-03-05', status: 'EXPIRING_SOON', claims: 3 },
  { id: 'WAR005', unit: 'D-303, Tower D', customer: 'Meera Sharma', project: 'Godrej Splendour', handoverDate: '2020-08-15', warrantyType: 'STRUCTURAL', expiryDate: '2030-08-15', status: 'ACTIVE', claims: 0 },
  { id: 'WAR006', unit: 'B-404, Tower B', customer: 'Anil Mehta', project: 'Prestige Lakeside', handoverDate: '2019-12-01', warrantyType: 'COMPREHENSIVE', expiryDate: '2022-12-01', status: 'EXPIRED', claims: 5 },
];

// Mock warranty claims
const mockClaims = [
  { id: 'CLM001', warrantyId: 'WAR002', type: 'PLUMBING', description: 'Water leakage in bathroom', status: 'IN_PROGRESS', createdAt: '2024-03-15', estimatedCost: 25000 },
  { id: 'CLM002', warrantyId: 'WAR003', type: 'ELECTRICAL', description: 'Faulty wiring in master bedroom', status: 'RESOLVED', createdAt: '2024-03-10', estimatedCost: 15000 },
  { id: 'CLM003', warrantyId: 'WAR004', type: 'STRUCTURAL', description: 'Crack in wall near window', status: 'PENDING', createdAt: '2024-03-18', estimatedCost: 45000 },
];

// Stats data
const warrantyStats = [
  { label: 'Total Warranties', value: 245, icon: Shield, color: 'blue' },
  { label: 'Active', value: 198, icon: CheckCircle, color: 'green' },
  { label: 'Expiring Soon', value: 32, icon: AlertCircle, color: 'amber' },
  { label: 'Open Claims', value: 15, icon: Wrench, color: 'purple' },
];

export default function WarrantyManagement() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedWarranty, setSelectedWarranty] = useState<typeof mockWarranties[0] | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('warranties');
  const [warranties, setWarranties] = useState(mockWarranties);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from API
  const { data: warrantiesData, isLoading } = useWarranties({
    status: statusFilter !== 'all' ? statusFilter : undefined,
    limit: 50
  });

  // Update data when API loads
  React.useEffect(() => {
    if (warrantiesData?.warranties) {
      setWarranties(warrantiesData.warranties);
      setUseRealData(true);
    }
  }, [warrantiesData]);

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  // Filter warranties
  const filteredWarranties = warranties.filter((warranty: { unit: string; customer: string; id: string; status: string }) => {
    const matchesSearch = warranty.unit.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          warranty.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          warranty.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || warranty.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'status-completed';
      case 'EXPIRING_SOON': return 'status-pending';
      case 'EXPIRED': return 'status-lost';
      case 'IN_PROGRESS': return 'status-in-progress';
      case 'PENDING': return 'status-new';
      case 'RESOLVED': return 'status-completed';
      default: return 'status-pending';
    }
  };

  const getWarrantyTypeLabel = (type: string) => {
    switch (type) {
      case 'STRUCTURAL': return 'Structural (10 Years)';
      case 'COMPREHENSIVE': return 'Comprehensive (3 Years)';
      case 'ELECTRICAL': return 'Electrical (2 Years)';
      case 'PLUMBING': return 'Plumbing (1 Year)';
      default: return type;
    }
  };

  // Calculate remaining days
  const getRemainingDays = (expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {warrantyStats.map((stat, idx) => (
          <Card key={idx} className="card-hover">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stat.value}</p>
                </div>
                <div className={cn(
                  "p-3 rounded-xl",
                  stat.color === 'blue' && "stat-gradient-blue",
                  stat.color === 'green' && "stat-gradient-green",
                  stat.color === 'amber' && "stat-gradient-amber",
                  stat.color === 'purple' && "stat-gradient-purple"
                )}>
                  <stat.icon className={cn(
                    "h-5 w-5",
                    stat.color === 'blue' && "text-blue-600",
                    stat.color === 'green' && "text-green-600",
                    stat.color === 'amber' && "text-amber-600",
                    stat.color === 'purple' && "text-purple-600"
                  )} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="warranties">Warranties</TabsTrigger>
          <TabsTrigger value="claims">Claims</TabsTrigger>
          <TabsTrigger value="expiring">Expiring Soon</TabsTrigger>
        </TabsList>

        <TabsContent value="warranties" className="mt-6 space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by unit, customer, or ID..."
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="EXPIRING_SOON">Expiring Soon</SelectItem>
                    <SelectItem value="EXPIRED">Expired</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          <p className="text-sm text-gray-500">{filteredWarranties.length} warranties found</p>

          {/* Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead className="text-gray-500 font-medium">Warranty ID</TableHead>
                    <TableHead className="text-gray-500 font-medium">Unit</TableHead>
                    <TableHead className="text-gray-500 font-medium">Customer</TableHead>
                    <TableHead className="text-gray-500 font-medium">Type</TableHead>
                    <TableHead className="text-gray-500 font-medium">Expiry</TableHead>
                    <TableHead className="text-gray-500 font-medium">Status</TableHead>
                    <TableHead className="text-gray-500 font-medium">Claims</TableHead>
                    <TableHead className="text-gray-500 font-medium">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredWarranties.map((warranty) => (
                    <TableRow key={warranty.id} className="table-row-hover border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium text-gray-900 dark:text-white">{warranty.id}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{warranty.unit}</p>
                          <p className="text-xs text-gray-500">{warranty.project}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300">{warranty.customer}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{warranty.warrantyType}</Badge>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-gray-900 dark:text-white">{formatDate(warranty.expiryDate)}</p>
                          <p className={cn(
                            "text-xs",
                            getRemainingDays(warranty.expiryDate) < 90 ? "text-amber-500" : "text-gray-500"
                          )}>
                            {getRemainingDays(warranty.expiryDate) > 0 
                              ? `${getRemainingDays(warranty.expiryDate)} days left`
                              : 'Expired'
                            }
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(warranty.status)}>{warranty.status.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{warranty.claims} claims</Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => { setSelectedWarranty(warranty); setDetailOpen(true); }}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSelectedWarranty(warranty); setClaimOpen(true); }}>
                              <Wrench className="h-4 w-4 mr-2" />
                              File Claim
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem>
                              <Download className="h-4 w-4 mr-2" />
                              Download Certificate
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="claims" className="mt-6 space-y-6">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead className="text-gray-500 font-medium">Claim ID</TableHead>
                    <TableHead className="text-gray-500 font-medium">Warranty</TableHead>
                    <TableHead className="text-gray-500 font-medium">Type</TableHead>
                    <TableHead className="text-gray-500 font-medium">Description</TableHead>
                    <TableHead className="text-gray-500 font-medium">Est. Cost</TableHead>
                    <TableHead className="text-gray-500 font-medium">Status</TableHead>
                    <TableHead className="text-gray-500 font-medium">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockClaims.map((claim) => (
                    <TableRow key={claim.id} className="table-row-hover border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium text-gray-900 dark:text-white">{claim.id}</TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300">{claim.warrantyId}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{claim.type}</Badge>
                      </TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300 max-w-[200px] truncate">{claim.description}</TableCell>
                      <TableCell className="font-medium text-gray-900 dark:text-white">{formatCurrency(claim.estimatedCost)}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(claim.status)}>{claim.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm">View</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expiring" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-amber-500" />
                <div>
                  <CardTitle>Warranties Expiring Soon</CardTitle>
                  <CardDescription>Warranties expiring within 90 days</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {mockWarranties.filter(w => w.status === 'EXPIRING_SOON').map((warranty) => (
                  <div key={warranty.id} className="flex items-center justify-between p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-amber-100 dark:bg-amber-900/40">
                        <Home className="h-5 w-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{warranty.unit}</p>
                        <p className="text-sm text-gray-500">{warranty.customer}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-amber-700 dark:text-amber-400">
                        {getRemainingDays(warranty.expiryDate)} days remaining
                      </p>
                      <p className="text-sm text-gray-500">Expires: {formatDate(warranty.expiryDate)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Warranty Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-blue-500" />
              Warranty Details - {selectedWarranty?.id}
            </DialogTitle>
          </DialogHeader>
          {selectedWarranty && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2">
                <Badge className={getStatusColor(selectedWarranty.status)}>{selectedWarranty.status}</Badge>
                <Badge variant="outline">{getWarrantyTypeLabel(selectedWarranty.warrantyType)}</Badge>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Unit</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedWarranty.unit}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Customer</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedWarranty.customer}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Project</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedWarranty.project}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Claims Filed</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedWarranty.claims}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-6 bg-gray-900 dark:bg-white rounded-xl text-center">
                  <p className="text-sm text-gray-400 dark:text-gray-600 mb-2">Handover Date</p>
                  <p className="text-xl font-bold text-white dark:text-gray-900">{formatDate(selectedWarranty.handoverDate)}</p>
                </div>
                <div className="p-6 bg-blue-50 dark:bg-blue-900/20 rounded-xl text-center border border-blue-200 dark:border-blue-800">
                  <p className="text-sm text-blue-600 dark:text-blue-400 mb-2">Expiry Date</p>
                  <p className="text-xl font-bold text-blue-700 dark:text-blue-400">{formatDate(selectedWarranty.expiryDate)}</p>
                </div>
              </div>

              <div className="text-sm text-gray-500">
                <p>Coverage: {getWarrantyTypeLabel(selectedWarranty.warrantyType)}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailOpen(false)}>Close</Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Download Certificate
            </Button>
            <Button onClick={() => { setDetailOpen(false); setClaimOpen(true); }}>
              <Wrench className="h-4 w-4 mr-2" />
              File Claim
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* File Claim Dialog */}
      <Dialog open={claimOpen} onOpenChange={setClaimOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>File Warranty Claim</DialogTitle>
            <DialogDescription>Submit a claim for warranty {selectedWarranty?.id}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Claim Type</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="STRUCTURAL">Structural Issues</SelectItem>
                  <SelectItem value="PLUMBING">Plumbing</SelectItem>
                  <SelectItem value="ELECTRICAL">Electrical</SelectItem>
                  <SelectItem value="PAINTING">Painting</SelectItem>
                  <SelectItem value="FIXTURES">Fixtures & Fittings</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea placeholder="Describe the issue in detail..." rows={4} />
            </div>
            <div className="space-y-2">
              <Label>Estimated Cost (if known)</Label>
              <Input type="number" placeholder="Enter estimated cost" />
            </div>
            <div className="space-y-2">
              <Label>Attachments</Label>
              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-6 text-center">
                <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Drag & drop files or click to upload</p>
                <p className="text-xs text-gray-400 mt-1">Photos, videos, or documents</p>
                <Input type="file" className="hidden" id="file-upload" />
                <Button variant="outline" size="sm" className="mt-3" onClick={() => document.getElementById('file-upload')?.click()}>
                  Choose Files
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClaimOpen(false)}>Cancel</Button>
            <Button onClick={() => setClaimOpen(false)}>Submit Claim</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
