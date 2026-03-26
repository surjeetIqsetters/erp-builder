'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Search,
  MoreHorizontal,
  Download,
  Eye,
  RefreshCw,
  CreditCard,
  FileText,
  AlertCircle,
  CheckCircle,
  XCircle,
  Activity,
  DollarSign,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { useBillingInvoices, useBillingPayments } from '@/hooks/use-erp-api';
import { Skeleton } from '@/components/ui/skeleton';

// Types
interface Invoice {
  id: string;
  invoiceNumber: string;
  tenantId: string;
  tenantName: string;
  invoiceDate: string;
  dueDate: string;
  periodStart: string;
  periodEnd: string;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  status: string;
  paidAt?: string;
  paymentReference?: string;
  pdfUrl?: string;
  lineItems: {
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }[];
}

interface Payment {
  id: string;
  paymentNumber: string;
  tenantId: string;
  tenantName: string;
  invoiceId?: string;
  invoiceNumber?: string;
  amount: number;
  paymentMethod: string;
  transactionId?: string;
  gateway?: string;
  status: string;
  paidAt?: string;
  failedAt?: string;
  refundedAt?: string;
  notes?: string;
}

interface BillingStats {
  totalRevenue: number;
  pendingAmount: number;
  overdueAmount: number;
  collectedThisMonth: number;
  failedPayments: number;
  refundedAmount: number;
  invoicesTotal: number;
  invoicesPaid: number;
  invoicesPending: number;
  invoicesOverdue: number;
}

// Utility functions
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
  const colors: Record<string, string> = {
    DRAFT: 'bg-gray-100 text-gray-800',
    SENT: 'bg-blue-100 text-blue-800',
    PAID: 'bg-green-100 text-green-800',
    OVERDUE: 'bg-red-100 text-red-800',
    CANCELLED: 'bg-gray-100 text-gray-800',
    COMPLETED: 'bg-green-100 text-green-800',
    PENDING: 'bg-yellow-100 text-yellow-800',
    FAILED: 'bg-red-100 text-red-800',
    REFUNDED: 'bg-purple-100 text-purple-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
};

const getStatusIcon = (status: string) => {
  const icons: Record<string, any> = {
    PAID: CheckCircle,
    COMPLETED: CheckCircle,
    PENDING: Clock,
    OVERDUE: AlertCircle,
    FAILED: XCircle,
    REFUNDED: RefreshCw,
  };
  return icons[status] || FileText;
};

// Mock data
const mockInvoices: Invoice[] = [
  {
    id: '1',
    invoiceNumber: 'INV-2024-001',
    tenantId: 't1',
    tenantName: 'Sunrise Developers',
    invoiceDate: '2024-01-01',
    dueDate: '2024-01-15',
    periodStart: '2024-01-01',
    periodEnd: '2024-01-31',
    subtotal: 15000,
    taxAmount: 2700,
    discountAmount: 0,
    totalAmount: 17700,
    status: 'PAID',
    paidAt: '2024-01-10',
    paymentReference: 'PAY-2024-001',
    lineItems: [
      { description: 'Professional Plan - Monthly', quantity: 1, unitPrice: 15000, total: 15000 },
    ],
  },
  {
    id: '2',
    invoiceNumber: 'INV-2024-002',
    tenantId: 't2',
    tenantName: 'Metro Builders',
    invoiceDate: '2024-01-05',
    dueDate: '2024-01-20',
    periodStart: '2024-01-05',
    periodEnd: '2024-02-04',
    subtotal: 50000,
    taxAmount: 9000,
    discountAmount: 5000,
    totalAmount: 54000,
    status: 'SENT',
    lineItems: [
      { description: 'Enterprise Plan - Monthly', quantity: 1, unitPrice: 50000, total: 50000 },
    ],
  },
  {
    id: '3',
    invoiceNumber: 'INV-2024-003',
    tenantId: 't3',
    tenantName: 'Green Valley Properties',
    invoiceDate: '2023-12-01',
    dueDate: '2023-12-15',
    periodStart: '2023-12-01',
    periodEnd: '2023-12-31',
    subtotal: 5000,
    taxAmount: 900,
    discountAmount: 0,
    totalAmount: 5900,
    status: 'OVERDUE',
    lineItems: [
      { description: 'Starter Plan - Monthly', quantity: 1, unitPrice: 5000, total: 5000 },
    ],
  },
  {
    id: '4',
    invoiceNumber: 'INV-2024-004',
    tenantId: 't4',
    tenantName: 'Skyline Group',
    invoiceDate: '2024-01-01',
    dueDate: '2024-01-15',
    periodStart: '2024-01-01',
    periodEnd: '2024-01-31',
    subtotal: 250000,
    taxAmount: 45000,
    discountAmount: 25000,
    totalAmount: 270000,
    status: 'PAID',
    paidAt: '2024-01-05',
    paymentReference: 'PAY-2024-002',
    lineItems: [
      { description: 'Custom Plan - Monthly', quantity: 1, unitPrice: 250000, total: 250000 },
    ],
  },
  {
    id: '5',
    invoiceNumber: 'INV-2024-005',
    tenantId: 't5',
    tenantName: 'Prime Constructions',
    invoiceDate: '2024-01-10',
    dueDate: '2024-01-25',
    periodStart: '2024-01-10',
    periodEnd: '2024-02-09',
    subtotal: 15000,
    taxAmount: 2700,
    discountAmount: 0,
    totalAmount: 17700,
    status: 'DRAFT',
    lineItems: [
      { description: 'Professional Plan - Monthly', quantity: 1, unitPrice: 15000, total: 15000 },
    ],
  },
];

