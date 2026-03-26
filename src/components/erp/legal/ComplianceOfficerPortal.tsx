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
  Shield, FileCheck, Calendar, AlertTriangle, CheckCircle, Clock,
  Building2, Bell, Eye, Edit, Plus, ArrowUpRight, Download, Upload,
  FileText, AlertCircle, CheckCircle2, XCircle, RefreshCw, Search,
  ClipboardList, FileWarning, FileSignature, Activity, Loader2
} from 'lucide-react';
import { useCompliance } from '@/hooks/use-erp-api';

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

// Mock data for Compliance Officer
const mockComplianceOfficer = {
  id: 'CO-001',
  name: 'Suresh Menon',
  email: 'suresh.menon@realestateserp.com',
  department: 'Legal - Compliance',
  phone: '+91-9876543215',
  reportsTo: 'Vikram Singh (Legal Manager)',
};

// Workflow notifications from Legal Manager and System
const mockWorkflowNotifications = [
  { id: 'WF-001', from: 'Legal Manager', message: 'Prepare documentation for quarterly RERA audit scheduled next week', type: 'AUDIT_PREP', time: '15 min ago', priority: 'HIGH' },
  { id: 'WF-002', from: 'System', message: 'RERA quarterly filing for Brigade Gateway due in 3 days', type: 'FILING_DUE', time: '1 hour ago', priority: 'CRITICAL' },
  { id: 'WF-003', from: 'Legal Manager', message: 'Review policy compliance report for Prestige Lakeside project', type: 'POLICY_REVIEW', time: '2 hours ago', priority: 'MEDIUM' },
  { id: 'WF-004', from: 'System', message: 'Annual regulatory audit documentation deadline approaching - March 25', type: 'AUDIT_PREP', time: '3 hours ago', priority: 'HIGH' },
  { id: 'WF-005', from: 'System', message: 'Policy adherence report generation scheduled for today', type: 'SYSTEM', time: '5 hours ago', priority: 'LOW' },
];

// RERA project registration status
const mockRERAProjects = [
  { id: 'RERA-001', project: 'Prestige Lakeside', registrationNo: 'PRM/KA/RERA/1251/310/PR/180918/001', status: 'ACTIVE', registrationDate: '2022-09-18', expiryDate: '2025-09-17', quarterlyFiling: 'COMPLIANT', lastFiling: '2024-01-15', nextFiling: '2024-04-15' },
  { id: 'RERA-002', project: 'Brigade Gateway', registrationNo: 'PRM/KA/RERA/1251/310/PR/190320/002', status: 'ACTIVE', registrationDate: '2022-03-20', expiryDate: '2025-03-19', quarterlyFiling: 'DUE_SOON', lastFiling: '2023-12-20', nextFiling: '2024-03-15' },
  { id: 'RERA-003', project: 'Urban Heights', registrationNo: 'PRM/KA/RERA/1251/310/PR/200815/003', status: 'PENDING_RENEWAL', registrationDate: '2021-08-15', expiryDate: '2024-08-14', quarterlyFiling: 'COMPLIANT', lastFiling: '2024-02-10', nextFiling: '2024-05-10' },
  { id: 'RERA-004', project: 'Green Valley', registrationNo: 'PRM/KA/RERA/1251/310/PR/210501/004', status: 'ACTIVE', registrationDate: '2023-05-01', expiryDate: '2026-04-30', quarterlyFiling: 'OVERDUE', lastFiling: '2023-11-01', nextFiling: '2024-02-01' },
  { id: 'RERA-005', project: 'Sunset Residency', registrationNo: 'PRM/KA/RERA/1251/310/PR/221115/005', status: 'ACTIVE', registrationDate: '2023-11-15', expiryDate: '2026-11-14', quarterlyFiling: 'COMPLIANT', lastFiling: '2024-02-20', nextFiling: '2024-05-20' },
];

