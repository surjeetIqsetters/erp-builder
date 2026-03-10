'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  CreditCard,
  IndianRupee,
  Download,
  Search,
  Eye,
  Send,
  AlertTriangle,
  CheckCircle,
  Clock,
  Loader2,
  FileText,
  TrendingUp,
  Calendar,
  Filter,
  X,
  Building2,
  DollarSign,
  PieChart,
  BarChart3,
  Receipt,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Settings,
  ExternalLink,
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';

// Types
interface Invoice {
  id: string;
  invoiceNumber: string;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  invoiceDate: string;
  dueDate: string;
  periodStart: string;
  periodEnd: string;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  status: 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  lineItems: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
  paidAt?: string;
  paymentReference?: string;
  pdfUrl?: string;
  sentAt?: string;
}

interface Payment {
  id: string;
  paymentNumber: string;
  tenantId: string;
  tenantName: string;
  amount: number;
  paymentMethod: string;
  transactionId?: string;
  gateway?: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  paidAt?: string;
  failedAt?: string;
  refundedAt?: string;
  invoiceNumber?: string;
}

interface BillingStats {
  mrr: number;
  arr: number;
  totalRevenue: number;
  pendingInvoices: number;
  pendingAmount: number;
  overdueInvoices: number;
  overdueAmount: number;
  collectedThisMonth: number;
  lastMonthCollection: number;
  collectionRate: number;
}

interface PlanRevenue {
  planCode: string;
  planName: string;
  subscribers: number;
  mrr: number;
  percentage: number;
}

interface BillingData {
  stats: BillingStats;
  invoices: Invoice[];
  payments: Payment[];
  planRevenue: PlanRevenue[];
  paymentGatewayStatus: {
    name: string;
    status: 'ACTIVE' | 'INACTIVE' | 'ERROR';
    lastTransaction?: string;
  }[];
}

