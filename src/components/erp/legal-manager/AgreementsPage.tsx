/**
 * ============================================
 * AGREEMENTS PAGE
 * ============================================
 * 
 * Purpose: Complete agreement management interface for Legal Manager
 * 
 * Features:
 * - Agreements table (booking, customer, type, status, dates)
 * - Generate agreement from template
 * - Send for signature
 * - Track signature status
 * - Upload signed agreement
 * - Agreement templates management
 * 
 * @module components/erp/legal-manager/AgreementsPage
 */

'use client';

import React, { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { useAgreements } from '@/hooks/use-erp-api';
import { Loader2 } from 'lucide-react';
import {
  FileText,
  FileSignature,
  Download,
  Eye,
  Plus,
  Search,
  Calendar,
  User,
  Building,
  CheckCircle,
  Clock,
  AlertTriangle,
  Send,
  RefreshCw,
  MoreVertical,
  PenTool,
  FileCheck,
  Copy,
  History,
  Settings,
  Edit3,
  Upload,
  XCircle,
  FileUp,
  Stamp,
  Signature,
  ClockIcon,
  Users,
  FilePlus,
  FolderOpen,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// ============================================
// TYPES
// ============================================

type AgreementType = 'SALE_DEED' | 'ALLOTMENT_LETTER' | 'BOOKING_AGREEMENT' | 'POSSESSION_LETTER' | 'AMENDMENT' | 'TRI_PARTITE';
type AgreementStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'SENT_FOR_SIGNATURE' | 'PARTIALLY_SIGNED' | 'SIGNED' | 'REGISTERED' | 'CANCELLED';

interface Signer {
  id: string;
  name: string;
  email: string;
  role: 'BUYER' | 'CO_BUYER' | 'SELLER' | 'WITNESS' | 'ATTORNEY';
  status: 'PENDING' | 'SIGNED' | 'DECLINED';
  signedAt?: Date;
  signingOrder: number;
}

interface Agreement {
  id: string;
  agreementNumber: string;
  bookingId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  projectName: string;
  unitNumber: string;
  type: AgreementType;
  status: AgreementStatus;
  totalAmount: number;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  sentForSignatureAt?: Date;
  signedAt?: Date;
  registeredAt?: Date;
  deadline: Date;
  pdfUrl?: string;
  signedPdfUrl?: string;
  signers: Signer[];
  assignedTo: string;
  notes?: string;
}

interface AgreementTemplate {
  id: string;
  name: string;
  type: AgreementType;
  version: string;
  clauseCount: number;
  isActive: boolean;
  lastUpdated: Date;
  description: string;
}

// ============================================
// MOCK DATA
// ============================================

const mockAgreements: Agreement[] = [
  {
    id: 'AGR001',
    agreementNumber: 'BA-2024-000001',
    bookingId: 'BK001',
    customerName: 'Rajesh Kumar',
    customerEmail: 'rajesh.kumar@email.com',
    customerPhone: '+91-9876543210',
    projectName: 'Prestige Lakeside',
    unitNumber: 'A-1204',
    type: 'BOOKING_AGREEMENT',
    status: 'SIGNED',
    totalAmount: 8500000,
    version: 1,
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-18'),
    sentForSignatureAt: new Date('2024-01-16'),
    signedAt: new Date('2024-01-18'),
    deadline: new Date('2024-01-20'),
    pdfUrl: '/docs/agreements/BA-2024-000001.pdf',
    signedPdfUrl: '/docs/agreements/BA-2024-000001-signed.pdf',
    signers: [
      { id: 'S1', name: 'Rajesh Kumar', email: 'rajesh@email.com', role: 'BUYER', status: 'SIGNED', signedAt: new Date('2024-01-18'), signingOrder: 1 },
      { id: 'S2', name: 'ABC Developers', email: 'legal@abc.com', role: 'SELLER', status: 'SIGNED', signedAt: new Date('2024-01-18'), signingOrder: 2 },
    ],
    assignedTo: 'Priya Sharma',
    notes: 'Standard booking agreement',
  },
  {
    id: 'AGR002',
    agreementNumber: 'BA-2024-000002',
    bookingId: 'BK002',
    customerName: 'Priya Sharma',
    customerEmail: 'priya.sharma@email.com',
    customerPhone: '+91-9876543211',
    projectName: 'Brigade Gateway',
    unitNumber: 'B-803',
    type: 'BOOKING_AGREEMENT',
    status: 'SENT_FOR_SIGNATURE',
    totalAmount: 12000000,
    version: 1,
    createdAt: new Date('2024-01-20'),
    updatedAt: new Date('2024-01-21'),
    sentForSignatureAt: new Date('2024-01-21'),
    deadline: new Date('2024-01-28'),
    pdfUrl: '/docs/agreements/BA-2024-000002.pdf',
    signers: [
      { id: 'S3', name: 'Priya Sharma', email: 'priya@email.com', role: 'BUYER', status: 'PENDING', signingOrder: 1 },
      { id: 'S4', name: 'Rahul Sharma', email: 'rahul@email.com', role: 'CO_BUYER', status: 'PENDING', signingOrder: 2 },
      { id: 'S5', name: 'ABC Developers', email: 'legal@abc.com', role: 'SELLER', status: 'SIGNED', signedAt: new Date('2024-01-21'), signingOrder: 3 },
    ],
    assignedTo: 'Rahul Verma',
  },
  {
    id: 'AGR003',
    agreementNumber: 'SD-2024-000001',
    bookingId: 'BK003',
    customerName: 'Mohammed Ali',
    customerEmail: 'mohammed.ali@email.com',
    customerPhone: '+91-9876543212',
    projectName: 'Urban Heights',
    unitNumber: 'C-1502',
    type: 'SALE_DEED',
    status: 'APPROVED',
    totalAmount: 15000000,
    version: 1,
    createdAt: new Date('2024-01-19'),
    updatedAt: new Date('2024-01-20'),
    deadline: new Date('2024-01-25'),
    pdfUrl: '/docs/agreements/SD-2024-000001.pdf',
    signers: [
      { id: 'S6', name: 'Mohammed Ali', email: 'ali@email.com', role: 'BUYER', status: 'PENDING', signingOrder: 1 },
      { id: 'S7', name: 'ABC Developers', email: 'legal@abc.com', role: 'SELLER', status: 'PENDING', signingOrder: 2 },
    ],
    assignedTo: 'Anita Desai',
  },
  {
    id: 'AGR004',
    agreementNumber: 'AL-2024-000001',
    bookingId: 'BK004',
    customerName: 'Sunita Patel',
    customerEmail: 'sunita.patel@email.com',
    customerPhone: '+91-9876543213',
    projectName: 'Prestige Lakeside',
    unitNumber: 'A-901',
    type: 'ALLOTMENT_LETTER',
    status: 'DRAFT',
    totalAmount: 5500000,
    version: 1,
    createdAt: new Date('2024-01-22'),
    updatedAt: new Date('2024-01-22'),
    deadline: new Date('2024-01-30'),
    signers: [],
    assignedTo: 'Kiran Patel',
  },
  {
    id: 'AGR005',
    agreementNumber: 'BA-2024-000003',
    bookingId: 'BK005',
    customerName: 'Vikram Desai',
    customerEmail: 'vikram.desai@email.com',
    customerPhone: '+91-9876543214',
    projectName: 'Green Valley',
    unitNumber: 'D-405',
    type: 'BOOKING_AGREEMENT',
    status: 'PARTIALLY_SIGNED',
    totalAmount: 9800000,
    version: 2,
    createdAt: new Date('2024-01-10'),
    updatedAt: new Date('2024-01-23'),
    sentForSignatureAt: new Date('2024-01-18'),
    deadline: new Date('2024-01-25'),
    pdfUrl: '/docs/agreements/BA-2024-000003.pdf',
    signers: [
      { id: 'S8', name: 'Vikram Desai', email: 'vikram@email.com', role: 'BUYER', status: 'SIGNED', signedAt: new Date('2024-01-22'), signingOrder: 1 },
      { id: 'S9', name: 'ABC Developers', email: 'legal@abc.com', role: 'SELLER', status: 'PENDING', signingOrder: 2 },
    ],
    assignedTo: 'Priya Sharma',
    notes: 'Revised version after customer request',
  },
  {
    id: 'AGR006',
    agreementNumber: 'SD-2024-000002',
    bookingId: 'BK006',
    customerName: 'Kavitha Rao',
    customerEmail: 'kavitha.rao@email.com',
    customerPhone: '+91-9876543215',
    projectName: 'Urban Heights',
    unitNumber: 'C-605',
    type: 'SALE_DEED',
    status: 'REGISTERED',
    totalAmount: 13500000,
    version: 1,
    createdAt: new Date('2024-01-05'),
    updatedAt: new Date('2024-01-15'),
    sentForSignatureAt: new Date('2024-01-08'),
    signedAt: new Date('2024-01-10'),
    registeredAt: new Date('2024-01-15'),
    deadline: new Date('2024-01-15'),
    pdfUrl: '/docs/agreements/SD-2024-000002.pdf',
    signedPdfUrl: '/docs/agreements/SD-2024-000002-signed.pdf',
    signers: [
      { id: 'S10', name: 'Kavitha Rao', email: 'kavitha@email.com', role: 'BUYER', status: 'SIGNED', signedAt: new Date('2024-01-10'), signingOrder: 1 },
      { id: 'S11', name: 'ABC Developers', email: 'legal@abc.com', role: 'SELLER', status: 'SIGNED', signedAt: new Date('2024-01-10'), signingOrder: 2 },
    ],
    assignedTo: 'Rahul Verma',
  },
  {
    id: 'AGR007',
    agreementNumber: 'TP-2024-000001',
    bookingId: 'BK007',
    customerName: 'Suresh Babu',
    customerEmail: 'suresh.babu@email.com',
    customerPhone: '+91-9876543216',
    projectName: 'Brigade Gateway',
    unitNumber: 'B-1102',
    type: 'TRI_PARTITE',
    status: 'PENDING_REVIEW',
    totalAmount: 11000000,
    version: 1,
    createdAt: new Date('2024-01-21'),
    updatedAt: new Date('2024-01-22'),
    deadline: new Date('2024-01-28'),
    pdfUrl: '/docs/agreements/TP-2024-000001.pdf',
    signers: [
      { id: 'S12', name: 'Suresh Babu', email: 'suresh@email.com', role: 'BUYER', status: 'PENDING', signingOrder: 1 },
      { id: 'S13', name: 'HDFC Bank', email: 'loans@hdfc.com', role: 'ATTORNEY', status: 'PENDING', signingOrder: 2 },
      { id: 'S14', name: 'ABC Developers', email: 'legal@abc.com', role: 'SELLER', status: 'PENDING', signingOrder: 3 },
    ],
    assignedTo: 'Anita Desai',
    notes: 'Tri-partite agreement with HDFC Bank for home loan',
  },
];

const mockTemplates: AgreementTemplate[] = [
  { id: 'TPL001', name: 'Standard Booking Agreement', type: 'BOOKING_AGREEMENT', version: '2.1', clauseCount: 24, isActive: true, lastUpdated: new Date('2024-01-01'), description: 'Standard agreement for booking residential units' },
  { id: 'TPL002', name: 'Sale Deed Template', type: 'SALE_DEED', version: '1.5', clauseCount: 32, isActive: true, lastUpdated: new Date('2024-01-05'), description: 'Final sale deed for property transfer' },
  { id: 'TPL003', name: 'Allotment Letter', type: 'ALLOTMENT_LETTER', version: '1.2', clauseCount: 12, isActive: true, lastUpdated: new Date('2024-01-10'), description: 'Initial allotment letter for booked units' },
  { id: 'TPL004', name: 'Possession Letter', type: 'POSSESSION_LETTER', version: '1.0', clauseCount: 8, isActive: true, lastUpdated: new Date('2024-01-15'), description: 'Possession handover documentation' },
  { id: 'TPL005', name: 'Tri-partite Agreement', type: 'TRI_PARTITE', version: '1.3', clauseCount: 28, isActive: true, lastUpdated: new Date('2024-01-12'), description: 'Agreement between buyer, builder, and bank' },
  { id: 'TPL006', name: 'Amendment Template', type: 'AMENDMENT', version: '1.0', clauseCount: 6, isActive: true, lastUpdated: new Date('2024-01-08'), description: 'Template for agreement amendments' },
];

// ============================================
// UTILITY FUNCTIONS
// ============================================

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const getTypeLabel = (type: AgreementType): string => {
  const labels: Record<AgreementType, string> = {
    SALE_DEED: 'Sale Deed',
    ALLOTMENT_LETTER: 'Allotment Letter',
    BOOKING_AGREEMENT: 'Booking Agreement',
    POSSESSION_LETTER: 'Possession Letter',
    AMENDMENT: 'Amendment',
    TRI_PARTITE: 'Tri-partite Agreement',
  };
  return labels[type];
};

const getStatusConfig = (status: AgreementStatus) => {
  const config: Record<AgreementStatus, { color: string; bgColor: string; icon: React.ReactNode }> = {
    DRAFT: { color: 'text-gray-700', bgColor: 'bg-gray-100', icon: <Edit3 className="h-3 w-3" /> },
    PENDING_REVIEW: { color: 'text-blue-700', bgColor: 'bg-blue-100', icon: <Clock className="h-3 w-3" /> },
    APPROVED: { color: 'text-green-700', bgColor: 'bg-green-100', icon: <CheckCircle className="h-3 w-3" /> },
    SENT_FOR_SIGNATURE: { color: 'text-yellow-700', bgColor: 'bg-yellow-100', icon: <Send className="h-3 w-3" /> },
    PARTIALLY_SIGNED: { color: 'text-orange-700', bgColor: 'bg-orange-100', icon: <PenTool className="h-3 w-3" /> },
    SIGNED: { color: 'text-green-700', bgColor: 'bg-green-100', icon: <FileCheck className="h-3 w-3" /> },
    REGISTERED: { color: 'text-emerald-700', bgColor: 'bg-emerald-100', icon: <Stamp className="h-3 w-3" /> },
    CANCELLED: { color: 'text-red-700', bgColor: 'bg-red-100', icon: <XCircle className="h-3 w-3" /> },
  };
  return config[status];
};

const getStatusBadge = (status: AgreementStatus) => {
  const config = getStatusConfig(status);
  return (
    <Badge className={`${config.bgColor} ${config.color} flex items-center gap-1`}>
      {config.icon}
      {status.replace('_', ' ')}
    </Badge>
  );
};

const getDaysRemaining = (deadline: Date): number => {
  const now = new Date();
  const diff = Math.ceil((new Date(deadline).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return diff;
};

// ============================================
// SUB-COMPONENTS
// ============================================

/**
 * Statistics Cards
 */
const StatsCards: React.FC<{ agreements: Agreement[] }> = ({ agreements }) => {
  const stats = useMemo(() => {
    const total = agreements.length;
    const drafts = agreements.filter(a => a.status === 'DRAFT').length;
    const pendingSignature = agreements.filter(a => ['SENT_FOR_SIGNATURE', 'PARTIALLY_SIGNED'].includes(a.status)).length;
    const signed = agreements.filter(a => a.status === 'SIGNED').length;
    const registered = agreements.filter(a => a.status === 'REGISTERED').length;
    const overdue = agreements.filter(a => {
      const days = getDaysRemaining(a.deadline);
      return days < 0 && !['SIGNED', 'REGISTERED', 'CANCELLED'].includes(a.status);
    }).length;

    return { total, drafts, pendingSignature, signed, registered, overdue };
  }, [agreements]);

  return (
    <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </div>
            <FileText className="h-8 w-8 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Drafts</p>
              <p className="text-2xl font-bold text-gray-600">{stats.drafts}</p>
            </div>
            <Edit3 className="h-8 w-8 text-gray-600" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Pending Signature</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.pendingSignature}</p>
            </div>
            <PenTool className="h-8 w-8 text-yellow-600" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Signed</p>
              <p className="text-2xl font-bold text-green-600">{stats.signed}</p>
            </div>
            <FileCheck className="h-8 w-8 text-green-600" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Registered</p>
              <p className="text-2xl font-bold text-emerald-600">{stats.registered}</p>
            </div>
            <Stamp className="h-8 w-8 text-emerald-600" />
          </div>
        </CardContent>
      </Card>

      <Card className={stats.overdue > 0 ? 'border-red-200 bg-red-50' : ''}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Overdue</p>
              <p className={`text-2xl font-bold ${stats.overdue > 0 ? 'text-red-600' : ''}`}>
                {stats.overdue}
              </p>
            </div>
            <AlertTriangle className={`h-8 w-8 ${stats.overdue > 0 ? 'text-red-600' : 'text-muted-foreground'}`} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

/**
 * Agreement Detail Dialog
 */
interface AgreementDetailProps {
  agreement: Agreement | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAction: (action: string, agreement: Agreement) => void;
}

const AgreementDetailDialog: React.FC<AgreementDetailProps> = ({
  agreement,
  open,
  onOpenChange,
  onAction,
}) => {
  if (!agreement) return null;

  const signedCount = agreement.signers.filter(s => s.status === 'SIGNED').length;
  const totalSigners = agreement.signers.length;
  const daysRemaining = getDaysRemaining(agreement.deadline);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSignature className="h-5 w-5" />
            {agreement.agreementNumber}
          </DialogTitle>
          <DialogDescription>
            {getTypeLabel(agreement.type)} • Version {agreement.version}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] py-4">
          <div className="space-y-6">
            {/* Status & Deadline */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {getStatusBadge(agreement.status)}
                <Badge variant="outline">{getTypeLabel(agreement.type)}</Badge>
              </div>
              <div className={`text-sm ${daysRemaining < 0 ? 'text-red-600' : daysRemaining <= 3 ? 'text-orange-600' : ''}`}>
                <Calendar className="h-4 w-4 inline mr-1" />
                {daysRemaining < 0
                  ? `${Math.abs(daysRemaining)} days overdue`
                  : `${daysRemaining} days remaining`
                }
              </div>
            </div>

            {/* Customer & Property Info */}
            <Card>
              <CardContent className="p-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Customer</p>
                    <p className="font-medium">{agreement.customerName}</p>
                    <p className="text-sm">{agreement.customerEmail}</p>
                    <p className="text-sm">{agreement.customerPhone}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Property</p>
                    <p className="font-medium">{agreement.projectName}</p>
                    <p className="text-sm">Unit {agreement.unitNumber}</p>
                    <p className="text-sm font-semibold mt-1">{formatCurrency(agreement.totalAmount)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Document Preview */}
            <div className="border rounded-lg aspect-[8.5/11] bg-muted flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="font-medium">Document Preview</p>
                <p className="text-sm">{agreement.agreementNumber}.pdf</p>
                <div className="flex gap-2 justify-center mt-4">
                  <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4 mr-2" /> Preview
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" /> Download
                  </Button>
                </div>
              </div>
            </div>

            {/* Signature Status */}
            {agreement.signers.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Signature Status</CardTitle>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">{signedCount}/{totalSigners} signed</span>
                      <Progress value={(signedCount / totalSigners) * 100} className="w-20 h-2" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Signer</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Signed At</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {agreement.signers.map((signer) => (
                        <TableRow key={signer.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Avatar className="h-7 w-7">
                                <AvatarFallback>{signer.name.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{signer.name}</p>
                                <p className="text-xs text-muted-foreground">{signer.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{signer.role}</Badge>
                          </TableCell>
                          <TableCell>
                            {signer.status === 'SIGNED' ? (
                              <Badge className="bg-green-100 text-green-700">
                                <CheckCircle className="h-3 w-3 mr-1" /> Signed
                              </Badge>
                            ) : signer.status === 'DECLINED' ? (
                              <Badge className="bg-red-100 text-red-700">
                                <XCircle className="h-3 w-3 mr-1" /> Declined
                              </Badge>
                            ) : (
                              <Badge className="bg-yellow-100 text-yellow-700">
                                <Clock className="h-3 w-3 mr-1" /> Pending
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-sm">
                            {signer.signedAt ? new Date(signer.signedAt).toLocaleDateString() : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

            {/* Notes */}
            {agreement.notes && (
              <Alert>
                <FileText className="h-4 w-4" />
                <AlertTitle>Notes</AlertTitle>
                <AlertDescription>{agreement.notes}</AlertDescription>
              </Alert>
            )}

            {/* Timeline */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Timeline</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm">
                    <div className="h-2 w-2 rounded-full bg-primary" />
                    <span className="text-muted-foreground">Created:</span>
                    <span>{new Date(agreement.createdAt).toLocaleString()}</span>
                  </div>
                  {agreement.sentForSignatureAt && (
                    <div className="flex items-center gap-3 text-sm">
                      <div className="h-2 w-2 rounded-full bg-yellow-500" />
                      <span className="text-muted-foreground">Sent for Signature:</span>
                      <span>{new Date(agreement.sentForSignatureAt).toLocaleString()}</span>
                    </div>
                  )}
                  {agreement.signedAt && (
                    <div className="flex items-center gap-3 text-sm">
                      <div className="h-2 w-2 rounded-full bg-green-500" />
                      <span className="text-muted-foreground">Fully Signed:</span>
                      <span>{new Date(agreement.signedAt).toLocaleString()}</span>
                    </div>
                  )}
                  {agreement.registeredAt && (
                    <div className="flex items-center gap-3 text-sm">
                      <div className="h-2 w-2 rounded-full bg-emerald-500" />
                      <span className="text-muted-foreground">Registered:</span>
                      <span>{new Date(agreement.registeredAt).toLocaleString()}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </ScrollArea>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          {agreement.status === 'DRAFT' && (
            <>
              <Button variant="outline" onClick={() => onAction('edit', agreement)}>
                <Edit3 className="h-4 w-4 mr-2" /> Edit
              </Button>
              <Button onClick={() => onAction('approve', agreement)}>
                <CheckCircle className="h-4 w-4 mr-2" /> Approve
              </Button>
            </>
          )}
          {agreement.status === 'APPROVED' && (
            <Button onClick={() => onAction('send', agreement)}>
              <Send className="h-4 w-4 mr-2" /> Send for Signature
            </Button>
          )}
          {agreement.status === 'SIGNED' && (
            <Button onClick={() => onAction('register', agreement)}>
              <Stamp className="h-4 w-4 mr-2" /> Mark as Registered
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/**
 * Generate Agreement Dialog
 */
interface GenerateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templates: AgreementTemplate[];
  onGenerate: (data: { bookingId: string; templateId: string }) => void;
}

const GenerateAgreementDialog: React.FC<GenerateDialogProps> = ({
  open,
  onOpenChange,
  templates,
  onGenerate,
}) => {
  const [selectedBooking, setSelectedBooking] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('');

  const handleGenerate = () => {
    if (!selectedBooking || !selectedTemplate) return;
    onGenerate({ bookingId: selectedBooking, templateId: selectedTemplate });
    setSelectedBooking('');
    setSelectedTemplate('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FilePlus className="h-5 w-5" />
            Generate Agreement
          </DialogTitle>
          <DialogDescription>
            Create a new agreement from template
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Select Booking</label>
            <Select value={selectedBooking} onValueChange={setSelectedBooking}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a booking" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="BK001">BK001 - Rajesh Kumar (Prestige Lakeside A-1204)</SelectItem>
                <SelectItem value="BK002">BK002 - Priya Sharma (Brigade Gateway B-803)</SelectItem>
                <SelectItem value="BK003">BK003 - Mohammed Ali (Urban Heights C-1502)</SelectItem>
                <SelectItem value="BK004">BK004 - Sunita Patel (Prestige Lakeside A-901)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Agreement Type</label>
            <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
              <SelectTrigger>
                <SelectValue placeholder="Choose agreement type" />
              </SelectTrigger>
              <SelectContent>
                {templates.filter(t => t.isActive).map(template => (
                  <SelectItem key={template.id} value={template.id}>
                    <div className="flex items-center justify-between w-full">
                      <span>{template.name}</span>
                      <Badge variant="outline" className="ml-2">v{template.version}</Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedTemplate && (
              <p className="text-xs text-muted-foreground">
                {templates.find(t => t.id === selectedTemplate)?.description}
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleGenerate} disabled={!selectedBooking || !selectedTemplate}>
            <FileText className="h-4 w-4 mr-2" /> Generate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/**
 * Upload Signed Dialog
 */
interface UploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agreement: Agreement | null;
  onUpload: (file: File) => void;
}

const UploadSignedDialog: React.FC<UploadDialogProps> = ({
  open,
  onOpenChange,
  agreement,
  onUpload,
}) => {
  const [file, setFile] = useState<File | null>(null);

  if (!agreement) return null;

  const handleUpload = () => {
    if (!file) return;
    onUpload(file);
    setFile(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Signed Agreement
          </DialogTitle>
          <DialogDescription>
            {agreement.agreementNumber} - {agreement.customerName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="border-2 border-dashed rounded-lg p-8 text-center">
            <input
              type="file"
              id="file-upload"
              className="hidden"
              accept=".pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <label htmlFor="file-upload" className="cursor-pointer">
              <FileUp className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              {file ? (
                <div>
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              ) : (
                <div>
                  <p className="font-medium">Drop signed PDF here</p>
                  <p className="text-sm text-muted-foreground">or click to browse</p>
                </div>
              )}
            </label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleUpload} disabled={!file}>
            <Upload className="h-4 w-4 mr-2" /> Upload
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============================================
// MAIN COMPONENT
// ============================================

export default function AgreementsPage() {
  const [activeTab, setActiveTab] = useState('agreements');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [detailOpen, setDetailOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedAgreement, setSelectedAgreement] = useState<Agreement | null>(null);
  const [agreements, setAgreements] = useState<Agreement[]>(mockAgreements);
  const [useRealData, setUseRealData] = useState(false);
  const { toast } = useToast();

  // Fetch real data from API
  const { data: agreementsData, isLoading, refetch: refetchAgreements } = useAgreements({ limit: 50 });

  // Update agreements when API data loads
  React.useEffect(() => {
    if (agreementsData?.agreements && agreementsData.agreements.length > 0) {
      const apiAgreements = agreementsData.agreements.map((a: { id: string; agreementNumber?: string; customerName?: string; projectName?: string; type: string; status: string; createdAt: string; dueDate?: string }) => ({
        id: a.id,
        agreementNumber: a.agreementNumber || `AGR-${a.id}`,
        customerName: a.customerName || 'Customer',
        projectName: a.projectName || 'Project',
        type: a.type,
        status: a.status,
        createdAt: a.createdAt,
        dueDate: a.dueDate,
      }));
      setAgreements(apiAgreements);
      setUseRealData(true);
    }
  }, [agreementsData]);

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  // Filter agreements
  const filteredAgreements = agreements.filter(a => {
    const matchesSearch = a.agreementNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.projectName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchesType = typeFilter === 'all' || a.type === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  });

  const handleAction = (action: string, agreement: Agreement) => {
    setSelectedAgreement(agreement);

    switch (action) {
      case 'view':
        setDetailOpen(true);
        break;
      case 'edit':
        toast({ title: 'Edit Mode', description: 'Opening agreement editor...' });
        break;
      case 'approve':
        toast({ title: 'Agreement Approved', description: `${agreement.agreementNumber} has been approved for signature.` });
        setDetailOpen(false);
        break;
      case 'send':
        toast({ title: 'Sent for Signature', description: `${agreement.agreementNumber} has been sent to signers.` });
        setDetailOpen(false);
        break;
      case 'register':
        toast({ title: 'Registration Complete', description: `${agreement.agreementNumber} has been marked as registered.` });
        setDetailOpen(false);
        break;
      case 'upload':
        setUploadOpen(true);
        break;
      case 'download':
        toast({ title: 'Downloading', description: `Downloading ${agreement.agreementNumber}.pdf` });
        break;
    }
  };

  const handleGenerate = (data: { bookingId: string; templateId: string }) => {
    toast({
      title: 'Agreement Generated',
      description: `New agreement created for booking ${data.bookingId}`,
    });
  };

  const handleUpload = (file: File) => {
    toast({
      title: 'File Uploaded',
      description: `${file.name} has been uploaded successfully`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <FileSignature className="h-6 w-6" />
            Agreement Management
          </h2>
          <p className="text-muted-foreground">
            Generate, sign, and manage property agreements
          </p>
        </div>
        <Button onClick={() => setGenerateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Generate Agreement
        </Button>
      </div>

      {/* Statistics */}
      <StatsCards agreements={mockAgreements} />

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="agreements">All Agreements</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="tracking">Signature Tracking</TabsTrigger>
        </TabsList>

        {/* Agreements Tab */}
        <TabsContent value="agreements" className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search agreements..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-44">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="PENDING_REVIEW">Pending Review</SelectItem>
                <SelectItem value="APPROVED">Approved</SelectItem>
                <SelectItem value="SENT_FOR_SIGNATURE">Sent for Signature</SelectItem>
                <SelectItem value="PARTIALLY_SIGNED">Partially Signed</SelectItem>
                <SelectItem value="SIGNED">Signed</SelectItem>
                <SelectItem value="REGISTERED">Registered</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full md:w-44">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="BOOKING_AGREEMENT">Booking Agreement</SelectItem>
                <SelectItem value="SALE_DEED">Sale Deed</SelectItem>
                <SelectItem value="ALLOTMENT_LETTER">Allotment Letter</SelectItem>
                <SelectItem value="POSSESSION_LETTER">Possession Letter</SelectItem>
                <SelectItem value="TRI_PARTITE">Tri-partite</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Agreements Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Agreement</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Deadline</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAgreements.map((agreement) => {
                    const daysRemaining = getDaysRemaining(agreement.deadline);
                    return (
                      <TableRow key={agreement.id} className="cursor-pointer hover:bg-muted/50">
                        <TableCell>
                          <div>
                            <p className="font-medium">{agreement.agreementNumber}</p>
                            <p className="text-xs text-muted-foreground">v{agreement.version}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-7 w-7">
                              <AvatarFallback>{agreement.customerName.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{agreement.customerName}</p>
                              <p className="text-xs text-muted-foreground">{agreement.unitNumber}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{agreement.projectName}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{getTypeLabel(agreement.type)}</Badge>
                        </TableCell>
                        <TableCell className="font-medium">{formatCurrency(agreement.totalAmount)}</TableCell>
                        <TableCell>{getStatusBadge(agreement.status)}</TableCell>
                        <TableCell>
                          <div className={`text-sm ${daysRemaining < 0 ? 'text-red-600 font-medium' : daysRemaining <= 3 ? 'text-orange-600' : ''}`}>
                            {new Date(agreement.deadline).toLocaleDateString()}
                            {daysRemaining < 0 && <span className="block text-xs">Overdue</span>}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button size="sm" variant="ghost" onClick={() => handleAction('view', agreement)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button size="sm" variant="ghost">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleAction('download', agreement)}>
                                  <Download className="h-4 w-4 mr-2" /> Download
                                </DropdownMenuItem>
                                {agreement.status === 'DRAFT' && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => handleAction('edit', agreement)}>
                                      <Edit3 className="h-4 w-4 mr-2" /> Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleAction('approve', agreement)}>
                                      <CheckCircle className="h-4 w-4 mr-2" /> Approve
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {agreement.status === 'APPROVED' && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => handleAction('send', agreement)}>
                                      <Send className="h-4 w-4 mr-2" /> Send for Signature
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {['SENT_FOR_SIGNATURE', 'PARTIALLY_SIGNED'].includes(agreement.status) && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => handleAction('upload', agreement)}>
                                      <Upload className="h-4 w-4 mr-2" /> Upload Signed
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {agreement.status === 'SIGNED' && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => handleAction('register', agreement)}>
                                      <Stamp className="h-4 w-4 mr-2" /> Mark Registered
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {filteredAgreements.length === 0 && (
                <div className="text-center py-12">
                  <FolderOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No agreements found matching your criteria</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates" className="space-y-4">
          <div className="flex justify-end">
            <Button>
              <Plus className="h-4 w-4 mr-2" /> New Template
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Template Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead>Clauses</TableHead>
                    <TableHead>Last Updated</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockTemplates.map((template) => (
                    <TableRow key={template.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{template.name}</p>
                          <p className="text-xs text-muted-foreground">{template.description}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{getTypeLabel(template.type)}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">v{template.version}</Badge>
                      </TableCell>
                      <TableCell>{template.clauseCount} clauses</TableCell>
                      <TableCell>{new Date(template.lastUpdated).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge className={template.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}>
                          {template.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          <Edit3 className="h-4 w-4 mr-2" /> Edit
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Copy className="h-4 w-4 mr-2" /> Clone
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Signature Tracking Tab */}
        <TabsContent value="tracking" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Signatures</CardTitle>
              <CardDescription>Track agreements waiting for digital signatures</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {mockAgreements
                  .filter(a => ['SENT_FOR_SIGNATURE', 'PARTIALLY_SIGNED'].includes(a.status))
                  .map((agreement) => {
                    const signedCount = agreement.signers.filter(s => s.status === 'SIGNED').length;
                    const totalSigners = agreement.signers.length;

                    return (
                      <div key={agreement.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-4">
                          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Signature className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="font-medium">{agreement.agreementNumber}</p>
                            <p className="text-sm text-muted-foreground">
                              {agreement.customerName} • {agreement.projectName} {agreement.unitNumber}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-6">
                          <div className="text-right">
                            <p className="text-sm font-medium">
                              {signedCount}/{totalSigners} Signed
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Progress value={(signedCount / totalSigners) * 100} className="w-24 h-2" />
                              <span className="text-xs text-muted-foreground">
                                {Math.round((signedCount / totalSigners) * 100)}%
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-muted-foreground">Sent</p>
                            <p className="text-sm">
                              {agreement.sentForSignatureAt ? new Date(agreement.sentForSignatureAt).toLocaleDateString() : '-'}
                            </p>
                          </div>
                          <Button size="sm" onClick={() => handleAction('view', agreement)}>
                            <Eye className="h-4 w-4 mr-2" /> Track
                          </Button>
                        </div>
                      </div>
                    );
                  })}

                {mockAgreements.filter(a => ['SENT_FOR_SIGNATURE', 'PARTIALLY_SIGNED'].includes(a.status)).length === 0 && (
                  <div className="text-center py-12">
                    <CheckCircle className="h-12 w-12 mx-auto text-green-500 mb-4" />
                    <p className="text-muted-foreground">No agreements pending signature</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <AgreementDetailDialog
        agreement={selectedAgreement}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onAction={handleAction}
      />

      <GenerateAgreementDialog
        open={generateOpen}
        onOpenChange={setGenerateOpen}
        templates={mockTemplates}
        onGenerate={handleGenerate}
      />

      <UploadSignedDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        agreement={selectedAgreement}
        onUpload={handleUpload}
      />
    </div>
  );
}
