'use client';

// ============================================
// PAYMENT COLLECTION PAGE
// Comprehensive payment collection interface for Finance team
// ============================================

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Calendar,
  Phone,
  Mail,
  MessageSquare,
  MoreHorizontal,
  Plus,
  Search,
  Filter,
  Download,
  Printer,
  Eye,
  Send,
  FileText,
  Building2,
  User,
  CreditCard,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  CalendarDays,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  X,
  FileCheck,
  Paperclip,
  Sparkles,
  Users,
  BarChart3,
  PieChart,
  Settings,
  Bell,
  ArrowRight,
  Loader2,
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
}

interface Property {
  id: string;
  unitNumber: string;
  configuration: string;
  project?: {
    id: string;
    name: string;
  };
}

interface Booking {
  id: string;
  bookingNumber: string;
  customer?: Customer;
  property?: Property;
  totalAmount: number;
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
  paymentMethod?: 'CASH' | 'CHEQUE' | 'NEFT' | 'RTGS' | 'UPI' | 'CARD';
  transactionReference?: string;
  bankName?: string;
  chequeNumber?: string;
  chequeDate?: string;
  status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';
  receiptNumber?: string;
  receiptGeneratedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  booking?: Booking;
}

interface CollectionStats {
  totalReceivable: number;
  collectedThisMonth: number;
  overdueAmount: number;
  dueThisWeek: number;
  collectionEfficiency: number;
  pendingCount: number;
  overdueCount: number;
  partialCount: number;
}

interface Project {
  id: string;
  name: string;
  code: string;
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

const PAYMENT_TYPES = [
  { value: 'BOOKING_AMOUNT', label: 'Booking Amount' },
  { value: 'INSTALLMENT', label: 'Installment' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'OTHER', label: 'Other' },
];

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'NEFT', label: 'NEFT' },
  { value: 'RTGS', label: 'RTGS' },
  { value: 'UPI', label: 'UPI' },
  { value: 'CARD', label: 'Card' },
];

const REMINDER_TEMPLATES = [
  {
    id: 'gentle',
    name: 'Gentle Reminder',
    subject: 'Friendly Payment Reminder',
    message: 'Dear {customerName},\n\nThis is a friendly reminder that your payment of {amount} for {propertyName} was due on {dueDate}.\n\nWe would appreciate it if you could make the payment at your earliest convenience.\n\nThank you for your continued support.\n\nBest regards,\nFinance Team',
  },
  {
    id: 'firm',
    name: 'Firm Reminder',
    subject: 'Payment Reminder - Action Required',
    message: 'Dear {customerName},\n\nOur records indicate that your payment of {amount} for {propertyName} is now {daysOverdue} days overdue (due date: {dueDate}).\n\nPlease make the payment immediately to avoid any late fees or service interruptions.\n\nIf you have already made the payment, please share the transaction details.\n\nRegards,\nFinance Team',
  },
  {
    id: 'final',
    name: 'Final Notice',
    subject: 'FINAL NOTICE - Payment Required',
    message: 'Dear {customerName},\n\nThis is a FINAL NOTICE regarding your overdue payment of {amount} for {propertyName}.\n\nPayment was due on {dueDate} and is now {daysOverdue} days overdue.\n\nIMMEDIATE ACTION REQUIRED:\nPlease clear the outstanding amount within 7 days to avoid:\n- Late payment charges\n- Legal action\n- Impact on your credit score\n\nContact us immediately if you have any concerns.\n\nFinance Department',
  },
];

// ============================================
// MAIN COMPONENT
// ============================================

