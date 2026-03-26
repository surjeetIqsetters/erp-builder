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
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  IndianRupee, Plus, Search, Filter, Eye, Send, Download, AlertTriangle,
  Clock, CheckCircle, Phone, Mail, FileText, TrendingUp, TrendingDown,
  Calendar, Bell, MessageSquare, CreditCard, Banknote, Wallet, Loader2
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { useOverdueAccounts, useCollectionSummary } from '@/hooks/use-erp-api';

// Types
interface Collection {
  id: string;
  bookingId: string;
  bookingNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  projectName: string;
  unitNumber: string;
  paymentType: string;
  installmentNumber?: number;
  dueAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  dueDate: Date;
  status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  daysOverdue?: number;
  lastReminder?: Date;
  reminderCount: number;
}

// Mock data
const mockCollections: Collection[] = [
  {
    id: '1',
    bookingId: 'B001',
    bookingNumber: 'BK-2024-001',
    customerId: 'C001',
    customerName: 'Rajesh Kumar',
    customerPhone: '+91-98765-43210',
    customerEmail: 'rajesh.kumar@email.com',
    projectName: 'Green Valley',
    unitNumber: 'A-301',
    paymentType: 'INSTALLMENT',
    installmentNumber: 3,
    dueAmount: 850000,
    paidAmount: 0,
    outstandingAmount: 850000,
    dueDate: new Date('2024-03-10'),
    status: 'OVERDUE',
    daysOverdue: 10,
    reminderCount: 2,
  },
  {
    id: '2',
    bookingId: 'B002',
    bookingNumber: 'BK-2024-002',
    customerId: 'C002',
    customerName: 'Priya Sharma',
    customerPhone: '+91-87654-32109',
    customerEmail: 'priya.sharma@email.com',
    projectName: 'Sunrise Heights',
    unitNumber: 'B-502',
    paymentType: 'INSTALLMENT',
    installmentNumber: 2,
    dueAmount: 500000,
    paidAmount: 250000,
    outstandingAmount: 250000,
    dueDate: new Date('2024-03-25'),
    status: 'PARTIAL',
    reminderCount: 1,
  },
  {
    id: '3',
    bookingId: 'B003',
    bookingNumber: 'BK-2024-003',
    customerId: 'C003',
    customerName: 'Amit Patel',
    customerPhone: '+91-76543-21098',
    customerEmail: 'amit.patel@email.com',
    projectName: 'Urban Oasis',
    unitNumber: 'C-101',
    paymentType: 'BOOKING_AMOUNT',
    dueAmount: 500000,
    paidAmount: 500000,
    outstandingAmount: 0,
    dueDate: new Date('2024-03-15'),
    status: 'PAID',
    reminderCount: 0,
  },
  {
    id: '4',
    bookingId: 'B004',
    bookingNumber: 'BK-2024-004',
    customerId: 'C004',
    customerName: 'Sneha Gupta',
    customerPhone: '+91-65432-10987',
    customerEmail: 'sneha.gupta@email.com',
    projectName: 'Green Valley',
    unitNumber: 'D-405',
    paymentType: 'INSTALLMENT',
    installmentNumber: 4,
    dueAmount: 1200000,
    paidAmount: 0,
    outstandingAmount: 1200000,
    dueDate: new Date('2024-03-20'),
    status: 'OVERDUE',
    daysOverdue: 5,
    reminderCount: 3,
  },
];

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function CollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>(mockCollections);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null);
  const [isReminderOpen, setIsReminderOpen] = useState(false);
  const [useRealData, setUseRealData] = useState(false);

  const [paymentData, setPaymentData] = useState({
    amount: '',
    method: '',
    reference: '',
    notes: '',
  });

  // Fetch real data from APIs
  const { data: overdueData, isLoading: overdueLoading } = useOverdueAccounts({ limit: 50 });
  const { data: collectionData, isLoading: collectionLoading } = useCollectionSummary({ period: 'month' });

  const isLoading = overdueLoading || collectionLoading;

  // Update collections when API data loads
  useEffect(() => {
    if (overdueData?.accounts) {
      const apiCollections: Collection[] = overdueData.accounts.map((acc: { id: string; customerName: string; phone?: string; email?: string; amount: number; daysOverdue?: number; dueDate?: string; paymentType?: string; bookingId?: string }) => ({
        id: acc.id,
        bookingId: acc.bookingId || acc.id,
        bookingNumber: `BK-${acc.id}`,
        customerId: acc.id,
        customerName: acc.customerName,
        customerPhone: acc.phone || '',
        customerEmail: acc.email || '',
        projectName: 'Unknown',
        unitNumber: 'N/A',
        paymentType: acc.paymentType || 'INSTALLMENT',
        dueAmount: acc.amount,
        paidAmount: 0,
        outstandingAmount: acc.amount,
        dueDate: acc.dueDate ? new Date(acc.dueDate) : new Date(Date.now() - (acc.daysOverdue || 0) * 24 * 60 * 60 * 1000),
        status: (acc.daysOverdue || 0) > 0 ? 'OVERDUE' : 'PENDING',
        daysOverdue: acc.daysOverdue,
        reminderCount: 0,
      }));
      setCollections(apiCollections);
      setUseRealData(true);
    }
  }, [overdueData]);

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  // Filter collections
  const filteredCollections = collections.filter(collection => {
    const matchesSearch = 
      collection.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      collection.bookingNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      collection.projectName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || collection.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Calculate stats
  const stats = {
    totalOutstanding: collections.reduce((sum, c) => sum + c.outstandingAmount, 0),
    overdueAmount: collections.filter(c => c.status === 'OVERDUE').reduce((sum, c) => sum + c.outstandingAmount, 0),
    overdueCount: collections.filter(c => c.status === 'OVERDUE').length,
    dueToday: collections.filter(c => {
      const today = new Date();
      return c.dueDate.toDateString() === today.toDateString() && c.status !== 'PAID';
    }).length,
    collectedThisMonth: 15000000, // Mock
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID': return 'bg-green-100 text-green-800';
      case 'PARTIAL': return 'bg-yellow-100 text-yellow-800';
      case 'PENDING': return 'bg-blue-100 text-blue-800';
      case 'OVERDUE': return 'bg-red-100 text-red-800';
      case 'CANCELLED': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleRecordPayment = () => {
    if (selectedCollection && paymentData.amount) {
      const paidAmount = parseFloat(paymentData.amount);
      setCollections(collections.map(c => {
        if (c.id === selectedCollection.id) {
          const newPaidAmount = c.paidAmount + paidAmount;
          const newOutstanding = c.dueAmount - newPaidAmount;
          return {
            ...c,
            paidAmount: newPaidAmount,
            outstandingAmount: newOutstanding,
            status: newOutstanding <= 0 ? 'PAID' : 'PARTIAL',
          };
        }
        return c;
      }));
      setIsRecordPaymentOpen(false);
      setPaymentData({ amount: '', method: '', reference: '', notes: '' });
    }
  };

  const handleSendReminder = (collection: Collection) => {
    setCollections(collections.map(c => 
      c.id === collection.id 
        ? { ...c, lastReminder: new Date(), reminderCount: c.reminderCount + 1 }
        : c
    ));
    setIsReminderOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Collections</h1>
          <p className="text-gray-500">Track and manage payment collections</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Outstanding</p>
                <p className="text-2xl font-bold text-red-600">{formatCurrency(stats.totalOutstanding)}</p>
              </div>
              <IndianRupee className="h-8 w-8 text-red-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Overdue Amount</p>
                <p className="text-2xl font-bold text-orange-600">{formatCurrency(stats.overdueAmount)}</p>
                <p className="text-xs text-muted-foreground">{stats.overdueCount} accounts</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-orange-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Due Today</p>
                <p className="text-2xl font-bold text-blue-600">{stats.dueToday}</p>
              </div>
              <Calendar className="h-8 w-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Collected This Month</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.collectedThisMonth)}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Collection Progress */}
      <Card>
        <CardHeader>
          <CardTitle>Monthly Collection Target</CardTitle>
          <CardDescription>Track progress against monthly target</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Target: ₹2 Cr</span>
              <span className="text-sm font-medium text-green-600">
                {((stats.collectedThisMonth / 20000000) * 100).toFixed(0)}% achieved
              </span>
            </div>
            <Progress value={(stats.collectedThisMonth / 20000000) * 100} className="h-3" />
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
                placeholder="Search by customer, booking, or project..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="OVERDUE">Overdue</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="PARTIAL">Partial</SelectItem>
                <SelectItem value="PAID">Paid</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Collections Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Booking</TableHead>
                <TableHead>Payment Details</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCollections.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                    No collections found
                  </TableCell>
                </TableRow>
              ) : (
                filteredCollections.map((collection) => (
                  <TableRow key={collection.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback>{collection.customerName.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{collection.customerName}</p>
                          <p className="text-sm text-muted-foreground">{collection.customerPhone}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{collection.bookingNumber}</p>
                        <p className="text-sm text-muted-foreground">{collection.projectName} - {collection.unitNumber}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{collection.paymentType.replace('_', ' ')}</p>
                        {collection.installmentNumber && (
                          <p className="text-sm text-muted-foreground">Installment #{collection.installmentNumber}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{format(new Date(collection.dueDate), 'dd MMM yyyy')}</p>
                        {collection.daysOverdue && collection.daysOverdue > 0 && (
                          <p className="text-sm text-red-600">{collection.daysOverdue} days overdue</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{formatCurrency(collection.outstandingAmount)}</p>
                        <p className="text-sm text-muted-foreground">of {formatCurrency(collection.dueAmount)}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(collection.status)}>
                        {collection.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {collection.status !== 'PAID' && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedCollection(collection);
                                setIsRecordPaymentOpen(true);
                              }}
                            >
                              <IndianRupee className="h-4 w-4 mr-1" />
                              Record
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedCollection(collection);
                                setIsReminderOpen(true);
                              }}
                            >
                              <Bell className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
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

      {/* Record Payment Dialog */}
      <Dialog open={isRecordPaymentOpen} onOpenChange={setIsRecordPaymentOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>
              Record a payment for {selectedCollection?.customerName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="bg-muted p-3 rounded-lg">
              <div className="flex justify-between text-sm">
                <span>Outstanding Amount</span>
                <span className="font-medium">{selectedCollection && formatCurrency(selectedCollection.outstandingAmount)}</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Payment Amount *</Label>
              <Input
                id="amount"
                type="number"
                value={paymentData.amount}
                onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                placeholder="Enter amount"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="method">Payment Method *</Label>
              <Select
                value={paymentData.method}
                onValueChange={(value) => setPaymentData({ ...paymentData, method: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NEFT">NEFT</SelectItem>
                  <SelectItem value="RTGS">RTGS</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="CHEQUE">Cheque</SelectItem>
                  <SelectItem value="CASH">Cash</SelectItem>
                  <SelectItem value="CARD">Card</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reference">Transaction Reference</Label>
              <Input
                id="reference"
                value={paymentData.reference}
                onChange={(e) => setPaymentData({ ...paymentData, reference: e.target.value })}
                placeholder="UTR/Cheque number"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={paymentData.notes}
                onChange={(e) => setPaymentData({ ...paymentData, notes: e.target.value })}
                placeholder="Any additional notes..."
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRecordPaymentOpen(false)}>Cancel</Button>
            <Button onClick={handleRecordPayment}>Record Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Send Reminder Dialog */}
      <Dialog open={isReminderOpen} onOpenChange={setIsReminderOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send Payment Reminder</DialogTitle>
            <DialogDescription>
              Send a reminder to {selectedCollection?.customerName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="bg-muted p-3 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span>Outstanding Amount</span>
                <span className="font-medium">{selectedCollection && formatCurrency(selectedCollection.outstandingAmount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Reminders Sent</span>
                <span>{selectedCollection?.reminderCount}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1">
                <Phone className="h-4 w-4 mr-2" />
                Call
              </Button>
              <Button variant="outline" className="flex-1">
                <MessageSquare className="h-4 w-4 mr-2" />
                SMS
              </Button>
              <Button variant="outline" className="flex-1">
                <Mail className="h-4 w-4 mr-2" />
                Email
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsReminderOpen(false)}>Cancel</Button>
            <Button onClick={() => selectedCollection && handleSendReminder(selectedCollection)}>
              Send Reminder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
