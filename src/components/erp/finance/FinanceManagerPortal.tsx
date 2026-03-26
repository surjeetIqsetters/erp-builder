'use client';

import React, { useState, useEffect } from 'react';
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
  DollarSign, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Clock,
  Users, FileText, CreditCard, ArrowUpRight, ArrowDownRight, Bell,
  Phone, Mail, Send, Eye, Edit, Plus, Calendar, BarChart3, PieChart,
  Wallet, Building2, Receipt, IndianRupee, RefreshCw, UserCheck, Loader2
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

const mockFinanceManager = {
  id: 'FM-001',
  name: 'Rajesh Kumar',
  email: 'rajesh.kumar@realestateserp.com',
  department: 'Finance',
  teamSize: 6,
};

const mockTeamMembers = [
  { id: 'ACC-001', name: 'Sunita Verma', role: 'Accountant', invoices: 45, payments: 38, reconciliation: 92, status: 'ACTIVE' },
  { id: 'ACC-002', name: 'Amit Joshi', role: 'Accountant', invoices: 40, payments: 35, reconciliation: 88, status: 'ACTIVE' },
  { id: 'COL-001', name: 'Priya Sharma', role: 'Collections Executive', collections: 12, followUps: 28, resolved: 8, status: 'ACTIVE' },
  { id: 'COL-002', name: 'Rahul Singh', role: 'Collections Executive', collections: 10, followUps: 32, resolved: 6, status: 'ACTIVE' },
];

const mockPendingApprovals = [
  { id: 'PAY-001', customer: 'Amit Mehta', project: 'Prestige Lakeside', amount: 1500000, type: 'Booking Payment', status: 'PENDING', from: 'Sales Manager', days: 2 },
  { id: 'PAY-002', customer: 'Sneha Patel', project: 'Brigade Gateway', amount: 850000, type: 'Installment', status: 'PENDING', from: 'Accountant', days: 1 },
  { id: 'COM-001', partner: 'ABC Realtors', booking: 'BK-2024-0156', amount: 125000, type: 'Commission', status: 'PENDING', from: 'Channel Partner Manager', days: 3 },
  { id: 'REF-001', customer: 'Rajesh Gupta', project: 'Urban Heights', amount: 500000, type: 'Refund', status: 'PENDING', from: 'Legal Manager', days: 5 },
];

const mockOverdueAccounts = [
  { id: 'OA-001', customer: 'Vikram Desai', project: 'Prestige Lakeside', outstanding: 2500000, overdueDays: 45, lastPayment: '2024-01-15', status: 'CRITICAL', assignedTo: 'Priya Sharma' },
  { id: 'OA-002', customer: 'Meena Kumari', project: 'Brigade Gateway', outstanding: 1200000, overdueDays: 30, lastPayment: '2024-02-01', status: 'OVERDUE', assignedTo: 'Rahul Singh' },
  { id: 'OA-003', customer: 'Suresh Babu', project: 'Urban Heights', outstanding: 800000, overdueDays: 20, lastPayment: '2024-02-10', status: 'WARNING', assignedTo: 'Priya Sharma' },
  { id: 'OA-004', customer: 'Kavitha Rao', project: 'Prestige Lakeside', outstanding: 3500000, overdueDays: 60, lastPayment: '2023-12-20', status: 'CRITICAL', assignedTo: 'Rahul Singh' },
];

const mockCollectionSummary = [
  { period: 'Today', target: 5000000, collected: 3500000, pending: 1500000 },
  { period: 'This Week', target: 25000000, collected: 18000000, pending: 7000000 },
  { period: 'This Month', target: 100000000, collected: 72000000, pending: 28000000 },
];

const mockWorkflowNotifications = [
  { id: 'WF-001', from: 'Sales Director', message: 'New booking requires payment verification', type: 'APPROVAL', time: '10 min ago', action: 'Review' },
  { id: 'WF-002', from: 'Legal Manager', message: 'Agreement signed, payment release pending', type: 'RELEASE', time: '30 min ago', action: 'Approve' },
  { id: 'WF-003', from: 'Collections Executive', message: 'Customer promises payment tomorrow', type: 'UPDATE', time: '1 hour ago', action: 'View' },
  { id: 'WF-004', from: 'Accountant', message: 'Tally sync completed with 3 errors', type: 'ALERT', time: '2 hours ago', action: 'Review' },
];