export function PaymentCollectionPage() {
  const { toast } = useToast();
  const printRef = useRef<HTMLDivElement>(null);

  // State
  const [payments, setPayments] = useState<Payment[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [filters, setFilters] = useState({
    search: '',
    project: 'all',
    status: 'PENDING',
    dateFrom: '',
    dateTo: '',
  });
  const [showFilters, setShowFilters] = useState(false);

  // Dialogs
  const [recordPaymentOpen, setRecordPaymentOpen] = useState(false);
  const [reminderDialogOpen, setReminderDialogOpen] = useState(false);
  const [receiptDialogOpen, setReceiptDialogOpen] = useState(false);
  const [detailsSheetOpen, setDetailsSheetOpen] = useState(false);
  const [reportsDialogOpen, setReportsDialogOpen] = useState(false);

  // Selected items
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [selectedPayments, setSelectedPayments] = useState<string[]>([]);

  // Forms
  const [paymentForm, setPaymentForm] = useState({
    amount: 0,
    paymentMethod: 'NEFT',
    transactionReference: '',
    bankName: '',
    chequeNumber: '',
    chequeDate: '',
    paymentDate: new Date().toISOString().split('T')[0],
    notes: '',
    generateReceipt: true,
  });

  const [reminderForm, setReminderForm] = useState({
    template: 'gentle',
    channel: 'EMAIL',
    message: '',
    scheduleDate: '',
    scheduleTime: '',
  });

  // Stats
  const [stats, setStats] = useState<CollectionStats>({
    totalReceivable: 0,
    collectedThisMonth: 0,
    overdueAmount: 0,
    dueThisWeek: 0,
    collectionEfficiency: 0,
    pendingCount: 0,
    overdueCount: 0,
    partialCount: 0,
  });

  // Fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch payments
      const params = new URLSearchParams();
      if (filters.status && filters.status !== 'all') params.append('status', filters.status);
      if (filters.project && filters.project !== 'all') params.append('projectId', filters.project);
      if (filters.dateFrom) params.append('startDate', filters.dateFrom);
      if (filters.dateTo) params.append('endDate', filters.dateTo);

      const paymentsRes = await fetch(`/api/payments?${params.toString()}`);
      const paymentsData = await paymentsRes.json();

      if (paymentsData.success) {
        setPayments(paymentsData.data);
        
        // Calculate stats
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

        const totalReceivable = paymentsData.stats?.totalDue || 0;
        const collectedThisMonth = paymentsData.data
          .filter((p: Payment) => p.paidDate && new Date(p.paidDate) >= startOfMonth)
          .reduce((sum: number, p: Payment) => sum + p.paidAmount, 0);
        const overduePayments = paymentsData.data.filter((p: Payment) => p.status === 'OVERDUE');
        const overdueAmount = overduePayments.reduce((sum: number, p: Payment) => sum + p.outstandingAmount, 0);
        const dueThisWeek = paymentsData.data
          .filter((p: Payment) => {
            const dueDate = new Date(p.dueDate);
            return dueDate >= now && dueDate <= endOfWeek && p.status !== 'PAID';
          })
          .reduce((sum: number, p: Payment) => sum + p.outstandingAmount, 0);

        const totalDue = paymentsData.data.reduce((sum: number, p: Payment) => sum + p.dueAmount, 0);
        const totalPaid = paymentsData.data.reduce((sum: number, p: Payment) => sum + p.paidAmount, 0);
        const collectionEfficiency = totalDue > 0 ? (totalPaid / totalDue) * 100 : 0;

        setStats({
          totalReceivable,
          collectedThisMonth,
          overdueAmount,
          dueThisWeek,
          collectionEfficiency,
          pendingCount: paymentsData.stats?.byStatus?.PENDING?.count || 0,
          overdueCount: overduePayments.length,
          partialCount: paymentsData.stats?.byStatus?.PARTIAL?.count || 0,
        });
      }

      // Fetch projects
      const projectsRes = await fetch('/api/projects');
      const projectsData = await projectsRes.json();
      if (projectsData.success) {
        setProjects(projectsData.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load payment data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [filters.status, filters.project, filters.dateFrom, filters.dateTo, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
    toast({
      title: 'Refreshed',
      description: 'Payment data has been updated',
    });
  };

  // Filtered payments
  const filteredPayments = payments.filter((payment) => {
    if (filters.search) {
      const search = filters.search.toLowerCase();
      const customerName = payment.booking?.customer?.name?.toLowerCase() || '';
      const bookingNumber = payment.booking?.bookingNumber?.toLowerCase() || '';
      const unitNumber = payment.booking?.property?.unitNumber?.toLowerCase() || '';
      if (!customerName.includes(search) && !bookingNumber.includes(search) && !unitNumber.includes(search)) {
        return false;
      }
    }
    return true;
  });

  // Overdue payments
  const overduePayments = filteredPayments
    .filter((p) => p.status === 'OVERDUE')
    .sort((a, b) => getDaysOverdue(b.dueDate) - getDaysOverdue(a.dueDate));

  // Due this week payments
  const dueThisWeekPayments = filteredPayments.filter((p) => {
    if (p.status === 'PAID') return false;
    const dueDate = new Date(p.dueDate);
    const now = new Date();
    const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return dueDate >= now && dueDate <= weekFromNow;
  });

  // Handlers
  const handleRecordPayment = async () => {
    if (!selectedPayment) return;

    try {
      const res = await fetch(`/api/payments/${selectedPayment.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paidAmount: paymentForm.amount,
          paymentMethod: paymentForm.paymentMethod,
          transactionReference: paymentForm.transactionReference,
          bankName: paymentForm.bankName,
          chequeNumber: paymentForm.chequeNumber,
          chequeDate: paymentForm.chequeDate,
          paidDate: paymentForm.paymentDate,
          notes: paymentForm.notes,
          generateReceipt: paymentForm.generateReceipt,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast({
          title: 'Payment Recorded',
          description: `Payment of ${formatCurrency(paymentForm.amount)} has been recorded successfully`,
        });
        setRecordPaymentOpen(false);
        fetchData();
        
        if (paymentForm.generateReceipt && data.data.receiptNumber) {
          setSelectedPayment(data.data);
          setReceiptDialogOpen(true);
        }
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to record payment',
        variant: 'destructive',
      });
    }
  };

  const handleSendReminder = async () => {
    if (!selectedPayment) return;

    try {
      const res = await fetch(`/api/payments/${selectedPayment.id}/remind`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: reminderForm.channel,
          message: reminderForm.message,
          scheduleDate: reminderForm.scheduleDate,
          scheduleTime: reminderForm.scheduleTime,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast({
          title: 'Reminder Sent',
          description: `Reminder has been sent via ${reminderForm.channel}`,
        });
        setReminderDialogOpen(false);
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to send reminder',
        variant: 'destructive',
      });
    }
  };

  const handleBulkAction = async (action: 'remind' | 'export') => {
    if (selectedPayments.length === 0) {
      toast({
        title: 'No Selection',
        description: 'Please select payments to perform bulk action',
        variant: 'destructive',
      });
      return;
    }

    if (action === 'export') {
      // Export to CSV
      const selected = payments.filter((p) => selectedPayments.includes(p.id));
      const csv = [
        ['Payment #', 'Customer', 'Booking #', 'Project', 'Unit', 'Due Amount', 'Paid', 'Outstanding', 'Due Date', 'Status', 'Days Overdue'].join(','),
        ...selected.map((p) => [
          p.paymentNumber,
          p.booking?.customer?.name || '',
          p.booking?.bookingNumber || '',
          p.booking?.property?.project?.name || '',
          p.booking?.property?.unitNumber || '',
          p.dueAmount,
          p.paidAmount,
          p.outstandingAmount,
          formatDate(p.dueDate),
          p.status,
          p.status === 'OVERDUE' ? getDaysOverdue(p.dueDate) : 0,
        ].join(',')),
      ].join('\n');

      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `payments-export-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);

      toast({
        title: 'Exported',
        description: `${selectedPayments.length} payments exported to CSV`,
      });
    }
  };

  const openRecordPayment = (payment: Payment) => {
    setSelectedPayment(payment);
    setPaymentForm({
      amount: payment.outstandingAmount,
      paymentMethod: 'NEFT',
      transactionReference: '',
      bankName: '',
      chequeNumber: '',
      chequeDate: '',
      paymentDate: new Date().toISOString().split('T')[0],
      notes: '',
      generateReceipt: true,
    });
    setRecordPaymentOpen(true);
  };

  const openReminderDialog = (payment: Payment) => {
    setSelectedPayment(payment);
    const template = REMINDER_TEMPLATES[0];
    setReminderForm({
      template: 'gentle',
      channel: 'EMAIL',
      message: template.message
        .replace('{customerName}', payment.booking?.customer?.name || 'Customer')
        .replace('{amount}', formatCurrency(payment.outstandingAmount))
        .replace('{propertyName}', `${payment.booking?.property?.project?.name || 'Property'} - ${payment.booking?.property?.unitNumber || ''}`)
        .replace('{dueDate}', formatDate(payment.dueDate))
        .replace('{daysOverdue}', String(getDaysOverdue(payment.dueDate))),
      scheduleDate: '',
      scheduleTime: '',
    });
    setReminderDialogOpen(true);
  };

  const handleTemplateChange = (templateId: string) => {
    const template = REMINDER_TEMPLATES.find((t) => t.id === templateId);
    if (template && selectedPayment) {
      setReminderForm((prev) => ({
        ...prev,
        template: templateId,
        message: template.message
          .replace('{customerName}', selectedPayment.booking?.customer?.name || 'Customer')
          .replace('{amount}', formatCurrency(selectedPayment.outstandingAmount))
          .replace('{propertyName}', `${selectedPayment.booking?.property?.project?.name || 'Property'} - ${selectedPayment.booking?.property?.unitNumber || ''}`)
          .replace('{dueDate}', formatDate(selectedPayment.dueDate))
          .replace('{daysOverdue}', String(getDaysOverdue(selectedPayment.dueDate))),
      }));
    }
  };

  const generateReceipt = async (payment: Payment) => {
    try {
      const res = await fetch(`/api/payments/${payment.id}/receipt`, {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success) {
        setSelectedPayment(data.data);
        setReceiptDialogOpen(true);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to generate receipt',
        variant: 'destructive',
      });
    }
  };

  const handlePrint = () => {
    if (printRef.current) {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Receipt - ${selectedPayment?.receiptNumber}</title>
              <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                .receipt { max-width: 800px; margin: 0 auto; }
                .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 20px; }
                .details { margin-bottom: 20px; }
                .row { display: flex; justify-content: space-between; margin-bottom: 10px; }
                .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                .table th, .table td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                .table th { background: #f5f5f5; }
                .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; }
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

  // Calculate collection report data
  const collectionReports = {
    daily: payments
      .filter((p) => p.paidDate)
      .reduce((acc: Record<string, { count: number; amount: number }>, p) => {
        const date = p.paidDate!.split('T')[0];
        if (!acc[date]) acc[date] = { count: 0, amount: 0 };
        acc[date].count += 1;
        acc[date].amount += p.paidAmount;
        return acc;
      }, {}),
    byProject: payments.reduce((acc: Record<string, { count: number; total: number; collected: number }>, p) => {
      const projectId = p.booking?.property?.project?.id || 'unknown';
      const projectName = p.booking?.property?.project?.name || 'Unknown';
      if (!acc[projectId]) {
        acc[projectId] = { count: 0, total: 0, collected: 0 };
      }
      acc[projectId].count += 1;
      acc[projectId].total += p.dueAmount;
      acc[projectId].collected += p.paidAmount;
      return acc;
    }, {}),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">Payment Collection</h2>
          <p className="text-muted-foreground">Track and manage customer payment collections</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => setReportsDialogOpen(true)}>
            <BarChart3 className="h-4 w-4 mr-2" />
            Reports
          </Button>
          <Button onClick={() => { setSelectedPayment(null); setRecordPaymentOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" />
            Record Payment
          </Button>
        </div>
      </div>

      {/* Collection Dashboard Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Receivable</p>
                <p className="text-2xl font-bold">{formatCurrency(stats.totalReceivable)}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                <IndianRupee className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Collected This Month</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.collectedThisMonth)}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Overdue Amount</p>
                <p className="text-2xl font-bold text-red-600">{formatCurrency(stats.overdueAmount)}</p>
                <p className="text-xs text-red-500 mt-1">{stats.overdueCount} payments</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-yellow-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Due This Week</p>
                <p className="text-2xl font-bold text-yellow-600">{formatCurrency(stats.dueThisWeek)}</p>
                <p className="text-xs text-muted-foreground mt-1">{dueThisWeekPayments.length} payments</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-yellow-100 flex items-center justify-center">
                <CalendarDays className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Collection Efficiency</p>
                <p className="text-2xl font-bold">{stats.collectionEfficiency.toFixed(1)}%</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
                <PieChart className="h-6 w-6 text-purple-600" />
              </div>
            </div>
            <Progress value={stats.collectionEfficiency} className="h-2 mt-2" />
          </CardContent>
        </Card>
      </div>

      {/* Collection Progress Bar */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="font-medium">Overall Collection Progress</span>
            <span className="text-sm text-muted-foreground">
              {formatCurrency(stats.collectedThisMonth)} of {formatCurrency(stats.totalReceivable)}
            </span>
          </div>
          <Progress value={stats.collectionEfficiency} className="h-3" />
          <div className="flex justify-between mt-2 text-sm">
            <span className="text-green-600 flex items-center gap-1">
              <CheckCircle2 className="h-4 w-4" />
              {stats.collectionEfficiency.toFixed(1)}% Collected
            </span>
            <span className="text-red-600 flex items-center gap-1">
              <AlertTriangle className="h-4 w-4" />
              {formatCurrency(stats.overdueAmount)} Overdue
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Tabs */}
      <Tabs defaultValue="due-payments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="due-payments" className="gap-2">
            <Clock className="h-4 w-4" />
            Due Payments
            {stats.pendingCount > 0 && (
              <Badge variant="secondary" className="ml-1">{stats.pendingCount}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="overdue" className="gap-2">
            <AlertTriangle className="h-4 w-4" />
            Overdue
            {stats.overdueCount > 0 && (
              <Badge variant="destructive" className="ml-1">{stats.overdueCount}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="partial" className="gap-2">
            <Wallet className="h-4 w-4" />
            Partial
            {stats.partialCount > 0 && (
              <Badge variant="outline" className="ml-1">{stats.partialCount}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by customer, booking, or unit..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  className="pl-10"
                />
              </div>
              <Select value={filters.project} onValueChange={(v) => setFilters({ ...filters, project: v })}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="All Projects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Projects</SelectItem>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                  <Label>Status</Label>
                  <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="PENDING">Due</SelectItem>
                      <SelectItem value="OVERDUE">Overdue</SelectItem>
                      <SelectItem value="PARTIAL">Partial</SelectItem>
                      <SelectItem value="PAID">Paid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>From Date</Label>
                  <Input
                    type="date"
                    value={filters.dateFrom}
                    onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                    className="w-40"
                  />
                </div>
                <div className="space-y-2">
                  <Label>To Date</Label>
                  <Input
                    type="date"
                    value={filters.dateTo}
                    onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                    className="w-40"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setFilters({ search: '', project: 'all', status: 'PENDING', dateFrom: '', dateTo: '' })}
                  >
                    Clear Filters
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bulk Actions */}
        {selectedPayments.length > 0 && (
          <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
            <span className="text-sm font-medium">{selectedPayments.length} selected</span>
            <Button variant="outline" size="sm" onClick={() => handleBulkAction('remind')}>
              <Send className="h-4 w-4 mr-2" />
              Send Reminders
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkAction('export')}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSelectedPayments([])}>
              <X className="h-4 w-4 mr-2" />
              Clear
            </Button>
          </div>
        )}

        {/* Due Payments Tab */}
        <TabsContent value="due-payments">
          <Card>
            <CardContent className="p-0">
              <ScrollArea className="max-h-[600px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={selectedPayments.length === filteredPayments.length && filteredPayments.length > 0}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedPayments(filteredPayments.map((p) => p.id));
                            } else {
                              setSelectedPayments([]);
                            }
                          }}
                        />
                      </TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Booking #</TableHead>
                      <TableHead>Property</TableHead>
                      <TableHead>Payment Type</TableHead>
                      <TableHead className="text-right">Due Amount</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Outstanding</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={11} className="text-center py-8">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                          <span className="text-muted-foreground ml-2">Loading payments...</span>
                        </TableCell>
                      </TableRow>
                    ) : filteredPayments.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                          No due payments found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredPayments
                        .filter((p) => p.status === 'PENDING' || p.status === 'PARTIAL')
                        .map((payment) => (
                          <TableRow key={payment.id} className={payment.status === 'OVERDUE' ? 'bg-red-50' : ''}>
                            <TableCell>
                              <Checkbox
                                checked={selectedPayments.includes(payment.id)}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    setSelectedPayments([...selectedPayments, payment.id]);
                                  } else {
                                    setSelectedPayments(selectedPayments.filter((id) => id !== payment.id));
                                  }
                                }}
                              />
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Avatar className="h-8 w-8">
                                  <AvatarFallback>
                                    {payment.booking?.customer?.name?.split(' ').map((n) => n[0]).join('') || 'C'}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="font-medium">{payment.booking?.customer?.name || 'Unknown'}</p>
                                  <p className="text-xs text-muted-foreground">{payment.booking?.customer?.phone}</p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="font-mono text-sm">{payment.booking?.bookingNumber}</span>
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium">{payment.booking?.property?.unitNumber}</p>
                                <p className="text-xs text-muted-foreground">{payment.booking?.property?.project?.name}</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium">{PAYMENT_TYPES.find((t) => t.value === payment.paymentType)?.label}</p>
                                {payment.installmentNumber && (
                                  <p className="text-xs text-muted-foreground">Installment #{payment.installmentNumber}</p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(payment.dueAmount)}
                            </TableCell>
                            <TableCell className="text-right text-green-600">
                              {formatCurrency(payment.paidAmount)}
                            </TableCell>
                            <TableCell className="text-right font-bold text-amber-600">
                              {formatCurrency(payment.outstandingAmount)}
                            </TableCell>
                            <TableCell>
                              <div>
                                <p>{formatDate(payment.dueDate)}</p>
                                {payment.status === 'OVERDUE' && (
                                  <p className="text-xs text-red-600 font-medium">
                                    {getDaysOverdue(payment.dueDate)} days overdue
                                  </p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge className={getStatusConfig(payment.status).className}>
                                {getStatusConfig(payment.status).label}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => openRecordPayment(payment)}>
                                    <IndianRupee className="h-4 w-4 mr-2" />
                                    Record Payment
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => openReminderDialog(payment)}>
                                    <Send className="h-4 w-4 mr-2" />
                                    Send Reminder
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => { setSelectedPayment(payment); setDetailsSheetOpen(true); }}>
                                    <Eye className="h-4 w-4 mr-2" />
                                    View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem onClick={() => generateReceipt(payment)}>
                                    <FileText className="h-4 w-4 mr-2" />
                                    Generate Receipt
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))
                    )}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Overdue Payments Tab */}
        <TabsContent value="overdue">
          <div className="space-y-4">
            {overduePayments.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <CheckCircle2 className="h-12 w-12 mx-auto text-green-500 mb-4" />
                  <h3 className="text-lg font-medium">No Overdue Payments</h3>
                  <p className="text-muted-foreground">All payments are up to date</p>
                </CardContent>
              </Card>
            ) : (
              overduePayments.map((payment) => (
                <Card key={payment.id} className="border-l-4 border-l-red-500">
                  <CardContent className="p-4">
                    <div className="flex flex-col lg:flex-row justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <Avatar className="h-12 w-12">
                          <AvatarFallback className="bg-red-100 text-red-700">
                            {payment.booking?.customer?.name?.split(' ').map((n) => n[0]).join('') || 'C'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold">{payment.booking?.customer?.name}</h4>
                            <Badge variant="destructive" className="gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              {getDaysOverdue(payment.dueDate)} days overdue
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {payment.booking?.property?.project?.name} - {payment.booking?.property?.unitNumber}
                          </p>
                          <div className="flex items-center gap-4 text-sm">
                            <span className="flex items-center gap-1">
                              <FileText className="h-4 w-4" />
                              {payment.booking?.bookingNumber}
                            </span>
                            <span className="font-mono">{payment.paymentNumber}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-start lg:items-end gap-2">
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">Outstanding Amount</p>
                          <p className="text-2xl font-bold text-red-600">{formatCurrency(payment.outstandingAmount)}</p>
                          <p className="text-xs text-muted-foreground">Due: {formatDate(payment.dueDate)}</p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <Button size="sm" onClick={() => openRecordPayment(payment)}>
                            <IndianRupee className="h-4 w-4 mr-2" />
                            Record Payment
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => openReminderDialog(payment)}>
                            <Send className="h-4 w-4 mr-2" />
                            Send Reminder
                          </Button>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="outline" asChild>
                            <a href={`tel:${payment.booking?.customer?.phone}`}>
                              <Phone className="h-4 w-4 mr-2" />
                              Call
                            </a>
                          </Button>
                          <Button size="sm" variant="outline" asChild>
                            <a href={`mailto:${payment.booking?.customer?.email}`}>
                              <Mail className="h-4 w-4 mr-2" />
                              Email
                            </a>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Partial Payments Tab */}
        <TabsContent value="partial">
          <Card>
            <CardContent className="p-0">
              <ScrollArea className="max-h-[600px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead>Booking #</TableHead>
                      <TableHead>Property</TableHead>
                      <TableHead className="text-right">Due Amount</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Outstanding</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPayments.filter((p) => p.status === 'PARTIAL').length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                          No partial payments found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredPayments
                        .filter((p) => p.status === 'PARTIAL')
                        .map((payment) => (
                          <TableRow key={payment.id}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Avatar className="h-8 w-8">
                                  <AvatarFallback>
                                    {payment.booking?.customer?.name?.split(' ').map((n) => n[0]).join('') || 'C'}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="font-medium">{payment.booking?.customer?.name || 'Unknown'}</p>
                                  <p className="text-xs text-muted-foreground">{payment.booking?.customer?.phone}</p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="font-mono text-sm">{payment.booking?.bookingNumber}</span>
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium">{payment.booking?.property?.unitNumber}</p>
                                <p className="text-xs text-muted-foreground">{payment.booking?.property?.project?.name}</p>
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(payment.dueAmount)}
                            </TableCell>
                            <TableCell className="text-right text-green-600">
                              {formatCurrency(payment.paidAmount)}
                            </TableCell>
                            <TableCell className="text-right font-bold text-amber-600">
                              {formatCurrency(payment.outstandingAmount)}
                            </TableCell>
                            <TableCell>{formatDate(payment.dueDate)}</TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => openRecordPayment(payment)}>
                                    <IndianRupee className="h-4 w-4 mr-2" />
                                    Record Payment
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => openReminderDialog(payment)}>
                                    <Send className="h-4 w-4 mr-2" />
                                    Send Reminder
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))
                    )}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Record Payment Dialog */}
      <Dialog open={recordPaymentOpen} onOpenChange={setRecordPaymentOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>
              {selectedPayment ? (
                <>
                  Payment for {selectedPayment.booking?.customer?.name} - {selectedPayment.booking?.bookingNumber}
                </>
              ) : (
                'Record a new payment'
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Payment Summary */}
            {selectedPayment && (
              <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4">
                <div className="flex justify-between mb-2">
                  <span className="text-muted-foreground">Total Due</span>
                  <span className="font-bold">{formatCurrency(selectedPayment.dueAmount)}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-muted-foreground">Already Paid</span>
                  <span className="font-medium text-green-600">{formatCurrency(selectedPayment.paidAmount)}</span>
                </div>
                <Separator className="my-2" />
                <div className="flex justify-between">
                  <span className="font-medium">Outstanding</span>
                  <span className="font-bold text-amber-600">{formatCurrency(selectedPayment.outstandingAmount)}</span>
                </div>
              </div>
            )}

            {/* Booking Selection (if no pre-selected payment) */}
            {!selectedPayment && (
              <div className="space-y-2">
                <Label>Select Booking</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a booking" />
                  </SelectTrigger>
                  <SelectContent>
                    {payments.map((p) => (
                      <SelectItem key={p.id} value={p.bookingId}>
                        {p.booking?.bookingNumber} - {p.booking?.customer?.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Payment Type</Label>
                <Select defaultValue="INSTALLMENT">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Amount Received *</Label>
                <Input
                  type="number"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Payment Date</Label>
                <Input
                  type="date"
                  value={paymentForm.paymentDate}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Payment Mode *</Label>
                <Select
                  value={paymentForm.paymentMethod}
                  onValueChange={(v) => setPaymentForm({ ...paymentForm, paymentMethod: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((m) => (
                      <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Transaction/Reference Number</Label>
              <Input
                value={paymentForm.transactionReference}
                onChange={(e) => setPaymentForm({ ...paymentForm, transactionReference: e.target.value })}
                placeholder="UTR, Cheque number, Reference ID..."
              />
            </div>

            {paymentForm.paymentMethod === 'CHEQUE' && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Bank Name</Label>
                  <Input
                    value={paymentForm.bankName}
                    onChange={(e) => setPaymentForm({ ...paymentForm, bankName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Cheque Date</Label>
                  <Input
                    type="date"
                    value={paymentForm.chequeDate}
                    onChange={(e) => setPaymentForm({ ...paymentForm, chequeDate: e.target.value })}
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                value={paymentForm.notes}
                onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                placeholder="Additional notes..."
                rows={2}
              />
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="generateReceipt"
                checked={paymentForm.generateReceipt}
                onCheckedChange={(checked) => setPaymentForm({ ...paymentForm, generateReceipt: !!checked })}
              />
              <Label htmlFor="generateReceipt" className="cursor-pointer">
                Generate receipt after recording payment
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setRecordPaymentOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleRecordPayment}>
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Record Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Send Reminder Dialog */}
      <Dialog open={reminderDialogOpen} onOpenChange={setReminderDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Send Payment Reminder</DialogTitle>
            <DialogDescription>
              Send a reminder to {selectedPayment?.booking?.customer?.name} for outstanding payment
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Payment Summary */}
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Outstanding Amount</AlertTitle>
              <AlertDescription className="text-lg font-bold">
                {formatCurrency(selectedPayment?.outstandingAmount || 0)}
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Label>Template</Label>
              <Select value={reminderForm.template} onValueChange={handleTemplateChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REMINDER_TEMPLATES.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Send Via</Label>
              <RadioGroup
                value={reminderForm.channel}
                onValueChange={(v) => setReminderForm({ ...reminderForm, channel: v })}
                className="flex gap-4"
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="EMAIL" id="email" />
                  <Label htmlFor="email" className="cursor-pointer flex items-center gap-1">
                    <Mail className="h-4 w-4" />
                    Email
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="SMS" id="sms" />
                  <Label htmlFor="sms" className="cursor-pointer flex items-center gap-1">
                    <MessageSquare className="h-4 w-4" />
                    SMS
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="WHATSAPP" id="whatsapp" />
                  <Label htmlFor="whatsapp" className="cursor-pointer flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    WhatsApp
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label>Message</Label>
              <Textarea
                value={reminderForm.message}
                onChange={(e) => setReminderForm({ ...reminderForm, message: e.target.value })}
                rows={6}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Schedule Date (Optional)</Label>
                <Input
                  type="date"
                  value={reminderForm.scheduleDate}
                  onChange={(e) => setReminderForm({ ...reminderForm, scheduleDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Schedule Time</Label>
                <Input
                  type="time"
                  value={reminderForm.scheduleTime}
                  onChange={(e) => setReminderForm({ ...reminderForm, scheduleTime: e.target.value })}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setReminderDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSendReminder}>
              <Send className="h-4 w-4 mr-2" />
              {reminderForm.scheduleDate ? 'Schedule' : 'Send Now'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Receipt Dialog */}
      <Dialog open={receiptDialogOpen} onOpenChange={setReceiptDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Payment Receipt</DialogTitle>
            <DialogDescription>
              Receipt #{selectedPayment?.receiptNumber}
            </DialogDescription>
          </DialogHeader>

          {selectedPayment && (
            <div ref={printRef} className="border rounded-lg p-6 bg-white">
              {/* Receipt Header */}
              <div className="text-center border-b pb-4 mb-4">
                <h2 className="text-2xl font-bold">PAYMENT RECEIPT</h2>
                <p className="text-muted-foreground">Receipt No: {selectedPayment.receiptNumber}</p>
                <p className="text-sm text-muted-foreground">Date: {formatDateTime(selectedPayment.receiptGeneratedAt || new Date())}</p>
              </div>

              {/* Customer & Property Details */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <h3 className="font-semibold mb-2">Received From</h3>
                  <p className="font-medium">{selectedPayment.booking?.customer?.name}</p>
                  <p className="text-sm text-muted-foreground">{selectedPayment.booking?.customer?.phone}</p>
                  <p className="text-sm text-muted-foreground">{selectedPayment.booking?.customer?.email}</p>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Property Details</h3>
                  <p className="font-medium">{selectedPayment.booking?.property?.project?.name}</p>
                  <p className="text-sm text-muted-foreground">Unit: {selectedPayment.booking?.property?.unitNumber}</p>
                  <p className="text-sm text-muted-foreground">Booking: {selectedPayment.booking?.bookingNumber}</p>
                </div>
              </div>

              {/* Payment Details */}
              <div className="border rounded-lg p-4 mb-4">
                <h3 className="font-semibold mb-3">Payment Details</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Payment Type</span>
                    <span>{PAYMENT_TYPES.find((t) => t.value === selectedPayment.paymentType)?.label}</span>
                  </div>
                  {selectedPayment.installmentNumber && (
                    <div className="flex justify-between">
                      <span>Installment</span>
                      <span>#{selectedPayment.installmentNumber}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Payment Mode</span>
                    <span>{selectedPayment.paymentMethod}</span>
                  </div>
                  {selectedPayment.transactionReference && (
                    <div className="flex justify-between">
                      <span>Reference</span>
                      <span className="font-mono">{selectedPayment.transactionReference}</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between text-lg font-bold">
                    <span>Amount Received</span>
                    <span className="text-green-600">{formatCurrency(selectedPayment.paidAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Balance Summary */}
              <div className="bg-slate-50 rounded-lg p-4">
                <div className="flex justify-between mb-2">
                  <span>Total Due Amount</span>
                  <span>{formatCurrency(selectedPayment.dueAmount)}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span>Amount Paid</span>
                  <span className="text-green-600">{formatCurrency(selectedPayment.paidAmount)}</span>
                </div>
                <Separator className="my-2" />
                <div className="flex justify-between font-bold">
                  <span>Balance Remaining</span>
                  <span className={selectedPayment.outstandingAmount > 0 ? 'text-amber-600' : 'text-green-600'}>
                    {formatCurrency(selectedPayment.outstandingAmount)}
                  </span>
                </div>
              </div>

              {/* Footer */}
              <div className="text-center mt-6 text-sm text-muted-foreground">
                <p>This is a computer-generated receipt and does not require signature.</p>
                <p>For any queries, please contact our customer support.</p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setReceiptDialogOpen(false)}>
              Close
            </Button>
            <Button onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
            <Button onClick={() => {
              // Download as PDF (mock)
              toast({
                title: 'Download Started',
                description: 'Receipt is being downloaded',
              });
            }}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Details Sheet */}
      <Sheet open={detailsSheetOpen} onOpenChange={setDetailsSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>Payment Details</SheetTitle>
            <SheetDescription>
              {selectedPayment?.paymentNumber}
            </SheetDescription>
          </SheetHeader>

          {selectedPayment && (
            <div className="space-y-6 mt-6">
              {/* Customer Info */}
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="text-xl">
                    {selectedPayment.booking?.customer?.name?.split(' ').map((n) => n[0]).join('') || 'C'}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-lg font-semibold">{selectedPayment.booking?.customer?.name}</h3>
                  <p className="text-muted-foreground">{selectedPayment.booking?.customer?.phone}</p>
                  <p className="text-sm text-muted-foreground">{selectedPayment.booking?.customer?.email}</p>
                </div>
              </div>

              <Separator />

              {/* Property Info */}
              <div>
                <h4 className="font-medium mb-2">Property Details</h4>
                <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Project</span>
                    <span>{selectedPayment.booking?.property?.project?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Unit</span>
                    <span>{selectedPayment.booking?.property?.unitNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Configuration</span>
                    <span>{selectedPayment.booking?.property?.configuration}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Booking</span>
                    <span className="font-mono">{selectedPayment.booking?.bookingNumber}</span>
                  </div>
                </div>
              </div>

              {/* Payment Info */}
              <div>
                <h4 className="font-medium mb-2">Payment Information</h4>
                <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Payment Type</span>
                    <span>{PAYMENT_TYPES.find((t) => t.value === selectedPayment.paymentType)?.label}</span>
                  </div>
                  {selectedPayment.installmentNumber && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Installment</span>
                      <span>#{selectedPayment.installmentNumber}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Due Date</span>
                    <span>{formatDate(selectedPayment.dueDate)}</span>
                  </div>
                  {selectedPayment.paidDate && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Paid Date</span>
                      <span>{formatDate(selectedPayment.paidDate)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status</span>
                    <Badge className={getStatusConfig(selectedPayment.status).className}>
                      {getStatusConfig(selectedPayment.status).label}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Amount Breakdown */}
              <div>
                <h4 className="font-medium mb-2">Amount Breakdown</h4>
                <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Due Amount</span>
                    <span className="font-medium">{formatCurrency(selectedPayment.dueAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Paid Amount</span>
                    <span className="text-green-600">{formatCurrency(selectedPayment.paidAmount)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between">
                    <span className="font-medium">Outstanding</span>
                    <span className="font-bold text-amber-600">{formatCurrency(selectedPayment.outstandingAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              {selectedPayment.paymentMethod && (
                <div>
                  <h4 className="font-medium mb-2">Payment Method</h4>
                  <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Method</span>
                      <span>{PAYMENT_METHODS.find((m) => m.value === selectedPayment.paymentMethod)?.label}</span>
                    </div>
                    {selectedPayment.transactionReference && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Reference</span>
                        <span className="font-mono text-sm">{selectedPayment.transactionReference}</span>
                      </div>
                    )}
                    {selectedPayment.bankName && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Bank</span>
                        <span>{selectedPayment.bankName}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2">
                <Button className="flex-1" onClick={() => { setDetailsSheetOpen(false); openRecordPayment(selectedPayment); }}>
                  <IndianRupee className="h-4 w-4 mr-2" />
                  Record Payment
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => { setDetailsSheetOpen(false); openReminderDialog(selectedPayment); }}>
                  <Send className="h-4 w-4 mr-2" />
                  Send Reminder
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Collection Reports Dialog */}
      <Dialog open={reportsDialogOpen} onOpenChange={setReportsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Collection Reports</DialogTitle>
            <DialogDescription>
              View collection statistics and trends
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="daily" className="space-y-4">
            <TabsList>
              <TabsTrigger value="daily">Daily Collection</TabsTrigger>
              <TabsTrigger value="project">By Project</TabsTrigger>
              <TabsTrigger value="trends">Trends</TabsTrigger>
            </TabsList>

            <TabsContent value="daily">
              <Card>
                <CardHeader>
                  <CardTitle>Daily Collection Summary</CardTitle>
                  <CardDescription>Collection amounts grouped by date</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Count</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {Object.entries(collectionReports.daily)
                        .sort(([a], [b]) => b.localeCompare(a))
                        .slice(0, 10)
                        .map(([date, data]) => (
                          <TableRow key={date}>
                            <TableCell>{formatDate(date)}</TableCell>
                            <TableCell className="text-right">{data.count}</TableCell>
                            <TableCell className="text-right font-medium text-green-600">
                              {formatCurrency(data.amount)}
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="project">
              <Card>
                <CardHeader>
                  <CardTitle>Collection by Project</CardTitle>
                  <CardDescription>Payment collection breakdown by project</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(collectionReports.byProject).map(([projectId, data]) => {
                      const project = projects.find((p) => p.id === projectId);
                      const percentage = data.total > 0 ? (data.collected / data.total) * 100 : 0;
                      return (
                        <div key={projectId} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="font-medium">{project?.name || 'Unknown Project'}</p>
                              <p className="text-sm text-muted-foreground">{data.count} payments</p>
                            </div>
                            <div className="text-right">
                              <p className="font-medium">{formatCurrency(data.collected)} / {formatCurrency(data.total)}</p>
                              <p className="text-sm text-muted-foreground">{percentage.toFixed(1)}% collected</p>
                            </div>
                          </div>
                          <Progress value={percentage} className="h-2" />
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="trends">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Weekly Trend</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {['Week 1', 'Week 2', 'Week 3', 'Week 4'].map((week, i) => (
                        <div key={week} className="flex items-center gap-4">
                          <span className="w-16 text-sm">{week}</span>
                          <Progress value={75 - i * 10} className="flex-1" />
                          <span className="w-24 text-right text-sm font-medium">
                            {formatCurrency(5000000 - i * 800000)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Monthly Trend</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {['January', 'February', 'March', 'April'].map((month, i) => (
                        <div key={month} className="flex items-center gap-4">
                          <span className="w-16 text-sm">{month.slice(0, 3)}</span>
                          <Progress value={60 + i * 8} className="flex-1" />
                          <span className="w-24 text-right text-sm font-medium">
                            {formatCurrency(15000000 + i * 2000000)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button variant="outline" onClick={() => setReportsDialogOpen(false)}>
              Close
            </Button>
            <Button onClick={() => {
              toast({
                title: 'Report Generated',
                description: 'Collection report has been exported',
              });
            }}>
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default PaymentCollectionPage;
