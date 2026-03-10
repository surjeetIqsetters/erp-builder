'use client';

// ============================================
// PAYMENTS PAGE - Finance Manager
// Complete payment management with CLP/PLP support
// ============================================

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  DollarSign, Search, Calendar, CheckCircle, XCircle, AlertTriangle,
  Clock, Eye, Download, Send, MoreHorizontal, CreditCard, Wallet,
  FileText, Printer, RefreshCw, TrendingUp, TrendingDown, ArrowUpRight,
  Filter, IndianRupee, Receipt, Banknote, Clock4, Mail, Phone, MessageSquare,
  ChevronDown, X
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';

// Types
interface Payment {
  id: string;
  paymentNumber: string;
  bookingId: string;
  paymentType: 'BOOKING_AMOUNT' | 'INSTALLMENT' | 'MAINTENANCE' | 'OTHER';
  installmentNumber?: number;
  dueAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  dueDate: string;
  paidDate?: string;
  paymentMethod?: 'CASH' | 'CHEQUE' | 'NEFT' | 'RTGS' | 'UPI' | 'CARD';
  transactionReference?: string;
  bankName?: string;
  chequeNumber?: string;
  chequeDate?: string;
  status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'CANCELLED' | 'REFUNDED';
  receiptNumber?: string;
  receiptGeneratedAt?: string;
  approvedById?: string;
  approvedAt?: string;
  lateFeeAmount: number;
  lateFeeWaived: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  booking?: {
    id: string;
    bookingNumber: string;
    property?: { 
      unitNumber: string; 
      configuration: string; 
      project?: { name: string } 
    };
    customer?: { name: string; phone: string; email: string };
  };
  history?: PaymentHistory[];
}

interface PaymentHistory {
  id: string;
  paymentId: string;
  action: string;
  oldStatus?: string;
  newStatus?: string;
  amount?: number;
  notes?: string;
  performedBy?: string;
  createdAt: string;
}

