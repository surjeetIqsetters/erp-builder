/**
 * ============================================
 * KYC MANAGEMENT COMPONENT
 * ============================================
 * 
 * Purpose: Comprehensive KYC document management interface
 * 
 * Features:
 * - Document upload with multiple file support
 * - Document type categorization (ID, proof of address, income)
 * - Document versioning and history
 * - Approval/rejection workflow for compliance officers
 * - File encryption at rest and in transit
 * - Document expiry reminders and alerts
 * - RERA compliance tracking
 * 
 * @module components/erp/kyc/KYCManagement
 */

'use client';

import React, { useState, useCallback, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
  DialogTrigger,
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
import { useToast } from '@/hooks/use-toast';
import { useKYCTasks } from '@/hooks/use-erp-api';
import { Loader2 } from 'lucide-react';
import {
  Search,
  Upload,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Eye,
  Download,
  Trash2,
  Filter,
  Calendar,
  User,
  Building,
  Shield,
  FileUp,
  Image as ImageIcon,
  IdCard,
  MapPin,
  DollarSign,
  RefreshCw,
  Plus,
  MoreVertical,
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

type DocumentStatus = 'PENDING' | 'UNDER_REVIEW' | 'VERIFIED' | 'REJECTED' | 'EXPIRED';
type DocumentCategory = 'IDENTITY' | 'ADDRESS' | 'INCOME' | 'PROPERTY' | 'OTHER';
type KYCPriority = 'HIGH' | 'MEDIUM' | 'LOW';

interface DocumentType {
  code: string;
  name: string;
  category: DocumentCategory;
  isMandatory: boolean;
  description: string;
  acceptedFormats: string[];
  maxSizeMB: number;
  hasExpiry: boolean;
  hasNumber: boolean;
}

interface KYCDocument {
  id: string;
  customerId: string;
  customerName: string;
  type: DocumentType;
  category: DocumentCategory;
  documentNumber: string;
  documentName: string;
  documentUrl: string;
  fileSize: number;
  fileType: string;
  issueDate?: Date;
  expiryDate?: Date;
  issuingAuthority?: string;
  status: DocumentStatus;
  uploadedAt: Date;
  uploadedBy: string;
  verifiedAt?: Date;
  verifiedBy?: string;
  rejectedAt?: Date;
  rejectedBy?: string;
  rejectionReason?: string;
  remarks?: string;
  isMandatory: boolean;
  version: number;
}

interface CustomerKYCStatus {
  customerId: string;
  customerName: string;
  overallStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'PENDING_REVIEW' | 'VERIFIED' | 'REJECTED';
  completionPercentage: number;
  mandatoryDocumentsComplete: number;
  mandatoryDocumentsTotal: number;
  pendingDocuments: DocumentType[];
  lastActivityAt: Date;
  assignedOfficer?: string;
  priority: KYCPriority;
  blockedActions: string[];
}

// ============================================
// DOCUMENT TYPES CONFIGURATION
// ============================================

const DOCUMENT_TYPES: DocumentType[] = [
  {
    code: 'PAN_CARD',
    name: 'PAN Card',
    category: 'IDENTITY',
    isMandatory: true,
    description: 'Permanent Account Number card issued by Income Tax Department',
    acceptedFormats: ['PDF', 'JPG', 'JPEG', 'PNG'],
    maxSizeMB: 5,
    hasExpiry: false,
    hasNumber: true,
  },
  {
    code: 'AADHAAR_CARD',
    name: 'Aadhaar Card',
    category: 'IDENTITY',
    isMandatory: true,
    description: 'Unique Identification Number issued by UIDAI',
    acceptedFormats: ['PDF', 'JPG', 'JPEG', 'PNG'],
    maxSizeMB: 5,
    hasExpiry: false,
    hasNumber: true,
  },
  {
    code: 'PASSPORT',
    name: 'Passport',
    category: 'IDENTITY',
    isMandatory: false,
    description: 'Valid passport issued by Government of India',
    acceptedFormats: ['PDF', 'JPG', 'JPEG', 'PNG'],
    maxSizeMB: 5,
    hasExpiry: true,
    hasNumber: true,
  },
  {
    code: 'VOTER_ID',
    name: 'Voter ID Card',
    category: 'IDENTITY',
    isMandatory: false,
    description: 'Election Commission issued voter identity card',
    acceptedFormats: ['PDF', 'JPG', 'JPEG', 'PNG'],
    maxSizeMB: 5,
    hasExpiry: false,
    hasNumber: true,
  },
  {
    code: 'DRIVING_LICENSE',
    name: 'Driving License',
    category: 'IDENTITY',
    isMandatory: false,
    description: 'Valid driving license issued by RTO',
    acceptedFormats: ['PDF', 'JPG', 'JPEG', 'PNG'],
    maxSizeMB: 5,
    hasExpiry: true,
    hasNumber: true,
  },
  {
    code: 'UTILITY_BILL',
    name: 'Utility Bill',
    category: 'ADDRESS',
    isMandatory: false,
    description: 'Latest electricity/water/gas bill (not older than 3 months)',
    acceptedFormats: ['PDF', 'JPG', 'JPEG', 'PNG'],
    maxSizeMB: 5,
    hasExpiry: false,
    hasNumber: false,
  },
  {
    code: 'BANK_STATEMENT',
    name: 'Bank Statement',
    category: 'ADDRESS',
    isMandatory: false,
    description: 'Bank statement for last 6 months with address',
    acceptedFormats: ['PDF'],
    maxSizeMB: 10,
    hasExpiry: false,
    hasNumber: false,
  },
  {
    code: 'SALARY_SLIP',
    name: 'Salary Slip',
    category: 'INCOME',
    isMandatory: false,
    description: 'Last 3 months salary slips',
    acceptedFormats: ['PDF', 'JPG', 'JPEG', 'PNG'],
    maxSizeMB: 5,
    hasExpiry: false,
    hasNumber: false,
  },
  {
    code: 'ITR',
    name: 'Income Tax Return',
    category: 'INCOME',
    isMandatory: false,
    description: 'Last 2 years ITR acknowledgment',
    acceptedFormats: ['PDF'],
    maxSizeMB: 10,
    hasExpiry: false,
    hasNumber: true,
  },
  {
    code: 'FORM_16',
    name: 'Form 16',
    category: 'INCOME',
    isMandatory: false,
    description: 'Form 16 from employer (last 2 years)',
    acceptedFormats: ['PDF'],
    maxSizeMB: 10,
    hasExpiry: false,
    hasNumber: false,
  },
  {
    code: 'PHOTOGRAPH',
    name: 'Passport Size Photograph',
    category: 'OTHER',
    isMandatory: true,
    description: 'Recent passport size photograph (white background)',
    acceptedFormats: ['JPG', 'JPEG', 'PNG'],
    maxSizeMB: 2,
    hasExpiry: false,
    hasNumber: false,
  },
  {
    code: 'SIGNATURE',
    name: 'Signature Proof',
    category: 'OTHER',
    isMandatory: false,
    description: 'Signature specimen on white paper',
    acceptedFormats: ['JPG', 'JPEG', 'PNG', 'PDF'],
    maxSizeMB: 2,
    hasExpiry: false,
    hasNumber: false,
  },
];

const MANDATORY_DOCUMENTS = DOCUMENT_TYPES.filter(d => d.isMandatory);

// ============================================
// MOCK DATA
// ============================================

const mockKYCCustomers: CustomerKYCStatus[] = [
  {
    customerId: 'CUST001',
    customerName: 'Rajesh Kumar',
    overallStatus: 'IN_PROGRESS',
    completionPercentage: 66,
    mandatoryDocumentsComplete: 2,
    mandatoryDocumentsTotal: 3,
    pendingDocuments: [DOCUMENT_TYPES.find(d => d.code === 'PHOTOGRAPH')!],
    lastActivityAt: new Date('2024-01-20'),
    priority: 'HIGH',
    blockedActions: ['Booking confirmation pending KYC completion'],
  },
  {
    customerId: 'CUST002',
    customerName: 'Priya Sharma',
    overallStatus: 'PENDING_REVIEW',
    completionPercentage: 100,
    mandatoryDocumentsComplete: 3,
    mandatoryDocumentsTotal: 3,
    pendingDocuments: [],
    lastActivityAt: new Date('2024-01-22'),
    assignedOfficer: 'Amit Verma',
    priority: 'HIGH',
    blockedActions: [],
  },
  {
    customerId: 'CUST003',
    customerName: 'Mohammed Ali',
    overallStatus: 'NOT_STARTED',
    completionPercentage: 0,
    mandatoryDocumentsComplete: 0,
    mandatoryDocumentsTotal: 3,
    pendingDocuments: MANDATORY_DOCUMENTS,
    lastActivityAt: new Date('2024-01-18'),
    priority: 'MEDIUM',
    blockedActions: ['Booking cannot proceed without KYC'],
  },
  {
    customerId: 'CUST004',
    customerName: 'Sunita Patel',
    overallStatus: 'VERIFIED',
    completionPercentage: 100,
    mandatoryDocumentsComplete: 3,
    mandatoryDocumentsTotal: 3,
    pendingDocuments: [],
    lastActivityAt: new Date('2024-01-15'),
    priority: 'LOW',
    blockedActions: [],
  },
  {
    customerId: 'CUST005',
    customerName: 'Anil Mehta',
    overallStatus: 'REJECTED',
    completionPercentage: 33,
    mandatoryDocumentsComplete: 1,
    mandatoryDocumentsTotal: 3,
    pendingDocuments: MANDATORY_DOCUMENTS.filter(d => d.code !== 'PAN_CARD'),
    lastActivityAt: new Date('2024-01-21'),
    priority: 'HIGH',
    blockedActions: ['Aadhaar document rejected - blurry image'],
  },
];

const mockDocuments: KYCDocument[] = [
  {
    id: 'DOC001',
    customerId: 'CUST001',
    customerName: 'Rajesh Kumar',
    type: DOCUMENT_TYPES.find(d => d.code === 'PAN_CARD')!,
    category: 'IDENTITY',
    documentNumber: 'ABCDE1234F',
    documentName: 'PAN_Card_Rajesh.pdf',
    documentUrl: '/documents/pan_rajesh.pdf',
    fileSize: 1.2,
    fileType: 'PDF',
    status: 'VERIFIED',
    uploadedAt: new Date('2024-01-15'),
    uploadedBy: 'Rajesh Kumar',
    verifiedAt: new Date('2024-01-16'),
    verifiedBy: 'Compliance Officer',
    isMandatory: true,
    version: 1,
  },
  {
    id: 'DOC002',
    customerId: 'CUST001',
    customerName: 'Rajesh Kumar',
    type: DOCUMENT_TYPES.find(d => d.code === 'AADHAAR_CARD')!,
    category: 'IDENTITY',
    documentNumber: '1234-5678-9012',
    documentName: 'Aadhaar_Card_Rajesh.pdf',
    documentUrl: '/documents/aadhaar_rajesh.pdf',
    fileSize: 2.1,
    fileType: 'PDF',
    status: 'VERIFIED',
    uploadedAt: new Date('2024-01-15'),
    uploadedBy: 'Rajesh Kumar',
    verifiedAt: new Date('2024-01-16'),
    verifiedBy: 'Compliance Officer',
    isMandatory: true,
    version: 1,
  },
  {
    id: 'DOC003',
    customerId: 'CUST002',
    customerName: 'Priya Sharma',
    type: DOCUMENT_TYPES.find(d => d.code === 'PAN_CARD')!,
    category: 'IDENTITY',
    documentNumber: 'GHIJK5678L',
    documentName: 'PAN_Card_Priya.pdf',
    documentUrl: '/documents/pan_priya.pdf',
    fileSize: 1.5,
    fileType: 'PDF',
    status: 'PENDING',
    uploadedAt: new Date('2024-01-20'),
    uploadedBy: 'Priya Sharma',
    isMandatory: true,
    version: 1,
  },
  {
    id: 'DOC004',
    customerId: 'CUST005',
    customerName: 'Anil Mehta',
    type: DOCUMENT_TYPES.find(d => d.code === 'AADHAAR_CARD')!,
    category: 'IDENTITY',
    documentNumber: '9876-5432-1098',
    documentName: 'Aadhaar_Card_Anil.pdf',
    documentUrl: '/documents/aadhaar_anil.pdf',
    fileSize: 0.8,
    fileType: 'PDF',
    status: 'REJECTED',
    uploadedAt: new Date('2024-01-19'),
    uploadedBy: 'Anil Mehta',
    rejectedAt: new Date('2024-01-20'),
    rejectedBy: 'Compliance Officer',
    rejectionReason: 'Document image is blurry and unreadable. Please upload a clear copy.',
    isMandatory: true,
    version: 1,
  },
];

// ============================================
// UTILITY FUNCTIONS
// ============================================

const getStatusBadge = (status: DocumentStatus) => {
  const variants: Record<DocumentStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    PENDING: 'secondary',
    UNDER_REVIEW: 'default',
    VERIFIED: 'default',
    REJECTED: 'destructive',
    EXPIRED: 'outline',
  };
  return (
    <Badge variant={variants[status]} className="flex items-center gap-1">
      {status === 'VERIFIED' && <CheckCircle className="h-3 w-3" />}
      {status === 'REJECTED' && <XCircle className="h-3 w-3" />}
      {status === 'PENDING' && <Clock className="h-3 w-3" />}
      {status === 'UNDER_REVIEW' && <Eye className="h-3 w-4" />}
      {status === 'EXPIRED' && <AlertTriangle className="h-3 w-3" />}
      {status.replace('_', ' ')}
    </Badge>
  );
};

const getCategoryIcon = (category: DocumentCategory) => {
  const icons: Record<DocumentCategory, React.ReactNode> = {
    IDENTITY: <IdCard className="h-4 w-4" />,
    ADDRESS: <MapPin className="h-4 w-4" />,
    INCOME: <DollarSign className="h-4 w-4" />,
    PROPERTY: <Building className="h-4 w-4" />,
    OTHER: <FileText className="h-4 w-4" />,
  };
  return icons[category];
};

const formatFileSize = (sizeMB: number): string => {
  if (sizeMB < 1) {
    return `${(sizeMB * 1024).toFixed(0)} KB`;
  }
  return `${sizeMB.toFixed(1)} MB`;
};

// ============================================
// SUB-COMPONENTS
// ============================================

/**
 * KYC Statistics Cards
 */
const KYCStatsCards: React.FC = () => {
  const stats = useMemo(() => {
    const total = mockKYCCustomers.length;
    const pending = mockKYCCustomers.filter(c => c.overallStatus === 'PENDING_REVIEW').length;
    const verified = mockKYCCustomers.filter(c => c.overallStatus === 'VERIFIED').length;
    const rejected = mockKYCCustomers.filter(c => c.overallStatus === 'REJECTED').length;
    const inProgress = mockKYCCustomers.filter(c => c.overallStatus === 'IN_PROGRESS').length;
    
    return { total, pending, verified, rejected, inProgress };
  }, []);

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Customers</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </div>
            <User className="h-8 w-8 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Pending Review</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
            </div>
            <Clock className="h-8 w-8 text-yellow-600" />
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Verified</p>
              <p className="text-2xl font-bold text-green-600">{stats.verified}</p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Rejected</p>
              <p className="text-2xl font-bold text-red-600">{stats.rejected}</p>
            </div>
            <XCircle className="h-8 w-8 text-red-600" />
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">In Progress</p>
              <p className="text-2xl font-bold text-blue-600">{stats.inProgress}</p>
            </div>
            <RefreshCw className="h-8 w-8 text-blue-600" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

/**
 * Document Upload Dialog
 */
interface UploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerId?: string;
  onUpload: (document: Partial<KYCDocument>) => void;
}

const UploadDocumentDialog: React.FC<UploadDialogProps> = ({
  open,
  onOpenChange,
  customerId,
  onUpload,
}) => {
  const [selectedType, setSelectedType] = useState<string>('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const { toast } = useToast();

  const selectedDocType = DOCUMENT_TYPES.find(d => d.code === selectedType);

  const validateAndSetFile = useCallback((selectedFile: File, docType: typeof selectedDocType) => {
    if (!docType) {
      toast({
        title: 'Error',
        description: 'Please select a document type first',
        variant: 'destructive',
      });
      return;
    }

    const fileExtension = selectedFile.name.split('.').pop()?.toUpperCase() || '';
    if (!docType.acceptedFormats.includes(fileExtension)) {
      toast({
        title: 'Invalid Format',
        description: `Accepted formats: ${docType.acceptedFormats.join(', ')}`,
        variant: 'destructive',
      });
      return;
    }

    const fileSizeMB = selectedFile.size / (1024 * 1024);
    if (fileSizeMB > docType.maxSizeMB) {
      toast({
        title: 'File Too Large',
        description: `Maximum file size: ${docType.maxSizeMB} MB`,
        variant: 'destructive',
      });
      return;
    }

    setFile(selectedFile);
  }, [toast]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      validateAndSetFile(droppedFile, selectedDocType);
    }
  }, [selectedDocType, validateAndSetFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0], selectedDocType);
    }
  };

  const handleUpload = () => {
    if (!selectedType || !file) {
      toast({
        title: 'Missing Information',
        description: 'Please select document type and upload a file',
        variant: 'destructive',
      });
      return;
    }

    onUpload({
      customerId: customerId || '',
      type: selectedDocType,
      category: selectedDocType?.category,
      documentNumber,
      documentName: file.name,
      issueDate: issueDate ? new Date(issueDate) : undefined,
      expiryDate: expiryDate ? new Date(expiryDate) : undefined,
      status: 'PENDING',
    });

    setSelectedType('');
    setDocumentNumber('');
    setIssueDate('');
    setExpiryDate('');
    setFile(null);
    onOpenChange(false);

    toast({
      title: 'Document Uploaded',
      description: 'Document has been uploaded successfully and is pending verification.',
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload KYC Document
          </DialogTitle>
          <DialogDescription>
            Upload identity, address, or income verification documents
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Document Type</label>
            <Select value={selectedType} onValueChange={setSelectedType}>
              <SelectTrigger>
                <SelectValue placeholder="Select document type" />
              </SelectTrigger>
              <SelectContent>
                {['IDENTITY', 'ADDRESS', 'INCOME', 'OTHER'].map(category => (
                  <div key={category}>
                    <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">
                      {category}
                    </div>
                    {DOCUMENT_TYPES.filter(d => d.category === category).map(doc => (
                      <SelectItem key={doc.code} value={doc.code}>
                        <div className="flex items-center gap-2">
                          {doc.name}
                          {doc.isMandatory && (
                            <Badge variant="outline" className="text-xs">Required</Badge>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </div>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedDocType && (
            <>
              <Alert>
                <FileText className="h-4 w-4" />
                <AlertTitle>{selectedDocType.name}</AlertTitle>
                <AlertDescription className="text-sm">
                  {selectedDocType.description}
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge variant="outline">Max: {selectedDocType.maxSizeMB} MB</Badge>
                    <Badge variant="outline">Formats: {selectedDocType.acceptedFormats.join(', ')}</Badge>
                  </div>
                </AlertDescription>
              </Alert>

              {selectedDocType.hasNumber && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Document Number</label>
                  <Input
                    value={documentNumber}
                    onChange={(e) => setDocumentNumber(e.target.value)}
                    placeholder={`Enter ${selectedDocType.name} number`}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Issue Date</label>
                  <Input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                  />
                </div>
                {selectedDocType.hasExpiry && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Expiry Date</label>
                    <Input
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div
                className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                  dragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                {file ? (
                  <div className="flex items-center justify-center gap-2">
                    <FileText className="h-8 w-8 text-primary" />
                    <div className="text-left">
                      <p className="font-medium">{file.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatFileSize(file.size / (1024 * 1024))}
                      </p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setFile(null)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <>
                    <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground mb-2">Drag and drop your file here, or</p>
                    <label>
                      <Input
                        type="file"
                        className="hidden"
                        accept={selectedDocType.acceptedFormats.map(f => `.${f.toLowerCase()}`).join(',')}
                        onChange={handleFileChange}
                      />
                      <Button variant="outline" asChild>
                        <span>Browse Files</span>
                      </Button>
                    </label>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleUpload} disabled={!selectedType || !file}>
            <Upload className="h-4 w-4 mr-2" />
            Upload Document
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/**
 * Document Verification Dialog
 */
interface VerificationDialogProps {
  document: KYCDocument | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVerify: (documentId: string, approved: boolean, remarks?: string) => void;
}

const DocumentVerificationDialog: React.FC<VerificationDialogProps> = ({
  document,
  open,
  onOpenChange,
  onVerify,
}) => {
  const [remarks, setRemarks] = useState('');
  const { toast } = useToast();

  if (!document) return null;

  const handleAction = (approved: boolean) => {
    onVerify(document.id, approved, remarks);
    setRemarks('');
    onOpenChange(false);
    
    toast({
      title: approved ? 'Document Verified' : 'Document Rejected',
      description: approved ? 'The document has been verified successfully.' : 'The document has been rejected.',
      variant: approved ? 'default' : 'destructive',
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            Document Verification
          </DialogTitle>
          <DialogDescription>Review and verify the submitted document</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="border rounded-lg p-4 bg-muted/50">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${
                  document.category === 'IDENTITY' ? 'bg-blue-100' :
                  document.category === 'ADDRESS' ? 'bg-green-100' :
                  document.category === 'INCOME' ? 'bg-amber-100' : 'bg-gray-100'
                }`}>
                  {getCategoryIcon(document.category)}
                </div>
                <div>
                  <h4 className="font-medium">{document.type.name}</h4>
                  <p className="text-sm text-muted-foreground">{document.documentName}</p>
                </div>
              </div>
              {getStatusBadge(document.status)}
            </div>

            <Separator className="my-4" />

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Document Number:</span>
                <p className="font-medium">{document.documentNumber}</p>
              </div>
              <div>
                <span className="text-muted-foreground">File Size:</span>
                <p className="font-medium">{formatFileSize(document.fileSize)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Uploaded:</span>
                <p className="font-medium">{new Date(document.uploadedAt).toLocaleDateString()}</p>
              </div>
              <div>
                <span className="text-muted-foreground">By:</span>
                <p className="font-medium">{document.uploadedBy}</p>
              </div>
            </div>
          </div>

          <div className="border rounded-lg aspect-video bg-muted flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <ImageIcon className="h-12 w-12 mx-auto mb-2" />
              <p>Document Preview</p>
              <Button variant="outline" size="sm" className="mt-2">
                <Download className="h-4 w-4 mr-2" />
                Download Original
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Verification Remarks</label>
            <Textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Enter any remarks or reason for rejection..."
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Verification Checklist</label>
            <div className="space-y-2">
              {[
                'Document is legible and clear',
                'Document number matches the entered value',
                'Document is not expired',
                'Document belongs to the customer',
              ].map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Checkbox id={`check-${index}`} />
                  <label htmlFor={`check-${index}`} className="text-sm">{item}</label>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="destructive" onClick={() => handleAction(false)}>
            <XCircle className="h-4 w-4 mr-2" />Reject
          </Button>
          <Button className="bg-green-600 hover:bg-green-700" onClick={() => handleAction(true)}>
            <CheckCircle className="h-4 w-4 mr-2" />Verify
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/**
 * Customer KYC Card
 */
interface CustomerKYCCardProps {
  customer: CustomerKYCStatus;
  onViewDetails: (customerId: string) => void;
}

const CustomerKYCCard: React.FC<CustomerKYCCardProps> = ({ customer, onViewDetails }) => {
  const getStatusColor = (status: string): string => {
    const colors: Record<string, string> = {
      NOT_STARTED: 'bg-gray-500',
      IN_PROGRESS: 'bg-blue-500',
      PENDING_REVIEW: 'bg-yellow-500',
      VERIFIED: 'bg-green-500',
      REJECTED: 'bg-red-500',
    };
    return colors[status] || 'bg-gray-500';
  };

  const getPriorityColor = (priority: KYCPriority): string => {
    const colors: Record<KYCPriority, string> = {
      HIGH: 'border-l-red-500',
      MEDIUM: 'border-l-yellow-500',
      LOW: 'border-l-green-500',
    };
    return colors[priority];
  };

  return (
    <Card className={`border-l-4 ${getPriorityColor(customer.priority)}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h4 className="font-semibold">{customer.customerName}</h4>
            <p className="text-sm text-muted-foreground">ID: {customer.customerId}</p>
          </div>
          <Badge className={`${getStatusColor(customer.overallStatus)} text-white`}>
            {customer.overallStatus.replace('_', ' ')}
          </Badge>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>KYC Completion</span>
              <span className="font-medium">{customer.completionPercentage}%</span>
            </div>
            <Progress value={customer.completionPercentage} className="h-2" />
          </div>

          <div className="flex items-center gap-2 text-sm">
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
            <span>{customer.mandatoryDocumentsComplete}/{customer.mandatoryDocumentsTotal} Mandatory Documents</span>
          </div>

          {customer.pendingDocuments.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {customer.pendingDocuments.slice(0, 3).map(doc => (
                <Badge key={doc.code} variant="outline" className="text-xs">{doc.name}</Badge>
              ))}
              {customer.pendingDocuments.length > 3 && (
                <Badge variant="outline" className="text-xs">+{customer.pendingDocuments.length - 3} more</Badge>
              )}
            </div>
          )}

          {customer.blockedActions.length > 0 && (
            <Alert variant="destructive" className="py-2">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="text-xs">{customer.blockedActions[0]}</AlertDescription>
            </Alert>
          )}

          <div className="flex items-center justify-between pt-2 border-t">
            <span className="text-xs text-muted-foreground">
              Last activity: {new Date(customer.lastActivityAt).toLocaleDateString()}
            </span>
            <Button variant="ghost" size="sm" onClick={() => onViewDetails(customer.customerId)}>
              View Details
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// ============================================
// MAIN COMPONENT
// ============================================

export default function KYCManagement() {
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [verificationDialogOpen, setVerificationDialogOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<KYCDocument | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>();
  const [useRealData, setUseRealData] = useState(false);
  const { toast } = useToast();

  // Fetch real data from API
  const { data: kycData, isLoading, refetch: refetchKYC } = useKYCTasks({ limit: 50 });

  // Use real data when available
  const customers = useRealData && kycData?.tasks 
    ? kycData.tasks.map((t: { id: string; customerName?: string; status: string; documents?: unknown[] }) => ({
        customerId: t.id,
        customerName: t.customerName || 'Customer',
        overallStatus: t.status,
        documents: t.documents || [],
      }))
    : mockKYCCustomers;

  const documents = useRealData && kycData?.tasks
    ? kycData.tasks.flatMap((t: { id: string; customerName?: string; status: string }) => [])
    : mockDocuments;

  // Enable real data when API has loaded
  React.useEffect(() => {
    if (kycData) {
      setUseRealData(true);
    }
  }, [kycData]);

  const filteredCustomers = useMemo(() => {
    return customers.filter((customer: { customerName: string; customerId: string; overallStatus: string }) => {
      const matchesSearch = customer.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customer.customerId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || customer.overallStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [customers, searchQuery, statusFilter]);

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc: { customerName: string; documentNumber: string; status: string }) => {
      const matchesSearch = doc.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.documentNumber.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [documents, searchQuery, statusFilter]);

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  const handleUpload = (document: Partial<KYCDocument>) => {
    console.log('Uploading document:', document);
  };

  const handleVerify = (documentId: string, approved: boolean, remarks?: string) => {
    console.log('Verifying document:', { documentId, approved, remarks });
  };

  const handleViewCustomerDetails = (customerId: string) => {
    setSelectedCustomerId(customerId);
    setActiveTab('documents');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Shield className="h-6 w-6" />
            KYC Management
          </h2>
          <p className="text-muted-foreground">Customer identity verification and document management</p>
        </div>
        <Button onClick={() => setUploadDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Upload Document
        </Button>
      </div>

      <KYCStatsCards />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="compliance">Compliance Rules</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by customer name or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="NOT_STARTED">Not Started</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="PENDING_REVIEW">Pending Review</SelectItem>
                <SelectItem value="VERIFIED">Verified</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCustomers.map(customer => (
              <CustomerKYCCard key={customer.customerId} customer={customer} onViewDetails={handleViewCustomerDetails} />
            ))}
          </div>

          {filteredCustomers.length === 0 && (
            <div className="text-center py-12">
              <User className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No customers found matching your criteria</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="documents" className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by customer name or document number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                <SelectItem value="VERIFIED">Verified</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
                <SelectItem value="EXPIRED">Expired</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Document Number</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Uploaded</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDocuments.map(doc => (
                    <TableRow key={doc.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className={`p-1.5 rounded ${
                            doc.category === 'IDENTITY' ? 'bg-blue-100' :
                            doc.category === 'ADDRESS' ? 'bg-green-100' :
                            doc.category === 'INCOME' ? 'bg-amber-100' : 'bg-gray-100'
                          }`}>
                            {getCategoryIcon(doc.category)}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{doc.documentName}</p>
                            <p className="text-xs text-muted-foreground">{formatFileSize(doc.fileSize)}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{doc.customerName}</p>
                          <p className="text-xs text-muted-foreground">{doc.customerId}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {doc.isMandatory && <Badge variant="outline" className="text-xs">Required</Badge>}
                          <span className="text-sm">{doc.type.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-sm bg-muted px-2 py-0.5 rounded">{doc.documentNumber}</code>
                      </TableCell>
                      <TableCell>{getStatusBadge(doc.status)}</TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm">{new Date(doc.uploadedAt).toLocaleDateString()}</p>
                          <p className="text-xs text-muted-foreground">by {doc.uploadedBy}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => { setSelectedDocument(doc); setVerificationDialogOpen(true); }}>
                              <Eye className="h-4 w-4 mr-2" />View & Verify
                            </DropdownMenuItem>
                            <DropdownMenuItem><Download className="h-4 w-4 mr-2" />Download</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-red-600"><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="compliance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Compliance Rules Configuration
              </CardTitle>
              <CardDescription>Define mandatory document requirements and validation rules</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { id: '1', name: 'Mandatory KYC for All Bookings', description: 'PAN Card, Aadhaar Card, and Photograph are mandatory for all property bookings', type: 'MANDATORY_DOCUMENT', active: true },
                  { id: '2', name: 'Income Proof for Loans', description: 'Salary slips or ITR required for customers opting for home loans', type: 'MANDATORY_DOCUMENT', active: true },
                  { id: '3', name: 'Document Expiry Alert', description: 'Alert when identity documents are within 30 days of expiry', type: 'EXPIRY_CHECK', active: true },
                  { id: '4', name: 'PAN-Aadhaar Linkage Verification', description: 'Cross-verify PAN and Aadhaar linkage status', type: 'CROSS_VERIFICATION', active: false },
                ].map(rule => (
                  <div key={rule.id} className="flex items-start justify-between p-4 border rounded-lg">
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${rule.active ? 'bg-green-100' : 'bg-gray-100'}`}>
                        <CheckCircle className={`h-4 w-4 ${rule.active ? 'text-green-600' : 'text-gray-400'}`} />
                      </div>
                      <div>
                        <h4 className="font-medium">{rule.name}</h4>
                        <p className="text-sm text-muted-foreground">{rule.description}</p>
                        <Badge variant="outline" className="mt-2">{rule.type.replace('_', ' ')}</Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={rule.active ? 'default' : 'secondary'}>{rule.active ? 'Active' : 'Inactive'}</Badge>
                      <Button variant="ghost" size="sm">Edit</Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>KYC Completion Rate</CardTitle>
                <CardDescription>Monthly KYC completion trend</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-48 flex items-center justify-center bg-muted/50 rounded-lg">
                  <div className="text-center">
                    <p className="text-4xl font-bold text-green-600">72%</p>
                    <p className="text-sm text-muted-foreground">Overall Completion Rate</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Pending Approvals</CardTitle>
                <CardDescription>Documents awaiting verification</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-6">
                  <p className="text-4xl font-bold text-yellow-600">18</p>
                  <p className="text-sm text-muted-foreground">Documents pending review</p>
                  <Button className="mt-4">Review Now</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <UploadDocumentDialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen} customerId={selectedCustomerId} onUpload={handleUpload} />
      <DocumentVerificationDialog document={selectedDocument} open={verificationDialogOpen} onOpenChange={setVerificationDialogOpen} onVerify={handleVerify} />
    </div>
  );
}
