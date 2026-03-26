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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DollarSign, TrendingUp, AlertTriangle, CheckCircle, Clock, Phone, Mail,
  Users, ArrowUpRight, Bell, PhoneCall, Calendar, FileText, IndianRupee,
  RefreshCw, UserCheck, MessageSquare, Send, Eye, Edit, Plus, Timer,
  AlertCircle, Handshake, FileWarning, Building2, XCircle, Ban, Loader2
} from 'lucide-react';
import { useOverdueAccounts, useCollectionSummary } from '@/hooks/use-erp-api';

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

const formatDateTime = (date: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

// Mock Collections Executive data
const mockCollectionsExecutive = {
  id: 'COL-001',
  name: 'Priya Sharma',
  email: 'priya.sharma@realestateserp.com',
  phone: '+91 98765 12345',
  department: 'Finance',
  role: 'Collections Executive',
  todayTarget: 5000000,
  todayCollected: 2350000,
  monthTarget: 25000000,
  monthCollected: 18200000,
};

// Mock workflow notifications
const mockWorkflowNotifications = [
  { id: 'WF-001', from: 'Finance Manager', message: 'New overdue account assigned: Vikram Desai - ₹25L', type: 'ASSIGNMENT', time: '10 min ago', priority: 'HIGH' },
  { id: 'WF-002', from: 'Accountant', message: 'Payment bounced for Kavitha Rao - Follow up required', type: 'ALERT', time: '30 min ago', priority: 'HIGH' },
  { id: 'WF-003', from: 'Customer (Meena Kumari)', message: 'Customer confirmed payment by Friday', type: 'UPDATE', time: '1 hour ago', priority: 'MEDIUM' },
  { id: 'WF-004', from: 'Finance Manager', message: 'Escalation approved for Suresh Babu account', type: 'APPROVAL', time: '2 hours ago', priority: 'LOW' },
  { id: 'WF-005', from: 'Legal Team', message: 'Legal notice sent to defaulting customer', type: 'UPDATE', time: '3 hours ago', priority: 'MEDIUM' },
];

// Mock overdue accounts
const mockOverdueAccounts = [
  { id: 'OA-001', customer: 'Vikram Desai', phone: '+91 98765 11111', project: 'Prestige Lakeside', outstanding: 2500000, overdueDays: 45, lastContact: '2024-03-10', nextAction: 'Call scheduled today', status: 'CRITICAL', lastPayment: '2024-01-15', promisesKept: 0, totalPromises: 3 },
  { id: 'OA-002', customer: 'Meena Kumari', phone: '+91 98765 22222', project: 'Brigade Gateway', outstanding: 1200000, overdueDays: 30, lastContact: '2024-03-14', nextAction: 'Payment expected Friday', status: 'FOLLOW_UP', lastPayment: '2024-02-01', promisesKept: 1, totalPromises: 2 },
  { id: 'OA-003', customer: 'Suresh Babu', phone: '+91 98765 33333', project: 'Urban Heights', outstanding: 800000, overdueDays: 20, lastContact: '2024-03-12', nextAction: 'Send reminder', status: 'WARNING', lastPayment: '2024-02-10', promisesKept: 2, totalPromises: 2 },
  { id: 'OA-004', customer: 'Kavitha Rao', phone: '+91 98765 44444', project: 'Prestige Lakeside', outstanding: 3500000, overdueDays: 60, lastContact: '2024-03-08', nextAction: 'Escalation pending', status: 'CRITICAL', lastPayment: '2023-12-20', promisesKept: 0, totalPromises: 5 },
  { id: 'OA-005', customer: 'Rajesh Gupta', phone: '+91 98765 55555', project: 'Brigade Gateway', outstanding: 950000, overdueDays: 15, lastContact: '2024-03-13', nextAction: 'Follow up call', status: 'WARNING', lastPayment: '2024-02-25', promisesKept: 1, totalPromises: 1 },
  { id: 'OA-006', customer: 'Anita Sharma', phone: '+91 98765 66666', project: 'Urban Heights', outstanding: 1800000, overdueDays: 25, lastContact: '2024-03-11', nextAction: 'Site visit', status: 'FOLLOW_UP', lastPayment: '2024-02-05', promisesKept: 1, totalPromises: 3 },
];

// Mock call history
const mockCallHistory = [
  { id: 'CL-001', customer: 'Vikram Desai', phone: '+91 98765 11111', date: '2024-03-14 10:30', duration: 12, outcome: 'PROMISE', notes: 'Customer promised to pay ₹5L by 20th March', nextFollowUp: '2024-03-20' },
  { id: 'CL-002', customer: 'Meena Kumari', phone: '+91 98765 22222', date: '2024-03-14 11:15', duration: 8, outcome: 'PROMISE', notes: 'Will pay full amount by Friday via NEFT', nextFollowUp: '2024-03-15' },
  { id: 'CL-003', customer: 'Suresh Babu', phone: '+91 98765 33333', date: '2024-03-13 14:00', duration: 15, outcome: 'DISPUTE', notes: 'Customer disputing late payment charges', nextFollowUp: '2024-03-16' },
  { id: 'CL-004', customer: 'Kavitha Rao', phone: '+91 98765 44444', date: '2024-03-12 09:45', duration: 5, outcome: 'NO_ANSWER', notes: 'No response, left voicemail', nextFollowUp: '2024-03-14' },
  { id: 'CL-005', customer: 'Rajesh Gupta', phone: '+91 98765 55555', date: '2024-03-13 16:30', duration: 10, outcome: 'PARTIAL', notes: 'Will pay ₹2L immediately, balance next month', nextFollowUp: '2024-03-18' },
];

// Mock promises to pay
const mockPromises = [
  { id: 'PP-001', customer: 'Meena Kumari', amount: 1200000, promisedDate: '2024-03-15', status: 'PENDING', followUps: 2, notes: 'Full payment promised via NEFT' },
  { id: 'PP-002', customer: 'Vikram Desai', amount: 500000, promisedDate: '2024-03-20', status: 'PENDING', followUps: 3, notes: 'Partial payment - first installment' },
  { id: 'PP-003', customer: 'Suresh Babu', amount: 800000, promisedDate: '2024-03-10', status: 'BROKEN', followUps: 4, notes: 'Payment not received, needs escalation' },
  { id: 'PP-004', customer: 'Rajesh Gupta', amount: 200000, promisedDate: '2024-03-14', status: 'KEPT', followUps: 1, notes: 'Partial payment received on time' },
  { id: 'PP-005', customer: 'Anita Sharma', amount: 500000, promisedDate: '2024-03-18', status: 'PENDING', followUps: 2, notes: 'Confirmed via WhatsApp' },
];

// Mock escalations
const mockEscalations = [
  { id: 'ESC-001', customer: 'Kavitha Rao', amount: 3500000, overdueDays: 60, escalatedTo: 'Finance Manager', status: 'PENDING', reason: 'Multiple broken promises, unresponsive', createdAt: '2024-03-12' },
  { id: 'ESC-002', customer: 'Suresh Babu', amount: 800000, overdueDays: 20, escalatedTo: 'Legal', status: 'APPROVED', reason: 'Payment dispute unresolved', createdAt: '2024-03-10' },
  { id: 'ESC-003', customer: 'Vikram Desai', amount: 2500000, overdueDays: 45, escalatedTo: 'Finance Manager', status: 'UNDER_REVIEW', reason: 'High value, critical account', createdAt: '2024-03-14' },
];

// Mock follow-ups
const mockFollowUps = [
  { id: 'FU-001', customer: 'Vikram Desai', type: 'CALL', scheduledFor: '2024-03-15 10:00', purpose: 'Follow up on payment promise', status: 'PENDING', priority: 'HIGH' },
  { id: 'FU-002', customer: 'Meena Kumari', type: 'PAYMENT_CHECK', scheduledFor: '2024-03-15 14:00', purpose: 'Verify NEFT payment', status: 'PENDING', priority: 'HIGH' },
  { id: 'FU-003', customer: 'Suresh Babu', type: 'VISIT', scheduledFor: '2024-03-16 11:00', purpose: 'Resolve dispute in person', status: 'SCHEDULED', priority: 'MEDIUM' },
  { id: 'FU-004', customer: 'Kavitha Rao', type: 'ESCALATION', scheduledFor: '2024-03-15 09:00', purpose: 'Escalation follow-up', status: 'PENDING', priority: 'HIGH' },
  { id: 'FU-005', customer: 'Anita Sharma', type: 'CALL', scheduledFor: '2024-03-17 15:00', purpose: 'Payment reminder', status: 'SCHEDULED', priority: 'MEDIUM' },
];

export function CollectionsExecutivePortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [logCallOpen, setLogCallOpen] = useState(false);
  const [escalateOpen, setEscalateOpen] = useState(false);
  const [promiseOpen, setPromiseOpen] = useState(false);
  const [accountDetailOpen, setAccountDetailOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<typeof mockOverdueAccounts[0] | null>(null);
  const [selectedCall, setSelectedCall] = useState<typeof mockCallHistory[0] | null>(null);
  const [callDetailOpen, setCallDetailOpen] = useState(false);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from APIs
  const { data: overdueData, isLoading: overdueLoading } = useOverdueAccounts({ limit: 50 });
  const { data: collectionData, isLoading: collectionLoading } = useCollectionSummary({ period: 'today' });

  const isLoading = overdueLoading || collectionLoading;

  // Enable real data when APIs have loaded
  React.useEffect(() => {
    if (overdueData || collectionData) {
      setUseRealData(true);
    }
  }, [overdueData, collectionData]);

  // Stats
  const todayCollectionRate = (mockCollectionsExecutive.todayCollected / mockCollectionsExecutive.todayTarget) * 100;
  const monthCollectionRate = (mockCollectionsExecutive.monthCollected / mockCollectionsExecutive.monthTarget) * 100;
  const totalOverdue = useRealData && overdueData?.accounts 
    ? overdueData.accounts.reduce((sum: number, acc: { amount: number }) => sum + acc.amount, 0)
    : mockOverdueAccounts.reduce((sum, acc) => sum + acc.outstanding, 0);
  const criticalAccounts = useRealData && overdueData?.accounts
    ? overdueData.accounts.filter((a: { daysOverdue: number }) => a.daysOverdue > 45).length
    : mockOverdueAccounts.filter(a => a.status === 'CRITICAL').length;
  const todayFollowUps = mockFollowUps.filter(f => f.status === 'PENDING').length;
  const promisesKept = mockPromises.filter(p => p.status === 'KEPT').length;
  const totalPromises = mockPromises.length;
  const resolvedToday = 2;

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
      case 'CRITICAL': return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800';
      case 'FOLLOW_UP': return 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800';
      case 'WARNING': return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800';
      case 'RESOLVED': return 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800';
      case 'PENDING': return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400';
      case 'KEPT': return 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400';
      case 'BROKEN': return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400';
      case 'APPROVED': return 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400';
      case 'UNDER_REVIEW': return 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400';
      default: return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'text-red-600 bg-red-50 dark:bg-red-900/20';
      case 'MEDIUM': return 'text-amber-600 bg-amber-50 dark:bg-amber-900/20';
      case 'LOW': return 'text-green-600 bg-green-50 dark:bg-green-900/20';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'ASSIGNMENT': return <UserCheck className="h-4 w-4 text-blue-600" />;
      case 'ALERT': return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case 'UPDATE': return <RefreshCw className="h-4 w-4 text-green-600" />;
      case 'APPROVAL': return <CheckCircle className="h-4 w-4 text-purple-600" />;
      default: return <Bell className="h-4 w-4 text-gray-600" />;
    }
  };

  const getOutcomeColor = (outcome: string) => {
    switch (outcome) {
      case 'PROMISE': return 'bg-green-100 text-green-700';
      case 'DISPUTE': return 'bg-red-100 text-red-700';
      case 'NO_ANSWER': return 'bg-gray-100 text-gray-700';
      case 'PARTIAL': return 'bg-amber-100 text-amber-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Collections Executive Header */}
      <Card className="bg-gradient-to-r from-purple-600 to-purple-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  {mockCollectionsExecutive.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{mockCollectionsExecutive.name}</h2>
                <div className="flex items-center gap-2 text-purple-100 text-sm">
                  <span>{mockCollectionsExecutive.role}</span>
                  <span>•</span>
                  <span>{mockCollectionsExecutive.email}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-sm text-purple-100">Today&apos;s Collection</p>
                <p className="text-2xl font-bold">{formatCurrency(mockCollectionsExecutive.todayCollected)}</p>
                <Progress value={todayCollectionRate} className="w-24 h-1.5 bg-white/20 mt-1" />
              </div>
              <div className="text-right">
                <p className="text-sm text-purple-100">My Overdue Accounts</p>
                <p className="text-2xl font-bold text-red-200">{formatCurrency(totalOverdue)}</p>
                <p className="text-xs text-purple-200">{criticalAccounts} critical</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Workflow Notifications */}
      <Card className="border-amber-200 bg-amber-50 dark:bg-amber-900/10 dark:border-amber-800">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Bell className="h-5 w-5 text-amber-600" />
              Workflow Updates
            </CardTitle>
            <Badge variant="outline" className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
              {mockWorkflowNotifications.length} updates
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="max-h-48">
            <div className="space-y-2">
              {mockWorkflowNotifications.map((notification) => (
                <div key={notification.id} className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border border-amber-100 dark:border-amber-900/30">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "p-2 rounded-lg",
                      notification.priority === 'HIGH' && "bg-red-100 dark:bg-red-900/20",
                      notification.priority === 'MEDIUM' && "bg-amber-100 dark:bg-amber-900/20",
                      notification.priority === 'LOW' && "bg-green-100 dark:bg-green-900/20"
                    )}>
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{notification.message}</p>
                      <p className="text-xs text-gray-500">From: {notification.from} • {notification.time}</p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline">View</Button>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Today&apos;s Collections</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(mockCollectionsExecutive.todayCollected)}</p>
                <Progress value={todayCollectionRate} className="mt-2 h-1.5" />
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Follow-ups Done</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockCallHistory.length}</p>
                <p className="text-xs text-gray-500 mt-1">{todayFollowUps} pending today</p>
              </div>
              <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                <PhoneCall className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Accounts Resolved</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{resolvedToday}</p>
                <p className="text-xs text-gray-500 mt-1">This week</p>
              </div>
              <div className="p-3 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                <CheckCircle className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Promises to Pay</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{promisesKept}/{totalPromises}</p>
                <p className="text-xs text-gray-500 mt-1">kept this month</p>
              </div>
              <div className="p-3 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
                <Handshake className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="accounts">My Accounts</TabsTrigger>
          <TabsTrigger value="follow-ups">Follow-ups</TabsTrigger>
          <TabsTrigger value="calls">Calls</TabsTrigger>
          <TabsTrigger value="escalations">Escalations</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Critical Accounts */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                    Critical Accounts
                  </CardTitle>
                  <CardDescription>Accounts overdue by 30+ days</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('accounts')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockOverdueAccounts.filter(a => a.status === 'CRITICAL').map((account) => (
                  <div key={account.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100 dark:border-red-900/30">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9 bg-red-100 dark:bg-red-900/30">
                        <AvatarFallback className="text-red-700 dark:text-red-400">
                          {account.customer.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{account.customer}</p>
                        <p className="text-xs text-gray-500">{account.project} • {account.overdueDays} days overdue</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <p className="font-bold text-red-600">{formatCurrency(account.outstanding)}</p>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => setLogCallOpen(true)}>
                        <Phone className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => { setSelectedAccount(account); setEscalateOpen(true); }}>
                        <ArrowUpRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Today's Follow-ups */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Clock className="h-5 w-5 text-blue-600" />
                    Today&apos;s Follow-ups
                  </CardTitle>
                  <CardDescription>Scheduled activities for today</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('follow-ups')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockFollowUps.filter(f => f.status === 'PENDING').slice(0, 4).map((followUp) => (
                  <div key={followUp.id} className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/10 rounded-lg border border-blue-100 dark:border-blue-900/30">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "p-2 rounded-lg",
                        followUp.type === 'CALL' && "bg-green-100 dark:bg-green-900/20",
                        followUp.type === 'VISIT' && "bg-purple-100 dark:bg-purple-900/20",
                        followUp.type === 'PAYMENT_CHECK' && "bg-amber-100 dark:bg-amber-900/20",
                        followUp.type === 'ESCALATION' && "bg-red-100 dark:bg-red-900/20"
                      )}>
                        {followUp.type === 'CALL' && <Phone className="h-4 w-4 text-green-600" />}
                        {followUp.type === 'VISIT' && <Users className="h-4 w-4 text-purple-600" />}
                        {followUp.type === 'PAYMENT_CHECK' && <DollarSign className="h-4 w-4 text-amber-600" />}
                        {followUp.type === 'ESCALATION' && <ArrowUpRight className="h-4 w-4 text-red-600" />}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{followUp.customer}</p>
                        <p className="text-xs text-gray-500">{followUp.purpose}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getPriorityColor(followUp.priority)}>{followUp.priority}</Badge>
                      <span className="text-xs text-gray-500">{followUp.scheduledFor.split(' ')[1]}</span>
                      <Button size="sm">Start</Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Recent Calls */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <PhoneCall className="h-5 w-5 text-green-600" />
                    Recent Calls
                  </CardTitle>
                  <CardDescription>Call history for today</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('calls')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockCallHistory.slice(0, 3).map((call) => (
                  <div key={call.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>{call.customer.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{call.customer}</p>
                        <p className="text-xs text-gray-500">{call.duration} mins • {formatDateTime(call.date)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getOutcomeColor(call.outcome)}>{call.outcome.replace('_', ' ')}</Badge>
                      <Button size="sm" variant="ghost" onClick={() => { setSelectedCall(call); setCallDetailOpen(true); }}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Promise to Pay Status */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Handshake className="h-5 w-5 text-amber-600" />
                    Promise to Pay Status
                  </CardTitle>
                  <CardDescription>Track payment commitments</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setPromiseOpen(true)}>
                  <Plus className="h-4 w-4 mr-1" /> New Promise
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockPromises.filter(p => p.status === 'PENDING').slice(0, 3).map((promise) => (
                  <div key={promise.id} className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/10 rounded-lg border border-amber-100 dark:border-amber-900/30">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
                        <IndianRupee className="h-4 w-4 text-amber-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{promise.customer}</p>
                        <p className="text-xs text-gray-500">Due: {formatDate(promise.promisedDate)}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-gray-900 dark:text-white">{formatCurrency(promise.amount)}</p>
                      <Badge className={getStatusColor(promise.status)}>{promise.status}</Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Button className="h-auto py-4 flex-col" onClick={() => setLogCallOpen(true)}>
                  <PhoneCall className="h-5 w-5 mb-2" />
                  <span className="text-sm">Log Call</span>
                </Button>
                <Button variant="outline" className="h-auto py-4 flex-col" onClick={() => setPromiseOpen(true)}>
                  <Handshake className="h-5 w-5 mb-2" />
                  <span className="text-sm">Record Promise</span>
                </Button>
                <Button variant="outline" className="h-auto py-4 flex-col" onClick={() => setEscalateOpen(true)}>
                  <ArrowUpRight className="h-5 w-5 mb-2" />
                  <span className="text-sm">Request Escalation</span>
                </Button>
                <Button variant="outline" className="h-auto py-4 flex-col">
                  <FileText className="h-5 w-5 mb-2" />
                  <span className="text-sm">Send Reminder</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* My Accounts Tab */}
        <TabsContent value="accounts" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Overdue Accounts Assigned to Me</CardTitle>
                <CardDescription>Manage and track collection efforts</CardDescription>
              </div>
              <div className="flex gap-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="follow_up">Follow-up</SelectItem>
                  </SelectContent>
                </Select>
                <Input placeholder="Search accounts..." className="w-48" />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="max-h-96">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>Customer</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Outstanding</TableHead>
                      <TableHead>Days Overdue</TableHead>
                      <TableHead>Last Contact</TableHead>
                      <TableHead>Next Action</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockOverdueAccounts.map((account) => (
                      <TableRow key={account.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback>{account.customer.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-gray-900 dark:text-white">{account.customer}</p>
                              <p className="text-xs text-gray-500">{account.phone}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{account.project}</TableCell>
                        <TableCell className="font-bold text-red-600">{formatCurrency(account.outstanding)}</TableCell>
                        <TableCell>
                          <span className={cn("font-medium", account.overdueDays > 30 && "text-red-600")}>
                            {account.overdueDays} days
                          </span>
                        </TableCell>
                        <TableCell>{formatDate(account.lastContact)}</TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-600">{account.nextAction}</span>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(account.status)}>{account.status.replace('_', ' ')}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => setLogCallOpen(true)}>
                              <Phone className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setPromiseOpen(true)}>
                              <Handshake className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => { setSelectedAccount(account); setAccountDetailOpen(true); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => { setSelectedAccount(account); setEscalateOpen(true); }}>
                              <ArrowUpRight className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Follow-ups Tab */}
        <TabsContent value="follow-ups" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Scheduled Follow-ups</CardTitle>
                <CardDescription>Manage your follow-up activities</CardDescription>
              </div>
              <Button>
                <Plus className="h-4 w-4 mr-2" /> Schedule Follow-up
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Customer</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Scheduled For</TableHead>
                    <TableHead>Purpose</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockFollowUps.map((followUp) => (
                    <TableRow key={followUp.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{followUp.customer}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{followUp.type.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>{followUp.scheduledFor}</TableCell>
                      <TableCell className="text-gray-600">{followUp.purpose}</TableCell>
                      <TableCell>
                        <Badge className={getPriorityColor(followUp.priority)}>{followUp.priority}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(followUp.status)}>{followUp.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => setLogCallOpen(true)}>Start</Button>
                          <Button size="sm" variant="outline">Reschedule</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Calls Tab */}
        <TabsContent value="calls" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Call History</CardTitle>
                <CardDescription>All logged calls and interactions</CardDescription>
              </div>
              <Button onClick={() => setLogCallOpen(true)}>
                <PhoneCall className="h-4 w-4 mr-2" /> Log Call
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Customer</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Outcome</TableHead>
                    <TableHead>Next Follow-up</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockCallHistory.map((call) => (
                    <TableRow key={call.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{call.customer}</TableCell>
                      <TableCell className="text-gray-500">{call.phone}</TableCell>
                      <TableCell>{formatDateTime(call.date)}</TableCell>
                      <TableCell>{call.duration} mins</TableCell>
                      <TableCell>
                        <Badge className={getOutcomeColor(call.outcome)}>{call.outcome.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>{formatDate(call.nextFollowUp)}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => { setSelectedCall(call); setCallDetailOpen(true); }}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setLogCallOpen(true)}>
                            <Phone className="h-4 w-4" />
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

        {/* Escalations Tab */}
        <TabsContent value="escalations" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Pending Escalations</p>
                    <p className="text-2xl font-bold text-amber-600">{mockEscalations.filter(e => e.status === 'PENDING').length}</p>
                  </div>
                  <Timer className="h-5 w-5 text-amber-600" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Under Review</p>
                    <p className="text-2xl font-bold text-blue-600">{mockEscalations.filter(e => e.status === 'UNDER_REVIEW').length}</p>
                  </div>
                  <Eye className="h-5 w-5 text-blue-600" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Approved</p>
                    <p className="text-2xl font-bold text-green-600">{mockEscalations.filter(e => e.status === 'APPROVED').length}</p>
                  </div>
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Escalation Requests</CardTitle>
                <CardDescription>Track escalated accounts</CardDescription>
              </div>
              <Button onClick={() => setEscalateOpen(true)}>
                <ArrowUpRight className="h-4 w-4 mr-2" /> New Escalation
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Customer</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Overdue Days</TableHead>
                    <TableHead>Escalated To</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockEscalations.map((escalation) => (
                    <TableRow key={escalation.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{escalation.customer}</TableCell>
                      <TableCell className="font-bold text-red-600">{formatCurrency(escalation.amount)}</TableCell>
                      <TableCell>{escalation.overdueDays} days</TableCell>
                      <TableCell>
                        <Badge variant="outline">{escalation.escalatedTo}</Badge>
                      </TableCell>
                      <TableCell className="text-gray-600">{escalation.reason}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(escalation.status)}>{escalation.status.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>{formatDate(escalation.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Log Call Dialog */}
      <Dialog open={logCallOpen} onOpenChange={setLogCallOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PhoneCall className="h-5 w-5" /> Log Call
            </DialogTitle>
            <DialogDescription>Record call details and outcome</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Customer</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
                  <SelectContent>
                    {mockOverdueAccounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>{acc.customer}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input placeholder="+91 98765 43210" disabled />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Duration (minutes)</Label>
                <Input type="number" placeholder="15" />
              </div>
              <div className="space-y-2">
                <Label>Call Outcome</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select outcome" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PROMISE">Promise to Pay</SelectItem>
                    <SelectItem value="PARTIAL">Partial Payment</SelectItem>
                    <SelectItem value="DISPUTE">Dispute</SelectItem>
                    <SelectItem value="NO_ANSWER">No Answer</SelectItem>
                    <SelectItem value="BUSY">Busy</SelectItem>
                    <SelectItem value="WRONG_NUMBER">Wrong Number</SelectItem>
                    <SelectItem value="DISCONNECTED">Disconnected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Call Notes</Label>
              <Textarea placeholder="Document the conversation, payment commitment, customer concerns..." rows={4} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Next Follow-up Date</Label>
                <Input type="date" />
              </div>
              <div className="space-y-2">
                <Label>Follow-up Type</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CALL">Phone Call</SelectItem>
                    <SelectItem value="VISIT">Site Visit</SelectItem>
                    <SelectItem value="EMAIL">Email</SelectItem>
                    <SelectItem value="PAYMENT_CHECK">Payment Check</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLogCallOpen(false)}>Cancel</Button>
            <Button onClick={() => setLogCallOpen(false)}>
              <CheckCircle className="h-4 w-4 mr-2" /> Save Call Log
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Escalation Request Dialog */}
      <Dialog open={escalateOpen} onOpenChange={setEscalateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowUpRight className="h-5 w-5" /> Request Escalation
            </DialogTitle>
            <DialogDescription>Escalate account to Finance Manager or Legal</DialogDescription>
          </DialogHeader>
          {selectedAccount && (
            <div className="p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100 dark:border-red-900/30 mb-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAccount.customer}</p>
                  <p className="text-sm text-gray-500">{selectedAccount.project}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-red-600">{formatCurrency(selectedAccount.outstanding)}</p>
                  <p className="text-xs text-red-600">{selectedAccount.overdueDays} days overdue</p>
                </div>
              </div>
            </div>
          )}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Escalate To</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select escalation level" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="finance_manager">Finance Manager</SelectItem>
                  <SelectItem value="legal">Legal Team</SelectItem>
                  <SelectItem value="director">Managing Director</SelectItem>
                  <SelectItem value="external">External Collection Agency</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Escalation Reason</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select reason" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="non_responsive">Customer Non-Responsive</SelectItem>
                  <SelectItem value="broken_promises">Multiple Broken Promises</SelectItem>
                  <SelectItem value="dispute">Payment Dispute</SelectItem>
                  <SelectItem value="financial hardship">Financial Hardship</SelectItem>
                  <SelectItem value="uncooperative">Uncooperative Customer</SelectItem>
                  <SelectItem value="legal_action">Legal Action Required</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Detailed Notes</Label>
              <Textarea placeholder="Provide context, collection attempts made, customer responses..." rows={4} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Collection Attempts</Label>
                <Input type="number" placeholder="5" />
              </div>
              <div className="space-y-2">
                <Label>Days Since Last Contact</Label>
                <Input type="number" placeholder="7" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setEscalateOpen(false); setSelectedAccount(null); }}>Cancel</Button>
            <Button onClick={() => { setEscalateOpen(false); setSelectedAccount(null); }}>
              <ArrowUpRight className="h-4 w-4 mr-2" /> Submit Escalation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Promise to Pay Dialog */}
      <Dialog open={promiseOpen} onOpenChange={setPromiseOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Handshake className="h-5 w-5" /> Record Promise to Pay
            </DialogTitle>
            <DialogDescription>Document customer payment commitment</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Customer</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
                  <SelectContent>
                    {mockOverdueAccounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>{acc.customer}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Outstanding Amount</Label>
                <Input placeholder="₹0" disabled />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Promised Amount</Label>
                <Input type="number" placeholder="Enter amount" />
              </div>
              <div className="space-y-2">
                <Label>Payment Date</Label>
                <Input type="date" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Payment Mode</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select mode" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NEFT">NEFT/RTGS</SelectItem>
                    <SelectItem value="CHEQUE">Cheque</SelectItem>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="CARD">Card Payment</SelectItem>
                    <SelectItem value="UPI">UPI</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Partial Payment?</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FULL">Full Payment</SelectItem>
                    <SelectItem value="PARTIAL">Partial Payment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea placeholder="Customer confirmation details, reference numbers..." rows={3} />
            </div>
            <div className="space-y-2">
              <Label>Follow-up Reminder</Label>
              <Input type="datetime-local" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPromiseOpen(false)}>Cancel</Button>
            <Button onClick={() => setPromiseOpen(false)}>
              <CheckCircle className="h-4 w-4 mr-2" /> Save Promise
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Account Detail Dialog */}
      <Dialog open={accountDetailOpen} onOpenChange={setAccountDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Account Details</DialogTitle>
            <DialogDescription>{selectedAccount?.id}</DialogDescription>
          </DialogHeader>
          {selectedAccount && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Customer</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAccount.customer}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAccount.phone}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Project</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAccount.project}</p>
                </div>
                <div className="p-3 bg-red-50 dark:bg-red-900/10 rounded-lg">
                  <p className="text-xs text-gray-500">Outstanding</p>
                  <p className="font-bold text-red-600">{formatCurrency(selectedAccount.outstanding)}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Overdue Days</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAccount.overdueDays} days</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Last Contact</p>
                  <p className="font-medium text-gray-900 dark:text-white">{formatDate(selectedAccount.lastContact)}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Last Payment</p>
                  <p className="font-medium text-gray-900 dark:text-white">{formatDate(selectedAccount.lastPayment)}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Status</p>
                  <Badge className={getStatusColor(selectedAccount.status)}>{selectedAccount.status.replace('_', ' ')}</Badge>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Next Action</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAccount.nextAction}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Promises Kept</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAccount.promisesKept}/{selectedAccount.totalPromises}</p>
                </div>
              </div>
              <div className="flex gap-2 pt-4 border-t">
                <Button onClick={() => setLogCallOpen(true)}>
                  <Phone className="h-4 w-4 mr-2" /> Log Call
                </Button>
                <Button variant="outline" onClick={() => setPromiseOpen(true)}>
                  <Handshake className="h-4 w-4 mr-2" /> Record Promise
                </Button>
                <Button variant="outline" onClick={() => setEscalateOpen(true)}>
                  <ArrowUpRight className="h-4 w-4 mr-2" /> Escalate
                </Button>
                <Button variant="outline">
                  <Mail className="h-4 w-4 mr-2" /> Send Email
                </Button>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAccountDetailOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Call Detail Dialog */}
      <Dialog open={callDetailOpen} onOpenChange={setCallDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Call Details</DialogTitle>
            <DialogDescription>{selectedCall?.id}</DialogDescription>
          </DialogHeader>
          {selectedCall && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Customer</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedCall.customer}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedCall.phone}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Date & Time</p>
                  <p className="font-medium text-gray-900 dark:text-white">{formatDateTime(selectedCall.date)}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Duration</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedCall.duration} minutes</p>
                </div>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <p className="text-xs text-gray-500">Outcome</p>
                <Badge className={getOutcomeColor(selectedCall.outcome)}>{selectedCall.outcome.replace('_', ' ')}</Badge>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <p className="text-xs text-gray-500">Notes</p>
                <p className="text-sm text-gray-900 dark:text-white">{selectedCall.notes}</p>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <p className="text-xs text-gray-500">Next Follow-up</p>
                <p className="font-medium text-gray-900 dark:text-white">{formatDate(selectedCall.nextFollowUp)}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCallDetailOpen(false)}>Close</Button>
            <Button onClick={() => { setCallDetailOpen(false); setLogCallOpen(true); }}>
              <Phone className="h-4 w-4 mr-2" /> Log New Call
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default CollectionsExecutivePortal;