// Filing calendar
const mockFilingCalendar = [
  { id: 'FIL-001', project: 'Brigade Gateway', type: 'RERA Quarterly Update', dueDate: '2024-03-15', status: 'PENDING', priority: 'CRITICAL', description: 'Quarterly progress and financial update' },
  { id: 'FIL-002', project: 'Green Valley', type: 'RERA Quarterly Update', dueDate: '2024-03-20', status: 'OVERDUE', priority: 'CRITICAL', description: 'Overdue quarterly filing' },
  { id: 'FIL-003', project: 'Prestige Lakeside', type: 'Quarterly Progress Report', dueDate: '2024-04-15', status: 'UPCOMING', priority: 'HIGH', description: 'Construction progress documentation' },
  { id: 'FIL-004', project: 'Urban Heights', type: 'RERA Extension Application', dueDate: '2024-04-20', status: 'UPCOMING', priority: 'MEDIUM', description: 'Project completion extension request' },
  { id: 'FIL-005', project: 'Sunset Residency', type: 'RERA Quarterly Update', dueDate: '2024-05-20', status: 'UPCOMING', priority: 'LOW', description: 'Standard quarterly update' },
  { id: 'FIL-006', project: 'All Projects', type: 'Annual Audit Report', dueDate: '2024-03-25', status: 'PENDING', priority: 'HIGH', description: 'Comprehensive annual compliance report' },
];

// Policy compliance checklist
const mockPolicyChecklist = [
  { id: 'POL-001', policy: 'Customer Data Protection', category: 'Data Privacy', status: 'COMPLIANT', lastReview: '2024-03-01', nextReview: '2024-06-01', complianceScore: 95 },
  { id: 'POL-002', policy: 'RERA Advertising Guidelines', category: 'Marketing', status: 'COMPLIANT', lastReview: '2024-02-15', nextReview: '2024-05-15', complianceScore: 100 },
  { id: 'POL-003', policy: 'Payment Collection Policy', category: 'Finance', status: 'PARTIAL', lastReview: '2024-02-20', nextReview: '2024-05-20', complianceScore: 78 },
  { id: 'POL-004', policy: 'Construction Quality Standards', category: 'Operations', status: 'COMPLIANT', lastReview: '2024-03-05', nextReview: '2024-06-05', complianceScore: 92 },
  { id: 'POL-005', policy: 'Customer Complaint Resolution', category: 'Service', status: 'NON_COMPLIANT', lastReview: '2024-01-10', nextReview: '2024-04-10', complianceScore: 45 },
  { id: 'POL-006', policy: 'Vendor Onboarding Process', category: 'Procurement', status: 'COMPLIANT', lastReview: '2024-02-28', nextReview: '2024-05-28', complianceScore: 88 },
  { id: 'POL-007', policy: 'Environmental Compliance', category: 'Regulatory', status: 'PARTIAL', lastReview: '2024-01-25', nextReview: '2024-04-25', complianceScore: 72 },
  { id: 'POL-008', policy: 'Document Retention Policy', category: 'Legal', status: 'COMPLIANT', lastReview: '2024-03-10', nextReview: '2024-06-10', complianceScore: 98 },
];

// Audit documentation
const mockAuditDocs = [
  { id: 'AUD-001', auditType: 'RERA Compliance Audit', status: 'IN_PROGRESS', startDate: '2024-03-01', expectedCompletion: '2024-03-20', auditor: 'Internal Team', documentsRequired: 15, documentsSubmitted: 12, findings: 2 },
  { id: 'AUD-002', auditType: 'Financial Compliance Review', status: 'SCHEDULED', startDate: '2024-04-01', expectedCompletion: '2024-04-15', auditor: 'External - KPMG', documentsRequired: 25, documentsSubmitted: 0, findings: 0 },
  { id: 'AUD-003', auditType: 'Quality Assurance Audit', status: 'COMPLETED', startDate: '2024-02-01', expectedCompletion: '2024-02-15', auditor: 'Internal Team', documentsRequired: 10, documentsSubmitted: 10, findings: 3 },
  { id: 'AUD-004', auditType: 'Annual Regulatory Audit', status: 'PREPARATION', startDate: '2024-03-25', expectedCompletion: '2024-04-10', auditor: 'External - Deloitte', documentsRequired: 30, documentsSubmitted: 8, findings: 0 },
  { id: 'AUD-005', auditType: 'Internal Process Audit', status: 'COMPLETED', startDate: '2024-01-15', expectedCompletion: '2024-01-30', auditor: 'Internal Team', documentsRequired: 12, documentsSubmitted: 12, findings: 1 },
];

