'use client';

import React, { useState, useEffect } from 'react';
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
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import {
  FileText, FileCheck, Clock, CheckCircle, AlertCircle, Bell,
  Plus, Eye, Edit, Send, Download, Upload, Search, Filter,
  ChevronRight, Calendar, User, Building2, MessageSquare,
  ClipboardList, FileSignature, Shield, AlertTriangle, Trash2,
  MoreVertical, Briefcase, Save, Loader2
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAgreements, useKYCTasks } from '@/hooks/use-erp-api';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Format date
const formatDate = (date: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

// Format date time
const formatDateTime = (date: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

// ============================================
// MOCK DATA
// ============================================

const mockExecutive = {
  id: 'LE-001',
  name: 'Neha Gupta',
  email: 'neha.gupta@realestateserp.com',
  department: 'Legal Department',
  designation: 'Legal Executive',
  reportingTo: 'Vikram Sharma (Legal Manager)',
  documentsPrepared: 24,
  agreementsDrafted: 12,
  reviewsPending: 5,
  verificationsDone: 18,
};

// Workflow notifications
const mockNotifications = [
  {
    id: 'NOT-001',
    type: 'AGREEMENT_REQUEST',
    from: 'Sales Manager',
    fromName: 'Rahul Verma',
    message: 'New agreement request for Prestige Lakeside - Unit 304A',
    timestamp: '2024-03-16T09:30:00',
    priority: 'HIGH',
    read: false,
    actionRequired: true,
  },
  {
    id: 'NOT-002',
    type: 'REVIEW_FEEDBACK',
    from: 'Legal Manager',
    fromName: 'Vikram Sharma',
    message: 'Review feedback on Brigade Gateway Agreement - Clause 4.2 needs revision',
    timestamp: '2024-03-16T08:45:00',
    priority: 'MEDIUM',
    read: false,
    actionRequired: true,
  },
  {
    id: 'NOT-003',
    type: 'KYC_TASK',
    from: 'Legal Manager',
    fromName: 'Vikram Sharma',
    message: 'KYC verification assigned for customer Amit Sharma',
    timestamp: '2024-03-15T16:20:00',
    priority: 'HIGH',
    read: true,
    actionRequired: true,
  },
  {
    id: 'NOT-004',
    type: 'AGREEMENT_REQUEST',
    from: 'Sales Manager',
    fromName: 'Rahul Verma',
    message: 'Agreement request for Urban Heights - Unit 502B',
    timestamp: '2024-03-15T14:10:00',
    priority: 'MEDIUM',
    read: true,
    actionRequired: false,
  },
];

// Document preparation queue
const mockDocumentQueue = [
  {
    id: 'DQ-001',
    type: 'SALE_AGREEMENT',
    customerName: 'Amit Sharma',
    project: 'Prestige Lakeside',
    unit: 'Unit 304A',
    requestedBy: 'Rahul Verma (Sales)',
    requestedAt: '2024-03-16T09:30:00',
    priority: 'HIGH',
    status: 'PENDING',
    dueDate: '2024-03-18',
  },
  {
    id: 'DQ-002',
    type: 'SALE_AGREEMENT',
    customerName: 'Priya Verma',
    project: 'Urban Heights',
    unit: 'Unit 502B',
    requestedBy: 'Rahul Verma (Sales)',
    requestedAt: '2024-03-15T14:10:00',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    dueDate: '2024-03-19',
  },
  {
    id: 'DQ-003',
    type: 'AMENDMENT',
    customerName: 'Rajesh Kumar',
    project: 'Brigade Gateway',
    unit: 'Unit 201A',
    requestedBy: 'Vikram Sharma (Legal Manager)',
    requestedAt: '2024-03-16T08:45:00',
    priority: 'HIGH',
    status: 'REVISION_REQUIRED',
    dueDate: '2024-03-17',
    feedback: 'Clause 4.2 needs revision - Payment terms to be updated',
  },
  {
    id: 'DQ-004',
    type: 'SALE_AGREEMENT',
    customerName: 'Sneha Patel',
    project: 'Prestige Lakeside',
    unit: 'Unit 605C',
    requestedBy: 'Priya Singh (Sales)',
    requestedAt: '2024-03-14T11:00:00',
    priority: 'LOW',
    status: 'COMPLETED',
    dueDate: '2024-03-16',
  },
];

// Agreements
const mockAgreements = [
  {
    id: 'AGR-001',
    agreementNumber: 'SA-2024-0156',
    customerName: 'Amit Sharma',
    project: 'Prestige Lakeside',
    unit: 'Unit 304A',
    type: 'SALE_AGREEMENT',
    value: 18500000,
    status: 'DRAFT',
    createdAt: '2024-03-16',
    updatedAt: '2024-03-16',
    managerReview: 'PENDING',
  },
  {
    id: 'AGR-002',
    agreementNumber: 'SA-2024-0157',
    customerName: 'Priya Verma',
    project: 'Urban Heights',
    unit: 'Unit 502B',
    type: 'SALE_AGREEMENT',
    value: 9500000,
    status: 'DRAFT',
    createdAt: '2024-03-15',
    updatedAt: '2024-03-16',
    managerReview: 'PENDING',
  },
  {
    id: 'AGR-003',
    agreementNumber: 'SA-2024-0158',
    customerName: 'Rajesh Kumar',
    project: 'Brigade Gateway',
    unit: 'Unit 201A',
    type: 'SALE_AGREEMENT',
    value: 12500000,
    status: 'REVISION',
    createdAt: '2024-03-14',
    updatedAt: '2024-03-16',
    managerReview: 'FEEDBACK',
    feedback: 'Clause 4.2 needs revision',
  },
  {
    id: 'AGR-004',
    agreementNumber: 'SA-2024-0159',
    customerName: 'Sneha Patel',
    project: 'Prestige Lakeside',
    unit: 'Unit 605C',
    type: 'SALE_AGREEMENT',
    value: 22000000,
    status: 'FINALIZED',
    createdAt: '2024-03-12',
    updatedAt: '2024-03-16',
    managerReview: 'APPROVED',
  },
];

// KYC Tasks
const mockKYCTasks = [
  {
    id: 'KYC-001',
    customerId: 'CUST-001',
    customerName: 'Amit Sharma',
    project: 'Prestige Lakeside',
    unit: 'Unit 304A',
    assignedBy: 'Vikram Sharma',
    assignedAt: '2024-03-15T16:20:00',
    status: 'PENDING',
    priority: 'HIGH',
    dueDate: '2024-03-17',
    documents: [
      { name: 'PAN Card', status: 'VERIFIED', verifiedAt: '2024-03-14' },
      { name: 'Aadhaar Card', status: 'PENDING', verifiedAt: null },
      { name: 'Passport Photo', status: 'PENDING', verifiedAt: null },
      { name: 'Bank Statement', status: 'PENDING', verifiedAt: null },
    ],
  },
  {
    id: 'KYC-002',
    customerId: 'CUST-002',
    customerName: 'Priya Verma',
    project: 'Urban Heights',
    unit: 'Unit 502B',
    assignedBy: 'Vikram Sharma',
    assignedAt: '2024-03-14T10:00:00',
    status: 'IN_PROGRESS',
    priority: 'MEDIUM',
    dueDate: '2024-03-18',
    documents: [
      { name: 'PAN Card', status: 'VERIFIED', verifiedAt: '2024-03-14' },
      { name: 'Aadhaar Card', status: 'VERIFIED', verifiedAt: '2024-03-14' },
      { name: 'Passport Photo', status: 'VERIFIED', verifiedAt: '2024-03-15' },
      { name: 'Bank Statement', status: 'PENDING', verifiedAt: null },
    ],
  },
  {
    id: 'KYC-003',
    customerId: 'CUST-003',
    customerName: 'Rajesh Kumar',
    project: 'Brigade Gateway',
    unit: 'Unit 201A',
    assignedBy: 'Vikram Sharma',
    assignedAt: '2024-03-13T14:30:00',
    status: 'COMPLETED',
    priority: 'LOW',
    dueDate: '2024-03-15',
    documents: [
      { name: 'PAN Card', status: 'VERIFIED', verifiedAt: '2024-03-13' },
      { name: 'Aadhaar Card', status: 'VERIFIED', verifiedAt: '2024-03-13' },
      { name: 'Passport Photo', status: 'VERIFIED', verifiedAt: '2024-03-14' },
      { name: 'Bank Statement', status: 'VERIFIED', verifiedAt: '2024-03-14' },
    ],
  },
];

// Templates
const mockTemplates = [
  {
    id: 'TPL-001',
    name: 'Standard Sale Agreement',
    type: 'SALE_AGREEMENT',
    version: '2.1',
    lastUpdated: '2024-03-01',
    usageCount: 45,
    status: 'ACTIVE',
  },
  {
    id: 'TPL-002',
    name: 'Agreement for NRI Customers',
    type: 'SALE_AGREEMENT',
    version: '1.3',
    lastUpdated: '2024-02-15',
    usageCount: 12,
    status: 'ACTIVE',
  },
  {
    id: 'TPL-003',
    name: 'Amendment Template',
    type: 'AMENDMENT',
    version: '1.0',
    lastUpdated: '2024-02-01',
    usageCount: 8,
    status: 'ACTIVE',
  },
  {
    id: 'TPL-004',
    name: 'Cancellation Agreement',
    type: 'CANCELLATION',
    version: '1.1',
    lastUpdated: '2024-01-20',
    usageCount: 5,
    status: 'ACTIVE',
  },
  {
    id: 'TPL-005',
    name: 'Joint Venture Agreement',
    type: 'JV_AGREEMENT',
    version: '1.0',
    lastUpdated: '2024-01-15',
    usageCount: 3,
    status: 'ACTIVE',
  },
];

// Documents prepared
const mockDocuments = [
  {
    id: 'DOC-001',
    name: 'Sale Agreement - Amit Sharma',
    type: 'SALE_AGREEMENT',
    customerName: 'Amit Sharma',
    status: 'DRAFT',
    createdAt: '2024-03-16',
    version: 1,
  },
  {
    id: 'DOC-002',
    name: 'Sale Agreement - Priya Verma',
    type: 'SALE_AGREEMENT',
    customerName: 'Priya Verma',
    status: 'DRAFT',
    createdAt: '2024-03-15',
    version: 1,
  },
  {
    id: 'DOC-003',
    name: 'Sale Agreement - Rajesh Kumar',
    type: 'SALE_AGREEMENT',
    customerName: 'Rajesh Kumar',
    status: 'REVISION',
    createdAt: '2024-03-14',
    version: 2,
  },
  {
    id: 'DOC-004',
    name: 'Sale Agreement - Sneha Patel',
    type: 'SALE_AGREEMENT',
    customerName: 'Sneha Patel',
    status: 'FINALIZED',
    createdAt: '2024-03-12',
    version: 1,
  },
];

// Task completion tracking
const mockTasks = [
  { id: 'TSK-001', title: 'Prepare draft for Amit Sharma', type: 'DOCUMENT', dueDate: '2024-03-17', priority: 'HIGH', status: 'IN_PROGRESS', relatedTo: 'Amit Sharma' },
  { id: 'TSK-002', title: 'KYC verification - Amit Sharma', type: 'KYC', dueDate: '2024-03-17', priority: 'HIGH', status: 'PENDING', relatedTo: 'Amit Sharma' },
  { id: 'TSK-003', title: 'Revise Brigade Gateway Agreement', type: 'DOCUMENT', dueDate: '2024-03-17', priority: 'HIGH', status: 'PENDING', relatedTo: 'Rajesh Kumar' },
  { id: 'TSK-004', title: 'Complete KYC for Priya Verma', type: 'KYC', dueDate: '2024-03-18', priority: 'MEDIUM', status: 'IN_PROGRESS', relatedTo: 'Priya Verma' },
  { id: 'TSK-005', title: 'Prepare final copy - Sneha Patel', type: 'DOCUMENT', dueDate: '2024-03-16', priority: 'MEDIUM', status: 'COMPLETED', relatedTo: 'Sneha Patel' },
];

// ============================================
// HELPER FUNCTIONS
// ============================================

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    PENDING: 'bg-amber-100 text-amber-700 border-amber-200',
    IN_PROGRESS: 'bg-blue-100 text-blue-700 border-blue-200',
    DRAFT: 'bg-gray-100 text-gray-700 border-gray-200',
    REVISION: 'bg-orange-100 text-orange-700 border-orange-200',
    REVISION_REQUIRED: 'bg-orange-100 text-orange-700 border-orange-200',
    COMPLETED: 'bg-green-100 text-green-700 border-green-200',
    FINALIZED: 'bg-green-100 text-green-700 border-green-200',
    VERIFIED: 'bg-green-100 text-green-700 border-green-200',
    APPROVED: 'bg-green-100 text-green-700 border-green-200',
    FEEDBACK: 'bg-orange-100 text-orange-700 border-orange-200',
  };
  return colors[status] || 'bg-gray-100 text-gray-700';
};