// Mock data for demo
const mockPayments: Payment[] = [
  {
    id: '1',
    paymentNumber: 'PAY-2024-001',
    bookingId: 'BK-001',
    paymentType: 'BOOKING_AMOUNT',
    dueAmount: 500000,
    paidAmount: 500000,
    outstandingAmount: 0,
    dueDate: '2024-01-15',
    paidDate: '2024-01-14',
    paymentMethod: 'NEFT',
    transactionReference: 'UTR123456789',
    bankName: 'HDFC Bank',
    status: 'PAID',
    receiptNumber: 'REC-2024-001',
    receiptGeneratedAt: '2024-01-14',
    lateFeeAmount: 0,
    lateFeeWaived: 0,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-14',
    booking: {
      id: 'BK-001',
      bookingNumber: 'BK-2024-0156',
      property: {
        unitNumber: 'A-101',
        configuration: '3BHK',
        project: { name: 'Prestige Lakeside' }
      },
      customer: { name: 'Amit Mehta', phone: '9876543210', email: 'amit@email.com' }
    }
  },
  {
    id: '2',
    paymentNumber: 'PAY-2024-002',
    bookingId: 'BK-001',
    paymentType: 'INSTALLMENT',
    installmentNumber: 1,
    dueAmount: 1000000,
    paidAmount: 0,
    outstandingAmount: 1000000,
    dueDate: '2024-03-15',
    status: 'OVERDUE',
    lateFeeAmount: 50000,
    lateFeeWaived: 0,
    createdAt: '2024-01-01',
    updatedAt: '2024-03-20',
    booking: {
      id: 'BK-001',
      bookingNumber: 'BK-2024-0156',
      property: {
        unitNumber: 'A-101',
        configuration: '3BHK',
        project: { name: 'Prestige Lakeside' }
      },
      customer: { name: 'Amit Mehta', phone: '9876543210', email: 'amit@email.com' }
    }
  },
  {
    id: '3',
    paymentNumber: 'PAY-2024-003',
    bookingId: 'BK-002',
    paymentType: 'INSTALLMENT',
    installmentNumber: 2,
    dueAmount: 750000,
    paidAmount: 400000,
    outstandingAmount: 350000,
    dueDate: '2024-04-01',
    paidDate: '2024-03-25',
    paymentMethod: 'UPI',
    transactionReference: 'UPI987654321',
    status: 'PARTIAL',
    lateFeeAmount: 0,
    lateFeeWaived: 0,
    createdAt: '2024-02-01',
    updatedAt: '2024-03-25',
    booking: {
      id: 'BK-002',
      bookingNumber: 'BK-2024-0157',
      property: {
        unitNumber: 'B-502',
        configuration: '2BHK',
        project: { name: 'Brigade Gateway' }
      },
      customer: { name: 'Sneha Patel', phone: '9876543211', email: 'sneha@email.com' }
    }
  },
  {
    id: '4',
    paymentNumber: 'PAY-2024-004',
    bookingId: 'BK-003',
    paymentType: 'BOOKING_AMOUNT',
    dueAmount: 200000,
    paidAmount: 0,
    outstandingAmount: 200000,
    dueDate: '2024-05-01',
    status: 'PENDING',
    lateFeeAmount: 0,
    lateFeeWaived: 0,
    createdAt: '2024-04-01',
    updatedAt: '2024-04-01',
    booking: {
      id: 'BK-003',
      bookingNumber: 'BK-2024-0158',
      property: {
        unitNumber: 'C-203',
        configuration: '2BHK',
        project: { name: 'Urban Heights' }
      },
      customer: { name: 'Vikram Desai', phone: '9876543212', email: 'vikram@email.com' }
    }
  },
  {
    id: '5',
    paymentNumber: 'PAY-2024-005',
    bookingId: 'BK-004',
    paymentType: 'MAINTENANCE',
    dueAmount: 50000,
    paidAmount: 50000,
    outstandingAmount: 0,
    dueDate: '2024-02-28',
    paidDate: '2024-02-27',
    paymentMethod: 'CHEQUE',
    bankName: 'ICICI Bank',
    chequeNumber: 'CHQ123456',
    status: 'PAID',
    receiptNumber: 'REC-2024-005',
    lateFeeAmount: 0,
    lateFeeWaived: 0,
    createdAt: '2024-02-01',
    updatedAt: '2024-02-27',
    booking: {
      id: 'BK-004',
      bookingNumber: 'BK-2024-0159',
      property: {
        unitNumber: 'D-401',
        configuration: '3BHK',
        project: { name: 'Prestige Lakeside' }
      },
      customer: { name: 'Meena Kumari', phone: '9876543213', email: 'meena@email.com' }
    }
  }
];

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (date: string | Date) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'PAID': return 'bg-green-100 text-green-700 border-green-200';
    case 'OVERDUE': return 'bg-red-100 text-red-700 border-red-200';
    case 'PARTIAL': return 'bg-amber-100 text-amber-700 border-amber-200';
    case 'PENDING': return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'CANCELLED': return 'bg-gray-100 text-gray-700 border-gray-200';
    case 'REFUNDED': return 'bg-purple-100 text-purple-700 border-purple-200';
    default: return 'bg-gray-100 text-gray-700';
  }
};

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'NEFT', label: 'NEFT/RTGS' },
  { value: 'UPI', label: 'UPI' },
  { value: 'CARD', label: 'Debit/Credit Card' },
];