// Policy violations log
const mockViolations = [
  { id: 'VIOL-001', project: 'Green Valley', type: 'Delayed Filing', description: 'Quarterly RERA filing delayed by 45 days', reportedDate: '2024-02-15', status: 'OPEN', severity: 'HIGH', resolvedDate: null },
  { id: 'VIOL-002', project: 'Prestige Lakeside', type: 'Documentation Gap', description: 'Missing customer consent forms for 3 units', reportedDate: '2024-02-20', status: 'RESOLVED', severity: 'MEDIUM', resolvedDate: '2024-03-01' },
  { id: 'VIOL-003', project: 'Brigade Gateway', type: 'Advertising Non-compliance', description: 'RERA registration number not displayed in latest brochure', reportedDate: '2024-03-05', status: 'UNDER_REVIEW', severity: 'LOW', resolvedDate: null },
];

export function ComplianceOfficerPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [reraDialogOpen, setReraDialogOpen] = useState(false);
  const [filingDialogOpen, setFilingDialogOpen] = useState(false);
  const [policyDialogOpen, setPolicyDialogOpen] = useState(false);
  const [auditDialogOpen, setAuditDialogOpen] = useState(false);
  const [selectedRERA, setSelectedRERA] = useState<typeof mockRERAProjects[0] | null>(null);
  const [selectedFiling, setSelectedFiling] = useState<typeof mockFilingCalendar[0] | null>(null);
  const [selectedPolicy, setSelectedPolicy] = useState<typeof mockPolicyChecklist[0] | null>(null);
  const [selectedAudit, setSelectedAudit] = useState<typeof mockAuditDocs[0] | null>(null);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from APIs
  const { data: complianceData, isLoading: complianceLoading, refetch: refetchCompliance } = useCompliance({ limit: 50 });

  const isLoading = complianceLoading;

  // Use real compliance data when available
  const complianceItems = useRealData && complianceData?.items ? complianceData.items : [];
  const complianceSummary = complianceData?.summary || { total: 0, compliant: 0, dueSoon: 0, overdue: 0, pending: 0 };

  // Enable real data when API has loaded
  React.useEffect(() => {
    if (complianceData) {
      setUseRealData(true);
    }
  }, [complianceData]);

  // Calculate stats
  const reraComplianceRate = complianceSummary.total > 0 
    ? Math.round((complianceSummary.compliant / complianceSummary.total) * 100)
    : Math.round((mockRERAProjects.filter(p => p.quarterlyFiling === 'COMPLIANT').length / mockRERAProjects.length) * 100);
  const pendingFilings = complianceSummary.dueSoon + complianceSummary.overdue || mockFilingCalendar.filter(f => f.status === 'PENDING' || f.status === 'OVERDUE').length;
  const policyViolations = mockPolicyChecklist.filter(p => p.status === 'NON_COMPLIANT' || p.status === 'PARTIAL').length;
  const auditScore = Math.round(mockAuditDocs.filter(a => a.status === 'COMPLETED').reduce((acc, a) => acc + (a.findings === 0 ? 100 : 80), 0) / mockAuditDocs.filter(a => a.status === 'COMPLETED').length || 75);

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  const getRERAStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-700 border-green-200';
      case 'PENDING_RENEWAL': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'EXPIRED': return 'bg-red-100 text-red-700 border-red-200';
      case 'SUSPENDED': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getFilingStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-amber-100 text-amber-700';
      case 'OVERDUE': return 'bg-red-100 text-red-700';
      case 'UPCOMING': return 'bg-blue-100 text-blue-700';
      case 'COMPLETED': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getPolicyStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLIANT': return 'bg-green-100 text-green-700';
      case 'PARTIAL': return 'bg-amber-100 text-amber-700';
      case 'NON_COMPLIANT': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getAuditStatusColor = (status: string) => {
    switch (status) {
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-700';
      case 'SCHEDULED': return 'bg-purple-100 text-purple-700';
      case 'COMPLETED': return 'bg-green-100 text-green-700';
      case 'PREPARATION': return 'bg-amber-100 text-amber-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'CRITICAL': return 'bg-red-500';
      case 'HIGH': return 'bg-orange-500';
      case 'MEDIUM': return 'bg-amber-500';
      case 'LOW': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getNotificationTypeIcon = (type: string) => {
    switch (type) {
      case 'AUDIT_PREP': return <FileCheck className="h-4 w-4" />;
      case 'FILING_DUE': return <Calendar className="h-4 w-4" />;
      case 'POLICY_REVIEW': return <ClipboardList className="h-4 w-4" />;
      default: return <Bell className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Compliance Officer Header */}
      <Card className="bg-gradient-to-r from-teal-600 to-teal-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  {mockComplianceOfficer.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{mockComplianceOfficer.name}</h2>
                <div className="flex items-center gap-2 text-teal-100 text-sm">
                  <Shield className="h-4 w-4" />
                  <span>Compliance Officer</span>
                  <span>•</span>
                  <span>Legal Department</span>
                </div>
                <p className="text-sm text-teal-200">{mockComplianceOfficer.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-sm text-teal-100">Reports To</p>
                <p className="text-sm font-medium">{mockComplianceOfficer.reportsTo}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-teal-100">Audit Score</p>
                <p className="text-2xl font-bold">{auditScore}%</p>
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
              Workflow Updates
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
                    <AvatarFallback className={cn(
                      "text-xs",
                      notification.from === 'Legal Manager' ? "bg-purple-100 text-purple-700" : "bg-teal-100 text-teal-700"
                    )}>
                      {notification.from === 'Legal Manager' ? 'LM' : 'SY'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{notification.message}</p>
                    <p className="text-xs text-gray-500">From: {notification.from} • {notification.time}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={cn(
                    notification.type === 'AUDIT_PREP' && "border-purple-200 text-purple-700",
                    notification.type === 'FILING_DUE' && "border-red-200 text-red-700",
                    notification.type === 'POLICY_REVIEW' && "border-blue-200 text-blue-700",
                    notification.type === 'SYSTEM' && "border-gray-200 text-gray-700"
                  )}>
                    {getNotificationTypeIcon(notification.type)}
                    <span className="ml-1">{notification.type.replace('_', ' ')}</span>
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
                <p className="text-sm text-gray-500">RERA Compliance</p>
                <p className="text-2xl font-bold text-green-600">{reraComplianceRate}%</p>
              </div>
              <Shield className="h-8 w-8 text-green-600" />
            </div>
            <Progress value={reraComplianceRate} className="mt-2 h-1.5 bg-green-100 [&>div]:bg-green-500" />
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending Filings</p>
                <p className="text-2xl font-bold text-amber-600">{pendingFilings}</p>
              </div>
              <FileCheck className="h-8 w-8 text-amber-600" />
            </div>
            <Progress value={(pendingFilings / mockFilingCalendar.length) * 100} className="mt-2 h-1.5 bg-amber-100 [&>div]:bg-amber-500" />
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Policy Violations</p>
                <p className="text-2xl font-bold text-red-600">{policyViolations}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-600" />
            </div>
            <Progress value={(policyViolations / mockPolicyChecklist.length) * 100} className="mt-2 h-1.5 bg-red-100 [&>div]:bg-red-500" />
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Audit Score</p>
                <p className="text-2xl font-bold text-teal-600">{auditScore}%</p>
              </div>
              <CheckCircle className="h-8 w-8 text-teal-600" />
            </div>
            <Progress value={auditScore} className="mt-2 h-1.5 bg-teal-100 [&>div]:bg-teal-500" />
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard" className="flex items-center gap-2">
            <Activity className="h-4 w-4" /> Dashboard
          </TabsTrigger>
          <TabsTrigger value="rera" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" /> RERA
          </TabsTrigger>
          <TabsTrigger value="filings" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" /> Filings
          </TabsTrigger>
          <TabsTrigger value="policies" className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4" /> Policies
          </TabsTrigger>
          <TabsTrigger value="audits" className="flex items-center gap-2">
            <FileCheck className="h-4 w-4" /> Audits
          </TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Urgent Filings */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-lg">Urgent Filings</CardTitle>
                  <CardDescription>Due within 7 days</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('filings')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockFilingCalendar.filter(f => f.status === 'PENDING' || f.status === 'OVERDUE').slice(0, 3).map((filing) => (
                  <div key={filing.id} className={cn(
                    "flex items-center justify-between p-3 rounded-lg border",
                    filing.status === 'OVERDUE' ? "bg-red-50 dark:bg-red-900/10 border-red-100" : "bg-amber-50 dark:bg-amber-900/10 border-amber-100"
                  )}>
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{filing.project}</p>
                      <p className="text-xs text-gray-500">{filing.type}</p>
                      <p className="text-xs text-gray-500">Due: {formatDate(filing.dueDate)}</p>
                    </div>
                    <div className="text-right">
                      <Badge className={getFilingStatusColor(filing.status)}>{filing.status}</Badge>
                      <Button size="sm" variant="outline" className="mt-2" onClick={() => { setSelectedFiling(filing); setFilingDialogOpen(true); }}>
                        View
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Policy Compliance Summary */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-lg">Policy Compliance</CardTitle>
                  <CardDescription>Current adherence status</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('policies')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockPolicyChecklist.filter(p => p.status !== 'COMPLIANT').slice(0, 3).map((policy) => (
                  <div key={policy.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{policy.policy}</p>
                      <p className="text-xs text-gray-500">{policy.category}</p>
                      <p className="text-xs text-gray-500">Score: {policy.complianceScore}%</p>
                    </div>
                    <div className="text-right">
                      <Badge className={getPolicyStatusColor(policy.status)}>{policy.status}</Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Active Audits */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-lg">Active Audits</CardTitle>
                  <CardDescription>In progress and upcoming</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('audits')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockAuditDocs.filter(a => a.status !== 'COMPLETED').slice(0, 3).map((audit) => (
                  <div key={audit.id} className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/10 rounded-lg border border-blue-100">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{audit.auditType}</p>
                      <p className="text-xs text-gray-500">{audit.auditor}</p>
                      <p className="text-xs text-gray-500">Docs: {audit.documentsSubmitted}/{audit.documentsRequired}</p>
                    </div>
                    <div className="text-right">
                      <Badge className={getAuditStatusColor(audit.status)}>{audit.status}</Badge>
                      <div className="mt-2">
                        <Progress value={(audit.documentsSubmitted / audit.documentsRequired) * 100} className="h-1.5 w-20" />
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* RERA Registration Status */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-lg">RERA Registration</CardTitle>
                  <CardDescription>Project registration status</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('rera')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockRERAProjects.filter(r => r.status !== 'ACTIVE' || r.quarterlyFiling !== 'COMPLIANT').slice(0, 3).map((rera) => (
                  <div key={rera.id} className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-900/10 rounded-lg border border-orange-100">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{rera.project}</p>
                      <p className="text-xs text-gray-500">Reg: {rera.registrationNo.slice(0, 20)}...</p>
                      <p className="text-xs text-gray-500">Expires: {formatDate(rera.expiryDate)}</p>
                    </div>
                    <div className="text-right">
                      <Badge className={getRERAStatusColor(rera.status)}>{rera.status}</Badge>
                      <p className="text-xs mt-1">Filing: {rera.quarterlyFiling}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Recent Violations */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Policy Violations</CardTitle>
              <CardDescription>Issues requiring attention</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Reported</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockViolations.map((violation) => (
                    <TableRow key={violation.id}>
                      <TableCell className="font-medium">{violation.id}</TableCell>
                      <TableCell>{violation.project}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{violation.type}</Badge>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">{violation.description}</TableCell>
                      <TableCell>
                        <Badge className={cn(
                          violation.severity === 'HIGH' && "bg-red-100 text-red-700",
                          violation.severity === 'MEDIUM' && "bg-amber-100 text-amber-700",
                          violation.severity === 'LOW' && "bg-gray-100 text-gray-700"
                        )}>
                          {violation.severity}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={cn(
                          violation.status === 'OPEN' && "bg-red-100 text-red-700",
                          violation.status === 'UNDER_REVIEW' && "bg-blue-100 text-blue-700",
                          violation.status === 'RESOLVED' && "bg-green-100 text-green-700"
                        )}>
                          {violation.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(violation.reportedDate)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* RERA Tab */}
        <TabsContent value="rera" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>RERA Project Registration Status</CardTitle>
                <CardDescription>Real Estate Regulatory Authority compliance tracking</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline">
                  <RefreshCw className="h-4 w-4 mr-2" /> Sync RERA Portal
                </Button>
                <Button>
                  <Plus className="h-4 w-4 mr-2" /> Add Project
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>Project</TableHead>
                      <TableHead>Registration No.</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Registration Date</TableHead>
                      <TableHead>Expiry Date</TableHead>
                      <TableHead>Quarterly Filing</TableHead>
                      <TableHead>Next Filing</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockRERAProjects.map((rera) => (
                      <TableRow key={rera.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-gray-400" />
                            <span className="font-medium text-gray-900 dark:text-white">{rera.project}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{rera.registrationNo}</TableCell>
                        <TableCell>
                          <Badge className={getRERAStatusColor(rera.status)}>{rera.status}</Badge>
                        </TableCell>
                        <TableCell>{formatDate(rera.registrationDate)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span>{formatDate(rera.expiryDate)}</span>
                            {new Date(rera.expiryDate) < new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) && (
                              <AlertTriangle className="h-4 w-4 text-amber-500" />
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={cn(
                            rera.quarterlyFiling === 'COMPLIANT' && "bg-green-100 text-green-700",
                            rera.quarterlyFiling === 'DUE_SOON' && "bg-amber-100 text-amber-700",
                            rera.quarterlyFiling === 'OVERDUE' && "bg-red-100 text-red-700"
                          )}>
                            {rera.quarterlyFiling}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-gray-400" />
                            {formatDate(rera.nextFiling)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => { setSelectedRERA(rera); setReraDialogOpen(true); }}>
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

        {/* Filings Tab */}
        <TabsContent value="filings" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Filing Calendar</CardTitle>
                <CardDescription>Regulatory filing deadlines and status</CardDescription>
              </div>
              <div className="flex gap-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                    <SelectItem value="upcoming">Upcoming</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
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
                      <TableHead>Filing Type</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockFilingCalendar.map((filing) => (
                      <TableRow key={filing.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell>
                          <span className="font-medium text-gray-900 dark:text-white">{filing.project}</span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{filing.type}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-gray-400" />
                            <span className={cn(
                              filing.status === 'OVERDUE' && "text-red-600 font-medium"
                            )}>
                              {formatDate(filing.dueDate)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={cn(
                            filing.priority === 'CRITICAL' && "bg-red-100 text-red-700",
                            filing.priority === 'HIGH' && "bg-orange-100 text-orange-700",
                            filing.priority === 'MEDIUM' && "bg-amber-100 text-amber-700",
                            filing.priority === 'LOW' && "bg-gray-100 text-gray-700"
                          )}>
                            {filing.priority}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getFilingStatusColor(filing.status)}>{filing.status}</Badge>
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-gray-500">{filing.description}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => { setSelectedFiling(filing); setFilingDialogOpen(true); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="outline">
                              <Upload className="h-4 w-4" />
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

        {/* Policies Tab */}
        <TabsContent value="policies" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Policy Compliance Checklist</CardTitle>
                <CardDescription>Track adherence to organizational policies</CardDescription>
              </div>
              <div className="flex gap-2">
                <div className="relative">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <Input placeholder="Search policies..." className="pl-10 w-48" />
                </div>
                <Select defaultValue="all">
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="compliant">Compliant</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="non_compliant">Non-Compliant</SelectItem>
                  </SelectContent>
                </Select>
                <Button>
                  <Plus className="h-4 w-4 mr-2" /> Add Policy
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>Policy</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Compliance Score</TableHead>
                      <TableHead>Last Review</TableHead>
                      <TableHead>Next Review</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockPolicyChecklist.map((policy) => (
                      <TableRow key={policy.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <ClipboardList className="h-4 w-4 text-gray-400" />
                            <span className="font-medium text-gray-900 dark:text-white">{policy.policy}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{policy.category}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getPolicyStatusColor(policy.status)}>
                            {policy.status === 'COMPLIANT' && <CheckCircle className="h-3 w-3 mr-1" />}
                            {policy.status === 'NON_COMPLIANT' && <XCircle className="h-3 w-3 mr-1" />}
                            {policy.status === 'PARTIAL' && <AlertCircle className="h-3 w-3 mr-1" />}
                            {policy.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={policy.complianceScore} className={cn(
                              "h-2 w-20",
                              policy.complianceScore >= 90 && "[&>div]:bg-green-500",
                              policy.complianceScore >= 70 && policy.complianceScore < 90 && "[&>div]:bg-amber-500",
                              policy.complianceScore < 70 && "[&>div]:bg-red-500"
                            )} />
                            <span className="text-sm font-medium">{policy.complianceScore}%</span>
                          </div>
                        </TableCell>
                        <TableCell>{formatDate(policy.lastReview)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {new Date(policy.nextReview) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) && (
                              <Clock className="h-4 w-4 text-amber-500" />
                            )}
                            {formatDate(policy.nextReview)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => { setSelectedPolicy(policy); setPolicyDialogOpen(true); }}>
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

        {/* Audits Tab */}
        <TabsContent value="audits" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Audit Documentation</CardTitle>
                <CardDescription>Manage audit preparation and documentation</CardDescription>
              </div>
              <div className="flex gap-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="preparation">Preparation</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
                <Button>
                  <Plus className="h-4 w-4 mr-2" /> New Audit
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>Audit Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Auditor</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead>Expected Completion</TableHead>
                      <TableHead>Documents</TableHead>
                      <TableHead>Findings</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockAuditDocs.map((audit) => (
                      <TableRow key={audit.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <FileCheck className="h-4 w-4 text-gray-400" />
                            <span className="font-medium text-gray-900 dark:text-white">{audit.auditType}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={getAuditStatusColor(audit.status)}>{audit.status}</Badge>
                        </TableCell>
                        <TableCell>{audit.auditor}</TableCell>
                        <TableCell>{formatDate(audit.startDate)}</TableCell>
                        <TableCell>{formatDate(audit.expectedCompletion)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress 
                              value={(audit.documentsSubmitted / audit.documentsRequired) * 100} 
                              className="h-2 w-16" 
                            />
                            <span className="text-sm">{audit.documentsSubmitted}/{audit.documentsRequired}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={cn(
                            audit.findings === 0 && "bg-green-100 text-green-700",
                            audit.findings > 0 && audit.findings <= 2 && "bg-amber-100 text-amber-700",
                            audit.findings > 2 && "bg-red-100 text-red-700"
                          )}>
                            {audit.findings} findings
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => { setSelectedAudit(audit); setAuditDialogOpen(true); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="outline">
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="outline">
                              <Upload className="h-4 w-4" />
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
      </Tabs>

      {/* RERA Dialog */}
      <Dialog open={reraDialogOpen} onOpenChange={setReraDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>RERA Registration Details</DialogTitle>
            <DialogDescription>Project registration and compliance information</DialogDescription>
          </DialogHeader>
          {selectedRERA && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-500">Project Name</Label>
                  <p className="font-medium">{selectedRERA.project}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Registration Number</Label>
                  <p className="font-medium font-mono text-sm">{selectedRERA.registrationNo}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Registration Status</Label>
                  <p><Badge className={getRERAStatusColor(selectedRERA.status)}>{selectedRERA.status}</Badge></p>
                </div>
                <div>
                  <Label className="text-gray-500">Quarterly Filing Status</Label>
                  <p><Badge className={cn(
                    selectedRERA.quarterlyFiling === 'COMPLIANT' && "bg-green-100 text-green-700",
                    selectedRERA.quarterlyFiling === 'DUE_SOON' && "bg-amber-100 text-amber-700",
                    selectedRERA.quarterlyFiling === 'OVERDUE' && "bg-red-100 text-red-700"
                  )}>{selectedRERA.quarterlyFiling}</Badge></p>
                </div>
                <div>
                  <Label className="text-gray-500">Registration Date</Label>
                  <p className="font-medium">{formatDate(selectedRERA.registrationDate)}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Expiry Date</Label>
                  <p className="font-medium">{formatDate(selectedRERA.expiryDate)}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Last Filing Date</Label>
                  <p className="font-medium">{formatDate(selectedRERA.lastFiling)}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Next Filing Due</Label>
                  <p className="font-medium">{formatDate(selectedRERA.nextFiling)}</p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setReraDialogOpen(false)}>Close</Button>
            <Button>Update Filing</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Filing Dialog */}
      <Dialog open={filingDialogOpen} onOpenChange={setFilingDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Filing Details</DialogTitle>
            <DialogDescription>Regulatory filing information and submission</DialogDescription>
          </DialogHeader>
          {selectedFiling && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-500">Project</Label>
                  <p className="font-medium">{selectedFiling.project}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Filing Type</Label>
                  <p className="font-medium">{selectedFiling.type}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Due Date</Label>
                  <p className="font-medium">{formatDate(selectedFiling.dueDate)}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Priority</Label>
                  <p><Badge className={cn(
                    selectedFiling.priority === 'CRITICAL' && "bg-red-100 text-red-700",
                    selectedFiling.priority === 'HIGH' && "bg-orange-100 text-orange-700",
                    selectedFiling.priority === 'MEDIUM' && "bg-amber-100 text-amber-700",
                    selectedFiling.priority === 'LOW' && "bg-gray-100 text-gray-700"
                  )}>{selectedFiling.priority}</Badge></p>
                </div>
                <div>
                  <Label className="text-gray-500">Status</Label>
                  <p><Badge className={getFilingStatusColor(selectedFiling.status)}>{selectedFiling.status}</Badge></p>
                </div>
                <div className="col-span-2">
                  <Label className="text-gray-500">Description</Label>
                  <p className="font-medium">{selectedFiling.description}</p>
                </div>
                <div className="col-span-2">
                  <Label className="text-gray-500">Notes</Label>
                  <Textarea placeholder="Add filing notes..." rows={3} />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setFilingDialogOpen(false)}>Close</Button>
            <Button>Submit Filing</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Policy Dialog */}
      <Dialog open={policyDialogOpen} onOpenChange={setPolicyDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Policy Compliance Details</DialogTitle>
            <DialogDescription>Review and update policy adherence</DialogDescription>
          </DialogHeader>
          {selectedPolicy && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-500">Policy Name</Label>
                  <p className="font-medium">{selectedPolicy.policy}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Category</Label>
                  <p className="font-medium">{selectedPolicy.category}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Compliance Status</Label>
                  <p><Badge className={getPolicyStatusColor(selectedPolicy.status)}>{selectedPolicy.status}</Badge></p>
                </div>
                <div>
                  <Label className="text-gray-500">Compliance Score</Label>
                  <div className="flex items-center gap-2">
                    <Progress value={selectedPolicy.complianceScore} className="h-2 w-24" />
                    <span className="font-medium">{selectedPolicy.complianceScore}%</span>
                  </div>
                </div>
                <div>
                  <Label className="text-gray-500">Last Review</Label>
                  <p className="font-medium">{formatDate(selectedPolicy.lastReview)}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Next Review</Label>
                  <p className="font-medium">{formatDate(selectedPolicy.nextReview)}</p>
                </div>
                <div className="col-span-2">
                  <Label className="text-gray-500">Compliance Notes</Label>
                  <Textarea placeholder="Add compliance notes..." rows={3} />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPolicyDialogOpen(false)}>Close</Button>
            <Button>Update Status</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Audit Dialog */}
      <Dialog open={auditDialogOpen} onOpenChange={setAuditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Audit Documentation</DialogTitle>
            <DialogDescription>Manage audit documents and findings</DialogDescription>
          </DialogHeader>
          {selectedAudit && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-500">Audit Type</Label>
                  <p className="font-medium">{selectedAudit.auditType}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Status</Label>
                  <p><Badge className={getAuditStatusColor(selectedAudit.status)}>{selectedAudit.status}</Badge></p>
                </div>
                <div>
                  <Label className="text-gray-500">Auditor</Label>
                  <p className="font-medium">{selectedAudit.auditor}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Findings</Label>
                  <p className="font-medium">{selectedAudit.findings} issues found</p>
                </div>
                <div>
                  <Label className="text-gray-500">Start Date</Label>
                  <p className="font-medium">{formatDate(selectedAudit.startDate)}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Expected Completion</Label>
                  <p className="font-medium">{formatDate(selectedAudit.expectedCompletion)}</p>
                </div>
                <div className="col-span-2">
                  <Label className="text-gray-500">Document Progress</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Progress value={(selectedAudit.documentsSubmitted / selectedAudit.documentsRequired) * 100} className="h-2 flex-1" />
                    <span className="text-sm font-medium">{selectedAudit.documentsSubmitted}/{selectedAudit.documentsRequired} documents</span>
                  </div>
                </div>
                <div className="col-span-2">
                  <Label className="text-gray-500">Upload Documents</Label>
                  <div className="mt-2 border-2 border-dashed border-gray-200 rounded-lg p-6 text-center">
                    <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                    <p className="text-sm text-gray-500">Drag and drop files here or click to browse</p>
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAuditDialogOpen(false)}>Close</Button>
            <Button variant="outline"><Download className="h-4 w-4 mr-2" />Download Report</Button>
            <Button>Upload Documents</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ComplianceOfficerPortal;