export function BillingManagementPage() {
  const [data, setData] = useState<BillingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  useEffect(() => {
    fetchBillingData();
  }, [statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      // Search with debounce
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchBillingData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      
      const response = await fetch(`/api/platform/billing?${params}`);
      if (!response.ok) throw new Error('Failed to fetch billing data');
      const result = await response.json();
      setData(result);
    } catch (error) {
      console.error('Error fetching billing data:', error);
      // Use mock data
      setData({
        stats: {
          mrr: 245000,
          arr: 2940000,
          totalRevenue: 12500000,
          pendingInvoices: 8,
          pendingAmount: 185000,
          overdueInvoices: 3,
          overdueAmount: 75000,
          collectedThisMonth: 228000,
          lastMonthCollection: 215000,
          collectionRate: 92.5,
        },
        invoices: [
          {
            id: '1',
            invoiceNumber: 'INV-2024-001',
            tenantId: 't1',
            tenantName: 'ABC Builders Pvt Ltd',
            tenantSlug: 'abc-builders',
            invoiceDate: '2024-01-01',
            dueDate: '2024-01-15',
            periodStart: '2024-01-01',
            periodEnd: '2024-01-31',
            subtotal: 49999,
            taxAmount: 9000,
            discountAmount: 0,
            totalAmount: 58999,
            status: 'PAID',
            lineItems: [
              { description: 'Enterprise Plan - Monthly', quantity: 1, unitPrice: 49999, total: 49999 },
            ],
            paidAt: '2024-01-10',
            paymentReference: 'PAY-2024-001',
          },
          {
            id: '2',
            invoiceNumber: 'INV-2024-002',
            tenantId: 't2',
            tenantName: 'XYZ Constructions',
            tenantSlug: 'xyz-constructions',
            invoiceDate: '2024-01-01',
            dueDate: '2024-01-15',
            periodStart: '2024-01-01',
            periodEnd: '2024-01-31',
            subtotal: 14999,
            taxAmount: 2700,
            discountAmount: 0,
            totalAmount: 17699,
            status: 'OVERDUE',
            lineItems: [
              { description: 'Professional Plan - Monthly', quantity: 1, unitPrice: 14999, total: 14999 },
            ],
          },
          {
            id: '3',
            invoiceNumber: 'INV-2024-003',
            tenantId: 't3',
            tenantName: 'Dream Home Developers',
            tenantSlug: 'dream-home',
            invoiceDate: '2024-01-01',
            dueDate: '2024-01-15',
            periodStart: '2024-01-01',
            periodEnd: '2024-01-31',
            subtotal: 4999,
            taxAmount: 900,
            discountAmount: 500,
            totalAmount: 5399,
            status: 'PENDING',
            lineItems: [
              { description: 'Starter Plan - Monthly', quantity: 1, unitPrice: 4999, total: 4999 },
            ],
          },
        ],
        payments: [
          {
            id: 'p1',
            paymentNumber: 'PAY-2024-001',
            tenantId: 't1',
            tenantName: 'ABC Builders Pvt Ltd',
            amount: 58999,
            paymentMethod: 'UPI',
            transactionId: 'TXN123456',
            gateway: 'RAZORPAY',
            status: 'COMPLETED',
            paidAt: '2024-01-10',
            invoiceNumber: 'INV-2024-001',
          },
          {
            id: 'p2',
            paymentNumber: 'PAY-2024-002',
            tenantId: 't2',
            tenantName: 'XYZ Constructions',
            amount: 17699,
            paymentMethod: 'CARD',
            transactionId: 'TXN123457',
            gateway: 'RAZORPAY',
            status: 'COMPLETED',
            paidAt: '2024-01-08',
            invoiceNumber: 'INV-2024-002',
          },
        ],
        planRevenue: [
          { planCode: 'ENTERPRISE', planName: 'Enterprise', subscribers: 3, mrr: 149997, percentage: 61.2 },
          { planCode: 'PROFESSIONAL', planName: 'Professional', subscribers: 5, mrr: 74995, percentage: 30.6 },
          { planCode: 'STARTER', planName: 'Starter', subscribers: 4, mrr: 19996, percentage: 8.2 },
        ],
        paymentGatewayStatus: [
          { name: 'Razorpay', status: 'ACTIVE', lastTransaction: '2 mins ago' },
          { name: 'Stripe', status: 'ACTIVE', lastTransaction: '1 hour ago' },
        ],
      });
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      PAID: 'bg-green-100 text-green-700 border-green-200',
      COMPLETED: 'bg-green-100 text-green-700 border-green-200',
      SENT: 'bg-blue-100 text-blue-700 border-blue-200',
      PENDING: 'bg-yellow-100 text-yellow-700 border-yellow-200',
      OVERDUE: 'bg-red-100 text-red-700 border-red-200',
      DRAFT: 'bg-gray-100 text-gray-700 border-gray-200',
      CANCELLED: 'bg-gray-100 text-gray-500 border-gray-200',
      FAILED: 'bg-red-100 text-red-700 border-red-200',
      REFUNDED: 'bg-purple-100 text-purple-700 border-purple-200',
    };
    return styles[status] || 'bg-gray-100 text-gray-700 border-gray-200';
  };

  const openInvoiceDetail = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setInvoiceDialogOpen(true);
  };

  const filteredInvoices = data?.invoices.filter(inv => {
    if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
    if (search && !inv.tenantName.toLowerCase().includes(search.toLowerCase()) && 
        !inv.invoiceNumber.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }) || [];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Billing Management</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage invoices, payments, and revenue</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchBillingData}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button>
            <FileText className="h-4 w-4 mr-2" />
            Generate Invoice
          </Button>
        </div>
      </div>

      {/* Revenue Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-green-600" />
              <span className="text-sm text-muted-foreground">MRR</span>
            </div>
            <p className="text-2xl font-bold mt-2">{formatCurrency(data?.stats.mrr || 0)}</p>
            <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
              <ArrowUpRight className="h-3 w-3" />
              +{(data?.stats.collectionRate || 0).toFixed(1)}% collection rate
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              <span className="text-sm text-muted-foreground">ARR</span>
            </div>
            <p className="text-2xl font-bold mt-2">{formatCurrency(data?.stats.arr || 0)}</p>
            <p className="text-xs text-gray-500 mt-1">Annualized revenue</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <IndianRupee className="h-5 w-5 text-purple-600" />
              <span className="text-sm text-muted-foreground">Total Revenue</span>
            </div>
            <p className="text-2xl font-bold mt-2">{formatCurrency(data?.stats.totalRevenue || 0)}</p>
            <p className="text-xs text-gray-500 mt-1">All time</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-orange-600" />
              <span className="text-sm text-muted-foreground">This Month</span>
            </div>
            <p className="text-2xl font-bold mt-2">{formatCurrency(data?.stats.collectedThisMonth || 0)}</p>
            <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
              <ArrowUpRight className="h-3 w-3" />
              +{(((data?.stats.collectedThisMonth || 0) - (data?.stats.lastMonthCollection || 0)) / (data?.stats.lastMonthCollection || 1) * 100).toFixed(1)}% vs last month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Invoice & Payment Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending Invoices</p>
                <p className="text-xl font-bold">{data?.stats.pendingInvoices || 0}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-500" />
            </div>
            <p className="text-lg font-medium mt-2">{formatCurrency(data?.stats.pendingAmount || 0)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Overdue Invoices</p>
                <p className="text-xl font-bold text-red-600">{data?.stats.overdueInvoices || 0}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
            <p className="text-lg font-medium text-red-600 mt-2">{formatCurrency(data?.stats.overdueAmount || 0)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Collection Rate</p>
                <p className="text-xl font-bold">{(data?.stats.collectionRate || 0).toFixed(1)}%</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
            <Progress value={data?.stats.collectionRate || 0} className="mt-2 h-2" />
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="invoices">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="plans">Revenue by Plan</TabsTrigger>
          <TabsTrigger value="gateways">Payment Gateways</TabsTrigger>
        </TabsList>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Invoice History</CardTitle>
                <div className="flex gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search invoices..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="pl-10 w-[250px]"
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[150px]">
                      <SelectValue placeholder="All Status" />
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
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInvoices.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                        No invoices found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredInvoices.map((invoice) => (
                      <TableRow key={invoice.id} className="cursor-pointer hover:bg-muted/50" onClick={() => openInvoiceDetail(invoice)}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{invoice.invoiceNumber}</p>
                            <p className="text-xs text-gray-500">{formatDate(invoice.invoiceDate)}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center">
                              <Building2 className="h-4 w-4 text-white" />
                            </div>
                            <div>
                              <p className="font-medium">{invoice.tenantName}</p>
                              <p className="text-xs text-gray-500">{invoice.tenantSlug}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">{formatCurrency(invoice.totalAmount)}</TableCell>
                        <TableCell>
                          <span className={invoice.status === 'OVERDUE' ? 'text-red-600' : ''}>
                            {formatDate(invoice.dueDate)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={getStatusBadge(invoice.status)}>
                            {invoice.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex justify-end gap-1">
                            {invoice.status === 'DRAFT' && (
                              <Button size="sm" variant="ghost">
                                <Send className="h-4 w-4" />
                              </Button>
                            )}
                            <Button size="sm" variant="ghost">
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => openInvoiceDetail(invoice)}>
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
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Payment</TableHead>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Gateway</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.payments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                        No payments found
                      </TableCell>
                    </TableRow>
                  ) : (
                    data?.payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{payment.paymentNumber}</p>
                            {payment.invoiceNumber && (
                              <p className="text-xs text-gray-500">Invoice: {payment.invoiceNumber}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="font-medium">{payment.tenantName}</p>
                        </TableCell>
                        <TableCell className="font-medium">{formatCurrency(payment.amount)}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{payment.paymentMethod}</Badge>
                        </TableCell>
                        <TableCell>{payment.gateway || '-'}</TableCell>
                        <TableCell>{payment.paidAt ? formatDate(payment.paidAt) : '-'}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={getStatusBadge(payment.status)}>
                            {payment.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Revenue by Plan Tab */}
        <TabsContent value="plans" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5" />
                  Revenue by Plan
                </CardTitle>
                <CardDescription>MRR distribution across subscription plans</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {data?.planRevenue.map((plan, i) => {
                    const colors = ['bg-purple-500', 'bg-blue-500', 'bg-green-500'];
                    return (
                      <div key={i} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className={`w-3 h-3 rounded-full ${colors[i % colors.length]}`} />
                            <span className="font-medium">{plan.planName}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-medium">{formatCurrency(plan.mrr)}/mo</span>
                            <span className="text-gray-500 text-sm ml-2">({plan.percentage.toFixed(1)}%)</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div className={`h-full ${colors[i % colors.length]} rounded-full`} style={{ width: `${plan.percentage}%` }} />
                          </div>
                          <span className="text-sm text-gray-500 w-16">{plan.subscribers} subs</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  MRR Breakdown
                </CardTitle>
                <CardDescription>Monthly recurring revenue by plan</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {data?.planRevenue.map((plan, i) => {
                    const maxMrr = Math.max(...(data?.planRevenue.map(p => p.mrr) || [1]));
                    const percentage = (plan.mrr / maxMrr) * 100;
                    const colors = ['from-purple-500 to-purple-400', 'from-blue-500 to-blue-400', 'from-green-500 to-green-400'];
                    return (
                      <div key={i} className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span>{plan.planName}</span>
                          <span className="font-medium">{formatCurrency(plan.mrr)}</span>
                        </div>
                        <div className="h-8 bg-gray-100 rounded-lg overflow-hidden">
                          <div 
                            className={`h-full bg-gradient-to-r ${colors[i % colors.length]} rounded-lg flex items-center justify-end pr-3`}
                            style={{ width: `${percentage}%` }}
                          >
                            <span className="text-white text-xs font-medium">{plan.percentage.toFixed(1)}%</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Separator className="my-6" />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Total MRR</span>
                    <span className="font-bold">{formatCurrency(data?.stats.mrr || 0)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Projected ARR</span>
                    <span className="font-bold">{formatCurrency(data?.stats.arr || 0)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Payment Gateways Tab */}
        <TabsContent value="gateways" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Payment Gateway Integration
              </CardTitle>
              <CardDescription>Status of connected payment gateways</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data?.paymentGatewayStatus.map((gateway, i) => (
                  <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-lg ${gateway.status === 'ACTIVE' ? 'bg-green-100' : 'bg-red-100'}`}>
                        <CreditCard className={`h-6 w-6 ${gateway.status === 'ACTIVE' ? 'text-green-600' : 'text-red-600'}`} />
                      </div>
                      <div>
                        <p className="font-medium">{gateway.name}</p>
                        <p className="text-sm text-gray-500">
                          Last transaction: {gateway.lastTransaction || 'No transactions'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className={gateway.status === 'ACTIVE' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}>
                        {gateway.status}
                      </Badge>
                      <Button variant="outline" size="sm">
                        <Settings className="h-4 w-4 mr-2" />
                        Configure
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Invoice Detail Dialog */}
      <Dialog open={invoiceDialogOpen} onOpenChange={setInvoiceDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Invoice Details</DialogTitle>
          </DialogHeader>
          {selectedInvoice && (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-2xl font-bold">{selectedInvoice.invoiceNumber}</p>
                  <p className="text-gray-500">Period: {formatDate(selectedInvoice.periodStart)} - {formatDate(selectedInvoice.periodEnd)}</p>
                </div>
                <Badge variant="outline" className={getStatusBadge(selectedInvoice.status)}>
                  {selectedInvoice.status}
                </Badge>
              </div>

              <Separator />

              {/* Tenant Info */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center">
                  <Building2 className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="font-medium">{selectedInvoice.tenantName}</p>
                  <p className="text-sm text-gray-500">{selectedInvoice.tenantSlug}</p>
                </div>
              </div>

              {/* Line Items */}
              <div>
                <p className="font-medium mb-3">Line Items</p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Unit Price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedInvoice.lineItems.map((item, i) => (
                      <TableRow key={i}>
                        <TableCell>{item.description}</TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Totals */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Subtotal</span>
                  <span>{formatCurrency(selectedInvoice.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Tax (GST)</span>
                  <span>{formatCurrency(selectedInvoice.taxAmount)}</span>
                </div>
                {selectedInvoice.discountAmount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Discount</span>
                    <span className="text-green-600">-{formatCurrency(selectedInvoice.discountAmount)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between font-bold">
                  <span>Total</span>
                  <span className="text-lg">{formatCurrency(selectedInvoice.totalAmount)}</span>
                </div>
              </div>

              {/* Payment Info */}
              {selectedInvoice.paidAt && (
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-5 w-5" />
                    <span className="font-medium">Paid on {formatDate(selectedInvoice.paidAt)}</span>
                  </div>
                  {selectedInvoice.paymentReference && (
                    <p className="text-sm text-gray-500 mt-1">Ref: {selectedInvoice.paymentReference}</p>
                  )}
                </div>
              )}

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Invoice Date</p>
                  <p className="font-medium">{formatDate(selectedInvoice.invoiceDate)}</p>
                </div>
                <div>
                  <p className="text-gray-500">Due Date</p>
                  <p className={`font-medium ${selectedInvoice.status === 'OVERDUE' ? 'text-red-600' : ''}`}>
                    {formatDate(selectedInvoice.dueDate)}
                  </p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setInvoiceDialogOpen(false)}>Close</Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>
            {selectedInvoice?.status === 'DRAFT' && (
              <Button>
                <Send className="h-4 w-4 mr-2" />
                Send Invoice
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default BillingManagementPage;
