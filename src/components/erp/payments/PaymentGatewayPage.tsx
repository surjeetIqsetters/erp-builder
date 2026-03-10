'use client';

/**
 * Payment Gateway Management Component
 * 
 * Features:
 * - Online payment integration (Razorpay, PayTM, PhonePe)
 * - Transaction history and status tracking
 * - Payment verification and receipt generation
 * - Refund management
 * 
 * Architecture:
 * - Problem: Customers need to make payments online via multiple payment methods
 * - Users: End Customers, Finance Managers
 * - API: /api/payments/gateway/*
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
  Button, Badge, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Separator, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Tabs, TabsContent, TabsList, TabsTrigger,
  Alert, AlertDescription, AlertTitle,
  Progress, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '@/components/ui';
import {
  CreditCard, DollarSign, ArrowUpRight, ArrowDownRight, RefreshCw,
  CheckCircle2, XCircle, Clock, AlertTriangle, Search, Filter,
  Download, Eye, RotateCcw, Building, Smartphone, Wallet,
  TrendingUp, TrendingDown, Activity, Calendar, IndianRupee,
} from 'lucide-react';
import { format } from 'date-fns';

// Types
interface PaymentTransaction {
  id: string;
  transactionId: string;
  orderId: string | null;
  bookingId: string | null;
  customerId: string | null;
  amount: number;
  currency: string;
  gateway: string;
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  status: string;
  paymentMethod: string | null;
  paymentInstrument: string | null;
  gatewayFee: number;
  gstOnFee: number;
  netAmount: number;
  initiatedAt: Date;
  completedAt: Date | null;
  failedAt: Date | null;
  refundedAt: Date | null;
  refundAmount: number | null;
  createdAt: Date;
}

interface PaymentStats {
  totalAmount: number;
  totalFees: number;
  netAmount: number;
  count: number;
}

interface CreatePaymentData {
  amount: number;
  currency: string;
  gateway: string;
  bookingId?: string;
  customerId?: string;
  customerEmail?: string;
  customerPhone?: string;
  customerName?: string;
}

// Status configurations
const statusConfig: Record<string, { color: string; icon: typeof CheckCircle2; label: string }> = {
  PENDING: { color: 'bg-yellow-100 text-yellow-800', icon: Clock, label: 'Pending' },
  PROCESSING: { color: 'bg-blue-100 text-blue-800', icon: RefreshCw, label: 'Processing' },
  COMPLETED: { color: 'bg-green-100 text-green-800', icon: CheckCircle2, label: 'Completed' },
  FAILED: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Failed' },
  REFUNDED: { color: 'bg-purple-100 text-purple-800', icon: RotateCcw, label: 'Refunded' },
  CANCELLED: { color: 'bg-gray-100 text-gray-800', icon: XCircle, label: 'Cancelled' },
};

const gatewayConfig: Record<string, { color: string; icon: typeof CreditCard }> = {
  RAZORPAY: { color: 'text-blue-600', icon: Building },
  PAYTM: { color: 'text-blue-500', icon: Wallet },
  PHONEPE: { color: 'text-purple-600', icon: Smartphone },
  STRIPE: { color: 'text-indigo-600', icon: CreditCard },
};

const paymentMethodIcons: Record<string, typeof CreditCard> = {
  UPI: Smartphone,
  CARD: CreditCard,
  NETBANKING: Building,
  WALLET: Wallet,
  EMI: DollarSign,
};

export function PaymentGatewayManagement() {
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('transactions');

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [gatewayFilter, setGatewayFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  // Create payment dialog
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [createData, setCreateData] = useState<CreatePaymentData>({
    amount: 0,
    currency: 'INR',
    gateway: 'RAZORPAY',
  });
  const [creating, setCreating] = useState(false);

  // Checkout dialog
  const [showCheckoutDialog, setShowCheckoutDialog] = useState(false);
  const [checkoutData, setCheckoutData] = useState<Record<string, unknown>>({});

  // Fetch transactions
  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (gatewayFilter) params.append('gateway', gatewayFilter);

      const response = await fetch(`/api/payments/gateway?${params}`, {
        credentials: 'include',
      });

      const data = await response.json();
      if (data.success) {
        setTransactions(data.data.transactions);
        setStats(data.data.stats);
      } else {
        setError(data.error || 'Failed to fetch transactions');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, gatewayFilter]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Create payment order
  const handleCreatePayment = async () => {
    try {
      setCreating(true);
      const response = await fetch('/api/payments/gateway', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(createData),
      });

      const data = await response.json();
      if (data.success) {
        setCheckoutData(data.data.checkoutData);
        setShowCreateDialog(false);
        setShowCheckoutDialog(true);
        fetchTransactions();
      } else {
        setError(data.error || 'Failed to create payment order');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Filtered transactions
  const filteredTransactions = transactions.filter(t => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      t.transactionId.toLowerCase().includes(query) ||
      t.orderId?.toLowerCase().includes(query) ||
      t.gatewayPaymentId?.toLowerCase().includes(query)
    );
  });

  // Calculate summary stats
  const todayTransactions = transactions.filter(t => {
    const today = new Date();
    return new Date(t.createdAt).toDateString() === today.toDateString();
  });

  const thisMonthTransactions = transactions.filter(t => {
    const now = new Date();
    const created = new Date(t.createdAt);
    return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Payment Gateway</h2>
          <p className="text-muted-foreground">
            Manage online payments and transactions
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <IndianRupee className="mr-2 h-4 w-4" />
          Create Payment
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Transactions</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.count || 0}</div>
            <p className="text-xs text-muted-foreground">
              {todayTransactions.length} transactions today
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Amount</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(stats?.totalAmount || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              {thisMonthTransactions.length} this month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Gateway Fees</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              -{formatCurrency(stats?.totalFees || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Includes GST on fees
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Amount</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(stats?.netAmount || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              After deducting fees
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="gateways">Payment Gateways</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by transaction ID..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Status</SelectItem>
                    {Object.entries(statusConfig).map(([key, { label }]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={gatewayFilter} onValueChange={setGatewayFilter}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="Gateway" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Gateways</SelectItem>
                    <SelectItem value="RAZORPAY">Razorpay</SelectItem>
                    <SelectItem value="PAYTM">PayTM</SelectItem>
                    <SelectItem value="PHONEPE">PhonePe</SelectItem>
                    <SelectItem value="STRIPE">Stripe</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" onClick={fetchTransactions}>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Refresh
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Transactions Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Transaction ID</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Gateway</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        Loading...
                      </TableCell>
                    </TableRow>
                  ) : filteredTransactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No transactions found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredTransactions.map((transaction) => {
                      const status = statusConfig[transaction.status] || statusConfig.PENDING;
                      const gateway = gatewayConfig[transaction.gateway] || gatewayConfig.RAZORPAY;
                      const MethodIcon = transaction.paymentMethod 
                        ? paymentMethodIcons[transaction.paymentMethod] || CreditCard 
                        : CreditCard;
                      const StatusIcon = status.icon;

                      return (
                        <TableRow key={transaction.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{transaction.transactionId}</div>
                              {transaction.orderId && (
                                <div className="text-xs text-muted-foreground">
                                  {transaction.orderId}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">
                              {formatCurrency(transaction.amount)}
                            </div>
                            {transaction.gatewayFee > 0 && (
                              <div className="text-xs text-muted-foreground">
                                Fee: {formatCurrency(transaction.gatewayFee + transaction.gstOnFee)}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <gateway.icon className={`h-4 w-4 ${gateway.color}`} />
                              <span>{transaction.gateway}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {transaction.paymentMethod ? (
                              <div className="flex items-center gap-2">
                                <MethodIcon className="h-4 w-4" />
                                <span>{transaction.paymentMethod}</span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge className={status.color}>
                              <StatusIcon className="mr-1 h-3 w-3" />
                              {status.label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {format(new Date(transaction.createdAt), 'dd MMM yyyy')}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {format(new Date(transaction.createdAt), 'hh:mm a')}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>View Details</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            {transaction.status === 'COMPLETED' && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      <Download className="h-4 w-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Download Receipt</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Gateways Tab */}
        <TabsContent value="gateways" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {Object.entries(gatewayConfig).map(([key, config]) => (
              <Card key={key}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <config.icon className={`h-8 w-8 ${config.color}`} />
                      <div>
                        <CardTitle className="text-lg">{key}</CardTitle>
                        <CardDescription>Payment Gateway</CardDescription>
                      </div>
                    </div>
                    <Badge>Active</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Transaction Fee</span>
                      <span>2% + GST</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Settlement Time</span>
                      <span>T+2 Days</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Supported Methods</span>
                      <span>UPI, Card, NetBanking, Wallet</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Payment Gateway Settings</CardTitle>
              <CardDescription>
                Configure payment gateway credentials and preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Configuration Required</AlertTitle>
                <AlertDescription>
                  Payment gateway credentials need to be configured in environment variables.
                  Contact your administrator to set up API keys.
                </AlertDescription>
              </Alert>

              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label>Default Gateway</Label>
                  <Select defaultValue="RAZORPAY">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="RAZORPAY">Razorpay</SelectItem>
                      <SelectItem value="PAYTM">PayTM</SelectItem>
                      <SelectItem value="PHONEPE">PhonePe</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label>Auto-verify Payments</Label>
                  <Select defaultValue="enabled">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="enabled">Enabled</SelectItem>
                      <SelectItem value="disabled">Disabled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Payment Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Payment Order</DialogTitle>
            <DialogDescription>
              Generate a new payment order for the customer
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="amount">Amount (₹)</Label>
              <Input
                id="amount"
                type="number"
                value={createData.amount || ''}
                onChange={(e) => setCreateData({ ...createData, amount: Number(e.target.value) })}
                placeholder="Enter amount"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="gateway">Payment Gateway</Label>
              <Select
                value={createData.gateway}
                onValueChange={(v) => setCreateData({ ...createData, gateway: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="RAZORPAY">Razorpay</SelectItem>
                  <SelectItem value="PAYTM">PayTM</SelectItem>
                  <SelectItem value="PHONEPE">PhonePe</SelectItem>
                  <SelectItem value="STRIPE">Stripe</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="customerName">Customer Name</Label>
              <Input
                id="customerName"
                value={createData.customerName || ''}
                onChange={(e) => setCreateData({ ...createData, customerName: e.target.value })}
                placeholder="Enter customer name"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="customerEmail">Customer Email</Label>
              <Input
                id="customerEmail"
                type="email"
                value={createData.customerEmail || ''}
                onChange={(e) => setCreateData({ ...createData, customerEmail: e.target.value })}
                placeholder="Enter email"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="customerPhone">Customer Phone</Label>
              <Input
                id="customerPhone"
                value={createData.customerPhone || ''}
                onChange={(e) => setCreateData({ ...createData, customerPhone: e.target.value })}
                placeholder="Enter phone number"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreatePayment} disabled={creating}>
              {creating ? 'Creating...' : 'Create Order'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Checkout Dialog */}
      <Dialog open={showCheckoutDialog} onOpenChange={setShowCheckoutDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Payment Checkout</DialogTitle>
            <DialogDescription>
              Complete the payment using the selected gateway
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <div className="rounded-lg border p-4 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Amount</span>
                <span className="text-2xl font-bold">
                  {formatCurrency((checkoutData.amount as number) || 0)}
                </span>
              </div>
              <Separator />
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Order ID</span>
                  <span className="font-mono">{checkoutData.orderId as string}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Gateway</span>
                  <span>{checkoutData.gateway as string}</span>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <p className="text-sm text-muted-foreground text-center">
                In production, this would redirect to the payment gateway checkout page.
                Click below to simulate a successful payment.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCheckoutDialog(false)}>
              Cancel
            </Button>
            <Button onClick={async () => {
              // Simulate payment verification
              const response = await fetch('/api/payments/gateway/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                  transactionId: checkoutData.transactionId,
                  gatewayPaymentId: `PAY_${Date.now()}`,
                  paymentMethod: 'UPI',
                }),
              });
              
              const data = await response.json();
              if (data.success) {
                setShowCheckoutDialog(false);
                fetchTransactions();
              }
            }}>
              Simulate Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive" className="fixed bottom-4 right-4 max-w-md">
          <XCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

export default PaymentGatewayManagement;
