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
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Home, Building2, DollarSign, FileText, Calendar, Download, Upload,
  CreditCard, Wallet, Clock, CheckCircle, AlertCircle, Eye, MessageSquare,
  Phone, Mail, MapPin, Bell, Settings, User, ChevronRight, TrendingUp,
  FileCheck, AlertTriangle, HelpCircle, Send, ExternalLink, Image, Loader2
} from 'lucide-react';
import { useCustomers, useCustomerBookings, useCustomerPayments, useSupportTickets } from '@/hooks/use-erp-api';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Format currency
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

// Format date
const formatDate = (date: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

// Mock customer data
const mockCustomer = {
  id: 'CUS001',
  name: 'Rahul Sharma',
  email: 'rahul.sharma@email.com',
  phone: '+91 98765 43210',
  address: 'A-42, Sector 15, Noida, UP - 201301',
  kycStatus: 'VERIFIED',
  totalBookings: 2,
  totalInvestment: 18500000,
  pendingPayments: 3,
};

// Mock bookings
const mockBookings = [
  {
    id: 'BKG-2024-0256',
    project: 'Prestige Lakeside',
    unit: 'A-1204',
    type: '3 BHK',
    area: 1650,
    amount: 12500000,
    paid: 6250000,
    status: 'ACTIVE',
    bookingDate: '2024-01-15',
    possessionDate: '2026-06-30',
    progress: 45,
  },
  {
    id: 'BKG-2024-0189',
    project: 'Brigade Gateway',
    unit: 'B-803',
    type: '2 BHK',
    area: 1200,
    amount: 6000000,
    paid: 2400000,
    status: 'ACTIVE',
    bookingDate: '2024-02-20',
    possessionDate: '2025-12-31',
    progress: 68,
  },
];

// Mock payments
const mockPayments = [
  { id: 'PAY-001', booking: 'BKG-2024-0256', type: 'Installment', amount: 1250000, dueDate: '2024-04-15', status: 'PENDING' },
  { id: 'PAY-002', booking: 'BKG-2024-0256', type: 'Installment', amount: 1250000, dueDate: '2024-05-15', status: 'UPCOMING' },
  { id: 'PAY-003', booking: 'BKG-2024-0189', type: 'Installment', amount: 600000, dueDate: '2024-04-20', status: 'PENDING' },
  { id: 'PAY-004', booking: 'BKG-2024-0256', type: 'Booking Amount', amount: 500000, paidDate: '2024-01-15', status: 'PAID' },
  { id: 'PAY-005', booking: 'BKG-2024-0256', type: 'Installment', amount: 1250000, paidDate: '2024-02-15', status: 'PAID' },
];

// Mock documents
const mockDocuments = [
  { id: 'DOC-001', name: 'Booking Agreement', type: 'PDF', size: '2.4 MB', date: '2024-01-15', category: 'Agreement' },
  { id: 'DOC-002', name: 'Payment Receipt #001', type: 'PDF', size: '156 KB', date: '2024-01-15', category: 'Receipt' },
  { id: 'DOC-003', name: 'Payment Receipt #002', type: 'PDF', size: '158 KB', date: '2024-02-15', category: 'Receipt' },
  { id: 'DOC-004', name: 'KYC Documents', type: 'PDF', size: '3.2 MB', date: '2024-01-10', category: 'KYC' },
  { id: 'DOC-005', name: 'Floor Plan', type: 'PDF', size: '1.8 MB', date: '2024-01-20', category: 'Property' },
];

// Mock support tickets
const mockTickets = [
  { id: 'TKT-001', subject: 'Payment receipt not received', status: 'OPEN', priority: 'HIGH', date: '2024-03-10', replies: 2 },
  { id: 'TKT-002', subject: 'Construction update request', status: 'RESOLVED', priority: 'MEDIUM', date: '2024-02-28', replies: 4 },
];

// Mock construction updates
const mockConstructionUpdates = [
  { project: 'Prestige Lakeside', phase: 'Foundation', progress: 100, status: 'Completed', update: 'Foundation work completed' },
  { project: 'Prestige Lakeside', phase: 'Structure', progress: 45, status: 'In Progress', update: '3rd floor slab casting in progress' },
  { project: 'Brigade Gateway', phase: 'Structure', progress: 68, status: 'In Progress', update: '8th floor construction ongoing' },
  { project: 'Brigade Gateway', phase: 'Plumbing', progress: 25, status: 'In Progress', update: 'Internal plumbing started' },
];

interface CustomerPortalProps {
  customerId?: string;
}

export function CustomerPortal({ customerId }: CustomerPortalProps) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedBooking, setSelectedBooking] = useState<typeof mockBookings[0] | null>(null);
  const [bookingDetailOpen, setBookingDetailOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [supportDialogOpen, setSupportDialogOpen] = useState(false);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from APIs
  const { data: customersData, isLoading: customersLoading } = useCustomers({ limit: 1 });
  const { data: bookingsData, isLoading: bookingsLoading } = useCustomerBookings(customerId || '');
  const { data: paymentsData, isLoading: paymentsLoading } = useCustomerPayments(customerId || '');
  const { data: ticketsData, isLoading: ticketsLoading } = useSupportTickets({ customerId, limit: 10 });

  const isLoading = customersLoading || bookingsLoading || paymentsLoading || ticketsLoading;

  // Enable real data when APIs have loaded
  useEffect(() => {
    if (customersData || bookingsData || paymentsData || ticketsData) {
      setUseRealData(true);
    }
  }, [customersData, bookingsData, paymentsData, ticketsData]);

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID': return 'status-completed';
      case 'PENDING': return 'status-pending';
      case 'UPCOMING': return 'status-in-progress';
      case 'OVERDUE': return 'status-blocked';
      case 'ACTIVE': return 'status-completed';
      case 'CANCELLED': return 'status-lost';
      case 'OPEN': return 'status-pending';
      case 'RESOLVED': return 'status-completed';
      case 'CLOSED': return 'status-in-progress';
      default: return 'status-pending';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'text-red-600 bg-red-50';
      case 'MEDIUM': return 'text-amber-600 bg-amber-50';
      case 'LOW': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="space-y-6">
      {/* Customer Header Card */}
      <Card className="bg-gradient-to-r from-gray-900 to-gray-800 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 border-2 border-white/20">
                <AvatarFallback className="bg-white/20 text-white text-xl">
                  {mockCustomer.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{mockCustomer.name}</h2>
                <div className="flex flex-wrap items-center gap-3 text-sm text-gray-300">
                  <span className="flex items-center gap-1">
                    <Mail className="h-3 w-3" /> {mockCustomer.email}
                  </span>
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" /> {mockCustomer.phone}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                <CheckCircle className="h-3 w-3 mr-1" /> KYC Verified
              </Badge>
              <Button variant="outline" size="sm" className="text-white border-white/20 hover:bg-white/10">
                <Settings className="h-4 w-4 mr-2" /> Settings
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Bookings</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockCustomer.totalBookings}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20">
                <Building2 className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Investment</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(mockCustomer.totalInvestment)}</p>
              </div>
              <div className="p-3 rounded-xl bg-green-50 dark:bg-green-900/20">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Amount Paid</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(8650000)}</p>
              </div>
              <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-900/20">
                <Wallet className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending Payments</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockCustomer.pendingPayments}</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20">
                <Clock className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="bookings">My Bookings</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="support">Support</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="outline" className="justify-start h-auto py-4" onClick={() => setPaymentDialogOpen(true)}>
                    <CreditCard className="h-5 w-5 mr-3 text-green-600" />
                    <div className="text-left">
                      <p className="font-medium">Make Payment</p>
                      <p className="text-xs text-gray-500">Pay your dues online</p>
                    </div>
                  </Button>
                  <Button variant="outline" className="justify-start h-auto py-4" onClick={() => setSupportDialogOpen(true)}>
                    <MessageSquare className="h-5 w-5 mr-3 text-blue-600" />
                    <div className="text-left">
                      <p className="font-medium">Get Support</p>
                      <p className="text-xs text-gray-500">Raise a ticket</p>
                    </div>
                  </Button>
                  <Button variant="outline" className="justify-start h-auto py-4">
                    <FileText className="h-5 w-5 mr-3 text-purple-600" />
                    <div className="text-left">
                      <p className="font-medium">Documents</p>
                      <p className="text-xs text-gray-500">View agreements</p>
                    </div>
                  </Button>
                  <Button variant="outline" className="justify-start h-auto py-4">
                    <Calendar className="h-5 w-5 mr-3 text-amber-600" />
                    <div className="text-left">
                      <p className="font-medium">Schedule Visit</p>
                      <p className="text-xs text-gray-500">Book site visit</p>
                    </div>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Payment Dues */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Upcoming Payments</CardTitle>
                <Badge variant="destructive">{mockPayments.filter(p => p.status === 'PENDING').length} Due</Badge>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {mockPayments.filter(p => p.status === 'PENDING' || p.status === 'UPCOMING').slice(0, 3).map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{payment.type}</p>
                        <p className="text-xs text-gray-500">Due: {formatDate(payment.dueDate)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900 dark:text-white">{formatCurrency(payment.amount)}</p>
                        <Badge className={getStatusColor(payment.status)}>{payment.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
                <Button variant="link" className="w-full mt-3" onClick={() => setActiveTab('payments')}>
                  View All Payments <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </CardContent>
            </Card>

            {/* Construction Updates */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Construction Progress</CardTitle>
                <CardDescription>Latest updates on your properties</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockConstructionUpdates.map((update, idx) => (
                    <div key={idx} className="flex items-start gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                        <Building2 className="h-5 w-5 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <p className="font-medium text-gray-900 dark:text-white">{update.project}</p>
                          <Badge className={getStatusColor(update.status)}>{update.status}</Badge>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{update.phase} Phase - {update.update}</p>
                        <div className="flex items-center gap-3">
                          <Progress value={update.progress} className="flex-1" />
                          <span className="text-sm font-medium text-gray-900 dark:text-white">{update.progress}%</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Bookings Tab */}
        <TabsContent value="bookings" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {mockBookings.map((booking) => (
              <Card key={booking.id} className="card-hover">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{booking.project}</CardTitle>
                      <CardDescription>Unit {booking.unit} • {booking.type}</CardDescription>
                    </div>
                    <Badge className={getStatusColor(booking.status)}>{booking.status}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Area</p>
                      <p className="font-medium text-gray-900 dark:text-white">{booking.area} sq.ft</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Total Amount</p>
                      <p className="font-medium text-gray-900 dark:text-white">{formatCurrency(booking.amount)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Amount Paid</p>
                      <p className="font-medium text-green-600">{formatCurrency(booking.paid)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Possession Date</p>
                      <p className="font-medium text-gray-900 dark:text-white">{formatDate(booking.possessionDate)}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Payment Progress</span>
                      <span className="font-medium text-gray-900 dark:text-white">{Math.round(booking.paid / booking.amount * 100)}%</span>
                    </div>
                    <Progress value={booking.paid / booking.amount * 100} />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => { setSelectedBooking(booking); setBookingDetailOpen(true); }}>
                      <Eye className="h-4 w-4 mr-1" /> View Details
                    </Button>
                    <Button size="sm" className="flex-1" onClick={() => setPaymentDialogOpen(true)}>
                      <CreditCard className="h-4 w-4 mr-1" /> Pay Now
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Payment Schedule</CardTitle>
              <CardDescription>Track all your payment dues and history</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>ID</TableHead>
                    <TableHead>Booking</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockPayments.map((payment) => (
                    <TableRow key={payment.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{payment.id}</TableCell>
                      <TableCell>{payment.booking}</TableCell>
                      <TableCell>{payment.type}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(payment.amount)}</TableCell>
                      <TableCell>{formatDate(payment.dueDate || payment.paidDate || '')}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(payment.status)}>{payment.status}</Badge>
                      </TableCell>
                      <TableCell>
                        {payment.status === 'PENDING' ? (
                          <Button size="sm" onClick={() => setPaymentDialogOpen(true)}>Pay Now</Button>
                        ) : payment.status === 'PAID' ? (
                          <Button variant="outline" size="sm">
                            <Download className="h-4 w-4 mr-1" /> Receipt
                          </Button>
                        ) : (
                          <Button variant="outline" size="sm" disabled>Scheduled</Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>My Documents</CardTitle>
                <CardDescription>Access your agreements, receipts, and other documents</CardDescription>
              </div>
              <Button variant="outline" size="sm">
                <Upload className="h-4 w-4 mr-2" /> Upload Document
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Document Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockDocuments.map((doc) => (
                    <TableRow key={doc.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20">
                            <FileText className="h-4 w-4 text-red-600" />
                          </div>
                          <span className="font-medium text-gray-900 dark:text-white">{doc.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{doc.category}</Badge>
                      </TableCell>
                      <TableCell className="text-gray-600">{doc.type}</TableCell>
                      <TableCell className="text-gray-600">{doc.size}</TableCell>
                      <TableCell className="text-gray-600">{formatDate(doc.date)}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4 mr-1" /> Download
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Support Tab */}
        <TabsContent value="support" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Support Tickets</CardTitle>
                <CardDescription>Track your queries and support requests</CardDescription>
              </div>
              <Button onClick={() => setSupportDialogOpen(true)}>
                <MessageSquare className="h-4 w-4 mr-2" /> New Ticket
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Ticket ID</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockTickets.map((ticket) => (
                    <TableRow key={ticket.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{ticket.id}</TableCell>
                      <TableCell>{ticket.subject}</TableCell>
                      <TableCell>
                        <Badge className={getPriorityColor(ticket.priority)}>{ticket.priority}</Badge>
                      </TableCell>
                      <TableCell>{formatDate(ticket.date)}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(ticket.status)}>{ticket.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4 mr-1" /> View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Make Payment</DialogTitle>
            <DialogDescription>Choose your payment method</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Amount Due: {formatCurrency(1250000)}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" className="h-auto py-4 flex-col">
                <CreditCard className="h-6 w-6 mb-2 text-blue-600" />
                <span className="text-sm">Credit/Debit Card</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex-col">
                <Wallet className="h-6 w-6 mb-2 text-green-600" />
                <span className="text-sm">UPI / Wallet</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex-col">
                <Building2 className="h-6 w-6 mb-2 text-purple-600" />
                <span className="text-sm">Net Banking</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex-col">
                <FileText className="h-6 w-6 mb-2 text-amber-600" />
                <span className="text-sm">Cheque/DD</span>
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPaymentDialogOpen(false)}>Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Support Dialog */}
      <Dialog open={supportDialogOpen} onOpenChange={setSupportDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Raise Support Ticket</DialogTitle>
            <DialogDescription>Describe your issue and we'll get back to you</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <select className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800">
                <option>Payment Related</option>
                <option>Booking Query</option>
                <option>Document Request</option>
                <option>Construction Update</option>
                <option>Other</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Related Booking</Label>
              <select className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800">
                <option>BKG-2024-0256 - Prestige Lakeside</option>
                <option>BKG-2024-0189 - Brigade Gateway</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Subject</Label>
              <Input placeholder="Brief description of your issue" />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea placeholder="Provide detailed information..." rows={4} />
            </div>
            <div className="space-y-2">
              <Label>Attachments (Optional)</Label>
              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center">
                <Upload className="h-6 w-6 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Click to upload or drag and drop</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSupportDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setSupportDialogOpen(false)}>
              <Send className="h-4 w-4 mr-2" /> Submit Ticket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Booking Detail Dialog */}
      <Dialog open={bookingDetailOpen} onOpenChange={setBookingDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Booking Details</DialogTitle>
            <DialogDescription>{selectedBooking?.id}</DialogDescription>
          </DialogHeader>
          {selectedBooking && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Project</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedBooking.project}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Unit</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedBooking.unit}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Configuration</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedBooking.type}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Area</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedBooking.area} sq.ft</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg text-center">
                  <p className="text-sm text-green-600 mb-1">Total Amount</p>
                  <p className="text-xl font-bold text-green-700 dark:text-green-400">{formatCurrency(selectedBooking.amount)}</p>
                </div>
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-center">
                  <p className="text-sm text-blue-600 mb-1">Amount Paid</p>
                  <p className="text-xl font-bold text-blue-700 dark:text-blue-400">{formatCurrency(selectedBooking.paid)}</p>
                </div>
                <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg text-center">
                  <p className="text-sm text-amber-600 mb-1">Balance</p>
                  <p className="text-xl font-bold text-amber-700 dark:text-amber-400">{formatCurrency(selectedBooking.amount - selectedBooking.paid)}</p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setBookingDetailOpen(false)}>Close</Button>
            <Button onClick={() => { setBookingDetailOpen(false); setPaymentDialogOpen(true); }}>
              <CreditCard className="h-4 w-4 mr-2" /> Make Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default CustomerPortal;
