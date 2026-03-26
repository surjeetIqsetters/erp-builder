'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useCancellations, type Cancellation } from '@/hooks/use-erp-api';
import {
  XCircle, Search, Plus, Filter, MoreHorizontal, Eye, Edit, Trash2,
  Phone, Mail, AlertTriangle, CheckCircle, Clock, Ban, FileText,
  TrendingUp, TrendingDown, Activity, RefreshCw, DollarSign, Calendar,
  User, ChevronDown, ArrowUpDown, Building, Undo2, AlertCircle
} from 'lucide-react';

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

// Mock cancellations data
const mockCancellations = [
  { id: 'CAN001', bookingId: 'BKG-2024-0156', customer: 'Rajesh Kumar', unit: 'A-404, Tower A', amount: 12500000, reason: 'Financial Issues', status: 'PENDING', requestDate: '2024-03-18', refundAmount: 9500000, refundStatus: 'PENDING', assignedTo: 'Priya Sharma' },
  { id: 'CAN002', bookingId: 'BKG-2024-0189', customer: 'Priya Patel', unit: 'B-201, Tower B', amount: 8500000, reason: 'Change of Plans', status: 'APPROVED', requestDate: '2024-03-15', refundAmount: 7200000, refundStatus: 'PROCESSING', assignedTo: 'Rahul Verma' },
  { id: 'CAN003', bookingId: 'BKG-2024-0178', customer: 'Tech Innovations', unit: 'C-505, Tower C', amount: 15000000, reason: 'Project Delay', status: 'UNDER_REVIEW', requestDate: '2024-03-12', refundAmount: 13500000, refundStatus: 'PENDING', assignedTo: 'Amit Kumar' },
  { id: 'CAN004', bookingId: 'BKG-2024-0201', customer: 'Suresh Reddy', unit: 'A-102, Tower A', amount: 9800000, reason: 'Personal Reasons', status: 'COMPLETED', requestDate: '2024-03-08', refundAmount: 7500000, refundStatus: 'COMPLETED', assignedTo: 'Sneha Patel' },
  { id: 'CAN005', bookingId: 'BKG-2024-0225', customer: 'Meera Sharma', unit: 'D-303, Tower D', amount: 11200000, reason: 'Found Better Option', status: 'REJECTED', requestDate: '2024-03-05', refundAmount: 0, refundStatus: 'N/A', assignedTo: 'Vikram Singh' },
  { id: 'CAN006', bookingId: 'BKG-2024-0198', customer: 'Anil Mehta', unit: 'B-404, Tower B', amount: 13500000, reason: 'Medical Emergency', status: 'PENDING', requestDate: '2024-03-20', refundAmount: 11000000, refundStatus: 'PENDING', assignedTo: 'Priya Sharma' },
];

// Stats data
const cancellationStats = [
  { label: 'Total Requests', value: 45, icon: XCircle, color: 'amber', change: '+8' },
  { label: 'Pending', value: 12, icon: Clock, color: 'blue', change: '+3' },
  { label: 'Approved', value: 18, icon: CheckCircle, color: 'green', change: '+5' },
  { label: 'Total Refunds', value: 85000000, icon: DollarSign, color: 'purple', isAmount: true },
];

// Reason breakdown
const reasonBreakdown = [
  { reason: 'Financial Issues', count: 15, percentage: 33 },
  { reason: 'Personal Reasons', count: 10, percentage: 22 },
  { reason: 'Project Delay', count: 8, percentage: 18 },
  { reason: 'Change of Plans', count: 7, percentage: 16 },
  { reason: 'Others', count: 5, percentage: 11 },
];

// Unified cancellation type
interface UnifiedCancellation {
  id: string;
  bookingId: string;
  customer: string;
  unit: string;
  amount: number;
  reason: string;
  status: string;
  requestDate: string;
  refundAmount: number;
  refundStatus: string;
  assignedTo: string;
}