const mockPayments: Payment[] = [
  {
    id: '1',
    paymentNumber: 'PAY-2024-001',
    tenantId: 't1',
    tenantName: 'Sunrise Developers',
    invoiceId: '1',
    invoiceNumber: 'INV-2024-001',
    amount: 17700,
    paymentMethod: 'UPI',
    transactionId: 'TXN123456789',
    gateway: 'RAZORPAY',
    status: 'COMPLETED',
    paidAt: '2024-01-10',
  },
  {
    id: '2',
    paymentNumber: 'PAY-2024-002',
    tenantId: 't4',
    tenantName: 'Skyline Group',
    invoiceId: '4',
    invoiceNumber: 'INV-2024-004',
    amount: 270000,
    paymentMethod: 'NEFT',
    transactionId: 'NEFT987654321',
    status: 'COMPLETED',
    paidAt: '2024-01-05',
  },
  {
    id: '3',
    paymentNumber: 'PAY-2024-003',
    tenantId: 't2',
    tenantName: 'Metro Builders',
    amount: 54000,
    paymentMethod: 'CARD',
    transactionId: 'CARD456789123',
    gateway: 'RAZORPAY',
    status: 'FAILED',
    failedAt: '2024-01-12',
    notes: 'Insufficient funds',
  },
  {
    id: '4',
    paymentNumber: 'PAY-2024-004',
    tenantId: 't5',
    tenantName: 'Prime Constructions',
    invoiceId: '5',
    invoiceNumber: 'INV-2024-005',
    amount: 17700,
    paymentMethod: 'NETBANKING',
    transactionId: 'NB789123456',
    gateway: 'RAZORPAY',
    status: 'PENDING',
  },
  {
    id: '5',
    paymentNumber: 'PAY-2024-005',
    tenantId: 't1',
    tenantName: 'Sunrise Developers',
    amount: 15000,
    paymentMethod: 'WALLET',
    transactionId: 'WALLET123456',
    gateway: 'RAZORPAY',
    status: 'REFUNDED',
    paidAt: '2024-01-08',
    refundedAt: '2024-01-15',
    notes: 'Duplicate payment refunded',
  },
];

const mockBillingStats: BillingStats = {
  totalRevenue: 2850000,
  pendingAmount: 71700,
  overdueAmount: 5900,
  collectedThisMonth: 287700,
  failedPayments: 1,
  refundedAmount: 15000,
  invoicesTotal: 45,
  invoicesPaid: 38,
  invoicesPending: 4,
  invoicesOverdue: 3,
};

