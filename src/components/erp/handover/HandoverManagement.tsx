'use client';

// ============================================
// HANDOVER MANAGEMENT MODULE
// Property handover & possession tracking
// Complete multi-step, multi-tab implementation
// ============================================

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Home, Search, Calendar, CheckCircle, Clock, FileText, Key,
  AlertTriangle, Eye, Download, MoreHorizontal, User, Building,
  ClipboardCheck, Upload, Send, Printer, XCircle, ArrowLeft, ArrowRight,
  Plus, Edit, Trash2, Save, X, Check, ChevronDown, ChevronUp,
  Phone, Mail, MapPin, CreditCard, Receipt, Signature, Shield
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { useHandovers } from '@/hooks/use-erp-api';

// ============================================
// TYPES & INTERFACES
// ============================================

interface Handover {
  id: string;
  bookingId: string;
  customerId: string;
  propertyId: string;
  
  scheduledDate: string;
  actualDate?: string;
  
  status: 'SCHEDULED' | 'INSPECTION' | 'PENDING_DOCS' | 'PENDING_PAYMENTS' | 'READY' | 'COMPLETED' | 'CANCELLED';
  progress: number;
  
  // Inspection
  inspectionStatus: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  inspectionDate?: string;
  inspectionNotes?: string;
  inspectionItems?: InspectionItem[];
  inspectorName?: string;
  
  // Documents
  documentsStatus: 'PENDING' | 'PARTIAL' | 'COMPLETE';
  uploadedDocuments: UploadedDocument[];
  pendingDocuments: string[];
  
  // Payments
  paymentsStatus: 'PENDING' | 'PARTIAL' | 'COMPLETE';
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  paymentHistory?: PaymentRecord[];
  
  // Key Handover
  keysHandedOver: boolean;
  keysHandoverDate?: string;
  keysReceivedBy?: string;
  keysReceivedById?: string;
  keysNotes?: string;
  
  // Possession Certificate
  possessionCertificateIssued: boolean;
  possessionCertificateDate?: string;
  possessionCertificateNumber?: string;
  possessionCertificateUrl?: string;
  
  // General
  notes?: string;
  internalNotes?: string;
  
  createdAt: string;
  updatedAt: string;
  
  // Relations
  booking?: {
    bookingNumber: string;
    property?: { 
      unitNumber: string; 
      configuration: string; 
      area?: number;
      project?: { name: string; location: string } 
    };
  };
  customer?: {
    id: string;
    name: string;
    phone: string;
    email?: string;
    address?: string;
    alternatePhone?: string;
  };
}

interface InspectionItem {
  id: string;
  label: string;
  category: string;
  status: 'PASS' | 'FAIL' | 'N/A';
  notes?: string;
  photos?: string[];
}

interface UploadedDocument {
  id: string;
  documentId: string;
  fileName: string;
  uploadedAt: string;
  uploadedBy: string;
  url: string;
  verified: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
}

interface PaymentRecord {
  id: string;
  amount: number;
  method: 'CASH' | 'CHEQUE' | 'NEFT' | 'RTGS' | 'UPI' | 'CARD';
  reference: string;
  date: string;
  receivedBy: string;
  notes?: string;
}

interface FilterState {
  status: string;
  search: string;
  dateFrom?: string;
  dateTo?: string;
  project?: string;
}

// ============================================
// CONSTANTS & CONFIG
// ============================================

const HANDOVER_STEPS = [
  { id: 'schedule', label: 'Schedule', icon: Calendar, description: 'Set handover date' },
  { id: 'inspection', label: 'Inspection', icon: ClipboardCheck, description: 'Property verification' },
  { id: 'documents', label: 'Documents', icon: FileText, description: 'Document collection' },
  { id: 'payments', label: 'Payments', icon: CreditCard, description: 'Clear pending dues' },
  { id: 'keys', label: 'Key Handover', icon: Key, description: 'Transfer possession' },
  { id: 'completion', label: 'Completion', icon: CheckCircle, description: 'Issue certificate' },
];

const INSPECTION_CHECKLIST = [
  { id: 'walls', label: 'Walls & Paint Condition', category: 'Interior' },
  { id: 'flooring', label: 'Flooring Condition', category: 'Interior' },
  { id: 'ceiling', label: 'Ceiling Condition', category: 'Interior' },
  { id: 'electrical', label: 'Electrical Fittings & Switches', category: 'Utilities' },
  { id: 'plumbing', label: 'Plumbing & Sanitary Fixtures', category: 'Utilities' },
  { id: 'doors', label: 'Doors & Windows Operation', category: 'Interior' },
  { id: 'kitchen', label: 'Kitchen Fixtures & Appliances', category: 'Interior' },
  { id: 'bathroom', label: 'Bathroom Fittings & Drainage', category: 'Interior' },
  { id: 'balcony', label: 'Balcony/Terrace Condition', category: 'Exterior' },
  { id: 'common', label: 'Common Areas Access', category: 'Exterior' },
  { id: 'parking', label: 'Parking Slot Allotment', category: 'Amenities' },
  { id: 'amenities', label: 'Clubhouse/Amenities Access', category: 'Amenities' },
  { id: 'water', label: 'Water Supply & Meter', category: 'Utilities' },
  { id: 'power', label: 'Power Backup Connection', category: 'Utilities' },
  { id: 'security', label: 'Security & Access Cards', category: 'Amenities' },
];

const REQUIRED_DOCUMENTS = [
  { id: 'agreement', label: 'Sale Agreement (Original)', mandatory: true, category: 'Legal' },
  { id: 'allotment', label: 'Allotment Letter', mandatory: true, category: 'Legal' },
  { id: 'payments', label: 'Payment Receipts (All)', mandatory: true, category: 'Financial' },
  { id: 'noc', label: 'NOC from Bank (if loan)', mandatory: false, category: 'Legal' },
  { id: 'id_proof', label: 'ID Proof (Aadhar/PAN)', mandatory: true, category: 'Identity' },
  { id: 'address', label: 'Address Proof', mandatory: true, category: 'Identity' },
  { id: 'photos', label: 'Passport Size Photos (4)', mandatory: true, category: 'Identity' },
  { id: 'maintenance', label: 'Maintenance Deposit Receipt', mandatory: true, category: 'Financial' },
  { id: 'society', label: 'Society Transfer Forms', mandatory: false, category: 'Legal' },
  { id: 'utility', label: 'Utility Transfer Forms', mandatory: false, category: 'Administrative' },
  { id: 'nomination', label: 'Nomination Form', mandatory: true, category: 'Legal' },
];

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'NEFT', label: 'NEFT' },
  { value: 'RTGS', label: 'RTGS' },
  { value: 'UPI', label: 'UPI' },
  { value: 'CARD', label: 'Credit/Debit Card' },
];