export function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>(mockPayments);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    status: 'all',
    type: 'all',
    search: '',
    dateFrom: '',
    dateTo: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  
  // Dialogs
  const [recordPaymentOpen, setRecordPaymentOpen] = useState(false);
  const [approvePaymentOpen, setApprovePaymentOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  
  // Form state
  const [paymentForm, setPaymentForm] = useState({
    paidAmount: 0,
    paymentMethod: 'NEFT',
    transactionReference: '',
    bankName: '',
    chequeNumber: '',
    notes: '',
    waiveLateFee: false,
  });

  const [reminderForm, setReminderForm] = useState({
    type: 'EMAIL',
    message: '',
  });

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/erp?module=payments');
      const data = await response.json();
      if (data.success && data.data?.length > 0) {
        setPayments(data.data);
      }
    } catch (error) {
      console.error('Error fetching payments:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  // Filter payments
  const filteredPayments = payments.filter((payment) => {
    if (filters.status !== 'all' && payment.status !== filters.status) return false;
    if (filters.type !== 'all' && payment.paymentType !== filters.type) return false;
    if (filters.search) {
      const search = filters.search.toLowerCase();
      const matchCustomer = payment.booking?.customer?.name?.toLowerCase().includes(search);
      const matchNumber = payment.paymentNumber.toLowerCase().includes(search);
      const matchBooking = payment.booking?.bookingNumber?.toLowerCase().includes(search);
      if (!matchCustomer && !matchNumber && !matchBooking) return false;
    }
    if (filters.dateFrom) {
      const dueDate = new Date(payment.dueDate);
      if (dueDate < new Date(filters.dateFrom)) return false;
    }
    if (filters.dateTo) {
      const dueDate = new Date(payment.dueDate);
      if (dueDate > new Date(filters.dateTo)) return false;
    }
    return true;
  });

  // Statistics
  const stats = {
    total: payments.length,
    pending: payments.filter(p => p.status === 'PENDING').length,
    overdue: payments.filter(p => p.status === 'OVERDUE').length,
    partial: payments.filter(p => p.status === 'PARTIAL').length,
    paid: payments.filter(p => p.status === 'PAID').length,
    totalDue: payments.reduce((s, p) => s + p.dueAmount, 0),
    totalPaid: payments.reduce((s, p) => s + p.paidAmount, 0),
    totalOutstanding: payments.reduce((s, p) => s + p.outstandingAmount, 0),
    lateFees: payments.reduce((s, p) => s + p.lateFeeAmount, 0),
    overdueAmount: payments.filter(p => p.status === 'OVERDUE').reduce((s, p) => s + p.outstandingAmount, 0),
  };

  const recordPayment = async () => {
    if (!selectedPayment) return;
    // In real app, make API call
    console.log('Recording payment:', { paymentId: selectedPayment.id, ...paymentForm });
    setRecordPaymentOpen(false);
    resetPaymentForm();
  };

  const approvePayment = async () => {
    if (!selectedPayment) return;
    console.log('Approving payment:', selectedPayment.id);
    setApprovePaymentOpen(false);
  };

  const sendReminder = async () => {
    if (!selectedPayment) return;
    console.log('Sending reminder:', { paymentId: selectedPayment.id, ...reminderForm });
    setReminderOpen(false);
  };

  const generateReceipt = async (payment: Payment) => {
    console.log('Generating receipt for:', payment.id);
    setSelectedPayment(payment);
    setReceiptOpen(true);
  };

  const resetPaymentForm = () => {
    setPaymentForm({
      paidAmount: selectedPayment?.outstandingAmount || 0,
      paymentMethod: 'NEFT',
      transactionReference: '',
      bankName: '',
      chequeNumber: '',
      notes: '',
      waiveLateFee: false,
    });
  };

  const resetFilters = () => {
    setFilters({
      status: 'all',
      type: 'all',
      search: '',
      dateFrom: '',
      dateTo: '',
    });
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Payments Management</h1>
          <p className="text-sm text-gray-500">Track and manage all payment records</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchPayments}>
            <RefreshCw className="h-4 w-4 mr-2" /> Refresh
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-blue-600 dark:text-blue-400">Total Payments</p>
                <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{stats.total}</p>
              </div>
              <DollarSign className="h-8 w-8 text-blue-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-yellow-600 dark:text-yellow-400">Pending</p>
                <p className="text-2xl font-bold text-yellow-700 dark:text-yellow-300">{stats.pending}</p>
              </div>
              <Clock4 className="h-8 w-8 text-yellow-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-red-600 dark:text-red-400">Overdue</p>
                <p className="text-2xl font-bold text-red-700 dark:text-red-300">{stats.overdue}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-amber-600 dark:text-amber-400">Partial</p>
                <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">{stats.partial}</p>
              </div>
              <TrendingDown className="h-8 w-8 text-amber-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-green-600 dark:text-green-400">Paid</p>
                <p className="text-2xl font-bold text-green-700 dark:text-green-300">{stats.paid}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-purple-600 dark:text-purple-400">Late Fees</p>
                <p className="text-lg font-bold text-purple-700 dark:text-purple-300">{formatCurrency(stats.lateFees)}</p>
              </div>
              <IndianRupee className="h-8 w-8 text-purple-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Collection Progress */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-between mb-2">
            <span className="font-medium text-gray-900 dark:text-white">Collection Progress</span>
            <span className="font-bold text-gray-900 dark:text-white">
              {formatCurrency(stats.totalPaid)} / {formatCurrency(stats.totalDue)}
            </span>
          </div>
          <Progress value={(stats.totalPaid / stats.totalDue) * 100} className="h-3" />
          <div className="flex justify-between text-xs text-gray-500 mt-2">
            <span>{((stats.totalPaid / stats.totalDue) * 100).toFixed(1)}% collected</span>
            <span className="text-red-600 font-medium">{formatCurrency(stats.overdueAmount)} overdue</span>
            <span>{formatCurrency(stats.totalOutstanding)} outstanding</span>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by customer, payment#, booking#..."
                className="pl-10"
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
            
            <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="OVERDUE">Overdue</SelectItem>
                <SelectItem value="PARTIAL">Partial</SelectItem>
                <SelectItem value="PAID">Paid</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
                <SelectItem value="REFUNDED">Refunded</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={filters.type} onValueChange={(v) => setFilters({ ...filters, type: v })}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Payment Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="BOOKING_AMOUNT">Booking Amount</SelectItem>
                <SelectItem value="INSTALLMENT">Installment</SelectItem>
                <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                <SelectItem value="OTHER">Other</SelectItem>
              </SelectContent>
            </Select>
            
            <Popover open={showFilters} onOpenChange={setShowFilters}>
              <PopoverTrigger asChild>
                <Button variant="outline">
                  <Calendar className="h-4 w-4 mr-2" />
                  Date Range
                  <ChevronDown className="h-4 w-4 ml-2" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80">
                <div className="space-y-4 p-4">
                  <div className="space-y-2">
                    <Label>From Date</Label>
                    <Input
                      type="date"
                      value={filters.dateFrom}
                      onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>To Date</Label>
                    <Input
                      type="date"
                      value={filters.dateTo}
                      onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                    />
                  </div>
                  <Button variant="outline" size="sm" onClick={resetFilters} className="w-full">
                    Reset Filters
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
          
          {/* Active Filters */}
          {(filters.status !== 'all' || filters.type !== 'all' || filters.search || filters.dateFrom || filters.dateTo) && (
            <div className="flex flex-wrap gap-2 mt-4">
              {filters.status !== 'all' && (
                <Badge variant="secondary" className="gap-1">
                  Status: {filters.status}
                  <X className="h-3 w-3 cursor-pointer" onClick={() => setFilters({ ...filters, status: 'all' })} />
                </Badge>
              )}
              {filters.type !== 'all' && (
                <Badge variant="secondary" className="gap-1">
                  Type: {filters.type.replace(/_/g, ' ')}
                  <X className="h-3 w-3 cursor-pointer" onClick={() => setFilters({ ...filters, type: 'all' })} />
                </Badge>
              )}
              {filters.search && (
                <Badge variant="secondary" className="gap-1">
                  Search: {filters.search}
                  <X className="h-3 w-3 cursor-pointer" onClick={() => setFilters({ ...filters, search: '' })} />
                </Badge>
              )}
              {(filters.dateFrom || filters.dateTo) && (
                <Badge variant="secondary" className="gap-1">
                  Date Range Applied
                  <X className="h-3 w-3 cursor-pointer" onClick={() => setFilters({ ...filters, dateFrom: '', dateTo: '' })} />
                </Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payments Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-gray-800">
                  <TableHead className="font-semibold">Payment #</TableHead>
                  <TableHead className="font-semibold">Customer</TableHead>
                  <TableHead className="font-semibold">Booking</TableHead>
                  <TableHead className="font-semibold">Type</TableHead>
                  <TableHead className="font-semibold text-right">Due Amount</TableHead>
                  <TableHead className="font-semibold text-right">Paid</TableHead>
                  <TableHead className="font-semibold text-right">Outstanding</TableHead>
                  <TableHead className="font-semibold">Due Date</TableHead>
                  <TableHead className="font-semibold">Paid Date</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-12">
                      <RefreshCw className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                      <p className="mt-2 text-muted-foreground">Loading payments...</p>
                    </TableCell>
                  </TableRow>
                ) : filteredPayments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-12 text-muted-foreground">
                      <DollarSign className="h-12 w-12 mx-auto opacity-30 mb-2" />
                      <p>No payments found matching your criteria</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPayments.map((payment) => (
                    <TableRow key={payment.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <TableCell className="font-medium">{payment.paymentNumber}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{payment.booking?.customer?.name}</p>
                          <p className="text-xs text-gray-500">{payment.booking?.customer?.phone}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{payment.booking?.bookingNumber}</p>
                          <p className="text-xs text-gray-500">
                            {payment.booking?.property?.unitNumber} - {payment.booking?.property?.project?.name}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{payment.paymentType.replace(/_/g, ' ')}</p>
                          {payment.installmentNumber && (
                            <p className="text-xs text-gray-500">Installment #{payment.installmentNumber}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(payment.dueAmount)}</TableCell>
                      <TableCell className="text-right text-green-600 font-medium">{formatCurrency(payment.paidAmount)}</TableCell>
                      <TableCell className="text-right">
                        <span className={payment.outstandingAmount > 0 ? 'text-red-600 font-bold' : 'font-medium'}>
                          {formatCurrency(payment.outstandingAmount)}
                        </span>
                        {payment.lateFeeAmount > 0 && (
                          <p className="text-xs text-red-500">+{formatCurrency(payment.lateFeeAmount)} late fee</p>
                        )}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p>{formatDate(payment.dueDate)}</p>
                          {payment.status === 'OVERDUE' && (
                            <p className="text-xs text-red-600 font-medium">
                              {Math.floor((new Date().getTime() - new Date(payment.dueDate).getTime()) / (1000 * 60 * 60 * 24))} days overdue
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {payment.paidDate ? formatDate(payment.paidDate) : '-'}
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(payment.status)}>
                          {payment.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onClick={() => { setSelectedPayment(payment); setDetailOpen(true); }}>
                              <Eye className="h-4 w-4 mr-2" /> View Details
                            </DropdownMenuItem>
                            
                            {(payment.status === 'PENDING' || payment.status === 'PARTIAL' || payment.status === 'OVERDUE') && (
                              <DropdownMenuItem onClick={() => { setSelectedPayment(payment); resetPaymentForm(); setRecordPaymentOpen(true); }}>
                                <DollarSign className="h-4 w-4 mr-2" /> Record Payment
                              </DropdownMenuItem>
                            )}
                            
                            {payment.status === 'PENDING' && payment.paidAmount > 0 && (
                              <DropdownMenuItem onClick={() => { setSelectedPayment(payment); setApprovePaymentOpen(true); }}>
                                <CheckCircle className="h-4 w-4 mr-2" /> Approve Payment
                              </DropdownMenuItem>
                            )}
                            
                            {(payment.status === 'PENDING' || payment.status === 'OVERDUE') && (
                              <DropdownMenuItem onClick={() => { setSelectedPayment(payment); setReminderOpen(true); }}>
                                <Send className="h-4 w-4 mr-2" /> Send Reminder
                              </DropdownMenuItem>
                            )}
                            
                            {payment.status === 'PAID' && !payment.receiptNumber && (
                              <DropdownMenuItem onClick={() => generateReceipt(payment)}>
                                <Receipt className="h-4 w-4 mr-2" /> Generate Receipt
                              </DropdownMenuItem>
                            )}
                            
                            {payment.receiptNumber && (
                              <DropdownMenuItem>
                                <Download className="h-4 w-4 mr-2" /> Download Receipt
                              </DropdownMenuItem>
                            )}
                            
                            <DropdownMenuSeparator />
                            <DropdownMenuItem>
                              <Printer className="h-4 w-4 mr-2" /> Print
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Record Payment Dialog */}
      <Dialog open={recordPaymentOpen} onOpenChange={setRecordPaymentOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-600" />
              Record Payment
            </DialogTitle>
            <DialogDescription>
              Payment for {selectedPayment?.booking?.bookingNumber} - {selectedPayment?.booking?.customer?.name}
            </DialogDescription>
          </DialogHeader>
          
          {selectedPayment && (
            <div className="space-y-4 py-4">
              {/* Payment Summary */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Due Amount</span>
                  <span className="font-bold">{formatCurrency(selectedPayment.dueAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Already Paid</span>
                  <span className="text-green-600 font-medium">{formatCurrency(selectedPayment.paidAmount)}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="text-muted-foreground">Outstanding</span>
                  <span className="font-bold text-amber-600">{formatCurrency(selectedPayment.outstandingAmount)}</span>
                </div>
                {selectedPayment.lateFeeAmount > 0 && (
                  <>
                    <div className="flex justify-between text-red-600">
                      <span className="text-muted-foreground">Late Fee</span>
                      <span className="font-medium">{formatCurrency(selectedPayment.lateFeeAmount)}</span>
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <input
                        type="checkbox"
                        id="waiveLateFee"
                        checked={paymentForm.waiveLateFee}
                        onChange={(e) => setPaymentForm({ ...paymentForm, waiveLateFee: e.target.checked })}
                        className="rounded border-gray-300"
                      />
                      <Label htmlFor="waiveLateFee" className="text-sm">Waive late fee</Label>
                    </div>
                  </>
                )}
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Payment Amount *</Label>
                  <Input
                    type="number"
                    value={paymentForm.paidAmount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, paidAmount: parseFloat(e.target.value) || 0 })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Payment Method *</Label>
                  <Select
                    value={paymentForm.paymentMethod}
                    onValueChange={(v) => setPaymentForm({ ...paymentForm, paymentMethod: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHODS.map((m) => (
                        <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              {paymentForm.paymentMethod === 'NEFT' || paymentForm.paymentMethod === 'RTGS' ? (
                <>
                  <div className="space-y-2">
                    <Label>Transaction Reference / UTR</Label>
                    <Input
                      value={paymentForm.transactionReference}
                      onChange={(e) => setPaymentForm({ ...paymentForm, transactionReference: e.target.value })}
                      placeholder="UTR/Reference number"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Bank Name</Label>
                    <Input
                      value={paymentForm.bankName}
                      onChange={(e) => setPaymentForm({ ...paymentForm, bankName: e.target.value })}
                      placeholder="Bank name"
                    />
                  </div>
                </>
              ) : paymentForm.paymentMethod === 'CHEQUE' ? (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Cheque Number</Label>
                      <Input
                        value={paymentForm.chequeNumber}
                        onChange={(e) => setPaymentForm({ ...paymentForm, chequeNumber: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Bank Name</Label>
                      <Input
                        value={paymentForm.bankName}
                        onChange={(e) => setPaymentForm({ ...paymentForm, bankName: e.target.value })}
                      />
                    </div>
                  </div>
                </>
              ) : null}
              
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  rows={2}
                  placeholder="Any additional notes..."
                />
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setRecordPaymentOpen(false)}>Cancel</Button>
            <Button onClick={recordPayment} className="bg-green-600 hover:bg-green-700">
              <CheckCircle className="h-4 w-4 mr-2" /> Record Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve Payment Dialog */}
      <Dialog open={approvePaymentOpen} onOpenChange={setApprovePaymentOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Approve Payment</DialogTitle>
            <DialogDescription>
              Review and approve this payment
            </DialogDescription>
          </DialogHeader>
          
          {selectedPayment && (
            <div className="space-y-4">
              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <div className="flex justify-between mb-2">
                  <span className="text-green-700">Payment #</span>
                  <span className="font-bold">{selectedPayment.paymentNumber}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-green-700">Amount</span>
                  <span className="font-bold text-lg">{formatCurrency(selectedPayment.paidAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-green-700">Method</span>
                  <span>{selectedPayment.paymentMethod}</span>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Comments</Label>
                <Textarea placeholder="Add approval comments..." rows={2} />
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setApprovePaymentOpen(false)}>
              <XCircle className="h-4 w-4 mr-2" /> Reject
            </Button>
            <Button onClick={approvePayment}>
              <CheckCircle className="h-4 w-4 mr-2" /> Approve
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Send Reminder Dialog */}
      <Dialog open={reminderOpen} onOpenChange={setReminderOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send Payment Reminder</DialogTitle>
            <DialogDescription>
              Send a reminder to {selectedPayment?.booking?.customer?.name}
            </DialogDescription>
          </DialogHeader>
          
          {selectedPayment && (
            <div className="space-y-4">
              <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                <p className="text-sm text-amber-700">
                  Outstanding: <span className="font-bold">{formatCurrency(selectedPayment.outstandingAmount)}</span>
                </p>
                <p className="text-xs text-amber-600">
                  Due Date: {formatDate(selectedPayment.dueDate)}
                </p>
              </div>
              
              <div className="space-y-2">
                <Label>Reminder Type</Label>
                <Select value={reminderForm.type} onValueChange={(v) => setReminderForm({ ...reminderForm, type: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EMAIL">Email</SelectItem>
                    <SelectItem value="SMS">SMS</SelectItem>
                    <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label>Custom Message (Optional)</Label>
                <Textarea
                  value={reminderForm.message}
                  onChange={(e) => setReminderForm({ ...reminderForm, message: e.target.value })}
                  rows={3}
                  placeholder="Add a custom message to the reminder..."
                />
              </div>
              
              <div className="flex items-center gap-4 text-sm text-gray-500">
                {reminderForm.type === 'EMAIL' && <><Mail className="h-4 w-4" /> {selectedPayment.booking?.customer?.email}</>}
                {reminderForm.type === 'SMS' && <><Phone className="h-4 w-4" /> {selectedPayment.booking?.customer?.phone}</>}
                {reminderForm.type === 'WHATSAPP' && <><MessageSquare className="h-4 w-4" /> {selectedPayment.booking?.customer?.phone}</>}
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setReminderOpen(false)}>Cancel</Button>
            <Button onClick={sendReminder}>
              <Send className="h-4 w-4 mr-2" /> Send Reminder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Receipt Preview Dialog */}
      <Dialog open={receiptOpen} onOpenChange={setReceiptOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Receipt Generated</DialogTitle>
            <DialogDescription>
              Receipt #{selectedPayment?.receiptNumber || `REC-${Date.now()}`}
            </DialogDescription>
          </DialogHeader>
          
          {selectedPayment && (
            <div className="space-y-4 border rounded-lg p-4">
              <div className="text-center border-b pb-4">
                <h3 className="text-lg font-bold">PAYMENT RECEIPT</h3>
                <p className="text-sm text-gray-500">Real Estate ERP</p>
              </div>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Receipt No:</span>
                  <span className="font-medium">{selectedPayment.receiptNumber || `REC-${Date.now()}`}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Date:</span>
                  <span>{formatDate(new Date())}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Customer:</span>
                  <span>{selectedPayment.booking?.customer?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Unit:</span>
                  <span>{selectedPayment.booking?.property?.unitNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Payment Type:</span>
                  <span>{selectedPayment.paymentType.replace(/_/g, ' ')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Payment Method:</span>
                  <span>{selectedPayment.paymentMethod}</span>
                </div>
              </div>
              
              <div className="border-t pt-4">
                <div className="flex justify-between text-lg font-bold">
                  <span>Amount:</span>
                  <span className="text-green-600">{formatCurrency(selectedPayment.paidAmount)}</span>
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setReceiptOpen(false)}>Close</Button>
            <Button>
              <Download className="h-4 w-4 mr-2" /> Download PDF
            </Button>
            <Button variant="outline">
              <Printer className="h-4 w-4 mr-2" /> Print
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Payment Details</DialogTitle>
            <DialogDescription>
              {selectedPayment?.paymentNumber}
            </DialogDescription>
          </DialogHeader>
          
          {selectedPayment && (
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-6 pr-4">
                {/* Payment Info */}
                <div className="grid grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-gray-500">Payment Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Type</span>
                        <span className="font-medium">{selectedPayment.paymentType.replace(/_/g, ' ')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Status</span>
                        <Badge className={getStatusColor(selectedPayment.status)}>{selectedPayment.status}</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Due Date</span>
                        <span>{formatDate(selectedPayment.dueDate)}</span>
                      </div>
                      {selectedPayment.paidDate && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">Paid Date</span>
                          <span>{formatDate(selectedPayment.paidDate)}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-gray-500">Amount Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Due Amount</span>
                        <span className="font-medium">{formatCurrency(selectedPayment.dueAmount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Paid Amount</span>
                        <span className="text-green-600 font-medium">{formatCurrency(selectedPayment.paidAmount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Outstanding</span>
                        <span className="text-red-600 font-bold">{formatCurrency(selectedPayment.outstandingAmount)}</span>
                      </div>
                      {selectedPayment.lateFeeAmount > 0 && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">Late Fee</span>
                          <span className="text-red-600">{formatCurrency(selectedPayment.lateFeeAmount)}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
                
                {/* Booking & Customer Info */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-gray-500">Booking & Customer</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-500">Booking</p>
                        <p className="font-medium">{selectedPayment.booking?.bookingNumber}</p>
                        <p className="text-sm text-gray-500">
                          {selectedPayment.booking?.property?.unitNumber} - {selectedPayment.booking?.property?.configuration}
                        </p>
                        <p className="text-sm text-gray-500">{selectedPayment.booking?.property?.project?.name}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Customer</p>
                        <p className="font-medium">{selectedPayment.booking?.customer?.name}</p>
                        <p className="text-sm text-gray-500">{selectedPayment.booking?.customer?.phone}</p>
                        <p className="text-sm text-gray-500">{selectedPayment.booking?.customer?.email}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                {/* Payment Method Details */}
                {selectedPayment.paymentMethod && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-gray-500">Payment Method Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Method</span>
                        <span>{selectedPayment.paymentMethod}</span>
                      </div>
                      {selectedPayment.bankName && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">Bank</span>
                          <span>{selectedPayment.bankName}</span>
                        </div>
                      )}
                      {selectedPayment.transactionReference && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">Reference</span>
                          <span>{selectedPayment.transactionReference}</span>
                        </div>
                      )}
                      {selectedPayment.chequeNumber && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">Cheque #</span>
                          <span>{selectedPayment.chequeNumber}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
                
                {/* Notes */}
                {selectedPayment.notes && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-gray-500">Notes</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm">{selectedPayment.notes}</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </ScrollArea>
          )}
          
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setDetailOpen(false)}>Close</Button>
            {(selectedPayment?.status === 'PENDING' || selectedPayment?.status === 'PARTIAL' || selectedPayment?.status === 'OVERDUE') && (
              <Button onClick={() => { setDetailOpen(false); resetPaymentForm(); setRecordPaymentOpen(true); }}>
                <DollarSign className="h-4 w-4 mr-2" /> Record Payment
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default PaymentsPage;
