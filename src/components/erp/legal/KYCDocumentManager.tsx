'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  FileText,
  Upload,
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Building2,
  Phone,
  Mail,
  Calendar,
  MoreHorizontal,
  Download,
  Trash2,
  FileCheck,
  FileX,
  FileUp,
  ImageIcon,
  FileSpreadsheet,
  ZoomIn,
  ZoomOut,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Plus,
  Send,
  Users,
  Shield,
  AlertCircle,
  Clock4,
  CheckCircle,
  X,
  RefreshCw,
  History,
  User,
  Building,
  CreditCard,
  Wallet,
  Camera,
  File,
  Filter,
  ArrowUpDown,
  ExternalLink,
  Copy,
  Printer,
  Share2,
  MessageSquare,
  Loader2,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// ============================================
// TYPES & INTERFACES
// ============================================

type KYCDocumentStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
type DocumentCategory = 'IDENTITY_PROOF' | 'ADDRESS_PROOF' | 'INCOME_PROOF' | 'PHOTOGRAPHS' | 'OTHERS';
type DocumentType = 
  | 'PAN_CARD' 
  | 'AADHAAR_CARD' 
  | 'PASSPORT' 
  | 'VOTER_ID'
  | 'DRIVING_LICENSE'
  | 'UTILITY_BILL' 
  | 'BANK_STATEMENT' 
  | 'SALARY_SLIPS' 
  | 'ITR' 
  | 'PASSPORT_PHOTO'
  | 'OTHER';

interface KYCDocument {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  bookingNumber?: string;
  category: DocumentCategory;
  documentType: DocumentType;
  documentLabel: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  status: KYCDocumentStatus;
  isMandatory: boolean;
  side?: 'FRONT' | 'BACK';
  expiryDate?: string;
  rejectionReason?: string;
  verificationNotes?: string;
  uploadedBy: string;
  uploadedAt: string;
  verifiedBy?: string;
  verifiedAt?: string;
  extractedData?: Record<string, string>;
  auditLog: AuditLogEntry[];
}

interface AuditLogEntry {
  id: string;
  action: string;
  performedBy: string;
  performedAt: string;
  details?: string;
}

interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  customerNumber: string;
  kycCompletionStatus: number;
  bookingNumbers: string[];
  kycStatus: 'PENDING' | 'IN_PROGRESS' | 'VERIFIED' | 'REJECTED';
}

interface DocumentTypeConfig {
  type: DocumentType;
  label: string;
  mandatory: boolean;
  requiresExpiry: boolean;
  requiresBothSides: boolean;
  icon: React.ReactNode;
}

// ============================================
// CONFIGURATIONS
// ============================================

const DOCUMENT_CATEGORIES: Record<DocumentCategory, { label: string; description: string; types: DocumentTypeConfig[] }> = {
  IDENTITY_PROOF: {
    label: 'Identity Proof',
    description: 'Government-issued identification documents',
    types: [
      { type: 'PAN_CARD', label: 'PAN Card', mandatory: true, requiresExpiry: false, requiresBothSides: false, icon: <CreditCard className="h-4 w-4" /> },
      { type: 'AADHAAR_CARD', label: 'Aadhaar Card', mandatory: true, requiresExpiry: false, requiresBothSides: true, icon: <CreditCard className="h-4 w-4" /> },
      { type: 'PASSPORT', label: 'Passport', mandatory: false, requiresExpiry: true, requiresBothSides: false, icon: <FileText className="h-4 w-4" /> },
      { type: 'VOTER_ID', label: 'Voter ID', mandatory: false, requiresExpiry: false, requiresBothSides: true, icon: <CreditCard className="h-4 w-4" /> },
      { type: 'DRIVING_LICENSE', label: 'Driving License', mandatory: false, requiresExpiry: true, requiresBothSides: true, icon: <CreditCard className="h-4 w-4" /> },
    ],
  },
  ADDRESS_PROOF: {
    label: 'Address Proof',
    description: 'Documents proving residential address',
    types: [
      { type: 'UTILITY_BILL', label: 'Utility Bill', mandatory: false, requiresExpiry: false, requiresBothSides: false, icon: <File className="h-4 w-4" /> },
      { type: 'BANK_STATEMENT', label: 'Bank Statement', mandatory: false, requiresExpiry: false, requiresBothSides: false, icon: <FileSpreadsheet className="h-4 w-4" /> },
      { type: 'PASSPORT', label: 'Passport', mandatory: false, requiresExpiry: true, requiresBothSides: false, icon: <FileText className="h-4 w-4" /> },
    ],
  },
  INCOME_PROOF: {
    label: 'Income Proof',
    description: 'Documents showing income or financial status',
    types: [
      { type: 'SALARY_SLIPS', label: 'Salary Slips (3 months)', mandatory: false, requiresExpiry: false, requiresBothSides: false, icon: <FileSpreadsheet className="h-4 w-4" /> },
      { type: 'BANK_STATEMENT', label: 'Bank Statements (6 months)', mandatory: false, requiresExpiry: false, requiresBothSides: false, icon: <FileSpreadsheet className="h-4 w-4" /> },
      { type: 'ITR', label: 'ITR (2 years)', mandatory: false, requiresExpiry: false, requiresBothSides: false, icon: <FileText className="h-4 w-4" /> },
    ],
  },
  PHOTOGRAPHS: {
    label: 'Photographs',
    description: 'Passport size photographs',
    types: [
      { type: 'PASSPORT_PHOTO', label: 'Passport Size Photo', mandatory: true, requiresExpiry: false, requiresBothSides: false, icon: <Camera className="h-4 w-4" /> },
    ],
  },
  OTHERS: {
    label: 'Other Documents',
    description: 'Additional documents as required',
    types: [
      { type: 'OTHER', label: 'Other Document', mandatory: false, requiresExpiry: false, requiresBothSides: false, icon: <File className="h-4 w-4" /> },
    ],
  },
};

const STATUS_CONFIG: Record<KYCDocumentStatus, { label: string; color: string; bgColor: string; icon: React.ReactNode }> = {
  PENDING: { label: 'Pending Review', color: 'text-yellow-700', bgColor: 'bg-yellow-100 border-yellow-300', icon: <Clock className="h-4 w-4" /> },
  UNDER_REVIEW: { label: 'Under Review', color: 'text-blue-700', bgColor: 'bg-blue-100 border-blue-300', icon: <Eye className="h-4 w-4" /> },
  APPROVED: { label: 'Approved', color: 'text-green-700', bgColor: 'bg-green-100 border-green-300', icon: <CheckCircle2 className="h-4 w-4" /> },
  REJECTED: { label: 'Rejected', color: 'text-red-700', bgColor: 'bg-red-100 border-red-300', icon: <XCircle className="h-4 w-4" /> },
  EXPIRED: { label: 'Expired', color: 'text-orange-700', bgColor: 'bg-orange-100 border-orange-300', icon: <AlertTriangle className="h-4 w-4" /> },
};

