/**
 * ============================================
 * DOCUMENTS PAGE
 * ============================================
 * 
 * Purpose: Complete document management interface for Legal Manager
 * 
 * Features:
 * - Documents by category (KYC, Legal, Financial, Property)
 * - Upload functionality with drag-drop
 * - Document verification workflow
 * - Version history
 * - Access control settings
 * - Bulk operations
 * 
 * @module components/erp/legal-manager/DocumentsPage
 */

'use client';

import React, { useState, useMemo, useCallback } from 'react';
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
import { useCustomerDocuments } from '@/hooks/use-erp-api';
import { Loader2 } from 'lucide-react';
import {
  FileText,
  Upload,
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
  Trash2,
  Filter,
  MoreVertical,
  FileUp,
  Image as ImageIcon,
  FolderOpen,
  File,
  FileCheck,
  FileWarning,
  History,
  Shield,
  Lock,
  Unlock,
  Users,
  Trash,
  Archive,
  RefreshCw,
  ChevronDown,
  FileArchive,
  FileSpreadsheet,
  FileImage,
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

// ============================================
// TYPES
// ============================================

type DocumentCategory = 'KYC' | 'LEGAL' | 'FINANCIAL' | 'PROPERTY' | 'AGREEMENT' | 'OTHER';
type DocumentStatus = 'PENDING' | 'UNDER_REVIEW' | 'VERIFIED' | 'REJECTED' | 'ARCHIVED';
type AccessLevel = 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED';

interface DocumentVersion {
  id: string;
  version: number;
  uploadedAt: Date;
  uploadedBy: string;
  fileSize: number;
  remarks?: string;
}

interface Document {
  id: string;
  name: string;
  category: DocumentCategory;
  status: DocumentStatus;
  accessLevel: AccessLevel;
  fileType: string;
  fileSize: number;
  documentUrl: string;
  uploadedAt: Date;
  uploadedBy: string;
  verifiedAt?: Date;
  verifiedBy?: string;
  customerId?: string;
  customerName?: string;
  projectId?: string;
  projectName?: string;
  description?: string;
  tags: string[];
  versions: DocumentVersion[];
  expiryDate?: Date;
  isExpiringSoon: boolean;
  downloadCount: number;
}

// ============================================
// MOCK DATA
// ============================================

const mockDocuments: Document[] = [
  {
    id: 'DOC001',
    name: 'PAN Card - Rajesh Kumar',
    category: 'KYC',
    status: 'VERIFIED',
    accessLevel: 'CONFIDENTIAL',
    fileType: 'PDF',
    fileSize: 1.2,
    documentUrl: '/docs/kyc/pan_rajesh.pdf',
    uploadedAt: new Date('2024-01-15'),
    uploadedBy: 'Rajesh Kumar',
    verifiedAt: new Date('2024-01-16'),
    verifiedBy: 'Legal Manager',
    customerId: 'CUST001',
    customerName: 'Rajesh Kumar',
    description: 'PAN Card for identity verification',
    tags: ['identity', 'mandatory'],
    versions: [
      { id: 'V1', version: 1, uploadedAt: new Date('2024-01-15'), uploadedBy: 'Rajesh Kumar', fileSize: 1.2 },
    ],
    isExpiringSoon: false,
    downloadCount: 3,
  },
  {
    id: 'DOC002',
    name: 'Sale Deed - Unit A-1204',
    category: 'AGREEMENT',
    status: 'VERIFIED',
    accessLevel: 'RESTRICTED',
    fileType: 'PDF',
    fileSize: 4.5,
    documentUrl: '/docs/agreements/sale_deed_a1204.pdf',
    uploadedAt: new Date('2024-01-18'),
    uploadedBy: 'Legal Team',
    verifiedAt: new Date('2024-01-19'),
    verifiedBy: 'Legal Manager',
    customerId: 'CUST001',
    customerName: 'Rajesh Kumar',
    projectId: 'PROJ001',
    projectName: 'Prestige Lakeside',
    description: 'Registered sale deed for Unit A-1204',
    tags: ['sale-deed', 'registered'],
    versions: [
      { id: 'V1', version: 1, uploadedAt: new Date('2024-01-18'), uploadedBy: 'Legal Team', fileSize: 4.5 },
    ],
    isExpiringSoon: false,
    downloadCount: 8,
  },
  {
    id: 'DOC003',
    name: 'Payment Receipt - Booking Amount',
    category: 'FINANCIAL',
    status: 'VERIFIED',
    accessLevel: 'CONFIDENTIAL',
    fileType: 'PDF',
    fileSize: 0.5,
    documentUrl: '/docs/financial/receipt_001.pdf',
    uploadedAt: new Date('2024-01-10'),
    uploadedBy: 'Finance Team',
    verifiedAt: new Date('2024-01-11'),
    verifiedBy: 'Finance Manager',
    customerId: 'CUST002',
    customerName: 'Priya Sharma',
    description: 'Booking amount receipt',
    tags: ['payment', 'receipt'],
    versions: [
      { id: 'V2', version: 2, uploadedAt: new Date('2024-01-10'), uploadedBy: 'Finance Team', fileSize: 0.5, remarks: 'Updated with correct amount' },
      { id: 'V1', version: 1, uploadedAt: new Date('2024-01-08'), uploadedBy: 'Finance Team', fileSize: 0.4 },
    ],
    isExpiringSoon: false,
    downloadCount: 5,
  },
  {
    id: 'DOC004',
    name: 'Property Title Document',
    category: 'PROPERTY',
    status: 'VERIFIED',
    accessLevel: 'RESTRICTED',
    fileType: 'PDF',
    fileSize: 8.2,
    documentUrl: '/docs/property/title_prestige.pdf',
    uploadedAt: new Date('2024-01-05'),
    uploadedBy: 'Legal Team',
    verifiedAt: new Date('2024-01-06'),
    verifiedBy: 'Legal Manager',
    projectId: 'PROJ001',
    projectName: 'Prestige Lakeside',
    description: 'Original property title and land documents',
    tags: ['title', 'land-record'],
    versions: [
      { id: 'V1', version: 1, uploadedAt: new Date('2024-01-05'), uploadedBy: 'Legal Team', fileSize: 8.2 },
    ],
    isExpiringSoon: false,
    downloadCount: 12,
  },
  {
    id: 'DOC005',
    name: 'RERA Registration Certificate',
    category: 'LEGAL',
    status: 'VERIFIED',
    accessLevel: 'PUBLIC',
    fileType: 'PDF',
    fileSize: 2.1,
    documentUrl: '/docs/legal/rera_prestige.pdf',
    uploadedAt: new Date('2024-01-01'),
    uploadedBy: 'Compliance Team',
    verifiedAt: new Date('2024-01-02'),
    verifiedBy: 'Legal Manager',
    projectId: 'PROJ001',
    projectName: 'Prestige Lakeside',
    description: 'RERA registration certificate for Prestige Lakeside project',
    tags: ['rera', 'compliance', 'certificate'],
    versions: [
      { id: 'V1', version: 1, uploadedAt: new Date('2024-01-01'), uploadedBy: 'Compliance Team', fileSize: 2.1 },
    ],
    expiryDate: new Date('2025-12-31'),
    isExpiringSoon: false,
    downloadCount: 45,
  },
  {
    id: 'DOC006',
    name: 'Aadhaar Card - Vikram Desai',
    category: 'KYC',
    status: 'PENDING',
    accessLevel: 'CONFIDENTIAL',
    fileType: 'PDF',
    fileSize: 2.3,
    documentUrl: '/docs/kyc/aadhaar_vikram.pdf',
    uploadedAt: new Date('2024-01-22'),
    uploadedBy: 'Vikram Desai',
    customerId: 'CUST003',
    customerName: 'Vikram Desai',
    description: 'Aadhaar card for identity verification',
    tags: ['identity', 'mandatory'],
    versions: [
      { id: 'V1', version: 1, uploadedAt: new Date('2024-01-22'), uploadedBy: 'Vikram Desai', fileSize: 2.3 },
    ],
    isExpiringSoon: false,
    downloadCount: 1,
  },
  {
    id: 'DOC007',
    name: 'Building Plan Approval',
    category: 'PROPERTY',
    status: 'UNDER_REVIEW',
    accessLevel: 'INTERNAL',
    fileType: 'PDF',
    fileSize: 15.6,
    documentUrl: '/docs/property/building_plan.pdf',
    uploadedAt: new Date('2024-01-20'),
    uploadedBy: 'Architecture Team',
    projectId: 'PROJ002',
    projectName: 'Brigade Gateway',
    description: 'Approved building plan from municipal corporation',
    tags: ['building-plan', 'approval'],
    versions: [
      { id: 'V1', version: 1, uploadedAt: new Date('2024-01-20'), uploadedBy: 'Architecture Team', fileSize: 15.6 },
    ],
    isExpiringSoon: false,
    downloadCount: 7,
  },
  {
    id: 'DOC008',
    name: 'Loan Sanction Letter - HDFC',
    category: 'FINANCIAL',
    status: 'VERIFIED',
    accessLevel: 'CONFIDENTIAL',
    fileType: 'PDF',
    fileSize: 1.8,
    documentUrl: '/docs/financial/loan_santion.pdf',
    uploadedAt: new Date('2024-01-12'),
    uploadedBy: 'Finance Team',
    verifiedAt: new Date('2024-01-13'),
    verifiedBy: 'Finance Manager',
    customerId: 'CUST001',
    customerName: 'Rajesh Kumar',
    description: 'Home loan sanction letter from HDFC Bank',
    tags: ['loan', 'bank'],
    versions: [
      { id: 'V1', version: 1, uploadedAt: new Date('2024-01-12'), uploadedBy: 'Finance Team', fileSize: 1.8 },
    ],
    isExpiringSoon: false,
    downloadCount: 4,
  },
  {
    id: 'DOC009',
    name: 'Encumbrance Certificate',
    category: 'LEGAL',
    status: 'PENDING',
    accessLevel: 'INTERNAL',
    fileType: 'PDF',
    fileSize: 3.2,
    documentUrl: '/docs/legal/encumbrance.pdf',
    uploadedAt: new Date('2024-01-21'),
    uploadedBy: 'Legal Team',
    projectId: 'PROJ001',
    projectName: 'Prestige Lakeside',
    description: 'Encumbrance certificate for the property',
    tags: ['encumbrance', 'legal'],
    versions: [
      { id: 'V1', version: 1, uploadedAt: new Date('2024-01-21'), uploadedBy: 'Legal Team', fileSize: 3.2 },
    ],
    isExpiringSoon: false,
    downloadCount: 2,
  },
  {
    id: 'DOC010',
    name: 'Site Photos - January 2024',
    category: 'OTHER',
    status: 'VERIFIED',
    accessLevel: 'INTERNAL',
    fileType: 'ZIP',
    fileSize: 45.8,
    documentUrl: '/docs/other/site_photos_jan.zip',
    uploadedAt: new Date('2024-01-15'),
    uploadedBy: 'Site Engineer',
    verifiedAt: new Date('2024-01-16'),
    verifiedBy: 'Project Manager',
    projectId: 'PROJ001',
    projectName: 'Prestige Lakeside',
    description: 'Construction site progress photos',
    tags: ['photos', 'construction'],
    versions: [
      { id: 'V1', version: 1, uploadedAt: new Date('2024-01-15'), uploadedBy: 'Site Engineer', fileSize: 45.8 },
    ],
    isExpiringSoon: false,
    downloadCount: 15,
  },
];

// ============================================
// UTILITY FUNCTIONS
// ============================================

const getCategoryConfig = (category: DocumentCategory) => {
  const config: Record<DocumentCategory, { color: string; bgColor: string; icon: React.ReactNode }> = {
    KYC: { color: 'text-blue-700', bgColor: 'bg-blue-100', icon: <Shield className="h-4 w-4" /> },
    LEGAL: { color: 'text-purple-700', bgColor: 'bg-purple-100', icon: <FileText className="h-4 w-4" /> },
    FINANCIAL: { color: 'text-green-700', bgColor: 'bg-green-100', icon: <FileSpreadsheet className="h-4 w-4" /> },
    PROPERTY: { color: 'text-orange-700', bgColor: 'bg-orange-100', icon: <Building className="h-4 w-4" /> },
    AGREEMENT: { color: 'text-indigo-700', bgColor: 'bg-indigo-100', icon: <FileCheck className="h-4 w-4" /> },
    OTHER: { color: 'text-gray-700', bgColor: 'bg-gray-100', icon: <FolderOpen className="h-4 w-4" /> },
  };
  return config[category];
};

const getCategoryBadge = (category: DocumentCategory) => {
  const config = getCategoryConfig(category);
  return (
    <Badge className={`${config.bgColor} ${config.color} flex items-center gap-1`}>
      {config.icon}
      {category}
    </Badge>
  );
};

const getStatusBadge = (status: DocumentStatus) => {
  const config: Record<DocumentStatus, { color: string; bgColor: string }> = {
    PENDING: { color: 'text-yellow-700', bgColor: 'bg-yellow-100' },
    UNDER_REVIEW: { color: 'text-blue-700', bgColor: 'bg-blue-100' },
    VERIFIED: { color: 'text-green-700', bgColor: 'bg-green-100' },
    REJECTED: { color: 'text-red-700', bgColor: 'bg-red-100' },
    ARCHIVED: { color: 'text-gray-700', bgColor: 'bg-gray-100' },
  };
  const { color, bgColor } = config[status];
  return <Badge className={`${bgColor} ${color}`}>{status.replace('_', ' ')}</Badge>;
};

const getAccessLevelBadge = (level: AccessLevel) => {
  const config: Record<AccessLevel, { color: string; bgColor: string; icon: React.ReactNode }> = {
    PUBLIC: { color: 'text-green-700', bgColor: 'bg-green-100', icon: <Unlock className="h-3 w-3" /> },
    INTERNAL: { color: 'text-blue-700', bgColor: 'bg-blue-100', icon: <Users className="h-3 w-3" /> },
    CONFIDENTIAL: { color: 'text-orange-700', bgColor: 'bg-orange-100', icon: <Lock className="h-3 w-3" /> },
    RESTRICTED: { color: 'text-red-700', bgColor: 'bg-red-100', icon: <Shield className="h-3 w-3" /> },
  };
  const { color, bgColor, icon } = config[level];
  return (
    <Badge className={`${bgColor} ${color} flex items-center gap-1`}>
      {icon}
      {level}
    </Badge>
  );
};

const getFileIcon = (fileType: string) => {
  const icons: Record<string, React.ReactNode> = {
    PDF: <FileText className="h-5 w-5 text-red-500" />,
    ZIP: <FileArchive className="h-5 w-5 text-yellow-500" />,
    XLSX: <FileSpreadsheet className="h-5 w-5 text-green-500" />,
    JPG: <FileImage className="h-5 w-5 text-blue-500" />,
    PNG: <FileImage className="h-5 w-5 text-blue-500" />,
  };
  return icons[fileType] || <File className="h-5 w-5 text-gray-500" />;
};

const formatFileSize = (sizeMB: number): string => {
  if (sizeMB < 1) return `${(sizeMB * 1024).toFixed(0)} KB`;
  if (sizeMB >= 1024) return `${(sizeMB / 1024).toFixed(1)} GB`;
  return `${sizeMB.toFixed(1)} MB`;
};

// ============================================
// SUB-COMPONENTS
// ============================================

/**
 * Statistics Cards
 */
const StatsCards: React.FC<{ documents: Document[] }> = ({ documents }) => {
  const stats = useMemo(() => {
    const total = documents.length;
    const pending = documents.filter(d => d.status === 'PENDING' || d.status === 'UNDER_REVIEW').length;
    const verified = documents.filter(d => d.status === 'VERIFIED').length;
    const totalSize = documents.reduce((sum, d) => sum + d.fileSize, 0);
    const byCategory = {
      KYC: documents.filter(d => d.category === 'KYC').length,
      LEGAL: documents.filter(d => d.category === 'LEGAL').length,
      FINANCIAL: documents.filter(d => d.category === 'FINANCIAL').length,
      PROPERTY: documents.filter(d => d.category === 'PROPERTY').length,
      AGREEMENT: documents.filter(d => d.category === 'AGREEMENT').length,
      OTHER: documents.filter(d => d.category === 'OTHER').length,
    };

    return { total, pending, verified, totalSize, byCategory };
  }, [documents]);

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Documents</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </div>
            <FolderOpen className="h-8 w-8 text-muted-foreground" />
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
              <p className="text-sm text-muted-foreground">Total Size</p>
              <p className="text-2xl font-bold">{formatFileSize(stats.totalSize)}</p>
            </div>
            <FileArchive className="h-8 w-8 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Categories</p>
              <p className="text-2xl font-bold">6</p>
            </div>
            <FolderOpen className="h-8 w-8 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

/**
 * Upload Dialog
 */
interface UploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpload: (data: Partial<Document>) => void;
}

const UploadDocumentDialog: React.FC<UploadDialogProps> = ({
  open,
  onOpenChange,
  onUpload,
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [category, setCategory] = useState<string>('');
  const [accessLevel, setAccessLevel] = useState<string>('INTERNAL');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const { toast } = useToast();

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
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)]);
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(prev => [...prev, ...Array.from(e.target.files)]);
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = () => {
    if (files.length === 0 || !category) {
      toast({
        title: 'Missing Information',
        description: 'Please select files and category',
        variant: 'destructive',
      });
      return;
    }

    files.forEach(file => {
      onUpload({
        name: file.name,
        category: category as DocumentCategory,
        accessLevel: accessLevel as AccessLevel,
        description,
        tags: tags.split(',').map(t => t.trim()).filter(Boolean),
        fileType: file.name.split('.').pop()?.toUpperCase() || 'UNKNOWN',
        fileSize: file.size / (1024 * 1024),
      });
    });

    setFiles([]);
    setCategory('');
    setAccessLevel('INTERNAL');
    setDescription('');
    setTags('');
    onOpenChange(false);

    toast({
      title: 'Documents Uploaded',
      description: `${files.length} document(s) uploaded successfully`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Documents
          </DialogTitle>
          <DialogDescription>
            Upload documents with proper categorization and access control
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Drag & Drop Zone */}
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              dragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <FileUp className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="font-medium">Drag and drop files here</p>
            <p className="text-sm text-muted-foreground mb-4">or click to browse</p>
            <input
              type="file"
              id="file-input"
              multiple
              className="hidden"
              onChange={handleFileSelect}
            />
            <label htmlFor="file-input">
              <Button variant="outline" asChild>
                <span>Browse Files</span>
              </Button>
            </label>
          </div>

          {/* Selected Files */}
          {files.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Selected Files ({files.length})</p>
              <ScrollArea className="h-32 border rounded-lg">
                <div className="p-2 space-y-1">
                  {files.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                      <div className="flex items-center gap-2">
                        {getFileIcon(file.name.split('.').pop()?.toUpperCase() || '')}
                        <div>
                          <p className="text-sm font-medium">{file.name}</p>
                          <p className="text-xs text-muted-foreground">{formatFileSize(file.size / (1024 * 1024))}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => removeFile(index)}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}

          {/* Category & Access Level */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Category</label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="KYC">KYC Documents</SelectItem>
                  <SelectItem value="LEGAL">Legal Documents</SelectItem>
                  <SelectItem value="FINANCIAL">Financial Documents</SelectItem>
                  <SelectItem value="PROPERTY">Property Documents</SelectItem>
                  <SelectItem value="AGREEMENT">Agreements</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Access Level</label>
              <Select value={accessLevel} onValueChange={setAccessLevel}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PUBLIC">Public</SelectItem>
                  <SelectItem value="INTERNAL">Internal</SelectItem>
                  <SelectItem value="CONFIDENTIAL">Confidential</SelectItem>
                  <SelectItem value="RESTRICTED">Restricted</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter document description..."
              rows={2}
            />
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Tags (comma separated)</label>
            <Input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="e.g., identity, mandatory, compliance"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleUpload} disabled={files.length === 0 || !category}>
            <Upload className="h-4 w-4 mr-2" />
            Upload ({files.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/**
 * Document Detail Dialog
 */
interface DocumentDetailProps {
  document: Document | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAction: (action: string, document: Document) => void;
}

const DocumentDetailDialog: React.FC<DocumentDetailProps> = ({
  document,
  open,
  onOpenChange,
  onAction,
}) => {
  if (!document) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {getFileIcon(document.fileType)}
            {document.name}
          </DialogTitle>
          <DialogDescription>
            Document details and version history
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] py-4">
          <div className="space-y-4">
            {/* Status & Access */}
            <div className="flex items-center gap-3">
              {getCategoryBadge(document.category)}
              {getStatusBadge(document.status)}
              {getAccessLevelBadge(document.accessLevel)}
            </div>

            {/* Document Info */}
            <Card>
              <CardContent className="p-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">File Type</p>
                    <p className="font-medium">{document.fileType} • {formatFileSize(document.fileSize)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Uploaded</p>
                    <p className="font-medium">{new Date(document.uploadedAt).toLocaleDateString()} by {document.uploadedBy}</p>
                  </div>
                  {document.customerName && (
                    <div>
                      <p className="text-muted-foreground">Customer</p>
                      <p className="font-medium">{document.customerName}</p>
                    </div>
                  )}
                  {document.projectName && (
                    <div>
                      <p className="text-muted-foreground">Project</p>
                      <p className="font-medium">{document.projectName}</p>
                    </div>
                  )}
                  {document.verifiedAt && (
                    <div>
                      <p className="text-muted-foreground">Verified</p>
                      <p className="font-medium">{new Date(document.verifiedAt).toLocaleDateString()} by {document.verifiedBy}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-muted-foreground">Downloads</p>
                    <p className="font-medium">{document.downloadCount}</p>
                  </div>
                </div>

                {document.description && (
                  <>
                    <Separator className="my-4" />
                    <p className="text-sm text-muted-foreground">{document.description}</p>
                  </>
                )}

                {document.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-4">
                    {document.tags.map((tag, index) => (
                      <Badge key={index} variant="outline" className="text-xs">{tag}</Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Preview */}
            <div className="border rounded-lg aspect-video bg-muted flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <ImageIcon className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="font-medium">Document Preview</p>
                <p className="text-sm">{document.name}</p>
              </div>
            </div>

            {/* Version History */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <History className="h-4 w-4" />
                  Version History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Version</TableHead>
                      <TableHead>Uploaded</TableHead>
                      <TableHead>By</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Remarks</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {document.versions.map((version) => (
                      <TableRow key={version.id}>
                        <TableCell>
                          <Badge variant="outline">v{version.version}</Badge>
                        </TableCell>
                        <TableCell>{new Date(version.uploadedAt).toLocaleDateString()}</TableCell>
                        <TableCell>{version.uploadedBy}</TableCell>
                        <TableCell>{formatFileSize(version.fileSize)}</TableCell>
                        <TableCell className="text-muted-foreground">{version.remarks || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </ScrollArea>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button variant="outline" onClick={() => onAction('download', document)}>
            <Download className="h-4 w-4 mr-2" /> Download
          </Button>
          {(document.status === 'PENDING' || document.status === 'UNDER_REVIEW') && (
            <>
              <Button variant="destructive" onClick={() => onAction('reject', document)}>
                <Trash2 className="h-4 w-4 mr-2" /> Reject
              </Button>
              <Button onClick={() => onAction('verify', document)}>
                <CheckCircle className="h-4 w-4 mr-2" /> Verify
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============================================
// MAIN COMPONENT
// ============================================

export default function DocumentsPage() {
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [documents, setDocuments] = useState<Document[]>(mockDocuments);
  const [useRealData, setUseRealData] = useState(false);
  const { toast } = useToast();

  // Fetch real data from API (using empty string as default customerId)
  const { data: documentsData, isLoading } = useCustomerDocuments('');

  // Update documents when API data loads
  React.useEffect(() => {
    if (documentsData?.documents && documentsData.documents.length > 0) {
      const apiDocuments = documentsData.documents.map((d: { id: string; name: string; category?: string; status?: string; createdAt: string; customerName?: string; projectName?: string; tags?: string[] }) => ({
        id: d.id,
        name: d.name,
        category: d.category || 'OTHER',
        status: d.status || 'PENDING',
        uploadedAt: d.createdAt,
        customerName: d.customerName,
        projectName: d.projectName,
        tags: d.tags || [],
      }));
      setDocuments(apiDocuments);
      setUseRealData(true);
    }
  }, [documentsData]);

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  // Filter documents
  const filteredDocuments = documents.filter(d => {
    const matchesSearch = d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.customerName?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (d.projectName?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      d.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = categoryFilter === 'all' || d.category === categoryFilter;
    const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Documents by category for category tab
  const documentsByCategory = useMemo(() => {
    const categories: DocumentCategory[] = ['KYC', 'LEGAL', 'FINANCIAL', 'PROPERTY', 'AGREEMENT', 'OTHER'];
    return categories.map(cat => ({
      category: cat,
      documents: filteredDocuments.filter(d => d.category === cat),
    }));
  }, [filteredDocuments]);

  const handleSelectDocument = (docId: string, checked: boolean) => {
    if (checked) {
      setSelectedDocuments(prev => [...prev, docId]);
    } else {
      setSelectedDocuments(prev => prev.filter(id => id !== docId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedDocuments(filteredDocuments.map(d => d.id));
    } else {
      setSelectedDocuments([]);
    }
  };

  const handleAction = (action: string, document: Document) => {
    switch (action) {
      case 'view':
        setSelectedDocument(document);
        setDetailOpen(true);
        break;
      case 'download':
        toast({ title: 'Downloading', description: `Downloading ${document.name}` });
        break;
      case 'verify':
        toast({ title: 'Document Verified', description: `${document.name} has been verified` });
        setDetailOpen(false);
        break;
      case 'reject':
        toast({ title: 'Document Rejected', description: `${document.name} has been rejected`, variant: 'destructive' });
        setDetailOpen(false);
        break;
      case 'archive':
        toast({ title: 'Document Archived', description: `${document.name} has been archived` });
        break;
    }
  };

  const handleUpload = (data: Partial<Document>) => {
    console.log('Uploading document:', data);
  };

  const handleBulkAction = (action: string) => {
    if (selectedDocuments.length === 0) {
      toast({ title: 'No Selection', description: 'Please select documents first', variant: 'destructive' });
      return;
    }
    toast({ title: 'Bulk Action', description: `${action} applied to ${selectedDocuments.length} documents` });
    setSelectedDocuments([]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <FolderOpen className="h-6 w-6" />
            Document Management
          </h2>
          <p className="text-muted-foreground">
            Manage and organize all documents with access control
          </p>
        </div>
        <div className="flex gap-2">
          {selectedDocuments.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  Bulk Actions ({selectedDocuments.length})
                  <ChevronDown className="h-4 w-4 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => handleBulkAction('verify')}>
                  <CheckCircle className="h-4 w-4 mr-2" /> Verify Selected
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleBulkAction('archive')}>
                  <Archive className="h-4 w-4 mr-2" /> Archive Selected
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => handleBulkAction('delete')} className="text-red-600">
                  <Trash className="h-4 w-4 mr-2" /> Delete Selected
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <Button onClick={() => setUploadOpen(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Upload Documents
          </Button>
        </div>
      </div>

      {/* Statistics */}
      <StatsCards documents={mockDocuments} />

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="all">All Documents</TabsTrigger>
          <TabsTrigger value="categories">By Category</TabsTrigger>
        </TabsList>

        {/* All Documents Tab */}
        <TabsContent value="all" className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search documents..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full md:w-44">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="KYC">KYC</SelectItem>
                <SelectItem value="LEGAL">Legal</SelectItem>
                <SelectItem value="FINANCIAL">Financial</SelectItem>
                <SelectItem value="PROPERTY">Property</SelectItem>
                <SelectItem value="AGREEMENT">Agreement</SelectItem>
                <SelectItem value="OTHER">Other</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-44">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                <SelectItem value="VERIFIED">Verified</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Documents Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedDocuments.length === filteredDocuments.length && filteredDocuments.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead>Document</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Related To</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Access</TableHead>
                    <TableHead>Uploaded</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDocuments.map((doc) => (
                    <TableRow key={doc.id} className="cursor-pointer hover:bg-muted/50">
                      <TableCell>
                        <Checkbox
                          checked={selectedDocuments.includes(doc.id)}
                          onCheckedChange={(checked) => handleSelectDocument(doc.id, checked as boolean)}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {getFileIcon(doc.fileType)}
                          <div>
                            <p className="font-medium">{doc.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {doc.fileType} • {formatFileSize(doc.fileSize)}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{getCategoryBadge(doc.category)}</TableCell>
                      <TableCell>
                        {doc.customerName && (
                          <div className="flex items-center gap-1 text-sm">
                            <User className="h-3 w-3" />
                            {doc.customerName}
                          </div>
                        )}
                        {doc.projectName && (
                          <div className="flex items-center gap-1 text-sm">
                            <Building className="h-3 w-3" />
                            {doc.projectName}
                          </div>
                        )}
                        {!doc.customerName && !doc.projectName && '-'}
                      </TableCell>
                      <TableCell>{getStatusBadge(doc.status)}</TableCell>
                      <TableCell>{getAccessLevelBadge(doc.accessLevel)}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <p>{new Date(doc.uploadedAt).toLocaleDateString()}</p>
                          <p className="text-xs text-muted-foreground">{doc.uploadedBy}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" onClick={() => handleAction('view', doc)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button size="sm" variant="ghost">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleAction('download', doc)}>
                                <Download className="h-4 w-4 mr-2" /> Download
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <History className="h-4 w-4 mr-2" /> Version History
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleAction('archive', doc)}>
                                <Archive className="h-4 w-4 mr-2" /> Archive
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {filteredDocuments.length === 0 && (
                <div className="text-center py-12">
                  <FolderOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No documents found matching your criteria</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Categories Tab */}
        <TabsContent value="categories" className="space-y-4">
          {documentsByCategory.map(({ category, documents }) => (
            <Collapsible key={category} defaultOpen>
              <Card>
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-muted/50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {getCategoryBadge(category)}
                        <CardTitle className="text-base">
                          {category} Documents
                        </CardTitle>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{documents.length} files</Badge>
                        <ChevronDown className="h-4 w-4" />
                      </div>
                    </div>
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent className="pt-0">
                    {documents.length > 0 ? (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Document</TableHead>
                            <TableHead>Related To</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Uploaded</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {documents.map((doc) => (
                            <TableRow key={doc.id}>
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  {getFileIcon(doc.fileType)}
                                  <div>
                                    <p className="font-medium">{doc.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                      {formatFileSize(doc.fileSize)}
                                    </p>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                {doc.customerName || doc.projectName || '-'}
                              </TableCell>
                              <TableCell>{getStatusBadge(doc.status)}</TableCell>
                              <TableCell>{new Date(doc.uploadedAt).toLocaleDateString()}</TableCell>
                              <TableCell className="text-right">
                                <Button size="sm" variant="ghost" onClick={() => handleAction('view', doc)}>
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => handleAction('download', doc)}>
                                  <Download className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    ) : (
                      <p className="text-center py-8 text-muted-foreground">No documents in this category</p>
                    )}
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          ))}
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <UploadDocumentDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUpload={handleUpload}
      />

      <DocumentDetailDialog
        document={selectedDocument}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onAction={handleAction}
      />
    </div>
  );
}
