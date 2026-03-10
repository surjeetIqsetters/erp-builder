'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import {
  User, Phone, Mail, MapPin, Building, Calendar, FileText, DollarSign,
  CreditCard, Home, Briefcase, Clock, CheckCircle, AlertCircle, ArrowLeft,
  Upload, MessageSquare, Ticket, Send, FileCheck, FileWarning,
  Download, Eye, Plus, Loader2, Building2, ChevronRight, AlertTriangle,
  Receipt, CalendarClock, Users, PhoneCall, Mail as MailIcon, MessageCircle,
  X, UploadCloud, ClipboardList, Banknote, FileSignature, Clock3
} from 'lucide-react';

// Types
interface Customer {
  id: string;
  customerNumber?: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  alternatePhone?: string;
  city?: string;
  state?: string;
  address?: string;
  pincode?: string;
  status: string;
  customerType: string;
  type?: string;
  panNumber?: string;
  aadhaarNumber?: string;
  passportNumber?: string;
  kycStatus?: string;
  kycVerifiedAt?: string;
  createdAt: string;
  projectName?: string;
  projectId?: string;
  assignedTo?: { id: string; name: string };
  totalBookingValue?: number;
  totalPaidAmount?: number;
  pendingPayments?: number;
  activeBookings?: number;
}

interface Booking {
  id: string;
  bookingNumber: string;
  status: string;
  bookingDate: string;
  totalAmount: number;
  grandTotal?: number;
  baseAmount?: number;
  paidAmount?: number;
  pendingAmount?: number;
  paymentProgress?: number;
  property?: {
    id: string;
    unitNumber: string;
    configuration: string;
    area: number;
    project?: { id: string; name: string };
  };
  project?: { id: string; name: string };
}

interface Payment {
  id: string;
  paymentNumber: string;
  paymentType: string;
  installmentNumber?: number;
  amount: number;
  dueAmount?: number;
  paidAmount?: number;
  outstandingAmount?: number;
  status: string;
  paidDate?: string;
  dueDate: string;
  paymentMethod?: string;
  booking?: { id: string; bookingNumber: string };
}

interface Document {
  id: string;
  name: string;
  type: string;
  category?: string;
  status?: string;
  uploadedAt?: string;
  isVerified?: boolean;
  fileName?: string;
  filePath?: string;
}

interface Communication {
  id: string;
  type: string;
  subject: string;
  description?: string;
  createdAt: string;
  status?: string;
}

interface SupportTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
}

// Utility functions
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