export function FinanceManagerPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [approvePaymentOpen, setApprovePaymentOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<typeof mockPendingApprovals[0] | null>(null);
  const [escalateOpen, setEscalateOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<typeof mockOverdueAccounts[0] | null>(null);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from APIs
  const { data: paymentsData, isLoading: paymentsLoading } = usePayments({ limit: 50 });
  const { data: overdueData, isLoading: overdueLoading } = useOverdueAccounts({ limit: 20 });
  const { data: collectionData, isLoading: collectionLoading } = useCollectionSummary({ period: 'today' });

  // Use real data when available, otherwise fallback to mock data
  const pendingApprovals = useRealData && paymentsData?.payments
    ? paymentsData.payments
        .filter((p: { status: string }) => p.status === 'PENDING' || p.status === 'PENDING_APPROVAL')
        .slice(0, 4)
        .map((p: { id: string; customerName?: string; amount: number; dueDate: string; status: string }) => ({
          id: p.id,
          customer: p.customerName || 'Customer',
          project: 'Project',
          amount: p.amount,
          type: 'Payment',
          status: p.status,
          from: 'Sales Team',
          days: Math.floor((Date.now() - new Date(p.dueDate).getTime()) / (1000 * 60 * 60 * 24)),
        }))
    : mockPendingApprovals;

  const overdueAccounts = useRealData && overdueData?.accounts
    ? overdueData.accounts.slice(0, 4).map((a: { id: string; customerName: string; outstanding: number; overdueDays: number; lastPaymentDate?: string }) => ({
        id: a.id,
        customer: a.customerName,
        project: 'Project',
        outstanding: a.outstanding,
        overdueDays: a.overdueDays,
        lastPayment: a.lastPaymentDate || new Date().toISOString(),
        status: a.overdueDays > 45 ? 'CRITICAL' : a.overdueDays > 30 ? 'OVERDUE' : 'WARNING',
        assignedTo: 'Collections Team',
      }))
    : mockOverdueAccounts;

  const collectionSummary = useRealData && collectionData?.summary
    ? [
        { period: 'Today', target: 5000000, collected: collectionData.summary.todayCollected || 0, pending: 5000000 - (collectionData.summary.todayCollected || 0) },
        { period: 'This Week', target: 25000000, collected: collectionData.summary.weekCollected || 0, pending: 25000000 - (collectionData.summary.weekCollected || 0) },
        { period: 'This Month', target: 100000000, collected: collectionData.summary.monthCollected || 0, pending: 100000000 - (collectionData.summary.monthCollected || 0) },
      ]
    : mockCollectionSummary;

  // Enable real data when APIs have loaded
  useEffect(() => {
    if (paymentsData || overdueData || collectionData) {
      setUseRealData(true);
    }
  }, [paymentsData, overdueData, collectionData]);

  const totalOverdue = overdueAccounts.reduce((sum, acc) => sum + acc.outstanding, 0);
  const todayCollection = collectionSummary[0];
  const collectionRate = todayCollection.target > 0 
    ? (todayCollection.collected / todayCollection.target) * 100 
    : 0;

  const isLoading = paymentsLoading || overdueLoading || collectionLoading;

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
      case 'CRITICAL': return 'bg-red-100 text-red-700 border-red-200';
      case 'OVERDUE': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'WARNING': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'PENDING': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'APPROVED': return 'bg-green-100 text-green-700 border-green-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Finance Manager Header */}
      <Card className="bg-gradient-to-r from-emerald-600 to-emerald-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  {mockFinanceManager.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{mockFinanceManager.name}</h2>
                <div className="flex items-center gap-2 text-emerald-100 text-sm">
                  <span>Finance Manager</span>
                  <span>•</span>
                  <span>Team of {mockFinanceManager.teamSize}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-sm text-emerald-100">Today&apos;s Collection</p>
                <p className="text-2xl font-bold">{formatCurrency(todayCollection.collected)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-emerald-100">Overdue Amount</p>
                <p className="text-2xl font-bold text-red-200">{formatCurrency(totalOverdue)}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Workflow Notifications from Other Roles */}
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
          <div className="space-y-2">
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
                <Button size="sm" variant="outline">{notification.action}</Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Collection Rate</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{collectionRate.toFixed(1)}%</p>
              </div>
              <TrendingUp className="h-5 w-5 text-green-600" />
            </div>
            <Progress value={collectionRate} className="mt-2 h-1.5" />
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending Approvals</p>
                <p className="text-2xl font-bold text-amber-600">{mockPendingApprovals.length}</p>
              </div>
              <Clock className="h-5 w-5 text-amber-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Critical Accounts</p>
                <p className="text-2xl font-bold text-red-600">{mockOverdueAccounts.filter(a => a.status === 'CRITICAL').length}</p>
              </div>
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Invoices Generated</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">156</p>
              </div>
              <FileText className="h-5 w-5 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Commissions Due</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(850000)}</p>
              </div>
              <IndianRupee className="h-5 w-5 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Bounced Payments</p>
                <p className="text-2xl font-bold text-red-600">3</p>
              </div>
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="approvals">Approvals</TabsTrigger>
          <TabsTrigger value="collections">Collections</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Collection Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Collection Summary</CardTitle>
                <CardDescription>Target vs Actual collections</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {mockCollectionSummary.map((period, idx) => {
                  const rate = (period.collected / period.target) * 100;
                  return (
                    <div key={idx} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium text-gray-900 dark:text-white">{period.period}</span>
                        <span className="text-gray-500">{rate.toFixed(1)}% achieved</span>
                      </div>
                      <Progress value={rate} className="h-2" />
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Collected: {formatCurrency(period.collected)}</span>
                        <span>Target: {formatCurrency(period.target)}</span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Urgent Approvals */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Urgent Approvals</CardTitle>
                  <CardDescription>Requires immediate attention</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('approvals')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockPendingApprovals.slice(0, 3).map((approval) => (
                  <div key={approval.id} className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/10 rounded-lg border border-amber-100">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{approval.customer || approval.partner}</p>
                      <p className="text-xs text-gray-500">{approval.type} • {formatCurrency(approval.amount)}</p>
                      <p className="text-xs text-gray-500">From: {approval.from}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(approval.status)}>{approval.days}d</Badge>
                      <Button size="sm" onClick={() => { setSelectedPayment(approval); setApprovePaymentOpen(true); }}>
                        Review
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Critical Overdue Accounts */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Critical Overdue Accounts</CardTitle>
                  <CardDescription>Accounts overdue by 30+ days</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('collections')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockOverdueAccounts.filter(a => a.status === 'CRITICAL').map((account) => (
                  <div key={account.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{account.customer}</p>
                      <p className="text-xs text-gray-500">{account.project} • {account.overdueDays} days overdue</p>
                      <p className="text-xs text-gray-500">Assigned: {account.assignedTo}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-red-600">{formatCurrency(account.outstanding)}</p>
                      <Button size="sm" variant="outline" onClick={() => { setSelectedAccount(account); setEscalateOpen(true); }}>
                        Escalate
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Team Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Team Performance</CardTitle>
                <CardDescription>Current month performance</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Member</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Tasks</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockTeamMembers.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-7 w-7">
                              <AvatarFallback className="text-xs">{member.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <span className="font-medium">{member.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-500">{member.role}</TableCell>
                        <TableCell>
                          {member.role === 'Accountant' ? `${member.invoices} invoices` : `${member.collections} collections`}
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-green-100 text-green-700">{member.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Approvals Tab */}
        <TabsContent value="approvals" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Pending Approvals</CardTitle>
              <CardDescription>Payments, commissions, and refunds requiring approval</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>ID</TableHead>
                    <TableHead>Customer/Partner</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Requested By</TableHead>
                    <TableHead>Days</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockPendingApprovals.map((approval) => (
                    <TableRow key={approval.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{approval.id}</TableCell>
                      <TableCell>{approval.customer || approval.partner}</TableCell>
                      <TableCell>{approval.project || approval.booking}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{approval.type}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">{formatCurrency(approval.amount)}</TableCell>
                      <TableCell>
                        <Badge className="bg-purple-100 text-purple-700">{approval.from}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={cn(approval.days > 3 && "bg-red-100 text-red-700", approval.days <= 3 && "bg-amber-100 text-amber-700")}>
                          {approval.days}d
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => { setSelectedPayment(approval); setApprovePaymentOpen(true); }}>
                            <Eye className="h-4 w-4 mr-1" /> Review
                          </Button>
                          <Button size="sm">Approve</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Collections Tab */}
        <TabsContent value="collections" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Overdue Accounts</CardTitle>
                <CardDescription>Track and manage collection efforts</CardDescription>
              </div>
              <div className="flex gap-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline">
                  <RefreshCw className="h-4 w-4 mr-2" /> Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Customer</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Outstanding</TableHead>
                    <TableHead>Overdue Days</TableHead>
                    <TableHead>Last Payment</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockOverdueAccounts.map((account) => (
                    <TableRow key={account.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{account.customer}</TableCell>
                      <TableCell>{account.project}</TableCell>
                      <TableCell className="font-bold text-red-600">{formatCurrency(account.outstanding)}</TableCell>
                      <TableCell>
                        <span className={cn("font-medium", account.overdueDays > 30 && "text-red-600")}>
                          {account.overdueDays} days
                        </span>
                      </TableCell>
                      <TableCell>{formatDate(account.lastPayment)}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{account.assignedTo}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(account.status)}>{account.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm"><Phone className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => { setSelectedAccount(account); setEscalateOpen(true); }}>
                            <ArrowUpRight className="h-4 w-4" />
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

        {/* Team Tab */}
        <TabsContent value="team" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {mockTeamMembers.map((member) => (
              <Card key={member.id}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white">{member.name}</p>
                        <p className="text-sm text-gray-500">{member.role}</p>
                      </div>
                    </div>
                    <Badge className="bg-green-100 text-green-700">{member.status}</Badge>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-4">
                    {member.role === 'Accountant' ? (
                      <>
                        <div className="text-center p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <p className="text-lg font-bold text-gray-900 dark:text-white">{member.invoices}</p>
                          <p className="text-xs text-gray-500">Invoices</p>
                        </div>
                        <div className="text-center p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <p className="text-lg font-bold text-gray-900 dark:text-white">{member.payments}</p>
                          <p className="text-xs text-gray-500">Payments</p>
                        </div>
                        <div className="text-center p-2 bg-green-50 dark:bg-green-900/10 rounded-lg">
                          <p className="text-lg font-bold text-green-600">{member.reconciliation}%</p>
                          <p className="text-xs text-gray-500">Reconciled</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-center p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <p className="text-lg font-bold text-gray-900 dark:text-white">{member.collections}</p>
                          <p className="text-xs text-gray-500">Collections</p>
                        </div>
                        <div className="text-center p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <p className="text-lg font-bold text-gray-900 dark:text-white">{member.followUps}</p>
                          <p className="text-xs text-gray-500">Follow-ups</p>
                        </div>
                        <div className="text-center p-2 bg-green-50 dark:bg-green-900/10 rounded-lg">
                          <p className="text-lg font-bold text-green-600">{member.resolved}</p>
                          <p className="text-xs text-gray-500">Resolved</p>
                        </div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Reports Tab */}
        <TabsContent value="reports" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[
              { title: 'Collection Report', description: 'Monthly collection analysis', icon: DollarSign },
              { title: 'Outstanding Report', description: 'Aging analysis of dues', icon: TrendingUp },
              { title: 'Commission Report', description: 'Partner commission summary', icon: IndianRupee },
              { title: 'Payment Gateway Report', description: 'Online transaction summary', icon: CreditCard },
              { title: 'Refund Report', description: 'Cancelled booking refunds', icon: RefreshCw },
              { title: 'Tally Sync Report', description: 'Accounting integration status', icon: Building2 },
            ].map((report, idx) => (
              <Card key={idx} className="card-hover cursor-pointer">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-emerald-100 dark:bg-emerald-900/20 rounded-lg">
                      <report.icon className="h-6 w-6 text-emerald-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">{report.title}</p>
                      <p className="text-sm text-gray-500">{report.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Approve Payment Dialog */}
      <Dialog open={approvePaymentOpen} onOpenChange={setApprovePaymentOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Review Payment</DialogTitle>
            <DialogDescription>{selectedPayment?.id}</DialogDescription>
          </DialogHeader>
          {selectedPayment && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Customer/Partner</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedPayment.customer || selectedPayment.partner}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Amount</p>
                  <p className="font-bold text-lg text-gray-900 dark:text-white">{formatCurrency(selectedPayment.amount)}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Type</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedPayment.type}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Requested By</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedPayment.from}</p>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Comments</Label>
                <Textarea placeholder="Add approval/rejection comments..." rows={3} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setApprovePaymentOpen(false)}>Reject</Button>
            <Button onClick={() => setApprovePaymentOpen(false)}>
              <CheckCircle className="h-4 w-4 mr-2" /> Approve
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Escalate Dialog */}
      <Dialog open={escalateOpen} onOpenChange={setEscalateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Escalate Account</DialogTitle>
            <DialogDescription>{selectedAccount?.customer}</DialogDescription>
          </DialogHeader>
          {selectedAccount && (
            <div className="space-y-4">
              <div className="p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100">
                <p className="text-sm font-medium text-red-700">Outstanding: {formatCurrency(selectedAccount.outstanding)}</p>
                <p className="text-xs text-red-600">{selectedAccount.overdueDays} days overdue</p>
              </div>
              <div className="space-y-2">
                <Label>Escalate To</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select escalation level" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="legal">Legal Team</SelectItem>
                    <SelectItem value="director">Managing Director</SelectItem>
                    <SelectItem value="external">External Agency</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Reason</Label>
                <Textarea placeholder="Escalation reason..." rows={2} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEscalateOpen(false)}>Cancel</Button>
            <Button onClick={() => setEscalateOpen(false)}>
              <ArrowUpRight className="h-4 w-4 mr-2" /> Escalate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default FinanceManagerPortal;