// ============================================
// UTILITY FUNCTIONS
// ============================================

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (date: string | Date | undefined) => {
  if (!date) return '-';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

const formatDateTime = (date: string | Date | undefined) => {
  if (!date) return '-';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    'SCHEDULED': 'bg-blue-100 text-blue-800 border-blue-200',
    'INSPECTION': 'bg-purple-100 text-purple-800 border-purple-200',
    'PENDING_DOCS': 'bg-yellow-100 text-yellow-800 border-yellow-200',
    'PENDING_PAYMENTS': 'bg-orange-100 text-orange-800 border-orange-200',
    'READY': 'bg-green-100 text-green-800 border-green-200',
    'COMPLETED': 'bg-emerald-100 text-emerald-800 border-emerald-200',
    'CANCELLED': 'bg-red-100 text-red-800 border-red-200',
  };
  return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
};

const getInspectionStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    'PENDING': 'bg-gray-100 text-gray-700',
    'IN_PROGRESS': 'bg-blue-100 text-blue-700',
    'COMPLETED': 'bg-green-100 text-green-700',
    'FAILED': 'bg-red-100 text-red-700',
  };
  return colors[status] || 'bg-gray-100 text-gray-700';
};

const getProgressForStatus = (status: Handover['status']): number => {
  const progressMap: Record<Handover['status'], number> = {
    'SCHEDULED': 15,
    'INSPECTION': 35,
    'PENDING_DOCS': 55,
    'PENDING_PAYMENTS': 75,
    'READY': 90,
    'COMPLETED': 100,
    'CANCELLED': 0,
  };
  return progressMap[status] || 0;
};

// ============================================
// SUB-COMPONENTS
// ============================================

