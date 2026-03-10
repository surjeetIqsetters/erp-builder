'use client';

// ============================================
// DEMAND LETTER GENERATOR
// Comprehensive demand letter generation component for Finance team
// ============================================

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  IndianRupee,
  AlertTriangle,
  Calendar,
  Phone,
  Mail,
  MessageSquare,
  Send,
  FileText,
  Building2,
  User,
  CreditCard,
  Download,
  Printer,
  Eye,
  Search,
  Filter,
  Clock,
  CheckCircle2,
  X,
  Plus,
  ChevronDown,
  ChevronUp,
  History,
  RefreshCw,
  Users,
  Edit,
  Copy,
  CalendarDays,
  Loader2,
  Info,
  AlertCircle,
  ArrowRight,
  MessageCircle,
  Sparkles,
  FileCheck,
  Clock4,
  Ban,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// ============================================
// TYPE DEFINITIONS
// ============================================

interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  customerType?: string;
}

interface Property {
  id: string;
  unitNumber: string;
  configuration: string;
  project?: {
    id: string;
    name: string;
    location?: string;
  };
  tower?: {
    id: string;
    name: string;
  };
}

interface Booking {
  id: string;
  bookingNumber: string;
  customerId: string;
  customer?: Customer;
  property?: Property;
  totalAmount: number;
  bookingDate: string;
  status: string;
}

interface Payment {
  id: string;
  paymentNumber: string;
  bookingId: string;
  paymentType: 'BOOKING_AMOUNT' | 'INSTALLMENT' | 'MAINTENANCE' | 'OTHER';
  installmentNumber?: number;
  dueAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  dueDate: string;
  paidDate?: string;
  status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';
  booking?: Booking;
}

interface DemandLetter {
  id: string;
  letterNumber: string;
  bookingId: string;
  customerId: string;
  templateType: 'FRIENDLY' | 'FORMAL' | 'FINAL';
  subject: string;
  content: string;
  totalOutstanding: number;
  overduePayments: Payment[];
  status: 'DRAFT' | 'SENT' | 'DELIVERED' | 'RESPONDED' | 'PAID';
  sentVia?: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'PRINT';
  sentAt?: string;
  responseReceived?: boolean;
  responseDate?: string;
  responseNotes?: string;
  paymentReceivedAfter?: boolean;
  amountReceivedAfter?: number;
  createdAt: string;
  customer?: Customer;
  booking?: Booking;
}

interface DemandLetterHistory {
  id: string;
  letterNumber: string;
  templateType: string;
  totalOutstanding: number;
  sentVia: string;
  sentAt: string;
  status: string;
  paymentReceivedAfter: boolean;
  amountReceivedAfter: number;
}

interface BulkCustomer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  totalOutstanding: number;
  overduePaymentsCount: number;
  daysOverdueMax: number;
  booking?: Booking;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (date: string | Date) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

const formatDateTime = (date: string | Date) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