export default function CancellationsManagement() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedCancellation, setSelectedCancellation] = useState<UnifiedCancellation | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [processOpen, setProcessOpen] = useState(false);
  const [cancellations, setCancellations] = useState<UnifiedCancellation[]>([]);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from API
  const { data: cancellationsData, isLoading } = useCancellations({
    status: statusFilter !== 'all' ? statusFilter : undefined,
    limit: 50
  });

  // Update data when API loads
  useEffect(() => {
    if (cancellationsData?.cancellations) {
      const mapped: UnifiedCancellation[] = cancellationsData.cancellations.map((c: any) => ({
        id: c.id,
        bookingId: c.bookingNumber || c.bookingId,
        customer: c.customerName || 'Unknown',
        unit: c.propertyId || '-',
        amount: c.refundAmount || 0,
        reason: c.reason || 'Not specified',
        status: c.status,
        requestDate: c.requestedAt,
        refundAmount: c.refundAmount || 0,
        refundStatus: c.refundStatus || 'PENDING',
        assignedTo: '-',
      }));
      setCancellations(mapped);
      setUseRealData(true);
    }
  }, [cancellationsData]);

  // Map mock data to unified type
  const mockUnified: UnifiedCancellation[] = mockCancellations.map(c => ({
    id: c.id,
    bookingId: c.bookingId,
    customer: c.customer,
    unit: c.unit,
    amount: c.amount,
    reason: c.reason,
    status: c.status,
    requestDate: c.requestDate,
    refundAmount: c.refundAmount,
    refundStatus: c.refundStatus,
    assignedTo: c.assignedTo,
  }));

  // Filter cancellations
  const sourceData = useRealData ? cancellations : mockUnified;
  const filteredCancellations = sourceData.filter(cancellation => {
    const matchesSearch = cancellation.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          cancellation.bookingId.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          cancellation.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || cancellation.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'status-pending';
      case 'UNDER_REVIEW': return 'status-in-progress';
      case 'APPROVED': return 'status-interested';
      case 'COMPLETED': return 'status-completed';
      case 'REJECTED': return 'status-lost';
      default: return 'status-pending';
    }
  };

  const getRefundStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'status-pending';
      case 'PROCESSING': return 'status-in-progress';
      case 'COMPLETED': return 'status-completed';
      case 'N/A': return 'bg-gray-100 text-gray-600';
      default: return 'status-pending';
    }
  };

  // Loading skeleton
  if (isLoading && !useRealData) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cancellationStats.map((stat, idx) => (
          <Card key={idx} className="card-hover">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {stat.isAmount ? formatCurrency(stat.value as number) : stat.value}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">{stat.change} this month</p>
                </div>
                <div className={cn(
                  "p-3 rounded-xl",
                  stat.color === 'amber' && "stat-gradient-amber",
                  stat.color === 'blue' && "stat-gradient-blue",
                  stat.color === 'green' && "stat-gradient-green",
                  stat.color === 'purple' && "stat-gradient-purple"
                )}>
                  <stat.icon className={cn(
                    "h-5 w-5",
                    stat.color === 'amber' && "text-amber-600",
                    stat.color === 'blue' && "text-blue-600",
                    stat.color === 'green' && "text-green-600",
                    stat.color === 'purple' && "text-purple-600"
                  )} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cancellations Table */}
        <div className="lg:col-span-2 space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by ID, customer, or booking..."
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
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                    <SelectItem value="APPROVED">Approved</SelectItem>
                    <SelectItem value="COMPLETED">Completed</SelectItem>
                    <SelectItem value="REJECTED">Rejected</SelectItem>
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
          <p className="text-sm text-gray-500">{filteredCancellations.length} cancellation requests found</p>

          {/* Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead className="text-gray-500 font-medium">Request ID</TableHead>
                    <TableHead className="text-gray-500 font-medium">Customer</TableHead>
                    <TableHead className="text-gray-500 font-medium">Unit</TableHead>
                    <TableHead className="text-gray-500 font-medium">Amount</TableHead>
                    <TableHead className="text-gray-500 font-medium">Status</TableHead>
                    <TableHead className="text-gray-500 font-medium">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCancellations.map((cancellation) => (
                    <TableRow key={cancellation.id} className="table-row-hover border-b border-gray-100 dark:border-gray-800">
                      <TableCell>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{cancellation.id}</p>
                          <p className="text-xs text-gray-500">{cancellation.bookingId}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-gray-200 dark:bg-gray-700">
                              {cancellation.customer.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-gray-900 dark:text-white">{cancellation.customer}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300">{cancellation.unit}</TableCell>
                      <TableCell className="font-medium text-gray-900 dark:text-white">
                        {formatCurrency(cancellation.amount)}
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(cancellation.status)}>{cancellation.status.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => { setSelectedCancellation(cancellation); setDetailOpen(true); }}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSelectedCancellation(cancellation); setProcessOpen(true); }}>
                              <Edit className="h-4 w-4 mr-2" />
                              Process Request
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-green-600">
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Approve
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-red-600">
                              <XCircle className="h-4 w-4 mr-2" />
                              Reject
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
        </div>

        {/* Side Panel */}
        <div className="space-y-6">
          {/* Reason Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Cancellation Reasons</CardTitle>
              <CardDescription>Breakdown by reason type</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {reasonBreakdown.map((item, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-gray-900 dark:text-white">{item.reason}</span>
                    <span className="text-gray-500">{item.count}</span>
                  </div>
                  <Progress value={item.percentage} className="h-2" />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-64">
                <div className="space-y-3">
                  {[
                    { action: 'Cancellation approved', customer: 'Priya Patel', time: '2 hours ago', icon: CheckCircle, color: 'text-green-500' },
                    { action: 'Refund processed', customer: 'Suresh Reddy', time: '5 hours ago', icon: DollarSign, color: 'text-blue-500' },
                    { action: 'New request', customer: 'Anil Mehta', time: '1 day ago', icon: XCircle, color: 'text-amber-500' },
                    { action: 'Request rejected', customer: 'Meera Sharma', time: '2 days ago', icon: Ban, color: 'text-red-500' },
                    { action: 'Under review', customer: 'Tech Innovations', time: '3 days ago', icon: Clock, color: 'text-purple-500' },
                  ].map((activity, idx) => (
                    <div key={idx} className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <div className={cn("p-2 rounded-lg bg-gray-100 dark:bg-gray-700", activity.color)}>
                        <activity.icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-gray-900 dark:text-white">{activity.action}</p>
                        <p className="text-xs text-gray-500">{activity.customer} • {activity.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <XCircle className="h-5 w-5 text-amber-500" />
              Cancellation Request - {selectedCancellation?.id}
            </DialogTitle>
          </DialogHeader>
          {selectedCancellation && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2">
                <Badge className={getStatusColor(selectedCancellation.status)}>{selectedCancellation.status.replace('_', ' ')}</Badge>
                <Badge className={getRefundStatusColor(selectedCancellation.refundStatus)}>Refund: {selectedCancellation.refundStatus}</Badge>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Customer</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedCancellation.customer}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Booking ID</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedCancellation.bookingId}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Unit</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedCancellation.unit}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Assigned To</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedCancellation.assignedTo}</p>
                </div>
              </div>

              <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800">
                <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-1">Cancellation Reason</p>
                <p className="text-sm text-amber-600 dark:text-amber-300">{selectedCancellation.reason}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-6 bg-gray-900 dark:bg-white rounded-xl text-center">
                  <p className="text-sm text-gray-400 dark:text-gray-600 mb-2">Booking Amount</p>
                  <p className="text-2xl font-bold text-white dark:text-gray-900">{formatCurrency(selectedCancellation.amount)}</p>
                </div>
                <div className="p-6 bg-red-50 dark:bg-red-900/20 rounded-xl text-center border border-red-200 dark:border-red-800">
                  <p className="text-sm text-red-600 dark:text-red-400 mb-2">Refund Amount</p>
                  <p className="text-2xl font-bold text-red-700 dark:text-red-400">{formatCurrency(selectedCancellation.refundAmount)}</p>
                </div>
              </div>

              <div className="text-sm text-gray-500">
                <p>Request Date: {formatDate(selectedCancellation.requestDate)}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailOpen(false)}>Close</Button>
            <Button onClick={() => { setDetailOpen(false); setProcessOpen(true); }}>Process Request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Process Dialog */}
      <Dialog open={processOpen} onOpenChange={setProcessOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Process Cancellation Request</DialogTitle>
            <DialogDescription>Review and process cancellation for {selectedCancellation?.bookingId}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Decision</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select decision" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="approve">Approve Cancellation</SelectItem>
                  <SelectItem value="reject">Reject Cancellation</SelectItem>
                  <SelectItem value="hold">Hold for Review</SelectItem>
                  <SelectItem value="negotiate">Negotiate with Customer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Refund Percentage</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select percentage" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="100">100% (Full Refund)</SelectItem>
                  <SelectItem value="90">90% (10% Deduction)</SelectItem>
                  <SelectItem value="75">75% (Standard)</SelectItem>
                  <SelectItem value="50">50% (High Deduction)</SelectItem>
                  <SelectItem value="0">0% (No Refund)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Comments</Label>
              <Textarea placeholder="Add notes about this decision..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProcessOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => setProcessOpen(false)}>Process Cancellation</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