// Stats Card Component
function StatsCard({ title, value, icon: Icon, trend, color = 'primary' }: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  trend?: { value: number; label: string };
  color?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
}) {
  const colorClasses = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-green-100 text-green-700',
    warning: 'bg-amber-100 text-amber-700',
    danger: 'bg-red-100 text-red-700',
    info: 'bg-blue-100 text-blue-700',
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
            {trend && (
              <p className={`text-xs ${trend.value >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}% {trend.label}
              </p>
            )}
          </div>
          <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Step Indicator Component
function StepIndicator({ steps, currentStep, onStepClick, completedSteps }: {
  steps: typeof HANDOVER_STEPS;
  currentStep: string;
  onStepClick: (stepId: string) => void;
  completedSteps: string[];
}) {
  return (
    <div className="flex items-center justify-between overflow-x-auto pb-2">
      {steps.map((step, index) => {
        const isCompleted = completedSteps.includes(step.id);
        const isCurrent = currentStep === step.id;
        const isAccessible = index === 0 || completedSteps.includes(steps[index - 1].id);
        
        return (
          <div key={step.id} className="flex items-center flex-1 min-w-max">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => isAccessible && onStepClick(step.id)}
                    disabled={!isAccessible}
                    className={`flex flex-col items-center focus:outline-none transition-all ${
                      isAccessible ? 'cursor-pointer hover:scale-105' : 'cursor-not-allowed opacity-50'
                    }`}
                  >
                    <div className={`
                      w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all
                      ${isCompleted ? 'bg-green-500 border-green-500 text-white' : ''}
                      ${isCurrent ? 'bg-primary border-primary text-primary-foreground ring-2 ring-primary/20' : ''}
                      ${!isCompleted && !isCurrent ? 'bg-background border-muted-foreground/30 text-muted-foreground' : ''}
                    `}>
                      {isCompleted ? (
                        <Check className="h-5 w-5" />
                      ) : (
                        <step.icon className="h-5 w-5" />
                      )}
                    </div>
                    <span className={`text-xs mt-2 font-medium whitespace-nowrap ${
                      isCurrent ? 'text-primary' : 'text-muted-foreground'
                    }`}>
                      {step.label}
                    </span>
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-sm">{step.description}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            
            {index < steps.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 ${
                isCompleted ? 'bg-green-500' : 'bg-muted'
              }`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// Inspection Checklist Item Component
function InspectionChecklistItem({ 
  item, 
  onUpdate 
}: { 
  item: InspectionItem; 
  onUpdate: (id: string, updates: Partial<InspectionItem>) => void;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-3">
          <div className="flex items-center gap-2">
            <Label className="font-medium">{item.label}</Label>
            <Badge variant="outline" className="text-xs">{item.category}</Badge>
          </div>
          
          <div className="flex items-center gap-4">
            {['PASS', 'FAIL', 'N/A'].map((status) => (
              <Label key={status} className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={item.status === status}
                  onCheckedChange={() => onUpdate(item.id, { status: status as InspectionItem['status'] })}
                />
                <span className="text-sm">{status}</span>
              </Label>
            ))}
          </div>
          
          {item.status === 'FAIL' && (
            <Textarea
              placeholder="Add notes about the issue..."
              value={item.notes || ''}
              onChange={(e) => onUpdate(item.id, { notes: e.target.value })}
              className="text-sm"
            />
          )}
        </div>
        
        <Button variant="ghost" size="icon" className="shrink-0">
          <Upload className="h-4 w-4" />
        </Button>
      </div>
    </Card>
  );
}

// Document Upload Item Component
function DocumentUploadItem({ 
  doc, 
  uploadedDoc, 
  onUpload, 
  onVerify,
  onRemove 
}: { 
  doc: typeof REQUIRED_DOCUMENTS[0];
  uploadedDoc?: UploadedDocument;
  onUpload: (docId: string, file: File) => void;
  onVerify: (docId: string) => void;
  onRemove: (docId: string) => void;
}) {
  const fileInputRef = useState<HTMLInputElement>(null);

  return (
    <Card className={`p-4 ${doc.mandatory ? 'border-l-4 border-l-amber-500' : ''}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <Label className="font-medium">{doc.label}</Label>
            {doc.mandatory && (
              <Badge variant="destructive" className="text-xs">Required</Badge>
            )}
            <Badge variant="outline" className="text-xs">{doc.category}</Badge>
          </div>
          
          {uploadedDoc ? (
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-muted-foreground">{uploadedDoc.fileName}</span>
              {uploadedDoc.verified ? (
                <Badge className="bg-green-100 text-green-700 text-xs">Verified</Badge>
              ) : (
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="h-6 text-xs"
                  onClick={() => onVerify(doc.id)}
                >
                  Verify
                </Button>
              )}
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-6 w-6"
                onClick={() => onRemove(doc.id)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Input
                type="file"
                ref={fileInputRef}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUpload(doc.id, file);
                }}
              />
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload
              </Button>
              <span className="text-xs text-muted-foreground">PDF, JPG, PNG (Max 10MB)</span>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

// Payment Record Component
function PaymentRecordRow({ 
  record, 
  onDelete 
}: { 
  record: PaymentRecord; 
  onDelete: (id: string) => void;
}) {
  return (
    <TableRow>
      <TableCell>{formatDate(record.date)}</TableCell>
      <TableCell>{formatCurrency(record.amount)}</TableCell>
      <TableCell>
        <Badge variant="outline">{record.method}</Badge>
      </TableCell>
      <TableCell className="font-mono text-sm">{record.reference}</TableCell>
      <TableCell>{record.receivedBy}</TableCell>
      <TableCell className="text-right">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={() => onDelete(record.id)}
        >
          <Trash2 className="h-4 w-4 text-muted-foreground hover:text-red-500" />
        </Button>
      </TableCell>
    </TableRow>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export function HandoverManagement() {
  // State Management
  const [handovers, setHandovers] = useState<Handover[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FilterState>({
    status: 'all',
    search: '',
  });
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from API
  const { data: handoversData, isLoading } = useHandovers({
    status: filters.status !== 'all' ? filters.status : undefined,
    limit: 50
  });

  // Update data when API loads
  useEffect(() => {
    if (handoversData?.handovers) {
      setHandovers(handoversData.handovers);
      setUseRealData(true);
      setLoading(false);
    }
  }, [handoversData]);

  // Update loading state from API
  useEffect(() => {
    if (isLoading && !useRealData) {
      setLoading(true);
    }
  }, [isLoading, useRealData]);
  
  // Detail View State
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedHandover, setSelectedHandover] = useState<Handover | null>(null);
  const [activeStep, setActiveStep] = useState<string>('schedule');
  
  // Form States for each step
  const [inspectionItems, setInspectionItems] = useState<InspectionItem[]>([]);
  const [newPayment, setNewPayment] = useState<Partial<PaymentRecord>>({
    method: 'UPI',
  });
  const [handoverNotes, setHandoverNotes] = useState('');
  
  // UI States
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    type: string;
    title: string;
    description: string;
    onConfirm: () => void;
  } | null>(null);

  // Fetch Data
  const fetchHandovers = useCallback(async () => {
    setLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Mock data for demonstration
      const mockHandovers: Handover[] = [
        {
          id: 'HO-001',
          bookingId: 'BK-2024-001',
          customerId: 'CUST-001',
          propertyId: 'PROP-A101',
          scheduledDate: '2024-04-15',
          status: 'INSPECTION',
          progress: 35,
          inspectionStatus: 'IN_PROGRESS',
          inspectionDate: '2024-04-15T10:00:00',
          inspectionNotes: '',
          inspectionItems: INSPECTION_CHECKLIST.map(item => ({
            ...item,
            status: 'PASS',
            notes: '',
          })),
          inspectorName: 'Rajesh Kumar',
          documentsStatus: 'PARTIAL',
          uploadedDocuments: [
            { id: 'DOC-1', documentId: 'agreement', fileName: 'Sale_Agreement.pdf', uploadedAt: '2024-04-10', uploadedBy: 'Agent', url: '#', verified: true },
            { id: 'DOC-2', documentId: 'id_proof', fileName: 'Aadhar_Card.pdf', uploadedAt: '2024-04-11', uploadedBy: 'Agent', url: '#', verified: true },
          ],
          pendingDocuments: ['payments', 'maintenance'],
          paymentsStatus: 'PARTIAL',
          totalAmount: 150000,
          paidAmount: 120000,
          pendingAmount: 30000,
          paymentHistory: [
            { id: 'PAY-1', amount: 100000, method: 'NEFT', reference: 'NEFT240410001', date: '2024-04-10', receivedBy: 'Finance Team' },
            { id: 'PAY-2', amount: 20000, method: 'UPI', reference: 'UPI240411002', date: '2024-04-11', receivedBy: 'Front Desk' },
          ],
          keysHandedOver: false,
          possessionCertificateIssued: false,
          notes: '',
          createdAt: '2024-04-01T09:00:00',
          updatedAt: '2024-04-14T15:30:00',
          booking: {
            bookingNumber: 'BK-2024-001',
            property: {
              unitNumber: 'A-101',
              configuration: '3 BHK',
              area: 1450,
              project: { name: 'Skyline Residency', location: 'Sector 62, Noida' }
            }
          },
          customer: {
            id: 'CUST-001',
            name: 'Amit Sharma',
            phone: '+91 98765 43210',
            email: 'amit.sharma@email.com',
            address: '123, Green Park, New Delhi - 110016'
          }
        },
        {
          id: 'HO-002',
          bookingId: 'BK-2024-002',
          customerId: 'CUST-002',
          propertyId: 'PROP-B205',
          scheduledDate: '2024-04-20',
          status: 'SCHEDULED',
          progress: 15,
          inspectionStatus: 'PENDING',
          documentsStatus: 'PENDING',
          pendingDocuments: REQUIRED_DOCUMENTS.filter(d => d.mandatory).map(d => d.id),
          paymentsStatus: 'PENDING',
          totalAmount: 200000,
          paidAmount: 0,
          pendingAmount: 200000,
          keysHandedOver: false,
          possessionCertificateIssued: false,
          createdAt: '2024-04-05T10:00:00',
          updatedAt: '2024-04-05T10:00:00',
          booking: {
            bookingNumber: 'BK-2024-002',
            property: {
              unitNumber: 'B-205',
              configuration: '4 BHK',
              area: 2100,
              project: { name: 'Skyline Residency', location: 'Sector 62, Noida' }
            }
          },
          customer: {
            id: 'CUST-002',
            name: 'Priya Patel',
            phone: '+91 99887 76655',
            email: 'priya.patel@email.com'
          }
        },
        {
          id: 'HO-003',
          bookingId: 'BK-2024-003',
          customerId: 'CUST-003',
          propertyId: 'PROP-C310',
          scheduledDate: '2024-04-10',
          actualDate: '2024-04-10T14:30:00',
          status: 'COMPLETED',
          progress: 100,
          inspectionStatus: 'COMPLETED',
          inspectionDate: '2024-04-10T11:00:00',
          documentsStatus: 'COMPLETE',
          uploadedDocuments: REQUIRED_DOCUMENTS.map(d => ({
            id: `DOC-${d.id}`,
            documentId: d.id,
            fileName: `${d.label.replace(/\s+/g, '_')}.pdf`,
            uploadedAt: '2024-04-09',
            uploadedBy: 'Agent',
            url: '#',
            verified: true
          })),
          pendingDocuments: [],
          paymentsStatus: 'COMPLETE',
          totalAmount: 175000,
          paidAmount: 175000,
          pendingAmount: 0,
          paymentHistory: [
            { id: 'PAY-3', amount: 175000, method: 'RTGS', reference: 'RTGS240409001', date: '2024-04-09', receivedBy: 'Finance Team' },
          ],
          keysHandedOver: true,
          keysHandoverDate: '2024-04-10T14:30:00',
          keysReceivedBy: 'Amit Sharma',
          keysReceivedById: 'CUST-003',
          possessionCertificateIssued: true,
          possessionCertificateDate: '2024-04-10T14:35:00',
          possessionCertificateNumber: 'PC-2024-003',
          possessionCertificateUrl: '#',
          createdAt: '2024-03-25T09:00:00',
          updatedAt: '2024-04-10T14:35:00',
          booking: {
            bookingNumber: 'BK-2024-003',
            property: {
              unitNumber: 'C-310',
              configuration: '3.5 BHK',
              area: 1680,
              project: { name: 'Skyline Residency', location: 'Sector 62, Noida' }
            }
          },
          customer: {
            id: 'CUST-003',
            name: 'Vikram Singh',
            phone: '+91 91234 56789',
            email: 'vikram.singh@email.com'
          }
        }
      ];
      
      setHandovers(mockHandovers);
    } catch (error) {
      console.error('Error fetching handovers:', error);
      toast.error('Failed to load handovers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHandovers();
  }, [fetchHandovers]);

  // Computed Values
  const stats = useMemo(() => {
    return {
      total: handovers.length,
      scheduled: handovers.filter(h => h.status === 'SCHEDULED').length,
      inProgress: handovers.filter(h => ['INSPECTION', 'PENDING_DOCS', 'PENDING_PAYMENTS'].includes(h.status)).length,
      ready: handovers.filter(h => h.status === 'READY').length,
      completed: handovers.filter(h => h.status === 'COMPLETED').length,
      cancelled: handovers.filter(h => h.status === 'CANCELLED').length,
      pendingPayments: handovers.filter(h => h.paymentsStatus !== 'COMPLETE').reduce((sum, h) => sum + h.pendingAmount, 0),
      thisWeek: handovers.filter(h => {
        const scheduled = new Date(h.scheduledDate);
        const now = new Date();
        const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        return scheduled >= now && scheduled <= weekFromNow;
      }).length,
    };
  }, [handovers]);

  const filteredHandovers = useMemo(() => {
    return handovers.filter(h => {
      if (filters.status !== 'all' && h.status !== filters.status) return false;
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesBooking = h.booking?.bookingNumber?.toLowerCase().includes(searchLower);
        const matchesCustomer = h.customer?.name?.toLowerCase().includes(searchLower) || 
                               h.customer?.phone?.includes(searchLower);
        const matchesProperty = h.booking?.property?.unitNumber?.toLowerCase().includes(searchLower) ||
                               h.booking?.property?.project?.name?.toLowerCase().includes(searchLower);
        if (!matchesBooking && !matchesCustomer && !matchesProperty) return false;
      }
      return true;
    });
  }, [handovers, filters]);

  // Handlers
  const handleOpenDetail = (handover: Handover) => {
    setSelectedHandover(handover);
    setActiveStep('schedule');
    setInspectionItems(handover.inspectionItems || INSPECTION_CHECKLIST.map(item => ({
      ...item,
      status: 'PASS',
      notes: '',
    })));
    setHandoverNotes(handover.notes || '');
    setDetailOpen(true);
  };

  const handleUpdateInspectionItem = (itemId: string, updates: Partial<InspectionItem>) => {
    setInspectionItems(prev => prev.map(item => 
      item.id === itemId ? { ...item, ...updates } : item
    ));
  };

  const handleCompleteInspection = () => {
    if (!selectedHandover) return;
    
    const failedItems = inspectionItems.filter(i => i.status === 'FAIL');
    
    if (failedItems.length > 0) {
      setConfirmAction({
        type: 'inspection',
        title: 'Issues Found During Inspection',
        description: `${failedItems.length} item(s) marked as FAIL. Proceed anyway?`,
        onConfirm: () => {
          updateHandoverStatus('PENDING_DOCS');
          toast.success('Inspection completed with notes');
          setConfirmAction(null);
        }
      });
    } else {
      updateHandoverStatus('PENDING_DOCS');
      toast.success('Inspection completed successfully');
    }
  };

  const handleDocumentUpload = (docId: string, file: File) => {
    if (!selectedHandover) return;
    
    // Simulate upload
    const newDoc: UploadedDocument = {
      id: `DOC-${Date.now()}`,
      documentId: docId,
      fileName: file.name,
      uploadedAt: new Date().toISOString(),
      uploadedBy: 'Current User',
      url: URL.createObjectURL(file),
      verified: false,
    };
    
    const updated = {
      ...selectedHandover,
      uploadedDocuments: [...(selectedHandover.uploadedDocuments || []), newDoc],
      pendingDocuments: (selectedHandover.pendingDocuments || []).filter(d => d !== docId),
      documentsStatus: (selectedHandover.pendingDocuments || []).length <= 1 ? 'COMPLETE' : 'PARTIAL',
      updatedAt: new Date().toISOString(),
    };
    
    setSelectedHandover(updated);
    toast.success(`Uploaded: ${file.name}`);
  };

  const handleVerifyDocument = (docId: string) => {
    if (!selectedHandover) return;
    
    const updated = {
      ...selectedHandover,
      uploadedDocuments: selectedHandover.uploadedDocuments?.map(doc =>
        doc.documentId === docId ? { ...doc, verified: true, verifiedBy: 'Current User', verifiedAt: new Date().toISOString() } : doc
      ),
      updatedAt: new Date().toISOString(),
    };
    
    setSelectedHandover(updated);
    toast.success('Document verified');
  };

  const handleRemoveDocument = (docId: string) => {
    if (!selectedHandover) return;
    
    const doc = selectedHandover.uploadedDocuments?.find(d => d.documentId === docId);
    
    const updated = {
      ...selectedHandover,
      uploadedDocuments: selectedHandover.uploadedDocuments?.filter(d => d.documentId !== docId),
      pendingDocuments: [...(selectedHandover.pendingDocuments || []), docId],
      documentsStatus: 'PARTIAL',
      updatedAt: new Date().toISOString(),
    };
    
    setSelectedHandover(updated);
    toast.info(`Removed: ${doc?.fileName}`);
  };

  const handleAddPayment = () => {
    if (!selectedHandover || !newPayment.amount || !newPayment.reference) return;
    
    const payment: PaymentRecord = {
      id: `PAY-${Date.now()}`,
      amount: newPayment.amount,
      method: newPayment.method as PaymentRecord['method'],
      reference: newPayment.reference,
      date: new Date().toISOString(),
      receivedBy: 'Current User',
      notes: newPayment.notes,
    };
    
    const paidAmount = (selectedHandover.paidAmount || 0) + payment.amount;
    const pendingAmount = Math.max(0, (selectedHandover.totalAmount || 0) - paidAmount);
    
    const updated: Handover = {
      ...selectedHandover,
      paymentHistory: [...(selectedHandover.paymentHistory || []), payment],
      paidAmount,
      pendingAmount,
      paymentsStatus: pendingAmount === 0 ? 'COMPLETE' : 'PARTIAL',
      status: pendingAmount === 0 && selectedHandover.documentsStatus === 'COMPLETE' ? 'READY' : selectedHandover.status,
      updatedAt: new Date().toISOString(),
    };
    
    setSelectedHandover(updated);
    setNewPayment({ method: 'UPI' });
    setShowAddPayment(false);
    toast.success(`Payment of ${formatCurrency(payment.amount)} recorded`);
  };

  const handleHandoverKeys = () => {
    if (!selectedHandover) return;
    
    const updated: Handover = {
      ...selectedHandover,
      keysHandedOver: true,
      keysHandoverDate: new Date().toISOString(),
      keysReceivedBy: selectedHandover.customer?.name,
      keysReceivedById: selectedHandover.customerId,
      keysNotes: handoverNotes,
      status: 'READY',
      updatedAt: new Date().toISOString(),
    };
    
    setSelectedHandover(updated);
    toast.success('Keys handed over successfully');
  };

  const handleIssueCertificate = () => {
    if (!selectedHandover) return;
    
    const certNumber = `PC-${selectedHandover.id}-${new Date().getFullYear()}`;
    
    const updated: Handover = {
      ...selectedHandover,
      possessionCertificateIssued: true,
      possessionCertificateDate: new Date().toISOString(),
      possessionCertificateNumber: certNumber,
      status: 'COMPLETED',
      progress: 100,
      updatedAt: new Date().toISOString(),
    };
    
    setSelectedHandover(updated);
    toast.success(`Possession Certificate ${certNumber} issued`);
  };

  const updateHandoverStatus = (newStatus: Handover['status']) => {
    if (!selectedHandover) return;
    
    const updated: Handover = {
      ...selectedHandover,
      status: newStatus,
      progress: getProgressForStatus(newStatus),
      updatedAt: new Date().toISOString(),
    };
    
    setSelectedHandover(updated);
    
    // Update in main list
    setHandovers(prev => prev.map(h => h.id === selectedHandover.id ? updated : h));
  };

  const handleStepChange = (stepId: string) => {
    // Basic validation for step progression
    if (!selectedHandover) return;
    
    const currentIndex = HANDOVER_STEPS.findIndex(s => s.id === activeStep);
    const targetIndex = HANDOVER_STEPS.findIndex(s => s.id === stepId);
    
    // Allow going back or to completed steps
    if (targetIndex <= currentIndex) {
      setActiveStep(stepId);
      return;
    }
    
    // Validate current step before proceeding
    if (activeStep === 'inspection' && !inspectionItems.some(i => i.status !== 'PASS')) {
      // Can proceed
    }
    
    setActiveStep(stepId);
  };

  const getCompletedSteps = (handover: Handover): string[] => {
    const completed: string[] = ['schedule'];
    
    if (handover.inspectionStatus === 'COMPLETED') completed.push('inspection');
    if (handover.documentsStatus === 'COMPLETE') completed.push('documents');
    if (handover.paymentsStatus === 'COMPLETE') completed.push('payments');
    if (handover.keysHandedOver) completed.push('keys');
    if (handover.possessionCertificateIssued) completed.push('completion');
    
    return completed;
  };

  // Render Detail Dialog Content
  const renderDetailContent = () => {
    if (!selectedHandover) return null;
    
    const completedSteps = getCompletedSteps(selectedHandover);
    
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold">{selectedHandover.booking?.bookingNumber}</h3>
            <p className="text-muted-foreground">
              {selectedHandover.booking?.property?.unitNumber} • {selectedHandover.booking?.property?.project?.name}
            </p>
          </div>
          <Badge className={getStatusColor(selectedHandover.status)}>
            {selectedHandover.status}
          </Badge>
        </div>

        {/* Customer Info */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-medium">{selectedHandover.customer?.name}</p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" /> {selectedHandover.customer?.phone}
                  </span>
                  {selectedHandover.customer?.email && (
                    <span className="flex items-center gap-1">
                      <Mail className="h-3 w-3" /> {selectedHandover.customer?.email}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Progress */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Handover Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={selectedHandover.progress} className="h-2" />
            <p className="text-sm text-muted-foreground mt-2">
              {selectedHandover.progress}% complete
            </p>
          </CardContent>
        </Card>

        {/* Step Navigation */}
        <StepIndicator 
          steps={HANDOVER_STEPS}
          currentStep={activeStep}
          onStepClick={handleStepChange}
          completedSteps={completedSteps}
        />

        {/* Tab Content */}
        <Tabs value={activeStep} onValueChange={handleStepChange} className="w-full">
          
          {/* Schedule Tab */}
          <TabsContent value="schedule" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Handover Schedule</CardTitle>
                <CardDescription>Manage the scheduled handover date and time</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Scheduled Date</Label>
                    <div className="flex items-center gap-2 p-3 border rounded-lg bg-muted/50">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span>{formatDate(selectedHandover.scheduledDate)}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Actual Date</Label>
                    <div className="flex items-center gap-2 p-3 border rounded-lg bg-muted/50">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span>{formatDateTime(selectedHandover.actualDate)}</span>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Internal Notes</Label>
                  <Textarea 
                    placeholder="Add notes about scheduling..."
                    value={selectedHandover.notes || ''}
                    onChange={(e) => setSelectedHandover({...selectedHandover, notes: e.target.value})}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={() => setDetailOpen(false)}>Close</Button>
                <Button 
                  onClick={() => handleStepChange('inspection')}
                  disabled={completedSteps.includes('inspection')}
                >
                  Proceed to Inspection
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          {/* Inspection Tab */}
          <TabsContent value="inspection" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base">Property Inspection</CardTitle>
                    <CardDescription>Verify all property items and note any issues</CardDescription>
                  </div>
                  <Badge className={getInspectionStatusColor(selectedHandover.inspectionStatus)}>
                    {selectedHandover.inspectionStatus}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
                  <User className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Inspector</p>
                    <p className="text-sm text-muted-foreground">{selectedHandover.inspectorName || 'Not assigned'}</p>
                  </div>
                </div>
                
                <ScrollArea className="h-96 pr-4">
                  <div className="space-y-3">
                    {INSPECTION_CHECKLIST.map((item) => {
                      const inspectionItem = inspectionItems.find(i => i.id === item.id) || {
                        ...item,
                        status: 'PASS' as const,
                        notes: '',
                      };
                      return (
                        <InspectionChecklistItem 
                          key={item.id} 
                          item={inspectionItem} 
                          onUpdate={handleUpdateInspectionItem} 
                        />
                      );
                    })}
                  </div>
                </ScrollArea>
                
                <div className="space-y-2">
                  <Label>Overall Inspection Notes</Label>
                  <Textarea 
                    placeholder="Add summary notes about the inspection..."
                    value={selectedHandover.inspectionNotes || ''}
                    onChange={(e) => setSelectedHandover({...selectedHandover, inspectionNotes: e.target.value})}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={() => handleStepChange('schedule')}>
                  <ArrowLeft className="h-4 w-4 mr-2" /> Back
                </Button>
                <div className="flex gap-2">
                  <Button 
                    variant="outline"
                    onClick={() => {
                      setInspectionItems(prev => prev.map(item => ({ ...item, status: 'PASS', notes: '' })));
                      toast.info('Checklist reset');
                    }}
                  >
                    Reset
                  </Button>
                  <Button 
                    onClick={handleCompleteInspection}
                    disabled={selectedHandover.inspectionStatus === 'COMPLETED'}
                  >
                    {selectedHandover.inspectionStatus === 'COMPLETED' ? (
                      <>
                        <Check className="h-4 w-4 mr-2" /> Completed
                      </>
                    ) : (
                      <>
                        Complete Inspection
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </>
                    )}
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </TabsContent>

          {/* Documents Tab */}
          <TabsContent value="documents" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base">Document Collection</CardTitle>
                    <CardDescription>Upload and verify required documents</CardDescription>
                  </div>
                  <Badge className={
                    selectedHandover.documentsStatus === 'COMPLETE' ? 'bg-green-100 text-green-700' :
                    selectedHandover.documentsStatus === 'PARTIAL' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-gray-100 text-gray-700'
                  }>
                    {selectedHandover.documentsStatus}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium">Documents Status</p>
                    <p className="text-sm text-muted-foreground">
                      {(selectedHandover.uploadedDocuments || []).length} of {REQUIRED_DOCUMENTS.filter(d => d.mandatory).length} required uploaded
                    </p>
                  </div>
                  <Progress 
                    value={((selectedHandover.uploadedDocuments || []).length / REQUIRED_DOCUMENTS.filter(d => d.mandatory).length) * 100} 
                    className="w-32 h-2" 
                  />
                </div>
                
                <ScrollArea className="h-96 pr-4">
                  <div className="space-y-3">
                    {REQUIRED_DOCUMENTS.map((doc) => (
                      <DocumentUploadItem 
                        key={doc.id}
                        doc={doc}
                        uploadedDoc={selectedHandover.uploadedDocuments?.find(d => d.documentId === doc.id)}
                        onUpload={handleDocumentUpload}
                        onVerify={handleVerifyDocument}
                        onRemove={handleRemoveDocument}
                      />
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={() => handleStepChange('inspection')}>
                  <ArrowLeft className="h-4 w-4 mr-2" /> Back
                </Button>
                <Button 
                  onClick={() => handleStepChange('payments')}
                  disabled={selectedHandover.documentsStatus !== 'COMPLETE'}
                >
                  Proceed to Payments
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base">Payment Status</CardTitle>
                    <CardDescription>Track and record payments</CardDescription>
                  </div>
                  <Badge className={
                    selectedHandover.paymentsStatus === 'COMPLETE' ? 'bg-green-100 text-green-700' :
                    selectedHandover.paymentsStatus === 'PARTIAL' ? 'bg-orange-100 text-orange-700' :
                    'bg-gray-100 text-gray-700'
                  }>
                    {selectedHandover.paymentsStatus}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Payment Summary */}
                <div className="grid grid-cols-3 gap-4">
                  <Card className="bg-muted/50">
                    <CardContent className="pt-4 text-center">
                      <p className="text-xs text-muted-foreground">Total Amount</p>
                      <p className="text-lg font-bold">{formatCurrency(selectedHandover.totalAmount)}</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-green-50">
                    <CardContent className="pt-4 text-center">
                      <p className="text-xs text-green-700">Paid Amount</p>
                      <p className="text-lg font-bold text-green-700">{formatCurrency(selectedHandover.paidAmount)}</p>
                    </CardContent>
                  </Card>
                  <Card className={`bg-amber-50 ${selectedHandover.pendingAmount === 0 ? 'opacity-50' : ''}`}>
                    <CardContent className="pt-4 text-center">
                      <p className="text-xs text-amber-700">Pending Dues</p>
                      <p className="text-lg font-bold text-amber-700">{formatCurrency(selectedHandover.pendingAmount)}</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Payment History */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Payment History</Label>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setShowAddPayment(!showAddPayment)}
                    >
                      <Plus className="h-4 w-4 mr-2" /> Add Payment
                    </Button>
                  </div>
                  
                  {showAddPayment && (
                    <Card className="p-4 border-dashed">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Amount *</Label>
                          <Input 
                            type="number"
                            placeholder="Enter amount"
                            value={newPayment.amount || ''}
                            onChange={(e) => setNewPayment({...newPayment, amount: parseFloat(e.target.value)})}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Payment Method *</Label>
                          <Select 
                            value={newPayment.method} 
                            onValueChange={(v) => setNewPayment({...newPayment, method: v as any})}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select method" />
                            </SelectTrigger>
                            <SelectContent>
                              {PAYMENT_METHODS.map(method => (
                                <SelectItem key={method.value} value={method.value}>{method.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2 col-span-2">
                          <Label>Reference Number *</Label>
                          <Input 
                            placeholder="UTR/Cheque No./Transaction ID"
                            value={newPayment.reference || ''}
                            onChange={(e) => setNewPayment({...newPayment, reference: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2 col-span-2">
                          <Label>Notes</Label>
                          <Textarea 
                            placeholder="Additional notes..."
                            value={newPayment.notes || ''}
                            onChange={(e) => setNewPayment({...newPayment, notes: e.target.value})}
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 mt-4">
                        <Button variant="outline" size="sm" onClick={() => setShowAddPayment(false)}>Cancel</Button>
                        <Button size="sm" onClick={handleAddPayment}>Record Payment</Button>
                      </div>
                    </Card>
                  )}
                  
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Reference</TableHead>
                        <TableHead>Received By</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(selectedHandover.paymentHistory || []).map((record) => (
                        <PaymentRecordRow 
                          key={record.id} 
                          record={record} 
                          onDelete={(id) => {
                            setSelectedHandover({
                              ...selectedHandover,
                              paymentHistory: selectedHandover.paymentHistory?.filter(p => p.id !== id),
                              updatedAt: new Date().toISOString(),
                            });
                            toast.info('Payment record removed');
                          }} 
                        />
                      ))}
                      {(selectedHandover.paymentHistory || []).length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                            No payments recorded yet
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={() => handleStepChange('documents')}>
                  <ArrowLeft className="h-4 w-4 mr-2" /> Back
                </Button>
                <Button 
                  onClick={() => handleStepChange('keys')}
                  disabled={selectedHandover.paymentsStatus !== 'COMPLETE'}
                >
                  Proceed to Key Handover
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          {/* Keys Tab */}
          <TabsContent value="keys" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Key Handover</CardTitle>
                <CardDescription>Confirm transfer of property possession</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Customer Details */}
                <div className="p-4 border rounded-lg space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">Keys to be received by</p>
                      <p className="text-sm text-muted-foreground">{selectedHandover.customer?.name}</p>
                    </div>
                  </div>
                  <Separator />
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedHandover.customer?.phone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedHandover.customer?.email || 'Not provided'}</span>
                    </div>
                    {selectedHandover.customer?.address && (
                      <div className="col-span-2 flex items-start gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <span>{selectedHandover.customer.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Handover Confirmation */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Key className={`h-5 w-5 ${selectedHandover.keysHandedOver ? 'text-green-600' : 'text-muted-foreground'}`} />
                      <div>
                        <p className="font-medium">Keys Handed Over</p>
                        <p className="text-sm text-muted-foreground">
                          {selectedHandover.keysHandedOver 
                            ? `On ${formatDateTime(selectedHandover.keysHandoverDate)}` 
                            : 'Awaiting confirmation'}
                        </p>
                      </div>
                    </div>
                    {!selectedHandover.keysHandedOver && (
                      <Switch 
                        checked={false}
                        onCheckedChange={(checked) => {
                          if (checked) handleHandoverKeys();
                        }}
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Handover Notes</Label>
                    <Textarea 
                      placeholder="Add any notes about the key handover..."
                      value={handoverNotes}
                      onChange={(e) => setHandoverNotes(e.target.value)}
                    />
                  </div>

                  {selectedHandover.keysHandedOver && (
                    <Alert className="bg-green-50 border-green-200">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <AlertTitle className="text-green-800">Keys Successfully Handed Over</AlertTitle>
                      <AlertDescription className="text-green-700">
                        Possession transferred to {selectedHandover.keysReceivedBy} on {formatDateTime(selectedHandover.keysHandoverDate)}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={() => handleStepChange('payments')}>
                  <ArrowLeft className="h-4 w-4 mr-2" /> Back
                </Button>
                <Button 
                  onClick={() => handleStepChange('completion')}
                  disabled={!selectedHandover.keysHandedOver}
                >
                  Proceed to Completion
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          {/* Completion Tab */}
          <TabsContent value="completion" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Possession Certificate</CardTitle>
                <CardDescription>Issue the final possession certificate</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Completion Checklist */}
                <div className="space-y-3">
                  <Label className="text-base">Completion Checklist</Label>
                  {[
                    { label: 'Property Inspection', done: selectedHandover.inspectionStatus === 'COMPLETED' },
                    { label: 'All Documents Verified', done: selectedHandover.documentsStatus === 'COMPLETE' },
                    { label: 'All Payments Cleared', done: selectedHandover.paymentsStatus === 'COMPLETE' },
                    { label: 'Keys Handed Over', done: selectedHandover.keysHandedOver },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-3 border rounded">
                      <span className="text-sm">{item.label}</span>
                      {item.done ? (
                        <Badge className="bg-green-100 text-green-700">
                          <Check className="h-3 w-3 mr-1" /> Completed
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground">Pending</Badge>
                      )}
                    </div>
                  ))}
                </div>

                <Separator />

                {/* Certificate Preview */}
                {selectedHandover.possessionCertificateIssued ? (
                  <Alert className="bg-emerald-50 border-emerald-200">
                    <Shield className="h-4 w-4 text-emerald-600" />
                    <AlertTitle className="text-emerald-800">Possession Certificate Issued</AlertTitle>
                    <AlertDescription className="text-emerald-700 space-y-2">
                      <p><strong>Certificate Number:</strong> {selectedHandover.possessionCertificateNumber}</p>
                      <p><strong>Issued On:</strong> {formatDateTime(selectedHandover.possessionCertificateDate)}</p>
                      <div className="flex gap-2 mt-3">
                        <Button variant="outline" size="sm">
                          <Download className="h-4 w-4 mr-2" /> Download PDF
                        </Button>
                        <Button variant="outline" size="sm">
                          <Printer className="h-4 w-4 mr-2" /> Print
                        </Button>
                      </div>
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="text-center p-8 border-2 border-dashed rounded-lg">
                    <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground mb-4">
                      Certificate will be generated upon confirmation
                    </p>
                    <Button onClick={handleIssueCertificate}>
                      <Signature className="h-4 w-4 mr-2" /> Issue Possession Certificate
                    </Button>
                  </div>
                )}
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={() => handleStepChange('keys')}>
                  <ArrowLeft className="h-4 w-4 mr-2" /> Back
                </Button>
                <Button 
                  variant="default"
                  onClick={() => {
                    toast.success('Handover process completed');
                    setDetailOpen(false);
                  }}
                >
                  Close & Finish
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    );
  };

  // Main Render
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Handover Management</h1>
          <p className="text-muted-foreground">Track and manage property possession handovers</p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" /> Schedule New Handover
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <StatsCard title="Total" value={stats.total} icon={Home} />
        <StatsCard title="Scheduled" value={stats.scheduled} icon={Calendar} color="info" />
        <StatsCard title="In Progress" value={stats.inProgress} icon={Clock} color="warning" />
        <StatsCard title="Ready" value={stats.ready} icon={CheckCircle} color="success" />
        <StatsCard title="Completed" value={stats.completed} icon={CheckCircle} color="success" />
        <StatsCard title="This Week" value={stats.thisWeek} icon={Calendar} color="primary" />
        <StatsCard 
          title="Pending Dues" 
          value={formatCurrency(stats.pendingPayments)} 
          icon={CreditCard} 
          color="danger" 
        />
      </div>

      {/* Process Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Handover Process Workflow</CardTitle>
          <CardDescription>Standard 6-step property handover process</CardDescription>
        </CardHeader>
        <CardContent>
          <StepIndicator 
            steps={HANDOVER_STEPS}
            currentStep="schedule"
            onStepClick={() => {}}
            completedSteps={[]}
          />
        </CardContent>
      </Card>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search by booking, customer, or property..." 
            className="pl-10"
            value={filters.search}
            onChange={(e) => setFilters({...filters, search: e.target.value})}
          />
        </div>
        <div className="flex gap-2">
          <Select value={filters.status} onValueChange={(v) => setFilters({...filters, status: v})}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="SCHEDULED">Scheduled</SelectItem>
              <SelectItem value="INSPECTION">Inspection</SelectItem>
              <SelectItem value="PENDING_DOCS">Pending Docs</SelectItem>
              <SelectItem value="PENDING_PAYMENTS">Pending Payments</SelectItem>
              <SelectItem value="READY">Ready</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon">
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Handovers Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
              <p className="text-muted-foreground mt-4">Loading handovers...</p>
            </div>
          ) : filteredHandovers.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Home className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="font-medium">No handovers found</p>
              <p className="text-sm mt-1">Try adjusting your filters or schedule a new handover</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Booking</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Scheduled</TableHead>
                  <TableHead>Inspection</TableHead>
                  <TableHead>Documents</TableHead>
                  <TableHead>Payments</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredHandovers.map((handover) => (
                  <TableRow 
                    key={handover.id} 
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleOpenDetail(handover)}
                  >
                    <TableCell className="font-medium">{handover.booking?.bookingNumber}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{handover.customer?.name}</p>
                        <p className="text-xs text-muted-foreground">{handover.customer?.phone}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{handover.booking?.property?.unitNumber}</p>
                        <p className="text-xs text-muted-foreground">{handover.booking?.property?.configuration}</p>
                      </div>
                    </TableCell>
                    <TableCell>{formatDate(handover.scheduledDate)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getInspectionStatusColor(handover.inspectionStatus)}>
                        {handover.inspectionStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={
                        handover.documentsStatus === 'COMPLETE' ? 'border-green-500 text-green-700' :
                        handover.documentsStatus === 'PARTIAL' ? 'border-yellow-500 text-yellow-700' :
                        'border-gray-500'
                      }>
                        {handover.documentsStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={
                        handover.paymentsStatus === 'COMPLETE' ? 'border-green-500 text-green-700' :
                        handover.paymentsStatus === 'PARTIAL' ? 'border-orange-500 text-orange-700' :
                        'border-gray-500'
                      }>
                        {handover.paymentsStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(handover.status)}>
                        {handover.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => handleOpenDetail(handover)}>
                            <Eye className="h-4 w-4 mr-2" /> View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <ClipboardCheck className="h-4 w-4 mr-2" /> Start Inspection
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Upload className="h-4 w-4 mr-2" /> Upload Documents
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem>
                            <Key className="h-4 w-4 mr-2" /> Handover Keys
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Printer className="h-4 w-4 mr-2" /> Print Certificate
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-red-600">
                            <XCircle className="h-4 w-4 mr-2" /> Cancel Handover
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Reference Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Inspection Checklist */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Inspection Checklist Reference</CardTitle>
            <CardDescription>Standard items to verify during property inspection</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              <div className="space-y-2">
                {INSPECTION_CHECKLIST.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-2 border rounded hover:bg-muted/50">
                    <div className="flex items-center gap-2">
                      <Checkbox disabled />
                      <span className="text-sm">{item.label}</span>
                    </div>
                    <Badge variant="outline" className="text-xs">{item.category}</Badge>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Required Documents Reference */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Required Documents Reference</CardTitle>
            <CardDescription>Documents needed for successful handover</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              <div className="space-y-2">
                {REQUIRED_DOCUMENTS.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between p-2 border rounded hover:bg-muted/50">
                    <div className="flex items-center gap-2">
                      <Checkbox disabled />
                      <span className="text-sm">{doc.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">{doc.category}</Badge>
                      {doc.mandatory && (
                        <Badge variant="destructive" className="text-xs">Required</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Handover Details</DialogTitle>
            <DialogDescription>
              Manage the complete handover process for this property
            </DialogDescription>
          </DialogHeader>
          {renderDetailContent()}
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <Dialog open={!!confirmAction} onOpenChange={() => setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              {confirmAction?.title}
            </DialogTitle>
            <DialogDescription>{confirmAction?.description}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
            <Button 
              variant="destructive"
              onClick={() => confirmAction?.onConfirm()}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default HandoverManagement;