const getDaysOverdue = (dueDate: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  const diffTime = today.getTime() - due.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const getStatusConfig = (status: string) => {
  const configs: Record<string, { label: string; className: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
    PAID: { label: 'Paid', className: 'bg-green-500 hover:bg-green-600', variant: 'default' },
    PARTIAL: { label: 'Partially Paid', className: 'bg-yellow-500 hover:bg-yellow-600 text-white', variant: 'secondary' },
    PENDING: { label: 'Due', className: 'bg-blue-500 hover:bg-blue-600 text-white', variant: 'outline' },
    OVERDUE: { label: 'Overdue', className: 'bg-red-500 hover:bg-red-600', variant: 'destructive' },
  };
  return configs[status] || configs.PENDING;
};

const getLetterStatusConfig = (status: string) => {
  const configs: Record<string, { label: string; className: string }> = {
    DRAFT: { label: 'Draft', className: 'bg-gray-500' },
    SENT: { label: 'Sent', className: 'bg-blue-500' },
    DELIVERED: { label: 'Delivered', className: 'bg-green-500' },
    RESPONDED: { label: 'Responded', className: 'bg-purple-500' },
    PAID: { label: 'Paid', className: 'bg-emerald-500' },
  };
  return configs[status] || configs.DRAFT;
};

// ============================================
// LETTER TEMPLATES
// ============================================

const LETTER_TEMPLATES = [
  {
    id: 'FRIENDLY',
    name: 'Friendly Reminder',
    description: 'First Notice - Gentle payment reminder',
    icon: '🤝',
    subject: 'Friendly Payment Reminder - {property_details}',
    content: `Dear {customer_name},

We hope this letter finds you well and that you are enjoying your journey with us at {property_details}.

This is a friendly reminder regarding the outstanding payment for your property. As per our records, there is an outstanding amount of {outstanding_amount} which was due on {due_date}.

We understand that sometimes payments can slip through the cracks, and we wanted to bring this to your attention. We kindly request you to clear the outstanding amount at your earliest convenience.

Payment Details:
• Outstanding Amount: {outstanding_amount}
• Due Date: {due_date}
• Days Overdue: {days_overdue}

You can make the payment through any of the following modes:
• Online Transfer (NEFT/RTGS/IMPS)
• UPI Payment
• Cheque/DD in favor of our company
• Visit our office for cash payment

If you have already made the payment, please share the transaction details with us so we can update our records. If you are facing any difficulties in making the payment, please don't hesitate to reach out to us. We would be happy to discuss possible solutions.

Thank you for your continued trust and support. We look forward to your prompt attention to this matter.

Warm regards,
Finance Team
{company_name}`,
  },
  {
    id: 'FORMAL',
    name: 'Formal Demand',
    description: 'Second Notice - Formal payment demand',
    icon: '📋',
    subject: 'Formal Demand for Payment - {property_details}',
    content: `Dear {customer_name},

We are writing to formally bring to your attention the outstanding payment for your property at {property_details}.

Despite our previous communications, our records indicate that your account remains with an outstanding balance of {outstanding_amount}, which was due on {due_date} and is now {days_overdue} days overdue.

Payment Summary:
• Property: {property_details}
• Outstanding Amount: {outstanding_amount}
• Original Due Date: {due_date}
• Days Overdue: {days_overdue}

We request you to clear this outstanding amount within 7 working days from the date of this letter to avoid any further action.

Important Notes:
1. Please quote your booking number {booking_number} in all communications
2. Late payment may attract interest charges as per the agreement terms
3. Continued non-payment may affect the services provided

Payment can be made through:
• Online Transfer (NEFT/RTGS/IMPS)
• UPI Payment
• Cheque/DD
• Cash at our office

If you have already made the payment, please provide the transaction details immediately. If there are any concerns regarding this payment, please contact our finance department within 3 working days.

We appreciate your immediate attention to this matter.

Regards,
Finance Department
{company_name}`,
  },
  {
    id: 'FINAL',
    name: 'Final Notice',
    description: 'Legal Warning - Final demand before legal action',
    icon: '⚖️',
    subject: 'FINAL NOTICE - Legal Action Pending - {property_details}',
    content: `FINAL NOTICE
LEGAL ACTION PENDING

Dear {customer_name},

This is a FINAL NOTICE regarding your seriously overdue account for the property at {property_details}.

Despite multiple reminders and formal communications, your account continues to show an outstanding balance of {outstanding_amount}, which was due on {due_date} and is now {days_overdue} days overdue.

ACCOUNT DETAILS:
• Customer Name: {customer_name}
• Property: {property_details}
• Booking Number: {booking_number}
• Outstanding Amount: {outstanding_amount}
• Due Date: {due_date}
• Days Overdue: {days_overdue}

YOU ARE HEREBY REQUIRED TO:
1. Clear the entire outstanding amount of {outstanding_amount} within 7 (SEVEN) days from the date of this notice
2. Contact our legal department immediately if you have any disputes

FAILURE TO COMPLY MAY RESULT IN:
• Initiation of legal proceedings as per the Agreement terms
• Imposition of penal interest and late payment charges
• Recovery proceedings as per applicable laws
• Reporting to credit bureaus which may impact your credit score
• Cancellation of booking as per the Agreement terms
• Forfeiture of amounts already paid as per the Agreement

This notice is issued without prejudice to our rights and remedies available under the law. We strongly advise you to treat this matter with utmost urgency.

If you have already made the payment, please provide proof of payment immediately to avoid unnecessary legal proceedings.

For any clarification, contact:
Legal & Finance Department
Phone: [Contact Number]
Email: [Email Address]

Yours faithfully,
Authorized Signatory
{company_name}

IMPORTANT: This is a legally binding notice. Please retain a copy for your records.`,
  },
];

const PAYMENT_TYPES = [
  { value: 'BOOKING_AMOUNT', label: 'Booking Amount' },
  { value: 'INSTALLMENT', label: 'Installment' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'OTHER', label: 'Other' },
];

// ============================================
// MAIN COMPONENT
// ============================================

export function DemandLetterGenerator() {
  const { toast } = useToast();
  const printRef = useRef<HTMLDivElement>(null);

  // State
  const [overduePayments, setOverduePayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('single');

  // Search and filters
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    minAmount: '',
    maxAmount: '',
    minDaysOverdue: '',
    maxDaysOverdue: '',
    project: 'all',
  });

  // Selected items
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [selectedBulkCustomers, setSelectedBulkCustomers] = useState<string[]>([]);

  // Letter form
  const [letterForm, setLetterForm] = useState({
    templateType: 'FRIENDLY' as 'FRIENDLY' | 'FORMAL' | 'FINAL',
    subject: '',
    content: '',
    includeLetterhead: true,
    deliveryMethod: 'EMAIL' as 'EMAIL' | 'SMS' | 'WHATSAPP' | 'PRINT',
    scheduleDate: '',
    scheduleTime: '',
    additionalNotes: '',
  });

  // Dialogs
  const [previewOpen, setPreviewOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [responseDialogOpen, setResponseDialogOpen] = useState(false);
  const [letterHistory, setLetterHistory] = useState<DemandLetterHistory[]>([]);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);

  // Calculate total outstanding for selected payment
  const totalOutstanding = selectedPayment?.booking ? 
    overduePayments
      .filter(p => p.bookingId === selectedPayment.bookingId)
      .reduce((sum, p) => sum + p.outstandingAmount, 0) : 0;

  // Get overdue payments for selected booking
  const selectedBookingPayments = selectedPayment?.bookingId
    ? overduePayments.filter(p => p.bookingId === selectedPayment.bookingId)
    : [];

  // Fetch overdue payments
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('status', 'OVERDUE');
      
      const res = await fetch(`/api/payments?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        // Filter to only overdue payments
        const overdue = (data.data || []).filter((p: Payment) => 
          p.status === 'OVERDUE' || getDaysOverdue(p.dueDate) > 0
        );
        setOverduePayments(overdue);
      }
    } catch (error) {
      console.error('Error fetching overdue payments:', error);
      toast({
        title: 'Error',
        description: 'Failed to load overdue payments',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
    toast({
      title: 'Refreshed',
      description: 'Payment data has been updated',
    });
  };

  // Filter overdue payments
  const filteredPayments = overduePayments.filter((payment) => {
    if (searchQuery) {
      const search = searchQuery.toLowerCase();
      const customerName = payment.booking?.customer?.name?.toLowerCase() || '';
      const bookingNumber = payment.booking?.bookingNumber?.toLowerCase() || '';
      const unitNumber = payment.booking?.property?.unitNumber?.toLowerCase() || '';
      if (!customerName.includes(search) && !bookingNumber.includes(search) && !unitNumber.includes(search)) {
        return false;
      }
    }
    
    if (filters.minAmount && payment.outstandingAmount < parseFloat(filters.minAmount)) return false;
    if (filters.maxAmount && payment.outstandingAmount > parseFloat(filters.maxAmount)) return false;
    
    const daysOverdue = getDaysOverdue(payment.dueDate);
    if (filters.minDaysOverdue && daysOverdue < parseInt(filters.minDaysOverdue)) return false;
    if (filters.maxDaysOverdue && daysOverdue > parseInt(filters.maxDaysOverdue)) return false;
    
    return true;
  });

  // Get unique customers with overdue for bulk selection
  const bulkCustomers = Object.values(
    filteredPayments.reduce((acc, payment) => {
      const customerId = payment.booking?.customerId;
      if (!customerId || !payment.booking?.customer) return acc;
      
      if (!acc[customerId]) {
        acc[customerId] = {
          id: customerId,
          name: payment.booking.customer.name || 'Unknown',
          phone: payment.booking.customer.phone,
          email: payment.booking.customer.email,
          totalOutstanding: 0,
          overduePaymentsCount: 0,
          daysOverdueMax: 0,
          booking: payment.booking,
        };
      }
      
      acc[customerId].totalOutstanding += payment.outstandingAmount;
      acc[customerId].overduePaymentsCount += 1;
      acc[customerId].daysOverdueMax = Math.max(
        acc[customerId].daysOverdueMax,
        getDaysOverdue(payment.dueDate)
      );
      
      return acc;
    }, {} as Record<string, BulkCustomer>)
  );

  // Handle payment selection
  const handleSelectPayment = (payment: Payment) => {
    setSelectedPayment(payment);
    
    // Get template
    const daysOverdue = getDaysOverdue(payment.dueDate);
    const templateId = daysOverdue > 60 ? 'FINAL' : daysOverdue > 30 ? 'FORMAL' : 'FRIENDLY';
    const template = LETTER_TEMPLATES.find(t => t.id === templateId) || LETTER_TEMPLATES[0];
    
    // Fill placeholders
    const customerName = payment.booking?.customer?.name || 'Customer';
    const propertyName = payment.booking?.property?.project?.name || 'Property';
    const unitNumber = payment.booking?.property?.unitNumber || '';
    const propertyDetails = `${propertyName} - ${unitNumber}`;
    const bookingNumber = payment.booking?.bookingNumber || '';
    
    const content = template.content
      .replace(/{customer_name}/g, customerName)
      .replace(/{property_details}/g, propertyDetails)
      .replace(/{outstanding_amount}/g, formatCurrency(totalOutstanding || payment.outstandingAmount))
      .replace(/{due_date}/g, formatDate(payment.dueDate))
      .replace(/{days_overdue}/g, String(daysOverdue))
      .replace(/{booking_number}/g, bookingNumber)
      .replace(/{company_name}/g, 'Sunrise Developers Pvt. Ltd.');
    
    const subject = template.subject
      .replace(/{property_details}/g, propertyDetails);
    
    setLetterForm({
      ...letterForm,
      templateType: templateId as 'FRIENDLY' | 'FORMAL' | 'FINAL',
      subject,
      content,
    });
  };

  // Handle template change
  const handleTemplateChange = (templateId: string) => {
    const template = LETTER_TEMPLATES.find(t => t.id === templateId);
    if (!template || !selectedPayment) return;
    
    const daysOverdue = getDaysOverdue(selectedPayment.dueDate);
    const customerName = selectedPayment.booking?.customer?.name || 'Customer';
    const propertyName = selectedPayment.booking?.property?.project?.name || 'Property';
    const unitNumber = selectedPayment.booking?.property?.unitNumber || '';
    const propertyDetails = `${propertyName} - ${unitNumber}`;
    const bookingNumber = selectedPayment.booking?.bookingNumber || '';
    
    const content = template.content
      .replace(/{customer_name}/g, customerName)
      .replace(/{property_details}/g, propertyDetails)
      .replace(/{outstanding_amount}/g, formatCurrency(totalOutstanding || selectedPayment.outstandingAmount))
      .replace(/{due_date}/g, formatDate(selectedPayment.dueDate))
      .replace(/{days_overdue}/g, String(daysOverdue))
      .replace(/{booking_number}/g, bookingNumber)
      .replace(/{company_name}/g, 'Sunrise Developers Pvt. Ltd.');
    
    const subject = template.subject
      .replace(/{property_details}/g, propertyDetails);
    
    setLetterForm({
      ...letterForm,
      templateType: templateId as 'FRIENDLY' | 'FORMAL' | 'FINAL',
      subject,
      content,
    });
  };

  // Handle save letter
  const handleSaveLetter = async () => {
    if (!selectedPayment) return;
    
    setSaving(true);
    try {
      const res = await fetch('/api/demand-letters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: selectedPayment.bookingId,
          customerId: selectedPayment.booking?.customerId,
          templateType: letterForm.templateType,
          subject: letterForm.subject,
          content: letterForm.content,
          totalOutstanding: totalOutstanding || selectedPayment.outstandingAmount,
          overduePaymentIds: selectedBookingPayments.map(p => p.id),
          status: 'DRAFT',
        }),
      });
      
      const data = await res.json();
      if (data.success) {
        toast({
          title: 'Saved',
          description: 'Demand letter saved as draft',
        });
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save demand letter',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle send letter
  const handleSendLetter = async () => {
    if (!selectedPayment) return;
    
    setSending(true);
    try {
      // First save the letter
      const saveRes = await fetch('/api/demand-letters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: selectedPayment.bookingId,
          customerId: selectedPayment.booking?.customerId,
          templateType: letterForm.templateType,
          subject: letterForm.subject,
          content: letterForm.content,
          totalOutstanding: totalOutstanding || selectedPayment.outstandingAmount,
          overduePaymentIds: selectedBookingPayments.map(p => p.id),
          status: 'SENT',
          sentVia: letterForm.deliveryMethod,
          scheduledAt: letterForm.scheduleDate && letterForm.scheduleTime 
            ? new Date(`${letterForm.scheduleDate}T${letterForm.scheduleTime}`).toISOString()
            : null,
        }),
      });
      
      const data = await saveRes.json();
      if (data.success && data.data?.id) {
        // Send the letter
        const sendRes = await fetch(`/api/demand-letters/${data.data.id}/send`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            channel: letterForm.deliveryMethod,
          }),
        });
        
        const sendData = await sendRes.json();
        if (sendData.success) {
          toast({
            title: 'Sent',
            description: `Demand letter sent via ${letterForm.deliveryMethod}`,
          });
          setPreviewOpen(false);
        } else {
          throw new Error(sendData.error);
        }
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to send demand letter',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  // Handle print
  const handlePrint = () => {
    if (printRef.current) {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Demand Letter - ${selectedPayment?.booking?.bookingNumber}</title>
              <style>
                body { font-family: 'Times New Roman', serif; padding: 40px; line-height: 1.6; max-width: 800px; margin: 0 auto; }
                .letterhead { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
                .letterhead h1 { margin: 0; font-size: 24px; }
                .letterhead p { margin: 5px 0; color: #666; }
                .date { text-align: right; margin-bottom: 20px; }
                .content { white-space: pre-wrap; }
                .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ccc; }
                @media print { body { padding: 20px; } }
              </style>
            </head>
            <body>${printRef.current.innerHTML}</body>
          </html>
        `);
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  // Fetch letter history
  const fetchLetterHistory = async (customerId?: string) => {
    try {
      const params = new URLSearchParams();
      if (customerId) params.append('customerId', customerId);
      
      const res = await fetch(`/api/demand-letters?${params.toString()}`);
      const data = await res.json();
      
      if (data.success) {
        setLetterHistory(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching letter history:', error);
    }
  };

  // Handle bulk send
  const handleBulkSend = async () => {
    if (selectedBulkCustomers.length === 0) return;
    
    setSending(true);
    try {
      const res = await fetch('/api/demand-letters/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerIds: selectedBulkCustomers,
          templateType: letterForm.templateType,
          deliveryMethod: letterForm.deliveryMethod,
        }),
      });
      
      const data = await res.json();
      if (data.success) {
        toast({
          title: 'Bulk Letters Sent',
          description: `${data.data?.sent || 0} demand letters sent successfully`,
        });
        setBulkDialogOpen(false);
        setSelectedBulkCustomers([]);
        fetchData();
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to send bulk demand letters',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  // Calculate summary stats
  const stats = {
    totalOverdue: overduePayments.length,
    totalAmount: overduePayments.reduce((sum, p) => sum + p.outstandingAmount, 0),
    uniqueCustomers: bulkCustomers.length,
    criticalCases: bulkCustomers.filter(c => c.daysOverdueMax > 60).length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">Demand Letter Generator</h2>
          <p className="text-muted-foreground">Generate and send payment demand letters to customers</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => { fetchLetterHistory(); setHistoryOpen(true); }}>
            <History className="h-4 w-4 mr-2" />
            History
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-red-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Overdue Payments</p>
                <p className="text-2xl font-bold">{stats.totalOverdue}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Outstanding</p>
                <p className="text-2xl font-bold">{formatCurrency(stats.totalAmount)}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-orange-100 flex items-center justify-center">
                <IndianRupee className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Unique Customers</p>
                <p className="text-2xl font-bold">{stats.uniqueCustomers}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Critical Cases</p>
                <p className="text-2xl font-bold text-red-600">{stats.criticalCases}</p>
                <p className="text-xs text-muted-foreground">&gt;60 days overdue</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
                <AlertCircle className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="single" className="gap-2">
            <FileText className="h-4 w-4" />
            Single Letter
          </TabsTrigger>
          <TabsTrigger value="bulk" className="gap-2">
            <Users className="h-4 w-4" />
            Bulk Generation
          </TabsTrigger>
        </TabsList>

        {/* Single Letter Tab */}
        <TabsContent value="single" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Customer Selection & Form */}
            <div className="space-y-4">
              {/* Search and Filters */}
              <Card>
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="relative flex-1 w-full">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search by customer, booking, or unit..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowFilters(!showFilters)}
                      className="gap-2"
                    >
                      <Filter className="h-4 w-4" />
                      Filters
                      {showFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  </div>

                  {showFilters && (
                    <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t">
                      <div className="space-y-2">
                        <Label>Min Amount</Label>
                        <Input
                          type="number"
                          value={filters.minAmount}
                          onChange={(e) => setFilters({ ...filters, minAmount: e.target.value })}
                          className="w-32"
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Max Amount</Label>
                        <Input
                          type="number"
                          value={filters.maxAmount}
                          onChange={(e) => setFilters({ ...filters, maxAmount: e.target.value })}
                          className="w-32"
                          placeholder="Any"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Min Days Overdue</Label>
                        <Input
                          type="number"
                          value={filters.minDaysOverdue}
                          onChange={(e) => setFilters({ ...filters, minDaysOverdue: e.target.value })}
                          className="w-32"
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Max Days Overdue</Label>
                        <Input
                          type="number"
                          value={filters.maxDaysOverdue}
                          onChange={(e) => setFilters({ ...filters, maxDaysOverdue: e.target.value })}
                          className="w-32"
                          placeholder="Any"
                        />
                      </div>
                      <div className="flex items-end">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setFilters({ minAmount: '', maxAmount: '', minDaysOverdue: '', maxDaysOverdue: '', project: 'all' })}
                        >
                          Clear
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Overdue Payments List */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Select Customer/Booking</CardTitle>
                  <CardDescription>Click on a payment record to generate demand letter</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <ScrollArea className="h-96">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Customer</TableHead>
                          <TableHead>Booking</TableHead>
                          <TableHead className="text-right">Outstanding</TableHead>
                          <TableHead>Overdue</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {loading ? (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center py-8">
                              <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                              <span className="text-muted-foreground ml-2">Loading...</span>
                            </TableCell>
                          </TableRow>
                        ) : filteredPayments.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                              No overdue payments found
                            </TableCell>
                          </TableRow>
                        ) : (
                          filteredPayments.map((payment) => (
                            <TableRow
                              key={payment.id}
                              className={`cursor-pointer hover:bg-muted/50 ${
                                selectedPayment?.id === payment.id ? 'bg-primary/10 border-l-2 border-l-primary' : ''
                              }`}
                              onClick={() => handleSelectPayment(payment)}
                            >
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Avatar className="h-8 w-8">
                                    <AvatarFallback>
                                      {payment.booking?.customer?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'C'}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <p className="font-medium">{payment.booking?.customer?.name || 'Unknown'}</p>
                                    <p className="text-xs text-muted-foreground">{payment.booking?.customer?.phone}</p>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div>
                                  <p className="font-mono text-sm">{payment.booking?.bookingNumber}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {payment.booking?.property?.unitNumber} - {payment.booking?.property?.project?.name}
                                  </p>
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <p className="font-bold text-red-600">{formatCurrency(payment.outstandingAmount)}</p>
                              </TableCell>
                              <TableCell>
                                <Badge variant="destructive">
                                  {getDaysOverdue(payment.dueDate)} days
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </CardContent>
              </Card>

              {/* Letter Form */}
              {selectedPayment && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Letter Details</CardTitle>
                    <CardDescription>Configure the demand letter content</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Template Selection */}
                    <div className="space-y-2">
                      <Label>Letter Template</Label>
                      <div className="grid grid-cols-3 gap-2">
                        {LETTER_TEMPLATES.map((template) => (
                          <div
                            key={template.id}
                            className={`p-3 border rounded-lg cursor-pointer transition-all ${
                              letterForm.templateType === template.id
                                ? 'border-primary bg-primary/5'
                                : 'hover:border-primary/50'
                            }`}
                            onClick={() => handleTemplateChange(template.id)}
                          >
                            <div className="text-2xl mb-1">{template.icon}</div>
                            <p className="font-medium text-sm">{template.name}</p>
                            <p className="text-xs text-muted-foreground">{template.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Subject */}
                    <div className="space-y-2">
                      <Label>Subject</Label>
                      <Input
                        value={letterForm.subject}
                        onChange={(e) => setLetterForm({ ...letterForm, subject: e.target.value })}
                      />
                    </div>

                    {/* Content */}
                    <div className="space-y-2">
                      <Label className="flex items-center justify-between">
                        <span>Letter Content</span>
                        <span className="text-xs text-muted-foreground font-normal">
                          Editable - Placeholders auto-filled
                        </span>
                      </Label>
                      <Textarea
                        value={letterForm.content}
                        onChange={(e) => setLetterForm({ ...letterForm, content: e.target.value })}
                        rows={12}
                        className="font-mono text-sm"
                      />
                    </div>

                    {/* Options */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={letterForm.includeLetterhead}
                          onCheckedChange={(checked) => setLetterForm({ ...letterForm, includeLetterhead: checked })}
                        />
                        <Label className="font-normal">Include Company Letterhead</Label>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <Button variant="outline" className="flex-1" onClick={() => setPreviewOpen(true)}>
                        <Eye className="h-4 w-4 mr-2" />
                        Preview
                      </Button>
                      <Button variant="outline" className="flex-1" onClick={handleSaveLetter} disabled={saving}>
                        <FileCheck className="h-4 w-4 mr-2" />
                        {saving ? 'Saving...' : 'Save Draft'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Column - Payment Overview & Preview */}
            <div className="space-y-4">
              {selectedPayment ? (
                <>
                  {/* Payment Overview */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <CreditCard className="h-5 w-5" />
                        Payment Overview
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Customer Info */}
                      <div className="flex items-start gap-4 p-4 bg-muted/50 rounded-lg">
                        <Avatar className="h-12 w-12">
                          <AvatarFallback className="text-lg">
                            {selectedPayment.booking?.customer?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'C'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="font-medium text-lg">{selectedPayment.booking?.customer?.name}</p>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                            {selectedPayment.booking?.customer?.phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {selectedPayment.booking.customer.phone}
                              </span>
                            )}
                            {selectedPayment.booking?.customer?.email && (
                              <span className="flex items-center gap-1">
                                <Mail className="h-3 w-3" />
                                {selectedPayment.booking.customer.email}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Property Info */}
                      <div className="p-4 border rounded-lg">
                        <div className="flex items-start gap-3">
                          <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" />
                          <div>
                            <p className="font-medium">{selectedPayment.booking?.property?.project?.name}</p>
                            <p className="text-sm text-muted-foreground">
                              Unit: {selectedPayment.booking?.property?.unitNumber} | {selectedPayment.booking?.property?.configuration}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Booking: {selectedPayment.booking?.bookingNumber}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Outstanding Summary */}
                      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-red-800">Total Outstanding</span>
                          <span className="text-2xl font-bold text-red-600">{formatCurrency(totalOutstanding)}</span>
                        </div>
                        <Progress 
                          value={selectedPayment.booking ? (totalOutstanding / selectedPayment.booking.totalAmount) * 100 : 0} 
                          className="h-2"
                        />
                        <p className="text-xs text-red-700 mt-2">
                          {selectedBookingPayments.length} overdue installment(s)
                        </p>
                      </div>

                      {/* Overdue Installments List */}
                      <div>
                        <h4 className="font-medium mb-2">Overdue Installments</h4>
                        <ScrollArea className="h-40">
                          <div className="space-y-2">
                            {selectedBookingPayments.map((payment) => (
                              <div key={payment.id} className="flex items-center justify-between p-2 border rounded">
                                <div>
                                  <p className="font-medium text-sm">
                                    {PAYMENT_TYPES.find(t => t.value === payment.paymentType)?.label}
                                    {payment.installmentNumber && ` #${payment.installmentNumber}`}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    Due: {formatDate(payment.dueDate)}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="font-medium text-red-600">{formatCurrency(payment.outstandingAmount)}</p>
                                  <Badge variant="destructive" className="text-xs">
                                    {getDaysOverdue(payment.dueDate)} days
                                  </Badge>
                                </div>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Delivery Options */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Delivery Options</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label>Send Via</Label>
                        <RadioGroup
                          value={letterForm.deliveryMethod}
                          onValueChange={(v) => setLetterForm({ ...letterForm, deliveryMethod: v as 'EMAIL' | 'SMS' | 'WHATSAPP' | 'PRINT' })}
                          className="grid grid-cols-2 gap-2"
                        >
                          {[
                            { value: 'EMAIL', label: 'Email', icon: Mail },
                            { value: 'SMS', label: 'SMS', icon: MessageSquare },
                            { value: 'WHATSAPP', label: 'WhatsApp', icon: MessageCircle },
                            { value: 'PRINT', label: 'Print & Dispatch', icon: Printer },
                          ].map((option) => (
                            <div
                              key={option.value}
                              className={`flex items-center gap-2 p-3 border rounded-lg cursor-pointer transition-all ${
                                letterForm.deliveryMethod === option.value
                                  ? 'border-primary bg-primary/5'
                                  : 'hover:border-primary/50'
                              }`}
                              onClick={() => setLetterForm({ ...letterForm, deliveryMethod: option.value as 'EMAIL' | 'SMS' | 'WHATSAPP' | 'PRINT' })}
                            >
                              <option.icon className="h-4 w-4" />
                              <span className="text-sm">{option.label}</span>
                            </div>
                          ))}
                        </RadioGroup>
                      </div>

                      {/* Schedule for later */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={!!letterForm.scheduleDate}
                            onCheckedChange={(checked) => setLetterForm({
                              ...letterForm,
                              scheduleDate: checked ? new Date().toISOString().split('T')[0] : '',
                              scheduleTime: checked ? '09:00' : '',
                            })}
                          />
                          <Label className="font-normal">Schedule for later</Label>
                        </div>
                        
                        {letterForm.scheduleDate && (
                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <Label className="text-xs">Date</Label>
                              <Input
                                type="date"
                                value={letterForm.scheduleDate}
                                onChange={(e) => setLetterForm({ ...letterForm, scheduleDate: e.target.value })}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Time</Label>
                              <Input
                                type="time"
                                value={letterForm.scheduleTime}
                                onChange={(e) => setLetterForm({ ...letterForm, scheduleTime: e.target.value })}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Additional Notes */}
                      <div className="space-y-2">
                        <Label>Additional Notes (Internal)</Label>
                        <Textarea
                          value={letterForm.additionalNotes}
                          onChange={(e) => setLetterForm({ ...letterForm, additionalNotes: e.target.value })}
                          rows={2}
                          placeholder="Notes for internal reference..."
                        />
                      </div>

                      {/* Send Button */}
                      <Button className="w-full" onClick={handleSendLetter} disabled={sending}>
                        {sending ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4 mr-2" />
                        )}
                        {letterForm.scheduleDate ? 'Schedule Letter' : 'Send Letter'}
                      </Button>
                    </CardContent>
                  </Card>
                </>
              ) : (
                <Card className="h-full flex items-center justify-center min-h-[400px]">
                  <CardContent className="text-center">
                    <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="font-medium text-lg">No Selection</h3>
                    <p className="text-muted-foreground">
                      Select a customer from the list to generate a demand letter
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Bulk Generation Tab */}
        <TabsContent value="bulk" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Bulk Demand Letter Generation</CardTitle>
                  <CardDescription>
                    Select multiple customers to send demand letters at once
                  </CardDescription>
                </div>
                {selectedBulkCustomers.length > 0 && (
                  <Button onClick={() => setBulkDialogOpen(true)}>
                    <Send className="h-4 w-4 mr-2" />
                    Send to {selectedBulkCustomers.length} Customers
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {/* Bulk Selection Stats */}
              {selectedBulkCustomers.length > 0 && (
                <Alert className="mb-4">
                  <Info className="h-4 w-4" />
                  <AlertTitle>Bulk Selection Active</AlertTitle>
                  <AlertDescription>
                    {selectedBulkCustomers.length} customers selected with total outstanding of{' '}
                    {formatCurrency(
                      bulkCustomers
                        .filter(c => selectedBulkCustomers.includes(c.id))
                        .reduce((sum, c) => sum + c.totalOutstanding, 0)
                    )}
                  </AlertDescription>
                </Alert>
              )}

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedBulkCustomers.length === bulkCustomers.length && bulkCustomers.length > 0}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedBulkCustomers(bulkCustomers.map(c => c.id));
                          } else {
                            setSelectedBulkCustomers([]);
                          }
                        }}
                      />
                    </TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Booking</TableHead>
                    <TableHead className="text-right">Outstanding</TableHead>
                    <TableHead>Overdue Payments</TableHead>
                    <TableHead>Max Days Overdue</TableHead>
                    <TableHead>Contact</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                      </TableCell>
                    </TableRow>
                  ) : bulkCustomers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No overdue customers found
                      </TableCell>
                    </TableRow>
                  ) : (
                    bulkCustomers.map((customer) => (
                      <TableRow
                        key={customer.id}
                        className={selectedBulkCustomers.includes(customer.id) ? 'bg-primary/5' : ''}
                      >
                        <TableCell>
                          <Checkbox
                            checked={selectedBulkCustomers.includes(customer.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedBulkCustomers([...selectedBulkCustomers, customer.id]);
                              } else {
                                setSelectedBulkCustomers(selectedBulkCustomers.filter(id => id !== customer.id));
                              }
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback>
                                {customer.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium">{customer.name}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-sm">{customer.booking?.bookingNumber}</span>
                        </TableCell>
                        <TableCell className="text-right font-bold text-red-600">
                          {formatCurrency(customer.totalOutstanding)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{customer.overduePaymentsCount} payments</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={customer.daysOverdueMax > 60 ? 'destructive' : 'secondary'}>
                            {customer.daysOverdueMax} days
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Phone className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Mail className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Letter Preview</DialogTitle>
            <DialogDescription>
              Review the demand letter before sending
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <div ref={printRef} className="p-8 bg-white">
              {letterForm.includeLetterhead && (
                <div className="text-center border-b-2 border-gray-300 pb-4 mb-6">
                  <h1 className="text-2xl font-bold text-gray-800">Sunrise Developers Pvt. Ltd.</h1>
                  <p className="text-gray-600 text-sm">Building Dreams, Creating Legacies</p>
                  <p className="text-gray-500 text-xs mt-1">
                    Regd. Office: 123, Business Park, Mumbai - 400001 | GSTIN: 27AABCS1234P1ZA
                  </p>
                </div>
              )}
              <div className="text-right text-sm text-gray-600 mb-6">
                Date: {formatDate(new Date())}
              </div>
              <div className="mb-4">
                <p className="font-bold text-lg">{letterForm.subject}</p>
              </div>
              <div className="whitespace-pre-wrap text-sm leading-relaxed">
                {letterForm.content}
              </div>
            </div>
          </ScrollArea>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
            <Button variant="outline" onClick={() => handleSaveLetter()} disabled={saving}>
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>
            <Button onClick={handleSendLetter} disabled={sending}>
              {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
              Send Letter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Demand Letter History</DialogTitle>
            <DialogDescription>
              View all previously sent demand letters
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Letter #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Sent Via</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment Received</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {letterHistory.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No demand letter history found
                    </TableCell>
                  </TableRow>
                ) : (
                  letterHistory.map((letter) => (
                    <TableRow key={letter.id}>
                      <TableCell className="font-mono">{letter.letterNumber}</TableCell>
                      <TableCell>-</TableCell>
                      <TableCell>
                        <Badge variant="outline">{letter.templateType}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(letter.totalOutstanding)}
                      </TableCell>
                      <TableCell>{letter.sentVia}</TableCell>
                      <TableCell>{formatDateTime(letter.sentAt)}</TableCell>
                      <TableCell>
                        <Badge className={getLetterStatusConfig(letter.status).className}>
                          {getLetterStatusConfig(letter.status).label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {letter.paymentReceivedAfter ? (
                          <div className="flex items-center gap-1 text-green-600">
                            <CheckCircle2 className="h-4 w-4" />
                            {formatCurrency(letter.amountReceivedAfter)}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">No</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Bulk Send Dialog */}
      <Dialog open={bulkDialogOpen} onOpenChange={setBulkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Bulk Demand Letters</DialogTitle>
            <DialogDescription>
              You are about to send demand letters to {selectedBulkCustomers.length} customers
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Important</AlertTitle>
              <AlertDescription>
                Total outstanding amount:{' '}
                {formatCurrency(
                  bulkCustomers
                    .filter(c => selectedBulkCustomers.includes(c.id))
                    .reduce((sum, c) => sum + c.totalOutstanding, 0)
                )}
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Label>Letter Template</Label>
              <Select
                value={letterForm.templateType}
                onValueChange={(v) => setLetterForm({ ...letterForm, templateType: v as 'FRIENDLY' | 'FORMAL' | 'FINAL' })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LETTER_TEMPLATES.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.icon} {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Delivery Method</Label>
              <Select
                value={letterForm.deliveryMethod}
                onValueChange={(v) => setLetterForm({ ...letterForm, deliveryMethod: v as 'EMAIL' | 'SMS' | 'WHATSAPP' | 'PRINT' })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EMAIL">Email</SelectItem>
                  <SelectItem value="SMS">SMS</SelectItem>
                  <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
                  <SelectItem value="PRINT">Print & Dispatch</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleBulkSend} disabled={sending}>
              {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
              Send Letters
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DemandLetterGenerator;