const KYC_STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  PENDING: { label: 'Pending', color: 'text-yellow-600', bgColor: 'bg-yellow-100' },
  IN_PROGRESS: { label: 'In Progress', color: 'text-blue-600', bgColor: 'bg-blue-100' },
  VERIFIED: { label: 'Verified', color: 'text-green-600', bgColor: 'bg-green-100' },
  REJECTED: { label: 'Rejected', color: 'text-red-600', bgColor: 'bg-red-100' },
};

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];

// ============================================
// MOCK DATA
// ============================================

const MOCK_CUSTOMERS: Customer[] = [
  {
    id: 'cust-001',
    name: 'Rajesh Kumar',
    phone: '+91-98765-43210',
    email: 'rajesh.kumar@email.com',
    customerNumber: 'CUST-001',
    kycCompletionStatus: 75,
    bookingNumbers: ['BK-2024-001'],
    kycStatus: 'IN_PROGRESS',
  },
  {
    id: 'cust-002',
    name: 'Priya Sharma',
    phone: '+91-87654-32109',
    email: 'priya.sharma@email.com',
    customerNumber: 'CUST-002',
    kycCompletionStatus: 100,
    bookingNumbers: ['BK-2024-002'],
    kycStatus: 'VERIFIED',
  },
  {
    id: 'cust-003',
    name: 'Amit Patel',
    phone: '+91-76543-21098',
    email: 'amit.patel@email.com',
    customerNumber: 'CUST-003',
    kycCompletionStatus: 25,
    bookingNumbers: [],
    kycStatus: 'PENDING',
  },
  {
    id: 'cust-004',
    name: 'Sunita Reddy',
    phone: '+91-65432-10987',
    email: 'sunita.reddy@email.com',
    customerNumber: 'CUST-004',
    kycCompletionStatus: 50,
    bookingNumbers: ['BK-2024-003', 'BK-2024-004'],
    kycStatus: 'IN_PROGRESS',
  },
];

const MOCK_DOCUMENTS: KYCDocument[] = [
  {
    id: 'doc-001',
    customerId: 'cust-001',
    customerName: 'Rajesh Kumar',
    customerPhone: '+91-98765-43210',
    customerEmail: 'rajesh.kumar@email.com',
    bookingNumber: 'BK-2024-001',
    category: 'IDENTITY_PROOF',
    documentType: 'PAN_CARD',
    documentLabel: 'PAN Card',
    fileName: 'pan_card_front.pdf',
    fileUrl: '/documents/pan_card_front.pdf',
    fileSize: 1024000,
    mimeType: 'application/pdf',
    status: 'APPROVED',
    isMandatory: true,
    side: 'FRONT',
    uploadedBy: 'System',
    uploadedAt: '2024-01-15T10:30:00Z',
    verifiedBy: 'Legal Manager',
    verifiedAt: '2024-01-16T14:00:00Z',
    extractedData: { panNumber: 'ABCDE1234F', name: 'Rajesh Kumar' },
    auditLog: [
      { id: 'log-001', action: 'Document uploaded', performedBy: 'System', performedAt: '2024-01-15T10:30:00Z' },
      { id: 'log-002', action: 'Document approved', performedBy: 'Legal Manager', performedAt: '2024-01-16T14:00:00Z', details: 'All details verified' },
    ],
  },
  {
    id: 'doc-002',
    customerId: 'cust-001',
    customerName: 'Rajesh Kumar',
    customerPhone: '+91-98765-43210',
    customerEmail: 'rajesh.kumar@email.com',
    bookingNumber: 'BK-2024-001',
    category: 'IDENTITY_PROOF',
    documentType: 'AADHAAR_CARD',
    documentLabel: 'Aadhaar Card (Front)',
    fileName: 'aadhaar_front.jpg',
    fileUrl: '/documents/aadhaar_front.jpg',
    fileSize: 2048000,
    mimeType: 'image/jpeg',
    status: 'UNDER_REVIEW',
    isMandatory: true,
    side: 'FRONT',
    uploadedBy: 'Rajesh Kumar',
    uploadedAt: '2024-01-20T09:15:00Z',
    auditLog: [
      { id: 'log-003', action: 'Document uploaded', performedBy: 'Rajesh Kumar', performedAt: '2024-01-20T09:15:00Z' },
      { id: 'log-004', action: 'Marked for review', performedBy: 'System', performedAt: '2024-01-20T09:15:00Z' },
    ],
  },
  {
    id: 'doc-003',
    customerId: 'cust-001',
    customerName: 'Rajesh Kumar',
    customerPhone: '+91-98765-43210',
    customerEmail: 'rajesh.kumar@email.com',
    bookingNumber: 'BK-2024-001',
    category: 'IDENTITY_PROOF',
    documentType: 'AADHAAR_CARD',
    documentLabel: 'Aadhaar Card (Back)',
    fileName: 'aadhaar_back.jpg',
    fileUrl: '/documents/aadhaar_back.jpg',
    fileSize: 1800000,
    mimeType: 'image/jpeg',
    status: 'PENDING',
    isMandatory: true,
    side: 'BACK',
    uploadedBy: 'Rajesh Kumar',
    uploadedAt: '2024-01-20T09:16:00Z',
    auditLog: [
      { id: 'log-005', action: 'Document uploaded', performedBy: 'Rajesh Kumar', performedAt: '2024-01-20T09:16:00Z' },
    ],
  },
  {
    id: 'doc-004',
    customerId: 'cust-003',
    customerName: 'Amit Patel',
    customerPhone: '+91-76543-21098',
    customerEmail: 'amit.patel@email.com',
    category: 'IDENTITY_PROOF',
    documentType: 'PAN_CARD',
    documentLabel: 'PAN Card',
    fileName: 'pan_scan.pdf',
    fileUrl: '/documents/pan_scan.pdf',
    fileSize: 512000,
    mimeType: 'application/pdf',
    status: 'REJECTED',
    isMandatory: true,
    rejectionReason: 'Image quality too poor. Please upload a clearer copy.',
    uploadedBy: 'Amit Patel',
    uploadedAt: '2024-01-18T16:45:00Z',
    verifiedBy: 'Legal Executive',
    verifiedAt: '2024-01-19T11:00:00Z',
    auditLog: [
      { id: 'log-006', action: 'Document uploaded', performedBy: 'Amit Patel', performedAt: '2024-01-18T16:45:00Z' },
      { id: 'log-007', action: 'Document rejected', performedBy: 'Legal Executive', performedAt: '2024-01-19T11:00:00Z', details: 'Image quality too poor' },
    ],
  },
  {
    id: 'doc-005',
    customerId: 'cust-002',
    customerName: 'Priya Sharma',
    customerPhone: '+91-87654-32109',
    customerEmail: 'priya.sharma@email.com',
    bookingNumber: 'BK-2024-002',
    category: 'IDENTITY_PROOF',
    documentType: 'PASSPORT',
    documentLabel: 'Passport',
    fileName: 'passport.pdf',
    fileUrl: '/documents/passport.pdf',
    fileSize: 3072000,
    mimeType: 'application/pdf',
    status: 'EXPIRED',
    isMandatory: false,
    expiryDate: '2024-01-10',
    uploadedBy: 'Priya Sharma',
    uploadedAt: '2023-12-15T14:30:00Z',
    verifiedBy: 'Legal Manager',
    verifiedAt: '2023-12-16T10:00:00Z',
    auditLog: [
      { id: 'log-008', action: 'Document uploaded', performedBy: 'Priya Sharma', performedAt: '2023-12-15T14:30:00Z' },
      { id: 'log-009', action: 'Document approved', performedBy: 'Legal Manager', performedAt: '2023-12-16T10:00:00Z' },
      { id: 'log-010', action: 'Document expired', performedBy: 'System', performedAt: '2024-01-10T00:00:00Z' },
    ],
  },
];