export function BillingManagement() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [billingStats, setBillingStats] = useState<BillingStats | null>(null);
  const [useRealData, setUseRealData] = useState(false);

  // Filters
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState('all');
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');

  // Dialogs
  const [invoiceDetailOpen, setInvoiceDetailOpen] = useState(false);
  const [paymentDetailOpen, setPaymentDetailOpen] = useState(false);
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [retryDialogOpen, setRetryDialogOpen] = useState(false);

  // Selected items
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  // Fetch data from API
  const { data: invoicesData, isLoading: invoicesLoading } = useBillingInvoices({
    status: invoiceStatusFilter !== 'all' ? invoiceStatusFilter : undefined,
    limit: 50
  });
  const { data: paymentsData, isLoading: paymentsLoading } = useBillingPayments({
    status: paymentStatusFilter !== 'all' ? paymentStatusFilter : undefined,
    limit: 50
  });

  // Update data when API loads
  useEffect(() => {
    if (invoicesData?.invoices) {
      const mappedInvoices: Invoice[] = (invoicesData.invoices as any[]).map((i: any) => ({
        id: i.id,
        invoiceNumber: i.invoiceNumber || i.id,
        tenantId: i.customerId || '',
        tenantName: i.customerName || 'Unknown',
        invoiceDate: i.createdAt,
        dueDate: i.dueDate || i.createdAt,
        periodStart: i.periodStart || i.createdAt,
        periodEnd: i.periodEnd || i.dueDate,
        subtotal: i.subtotal || i.totalAmount || 0,
        taxAmount: i.taxAmount || 0,
        discountAmount: i.discountAmount || 0,
        totalAmount: i.totalAmount || i.amount || 0,
        status: i.status,
        paidAt: i.paidAt,
        paymentReference: i.paymentReference,
        pdfUrl: i.pdfUrl,
        lineItems: i.lineItems || [],
      }));
      setInvoices(mappedInvoices);
      setUseRealData(true);
      // Calculate stats
      const stats: BillingStats = {
        totalRevenue: mappedInvoices.reduce((sum, i) => sum + i.totalAmount, 0),
        pendingAmount: mappedInvoices.filter(i => i.status === 'PENDING').reduce((sum, i) => sum + i.totalAmount, 0),
        overdueAmount: mappedInvoices.filter(i => i.status === 'OVERDUE').reduce((sum, i) => sum + i.totalAmount, 0),
        collectedThisMonth: mappedInvoices.filter(i => i.status === 'PAID').reduce((sum, i) => sum + i.totalAmount, 0),
        failedPayments: mappedInvoices.filter(i => i.status === 'FAILED').length,
        refundedAmount: 0,
        invoicesTotal: mappedInvoices.length,
        invoicesPaid: mappedInvoices.filter(i => i.status === 'PAID').length,
        invoicesPending: mappedInvoices.filter(i => i.status === 'PENDING').length,
        invoicesOverdue: mappedInvoices.filter(i => i.status === 'OVERDUE').length,
      };
      setBillingStats(stats);
    }
  }, [invoicesData]);

  useEffect(() => {
    if (paymentsData?.payments) {
      const mappedPayments: Payment[] = (paymentsData.payments as any[]).map((p: any) => ({
        id: p.id,
        paymentNumber: p.receiptNumber || p.id,
        tenantId: p.customerId || '',
        tenantName: p.customerName || 'Unknown',
        amount: p.amount,
        paymentMethod: p.paymentMethod || 'BANK_TRANSFER',
        status: p.status,
        transactionId: p.transactionId,
        gateway: p.gateway,
        paidAt: p.paidAt,
        notes: p.notes,
      }));
      setPayments(mappedPayments);
    }
  }, [paymentsData]);

  const loading = invoicesLoading || paymentsLoading;

  // Filter invoices
  const filteredInvoices = invoices.filter((invoice) => {
    const matchesSearch =
      invoice.invoiceNumber.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
      invoice.tenantName.toLowerCase().includes(invoiceSearch.toLowerCase());
    const matchesStatus = invoiceStatusFilter === 'all' || invoice.status === invoiceStatusFilter;
    return matchesSearch && matchesStatus;
  });

  // Filter payments
  const filteredPayments = payments.filter((payment) => {
    const matchesSearch =
      payment.paymentNumber.toLowerCase().includes(paymentSearch.toLowerCase()) ||
      payment.tenantName.toLowerCase().includes(paymentSearch.toLowerCase());
    const matchesStatus = paymentStatusFilter === 'all' || payment.status === paymentStatusFilter;
    return matchesSearch && matchesStatus;
  });

  // Handlers
  const handleViewInvoice = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setInvoiceDetailOpen(true);
  };

  const handleViewPayment = (payment: Payment) => {
    setSelectedPayment(payment);
    setPaymentDetailOpen(true);
  };

  const handleRetryPayment = (payment: Payment) => {
    setSelectedPayment(payment);
    setRetryDialogOpen(true);
  };

  const handleRefundPayment = (payment: Payment) => {
    setSelectedPayment(payment);
    setRefundDialogOpen(true);
  };

  const handleConfirmRetry = async () => {
    // In production, call API
    console.log('Retrying payment:', selectedPayment?.id);
    setRetryDialogOpen(false);
  };

  const handleConfirmRefund = async () => {
    // In production, call API
    console.log('Refunding payment:', selectedPayment?.id);
    setRefundDialogOpen(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Activity className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Billing Management
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Manage invoices, payments, and refunds
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Revenue</CardDescription>
            <CardTitle className="text-2xl">{formatCurrency(billingStats?.totalRevenue || 0)}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-green-600 text-sm">
              <ArrowUpRight className="h-3 w-3 mr-1" />
              12.5% from last month
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pending Amount</CardDescription>
            <CardTitle className="text-2xl text-yellow-600">
              {formatCurrency(billingStats?.pendingAmount || 0)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Badge className="bg-yellow-100 text-yellow-800">{billingStats?.invoicesPending} invoices</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Overdue</CardDescription>
            <CardTitle className="text-2xl text-red-600">
              {formatCurrency(billingStats?.overdueAmount || 0)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Badge className="bg-red-100 text-red-800">{billingStats?.invoicesOverdue} invoices</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Failed Payments</CardDescription>
            <CardTitle className="text-2xl text-red-600">{billingStats?.failedPayments}</CardTitle>
          </CardHeader>
          <CardContent>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Refunded</CardDescription>
            <CardTitle className="text-2xl">{formatCurrency(billingStats?.refundedAmount || 0)}</CardTitle>
          </CardHeader>
          <CardContent>
            <RefreshCw className="h-4 w-4 text-purple-500" />
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="invoices">
        <TabsList>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="failed">Failed Payments</TabsTrigger>
          <TabsTrigger value="refunds">Refunds</TabsTrigger>
        </TabsList>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search invoices..."
                    value={invoiceSearch}
                    onChange={(e) => setInvoiceSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={invoiceStatusFilter} onValueChange={setInvoiceStatusFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="DRAFT">Draft</SelectItem>
                    <SelectItem value="SENT">Sent</SelectItem>
                    <SelectItem value="PAID">Paid</SelectItem>
                    <SelectItem value="OVERDUE">Overdue</SelectItem>
                    <SelectItem value="CANCELLED">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Invoices Table */}
          <Card>
            <CardContent className="pt-6">
              <ScrollArea className="h-[500px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>Tenant</TableHead>
                      <TableHead>Period</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Paid On</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredInvoices.map((invoice) => {
                      const StatusIcon = getStatusIcon(invoice.status);
                      return (
                        <TableRow key={invoice.id}>
                          <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                          <TableCell>{invoice.tenantName}</TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {formatDate(invoice.periodStart)} - {formatDate(invoice.periodEnd)}
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">
                            {formatCurrency(invoice.totalAmount)}
                          </TableCell>
                          <TableCell>{formatDate(invoice.dueDate)}</TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(invoice.status)}>
                              {invoice.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {invoice.paidAt ? formatDate(invoice.paidAt) : '-'}
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleViewInvoice(invoice)}>
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Details
                                </DropdownMenuItem>
                                <DropdownMenuItem>
                                  <Download className="h-4 w-4 mr-2" />
                                  Download PDF
                                </DropdownMenuItem>
                                {invoice.status === 'DRAFT' && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem>Send Invoice</DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search payments..."
                    value={paymentSearch}
                    onChange={(e) => setPaymentSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="COMPLETED">Completed</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="FAILED">Failed</SelectItem>
                    <SelectItem value="REFUNDED">Refunded</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Payments Table */}
          <Card>
            <CardContent className="pt-6">
              <ScrollArea className="h-[500px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Payment #</TableHead>
                      <TableHead>Tenant</TableHead>
                      <TableHead>Invoice</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Gateway</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPayments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-medium">{payment.paymentNumber}</TableCell>
                        <TableCell>{payment.tenantName}</TableCell>
                        <TableCell>{payment.invoiceNumber || '-'}</TableCell>
                        <TableCell className="font-medium">
                          {formatCurrency(payment.amount)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{payment.paymentMethod}</Badge>
                        </TableCell>
                        <TableCell>{payment.gateway || '-'}</TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(payment.status)}>
                            {payment.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {payment.paidAt
                            ? formatDate(payment.paidAt)
                            : payment.failedAt
                            ? formatDate(payment.failedAt)
                            : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleViewPayment(payment)}>
                                <Eye className="h-4 w-4 mr-2" />
                                View Details
                              </DropdownMenuItem>
                              {payment.status === 'FAILED' && (
                                <DropdownMenuItem onClick={() => handleRetryPayment(payment)}>
                                  <RefreshCw className="h-4 w-4 mr-2" />
                                  Retry Payment
                                </DropdownMenuItem>
                              )}
                              {payment.status === 'COMPLETED' && (
                                <DropdownMenuItem onClick={() => handleRefundPayment(payment)}>
                                  Refund
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Failed Payments Tab */}
        <TabsContent value="failed" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Failed Payments</CardTitle>
              <CardDescription>Payments that failed and need attention</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Payment #</TableHead>
                      <TableHead>Tenant</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Failed On</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments
                      .filter((p) => p.status === 'FAILED')
                      .map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell className="font-medium">{payment.paymentNumber}</TableCell>
                          <TableCell>{payment.tenantName}</TableCell>
                          <TableCell className="font-medium">
                            {formatCurrency(payment.amount)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{payment.paymentMethod}</Badge>
                          </TableCell>
                          <TableCell>{payment.failedAt ? formatDate(payment.failedAt) : '-'}</TableCell>
                          <TableCell>{payment.notes || 'Unknown'}</TableCell>
                          <TableCell className="text-right">
                            <Button size="sm" onClick={() => handleRetryPayment(payment)}>
                              <RefreshCw className="h-4 w-4 mr-2" />
                              Retry
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Refunds Tab */}
        <TabsContent value="refunds" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Refunded Payments</CardTitle>
              <CardDescription>Payments that have been refunded</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Payment #</TableHead>
                      <TableHead>Tenant</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Paid On</TableHead>
                      <TableHead>Refunded On</TableHead>
                      <TableHead>Reason</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments
                      .filter((p) => p.status === 'REFUNDED')
                      .map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell className="font-medium">{payment.paymentNumber}</TableCell>
                          <TableCell>{payment.tenantName}</TableCell>
                          <TableCell className="font-medium">
                            {formatCurrency(payment.amount)}
                          </TableCell>
                          <TableCell>{payment.paidAt ? formatDate(payment.paidAt) : '-'}</TableCell>
                          <TableCell>
                            {payment.refundedAt ? formatDate(payment.refundedAt) : '-'}
                          </TableCell>
                          <TableCell>{payment.notes || '-'}</TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Invoice Detail Dialog */}
      <Dialog open={invoiceDetailOpen} onOpenChange={setInvoiceDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Invoice Details</DialogTitle>
            <DialogDescription>{selectedInvoice?.invoiceNumber}</DialogDescription>
          </DialogHeader>
          {selectedInvoice && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-gray-500">Tenant</div>
                  <div className="font-medium">{selectedInvoice.tenantName}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-500">Status</div>
                  <Badge className={getStatusColor(selectedInvoice.status)}>
                    {selectedInvoice.status}
                  </Badge>
                </div>
                <div>
                  <div className="text-sm text-gray-500">Invoice Date</div>
                  <div>{formatDate(selectedInvoice.invoiceDate)}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-500">Due Date</div>
                  <div>{formatDate(selectedInvoice.dueDate)}</div>
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <div className="text-sm font-medium mb-2">Line Items</div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedInvoice.lineItems.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell>{item.description}</TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(item.total)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatCurrency(selectedInvoice.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (18% GST)</span>
                  <span>{formatCurrency(selectedInvoice.taxAmount)}</span>
                </div>
                {selectedInvoice.discountAmount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span>-{formatCurrency(selectedInvoice.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-lg border-t pt-2">
                  <span>Total</span>
                  <span>{formatCurrency(selectedInvoice.totalAmount)}</span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setInvoiceDetailOpen(false)}>
              Close
            </Button>
            <Button>
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Retry Payment Dialog */}
      <AlertDialog open={retryDialogOpen} onOpenChange={setRetryDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retry Payment</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to retry the payment of {formatCurrency(selectedPayment?.amount || 0)}{' '}
              for {selectedPayment?.tenantName}?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmRetry}>Retry Payment</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Refund Dialog */}
      <AlertDialog open={refundDialogOpen} onOpenChange={setRefundDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Process Refund</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to refund {formatCurrency(selectedPayment?.amount || 0)} to{' '}
              {selectedPayment?.tenantName}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmRefund}
              className="bg-purple-600 hover:bg-purple-700"
            >
              Process Refund
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
