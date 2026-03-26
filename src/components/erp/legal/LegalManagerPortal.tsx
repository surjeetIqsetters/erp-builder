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
  FileText, Scale, AlertTriangle, CheckCircle, Clock, Users,
  Bell, Eye, Edit, Plus, Calendar, ArrowUpRight, Send, Mail,
  Building2, Shield, FileSignature, AlertCircle, CheckCircle2,
  XCircle, RefreshCw, Download, Upload, MessageSquare, Phone,
  Gavel, FileCheck, FileWarning, ClipboardList, Search, Loader2
} from 'lucide-react';
import { useAgreements, useKYCTasks } from '@/hooks/use-erp-api';

const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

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
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

// Mock data for Legal Manager
const mockLegalManager = {
  id: 'LM-001',
  name: 'Vikram Singh',
  email: 'vikram.singh@realestateserp.com',
  department: 'Legal',
  teamSize: 4,
  phone: '+91-9876543210',
};

const mockTeamMembers = [
  { id: 'LE-001', name: 'Priya Sharma', role: 'Legal Executive', agreements: 12, kyc: 8, status: 'ACTIVE' },
  { id: 'LE-002', name: 'Rahul Verma', role: 'Legal Executive', agreements: 10, kyc: 6, status: 'ACTIVE' },
  { id: 'LE-003', name: 'Anita Desai', role: 'Compliance Officer', agreements: 5, kyc: 15, status: 'ACTIVE' },
  { id: 'LE-004', name: 'Kiran Patel', role: 'Legal Assistant', agreements: 8, kyc: 4, status: 'ON_LEAVE' },
];

// Workflow notifications from other teams
const mockWorkflowNotifications = [
  { id: 'WF-001', from: 'Sales Team', message: 'New agreement request for Prestige Lakeside booking', type: 'AGREEMENT', time: '10 min ago', priority: 'HIGH' },
  { id: 'WF-002', from: 'Finance Manager', message: 'Escalated account: Customer Vikram Desai - 45 days overdue', type: 'ESCALATION', time: '30 min ago', priority: 'CRITICAL' },
  { id: 'WF-003', from: 'Compliance Officer', message: 'RERA quarterly filing due in 5 days', type: 'COMPLIANCE', time: '1 hour ago', priority: 'HIGH' },
  { id: 'WF-004', from: 'Sales Team', message: 'Agreement modification request for Brigade Gateway', type: 'AGREEMENT', time: '2 hours ago', priority: 'MEDIUM' },
  { id: 'WF-005', from: 'Finance Manager', message: 'Legal action required: Kavitha Rao account - 60 days overdue', type: 'ESCALATION', time: '3 hours ago', priority: 'CRITICAL' },
];

// Agreements data
const mockAgreements = [
  { id: 'AGR-001', customer: 'Amit Mehta', project: 'Prestige Lakeside', unit: 'A-1204', type: 'Sale Deed', status: 'DRAFT', assignedTo: 'Priya Sharma', deadline: '2024-03-15', daysLeft: 5 },
  { id: 'AGR-002', customer: 'Sneha Patel', project: 'Brigade Gateway', unit: 'B-803', type: 'Agreement to Sell', status: 'KYC_PENDING', assignedTo: 'Rahul Verma', deadline: '2024-03-12', daysLeft: 2 },
  { id: 'AGR-003', customer: 'Vikram Desai', project: 'Urban Heights', unit: 'C-1502', type: 'Sale Deed', status: 'EXECUTION_PENDING', assignedTo: 'Priya Sharma', deadline: '2024-03-10', daysLeft: 0 },
  { id: 'AGR-004', customer: 'Meena Kumari', project: 'Prestige Lakeside', unit: 'A-901', type: 'Agreement to Sell', status: 'DRAFT', assignedTo: 'Kiran Patel', deadline: '2024-03-18', daysLeft: 8 },
  { id: 'AGR-005', customer: 'Suresh Babu', project: 'Brigade Gateway', unit: 'B-1102', type: 'Sale Deed', status: 'COMPLETED', assignedTo: 'Anita Desai', deadline: '2024-03-08', daysLeft: -2 },
  { id: 'AGR-006', customer: 'Kavitha Rao', project: 'Urban Heights', unit: 'C-605', type: 'Agreement to Sell', status: 'REGISTERED', assignedTo: 'Rahul Verma', deadline: '2024-03-05', daysLeft: -5 },
];