// ============================================
// UTILITY FUNCTIONS
// ============================================

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatDateTime = (dateString: string): string => {
  return new Date(dateString).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// ============================================
// MAIN COMPONENT
// ============================================

export function KYCDocumentManager() {
  const { toast } = useToast();
  
  // State
  const [activeTab, setActiveTab] = useState<string>('documents');
  const [customers, setCustomers] = useState<Customer[]>(MOCK_CUSTOMERS);
  const [documents, setDocuments] = useState<KYCDocument[]>(MOCK_DOCUMENTS);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<KYCDocument | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  
  // Dialog states
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [reviewSheetOpen, setReviewSheetOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [bulkUploadDialogOpen, setBulkUploadDialogOpen] = useState(false);
  const [expiryAlertsDialogOpen, setExpiryAlertsDialogOpen] = useState(false);
  
  // Upload state
  const [uploadCategory, setUploadCategory] = useState<DocumentCategory>('IDENTITY_PROOF');
  const [uploadDocumentType, setUploadDocumentType] = useState<DocumentType>('PAN_CARD');
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadExpiryDate, setUploadExpiryDate] = useState('');
  const [uploadNotes, setUploadNotes] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  
  // Review state
  const [reviewNotes, setReviewNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [verificationChecklist, setVerificationChecklist] = useState({
    documentReadable: false,
    detailsMatch: false,
    photoClear: false,
    signatureVisible: false,
    noTampering: false,
  });
  
  // Preview state
  const [previewZoom, setPreviewZoom] = useState(100);
  const [previewRotation, setPreviewRotation] = useState(0);
  
  // Bulk operations
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<KYCDocumentStatus>('APPROVED');
  
  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Computed values
  const filteredCustomers = customers.filter(customer => {
    const matchesSearch = 
      customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.phone.includes(searchQuery) ||
      customer.customerNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.bookingNumbers.some(b => b.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSearch;
  });
  
  const filteredDocuments = documents.filter(doc => {
    const matchesCustomer = !selectedCustomer || doc.customerId === selectedCustomer.id;
    const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || doc.category === categoryFilter;
    return matchesCustomer && matchesStatus && matchesCategory;
  });
  
  const customerDocuments = selectedCustomer 
    ? documents.filter(d => d.customerId === selectedCustomer.id)
    : [];
  
  const expiredDocuments = documents.filter(d => d.status === 'EXPIRED');
  const pendingDocuments = documents.filter(d => d.status === 'PENDING' || d.status === 'UNDER_REVIEW');
  
  // Calculate KYC completion for customer
  const calculateKYCCompletion = (customerId: string): number => {
    const docs = documents.filter(d => d.customerId === customerId);
    const mandatoryDocs = docs.filter(d => d.isMandatory);
    if (mandatoryDocs.length === 0) return 0;
    const approvedMandatory = mandatoryDocs.filter(d => d.status === 'APPROVED');
    return Math.round((approvedMandatory.length / mandatoryDocs.length) * 100);
  };
  
  // Get mandatory documents status for customer
  const getMandatoryDocsStatus = (customerId: string) => {
    const mandatoryTypes: DocumentType[] = ['PAN_CARD', 'AADHAAR_CARD', 'PASSPORT_PHOTO'];
    return mandatoryTypes.map(type => {
      const docs = documents.filter(d => d.customerId === customerId && d.documentType === type);
      const approved = docs.some(d => d.status === 'APPROVED');
      const pending = docs.some(d => d.status === 'PENDING' || d.status === 'UNDER_REVIEW');
      return { type, uploaded: docs.length > 0, approved, pending };
    });
  };
  
  // Statistics
  const stats = {
    total: documents.length,
    pending: documents.filter(d => d.status === 'PENDING').length,
    underReview: documents.filter(d => d.status === 'UNDER_REVIEW').length,
    approved: documents.filter(d => d.status === 'APPROVED').length,
    rejected: documents.filter(d => d.status === 'REJECTED').length,
    expired: documents.filter(d => d.status === 'EXPIRED').length,
  };
  
  // Handlers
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
    
    const files = Array.from(e.dataTransfer.files);
    const validFiles = files.filter(file => {
      const isValidType = ALLOWED_FILE_TYPES.includes(file.type);
      const isValidSize = file.size <= MAX_FILE_SIZE;
      return isValidType && isValidSize;
    });
    
    if (validFiles.length !== files.length) {
      toast({
        title: 'Invalid files',
        description: 'Some files were rejected. Only PDF, JPG, PNG files under 5MB are allowed.',
        variant: 'destructive',
      });
    }
    
    setUploadFiles(prev => [...prev, ...validFiles]);
  }, [toast]);
  
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      const validFiles = files.filter(file => {
        const isValidType = ALLOWED_FILE_TYPES.includes(file.type);
        const isValidSize = file.size <= MAX_FILE_SIZE;
        return isValidType && isValidSize;
      });
      
      if (validFiles.length !== files.length) {
        toast({
          title: 'Invalid files',
          description: 'Some files were rejected. Only PDF, JPG, PNG files under 5MB are allowed.',
          variant: 'destructive',
        });
      }
      
      setUploadFiles(prev => [...prev, ...validFiles]);
    }
  };
  
  const removeUploadFile = (index: number) => {
    setUploadFiles(prev => prev.filter((_, i) => i !== index));
  };
  
  const handleUpload = async () => {
    if (!selectedCustomer || uploadFiles.length === 0) return;
    
    setIsUploading(true);
    
    try {
      // Simulate upload
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const newDocuments: KYCDocument[] = uploadFiles.map((file, index) => ({
        id: `doc-${Date.now()}-${index}`,
        customerId: selectedCustomer.id,
        customerName: selectedCustomer.name,
        customerPhone: selectedCustomer.phone,
        customerEmail: selectedCustomer.email,
        bookingNumber: selectedCustomer.bookingNumbers[0],
        category: uploadCategory,
        documentType: uploadDocumentType,
        documentLabel: DOCUMENT_CATEGORIES[uploadCategory].types.find(t => t.type === uploadDocumentType)?.label || uploadDocumentType,
        fileName: file.name,
        fileUrl: `/documents/${file.name}`,
        fileSize: file.size,
        mimeType: file.type,
        status: 'PENDING',
        isMandatory: DOCUMENT_CATEGORIES[uploadCategory].types.find(t => t.type === uploadDocumentType)?.mandatory || false,
        expiryDate: uploadExpiryDate || undefined,
        uploadedBy: 'Current User',
        uploadedAt: new Date().toISOString(),
        auditLog: [
          {
            id: `log-${Date.now()}`,
            action: 'Document uploaded',
            performedBy: 'Current User',
            performedAt: new Date().toISOString(),
            details: uploadNotes || undefined,
          },
        ],
      }));
      
      setDocuments(prev => [...prev, ...newDocuments]);
      setUploadFiles([]);
      setUploadDialogOpen(false);
      setUploadNotes('');
      setUploadExpiryDate('');
      
      toast({
        title: 'Documents uploaded',
        description: `${newDocuments.length} document(s) uploaded successfully.`,
      });
    } catch (error) {
      toast({
        title: 'Upload failed',
        description: 'Failed to upload documents. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };
  
  const handleVerify = async (approve: boolean) => {
    if (!selectedDocument) return;
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setDocuments(prev => prev.map(doc => {
        if (doc.id === selectedDocument.id) {
          return {
            ...doc,
            status: approve ? 'APPROVED' : 'REJECTED',
            verifiedBy: 'Current User',
            verifiedAt: new Date().toISOString(),
            rejectionReason: approve ? undefined : rejectionReason,
            verificationNotes: reviewNotes,
            auditLog: [
              ...doc.auditLog,
              {
                id: `log-${Date.now()}`,
                action: approve ? 'Document approved' : 'Document rejected',
                performedBy: 'Current User',
                performedAt: new Date().toISOString(),
                details: reviewNotes || rejectionReason,
              },
            ],
          };
        }
        return doc;
      }));
      
      setReviewSheetOpen(false);
      setRejectDialogOpen(false);
      setSelectedDocument(null);
      setReviewNotes('');
      setRejectionReason('');
      setVerificationChecklist({
        documentReadable: false,
        detailsMatch: false,
        photoClear: false,
        signatureVisible: false,
        noTampering: false,
      });
      
      toast({
        title: approve ? 'Document approved' : 'Document rejected',
        description: `Document has been ${approve ? 'approved' : 'rejected'} successfully.`,
      });
    } catch (error) {
      toast({
        title: 'Action failed',
        description: 'Failed to update document status.',
        variant: 'destructive',
      });
    }
  };
  
  const handleBulkVerify = async () => {
    if (selectedDocuments.length === 0) return;
    
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setDocuments(prev => prev.map(doc => {
        if (selectedDocuments.includes(doc.id)) {
          return {
            ...doc,
            status: bulkStatus,
            verifiedBy: 'Current User',
            verifiedAt: new Date().toISOString(),
            auditLog: [
              ...doc.auditLog,
              {
                id: `log-${Date.now()}`,
                action: `Bulk ${bulkStatus.toLowerCase()}`,
                performedBy: 'Current User',
                performedAt: new Date().toISOString(),
              },
            ],
          };
        }
        return doc;
      }));
      
      setSelectedDocuments([]);
      toast({
        title: 'Bulk operation complete',
        description: `${selectedDocuments.length} documents updated to ${bulkStatus}.`,
      });
    } catch (error) {
      toast({
        title: 'Bulk operation failed',
        variant: 'destructive',
      });
    }
  };
  
  const handleDelete = async (documentId: string) => {
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setDocuments(prev => prev.filter(d => d.id !== documentId));
      
      toast({
        title: 'Document deleted',
        description: 'Document has been removed.',
      });
    } catch (error) {
      toast({
        title: 'Delete failed',
        variant: 'destructive',
      });
    }
  };
  
  const exportVerifiedDocuments = () => {
    const verifiedDocs = documents.filter(d => d.status === 'APPROVED');
    const csv = [
      ['Customer Name', 'Customer Number', 'Document Type', 'Status', 'Uploaded At', 'Verified At', 'Verified By'].join(','),
      ...verifiedDocs.map(d => [
        d.customerName,
        d.customerId,
        d.documentLabel,
        d.status,
        formatDate(d.uploadedAt),
        d.verifiedAt ? formatDate(d.verifiedAt) : '',
        d.verifiedBy || '',
      ].join(',')),
    ].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `verified_documents_${formatDate(new Date().toISOString())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast({
      title: 'Export complete',
      description: `${verifiedDocs.length} verified documents exported.`,
    });
  };
  
  const requestAdditionalDocuments = () => {
    toast({
      title: 'Request sent',
      description: 'Customer has been notified to upload additional documents.',
    });
  };
  
  // Render document category badge
  const renderCategoryBadge = (category: DocumentCategory) => {
    const config = DOCUMENT_CATEGORIES[category];
    return (
      <Badge variant="outline" className="font-normal">
        {config.label}
      </Badge>
    );
  };
  
  // Render document status badge
  const renderStatusBadge = (status: KYCDocumentStatus) => {
    const config = STATUS_CONFIG[status];
    return (
      <Badge className={`${config.bgColor} ${config.color} border`}>
        <span className="flex items-center gap-1">
          {config.icon}
          {config.label}
        </span>
      </Badge>
    );
  };
  
  // Render KYC status badge
  const renderKYCStatusBadge = (status: string) => {
    const config = KYC_STATUS_CONFIG[status];
    return (
      <Badge className={`${config.bgColor} ${config.color}`}>
        {config.label}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">KYC Document Management</h2>
          <p className="text-muted-foreground">Upload, verify, and manage customer KYC documents</p>
        </div>
        <div className="flex items-center gap-2">
          {expiredDocuments.length > 0 && (
            <Button variant="outline" onClick={() => setExpiryAlertsDialogOpen(true)}>
              <AlertTriangle className="h-4 w-4 mr-2 text-orange-500" />
              Expiry Alerts ({expiredDocuments.length})
            </Button>
          )}
          <Button variant="outline" onClick={exportVerifiedDocuments}>
            <Download className="h-4 w-4 mr-2" />
            Export Verified
          </Button>
          <Button onClick={() => setBulkUploadDialogOpen(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Bulk Upload
          </Button>
        </div>
      </div>
      
      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <FileText className="h-5 w-5 text-gray-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total</p>
                <p className="text-xl font-bold">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Eye className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">In Review</p>
                <p className="text-xl font-bold text-blue-600">{stats.underReview}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Approved</p>
                <p className="text-xl font-bold text-green-600">{stats.approved}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <XCircle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Rejected</p>
                <p className="text-xl font-bold text-red-600">{stats.rejected}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Expired</p>
                <p className="text-xl font-bold text-orange-600">{stats.expired}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Customer List */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Customers</CardTitle>
            <div className="relative mt-2">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, phone, booking..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[500px]">
              <div className="p-2">
                {filteredCustomers.map(customer => (
                  <div
                    key={customer.id}
                    onClick={() => setSelectedCustomer(customer)}
                    className={`p-3 rounded-lg cursor-pointer mb-2 border transition-colors ${
                      selectedCustomer?.id === customer.id
                        ? 'bg-primary/10 border-primary'
                        : 'hover:bg-muted/50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback>
                            {customer.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{customer.name}</p>
                          <p className="text-xs text-muted-foreground">{customer.customerNumber}</p>
                        </div>
                      </div>
                      {renderKYCStatusBadge(customer.kycStatus)}
                    </div>
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-muted-foreground">KYC Completion</span>
                        <span className="font-medium">{customer.kycCompletionStatus}%</span>
                      </div>
                      <Progress value={customer.kycCompletionStatus} className="h-1.5" />
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                      <Phone className="h-3 w-3" />
                      {customer.phone}
                    </div>
                    {customer.bookingNumbers.length > 0 && (
                      <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <Building2 className="h-3 w-3" />
                        {customer.bookingNumbers.join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
        
        {/* Documents Panel */}
        <Card className="lg:col-span-3">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg">
                  {selectedCustomer ? `${selectedCustomer.name}'s Documents` : 'All Documents'}
                </CardTitle>
                <CardDescription>
                  {selectedCustomer 
                    ? `KYC completion: ${calculateKYCCompletion(selectedCustomer.id)}%`
                    : 'Showing all KYC documents'}
                </CardDescription>
              </div>
              {selectedCustomer && (
                <Button onClick={() => setUploadDialogOpen(true)}>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Document
                </Button>
              )}
            </div>
            
            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3 mt-4">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                  <SelectItem value="EXPIRED">Expired</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {Object.entries(DOCUMENT_CATEGORIES).map(([key, value]) => (
                    <SelectItem key={key} value={key}>{value.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {selectedDocuments.length > 0 && (
                <div className="flex items-center gap-2 ml-auto">
                  <span className="text-sm text-muted-foreground">
                    {selectedDocuments.length} selected
                  </span>
                  <Select value={bulkStatus} onValueChange={(v) => setBulkStatus(v as KYCDocumentStatus)}>
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="APPROVED">Approve All</SelectItem>
                      <SelectItem value="REJECTED">Reject All</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button size="sm" onClick={handleBulkVerify}>
                    Apply
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setSelectedDocuments([])}>
                    Clear
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          
          <CardContent>
            {selectedCustomer && (
              <>
                {/* Mandatory Documents Status */}
                <div className="mb-6">
                  <h4 className="text-sm font-medium mb-3">Mandatory Documents Status</h4>
                  <div className="flex flex-wrap gap-3">
                    {getMandatoryDocsStatus(selectedCustomer.id).map(doc => (
                      <div
                        key={doc.type}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${
                          doc.approved
                            ? 'bg-green-50 border-green-200'
                            : doc.pending
                            ? 'bg-yellow-50 border-yellow-200'
                            : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        {doc.approved ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : doc.pending ? (
                          <Clock className="h-4 w-4 text-yellow-600" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-gray-400" />
                        )}
                        <span className="text-sm">
                          {DOCUMENT_CATEGORIES.IDENTITY_PROOF.types.find(t => t.type === doc.type)?.label || doc.type}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Document Categories */}
                <Tabs defaultValue="all" className="w-full">
                  <TabsList className="w-full justify-start mb-4">
                    <TabsTrigger value="all">All Documents</TabsTrigger>
                    {Object.entries(DOCUMENT_CATEGORIES).map(([key, value]) => (
                      <TabsTrigger key={key} value={key}>{value.label}</TabsTrigger>
                    ))}
                  </TabsList>
                  
                  <TabsContent value="all" className="mt-0">
                    {filteredDocuments.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No documents found</p>
                        <Button variant="outline" className="mt-4" onClick={() => setUploadDialogOpen(true)}>
                          <Upload className="h-4 w-4 mr-2" />
                          Upload First Document
                        </Button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {filteredDocuments.map(doc => (
                          <Card key={doc.id} className="overflow-hidden">
                            <div className="relative h-40 bg-muted flex items-center justify-center">
                              {doc.mimeType.startsWith('image/') ? (
                                <ImageIcon className="h-16 w-16 text-muted-foreground/50" />
                              ) : (
                                <FileText className="h-16 w-16 text-muted-foreground/50" />
                              )}
                              <div className="absolute top-2 right-2 flex gap-1">
                                {doc.isMandatory && (
                                  <Badge variant="destructive" className="text-xs">Mandatory</Badge>
                                )}
                                {doc.side && (
                                  <Badge variant="outline" className="text-xs">{doc.side}</Badge>
                                )}
                              </div>
                              <div className="absolute bottom-2 left-2">
                                {renderStatusBadge(doc.status)}
                              </div>
                            </div>
                            <CardContent className="p-4">
                              <div className="flex items-start justify-between mb-2">
                                <div>
                                  <p className="font-medium text-sm">{doc.documentLabel}</p>
                                  <p className="text-xs text-muted-foreground">{doc.fileName}</p>
                                </div>
                                <Checkbox
                                  checked={selectedDocuments.includes(doc.id)}
                                  onCheckedChange={(checked) => {
                                    if (checked) {
                                      setSelectedDocuments(prev => [...prev, doc.id]);
                                    } else {
                                      setSelectedDocuments(prev => prev.filter(id => id !== doc.id));
                                    }
                                  }}
                                />
                              </div>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                                <Calendar className="h-3 w-3" />
                                {formatDate(doc.uploadedAt)}
                                <span className="mx-1">•</span>
                                {formatFileSize(doc.fileSize)}
                              </div>
                              {doc.expiryDate && (
                                <div className="flex items-center gap-1 text-xs text-orange-600 mb-3">
                                  <AlertTriangle className="h-3 w-3" />
                                  Expires: {formatDate(doc.expiryDate)}
                                </div>
                              )}
                              {doc.rejectionReason && (
                                <Alert variant="destructive" className="mb-3 py-2">
                                  <AlertDescription className="text-xs">
                                    {doc.rejectionReason}
                                  </AlertDescription>
                                </Alert>
                              )}
                              <div className="flex items-center gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="flex-1"
                                  onClick={() => {
                                    setSelectedDocument(doc);
                                    setPreviewDialogOpen(true);
                                  }}
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  View
                                </Button>
                                {(doc.status === 'PENDING' || doc.status === 'UNDER_REVIEW') && (
                                  <Button
                                    size="sm"
                                    className="flex-1"
                                    onClick={() => {
                                      setSelectedDocument(doc);
                                      setReviewSheetOpen(true);
                                    }}
                                  >
                                    <FileCheck className="h-3 w-3 mr-1" />
                                    Review
                                  </Button>
                                )}
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button size="sm" variant="ghost">
                                      <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => {
                                      setSelectedDocument(doc);
                                      setPreviewDialogOpen(true);
                                    }}>
                                      <Eye className="h-4 w-4 mr-2" />
                                      Preview
                                    </DropdownMenuItem>
                                    <DropdownMenuItem>
                                      <Download className="h-4 w-4 mr-2" />
                                      Download
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={requestAdditionalDocuments}>
                                      <Send className="h-4 w-4 mr-2" />
                                      Request Update
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem 
                                      className="text-red-600"
                                      onClick={() => handleDelete(doc.id)}
                                    >
                                      <Trash2 className="h-4 w-4 mr-2" />
                                      Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </TabsContent>
                  
                  {Object.entries(DOCUMENT_CATEGORIES).map(([categoryKey, categoryConfig]) => (
                    <TabsContent key={categoryKey} value={categoryKey} className="mt-0">
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {filteredDocuments
                          .filter(d => d.category === categoryKey)
                          .map(doc => (
                            <Card key={doc.id} className="overflow-hidden">
                              <div className="relative h-40 bg-muted flex items-center justify-center">
                                {doc.mimeType.startsWith('image/') ? (
                                  <ImageIcon className="h-16 w-16 text-muted-foreground/50" />
                                ) : (
                                  <FileText className="h-16 w-16 text-muted-foreground/50" />
                                )}
                                <div className="absolute top-2 right-2 flex gap-1">
                                  {doc.isMandatory && (
                                    <Badge variant="destructive" className="text-xs">Mandatory</Badge>
                                  )}
                                </div>
                                <div className="absolute bottom-2 left-2">
                                  {renderStatusBadge(doc.status)}
                                </div>
                              </div>
                              <CardContent className="p-4">
                                <p className="font-medium text-sm">{doc.documentLabel}</p>
                                <p className="text-xs text-muted-foreground mb-2">{doc.fileName}</p>
                                <div className="flex items-center gap-2">
                                  <Button size="sm" variant="outline" className="flex-1" onClick={() => {
                                    setSelectedDocument(doc);
                                    setPreviewDialogOpen(true);
                                  }}>
                                    <Eye className="h-3 w-3 mr-1" />
                                    View
                                  </Button>
                                  {(doc.status === 'PENDING' || doc.status === 'UNDER_REVIEW') && (
                                    <Button size="sm" className="flex-1" onClick={() => {
                                      setSelectedDocument(doc);
                                      setReviewSheetOpen(true);
                                    }}>
                                      Review
                                    </Button>
                                  )}
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                      </div>
                    </TabsContent>
                  ))}
                </Tabs>
              </>
            )}
            
            {!selectedCustomer && (
              <div className="space-y-4">
                {/* All Documents Table View */}
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <Checkbox
                            checked={selectedDocuments.length === filteredDocuments.length && filteredDocuments.length > 0}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedDocuments(filteredDocuments.map(d => d.id));
                              } else {
                                setSelectedDocuments([]);
                              }
                            }}
                          />
                        </TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Document</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Uploaded</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredDocuments.map(doc => (
                        <TableRow key={doc.id}>
                          <TableCell>
                            <Checkbox
                              checked={selectedDocuments.includes(doc.id)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setSelectedDocuments(prev => [...prev, doc.id]);
                                } else {
                                  setSelectedDocuments(prev => prev.filter(id => id !== doc.id));
                                }
                              }}
                            />
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback>
                                  {doc.customerName.split(' ').map(n => n[0]).join('')}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium text-sm">{doc.customerName}</p>
                                <p className="text-xs text-muted-foreground">{doc.customerPhone}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium text-sm">{doc.documentLabel}</p>
                              <p className="text-xs text-muted-foreground">{doc.fileName}</p>
                            </div>
                          </TableCell>
                          <TableCell>{renderCategoryBadge(doc.category)}</TableCell>
                          <TableCell>{renderStatusBadge(doc.status)}</TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {formatDate(doc.uploadedAt)}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedDocument(doc);
                                  setPreviewDialogOpen(true);
                                }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedDocument(doc);
                                  setReviewSheetOpen(true);
                                }}
                              >
                                <FileCheck className="h-4 w-4" />
                              </Button>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem>
                                    <Download className="h-4 w-4 mr-2" />
                                    Download
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={requestAdditionalDocuments}>
                                    <Send className="h-4 w-4 mr-2" />
                                    Request Update
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem 
                                    className="text-red-600"
                                    onClick={() => handleDelete(doc.id)}
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      
      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload KYC Document</DialogTitle>
            <DialogDescription>
              Upload documents for {selectedCustomer?.name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Category and Type Selection */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Document Category</Label>
                <Select 
                  value={uploadCategory} 
                  onValueChange={(v) => {
                    setUploadCategory(v as DocumentCategory);
                    setUploadDocumentType(DOCUMENT_CATEGORIES[v as DocumentCategory].types[0].type);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(DOCUMENT_CATEGORIES).map(([key, value]) => (
                      <SelectItem key={key} value={key}>{value.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Document Type</Label>
                <Select value={uploadDocumentType} onValueChange={(v) => setUploadDocumentType(v as DocumentType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DOCUMENT_CATEGORIES[uploadCategory].types.map(type => (
                      <SelectItem key={type.type} value={type.type}>
                        <span className="flex items-center gap-2">
                          {type.icon}
                          {type.label}
                          {type.mandatory && <Badge variant="destructive" className="text-xs">Required</Badge>}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {/* Expiry Date if needed */}
            {DOCUMENT_CATEGORIES[uploadCategory].types.find(t => t.type === uploadDocumentType)?.requiresExpiry && (
              <div>
                <Label>Expiry Date</Label>
                <Input
                  type="date"
                  value={uploadExpiryDate}
                  onChange={(e) => setUploadExpiryDate(e.target.value)}
                />
              </div>
            )}
            
            {/* Drag and Drop Area */}
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                dragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png"
                className="hidden"
                onChange={handleFileSelect}
              />
              <FileUp className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-sm text-muted-foreground mb-2">
                Drag and drop files here, or click to browse
              </p>
              <p className="text-xs text-muted-foreground">
                PDF, JPG, PNG • Max 5MB per file
              </p>
              <Button
                type="button"
                variant="outline"
                className="mt-4"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4 mr-2" />
                Select Files
              </Button>
            </div>
            
            {/* Selected Files */}
            {uploadFiles.length > 0 && (
              <div className="space-y-2">
                <Label>Selected Files ({uploadFiles.length})</Label>
                <ScrollArea className="h-32 rounded-md border">
                  <div className="p-2 space-y-2">
                    {uploadFiles.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-2 bg-muted rounded"
                      >
                        <div className="flex items-center gap-2">
                          {file.type.startsWith('image/') ? (
                            <ImageIcon className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <FileText className="h-4 w-4 text-muted-foreground" />
                          )}
                          <span className="text-sm truncate max-w-48">{file.name}</span>
                          <span className="text-xs text-muted-foreground">
                            ({formatFileSize(file.size)})
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeUploadFile(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}
            
            {/* Notes */}
            <div>
              <Label>Notes (Optional)</Label>
              <Textarea
                placeholder="Add any notes about these documents..."
                value={uploadNotes}
                onChange={(e) => setUploadNotes(e.target.value)}
                rows={2}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpload} disabled={uploadFiles.length === 0 || isUploading}>
              {isUploading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Upload {uploadFiles.length} Document{uploadFiles.length !== 1 ? 's' : ''}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Review Sheet */}
      <Sheet open={reviewSheetOpen} onOpenChange={setReviewSheetOpen}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Document Review</SheetTitle>
            <SheetDescription>
              Review and verify the uploaded document
            </SheetDescription>
          </SheetHeader>
          
          {selectedDocument && (
            <div className="mt-6 space-y-6">
              {/* Document Preview */}
              <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                {selectedDocument.mimeType.startsWith('image/') ? (
                  <ImageIcon className="h-20 w-20 text-muted-foreground/50" />
                ) : (
                  <FileText className="h-20 w-20 text-muted-foreground/50" />
                )}
              </div>
              
              {/* Document Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Document Type</Label>
                  <p className="font-medium">{selectedDocument.documentLabel}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Status</Label>
                  <div className="mt-1">{renderStatusBadge(selectedDocument.status)}</div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Customer</Label>
                  <p className="font-medium">{selectedDocument.customerName}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Uploaded By</Label>
                  <p className="font-medium">{selectedDocument.uploadedBy}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Uploaded At</Label>
                  <p className="font-medium">{formatDateTime(selectedDocument.uploadedAt)}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">File Size</Label>
                  <p className="font-medium">{formatFileSize(selectedDocument.fileSize)}</p>
                </div>
              </div>
              
              {/* Extracted Data */}
              {selectedDocument.extractedData && Object.keys(selectedDocument.extractedData).length > 0 && (
                <div>
                  <Label className="text-sm font-medium mb-2 block">Extracted Data</Label>
                  <div className="bg-muted p-3 rounded-lg space-y-1">
                    {Object.entries(selectedDocument.extractedData).map(([key, value]) => (
                      <div key={key} className="flex justify-between text-sm">
                        <span className="text-muted-foreground capitalize">{key.replace(/([A-Z])/g, ' $1')}:</span>
                        <span className="font-medium">{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Verification Checklist */}
              <div>
                <Label className="text-sm font-medium mb-3 block">Verification Checklist</Label>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="readable"
                      checked={verificationChecklist.documentReadable}
                      onCheckedChange={(checked) => 
                        setVerificationChecklist(prev => ({ ...prev, documentReadable: checked as boolean }))
                      }
                    />
                    <Label htmlFor="readable" className="text-sm font-normal">
                      Document is readable and clear
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="match"
                      checked={verificationChecklist.detailsMatch}
                      onCheckedChange={(checked) => 
                        setVerificationChecklist(prev => ({ ...prev, detailsMatch: checked as boolean }))
                      }
                    />
                    <Label htmlFor="match" className="text-sm font-normal">
                      Details match customer information
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="photo"
                      checked={verificationChecklist.photoClear}
                      onCheckedChange={(checked) => 
                        setVerificationChecklist(prev => ({ ...prev, photoClear: checked as boolean }))
                      }
                    />
                    <Label htmlFor="photo" className="text-sm font-normal">
                      Photo is clear and identifiable
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="signature"
                      checked={verificationChecklist.signatureVisible}
                      onCheckedChange={(checked) => 
                        setVerificationChecklist(prev => ({ ...prev, signatureVisible: checked as boolean }))
                      }
                    />
                    <Label htmlFor="signature" className="text-sm font-normal">
                      Signature is visible
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="tampering"
                      checked={verificationChecklist.noTampering}
                      onCheckedChange={(checked) => 
                        setVerificationChecklist(prev => ({ ...prev, noTampering: checked as boolean }))
                      }
                    />
                    <Label htmlFor="tampering" className="text-sm font-normal">
                      No signs of tampering
                    </Label>
                  </div>
                </div>
              </div>
              
              {/* Review Notes */}
              <div>
                <Label>Review Notes</Label>
                <Textarea
                  placeholder="Add any notes about this document..."
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  rows={3}
                />
              </div>
              
              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setDocuments(prev => prev.map(doc => 
                      doc.id === selectedDocument.id 
                        ? { ...doc, status: 'UNDER_REVIEW' as KYCDocumentStatus }
                        : doc
                    ));
                    setReviewSheetOpen(false);
                  }}
                >
                  Mark Under Review
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={() => setRejectDialogOpen(true)}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Reject
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => handleVerify(true)}
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Approve
                </Button>
              </div>
              
              {/* Request Additional Documents */}
              <Button
                variant="outline"
                className="w-full"
                onClick={requestAdditionalDocuments}
              >
                <Send className="h-4 w-4 mr-2" />
                Request Additional Documents from Customer
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>
      
      {/* Reject Dialog */}
      <AlertDialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject Document</AlertDialogTitle>
            <AlertDialogDescription>
              Please provide a reason for rejecting this document. The customer will be notified.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Label>Rejection Reason</Label>
            <Textarea
              placeholder="Enter the reason for rejection..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={3}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setRejectionReason('')}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => handleVerify(false)}
            >
              Reject Document
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {/* Preview Dialog */}
      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Document Preview</DialogTitle>
          </DialogHeader>
          
          {selectedDocument && (
            <div className="space-y-4">
              {/* Preview Controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewZoom(Math.max(50, previewZoom - 25))}
                  >
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                  <span className="text-sm w-16 text-center">{previewZoom}%</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewZoom(Math.min(200, previewZoom + 25))}
                  >
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewRotation((previewRotation + 90) % 360)}
                  >
                    <RotateCw className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                  <Button variant="outline" size="sm">
                    <Printer className="h-4 w-4 mr-2" />
                    Print
                  </Button>
                </div>
              </div>
              
              {/* Preview Area */}
              <div className="bg-muted rounded-lg aspect-video flex items-center justify-center overflow-hidden">
                <div
                  style={{
                    transform: `scale(${previewZoom / 100}) rotate(${previewRotation}deg)`,
                    transition: 'transform 0.2s',
                  }}
                >
                  {selectedDocument.mimeType.startsWith('image/') ? (
                    <ImageIcon className="h-24 w-24 text-muted-foreground/50" />
                  ) : (
                    <FileText className="h-24 w-24 text-muted-foreground/50" />
                  )}
                </div>
              </div>
              
              {/* Document Details */}
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">File Name:</span>
                  <p className="font-medium">{selectedDocument.fileName}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">File Size:</span>
                  <p className="font-medium">{formatFileSize(selectedDocument.fileSize)}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Type:</span>
                  <p className="font-medium">{selectedDocument.mimeType}</p>
                </div>
              </div>
              
              {/* Audit Trail */}
              <div>
                <Label className="text-sm font-medium mb-2 block">Audit Trail</Label>
                <ScrollArea className="h-32 rounded-md border">
                  <div className="p-3 space-y-3">
                    {selectedDocument.auditLog.map((log, index) => (
                      <div key={log.id} className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center mt-0.5">
                          <History className="h-3 w-3 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{log.action}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>{log.performedBy}</span>
                            <span>•</span>
                            <span>{formatDateTime(log.performedAt)}</span>
                          </div>
                          {log.details && (
                            <p className="text-xs text-muted-foreground mt-1">{log.details}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Bulk Upload Dialog */}
      <Dialog open={bulkUploadDialogOpen} onOpenChange={setBulkUploadDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Bulk Document Upload</DialogTitle>
            <DialogDescription>
              Upload documents for multiple customers at once
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Bulk Upload Instructions</AlertTitle>
              <AlertDescription>
                Upload a ZIP file containing customer documents. Each folder should be named with the customer ID or number.
              </AlertDescription>
            </Alert>
            
            <div
              className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
                dragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-sm text-muted-foreground mb-2">
                Drag and drop ZIP file here, or click to browse
              </p>
              <Button variant="outline" className="mt-4">
                Select ZIP File
              </Button>
            </div>
            
            <div className="flex items-center gap-4 pt-4">
              <div className="flex items-center gap-2">
                <Switch id="auto-match" />
                <Label htmlFor="auto-match">Auto-match documents</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch id="notify" defaultChecked />
                <Label htmlFor="notify">Notify customers</Label>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkUploadDialogOpen(false)}>
              Cancel
            </Button>
            <Button>
              <Upload className="h-4 w-4 mr-2" />
              Process Upload
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Expiry Alerts Dialog */}
      <Dialog open={expiryAlertsDialogOpen} onOpenChange={setExpiryAlertsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Document Expiry Alerts</DialogTitle>
            <DialogDescription>
              Documents that have expired or are expiring soon
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {expiredDocuments.map(doc => (
              <div
                key={doc.id}
                className="flex items-start justify-between p-4 rounded-lg border border-orange-200 bg-orange-50"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5" />
                  <div>
                    <p className="font-medium">{doc.documentLabel}</p>
                    <p className="text-sm text-muted-foreground">{doc.customerName}</p>
                    <p className="text-xs text-orange-600 mt-1">
                      Expired on {doc.expiryDate ? formatDate(doc.expiryDate) : 'N/A'}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    <Send className="h-4 w-4 mr-1" />
                    Request Renewal
                  </Button>
                </div>
              </div>
            ))}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setExpiryAlertsDialogOpen(false)}>
              Close
            </Button>
            <Button onClick={() => {
              toast({
                title: 'Renewal requests sent',
                description: 'All customers have been notified to renew their documents.',
              });
              setExpiryAlertsDialogOpen(false);
            }}>
              Send All Renewal Requests
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default KYCDocumentManager;