const formatCurrency = (amount: number | undefined) => {
  if (!amount) return '₹0';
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

// Props interface
interface CustomerDetailPageProps {
  customerId: string;
  onBack?: () => void;
  onViewBooking?: (bookingId: string) => void;
}

export default function CustomerDetailPage({ customerId, onBack, onViewBooking }: CustomerDetailPageProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [communications, setCommunications] = useState<Communication[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  
  // Dialog states
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [demandLetterDialogOpen, setDemandLetterDialogOpen] = useState(false);
  const [statementDialogOpen, setStatementDialogOpen] = useState(false);
  const [meetingDialogOpen, setMeetingDialogOpen] = useState(false);
  const [uploadDocDialogOpen, setUploadDocDialogOpen] = useState(false);
  const [addCommunicationDialogOpen, setAddCommunicationDialogOpen] = useState(false);
  const [createTicketDialogOpen, setCreateTicketDialogOpen] = useState(false);
  
  // Filter state
  const [communicationFilter, setCommunicationFilter] = useState('all');
  
  // Form states
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    paymentMethod: 'NEFT',
    reference: '',
    notes: '',
  });
  const [meetingForm, setMeetingForm] = useState({
    date: '',
    time: '',
    type: 'SITE_VISIT',
    notes: '',
  });
  const [communicationForm, setCommunicationForm] = useState({
    type: 'CALL',
    subject: '',
    description: '',
  });
  const [ticketForm, setTicketForm] = useState({
    category: 'QUERY',
    priority: 'MEDIUM',
    subject: '',
    description: '',
  });
  const [docForm, setDocForm] = useState({
    type: 'KYC',
    category: 'OTHER',
    name: '',
  });
  
  const [submitting, setSubmitting] = useState(false);

  // Fetch customer data
  const fetchCustomerData = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch customer details
      const customerRes = await fetch(`/api/customers/${customerId}`, { credentials: 'include' });
      const customerData = await customerRes.json();
      
      if (customerData.success) {
        setCustomer(customerData.data);
        setBookings(customerData.data.bookings || []);
        setPayments(customerData.data.payments || []);
        setDocuments(customerData.data.documents || []);
      } else {
        throw new Error(customerData.error || 'Failed to fetch customer');
      }
      
      // Fetch support tickets
      try {
        const ticketsRes = await fetch(`/api/support-tickets?customerId=${customerId}`, { credentials: 'include' });
        const ticketsData = await ticketsRes.json();
        if (ticketsData.success) {
          setTickets(ticketsData.data || []);
        }
      } catch {
        // Support tickets endpoint may not be fully implemented
        setTickets([]);
      }
      
      // Mock communications for now (would be replaced with actual API)
      setCommunications([
        { id: '1', type: 'CALL', subject: 'Follow-up call regarding booking', description: 'Discussed payment schedule options', createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), status: 'COMPLETED' },
        { id: '2', type: 'EMAIL', subject: 'Payment reminder sent', description: 'Automated payment reminder for due installment', createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), status: 'SENT' },
        { id: '3', type: 'SMS', subject: 'Site visit confirmation', description: 'Confirmed site visit for Tower A', createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), status: 'DELIVERED' },
      ]);
      
    } catch (error) {
      console.error('Error fetching customer data:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to fetch customer details',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [customerId, toast]);

  useEffect(() => {
    fetchCustomerData();
  }, [fetchCustomerData]);

  // Status helpers
  const getStatusColor = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'ACTIVE': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'VIP': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      case 'INACTIVE': return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
      case 'NEW': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'CONFIRMED': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'PENDING': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'CANCELLED': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'PAID': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'OVERDUE': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'PARTIAL': return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400';
      case 'OPEN': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'IN_PROGRESS': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'RESOLVED': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'CLOSED': return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
      default: return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
    }
  };

  const getKycStatusColor = (status: string | undefined) => {
    switch (status?.toUpperCase()) {
      case 'VERIFIED': case 'APPROVED': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'PENDING': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'REJECTED': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      default: return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority?.toUpperCase()) {
      case 'HIGH': case 'CRITICAL': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'LOW': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      default: return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
    }
  };

  // Calculate payment stats
  const totalDue = payments.reduce((sum, p) => sum + (p.dueAmount || p.amount || 0), 0);
  const totalPaid = payments.filter(p => p.status === 'PAID').reduce((sum, p) => sum + (p.paidAmount || p.amount || 0), 0);
  const outstandingBalance = totalDue - totalPaid;
  const overduePayments = payments.filter(p => p.status === 'OVERDUE' || (p.status === 'PENDING' && new Date(p.dueDate) < new Date()));

  // Filter communications
  const filteredCommunications = communicationFilter === 'all' 
    ? communications 
    : communications.filter(c => c.type === communicationFilter);

  // Handle form submissions
  const handleRecordPayment = async () => {
    if (!paymentForm.amount || !paymentForm.reference) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    toast({ title: 'Success', description: 'Payment recorded successfully' });
    setPaymentDialogOpen(false);
    setPaymentForm({ amount: '', paymentMethod: 'NEFT', reference: '', notes: '' });
    setSubmitting(false);
  };

  const handleScheduleMeeting = async () => {
    if (!meetingForm.date || !meetingForm.time) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    toast({ title: 'Success', description: 'Meeting scheduled successfully' });
    setMeetingDialogOpen(false);
    setMeetingForm({ date: '', time: '', type: 'SITE_VISIT', notes: '' });
    setSubmitting(false);
  };

  const handleAddCommunication = async () => {
    if (!communicationForm.subject) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    const newComm: Communication = {
      id: Date.now().toString(),
      type: communicationForm.type,
      subject: communicationForm.subject,
      description: communicationForm.description,
      createdAt: new Date().toISOString(),
      status: 'COMPLETED',
    };
    setCommunications([newComm, ...communications]);
    toast({ title: 'Success', description: 'Communication logged successfully' });
    setAddCommunicationDialogOpen(false);
    setCommunicationForm({ type: 'CALL', subject: '', description: '' });
    setSubmitting(false);
  };

  const handleCreateTicket = async () => {
    if (!ticketForm.subject || !ticketForm.description) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    const newTicket: SupportTicket = {
      id: Date.now().toString(),
      ticketNumber: `TKT${String(tickets.length + 1).padStart(6, '0')}`,
      subject: ticketForm.subject,
      category: ticketForm.category,
      priority: ticketForm.priority,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    };
    setTickets([newTicket, ...tickets]);
    toast({ title: 'Success', description: 'Support ticket created successfully' });
    setCreateTicketDialogOpen(false);
    setTicketForm({ category: 'QUERY', priority: 'MEDIUM', subject: '', description: '' });
    setSubmitting(false);
  };

  const handleUploadDocument = async () => {
    if (!docForm.name) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    const newDoc: Document = {
      id: Date.now().toString(),
      name: docForm.name,
      type: docForm.type,
      category: docForm.category,
      status: 'PENDING',
      uploadedAt: new Date().toISOString(),
      isVerified: false,
    };
    setDocuments([newDoc, ...documents]);
    toast({ title: 'Success', description: 'Document uploaded successfully' });
    setUploadDocDialogOpen(false);
    setDocForm({ type: 'KYC', category: 'OTHER', name: '' });
    setSubmitting(false);
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  // Error state
  if (!customer) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-center">
        <AlertCircle className="h-12 w-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Customer not found</h3>
        <p className="text-gray-500 mt-1">The customer you&apos;re looking for doesn&apos;t exist or has been removed.</p>
        {onBack && (
          <Button variant="outline" className="mt-4" onClick={onBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        )}
      </div>
    );
  }

  const customerDisplayName = customer.name || `${customer.firstName || ''} ${customer.lastName || ''}`.trim() || 'Unknown';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {onBack && (
            <Button variant="ghost" size="icon" onClick={onBack}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xl">
                {customerDisplayName.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">{customerDisplayName}</h1>
              <p className="text-gray-500">{customer.customerNumber || `Customer #${customer.id.slice(0, 8)}`}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={getStatusColor(customer.status)}>{customer.status}</Badge>
          <Badge className={getKycStatusColor(customer.kycStatus)}>KYC: {customer.kycStatus || 'PENDING'}</Badge>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Investment</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {formatCurrency(customer.totalBookingValue || totalDue)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/30">
                <DollarSign className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Paid</p>
                <p className="text-2xl font-semibold text-green-600 dark:text-green-400">
                  {formatCurrency(customer.totalPaidAmount || totalPaid)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-green-50 dark:bg-green-900/30">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">Outstanding</p>
                <p className="text-2xl font-semibold text-red-600 dark:text-red-400">
                  {formatCurrency(outstandingBalance)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/30">
                <AlertCircle className="h-5 w-5 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">Active Bookings</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {customer.activeBookings || bookings.filter(b => b.status === 'CONFIRMED' || b.status === 'PENDING').length}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-900/30">
                <Home className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Sidebar - Customer Info & Quick Actions */}
        <div className="space-y-6">
          {/* Customer Info Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Customer Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 text-sm">
                <Phone className="h-4 w-4 text-gray-400" />
                <span className="text-gray-900 dark:text-white">{customer.phone || '-'}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-gray-400" />
                <span className="text-gray-900 dark:text-white">{customer.email || '-'}</span>
              </div>
              <div className="flex items-start gap-3 text-sm">
                <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
                <span className="text-gray-900 dark:text-white">
                  {customer.address || [customer.city, customer.state, customer.pincode].filter(Boolean).join(', ') || '-'}
                </span>
              </div>
              <Separator />
              <div className="flex items-center gap-3 text-sm">
                <Building className="h-4 w-4 text-gray-400" />
                <div>
                  <span className="text-gray-500">Type: </span>
                  <span className="text-gray-900 dark:text-white">{customer.customerType || customer.type || 'Individual'}</span>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <FileText className="h-4 w-4 text-gray-400" />
                <div>
                  <span className="text-gray-500">PAN: </span>
                  <span className="text-gray-900 dark:text-white">{customer.panNumber || '-'}</span>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <CreditCard className="h-4 w-4 text-gray-400" />
                <div>
                  <span className="text-gray-500">Aadhaar: </span>
                  <span className="text-gray-900 dark:text-white">
                    {customer.aadhaarNumber ? `XXXX-XXXX-${customer.aadhaarNumber.slice(-4)}` : '-'}
                  </span>
                </div>
              </div>
              <Separator />
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="h-4 w-4 text-gray-400" />
                <div>
                  <span className="text-gray-500">Customer since: </span>
                  <span className="text-gray-900 dark:text-white">{formatDate(customer.createdAt)}</span>
                </div>
              </div>
              {customer.kycVerifiedAt && (
                <div className="flex items-center gap-3 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <div>
                    <span className="text-gray-500">KYC Verified: </span>
                    <span className="text-gray-900 dark:text-white">{formatDate(customer.kycVerifiedAt)}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button className="w-full justify-start" variant="outline" onClick={() => setPaymentDialogOpen(true)}>
                <Banknote className="h-4 w-4 mr-2" />
                Record Payment
              </Button>
              <Button className="w-full justify-start" variant="outline" onClick={() => setDemandLetterDialogOpen(true)}>
                <Send className="h-4 w-4 mr-2" />
                Send Demand Letter
              </Button>
              <Button className="w-full justify-start" variant="outline" onClick={() => setStatementDialogOpen(true)}>
                <FileText className="h-4 w-4 mr-2" />
                Generate Statement
              </Button>
              <Button className="w-full justify-start" variant="outline" onClick={() => setMeetingDialogOpen(true)}>
                <CalendarClock className="h-4 w-4 mr-2" />
                Schedule Meeting
              </Button>
            </CardContent>
          </Card>

          {/* Open Tickets Card */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Open Tickets</CardTitle>
                <Badge variant="secondary">{tickets.filter(t => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              {tickets.filter(t => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">No open tickets</p>
              ) : (
                <ScrollArea className="h-32">
                  <div className="space-y-2">
                    {tickets.filter(t => t.status === 'OPEN' || t.status === 'IN_PROGRESS').slice(0, 3).map(ticket => (
                      <div key={ticket.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-50 dark:bg-gray-800">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{ticket.subject}</p>
                          <p className="text-xs text-gray-500">{ticket.ticketNumber}</p>
                        </div>
                        <Badge className={getPriorityColor(ticket.priority)} variant="outline">{ticket.priority}</Badge>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Main Content Area - Tabs */}
        <div className="lg:col-span-3">
          <Tabs defaultValue="bookings" className="space-y-4">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="bookings">Bookings</TabsTrigger>
              <TabsTrigger value="payments">Payments</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
              <TabsTrigger value="communications">Communications</TabsTrigger>
              <TabsTrigger value="tickets">Tickets</TabsTrigger>
            </TabsList>

            {/* Bookings Tab */}
            <TabsContent value="bookings" className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle>Property Bookings</CardTitle>
                    <Badge variant="secondary">{bookings.length} booking(s)</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {bookings.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Home className="h-12 w-12 mx-auto text-gray-400 mb-2" />
                      <p>No bookings found for this customer</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {bookings.map((booking) => (
                        <Card key={booking.id} className="overflow-hidden">
                          <div className="flex flex-col md:flex-row">
                            <div className="flex-1 p-4">
                              <div className="flex items-start justify-between mb-3">
                                <div>
                                  <h4 className="font-medium text-gray-900 dark:text-white">
                                    {booking.property?.configuration || 'Property'} - {booking.property?.unitNumber || 'Unit'}
                                  </h4>
                                  <p className="text-sm text-gray-500">
                                    {booking.property?.project?.name || booking.project?.name || 'Project'} • {booking.property?.area || 0} sq.ft
                                  </p>
                                </div>
                                <Badge className={getStatusColor(booking.status)}>{booking.status}</Badge>
                              </div>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                <div>
                                  <p className="text-gray-500">Booking Number</p>
                                  <p className="font-medium text-gray-900 dark:text-white">{booking.bookingNumber}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500">Booking Date</p>
                                  <p className="font-medium text-gray-900 dark:text-white">{formatDate(booking.bookingDate)}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500">Total Amount</p>
                                  <p className="font-medium text-gray-900 dark:text-white">{formatCurrency(booking.grandTotal || booking.totalAmount)}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500">Paid Amount</p>
                                  <p className="font-medium text-green-600">{formatCurrency(booking.paidAmount)}</p>
                                </div>
                              </div>
                              <div className="mt-4">
                                <div className="flex items-center justify-between text-sm mb-1">
                                  <span className="text-gray-500">Payment Progress</span>
                                  <span className="font-medium text-gray-900 dark:text-white">
                                    {booking.paymentProgress?.toFixed(1) || 0}%
                                  </span>
                                </div>
                                <Progress value={booking.paymentProgress || 0} className="h-2" />
                              </div>
                            </div>
                            <div className="flex md:flex-col gap-2 p-4 bg-gray-50 dark:bg-gray-800 border-t md:border-t-0 md:border-l border-gray-200 dark:border-gray-700">
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="flex-1 md:flex-none"
                                onClick={() => onViewBooking?.(booking.id)}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                View Details
                              </Button>
                              <Button variant="outline" size="sm" className="flex-1 md:flex-none">
                                <FileText className="h-4 w-4 mr-1" />
                                Agreement
                              </Button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Payments Tab */}
            <TabsContent value="payments" className="space-y-4">
              {/* Payment Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/30">
                        <Receipt className="h-6 w-6 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Total Due</p>
                        <p className="text-xl font-semibold text-gray-900 dark:text-white">{formatCurrency(totalDue)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-green-50 dark:bg-green-900/30">
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Total Paid</p>
                        <p className="text-xl font-semibold text-green-600">{formatCurrency(totalPaid)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/30">
                        <AlertTriangle className="h-6 w-6 text-red-600" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Outstanding</p>
                        <p className="text-xl font-semibold text-red-600">{formatCurrency(outstandingBalance)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Payment Schedule */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle>Payment Schedule</CardTitle>
                    <Button onClick={() => setPaymentDialogOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Record Payment
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {payments.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Receipt className="h-12 w-12 mx-auto text-gray-400 mb-2" />
                      <p>No payment schedule found</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Payment #</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Due Date</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Paid</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {payments.map((payment) => {
                          const isOverdue = payment.status === 'OVERDUE' || (payment.status === 'PENDING' && new Date(payment.dueDate) < new Date());
                          return (
                            <TableRow key={payment.id} className={isOverdue ? 'bg-red-50 dark:bg-red-900/10' : ''}>
                              <TableCell className="font-medium">{payment.paymentNumber}</TableCell>
                              <TableCell>
                                <Badge variant="outline">{payment.paymentType}</Badge>
                                {payment.installmentNumber && <span className="ml-1 text-gray-500">#{payment.installmentNumber}</span>}
                              </TableCell>
                              <TableCell>
                                <span className={isOverdue ? 'text-red-600 font-medium' : ''}>
                                  {formatDate(payment.dueDate)}
                                  {isOverdue && <AlertTriangle className="inline h-4 w-4 ml-1" />}
                                </span>
                              </TableCell>
                              <TableCell>{formatCurrency(payment.dueAmount || payment.amount)}</TableCell>
                              <TableCell className="text-green-600">{formatCurrency(payment.paidAmount)}</TableCell>
                              <TableCell>
                                <Badge className={getStatusColor(payment.status)}>{payment.status}</Badge>
                              </TableCell>
                              <TableCell>
                                <Button variant="ghost" size="sm">
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Documents Tab */}
            <TabsContent value="documents" className="space-y-4">
              {/* KYC Documents */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <FileCheck className="h-5 w-5" />
                      KYC Documents
                    </CardTitle>
                    <Button size="sm" onClick={() => { setDocForm({ type: 'KYC', category: 'OTHER', name: '' }); setUploadDocDialogOpen(true); }}>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {['PAN Card', 'Aadhaar Card', 'Address Proof'].map((docType) => {
                      const doc = documents.find(d => d.category === docType.toUpperCase().replace(' ', '_') || d.name?.includes(docType.split(' ')[0]));
                      return (
                        <Card key={docType} className="p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-gray-900 dark:text-white">{docType}</span>
                            {doc ? (
                              doc.isVerified ? (
                                <Badge className="bg-green-100 text-green-700">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Verified
                                </Badge>
                              ) : (
                                <Badge className="bg-yellow-100 text-yellow-700">
                                  <Clock className="h-3 w-3 mr-1" />
                                  Pending
                                </Badge>
                              )
                            ) : (
                              <Badge variant="outline" className="text-gray-500">Not Uploaded</Badge>
                            )}
                          </div>
                          {doc && (
                            <div className="flex gap-2 mt-2">
                              <Button variant="outline" size="sm" className="flex-1">
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Button>
                              <Button variant="outline" size="sm" className="flex-1">
                                <Download className="h-3 w-3 mr-1" />
                                Download
                              </Button>
                            </div>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* All Documents */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      All Documents
                    </CardTitle>
                    <Button size="sm" onClick={() => setUploadDocDialogOpen(true)}>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Document
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {documents.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <FileText className="h-12 w-12 mx-auto text-gray-400 mb-2" />
                      <p>No documents uploaded</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Document Name</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead>Uploaded</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {documents.map((doc) => (
                          <TableRow key={doc.id}>
                            <TableCell className="font-medium">{doc.name}</TableCell>
                            <TableCell><Badge variant="outline">{doc.type}</Badge></TableCell>
                            <TableCell>{doc.category || '-'}</TableCell>
                            <TableCell>{formatDate(doc.uploadedAt)}</TableCell>
                            <TableCell>
                              {doc.isVerified ? (
                                <Badge className="bg-green-100 text-green-700">Verified</Badge>
                              ) : (
                                <Badge className="bg-yellow-100 text-yellow-700">Pending</Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button variant="ghost" size="icon">
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon">
                                  <Download className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Communications Tab */}
            <TabsContent value="communications" className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <MessageSquare className="h-5 w-5" />
                      Communication Log
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Select value={communicationFilter} onValueChange={setCommunicationFilter}>
                        <SelectTrigger className="w-32">
                          <SelectValue placeholder="Filter" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All</SelectItem>
                          <SelectItem value="CALL">Calls</SelectItem>
                          <SelectItem value="EMAIL">Emails</SelectItem>
                          <SelectItem value="SMS">SMS</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button size="sm" onClick={() => setAddCommunicationDialogOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Log
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {filteredCommunications.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <MessageSquare className="h-12 w-12 mx-auto text-gray-400 mb-2" />
                      <p>No communications logged</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredCommunications.map((comm) => (
                        <div key={comm.id} className="flex items-start gap-4 p-4 rounded-lg bg-gray-50 dark:bg-gray-800">
                          <div className={cn(
                            "p-2 rounded-lg",
                            comm.type === 'CALL' && "bg-green-100 dark:bg-green-900/30",
                            comm.type === 'EMAIL' && "bg-blue-100 dark:bg-blue-900/30",
                            comm.type === 'SMS' && "bg-purple-100 dark:bg-purple-900/30",
                            comm.type === 'WHATSAPP' && "bg-emerald-100 dark:bg-emerald-900/30",
                          )}>
                            {comm.type === 'CALL' && <PhoneCall className="h-4 w-4 text-green-600" />}
                            {comm.type === 'EMAIL' && <MailIcon className="h-4 w-4 text-blue-600" />}
                            {comm.type === 'SMS' && <MessageCircle className="h-4 w-4 text-purple-600" />}
                            {comm.type === 'WHATSAPP' && <MessageCircle className="h-4 w-4 text-emerald-600" />}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <h4 className="font-medium text-gray-900 dark:text-white">{comm.subject}</h4>
                              <span className="text-xs text-gray-500">{formatDateTime(comm.createdAt)}</span>
                            </div>
                            {comm.description && (
                              <p className="text-sm text-gray-600 dark:text-gray-300">{comm.description}</p>
                            )}
                            {comm.status && (
                              <Badge variant="outline" className="mt-2">{comm.status}</Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Support Tickets Tab */}
            <TabsContent value="tickets" className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Ticket className="h-5 w-5" />
                      Support Tickets
                    </CardTitle>
                    <Button size="sm" onClick={() => setCreateTicketDialogOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Ticket
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {tickets.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Ticket className="h-12 w-12 mx-auto text-gray-400 mb-2" />
                      <p>No support tickets</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Ticket #</TableHead>
                          <TableHead>Subject</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead>Priority</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {tickets.map((ticket) => (
                          <TableRow key={ticket.id}>
                            <TableCell className="font-medium">{ticket.ticketNumber}</TableCell>
                            <TableCell>{ticket.subject}</TableCell>
                            <TableCell><Badge variant="outline">{ticket.category}</Badge></TableCell>
                            <TableCell>
                              <Badge className={getPriorityColor(ticket.priority)}>{ticket.priority}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge className={getStatusColor(ticket.status)}>{ticket.status}</Badge>
                            </TableCell>
                            <TableCell>{formatDate(ticket.createdAt)}</TableCell>
                            <TableCell>
                              <Button variant="ghost" size="sm">
                                <Eye className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Dialogs */}

      {/* Record Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>Record a new payment for this customer</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Amount *</Label>
              <Input type="number" placeholder="Enter amount" value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Payment Method *</Label>
              <Select value={paymentForm.paymentMethod} onValueChange={(v) => setPaymentForm({ ...paymentForm, paymentMethod: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NEFT">NEFT</SelectItem>
                  <SelectItem value="RTGS">RTGS</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="CHEQUE">Cheque</SelectItem>
                  <SelectItem value="CASH">Cash</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Transaction Reference *</Label>
              <Input placeholder="Enter reference number" value={paymentForm.reference} onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea placeholder="Additional notes..." value={paymentForm.notes} onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPaymentDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleRecordPayment} disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Record Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Demand Letter Dialog */}
      <Dialog open={demandLetterDialogOpen} onOpenChange={setDemandLetterDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Demand Letter</DialogTitle>
            <DialogDescription>Generate and send a demand letter for pending payments</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
              <div className="flex items-center gap-2 text-yellow-700 dark:text-yellow-400">
                <AlertCircle className="h-5 w-5" />
                <span className="font-medium">Outstanding Balance: {formatCurrency(outstandingBalance)}</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Send Via</Label>
              <Select defaultValue="email">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="sms">SMS</SelectItem>
                  <SelectItem value="both">Both Email & SMS</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Additional Notes</Label>
              <Textarea placeholder="Any additional message to include..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDemandLetterDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => { toast({ title: 'Success', description: 'Demand letter sent successfully' }); setDemandLetterDialogOpen(false); }}>
              <Send className="h-4 w-4 mr-2" />
              Send Letter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Generate Statement Dialog */}
      <Dialog open={statementDialogOpen} onOpenChange={setStatementDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate Account Statement</DialogTitle>
            <DialogDescription>Generate a detailed account statement for this customer</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>From Date</Label>
                <Input type="date" />
              </div>
              <div className="space-y-2">
                <Label>To Date</Label>
                <Input type="date" defaultValue={new Date().toISOString().split('T')[0]} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Include</Label>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className="cursor-pointer hover:bg-gray-100">Bookings</Badge>
                <Badge variant="outline" className="cursor-pointer hover:bg-gray-100">Payments</Badge>
                <Badge variant="outline" className="cursor-pointer hover:bg-gray-100">Receipts</Badge>
                <Badge variant="outline" className="cursor-pointer hover:bg-gray-100">Interest</Badge>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Format</Label>
              <Select defaultValue="pdf">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="excel">Excel</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatementDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => { toast({ title: 'Success', description: 'Statement generated successfully' }); setStatementDialogOpen(false); }}>
              <Download className="h-4 w-4 mr-2" />
              Generate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Schedule Meeting Dialog */}
      <Dialog open={meetingDialogOpen} onOpenChange={setMeetingDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Meeting</DialogTitle>
            <DialogDescription>Schedule a meeting or site visit with the customer</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date *</Label>
                <Input type="date" value={meetingForm.date} onChange={(e) => setMeetingForm({ ...meetingForm, date: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Time *</Label>
                <Input type="time" value={meetingForm.time} onChange={(e) => setMeetingForm({ ...meetingForm, time: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Meeting Type</Label>
              <Select value={meetingForm.type} onValueChange={(v) => setMeetingForm({ ...meetingForm, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SITE_VISIT">Site Visit</SelectItem>
                  <SelectItem value="OFFICE_MEETING">Office Meeting</SelectItem>
                  <SelectItem value="VIDEO_CALL">Video Call</SelectItem>
                  <SelectItem value="PHONE_CALL">Phone Call</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea placeholder="Meeting agenda or notes..." value={meetingForm.notes} onChange={(e) => setMeetingForm({ ...meetingForm, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMeetingDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleScheduleMeeting} disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload Document Dialog */}
      <Dialog open={uploadDocDialogOpen} onOpenChange={setUploadDocDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Document</DialogTitle>
            <DialogDescription>Upload a new document for this customer</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Document Name *</Label>
              <Input placeholder="Enter document name" value={docForm.name} onChange={(e) => setDocForm({ ...docForm, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={docForm.type} onValueChange={(v) => setDocForm({ ...docForm, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="KYC">KYC Document</SelectItem>
                    <SelectItem value="AGREEMENT">Agreement</SelectItem>
                    <SelectItem value="RECEIPT">Receipt</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={docForm.category} onValueChange={(v) => setDocForm({ ...docForm, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PAN_CARD">PAN Card</SelectItem>
                    <SelectItem value="AADHAAR_CARD">Aadhaar Card</SelectItem>
                    <SelectItem value="PASSPORT">Passport</SelectItem>
                    <SelectItem value="ADDRESS_PROOF">Address Proof</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>File</Label>
              <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-gray-400 cursor-pointer">
                <UploadCloud className="h-10 w-10 mx-auto text-gray-400 mb-2" />
                <p className="text-sm text-gray-500">Click to upload or drag and drop</p>
                <p className="text-xs text-gray-400">PDF, JPG, PNG up to 10MB</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadDocDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleUploadDocument} disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Upload
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Communication Dialog */}
      <Dialog open={addCommunicationDialogOpen} onOpenChange={setAddCommunicationDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Communication</DialogTitle>
            <DialogDescription>Add a new communication log entry</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Communication Type</Label>
              <Select value={communicationForm.type} onValueChange={(v) => setCommunicationForm({ ...communicationForm, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CALL">Phone Call</SelectItem>
                  <SelectItem value="EMAIL">Email</SelectItem>
                  <SelectItem value="SMS">SMS</SelectItem>
                  <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
                  <SelectItem value="MEETING">Meeting</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Subject *</Label>
              <Input placeholder="Enter subject" value={communicationForm.subject} onChange={(e) => setCommunicationForm({ ...communicationForm, subject: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea placeholder="Communication details..." value={communicationForm.description} onChange={(e) => setCommunicationForm({ ...communicationForm, description: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddCommunicationDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAddCommunication} disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Ticket Dialog */}
      <Dialog open={createTicketDialogOpen} onOpenChange={setCreateTicketDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Support Ticket</DialogTitle>
            <DialogDescription>Open a new support ticket for this customer</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={ticketForm.category} onValueChange={(v) => setTicketForm({ ...ticketForm, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="QUERY">Query</SelectItem>
                    <SelectItem value="COMPLAINT">Complaint</SelectItem>
                    <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                    <SelectItem value="WARRANTY">Warranty</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={ticketForm.priority} onValueChange={(v) => setTicketForm({ ...ticketForm, priority: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="CRITICAL">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Subject *</Label>
              <Input placeholder="Enter ticket subject" value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Description *</Label>
              <Textarea placeholder="Describe the issue in detail..." value={ticketForm.description} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateTicketDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateTicket} disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Ticket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