const getPriorityColor = (priority: string) => {
  const colors: Record<string, string> = {
    HIGH: 'text-red-600 bg-red-50 border-red-200',
    MEDIUM: 'text-amber-600 bg-amber-50 border-amber-200',
    LOW: 'text-green-600 bg-green-50 border-green-200',
  };
  return colors[priority] || 'text-gray-600 bg-gray-50';
};

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'AGREEMENT_REQUEST': return <FileText className="h-4 w-4 text-blue-600" />;
    case 'REVIEW_FEEDBACK': return <MessageSquare className="h-4 w-4 text-orange-600" />;
    case 'KYC_TASK': return <Shield className="h-4 w-4 text-purple-600" />;
    default: return <Bell className="h-4 w-4 text-gray-600" />;
  }
};

// ============================================
// MAIN COMPONENT
// ============================================

export function LegalExecutivePortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [draftAgreementOpen, setDraftAgreementOpen] = useState(false);
  const [kycVerificationOpen, setKycVerificationOpen] = useState(false);
  const [selectedKYC, setSelectedKYC] = useState<typeof mockKYCTasks[0] | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<typeof mockDocumentQueue[0] | null>(null);
  const [documentDetailOpen, setDocumentDetailOpen] = useState(false);

  // Fetch real data from APIs
  const { data: agreementsData, isLoading: agreementsLoading } = useAgreements({ limit: 20 });
  const { data: kycData, isLoading: kycLoading } = useKYCTasks({ limit: 20 });

  // Use real data when available, otherwise fallback to mock data
  const agreements = agreementsData?.agreements || mockAgreements;
  const kycTasks = kycData?.tasks || mockKYCTasks;

  const unreadNotifications = mockNotifications.filter(n => !n.read);
  const isLoading = agreementsLoading || kycLoading;

  // Show loading only on initial load
  if (isLoading && agreements.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <Card className="bg-gradient-to-r from-purple-600 to-purple-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  {mockExecutive.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{mockExecutive.name}</h2>
                <div className="flex items-center gap-2 text-purple-100 text-sm">
                  <span>{mockExecutive.designation}</span>
                  <span>•</span>
                  <span>{mockExecutive.email}</span>
                </div>
                <div className="text-purple-100 text-sm mt-1">
                  Reports to: {mockExecutive.reportingTo}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Button 
                variant="secondary" 
                size="sm" 
                className="relative bg-white/20 hover:bg-white/30 text-white border-white/30"
                onClick={() => setNotificationOpen(true)}
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
                    {unreadNotifications.length}
                  </span>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Documents Prepared</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockExecutive.documentsPrepared}</p>
              </div>
              <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Agreements Drafted</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockExecutive.agreementsDrafted}</p>
              </div>
              <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                <FileSignature className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Reviews Pending</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockExecutive.reviewsPending}</p>
              </div>
              <div className="p-2 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
                <Clock className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Verifications Done</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockExecutive.verificationsDone}</p>
              </div>
              <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
                <FileCheck className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="agreements">Agreements</TabsTrigger>
          <TabsTrigger value="kyc">KYC</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Workflow Notifications */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Bell className="h-5 w-5" />
                    Workflow Notifications
                  </CardTitle>
                  <CardDescription>Requests and feedback from managers</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setNotificationOpen(true)}>
                  View All
                </Button>
              </CardHeader>
              <CardContent>
                <ScrollArea className="max-h-80">
                  <div className="space-y-3">
                    {mockNotifications.slice(0, 4).map((notification) => (
                      <div 
                        key={notification.id} 
                        className={cn(
                          "flex items-start gap-3 p-3 rounded-lg border",
                          notification.read ? "bg-gray-50 dark:bg-gray-800" : "bg-blue-50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-900/30"
                        )}
                      >
                        <div className={cn(
                          "p-2 rounded-lg",
                          notification.type === 'AGREEMENT_REQUEST' && "bg-blue-100 dark:bg-blue-900/20",
                          notification.type === 'REVIEW_FEEDBACK' && "bg-orange-100 dark:bg-orange-900/20",
                          notification.type === 'KYC_TASK' && "bg-purple-100 dark:bg-purple-900/20"
                        )}>
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-medium text-gray-900 dark:text-white text-sm truncate">
                              {notification.fromName}
                            </p>
                            <Badge className={getPriorityColor(notification.priority)}>
                              {notification.priority}
                            </Badge>
                          </div>
                          <p className="text-xs text-gray-500">{notification.from}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{notification.message}</p>
                          <p className="text-xs text-gray-400 mt-1">{formatDateTime(notification.timestamp)}</p>
                        </div>
                        {!notification.read && (
                          <div className="w-2 h-2 rounded-full bg-blue-500 mt-2" />
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Document Preparation Queue */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <ClipboardList className="h-5 w-5" />
                  Document Preparation Queue
                </CardTitle>
                <CardDescription>Documents awaiting preparation</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="max-h-80">
                  <div className="space-y-3">
                    {mockDocumentQueue.filter(d => d.status !== 'COMPLETED').map((doc) => (
                      <div 
                        key={doc.id} 
                        className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                        onClick={() => { setSelectedDocument(doc); setDocumentDetailOpen(true); }}
                      >
                        <div className={cn(
                          "p-2 rounded-lg",
                          doc.priority === 'HIGH' && "bg-red-100 dark:bg-red-900/20",
                          doc.priority === 'MEDIUM' && "bg-amber-100 dark:bg-amber-900/20",
                          doc.priority === 'LOW' && "bg-green-100 dark:bg-green-900/20"
                        )}>
                          <FileText className={cn(
                            "h-4 w-4",
                            doc.priority === 'HIGH' && "text-red-600",
                            doc.priority === 'MEDIUM' && "text-amber-600",
                            doc.priority === 'LOW' && "text-green-600"
                          )} />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-gray-900 dark:text-white text-sm">{doc.customerName}</p>
                          <p className="text-xs text-gray-500">{doc.project} - {doc.unit}</p>
                          <p className="text-xs text-gray-400 mt-1">Due: {formatDate(doc.dueDate)}</p>
                        </div>
                        <Badge className={getStatusColor(doc.status)}>
                          {doc.status.replace('_', ' ')}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Task Completion Tracking */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CheckCircle className="h-5 w-5" />
                  Task Completion
                </CardTitle>
                <CardDescription>Track your daily tasks</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {mockTasks.map((task) => (
                    <div key={task.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className={cn(
                        "p-2 rounded-lg",
                        task.type === 'DOCUMENT' && "bg-blue-100 dark:bg-blue-900/20",
                        task.type === 'KYC' && "bg-purple-100 dark:bg-purple-900/20"
                      )}>
                        {task.type === 'DOCUMENT' && <FileText className="h-4 w-4 text-blue-600" />}
                        {task.type === 'KYC' && <Shield className="h-4 w-4 text-purple-600" />}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 dark:text-white text-sm">{task.title}</p>
                        <p className="text-xs text-gray-500">Related: {task.relatedTo}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getPriorityColor(task.priority)}>{task.priority}</Badge>
                        <Badge className={getStatusColor(task.status)}>{task.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  <Button className="h-auto py-4 flex-col" onClick={() => setDraftAgreementOpen(true)}>
                    <Plus className="h-5 w-5 mb-1" />
                    <span className="text-sm">Draft Agreement</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col" onClick={() => setActiveTab('kyc')}>
                    <Shield className="h-5 w-5 mb-1" />
                    <span className="text-sm">KYC Tasks</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col" onClick={() => setActiveTab('templates')}>
                    <FileText className="h-5 w-5 mb-1" />
                    <span className="text-sm">Templates</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col">
                    <Upload className="h-5 w-5 mb-1" />
                    <span className="text-sm">Upload Document</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Documents Prepared</CardTitle>
                <CardDescription>All documents prepared by you</CardDescription>
              </div>
              <div className="flex gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input placeholder="Search documents..." className="pl-10 w-64" />
                </div>
                <Button onClick={() => setDraftAgreementOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" /> New Document
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Document</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockDocuments.map((doc) => (
                    <TableRow key={doc.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-gray-400" />
                          <span className="font-medium text-gray-900 dark:text-white">{doc.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>{doc.customerName}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{doc.type.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>v{doc.version}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(doc.status)}>{doc.status}</Badge>
                      </TableCell>
                      <TableCell>{formatDate(doc.createdAt)}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4" />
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

        {/* Agreements Tab */}
        <TabsContent value="agreements" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Agreement Drafts</CardTitle>
                <CardDescription>Manage agreement drafts and revisions</CardDescription>
              </div>
              <Button onClick={() => setDraftAgreementOpen(true)}>
                <Plus className="h-4 w-4 mr-2" /> Draft New Agreement
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Agreement No.</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Project / Unit</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Manager Review</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockAgreements.map((agr) => (
                    <TableRow key={agr.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium text-gray-900 dark:text-white">{agr.agreementNumber}</TableCell>
                      <TableCell>{agr.customerName}</TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm">{agr.project}</p>
                          <p className="text-xs text-gray-500">{agr.unit}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{agr.type.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>
                        {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(agr.value)}
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(agr.status)}>{agr.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(agr.managerReview)}>{agr.managerReview}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                          {agr.status === 'DRAFT' && (
                            <Button variant="ghost" size="sm" title="Send for Review">
                              <Send className="h-4 w-4" />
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

        {/* KYC Tab */}
        <TabsContent value="kyc" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>KYC Verification Tasks</CardTitle>
                <CardDescription>Document verification tasks assigned by Legal Manager</CardDescription>
              </div>
              <div className="flex gap-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Filter status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                    <SelectItem value="COMPLETED">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {mockKYCTasks.map((kyc) => {
                  const verifiedCount = kyc.documents.filter(d => d.status === 'VERIFIED').length;
                  const totalCount = kyc.documents.length;
                  const completionPercent = (verifiedCount / totalCount) * 100;
                  
                  return (
                    <Card key={kyc.id} className="border-l-4 border-l-purple-500">
                      <CardContent className="pt-4">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                              <Shield className="h-5 w-5 text-purple-600" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-900 dark:text-white">{kyc.customerName}</p>
                              <p className="text-sm text-gray-500">{kyc.project} - {kyc.unit}</p>
                              <p className="text-xs text-gray-400 mt-1">
                                Assigned by: {kyc.assignedBy} on {formatDateTime(kyc.assignedAt)}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <div className="flex items-center gap-2">
                              <Badge className={getPriorityColor(kyc.priority)}>{kyc.priority}</Badge>
                              <Badge className={getStatusColor(kyc.status)}>{kyc.status}</Badge>
                            </div>
                            <div className="flex items-center gap-2 w-40">
                              <Progress value={completionPercent} className="h-2" />
                              <span className="text-xs text-gray-500">{verifiedCount}/{totalCount}</span>
                            </div>
                          </div>
                        </div>

                        {/* KYC Document Checklist */}
                        <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Document Checklist:</p>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                            {kyc.documents.map((doc, idx) => (
                              <div key={idx} className="flex items-center gap-2 text-sm">
                                {doc.status === 'VERIFIED' ? (
                                  <CheckCircle className="h-4 w-4 text-green-600" />
                                ) : (
                                  <Clock className="h-4 w-4 text-amber-600" />
                                )}
                                <span className={doc.status === 'VERIFIED' ? 'text-gray-600' : 'text-gray-500'}>
                                  {doc.name}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="mt-4 flex justify-end gap-2">
                          <Button variant="outline" size="sm">
                            <Eye className="h-4 w-4 mr-1" /> View Documents
                          </Button>
                          {kyc.status !== 'COMPLETED' && (
                            <Button size="sm" onClick={() => { setSelectedKYC(kyc); setKycVerificationOpen(true); }}>
                              <FileCheck className="h-4 w-4 mr-1" /> Verify
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Document Templates</CardTitle>
                <CardDescription>Standard templates for document preparation</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {mockTemplates.map((template) => (
                  <Card key={template.id} className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between">
                        <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                          <FileText className="h-5 w-5 text-purple-600" />
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem>
                              <Eye className="h-4 w-4 mr-2" /> Preview
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Download className="h-4 w-4 mr-2" /> Download
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <h4 className="font-medium text-gray-900 dark:text-white mt-3">{template.name}</h4>
                      <p className="text-sm text-gray-500 mt-1">{template.type.replace('_', ' ')}</p>
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                        <span className="text-xs text-gray-400">v{template.version}</span>
                        <Badge variant="outline">{template.status}</Badge>
                      </div>
                      <div className="mt-2 text-xs text-gray-500">
                        Used {template.usageCount} times • Updated {formatDate(template.lastUpdated)}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Notifications Dialog */}
      <Dialog open={notificationOpen} onOpenChange={setNotificationOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              All Notifications
            </DialogTitle>
            <DialogDescription>Workflow notifications and requests</DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-96">
            <div className="space-y-3">
              {mockNotifications.map((notification) => (
                <div 
                  key={notification.id} 
                  className={cn(
                    "flex items-start gap-3 p-3 rounded-lg border",
                    notification.read ? "bg-gray-50 dark:bg-gray-800" : "bg-blue-50 dark:bg-blue-900/10 border-blue-100"
                  )}
                >
                  <div className={cn(
                    "p-2 rounded-lg",
                    notification.type === 'AGREEMENT_REQUEST' && "bg-blue-100",
                    notification.type === 'REVIEW_FEEDBACK' && "bg-orange-100",
                    notification.type === 'KYC_TASK' && "bg-purple-100"
                  )}>
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium text-gray-900 dark:text-white text-sm">{notification.fromName}</p>
                      <Badge className={getPriorityColor(notification.priority)}>{notification.priority}</Badge>
                    </div>
                    <p className="text-xs text-gray-500">{notification.from}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{notification.message}</p>
                    <p className="text-xs text-gray-400 mt-1">{formatDateTime(notification.timestamp)}</p>
                    {notification.actionRequired && (
                      <Button size="sm" className="mt-2 h-7">Take Action</Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNotificationOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Draft Agreement Dialog */}
      <Dialog open={draftAgreementOpen} onOpenChange={setDraftAgreementOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSignature className="h-5 w-5" />
              Draft New Agreement
            </DialogTitle>
            <DialogDescription>Create a new agreement draft from template</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Customer Name *</Label>
                <Input placeholder="Enter customer name" />
              </div>
              <div className="space-y-2">
                <Label>Customer ID</Label>
                <Input placeholder="CUST-XXX" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Project *</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="prestige">Prestige Lakeside</SelectItem>
                    <SelectItem value="brigade">Brigade Gateway</SelectItem>
                    <SelectItem value="urban">Urban Heights</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Unit Number *</Label>
                <Input placeholder="e.g., Unit 304A" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Agreement Type *</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SALE">Sale Agreement</SelectItem>
                    <SelectItem value="NRI">NRI Sale Agreement</SelectItem>
                    <SelectItem value="AMENDMENT">Amendment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Template *</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select template" /></SelectTrigger>
                  <SelectContent>
                    {mockTemplates.map(t => (
                      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Agreement Value</Label>
                <Input type="number" placeholder="Enter value" />
              </div>
              <div className="space-y-2">
                <Label>Due Date *</Label>
                <Input type="date" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Additional Notes</Label>
              <Textarea placeholder="Any special clauses or notes..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraftAgreementOpen(false)}>Cancel</Button>
            <Button variant="secondary" onClick={() => setDraftAgreementOpen(false)}>
              <Save className="h-4 w-4 mr-2" /> Save Draft
            </Button>
            <Button onClick={() => setDraftAgreementOpen(false)}>
              <Send className="h-4 w-4 mr-2" /> Create & Send for Review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* KYC Verification Dialog */}
      <Dialog open={kycVerificationOpen} onOpenChange={setKycVerificationOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              KYC Document Verification
            </DialogTitle>
            <DialogDescription>
              {selectedKYC?.customerName} - {selectedKYC?.project}
            </DialogDescription>
          </DialogHeader>
          {selectedKYC && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Customer ID</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedKYC.customerId}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Unit</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedKYC.unit}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Due Date</p>
                  <p className="font-medium text-gray-900 dark:text-white">{formatDate(selectedKYC.dueDate)}</p>
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <h4 className="font-medium text-gray-900 dark:text-white mb-3">Document Verification Checklist</h4>
                <div className="space-y-3">
                  {selectedKYC.documents.map((doc, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Checkbox 
                          id={`doc-${idx}`} 
                          checked={doc.status === 'VERIFIED'}
                        />
                        <label htmlFor={`doc-${idx}`} className="font-medium text-gray-900 dark:text-white">
                          {doc.name}
                        </label>
                      </div>
                      <div className="flex items-center gap-2">
                        {doc.status === 'VERIFIED' ? (
                          <>
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <span className="text-sm text-green-600">Verified</span>
                            <span className="text-xs text-gray-400">on {formatDate(doc.verifiedAt!)}</span>
                          </>
                        ) : (
                          <>
                            <Clock className="h-4 w-4 text-amber-600" />
                            <span className="text-sm text-amber-600">Pending</span>
                            <Button variant="outline" size="sm">Verify</Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Verification Remarks</Label>
                <Textarea placeholder="Add any remarks or notes about the verification..." rows={2} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setKycVerificationOpen(false)}>Cancel</Button>
            <Button onClick={() => setKycVerificationOpen(false)}>
              <CheckCircle className="h-4 w-4 mr-2" /> Complete Verification
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Document Detail Dialog */}
      <Dialog open={documentDetailOpen} onOpenChange={setDocumentDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Document Details
            </DialogTitle>
          </DialogHeader>
          {selectedDocument && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Customer</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedDocument.customerName}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Project</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedDocument.project}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Unit</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedDocument.unit}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Due Date</p>
                  <p className="font-medium text-gray-900 dark:text-white">{formatDate(selectedDocument.dueDate)}</p>
                </div>
              </div>

              <div className="flex gap-2">
                <Badge className={getPriorityColor(selectedDocument.priority)}>{selectedDocument.priority}</Badge>
                <Badge className={getStatusColor(selectedDocument.status)}>{selectedDocument.status}</Badge>
              </div>

              {selectedDocument.feedback && (
                <div className="p-3 bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-900/30 rounded-lg">
                  <p className="text-sm font-medium text-orange-700 dark:text-orange-400">Feedback:</p>
                  <p className="text-sm text-orange-600 dark:text-orange-300">{selectedDocument.feedback}</p>
                </div>
              )}

              <p className="text-sm text-gray-500">
                Requested by: {selectedDocument.requestedBy}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDocumentDetailOpen(false)}>Close</Button>
            <Button onClick={() => { setDocumentDetailOpen(false); setDraftAgreementOpen(true); }}>
              <Edit className="h-4 w-4 mr-2" /> Start Working
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default LegalExecutivePortal;
