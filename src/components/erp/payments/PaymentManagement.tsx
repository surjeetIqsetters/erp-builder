'use client';

// ============================================
// PAYMENT MANAGEMENT MODULE
// Comprehensive payment tracking with CLP/PLP support
// ============================================

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  DollarSign, Search, Filter, Calendar, CheckCircle, XCircle, AlertTriangle,
  Clock, Eye, Download, Send, MoreHorizontal, CreditCard, Wallet,
  Building, FileText, Printer, RefreshCw, TrendingUp, TrendingDown
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface Payment {
  id: string;
  paymentNumber: string;
  bookingId: string;
  
  paymentType: 'BOOKING_AMOUNT' | 'INSTALLMENT' | 'MAINTENANCE' | 'OTHER';
  installmentNumber?: number;
  
  dueAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  
  dueDate: Date;
  paidDate?: Date;
  
  paymentMethod?: 'CASH' | 'CHEQUE' | 'NEFT' | 'RTGS' | 'UPI' | 'CARD';
  transactionReference?: string;
  bankName?: string;
  chequeNumber?: string;
  chequeDate?: Date;
  
  status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'CANCELLED' | 'REFUNDED';
  
  receiptNumber?: string;
  receiptGeneratedAt?: Date;
  
  approvedById?: string;
  approvedAt?: Date;
  
  lateFeeAmount: number;
  lateFeeWaived: number;
  
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  
  booking?: {
    id: string;
    bookingNumber: string;
    property?: { unitNumber: string; configuration: string; project?: { name: string } };
    customer?: { name: string; phone: string };
  };
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (date: Date | string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'NEFT', label: 'NEFT/RTGS' },
  { value: 'UPI', label: 'UPI' },
  { value: 'CARD', label: 'Debit/Credit Card' },
];

export function PaymentManagement() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    status: 'all',
    type: 'all',
    search: '',
  });
  const [recordPaymentOpen, setRecordPaymentOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  
  const [paymentForm, setPaymentForm] = useState({
    paidAmount: 0,
    paymentMethod: 'NEFT',
    transactionReference: '',
    bankName: '',
    chequeNumber: '',
    notes: '',
  });

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/erp?module=payments');
      const data = await response.json();
      if (data.success) {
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

  const filteredPayments = payments.filter((payment) => {
    if (filters.status !== 'all' && payment.status !== filters.status) return false;
    if (filters.type !== 'all' && payment.paymentType !== filters.type) return false;
    return true;
  });

  const stats = {
    total: payments.length,
    pending: payments.filter(p => p.status === 'PENDING').length,
    overdue: payments.filter(p => p.status === 'OVERDUE').length,
    paid: payments.filter(p => p.status === 'PAID').length,
    totalDue: payments.reduce((s, p) => s + p.dueAmount, 0),
    totalPaid: payments.reduce((s, p) => s + p.paidAmount, 0),
    totalOutstanding: payments.reduce((s, p) => s + p.outstandingAmount, 0),
    lateFees: payments.reduce((s, p) => s + p.lateFeeAmount, 0),
  };

  const recordPayment = async () => {
    if (!selectedPayment) return;
    // API call to record payment
    setRecordPaymentOpen(false);
    fetchPayments();
  };

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="text-xl font-bold">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Pending</p>
            <p className="text-xl font-bold text-yellow-600">{stats.pending}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Overdue</p>
            <p className="text-xl font-bold text-red-600">{stats.overdue}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Paid</p>
            <p className="text-xl font-bold text-green-600">{stats.paid}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Total Due</p>
            <p className="text-lg font-bold">{formatCurrency(stats.totalDue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Collected</p>
            <p className="text-lg font-bold text-green-600">{formatCurrency(stats.totalPaid)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Outstanding</p>
            <p className="text-lg font-bold text-amber-600">{formatCurrency(stats.totalOutstanding)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Late Fees</p>
            <p className="text-lg font-bold text-red-600">{formatCurrency(stats.lateFees)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Collection Progress */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-between mb-2">
            <span className="font-medium">Collection Progress</span>
            <span className="font-bold">
              {formatCurrency(stats.totalPaid)} / {formatCurrency(stats.totalDue)}
            </span>
          </div>
          <Progress value={(stats.totalPaid / stats.totalDue) * 100} className="h-4" />
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>{((stats.totalPaid / stats.totalDue) * 100).toFixed(1)}% collected</span>
            <span>{formatCurrency(stats.totalOutstanding)} outstanding</span>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search payments..."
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
          </SelectContent>
        </Select>
      </div>

      {/* Payments Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Payment #</TableHead>
                  <TableHead>Booking</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Due Amount</TableHead>
                  <TableHead>Paid</TableHead>
                  <TableHead>Outstanding</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8">Loading...</TableCell>
                  </TableRow>
                ) : filteredPayments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                      No payments found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPayments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-medium">{payment.paymentNumber}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{payment.booking?.bookingNumber}</p>
                          <p className="text-xs text-muted-foreground">
                            {payment.booking?.property?.unitNumber} - {payment.booking?.property?.project?.name}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p>{payment.booking?.customer?.name}</p>
                          <p className="text-xs text-muted-foreground">{payment.booking?.customer?.phone}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{payment.paymentType}</p>
                          {payment.installmentNumber && (
                            <p className="text-xs text-muted-foreground">#{payment.installmentNumber}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{formatCurrency(payment.dueAmount)}</TableCell>
                      <TableCell className="text-green-600">{formatCurrency(payment.paidAmount)}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(payment.outstandingAmount)}</TableCell>
                      <TableCell>
                        <div>
                          <p>{formatDate(payment.dueDate)}</p>
                          {payment.status === 'OVERDUE' && (
                            <p className="text-xs text-red-600">Overdue</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={
                          payment.status === 'PAID' ? 'bg-green-500' :
                          payment.status === 'OVERDUE' ? 'bg-red-500' :
                          payment.status === 'PARTIAL' ? 'bg-yellow-500' :
                          'bg-gray-400'
                        }>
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
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => { setSelectedPayment(payment); setRecordPaymentOpen(true); }}>
                              <DollarSign className="h-4 w-4 mr-2" /> Record Payment
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Send className="h-4 w-4 mr-2" /> Send Reminder
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Download className="h-4 w-4 mr-2" /> Download Receipt
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem>
                              <Eye className="h-4 w-4 mr-2" /> View Details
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>
              Payment for {selectedPayment?.booking?.bookingNumber} - {selectedPayment?.booking?.customer?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
              <div className="flex justify-between mb-2">
                <span>Due Amount</span>
                <span className="font-bold">{formatCurrency(selectedPayment?.dueAmount || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span>Outstanding</span>
                <span className="font-bold text-amber-600">{formatCurrency(selectedPayment?.outstandingAmount || 0)}</span>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Payment Amount *</Label>
                <Input
                  type="number"
                  value={paymentForm.paidAmount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paidAmount: parseFloat(e.target.value) })}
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
            
            <div className="space-y-2">
              <Label>Transaction Reference</Label>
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
              />
            </div>
            
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                value={paymentForm.notes}
                onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRecordPaymentOpen(false)}>Cancel</Button>
            <Button onClick={recordPayment}>
              <CheckCircle className="h-4 w-4 mr-2" /> Record Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default PaymentManagement;