// KYC verification queue
const mockKYCQueue = [
  { id: 'KYC-001', customer: 'Amit Mehta', project: 'Prestige Lakeside', documents: { aadhaar: 'VERIFIED', pan: 'VERIFIED', address: 'PENDING', income: 'VERIFIED' }, overallStatus: 'IN_PROGRESS', submittedDate: '2024-03-01', assignedTo: 'Anita Desai' },
  { id: 'KYC-002', customer: 'Sneha Patel', project: 'Brigade Gateway', documents: { aadhaar: 'PENDING', pan: 'PENDING', address: 'PENDING', income: 'NOT_SUBMITTED' }, overallStatus: 'PENDING', submittedDate: '2024-03-05', assignedTo: 'Anita Desai' },
  { id: 'KYC-003', customer: 'Vikram Desai', project: 'Urban Heights', documents: { aadhaar: 'VERIFIED', pan: 'VERIFIED', address: 'VERIFIED', income: 'VERIFIED' }, overallStatus: 'COMPLETED', submittedDate: '2024-02-28', assignedTo: 'Priya Sharma' },
  { id: 'KYC-004', customer: 'Meena Kumari', project: 'Prestige Lakeside', documents: { aadhaar: 'VERIFIED', pan: 'REJECTED', address: 'PENDING', income: 'VERIFIED' }, overallStatus: 'REJECTED', submittedDate: '2024-03-03', assignedTo: 'Rahul Verma' },
  { id: 'KYC-005', customer: 'Rajesh Gupta', project: 'Urban Heights', documents: { aadhaar: 'PENDING', pan: 'VERIFIED', address: 'PENDING', income: 'NOT_SUBMITTED' }, overallStatus: 'PENDING', submittedDate: '2024-03-07', assignedTo: 'Anita Desai' },
];

// Compliance tracker
const mockComplianceItems = [
  { id: 'COMP-001', project: 'Prestige Lakeside', type: 'RERA Registration', status: 'COMPLIANT', dueDate: '2024-03-31', lastFiling: '2024-01-15', nextFiling: '2024-04-15', officer: 'Anita Desai' },
  { id: 'COMP-002', project: 'Brigade Gateway', type: 'RERA Quarterly Update', status: 'DUE_SOON', dueDate: '2024-03-15', lastFiling: '2023-12-20', nextFiling: '2024-03-15', officer: 'Anita Desai' },
  { id: 'COMP-003', project: 'Urban Heights', type: 'RERA Extension', status: 'PENDING_APPROVAL', dueDate: '2024-03-20', lastFiling: '2024-02-01', nextFiling: '2024-03-20', officer: 'Priya Sharma' },
  { id: 'COMP-004', project: 'Prestige Lakeside', type: 'Quarterly Progress Report', status: 'OVERDUE', dueDate: '2024-03-01', lastFiling: '2023-12-15', nextFiling: '2024-03-01', officer: 'Anita Desai' },
  { id: 'COMP-005', project: 'Brigade Gateway', type: 'RERA Registration', status: 'COMPLIANT', dueDate: '2024-06-30', lastFiling: '2024-01-20', nextFiling: '2024-07-20', officer: 'Anita Desai' },
];

// Disputes management
const mockDisputes = [
  { id: 'DIS-001', customer: 'Vikram Desai', project: 'Urban Heights', type: 'Payment Dispute', status: 'ESCALATED_L2', amount: 2500000, escalationLevel: 2, filedDate: '2024-02-01', assignedTo: 'Priya Sharma', nextHearing: '2024-03-20' },
  { id: 'DIS-002', customer: 'Kavitha Rao', project: 'Urban Heights', type: 'Possession Delay', status: 'ESCALATED_L3', amount: 3500000, escalationLevel: 3, filedDate: '2024-01-15', assignedTo: 'Rahul Verma', nextHearing: '2024-03-18' },
  { id: 'DIS-003', customer: 'Suresh Babu', project: 'Brigade Gateway', type: 'Quality Issue', status: 'IN_REVIEW', amount: 500000, escalationLevel: 1, filedDate: '2024-02-20', assignedTo: 'Kiran Patel', nextHearing: '2024-03-25' },
  { id: 'DIS-004', customer: 'Meena Kumari', project: 'Prestige Lakeside', type: 'Amenity Dispute', status: 'RESOLVED', amount: 200000, escalationLevel: 0, filedDate: '2024-01-10', assignedTo: 'Priya Sharma', nextHearing: null },
  { id: 'DIS-005', customer: 'Rajesh Gupta', project: 'Urban Heights', type: 'Refund Claim', status: 'ESCALATED_L1', amount: 800000, escalationLevel: 1, filedDate: '2024-02-28', assignedTo: 'Anita Desai', nextHearing: '2024-03-22' },
];

