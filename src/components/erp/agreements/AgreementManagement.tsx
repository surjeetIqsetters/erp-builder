/**
 * ============================================
 * AGREEMENT MANAGEMENT COMPONENT
 * ============================================
 * 
 * Purpose: UI for agreement generation, digital signature, and management
 * 
 * Features:
 * - Agreement template management
 * - Dynamic clause configuration
 * - PDF preview and generation
 * - Digital signature workflow
 * - Amendment tracking
 * 
 * @module components/erp/agreements/AgreementManagement
 */

'use client';

import React, { useState, useMemo, useEffect } from 'react';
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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { useAgreements } from '@/hooks/use-erp-api';
import { Skeleton } from '@/components/ui/skeleton';
import {
  FileText,
  FileSignature,
  Download,
  Eye,
  Plus,
  Search,
  Filter,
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
  FileX,
  Copy,
  History,
  Settings,
  Edit3,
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

type AgreementType = 'SALE_DEED' | 'ALLOTMENT_LETTER' | 'BOOKING_AGREEMENT' | 'POSSESSION_LETTER' | 'AMENDMENT';
type AgreementStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'SENT_FOR_SIGNATURE' | 'SIGNED' | 'REGISTERED' | 'CANCELLED';

interface Agreement {
  id: string;
  agreementNumber: string;
  bookingId: string;
  type: AgreementType;
  status: AgreementStatus;
  customerName: string;
  projectName: string;
  unitNumber: string;
  totalAmount: number;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  signedAt?: Date;
  registeredAt?: Date;
  pdfUrl?: string;
  signedPdfUrl?: string;
  signers: Signer[];
}

interface Signer {
  name: string;
  email: string;
  role: 'BUYER' | 'CO_BUYER' | 'SELLER' | 'WITNESS';
  status: 'PENDING' | 'SIGNED' | 'DECLINED';
  signedAt?: Date;
}

interface AgreementTemplate {
  id: string;
  name: string;
  type: AgreementType;
  version: string;
  clauseCount: number;
  isActive: boolean;
  lastUpdated: Date;
}

// ============================================
// MOCK DATA
// ============================================

const mockAgreements: Agreement[] = [
  {
    id: 'AGR001',
    agreementNumber: 'BA-2024-000001',
    bookingId: 'BK001',
    type: 'BOOKING_AGREEMENT',
    status: 'SIGNED',
    customerName: 'Rajesh Kumar',
    projectName: 'Green Valley Residency',
    unitNumber: 'A-101',
    totalAmount: 8500000,
    version: 1,
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-18'),
    signedAt: new Date('2024-01-18'),
    pdfUrl: '/documents/agreements/BA-2024-000001.pdf',
    signedPdfUrl: '/documents/agreements/BA-2024-000001-signed.pdf',
    signers: [
      { name: 'Rajesh Kumar', email: 'rajesh@email.com', role: 'BUYER', status: 'SIGNED', signedAt: new Date('2024-01-18') },
      { name: 'ABC Developers', email: 'legal@abc.com', role: 'SELLER', status: 'SIGNED', signedAt: new Date('2024-01-18') },
    ],
  },
  {
    id: 'AGR002',
    agreementNumber: 'BA-2024-000002',
    bookingId: 'BK002',
    type: 'BOOKING_AGREEMENT',
    status: 'SENT_FOR_SIGNATURE',
    customerName: 'Priya Sharma',
    projectName: 'Sunrise Heights',
    unitNumber: 'B-205',
    totalAmount: 12000000,
    version: 1,
    createdAt: new Date('2024-01-20'),
    updatedAt: new Date('2024-01-21'),
    pdfUrl: '/documents/agreements/BA-2024-000002.pdf',
    signers: [
      { name: 'Priya Sharma', email: 'priya@email.com', role: 'BUYER', status: 'PENDING' },
      { name: 'ABC Developers', email: 'legal@abc.com', role: 'SELLER', status: 'SIGNED', signedAt: new Date('2024-01-21') },
    ],
  },
  {
    id: 'AGR003',
    agreementNumber: 'SD-2024-000001',
    bookingId: 'BK003',
    type: 'SALE_DEED',
    status: 'APPROVED',
    customerName: 'Mohammed Ali',
    projectName: 'Green Valley Residency',
    unitNumber: 'C-302',
    totalAmount: 15000000,
    version: 1,
    createdAt: new Date('2024-01-19'),
    updatedAt: new Date('2024-01-20'),
    pdfUrl: '/documents/agreements/SD-2024-000001.pdf',
    signers: [
      { name: 'Mohammed Ali', email: 'ali@email.com', role: 'BUYER', status: 'PENDING' },
      { name: 'ABC Developers', email: 'legal@abc.com', role: 'SELLER', status: 'PENDING' },
    ],
  },
  {
    id: 'AGR004',
    agreementNumber: 'AL-2024-000001',
    bookingId: 'BK004',
    type: 'ALLOTMENT_LETTER',
    status: 'DRAFT',
    customerName: 'Sunita Patel',
    projectName: 'Lakeview Apartments',
    unitNumber: 'D-401',
    totalAmount: 5500000,
    version: 1,
    createdAt: new Date('2024-01-22'),
    updatedAt: new Date('2024-01-22'),
    signers: [],
  },
];

const mockTemplates: AgreementTemplate[] = [
  { id: 'TPL001', name: 'Standard Booking Agreement', type: 'BOOKING_AGREEMENT', version: '2.1', clauseCount: 24, isActive: true, lastUpdated: new Date('2024-01-01') },
  { id: 'TPL002', name: 'Sale Deed Template', type: 'SALE_DEED', version: '1.5', clauseCount: 32, isActive: true, lastUpdated: new Date('2024-01-05') },
  { id: 'TPL003', name: 'Allotment Letter', type: 'ALLOTMENT_LETTER', version: '1.2', clauseCount: 12, isActive: true, lastUpdated: new Date('2024-01-10') },
  { id: 'TPL004', name: 'Possession Letter', type: 'POSSESSION_LETTER', version: '1.0', clauseCount: 8, isActive: true, lastUpdated: new Date('2024-01-15') },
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

const getStatusBadge = (status: AgreementStatus) => {
  const config: Record<AgreementStatus, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; color: string }> = {
    DRAFT: { variant: 'outline', color: 'text-gray-600' },
    PENDING_REVIEW: { variant: 'secondary', color: 'text-blue-600' },
    APPROVED: { variant: 'default', color: 'text-green-600' },
    SENT_FOR_SIGNATURE: { variant: 'default', color: 'text-yellow-600' },
    SIGNED: { variant: 'default', color: 'text-green-600' },
    REGISTERED: { variant: 'default', color: 'text-emerald-600' },
    CANCELLED: { variant: 'destructive', color: 'text-red-600' },
  };
  const { variant } = config[status];
  return <Badge variant={variant}>{status.replace('_', ' ')}</Badge>;
};

const getTypeLabel = (type: AgreementType): string => {
  const labels: Record<AgreementType, string> = {
    SALE_DEED: 'Sale Deed',
    ALLOTMENT_LETTER: 'Allotment Letter',
    BOOKING_AGREEMENT: 'Booking Agreement',
    POSSESSION_LETTER: 'Possession Letter',
    AMENDMENT: 'Amendment',
  };
  return labels[type];
};

// ============================================
// SUB-COMPONENTS
// ============================================

/**
 * Statistics Cards
 */
const StatsCards: React.FC = () => (
  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Total Agreements</p>
            <p className="text-2xl font-bold">156</p>
          </div>
          <FileText className="h-8 w-8 text-muted-foreground" />
        </div>
      </CardContent>
    </Card>

    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Pending Signature</p>
            <p className="text-2xl font-bold text-yellow-600">12</p>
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
            <p className="text-2xl font-bold text-green-600">98</p>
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
            <p className="text-2xl font-bold text-emerald-600">45</p>
          </div>
          <CheckCircle className="h-8 w-8 text-emerald-600" />
        </div>
      </CardContent>
    </Card>

    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Drafts</p>
            <p className="text-2xl font-bold text-gray-600">23</p>
          </div>
          <Edit3 className="h-8 w-8 text-gray-600" />
        </div>
      </CardContent>
    </Card>
  </div>
);

/**
 * Agreement Card
 */
interface AgreementCardProps {
  agreement: Agreement;
  onAction: (action: string, agreement: Agreement) => void;
}

const AgreementCard: React.FC<AgreementCardProps> = ({ agreement, onAction }) => {
  const signedCount = agreement.signers.filter(s => s.status === 'SIGNED').length;
  const totalSigners = agreement.signers.length;
  const signatureProgress = totalSigners > 0 ? (signedCount / totalSigners) * 100 : 0;

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-semibold">{agreement.agreementNumber}</h4>
              {getStatusBadge(agreement.status)}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {getTypeLabel(agreement.type)} • Version {agreement.version}
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onAction('view', agreement)}>
                <Eye className="h-4 w-4 mr-2" />View Details
              </DropdownMenuItem>
              {agreement.pdfUrl && (
                <DropdownMenuItem onClick={() => onAction('download', agreement)}>
                  <Download className="h-4 w-4 mr-2" />Download PDF
                </DropdownMenuItem>
              )}
              {agreement.status === 'DRAFT' && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => onAction('edit', agreement)}>
                    <Edit3 className="h-4 w-4 mr-2" />Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onAction('approve', agreement)}>
                    <CheckCircle className="h-4 w-4 mr-2" />Approve
                  </DropdownMenuItem>
                </>
              )}
              {agreement.status === 'APPROVED' && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => onAction('send', agreement)}>
                    <Send className="h-4 w-4 mr-2" />Send for Signature
                  </DropdownMenuItem>
                </>
              )}
              {agreement.status === 'SIGNED' && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => onAction('register', agreement)}>
                    <FileCheck className="h-4 w-4 mr-2" />Mark as Registered
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <p className="text-muted-foreground">Customer</p>
              <p className="font-medium">{agreement.customerName}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Unit</p>
              <p className="font-medium">{agreement.projectName} - {agreement.unitNumber}</p>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Agreement Value</span>
            <span className="font-semibold">{formatCurrency(agreement.totalAmount)}</span>
          </div>

          {agreement.signers.length > 0 && (
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-muted-foreground">Signatures</span>
                <span>{signedCount}/{totalSigners}</span>
              </div>
              <Progress value={signatureProgress} className="h-2" />
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t text-xs text-muted-foreground">
            <span>Created: {new Date(agreement.createdAt).toLocaleDateString()}</span>
            {agreement.signedAt && (
              <span className="text-green-600">
                Signed: {new Date(agreement.signedAt).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// ============================================
// MAIN COMPONENT
// ============================================

export default function AgreementManagement() {
  const [activeTab, setActiveTab] = useState('agreements');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [selectedAgreement, setSelectedAgreement] = useState<Agreement | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [selectedBooking, setSelectedBooking] = useState<string>('');
  const [agreements, setAgreements] = useState<Agreement[]>([]);
  const [useRealData, setUseRealData] = useState(false);
  const { toast } = useToast();

  // Fetch real data from API
  const { data: agreementsData, isLoading } = useAgreements({
    status: statusFilter !== 'all' ? statusFilter : undefined,
    limit: 50
  });

  // Update data when API loads
  useEffect(() => {
    if (agreementsData?.agreements) {
      // Map API response to local Agreement type
      const mappedAgreements: Agreement[] = agreementsData.agreements.map((a: any) => ({
        id: a.id,
        agreementNumber: a.agreementNumber,
        bookingId: a.bookingId,
        type: a.type || 'BOOKING_AGREEMENT',
        status: mapApiStatus(a.status),
        customerName: a.customerName || a.customer?.name || 'Unknown',
        projectName: a.projectName || a.property?.project?.name || 'Unknown',
        unitNumber: a.unitNumber || a.property?.unitNumber || '-',
        totalAmount: a.totalAmount || 0,
        version: a.version || 1,
        createdAt: new Date(a.createdAt),
        updatedAt: new Date(a.updatedAt || a.createdAt),
        signedAt: a.signedAt ? new Date(a.signedAt) : undefined,
        registeredAt: a.registeredAt ? new Date(a.registeredAt) : undefined,
        pdfUrl: a.pdfUrl,
        signedPdfUrl: a.signedPdfUrl,
        signers: a.signers || [],
      }));
      setAgreements(mappedAgreements);
      setUseRealData(true);
    }
  }, [agreementsData]);

  // Map API status to local status
  const mapApiStatus = (status: string): AgreementStatus => {
    const statusMap: Record<string, AgreementStatus> = {
      'DRAFT': 'DRAFT',
      'PENDING': 'PENDING_REVIEW',
      'PENDING_REVIEW': 'PENDING_REVIEW',
      'APPROVED': 'APPROVED',
      'SENT': 'SENT_FOR_SIGNATURE',
      'SENT_FOR_SIGNATURE': 'SENT_FOR_SIGNATURE',
      'SIGNED': 'SIGNED',
      'EXECUTED': 'SIGNED',
      'REGISTERED': 'REGISTERED',
      'CANCELLED': 'CANCELLED',
    };
    return statusMap[status] || 'DRAFT';
  };

  // Filter agreements
  const filteredAgreements = useMemo(() => {
    const sourceData = useRealData ? agreements : mockAgreements;
    return sourceData.filter(a => {
      const matchesSearch = a.agreementNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.projectName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
      const matchesType = typeFilter === 'all' || a.type === typeFilter;
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [agreements, useRealData, searchQuery, statusFilter, typeFilter]);

  const handleAction = (action: string, agreement: Agreement) => {
    setSelectedAgreement(agreement);

    switch (action) {
      case 'view':
        setPreviewDialogOpen(true);
        break;
      case 'download':
        toast({ title: 'Downloading PDF', description: `Downloading ${agreement.agreementNumber}.pdf` });
        break;
      case 'approve':
        toast({ title: 'Agreement Approved', description: 'The agreement has been approved for signature.' });
        break;
      case 'send':
        toast({ title: 'Sent for Signature', description: 'Agreement has been sent to all signers.' });
        break;
      case 'register':
        toast({ title: 'Registration Complete', description: 'Agreement has been marked as registered.' });
        break;
    }
  };

  const handleCreateAgreement = () => {
    if (!selectedBooking || !selectedTemplate) {
      toast({ title: 'Missing Information', description: 'Please select a booking and template.', variant: 'destructive' });
      return;
    }

    toast({ title: 'Agreement Created', description: 'New agreement has been created successfully.' });
    setCreateDialogOpen(false);
    setSelectedBooking('');
    setSelectedTemplate('');
  };

  // Show loading skeleton on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-10 w-40" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <FileSignature className="h-6 w-6" />
            Agreement Management
            {useRealData && (
              <Badge variant="outline" className="ml-2 text-xs">Live Data</Badge>
            )}
          </h2>
          <p className="text-muted-foreground">
            Generate, sign, and manage property agreements
          </p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Agreement
        </Button>
      </div>

      {/* Statistics */}
      <StatsCards />

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="agreements">Agreements</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="signatures">Digital Signatures</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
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
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="APPROVED">Approved</SelectItem>
                <SelectItem value="SENT_FOR_SIGNATURE">Sent for Signature</SelectItem>
                <SelectItem value="SIGNED">Signed</SelectItem>
                <SelectItem value="REGISTERED">Registered</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="BOOKING_AGREEMENT">Booking Agreement</SelectItem>
                <SelectItem value="SALE_DEED">Sale Deed</SelectItem>
                <SelectItem value="ALLOTMENT_LETTER">Allotment Letter</SelectItem>
                <SelectItem value="POSSESSION_LETTER">Possession Letter</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Agreements Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAgreements.map(agreement => (
              <AgreementCard key={agreement.id} agreement={agreement} onAction={handleAction} />
            ))}
          </div>

          {filteredAgreements.length === 0 && (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No agreements found matching your criteria</p>
            </div>
          )}
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates" className="space-y-4">
          <div className="flex justify-end">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Template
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
                  {mockTemplates.map(template => (
                    <TableRow key={template.id}>
                      <TableCell className="font-medium">{template.name}</TableCell>
                      <TableCell>{getTypeLabel(template.type)}</TableCell>
                      <TableCell>
                        <Badge variant="outline">v{template.version}</Badge>
                      </TableCell>
                      <TableCell>{template.clauseCount} clauses</TableCell>
                      <TableCell>{new Date(template.lastUpdated).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge variant={template.isActive ? 'default' : 'secondary'}>
                          {template.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          <Edit3 className="h-4 w-4 mr-2" />
                          Edit
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Copy className="h-4 w-4 mr-2" />
                          Clone
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Digital Signatures Tab */}
        <TabsContent value="signatures" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Signatures</CardTitle>
              <CardDescription>Agreements waiting for digital signatures</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {mockAgreements
                  .filter(a => a.status === 'SENT_FOR_SIGNATURE')
                  .map(agreement => (
                    <div key={agreement.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">{agreement.agreementNumber}</p>
                        <p className="text-sm text-muted-foreground">
                          {agreement.customerName} - {agreement.projectName} {agreement.unitNumber}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-medium">
                            {agreement.signers.filter(s => s.status === 'SIGNED').length}/{agreement.signers.length} Signed
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Sent {new Date(agreement.updatedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <Button size="sm">
                          <Eye className="h-4 w-4 mr-2" />
                          Track
                        </Button>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Signature Settings</CardTitle>
              <CardDescription>Configure digital signature provider</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">DocuSign Integration</p>
                  <p className="text-sm text-muted-foreground">Enterprise digital signature provider</p>
                </div>
                <Badge>Connected</Badge>
              </div>
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">eMudhra eSign</p>
                  <p className="text-sm text-muted-foreground">Indian Government approved eSign service</p>
                </div>
                <Badge variant="outline">Configure</Badge>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Agreement Settings</CardTitle>
              <CardDescription>Configure default values and workflows</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Default Signature Expiry (Hours)</label>
                <Input type="number" defaultValue={72} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Auto-approve Draft Agreements</label>
                <div className="flex items-center gap-2">
                  <Checkbox id="auto-approve" />
                  <label htmlFor="auto-approve" className="text-sm">Enable auto-approval for verified customers</label>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Stamp Duty State</label>
                <Select defaultValue="Maharashtra">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Maharashtra">Maharashtra (6%)</SelectItem>
                    <SelectItem value="Karnataka">Karnataka (5.6%)</SelectItem>
                    <SelectItem value="Delhi">Delhi (6%)</SelectItem>
                    <SelectItem value="Tamil Nadu">Tamil Nadu (7%)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Agreement Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create New Agreement</DialogTitle>
            <DialogDescription>Generate an agreement from booking and template</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Select Booking</label>
              <Select value={selectedBooking} onValueChange={setSelectedBooking}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a booking" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BK001">BK001 - Rajesh Kumar (A-101)</SelectItem>
                  <SelectItem value="BK002">BK002 - Priya Sharma (B-205)</SelectItem>
                  <SelectItem value="BK003">BK003 - Mohammed Ali (C-302)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Agreement Type</label>
              <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                <SelectTrigger>
                  <SelectValue placeholder="Select agreement type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BOOKING_AGREEMENT">Booking Agreement</SelectItem>
                  <SelectItem value="SALE_DEED">Sale Deed</SelectItem>
                  <SelectItem value="ALLOTMENT_LETTER">Allotment Letter</SelectItem>
                  <SelectItem value="POSSESSION_LETTER">Possession Letter</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateAgreement}>
              <FileText className="h-4 w-4 mr-2" />
              Generate Agreement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
        <DialogContent className="sm:max-w-[800px] max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Agreement Preview</DialogTitle>
            <DialogDescription>
              {selectedAgreement?.agreementNumber} - {selectedAgreement?.customerName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4 overflow-y-auto">
            {/* Document Preview */}
            <div className="aspect-[8.5/11] bg-white border rounded-lg p-8 shadow-sm">
              <div className="text-center mb-6">
                <h2 className="text-xl font-bold uppercase">Booking Agreement</h2>
                <p className="text-sm text-muted-foreground">Agreement Number: {selectedAgreement?.agreementNumber}</p>
              </div>
              <div className="space-y-4 text-sm">
                <p><strong>This Booking Agreement</strong> is made on this day between:</p>
                <p><strong>The Seller:</strong> ABC Developers Pvt. Ltd.</p>
                <p><strong>The Buyer:</strong> {selectedAgreement?.customerName}</p>
                <p><strong>Property:</strong> {selectedAgreement?.projectName}, Unit {selectedAgreement?.unitNumber}</p>
                <p><strong>Agreement Value:</strong> {selectedAgreement?.totalAmount ? formatCurrency(selectedAgreement.totalAmount) : ''}</p>
                <p className="text-muted-foreground italic mt-8">[Document continues with full agreement terms...]</p>
              </div>
            </div>

            {/* Signers Status */}
            {selectedAgreement && selectedAgreement.signers.length > 0 && (
              <div className="border rounded-lg p-4">
                <h4 className="font-medium mb-3">Signature Status</h4>
                <div className="space-y-2">
                  {selectedAgreement.signers.map((signer, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span>{signer.name}</span>
                        <Badge variant="outline">{signer.role}</Badge>
                      </div>
                      <Badge variant={signer.status === 'SIGNED' ? 'default' : 'secondary'}>
                        {signer.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewDialogOpen(false)}>Close</Button>
            {selectedAgreement?.pdfUrl && (
              <Button>
                <Download className="h-4 w-4 mr-2" />
                Download PDF
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
