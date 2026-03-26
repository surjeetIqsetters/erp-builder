'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  FileText, CreditCard, Clock, CheckCircle, AlertTriangle, IndianRupee,
  Building2, Receipt, RefreshCw, Plus, Eye, Send, Printer, Download,
  Calendar, User, TrendingUp, Bell, ArrowRight, XCircle, Check,
  DollarSign, PieChart, BarChart3, Wallet, ArrowUpRight, Settings, Loader2
} from 'lucide-react';
import { usePayments, useOverdueAccounts, useCollectionSummary } from '@/hooks/use-erp-api';

const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (date: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

const mockAccountant = {
  id: 'ACC-001',
  name: 'Sunita Verma',
  email: 'sunita.verma@realestateserp.com',
  department: 'Finance',
  role: 'Accountant',
};

// Workflow notifications from other teams
const mockWorkflowNotifications = [
  { id: 'WF-001', from: 'Sales Team', message: 'New booking BK-2024-0198 requires invoice generation', type: 'INVOICE', time: '5 min ago', action: 'Generate Invoice', priority: 'HIGH' },
  { id: 'WF-002', from: 'Sales Team', message: 'Booking BK-2024-0195 installment due - invoice needed', type: 'INVOICE', time: '20 min ago', action: 'Generate Invoice', priority: 'MEDIUM' },
  { id: 'WF-003', from: 'Finance Manager', message: 'Reconciliation required for Tally sync errors', type: 'RECONCILIATION', time: '1 hour ago', action: 'Review', priority: 'HIGH' },
  { id: 'WF-004', from: 'Finance Manager', message: 'Large payment approval pending verification', type: 'VERIFICATION', time: '2 hours ago', action: 'Verify', priority: 'MEDIUM' },
  { id: 'WF-005', from: 'Sales Team', message: 'Customer request for duplicate invoice - BK-2024-0180', type: 'REQUEST', time: '3 hours ago', action: 'Process', priority: 'LOW' },
];

// Bookings requiring invoices from Sales Team
const mockBookingsNeedingInvoices = [
  { id: 'BK-2024-0198', customer: 'Rohit Sharma', project: 'Prestige Lakeside', unit: 'Unit A-1204', amount: 4500000, bookingDate: '2024-03-15', dueDate: '2024-03-25', status: 'NEW' },
  { id: 'BK-2024-0197', customer: 'Priya Reddy', project: 'Brigade Gateway', unit: 'Unit B-0805', amount: 3200000, bookingDate: '2024-03-14', dueDate: '2024-03-24', status: 'PENDING' },
  { id: 'BK-2024-0196', customer: 'Anil Kumar', project: 'Urban Heights', unit: 'Unit C-1003', amount: 2800000, bookingDate: '2024-03-13', dueDate: '2024-03-23', status: 'PENDING' },
  { id: 'BK-2024-0195', customer: 'Sneha Patel', project: 'Prestige Lakeside', unit: 'Unit D-1502', amount: 5200000, bookingDate: '2024-03-12', dueDate: '2024-03-22', status: 'INSTALLMENT' },
];

// Generated invoices
const mockInvoices = [
  { id: 'INV-2024-0234', customer: 'Vikram Desai', project: 'Prestige Lakeside', unit: 'Unit A-1001', amount: 2500000, status: 'PAID', dueDate: '2024-03-10', paidDate: '2024-03-08', type: 'Booking Amount' },
  { id: 'INV-2024-0233', customer: 'Meena Kumari', project: 'Brigade Gateway', unit: 'Unit B-1105', amount: 1200000, status: 'PENDING', dueDate: '2024-03-20', paidDate: null, type: 'Installment' },
  { id: 'INV-2024-0232', customer: 'Suresh Babu', project: 'Urban Heights', unit: 'Unit C-0802', amount: 800000, status: 'OVERDUE', dueDate: '2024-03-05', paidDate: null, type: 'Installment' },
  { id: 'INV-2024-0231', customer: 'Kavitha Rao', project: 'Prestige Lakeside', unit: 'Unit D-1203', amount: 3500000, status: 'PAID', dueDate: '2024-03-01', paidDate: '2024-02-28', type: 'Booking Amount' },
  { id: 'INV-2024-0230', customer: 'Amit Mehta', project: 'Brigade Gateway', unit: 'Unit A-0904', amount: 1500000, status: 'PENDING', dueDate: '2024-03-25', paidDate: null, type: 'Installment' },
  { id: 'INV-2024-0229', customer: 'Rajesh Gupta', project: 'Urban Heights', unit: 'Unit B-1401', amount: 500000, status: 'PARTIAL', dueDate: '2024-03-15', paidDate: null, type: 'Installment' },
];

// Payments to record
const mockPayments = [
  { id: 'PAY-2024-0345', invoiceId: 'INV-2024-0234', customer: 'Vikram Desai', amount: 2500000, mode: 'BANK_TRANSFER', date: '2024-03-08', status: 'RECORDED', needsApproval: false },
  { id: 'PAY-2024-0344', invoiceId: 'INV-2024-0231', customer: 'Kavitha Rao', amount: 3500000, mode: 'BANK_TRANSFER', date: '2024-03-07', status: 'RECORDED', needsApproval: false },
  { id: 'PAY-2024-0343', invoiceId: 'INV-2024-0229', customer: 'Rajesh Gupta', amount: 500000, mode: 'CHEQUE', date: '2024-03-05', status: 'PENDING_APPROVAL', needsApproval: true },
  { id: 'PAY-2024-0342', invoiceId: 'INV-2024-0230', customer: 'Amit Mehta', amount: 1500000, mode: 'ONLINE', date: '2024-03-04', status: 'PENDING_APPROVAL', needsApproval: true },
];

// Receipts generated
const mockReceipts = [
  { id: 'RCP-2024-0123', invoiceId: 'INV-2024-0234', customer: 'Vikram Desai', amount: 2500000, date: '2024-03-08', sentToCustomer: true },
  { id: 'RCP-2024-0122', invoiceId: 'INV-2024-0231', customer: 'Kavitha Rao', amount: 3500000, date: '2024-03-07', sentToCustomer: true },
  { id: 'RCP-2024-0121', invoiceId: 'INV-2024-0229', customer: 'Rajesh Gupta', amount: 500000, date: '2024-03-05', sentToCustomer: true },
  { id: 'RCP-2024-0120', invoiceId: 'INV-2024-0230', customer: 'Amit Mehta', amount: 1500000, date: '2024-03-04', sentToCustomer: false },
];

// Tally sync data
const mockTallySync = {
  lastSync: '2024-03-15 09:30:00',
  status: 'SYNCED_WITH_ERRORS',
  totalLedgers: 245,
  syncedLedgers: 242,
  pendingEntries: 8,
  errors: [
    { id: 'ERR-001', type: 'LEDGER_MISMATCH', description: 'Customer ledger mismatch for BK-2024-0180', amount: 150000, severity: 'HIGH' },
    { id: 'ERR-002', type: 'MISSING_ENTRY', description: 'Payment entry missing for INV-2024-0228', amount: 850000, severity: 'MEDIUM' },
    { id: 'ERR-003', type: 'AMOUNT_DIFF', description: 'Amount difference in receipt RCP-2024-0118', amount: 5000, severity: 'LOW' },
  ],
  reconciliationRate: 96.5,
};

// Reconciliation items
const mockReconciliationItems = [
  { id: 'REC-001', date: '2024-03-15', type: 'PAYMENT', customer: 'Vikram Desai', systemAmount: 2500000, tallyAmount: 2500000, status: 'MATCHED', invoiceId: 'INV-2024-0234' },
  { id: 'REC-002', date: '2024-03-15', type: 'RECEIPT', customer: 'Kavitha Rao', systemAmount: 3500000, tallyAmount: 3495000, status: 'MISMATCH', invoiceId: 'INV-2024-0231', difference: 5000 },
  { id: 'REC-003', date: '2024-03-14', type: 'INVOICE', customer: 'Rajesh Gupta', systemAmount: 500000, tallyAmount: 0, status: 'MISSING', invoiceId: 'INV-2024-0229', difference: 500000 },
  { id: 'REC-004', date: '2024-03-14', type: 'PAYMENT', customer: 'Amit Mehta', systemAmount: 1500000, tallyAmount: 1500000, status: 'MATCHED', invoiceId: 'INV-2024-0230' },
  { id: 'REC-005', date: '2024-03-13', type: 'LEDGER', customer: 'Suresh Babu', systemAmount: 800000, tallyAmount: 750000, status: 'MISMATCH', invoiceId: 'INV-2024-0232', difference: 50000 },
];

export function AccountantPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [receiptDialogOpen, setReceiptDialogOpen] = useState(false);
  const [tallySyncDialogOpen, setTallySyncDialogOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<typeof mockBookingsNeedingInvoices[0] | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<typeof mockInvoices[0] | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<typeof mockPayments[0] | null>(null);
  const [selectedReconciliation, setSelectedReconciliation] = useState<typeof mockReconciliationItems[0] | null>(null);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from APIs
  const { data: paymentsData, isLoading: paymentsLoading } = usePayments({ limit: 50 });
  const { data: overdueData, isLoading: overdueLoading } = useOverdueAccounts({ limit: 20 });
  const { data: collectionData, isLoading: collectionLoading } = useCollectionSummary({ period: 'month' });

  const isLoading = paymentsLoading || overdueLoading || collectionLoading;

  // Enable real data when APIs have loaded
  React.useEffect(() => {
    if (paymentsData || overdueData || collectionData) {
      setUseRealData(true);
    }
  }, [paymentsData, overdueData, collectionData]);

  // Quick stats calculation
  const invoicesGenerated = mockInvoices.filter(inv => inv.status === 'PAID').length + mockInvoices.filter(inv => inv.status === 'PARTIAL').length;
  const paymentsRecorded = useRealData && paymentsData?.payments 
    ? paymentsData.payments.filter((p: { status: string }) => p.status === 'PAID' || p.status === 'RECORDED').length 
    : mockPayments.filter(p => p.status === 'RECORDED').length;
  const pendingInvoices = useRealData && paymentsData?.payments
    ? paymentsData.payments.filter((p: { status: string }) => p.status === 'PENDING' || p.status === 'OVERDUE').length
    : mockInvoices.filter(inv => inv.status === 'PENDING' || inv.status === 'OVERDUE').length;
  const reconciliationRate = mockTallySync.reconciliationRate;

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID': return 'bg-green-100 text-green-700 border-green-200';
      case 'PENDING': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'OVERDUE': return 'bg-red-100 text-red-700 border-red-200';
      case 'PARTIAL': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'RECORDED': return 'bg-green-100 text-green-700 border-green-200';
      case 'PENDING_APPROVAL': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'MATCHED': return 'bg-green-100 text-green-700 border-green-200';
      case 'MISMATCH': return 'bg-red-100 text-red-700 border-red-200';
      case 'MISSING': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'NEW': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'INSTALLMENT': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'SYNCED': return 'bg-green-100 text-green-700 border-green-200';
      case 'SYNCED_WITH_ERRORS': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'SYNC_FAILED': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'bg-red-100 text-red-700';
      case 'MEDIUM': return 'bg-amber-100 text-amber-700';
      case 'LOW': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'HIGH': return 'text-red-600 bg-red-50';
      case 'MEDIUM': return 'text-amber-600 bg-amber-50';
      case 'LOW': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="space-y-6">
      {/* Accountant Header */}
      <Card className="bg-gradient-to-r from-blue-600 to-blue-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  {mockAccountant.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{mockAccountant.name}</h2>
                <div className="flex items-center gap-2 text-blue-100 text-sm">
                  <span>{mockAccountant.role}</span>
                  <span>•</span>
                  <span>{mockAccountant.department}</span>
                  <span>•</span>
                  <span>{mockAccountant.email}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-sm text-blue-100">Today&apos;s Invoices</p>
                <p className="text-2xl font-bold">{mockInvoices.length}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-blue-100">Pending Actions</p>
                <p className="text-2xl font-bold text-amber-200">{mockBookingsNeedingInvoices.length}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Workflow Notifications */}
      <Card className="border-amber-200 bg-amber-50 dark:bg-amber-900/10">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Bell className="h-5 w-5 text-amber-600" />
              Workflow Updates from Other Teams
            </CardTitle>
            <Badge variant="outline" className="bg-amber-100 text-amber-700">
              {mockWorkflowNotifications.length} pending
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {mockWorkflowNotifications.map((notification) => (
              <div key={notification.id} className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border border-amber-100">
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs">
                      {notification.from.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{notification.message}</p>
                    <p className="text-xs text-gray-500">From: {notification.from} • {notification.time}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={getPriorityColor(notification.priority)}>{notification.priority}</Badge>
                  <Button size="sm" variant="outline">{notification.action}</Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Invoices Generated</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{invoicesGenerated}</p>
              </div>
              <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">This month</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Payments Recorded</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{paymentsRecorded}</p>
              </div>
              <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
                <CreditCard className="h-5 w-5 text-green-600" />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">This month</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending Invoices</p>
                <p className="text-2xl font-bold text-amber-600">{pendingInvoices}</p>
              </div>
              <div className="p-2 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
                <Clock className="h-5 w-5 text-amber-600" />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">Requires attention</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Reconciliation Rate</p>
                <p className="text-2xl font-bold text-green-600">{reconciliationRate}%</p>
              </div>
              <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
            </div>
            <Progress value={reconciliationRate} className="mt-2 h-1.5" />
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="receipts">Receipts</TabsTrigger>
          <TabsTrigger value="reconciliation">Reconciliation</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Bookings Needing Invoices */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Bookings Needing Invoices</CardTitle>
                  <CardDescription>From Sales Team - Generate invoices for new bookings</CardDescription>
                </div>
                <Badge className="bg-blue-100 text-blue-700">{mockBookingsNeedingInvoices.length} pending</Badge>
              </CardHeader>
              <CardContent className="space-y-3 max-h-80 overflow-y-auto">
                {mockBookingsNeedingInvoices.map((booking) => (
                  <div key={booking.id} className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/10 rounded-lg border border-blue-100">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{booking.customer}</p>
                      <p className="text-xs text-gray-500">{booking.project} • {booking.unit}</p>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{formatCurrency(booking.amount)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge className={getStatusColor(booking.status)}>{booking.status}</Badge>
                      <Button size="sm" onClick={() => { setSelectedBooking(booking); setInvoiceDialogOpen(true); }}>
                        <Plus className="h-4 w-4 mr-1" /> Generate
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Tally Sync Status */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Tally Sync Status</CardTitle>
                  <CardDescription>Accounting software integration</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setTallySyncDialogOpen(true)}>
                  <Settings className="h-4 w-4 mr-1" /> Details
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-gray-500" />
                    <span className="text-sm text-gray-500">Last Sync</span>
                  </div>
                  <span className="text-sm font-medium">{mockTallySync.lastSync}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Status</span>
                  <Badge className={getStatusColor(mockTallySync.status)}>{mockTallySync.status}</Badge>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Ledgers Synced</span>
                    <span className="font-medium">{mockTallySync.syncedLedgers}/{mockTallySync.totalLedgers}</span>
                  </div>
                  <Progress value={(mockTallySync.syncedLedgers / mockTallySync.totalLedgers) * 100} className="h-2" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Pending Entries</span>
                  <span className="font-medium text-amber-600">{mockTallySync.pendingEntries}</span>
                </div>
                {mockTallySync.errors.length > 0 && (
                  <div className="p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="h-4 w-4 text-red-600" />
                      <span className="text-sm font-medium text-red-700">{mockTallySync.errors.length} Errors</span>
                    </div>
                    <div className="space-y-1">
                      {mockTallySync.errors.slice(0, 2).map((error) => (
                        <div key={error.id} className="flex items-center justify-between text-xs">
                          <span className="text-gray-600">{error.description}</span>
                          <Badge className={getSeverityColor(error.severity)}>{error.severity}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex gap-2">
                  <Button className="flex-1" variant="outline">
                    <RefreshCw className="h-4 w-4 mr-2" /> Sync Now
                  </Button>
                  <Button className="flex-1" onClick={() => setActiveTab('reconciliation')}>
                    <Eye className="h-4 w-4 mr-2" /> View Details
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Recent Invoices */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Recent Invoices</CardTitle>
                  <CardDescription>Generated invoices status</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('invoices')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockInvoices.slice(0, 4).map((invoice) => (
                      <TableRow key={invoice.id}>
                        <TableCell className="font-medium">{invoice.id}</TableCell>
                        <TableCell>{invoice.customer}</TableCell>
                        <TableCell>{formatCurrency(invoice.amount)}</TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(invoice.status)}>{invoice.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
                <CardDescription>Common accounting tasks</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="outline" className="h-20 flex-col" onClick={() => { setSelectedBooking(mockBookingsNeedingInvoices[0]); setInvoiceDialogOpen(true); }}>
                    <FileText className="h-5 w-5 mb-1" />
                    <span className="text-xs">Generate Invoice</span>
                  </Button>
                  <Button variant="outline" className="h-20 flex-col" onClick={() => setPaymentDialogOpen(true)}>
                    <CreditCard className="h-5 w-5 mb-1" />
                    <span className="text-xs">Record Payment</span>
                  </Button>
                  <Button variant="outline" className="h-20 flex-col" onClick={() => setReceiptDialogOpen(true)}>
                    <Receipt className="h-5 w-5 mb-1" />
                    <span className="text-xs">Generate Receipt</span>
                  </Button>
                  <Button variant="outline" className="h-20 flex-col" onClick={() => setActiveTab('reconciliation')}>
                    <RefreshCw className="h-5 w-5 mb-1" />
                    <span className="text-xs">Reconcile Tally</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="mt-6 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Invoice Management</h3>
              <p className="text-sm text-gray-500">Generate and manage customer invoices</p>
            </div>
            <div className="flex gap-2">
              <Select defaultValue="all">
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={() => { setSelectedBooking(mockBookingsNeedingInvoices[0]); setInvoiceDialogOpen(true); }}>
                <Plus className="h-4 w-4 mr-2" /> Generate Invoice
              </Button>
            </div>
          </div>

          {/* Invoice Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Invoice ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Project / Unit</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockInvoices.map((invoice) => (
                    <TableRow key={invoice.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{invoice.id}</TableCell>
                      <TableCell>{invoice.customer}</TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm">{invoice.project}</p>
                          <p className="text-xs text-gray-500">{invoice.unit}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{invoice.type}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">{formatCurrency(invoice.amount)}</TableCell>
                      <TableCell>{formatDate(invoice.dueDate)}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(invoice.status)}>{invoice.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => { setSelectedInvoice(invoice); setInvoiceDialogOpen(true); }}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Printer className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Send className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments" className="mt-6 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Payment Recording</h3>
              <p className="text-sm text-gray-500">Record and track customer payments</p>
            </div>
            <Button onClick={() => setPaymentDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" /> Record Payment
            </Button>
          </div>

          {/* Payment Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Payment ID</TableHead>
                    <TableHead>Invoice ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Payment Mode</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockPayments.map((payment) => (
                    <TableRow key={payment.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{payment.id}</TableCell>
                      <TableCell>{payment.invoiceId}</TableCell>
                      <TableCell>{payment.customer}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(payment.amount)}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{payment.mode}</Badge>
                      </TableCell>
                      <TableCell>{formatDate(payment.date)}</TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge className={getStatusColor(payment.status)}>{payment.status}</Badge>
                          {payment.needsApproval && (
                            <span className="text-xs text-amber-600">Needs FM Approval</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => { setSelectedPayment(payment); setPaymentDialogOpen(true); }}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          {payment.status === 'PENDING_APPROVAL' && (
                            <Button size="sm" variant="outline">
                              <ArrowUpRight className="h-4 w-4 mr-1" /> Send for Approval
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Receipts Tab */}
        <TabsContent value="receipts" className="mt-6 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Receipt Management</h3>
              <p className="text-sm text-gray-500">Generate and send payment receipts</p>
            </div>
            <Button onClick={() => setReceiptDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" /> Generate Receipt
            </Button>
          </div>

          {/* Receipt Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Receipt ID</TableHead>
                    <TableHead>Invoice ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Sent to Customer</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockReceipts.map((receipt) => (
                    <TableRow key={receipt.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{receipt.id}</TableCell>
                      <TableCell>{receipt.invoiceId}</TableCell>
                      <TableCell>{receipt.customer}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(receipt.amount)}</TableCell>
                      <TableCell>{formatDate(receipt.date)}</TableCell>
                      <TableCell>
                        {receipt.sentToCustomer ? (
                          <Badge className="bg-green-100 text-green-700">
                            <Check className="h-3 w-3 mr-1" /> Sent
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-100 text-amber-700">
                            <Clock className="h-3 w-3 mr-1" /> Pending
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Printer className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4" />
                          </Button>
                          {!receipt.sentToCustomer && (
                            <Button size="sm" variant="outline">
                              <Send className="h-4 w-4 mr-1" /> Send
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reconciliation Tab */}
        <TabsContent value="reconciliation" className="mt-6 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Tally Reconciliation</h3>
              <p className="text-sm text-gray-500">Reconcile system data with Tally accounting software</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline">
                <RefreshCw className="h-4 w-4 mr-2" /> Sync with Tally
              </Button>
              <Button onClick={() => setTallySyncDialogOpen(true)}>
                <Building2 className="h-4 w-4 mr-2" /> Tally Settings
              </Button>
            </div>
          </div>

          {/* Tally Sync Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Sync Status</p>
                    <Badge className={getStatusColor(mockTallySync.status)}>{mockTallySync.status}</Badge>
                  </div>
                  <Building2 className="h-8 w-8 text-gray-400" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Ledgers Synced</p>
                    <p className="text-xl font-bold">{mockTallySync.syncedLedgers}/{mockTallySync.totalLedgers}</p>
                  </div>
                  <PieChart className="h-8 w-8 text-blue-400" />
                </div>
                <Progress value={(mockTallySync.syncedLedgers / mockTallySync.totalLedgers) * 100} className="mt-2 h-1.5" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Pending Entries</p>
                    <p className="text-xl font-bold text-amber-600">{mockTallySync.pendingEntries}</p>
                  </div>
                  <Clock className="h-8 w-8 text-amber-400" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Sync Errors</p>
                    <p className="text-xl font-bold text-red-600">{mockTallySync.errors.length}</p>
                  </div>
                  <AlertTriangle className="h-8 w-8 text-red-400" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Reconciliation Items */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Reconciliation Items</CardTitle>
                  <CardDescription>Compare system records with Tally entries</CardDescription>
                </div>
                <Select defaultValue="all">
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="matched">Matched</SelectItem>
                    <SelectItem value="mismatch">Mismatch</SelectItem>
                    <SelectItem value="missing">Missing</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>ID</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>System Amount</TableHead>
                    <TableHead>Tally Amount</TableHead>
                    <TableHead>Difference</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockReconciliationItems.map((item) => (
                    <TableRow key={item.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{item.id}</TableCell>
                      <TableCell>{formatDate(item.date)}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{item.type}</Badge>
                      </TableCell>
                      <TableCell>{item.customer}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(item.systemAmount)}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(item.tallyAmount)}</TableCell>
                      <TableCell>
                        {item.difference ? (
                          <span className="text-red-600 font-medium">{formatCurrency(item.difference)}</span>
                        ) : (
                          <span className="text-green-600">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(item.status)}>{item.status}</Badge>
                      </TableCell>
                      <TableCell>
                        {item.status !== 'MATCHED' && (
                          <Button size="sm" variant="outline" onClick={() => { setSelectedReconciliation(item); setTallySyncDialogOpen(true); }}>
                            <ArrowRight className="h-4 w-4 mr-1" /> Resolve
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Errors Section */}
          {mockTallySync.errors.length > 0 && (
            <Card className="border-red-200">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                  <CardTitle className="text-lg text-red-700">Sync Errors</CardTitle>
                </div>
                <CardDescription>Issues requiring attention - Flag to Finance Manager</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {mockTallySync.errors.map((error) => (
                    <div key={error.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100">
                      <div className="flex items-center gap-3">
                        <Badge className={getSeverityColor(error.severity)}>{error.severity}</Badge>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{error.type}</p>
                          <p className="text-sm text-gray-500">{error.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-red-600">{formatCurrency(error.amount)}</span>
                        <Button size="sm" variant="outline">
                          <ArrowUpRight className="h-4 w-4 mr-1" /> Flag to FM
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Generate Invoice Dialog */}
      <Dialog open={invoiceDialogOpen} onOpenChange={setInvoiceDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Generate Invoice</DialogTitle>
            <DialogDescription>Create invoice for booking {selectedBooking?.id}</DialogDescription>
          </DialogHeader>
          {selectedBooking && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Customer</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedBooking.customer}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Amount</p>
                  <p className="font-bold text-lg text-gray-900 dark:text-white">{formatCurrency(selectedBooking.amount)}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Project</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedBooking.project}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Unit</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedBooking.unit}</p>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Invoice Type</Label>
                <Select defaultValue="booking">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="booking">Booking Amount</SelectItem>
                    <SelectItem value="installment">Installment</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Due Date</Label>
                <Input type="date" defaultValue={selectedBooking.dueDate} />
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea placeholder="Additional notes for invoice..." rows={2} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setInvoiceDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setInvoiceDialogOpen(false)}>
              <FileText className="h-4 w-4 mr-2" /> Generate Invoice
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>Record customer payment</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select Invoice</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select invoice" /></SelectTrigger>
                <SelectContent>
                  {mockInvoices.filter(inv => inv.status !== 'PAID').map((inv) => (
                    <SelectItem key={inv.id} value={inv.id}>
                      {inv.id} - {inv.customer} ({formatCurrency(inv.amount)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Payment Amount</Label>
                <Input type="number" placeholder="Enter amount" />
              </div>
              <div className="space-y-2">
                <Label>Payment Date</Label>
                <Input type="date" defaultValue={new Date().toISOString().split('T')[0]} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Payment Mode</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select mode" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                  <SelectItem value="CHEQUE">Cheque</SelectItem>
                  <SelectItem value="ONLINE">Online Payment</SelectItem>
                  <SelectItem value="CASH">Cash</SelectItem>
                  <SelectItem value="DD">Demand Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Reference Number</Label>
              <Input placeholder="Transaction/Cheque/DD number" />
            </div>
            <div className="space-y-2">
              <Label>Remarks</Label>
              <Textarea placeholder="Payment remarks..." rows={2} />
            </div>
            <div className="p-3 bg-amber-50 dark:bg-amber-900/10 rounded-lg border border-amber-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <span className="text-sm text-amber-700">Payments above ₹10,00,000 require Finance Manager approval</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPaymentDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setPaymentDialogOpen(false)}>
              <CreditCard className="h-4 w-4 mr-2" /> Record Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Generate Receipt Dialog */}
      <Dialog open={receiptDialogOpen} onOpenChange={setReceiptDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Generate Receipt</DialogTitle>
            <DialogDescription>Create payment receipt for customer</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select Payment</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select payment" /></SelectTrigger>
                <SelectContent>
                  {mockPayments.filter(p => p.status === 'RECORDED').map((payment) => (
                    <SelectItem key={payment.id} value={payment.id}>
                      {payment.id} - {payment.customer} ({formatCurrency(payment.amount)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <p className="text-sm text-gray-500">Receipt will include:</p>
              <ul className="text-sm mt-2 space-y-1 text-gray-700 dark:text-gray-300">
                <li>• Customer details</li>
                <li>• Payment amount and mode</li>
                <li>• Invoice reference</li>
                <li>• Date and receipt number</li>
                <li>• Company seal and signature</li>
              </ul>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="sendEmail" className="rounded" defaultChecked />
              <Label htmlFor="sendEmail" className="text-sm">Send receipt to customer via email</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReceiptDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setReceiptDialogOpen(false)}>
              <Receipt className="h-4 w-4 mr-2" /> Generate Receipt
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Tally Sync/Reconciliation Dialog */}
      <Dialog open={tallySyncDialogOpen} onOpenChange={setTallySyncDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Tally Sync Details</DialogTitle>
            <DialogDescription>Reconciliation details and error resolution</DialogDescription>
          </DialogHeader>
          {selectedReconciliation ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Customer</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedReconciliation.customer}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Invoice</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedReconciliation.invoiceId}</p>
                </div>
                <div className="p-3 bg-blue-50 dark:bg-blue-900/10 rounded-lg border border-blue-100">
                  <p className="text-xs text-gray-500">System Amount</p>
                  <p className="font-bold text-blue-700">{formatCurrency(selectedReconciliation.systemAmount)}</p>
                </div>
                <div className="p-3 bg-purple-50 dark:bg-purple-900/10 rounded-lg border border-purple-100">
                  <p className="text-xs text-gray-500">Tally Amount</p>
                  <p className="font-bold text-purple-700">{formatCurrency(selectedReconciliation.tallyAmount)}</p>
                </div>
              </div>
              {selectedReconciliation.difference && (
                <div className="p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100">
                  <div className="flex items-center justify-between">
                    <span className="text-red-700 font-medium">Difference</span>
                    <span className="text-red-700 font-bold">{formatCurrency(selectedReconciliation.difference)}</span>
                  </div>
                </div>
              )}
              <div className="space-y-2">
                <Label>Resolution Action</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select action" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="update_tally">Update Tally with System Value</SelectItem>
                    <SelectItem value="update_system">Update System with Tally Value</SelectItem>
                    <SelectItem value="manual_review">Flag for Manual Review</SelectItem>
                    <SelectItem value="escalate">Escalate to Finance Manager</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Resolution Notes</Label>
                <Textarea placeholder="Add notes about the resolution..." rows={3} />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Total Ledgers</p>
                  <p className="text-xl font-bold">{mockTallySync.totalLedgers}</p>
                </div>
                <div className="p-3 bg-green-50 dark:bg-green-900/10 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Synced</p>
                  <p className="text-xl font-bold text-green-600">{mockTallySync.syncedLedgers}</p>
                </div>
                <div className="p-3 bg-amber-50 dark:bg-amber-900/10 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Pending</p>
                  <p className="text-xl font-bold text-amber-600">{mockTallySync.pendingEntries}</p>
                </div>
              </div>
              <div className="space-y-3">
                <Label>Sync Errors</Label>
                {mockTallySync.errors.map((error) => (
                  <div key={error.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100">
                    <div>
                      <p className="font-medium text-red-700">{error.type}</p>
                      <p className="text-sm text-gray-600">{error.description}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{formatCurrency(error.amount)}</span>
                      <Button size="sm" variant="outline">
                        <ArrowUpRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setTallySyncDialogOpen(false); setSelectedReconciliation(null); }}>
              Cancel
            </Button>
            <Button onClick={() => { setTallySyncDialogOpen(false); setSelectedReconciliation(null); }}>
              <CheckCircle className="h-4 w-4 mr-2" /> Apply Resolution
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AccountantPortal;