// Legal notices
const mockNotices = [
  { id: 'NOT-001', customer: 'Vikram Desai', type: 'Payment Demand', status: 'SENT', sentDate: '2024-02-15', responseDate: null, followUpRequired: true, project: 'Urban Heights' },
  { id: 'NOT-002', customer: 'Kavitha Rao', type: 'Legal Notice - Default', status: 'RESPONDED', sentDate: '2024-02-01', responseDate: '2024-02-20', followUpRequired: true, project: 'Urban Heights' },
  { id: 'NOT-003', customer: 'Meena Kumari', type: 'Possession Notice', status: 'DRAFT', sentDate: null, responseDate: null, followUpRequired: false, project: 'Prestige Lakeside' },
  { id: 'NOT-004', customer: 'Amit Contractor', type: 'Contract Breach', status: 'SENT', sentDate: '2024-03-01', responseDate: null, followUpRequired: true, project: 'Brigade Gateway' },
];

export function LegalManagerPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [agreementDialogOpen, setAgreementDialogOpen] = useState(false);
  const [kycDialogOpen, setKycDialogOpen] = useState(false);
  const [disputeDialogOpen, setDisputeDialogOpen] = useState(false);
  const [noticeDialogOpen, setNoticeDialogOpen] = useState(false);
  const [selectedAgreement, setSelectedAgreement] = useState<typeof mockAgreements[0] | null>(null);
  const [selectedKYC, setSelectedKYC] = useState<typeof mockKYCQueue[0] | null>(null);
  const [selectedDispute, setSelectedDispute] = useState<typeof mockDisputes[0] | null>(null);
  const [selectedNotice, setSelectedNotice] = useState<typeof mockNotices[0] | null>(null);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from APIs
  const { data: agreementsData, isLoading: agreementsLoading } = useAgreements({ limit: 50 });
  const { data: kycData, isLoading: kycLoading } = useKYCTasks({ limit: 50 });

  const isLoading = agreementsLoading || kycLoading;

  // Use real data when available
  const agreements = useRealData && agreementsData?.agreements ? agreementsData.agreements : mockAgreements;
  const kycTasks = useRealData && kycData?.tasks ? kycData.tasks : mockKYCQueue;

  // Enable real data when APIs have loaded
  React.useEffect(() => {
    if (agreementsData || kycData) {
      setUseRealData(true);
    }
  }, [agreementsData, kycData]);

  // Calculate stats
  const agreementsPending = agreements.filter((a: { status: string }) => !['COMPLETED', 'REGISTERED'].includes(a.status)).length;
  const kycPending = kycTasks.filter((k: { overallStatus?: string; status?: string }) => 
    k.overallStatus === 'PENDING' || k.overallStatus === 'IN_PROGRESS' || k.status === 'PENDING'
  ).length;
  const activeDisputes = mockDisputes.filter(d => d.status !== 'RESOLVED').length;
  const compliantItems = mockComplianceItems.filter(c => c.status === 'COMPLIANT').length;
  const reraComplianceScore = Math.round((compliantItems / mockComplianceItems.length) * 100);

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  const getAgreementStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'bg-gray-100 text-gray-700 border-gray-200';
      case 'KYC_PENDING': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'EXECUTION_PENDING': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'COMPLETED': return 'bg-green-100 text-green-700 border-green-200';
      case 'REGISTERED': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getKYCStatusColor = (status: string) => {
    switch (status) {
      case 'VERIFIED': return 'bg-green-100 text-green-700';
      case 'PENDING': return 'bg-amber-100 text-amber-700';
      case 'REJECTED': return 'bg-red-100 text-red-700';
      case 'NOT_SUBMITTED': return 'bg-gray-100 text-gray-700';
      case 'COMPLETED': return 'bg-emerald-100 text-emerald-700';
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getComplianceStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLIANT': return 'bg-green-100 text-green-700';
      case 'DUE_SOON': return 'bg-amber-100 text-amber-700';
      case 'OVERDUE': return 'bg-red-100 text-red-700';
      case 'PENDING_APPROVAL': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getDisputeStatusColor = (status: string) => {
    switch (status) {
      case 'IN_REVIEW': return 'bg-blue-100 text-blue-700';
      case 'ESCALATED_L1': return 'bg-amber-100 text-amber-700';
      case 'ESCALATED_L2': return 'bg-orange-100 text-orange-700';
      case 'ESCALATED_L3': return 'bg-red-100 text-red-700';
      case 'RESOLVED': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getNoticeStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'bg-gray-100 text-gray-700';
      case 'SENT': return 'bg-blue-100 text-blue-700';
      case 'RESPONDED': return 'bg-amber-100 text-amber-700';
      case 'CLOSED': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'CRITICAL': return 'bg-red-500';
      case 'HIGH': return 'bg-orange-500';
      case 'MEDIUM': return 'bg-amber-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="space-y-6">
      {/* Legal Manager Header */}
      <Card className="bg-gradient-to-r from-purple-600 to-purple-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  {mockLegalManager.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{mockLegalManager.name}</h2>
                <div className="flex items-center gap-2 text-purple-100 text-sm">
                  <Scale className="h-4 w-4" />
                  <span>Legal Manager</span>
                  <span>•</span>
                  <span>Team of {mockLegalManager.teamSize}</span>
                </div>
                <p className="text-sm text-purple-200">{mockLegalManager.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-sm text-purple-100">RERA Compliance</p>
                <p className="text-2xl font-bold">{reraComplianceScore}%</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-purple-100">Active Disputes</p>
                <p className="text-2xl font-bold text-red-200">{activeDisputes}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Workflow Notifications from Other Teams */}
      <Card className="border-amber-200 bg-amber-50 dark:bg-amber-900/10">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Bell className="h-5 w-5 text-amber-600" />
              Workflow Updates from Collaborating Teams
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
                  <div className={cn("w-2 h-2 rounded-full", getPriorityColor(notification.priority))} />
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs bg-purple-100 text-purple-700">
                      {notification.from.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{notification.message}</p>
                    <p className="text-xs text-gray-500">From: {notification.from} • {notification.time}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={cn(
                    notification.type === 'AGREEMENT' && "border-blue-200 text-blue-700",
                    notification.type === 'ESCALATION' && "border-red-200 text-red-700",
                    notification.type === 'COMPLIANCE' && "border-amber-200 text-amber-700"
                  )}>
                    {notification.type}
                  </Badge>
                  <Button size="sm" variant="outline">Review</Button>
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
                <p className="text-sm text-gray-500">Agreements Pending</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{agreementsPending}</p>
              </div>
              <FileText className="h-8 w-8 text-purple-600" />
            </div>
            <Progress value={(agreementsPending / mockAgreements.length) * 100} className="mt-2 h-1.5" />
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">KYC Pending</p>
                <p className="text-2xl font-bold text-amber-600">{kycPending}</p>
              </div>
              <Shield className="h-8 w-8 text-amber-600" />
            </div>
            <Progress value={(kycPending / mockKYCQueue.length) * 100} className="mt-2 h-1.5 bg-amber-100 [&>div]:bg-amber-500" />
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Active Disputes</p>
                <p className="text-2xl font-bold text-red-600">{activeDisputes}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-600" />
            </div>
            <Progress value={(activeDisputes / mockDisputes.length) * 100} className="mt-2 h-1.5 bg-red-100 [&>div]:bg-red-500" />
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">RERA Compliance Score</p>
                <p className="text-2xl font-bold text-green-600">{reraComplianceScore}%</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <Progress value={reraComplianceScore} className="mt-2 h-1.5 bg-green-100 [&>div]:bg-green-500" />
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard" className="flex items-center gap-2">
            <Scale className="h-4 w-4" /> Dashboard
          </TabsTrigger>
          <TabsTrigger value="agreements" className="flex items-center gap-2">
            <FileSignature className="h-4 w-4" /> Agreements
          </TabsTrigger>
          <TabsTrigger value="kyc" className="flex items-center gap-2">
            <Shield className="h-4 w-4" /> KYC
          </TabsTrigger>
          <TabsTrigger value="compliance" className="flex items-center gap-2">
            <FileCheck className="h-4 w-4" /> Compliance
          </TabsTrigger>
          <TabsTrigger value="disputes" className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" /> Disputes
          </TabsTrigger>
          <TabsTrigger value="notices" className="flex items-center gap-2">
            <Mail className="h-4 w-4" /> Notices
          </TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Urgent Agreements */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-lg">Urgent Agreements</CardTitle>
                  <CardDescription>Deadlines within 3 days</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('agreements')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockAgreements.filter(a => a.daysLeft <= 3 && a.daysLeft >= 0).map((agreement) => (
                  <div key={agreement.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{agreement.customer}</p>
                      <p className="text-xs text-gray-500">{agreement.project} • {agreement.type}</p>
                      <p className="text-xs text-gray-500">Assigned: {agreement.assignedTo}</p>
                    </div>
                    <div className="text-right">
                      <Badge className={cn(agreement.daysLeft === 0 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700")}>
                        {agreement.daysLeft === 0 ? 'Due Today' : `${agreement.daysLeft} days`}
                      </Badge>
                      <Button size="sm" variant="outline" className="mt-2" onClick={() => { setSelectedAgreement(agreement); setAgreementDialogOpen(true); }}>
                        View
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Active Disputes Summary */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-lg">Active Disputes</CardTitle>
                  <CardDescription>Requires immediate attention</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('disputes')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockDisputes.filter(d => d.status !== 'RESOLVED').slice(0, 3).map((dispute) => (
                  <div key={dispute.id} className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-900/10 rounded-lg border border-orange-100">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{dispute.customer}</p>
                      <p className="text-xs text-gray-500">{dispute.type} • Level {dispute.escalationLevel}</p>
                      <p className="text-xs text-gray-500">Next: {dispute.nextHearing ? formatDate(dispute.nextHearing) : 'Not scheduled'}</p>
                    </div>
                    <div className="text-right">
                      <Badge className={getDisputeStatusColor(dispute.status)}>{dispute.status}</Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* KYC Pending Review */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-lg">KYC Pending Review</CardTitle>
                  <CardDescription>Documents awaiting verification</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('kyc')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockKYCQueue.filter(k => k.overallStatus === 'PENDING' || k.overallStatus === 'IN_PROGRESS').slice(0, 3).map((kyc) => (
                  <div key={kyc.id} className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/10 rounded-lg border border-amber-100">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{kyc.customer}</p>
                      <p className="text-xs text-gray-500">{kyc.project}</p>
                      <p className="text-xs text-gray-500">Assigned: {kyc.assignedTo}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getKYCStatusColor(kyc.overallStatus)}>{kyc.overallStatus}</Badge>
                      <Button size="sm" variant="outline" onClick={() => { setSelectedKYC(kyc); setKycDialogOpen(true); }}>
                        Review
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Compliance Alerts */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-lg">Compliance Alerts</CardTitle>
                  <CardDescription>RERA and regulatory filings</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('compliance')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockComplianceItems.filter(c => c.status !== 'COMPLIANT').map((comp) => (
                  <div key={comp.id} className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/10 rounded-lg border border-blue-100">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{comp.project}</p>
                      <p className="text-xs text-gray-500">{comp.type}</p>
                      <p className="text-xs text-gray-500">Due: {formatDate(comp.dueDate)}</p>
                    </div>
                    <Badge className={getComplianceStatusColor(comp.status)}>{comp.status}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Team Performance */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Team Performance</CardTitle>
              <CardDescription>Current workload distribution</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Agreements</TableHead>
                    <TableHead>KYC Reviews</TableHead>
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
                      <TableCell>{member.agreements}</TableCell>
                      <TableCell>{member.kyc}</TableCell>
                      <TableCell>
                        <Badge className={member.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}>
                          {member.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Agreements Tab */}
        <TabsContent value="agreements" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Agreement Management</CardTitle>
                <CardDescription>Track and manage property agreements</CardDescription>
              </div>
              <div className="flex gap-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="kyc_pending">KYC Pending</SelectItem>
                    <SelectItem value="execution">Execution Pending</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
                <Button>
                  <Plus className="h-4 w-4 mr-2" /> New Agreement
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Assigned To</TableHead>
                      <TableHead>Deadline</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockAgreements.map((agreement) => (
                      <TableRow key={agreement.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell className="font-medium">{agreement.id}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{agreement.customer}</p>
                            <p className="text-xs text-gray-500">{agreement.unit}</p>
                          </div>
                        </TableCell>
                        <TableCell>{agreement.project}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{agreement.type}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getAgreementStatusColor(agreement.status)}>{agreement.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="text-xs">{agreement.assignedTo.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <span>{agreement.assignedTo}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-gray-400" />
                            <span className={cn(agreement.daysLeft <= 2 && agreement.daysLeft >= 0 && "text-red-600 font-medium")}>
                              {formatDate(agreement.deadline)}
                            </span>
                            {agreement.daysLeft <= 3 && agreement.daysLeft >= 0 && (
                              <Badge className="bg-red-100 text-red-700 text-xs">{agreement.daysLeft}d left</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => { setSelectedAgreement(agreement); setAgreementDialogOpen(true); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="outline">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* KYC Tab */}
        <TabsContent value="kyc" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>KYC Verification Queue</CardTitle>
                <CardDescription>Customer document verification</CardDescription>
              </div>
              <div className="flex gap-2">
                <div className="relative">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <Input placeholder="Search customer..." className="pl-10 w-48" />
                </div>
                <Select defaultValue="all">
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Aadhaar</TableHead>
                      <TableHead>PAN</TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead>Income</TableHead>
                      <TableHead>Overall Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockKYCQueue.map((kyc) => (
                      <TableRow key={kyc.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell className="font-medium">{kyc.id}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{kyc.customer}</p>
                            <p className="text-xs text-gray-500">{kyc.assignedTo}</p>
                          </div>
                        </TableCell>
                        <TableCell>{kyc.project}</TableCell>
                        <TableCell>
                          <Badge className={getKYCStatusColor(kyc.documents.aadhaar)}>
                            {kyc.documents.aadhaar === 'VERIFIED' ? <CheckCircle className="h-3 w-3 mr-1" /> : null}
                            {kyc.documents.aadhaar}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getKYCStatusColor(kyc.documents.pan)}>
                            {kyc.documents.pan === 'VERIFIED' ? <CheckCircle className="h-3 w-3 mr-1" /> : null}
                            {kyc.documents.pan}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getKYCStatusColor(kyc.documents.address)}>
                            {kyc.documents.address}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getKYCStatusColor(kyc.documents.income)}>
                            {kyc.documents.income}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getKYCStatusColor(kyc.overallStatus)}>{kyc.overallStatus}</Badge>
                        </TableCell>
                        <TableCell>
                          <Button size="sm" variant="outline" onClick={() => { setSelectedKYC(kyc); setKycDialogOpen(true); }}>
                            <Eye className="h-4 w-4 mr-1" /> Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Compliance Tab */}
        <TabsContent value="compliance" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>RERA Compliance Tracker</CardTitle>
                <CardDescription>Regulatory filing status and deadlines</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline">
                  <RefreshCw className="h-4 w-4 mr-2" /> Sync RERA Portal
                </Button>
                <Button>
                  <Plus className="h-4 w-4 mr-2" /> Add Filing
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>Project</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Last Filing</TableHead>
                      <TableHead>Next Filing</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Officer</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockComplianceItems.map((comp) => (
                      <TableRow key={comp.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell className="font-medium">{comp.project}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{comp.type}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getComplianceStatusColor(comp.status)}>
                            {comp.status === 'COMPLIANT' && <CheckCircle className="h-3 w-3 mr-1" />}
                            {comp.status === 'OVERDUE' && <AlertCircle className="h-3 w-3 mr-1" />}
                            {comp.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatDate(comp.lastFiling)}</TableCell>
                        <TableCell>{formatDate(comp.nextFiling)}</TableCell>
                        <TableCell>
                          <span className={cn(comp.status === 'OVERDUE' && "text-red-600 font-medium")}>
                            {formatDate(comp.dueDate)}
                          </span>
                        </TableCell>
                        <TableCell>{comp.officer}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline">
                              <Eye className="h-4 w-4" />
                            </Button>
                            {comp.status !== 'COMPLIANT' && (
                              <Button size="sm">
                                <Upload className="h-4 w-4 mr-1" /> File
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Compliance Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-green-50 dark:bg-green-900/10 border-green-200">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="text-2xl font-bold text-green-700">{mockComplianceItems.filter(c => c.status === 'COMPLIANT').length}</p>
                    <p className="text-sm text-green-600">Compliant Projects</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-amber-50 dark:bg-amber-900/10 border-amber-200">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Clock className="h-8 w-8 text-amber-600" />
                  <div>
                    <p className="text-2xl font-bold text-amber-700">{mockComplianceItems.filter(c => c.status === 'DUE_SOON' || c.status === 'PENDING_APPROVAL').length}</p>
                    <p className="text-sm text-amber-600">Pending Actions</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-red-50 dark:bg-red-900/10 border-red-200">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <AlertCircle className="h-8 w-8 text-red-600" />
                  <div>
                    <p className="text-2xl font-bold text-red-700">{mockComplianceItems.filter(c => c.status === 'OVERDUE').length}</p>
                    <p className="text-sm text-red-600">Overdue Filings</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Disputes Tab */}
        <TabsContent value="disputes" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Dispute Management</CardTitle>
                <CardDescription>Track and resolve customer disputes</CardDescription>
              </div>
              <div className="flex gap-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="in_review">In Review</SelectItem>
                    <SelectItem value="escalated">Escalated</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
                <Button>
                  <Plus className="h-4 w-4 mr-2" /> New Dispute
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Escalation Level</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Next Hearing</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockDisputes.map((dispute) => (
                      <TableRow key={dispute.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell className="font-medium">{dispute.id}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{dispute.customer}</p>
                            <p className="text-xs text-gray-500">{dispute.assignedTo}</p>
                          </div>
                        </TableCell>
                        <TableCell>{dispute.project}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{dispute.type}</Badge>
                        </TableCell>
                        <TableCell className="font-medium">
                          ₹{dispute.amount.toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 3 }).map((_, idx) => (
                              <div
                                key={idx}
                                className={cn(
                                  "w-2 h-2 rounded-full",
                                  idx < dispute.escalationLevel ? "bg-red-500" : "bg-gray-200"
                                )}
                              />
                            ))}
                            <span className="ml-2 text-sm">L{dispute.escalationLevel}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={getDisputeStatusColor(dispute.status)}>{dispute.status}</Badge>
                        </TableCell>
                        <TableCell>
                          {dispute.nextHearing ? formatDate(dispute.nextHearing) : '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => { setSelectedDispute(dispute); setDisputeDialogOpen(true); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            {dispute.status !== 'RESOLVED' && (
                              <Button size="sm" variant="outline">
                                <ArrowUpRight className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notices Tab */}
        <TabsContent value="notices" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Legal Notice Management</CardTitle>
                <CardDescription>Generate and track legal notices</CardDescription>
              </div>
              <Button onClick={() => setNoticeDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" /> Generate Notice
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Sent Date</TableHead>
                      <TableHead>Response</TableHead>
                      <TableHead>Follow-up</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockNotices.map((notice) => (
                      <TableRow key={notice.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell className="font-medium">{notice.id}</TableCell>
                        <TableCell>{notice.customer}</TableCell>
                        <TableCell>{notice.project}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{notice.type}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getNoticeStatusColor(notice.status)}>{notice.status}</Badge>
                        </TableCell>
                        <TableCell>
                          {notice.sentDate ? formatDate(notice.sentDate) : '-'}
                        </TableCell>
                        <TableCell>
                          {notice.responseDate ? formatDate(notice.responseDate) : 'Awaiting'}
                        </TableCell>
                        <TableCell>
                          {notice.followUpRequired ? (
                            <Badge className="bg-amber-100 text-amber-700">Required</Badge>
                          ) : (
                            <Badge className="bg-green-100 text-green-700">Not Required</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="outline">
                              <Download className="h-4 w-4" />
                            </Button>
                            {notice.status === 'DRAFT' && (
                              <Button size="sm">
                                <Send className="h-4 w-4 mr-1" /> Send
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Agreement Detail Dialog */}
      <Dialog open={agreementDialogOpen} onOpenChange={setAgreementDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSignature className="h-5 w-5 text-purple-600" />
              Agreement Details
            </DialogTitle>
            <DialogDescription>{selectedAgreement?.id}</DialogDescription>
          </DialogHeader>
          {selectedAgreement && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Customer</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAgreement.customer}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Unit</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAgreement.unit}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Project</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAgreement.project}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Agreement Type</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAgreement.type}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Status</p>
                  <Badge className={getAgreementStatusColor(selectedAgreement.status)}>{selectedAgreement.status}</Badge>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Assigned To</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAgreement.assignedTo}</p>
                </div>
              </div>
              <div className="p-3 bg-purple-50 dark:bg-purple-900/10 rounded-lg border border-purple-100">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Deadline</span>
                  <span className={cn("font-medium", selectedAgreement.daysLeft <= 2 && "text-red-600")}>
                    {formatDate(selectedAgreement.deadline)}
                    {selectedAgreement.daysLeft >= 0 && ` (${selectedAgreement.daysLeft} days left)`}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Update Status</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select new status" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="kyc_pending">KYC Pending</SelectItem>
                    <SelectItem value="execution_pending">Execution Pending</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="registered">Registered</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea placeholder="Add notes about this agreement..." rows={3} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAgreementDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setAgreementDialogOpen(false)}>
              <CheckCircle className="h-4 w-4 mr-2" /> Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* KYC Review Dialog */}
      <Dialog open={kycDialogOpen} onOpenChange={setKycDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-amber-600" />
              KYC Verification Review
            </DialogTitle>
            <DialogDescription>{selectedKYC?.id}</DialogDescription>
          </DialogHeader>
          {selectedKYC && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Customer</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedKYC.customer}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Project</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedKYC.project}</p>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Document Status</Label>
                <div className="grid grid-cols-2 gap-3">
                  {Object.entries(selectedKYC.documents).map(([doc, status]) => (
                    <div key={doc} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <span className="capitalize text-sm">{doc}</span>
                      <div className="flex items-center gap-2">
                        <Badge className={getKYCStatusColor(status)}>{status}</Badge>
                        {status === 'PENDING' && (
                          <div className="flex gap-1">
                            <Button size="sm" variant="outline" className="h-6 px-2">
                              <CheckCircle className="h-3 w-3 text-green-600" />
                            </Button>
                            <Button size="sm" variant="outline" className="h-6 px-2">
                              <XCircle className="h-3 w-3 text-red-600" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Verification Notes</Label>
                <Textarea placeholder="Add verification notes..." rows={3} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setKycDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setKycDialogOpen(false)}>
              <CheckCircle className="h-4 w-4 mr-2" /> Update Status
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dispute Detail Dialog */}
      <Dialog open={disputeDialogOpen} onOpenChange={setDisputeDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              Dispute Details
            </DialogTitle>
            <DialogDescription>{selectedDispute?.id}</DialogDescription>
          </DialogHeader>
          {selectedDispute && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Customer</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedDispute.customer}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Project</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedDispute.project}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Dispute Type</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedDispute.type}</p>
                </div>
                <div className="p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100">
                  <p className="text-xs text-gray-500">Amount in Dispute</p>
                  <p className="font-bold text-red-600">₹{selectedDispute.amount.toLocaleString('en-IN')}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Escalation Level</p>
                  <div className="flex items-center gap-2">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div
                        key={idx}
                        className={cn(
                          "w-3 h-3 rounded-full",
                          idx < selectedDispute.escalationLevel ? "bg-red-500" : "bg-gray-200"
                        )}
                      />
                    ))}
                    <span className="ml-1 font-medium">Level {selectedDispute.escalationLevel}</span>
                  </div>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Status</p>
                  <Badge className={getDisputeStatusColor(selectedDispute.status)}>{selectedDispute.status}</Badge>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Escalate To</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select escalation level" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="l1">Level 1 - Internal Review</SelectItem>
                    <SelectItem value="l2">Level 2 - Senior Management</SelectItem>
                    <SelectItem value="l3">Level 3 - Legal Action</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Action Notes</Label>
                <Textarea placeholder="Add notes about the dispute resolution..." rows={3} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDisputeDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setDisputeDialogOpen(false)}>
              <ArrowUpRight className="h-4 w-4 mr-2" /> Escalate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Legal Notice Generation Dialog */}
      <Dialog open={noticeDialogOpen} onOpenChange={setNoticeDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gavel className="h-5 w-5 text-purple-600" />
              Generate Legal Notice
            </DialogTitle>
            <DialogDescription>Create and send legal notice to customer</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Customer</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
                  <SelectContent>
                    {mockDisputes.filter(d => d.status !== 'RESOLVED').map((d) => (
                      <SelectItem key={d.id} value={d.id}>{d.customer}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Notice Type</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="payment_demand">Payment Demand</SelectItem>
                    <SelectItem value="legal_notice_default">Legal Notice - Default</SelectItem>
                    <SelectItem value="possession_notice">Possession Notice</SelectItem>
                    <SelectItem value="contract_breach">Contract Breach</SelectItem>
                    <SelectItem value="termination">Termination Notice</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Subject</Label>
              <Input placeholder="Enter notice subject..." />
            </div>
            <div className="space-y-2">
              <Label>Notice Content</Label>
              <Textarea 
                placeholder="Enter the legal notice content..." 
                rows={8} 
                className="font-mono text-sm"
              />
            </div>
            <div className="p-3 bg-amber-50 dark:bg-amber-900/10 rounded-lg border border-amber-100">
              <div className="flex items-center gap-2 text-amber-700">
                <AlertCircle className="h-4 w-4" />
                <p className="text-sm">This notice will be sent via registered post and email to the customer.</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoticeDialogOpen(false)}>Cancel</Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" /> Preview
            </Button>
            <Button onClick={() => setNoticeDialogOpen(false)}>
              <Send className="h-4 w-4 mr-2" /> Generate & Send
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default LegalManagerPortal;
