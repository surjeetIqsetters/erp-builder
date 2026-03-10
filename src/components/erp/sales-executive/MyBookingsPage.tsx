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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Home, Phone, Mail, Building2, Search, Plus, Eye, Edit,
  DollarSign, Calendar, FileText, CheckCircle, Clock,
  AlertTriangle, RefreshCw, MoreHorizontal, Download, Filter,
  TrendingUp, User, CreditCard, Receipt, FileCheck,
  Calculator, Percent, IndianRupee, MapPin, Layers
} from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

// Types
interface Booking {
  id: string;
  bookingNumber: string;
  customerId: string;
  customer?: {
    id: string;
    name: string;
    phone: string;
    email?: string;
  };
  propertyId: string;
  property?: {
    id: string;
    unitNumber: string;
    configuration: string;
    area: number;
    floorNumber: number;
    tower?: { name: string };
  };
  projectId: string;
  project?: {
    id: string;
    name: string;
    code: string;
  };
  baseAmount: number;
  plcAmount: number;
  otherCharges: number;
  gstAmount: number;
  totalAmount: number;
  discountAmount: number;
  netAmount: number;
  bookingAmount: number;
  paymentPlanType: string;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'REFUNDED';
  bookingDate: Date;
  notes?: string;
  agreementNumber?: string;
  agreementDate?: Date;
  expectedPossessionDate?: Date;
  createdAt: Date;
  updatedAt: Date;
  payments?: Payment[];
  _count?: { payments: number };
}

interface Payment {
  id: string;
  paymentNumber: string;
  bookingId: string;
  paymentType: string;
  installmentNumber?: number;
  dueAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  dueDate: Date;
  paidDate?: Date;
  status: 'PENDING' | 'PAID' | 'OVERDUE' | 'PARTIAL';
  paymentMethod?: string;
}

interface Property {
  id: string;
  unitNumber: string;
  configuration: string;
  area: number;
  floorNumber: number;
  currentPrice: number;
  status: string;
  tower?: { id: string; name: string };
  project?: { id: string; name: string };
}

interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
}

interface Document {
  id: string;
  name: string;
  type: string;
  status: 'PENDING' | 'SUBMITTED' | 'VERIFIED' | 'REJECTED';
  required: boolean;
}

// Constants
const BOOKING_STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  CONFIRMED: 'bg-green-100 text-green-700 border-green-200',
  CANCELLED: 'bg-red-100 text-red-700 border-red-200',
  REFUNDED: 'bg-gray-100 text-gray-700 border-gray-200',
};

const PAYMENT_STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  PAID: 'bg-green-100 text-green-700 border-green-200',
  OVERDUE: 'bg-red-100 text-red-700 border-red-200',
  PARTIAL: 'bg-blue-100 text-blue-700 border-blue-200',
};

const PAYMENT_PLAN_TYPES = [
  { value: 'FULL', label: 'Full Payment' },
  { value: 'CONSTRUCTION_LINKED', label: 'Construction Linked' },
  { value: 'TIME_LINKED', label: 'Time Linked' },
  { value: 'CUSTOM', label: 'Custom Plan' },
];

const DOCUMENT_CHECKLIST: Document[] = [
  { id: '1', name: 'PAN Card', type: 'PAN', status: 'PENDING', required: true },
  { id: '2', name: 'Aadhaar Card', type: 'AADHAAR', status: 'PENDING', required: true },
  { id: '3', name: 'Passport Size Photo', type: 'PHOTO', status: 'PENDING', required: true },
  { id: '4', name: 'Address Proof', type: 'ADDRESS_PROOF', status: 'PENDING', required: true },
  { id: '5', name: 'Income Proof', type: 'INCOME_PROOF', status: 'PENDING', required: false },
  { id: '6', name: 'Bank Statement (6 months)', type: 'BANK_STATEMENT', status: 'PENDING', required: false },
];

// Helper functions
const formatCurrency = (amount: number | undefined) => {
  if (!amount) return '-';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (date: Date | string | undefined) => {
  if (!date) return '-';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

export function MyBookingsPage() {
  // State
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [bookingPayments, setBookingPayments] = useState<Payment[]>([]);
  const [bookingDocuments, setBookingDocuments] = useState<Document[]>(DOCUMENT_CHECKLIST);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Form data
  const [properties, setProperties] = useState<Property[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');

  // Dialogs
  const [createBookingOpen, setCreateBookingOpen] = useState(false);
  const [bookingDetailOpen, setBookingDetailOpen] = useState(false);

  // Forms
  const [bookingForm, setBookingForm] = useState({
    customerId: '',
    propertyId: '',
    paymentPlanType: 'CONSTRUCTION_LINKED',
    discountAmount: 0,
    discountReason: '',
    notes: '',
  });

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  // Fetch bookings
  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (searchQuery) params.append('search', searchQuery);

      const response = await fetch(`/api/bookings?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        setBookings(data.data || []);
      } else {
        setError(data.error || 'Failed to fetch bookings');
      }
    } catch (err) {
      setError('Failed to fetch bookings');
      console.error('Error fetching bookings:', err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Fetch form data (properties, customers)
  const fetchFormData = async () => {
    try {
      const [propertiesRes, customersRes] = await Promise.all([
        fetch('/api/properties?status=AVAILABLE'),
        fetch('/api/customers?status=ACTIVE'),
      ]);
      
      const propertiesData = await propertiesRes.json();
      const customersData = await customersRes.json();
      
      if (propertiesData.success) {
        setProperties(propertiesData.data || []);
      }
      if (customersData.success) {
        setCustomers(customersData.data || []);
      }
    } catch (err) {
      console.error('Error fetching form data:', err);
    }
  };

  useEffect(() => {
    fetchFormData();
  }, []);

  // Fetch booking details
  const fetchBookingDetails = async (bookingId: string) => {
    setDetailsLoading(true);
    try {
      const paymentsRes = await fetch(`/api/payments?bookingId=${bookingId}`);
      const paymentsData = await paymentsRes.json();
      
      if (paymentsData.success) {
        setBookingPayments(paymentsData.data || []);
      }
    } catch (err) {
      console.error('Error fetching booking details:', err);
    } finally {
      setDetailsLoading(false);
    }
  };

  // Create booking
  const handleCreateBooking = async () => {
    if (!bookingForm.customerId || !bookingForm.propertyId) return;

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookingForm),
      });
      const data = await response.json();

      if (data.success) {
        setCreateBookingOpen(false);
        setBookingForm({
          customerId: '',
          propertyId: '',
          paymentPlanType: 'CONSTRUCTION_LINKED',
          discountAmount: 0,
          discountReason: '',
          notes: '',
        });
        setSelectedProperty(null);
        fetchBookings();
        fetchFormData();
      }
    } catch (err) {
      console.error('Error creating booking:', err);
    }
  };

  // Open booking detail
  const openBookingDetail = (booking: Booking) => {
    setSelectedBooking(booking);
    setBookingDetailOpen(true);
    fetchBookingDetails(booking.id);
  };

  // Handle property selection
  const handlePropertySelect = (propertyId: string) => {
    setBookingForm({ ...bookingForm, propertyId });
    const property = properties.find(p => p.id === propertyId);
    setSelectedProperty(property || null);
  };

  // Calculate payment progress
  const calculatePaymentProgress = (booking: Booking) => {
    if (!booking.payments || booking.payments.length === 0) return 0;
    const totalPaid = booking.payments.reduce((sum, p) => sum + p.paidAmount, 0);
    return (totalPaid / booking.totalAmount) * 100;
  };

  // Stats
  const stats = {
    total: bookings.length,
    pending: bookings.filter((b) => b.status === 'PENDING').length,
    confirmed: bookings.filter((b) => b.status === 'CONFIRMED').length,
    totalValue: bookings.reduce((sum, b) => sum + b.totalAmount, 0),
    paidAmount: bookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0),
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Bookings</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Home className="h-8 w-8 text-blue-500 opacity-80" />
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-500 opacity-80" />
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Confirmed</p>
                <p className="text-2xl font-bold text-green-600">{stats.confirmed}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500 opacity-80" />
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Value</p>
                <p className="text-lg font-bold text-gray-900">{formatCurrency(stats.totalValue)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-teal-500 opacity-80" />
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Collected</p>
                <p className="text-lg font-bold text-green-600">{formatCurrency(stats.paidAmount)}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500 opacity-80" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between">
        <div className="flex flex-wrap gap-2 items-center">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search bookings..."
              className="pl-10 w-64"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Status Filter */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="CONFIRMED">Confirmed</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-2">
          <Button onClick={() => setCreateBookingOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Booking
          </Button>
        </div>
      </div>

      {/* Loading/Error State */}
      {loading && (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">Loading bookings...</span>
          </CardContent>
        </Card>
      )}

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="flex items-center gap-2 py-4 text-red-700">
            <AlertTriangle className="h-5 w-5" />
            {error}
          </CardContent>
        </Card>
      )}

      {/* Table View */}
      {!loading && !error && (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Booking #</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Property</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookings.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No bookings found. Create a new booking to get started.
                      </TableCell>
                    </TableRow>
                  ) : (
                    bookings.map((booking) => (
                      <TableRow 
                        key={booking.id} 
                        className="hover:bg-muted/50 cursor-pointer" 
                        onClick={() => openBookingDetail(booking)}
                      >
                        <TableCell>
                          <span className="font-medium">{booking.bookingNumber}</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="bg-primary/10 text-primary">
                                {booking.customer?.name?.charAt(0).toUpperCase() || 'C'}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{booking.customer?.name || '-'}</p>
                              <p className="text-xs text-muted-foreground">{booking.customer?.phone}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{booking.property?.unitNumber || '-'}</p>
                            <p className="text-xs text-muted-foreground">
                              {booking.property?.configuration} • {booking.property?.area} sq.ft
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{formatCurrency(booking.totalAmount)}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Progress 
                                value={calculatePaymentProgress(booking)} 
                                className="h-1.5 w-16" 
                              />
                              <span className="text-xs text-muted-foreground">
                                {calculatePaymentProgress(booking).toFixed(0)}%
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={BOOKING_STATUS_COLORS[booking.status] || ''}>
                            {booking.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatDate(booking.bookingDate)}</TableCell>
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex justify-end gap-1">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => openBookingDetail(booking)}>
                                  <Eye className="h-4 w-4 mr-2" /> View Details
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem>
                                  <FileText className="h-4 w-4 mr-2" /> Generate Agreement
                                </DropdownMenuItem>
                                <DropdownMenuItem>
                                  <Receipt className="h-4 w-4 mr-2" /> Payment Schedule
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create Booking Dialog */}
      <Dialog open={createBookingOpen} onOpenChange={setCreateBookingOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Booking</DialogTitle>
            <DialogDescription>Book a property for a customer</DialogDescription>
          </DialogHeader>
          
          <Tabs defaultValue="customer" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="customer">Customer & Property</TabsTrigger>
              <TabsTrigger value="pricing">Pricing</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
            </TabsList>
            
            <TabsContent value="customer" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Select Customer *</Label>
                  <Select 
                    value={bookingForm.customerId} 
                    onValueChange={(v) => setBookingForm({ ...bookingForm, customerId: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map((customer) => (
                        <SelectItem key={customer.id} value={customer.id}>
                          {customer.name} - {customer.phone}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Select Property *</Label>
                  <Select 
                    value={bookingForm.propertyId} 
                    onValueChange={handlePropertySelect}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select property" />
                    </SelectTrigger>
                    <SelectContent>
                      {properties.map((property) => (
                        <SelectItem key={property.id} value={property.id}>
                          {property.unitNumber} - {property.configuration} ({property.area} sq.ft)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Property Preview */}
              {selectedProperty && (
                <Card className="bg-muted/50">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Property Details</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Unit Number</p>
                        <p className="font-medium">{selectedProperty.unitNumber}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Configuration</p>
                        <p className="font-medium">{selectedProperty.configuration}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Area</p>
                        <p className="font-medium">{selectedProperty.area} sq.ft</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Floor</p>
                        <p className="font-medium">{selectedProperty.floorNumber}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Tower</p>
                        <p className="font-medium">{selectedProperty.tower?.name || '-'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Price</p>
                        <p className="font-bold text-lg">{formatCurrency(selectedProperty.currentPrice)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="space-y-2">
                <Label>Payment Plan</Label>
                <Select 
                  value={bookingForm.paymentPlanType} 
                  onValueChange={(v) => setBookingForm({ ...bookingForm, paymentPlanType: v })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PAYMENT_PLAN_TYPES.map((plan) => (
                      <SelectItem key={plan.value} value={plan.value}>{plan.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>
            
            <TabsContent value="pricing" className="space-y-4 mt-4">
              {selectedProperty && (
                <>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Price Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Base Amount</span>
                        <span className="font-medium">{formatCurrency(selectedProperty.currentPrice)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">GST (5%)</span>
                        <span className="font-medium">{formatCurrency(selectedProperty.currentPrice * 0.05)}</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between text-lg">
                        <span className="font-medium">Total Amount</span>
                        <span className="font-bold">{formatCurrency(selectedProperty.currentPrice * 1.05)}</span>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Discount Amount</Label>
                      <Input
                        type="number"
                        value={bookingForm.discountAmount || ''}
                        onChange={(e) => setBookingForm({ ...bookingForm, discountAmount: parseFloat(e.target.value) || 0 })}
                        placeholder="0"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Discount Reason</Label>
                      <Input
                        value={bookingForm.discountReason}
                        onChange={(e) => setBookingForm({ ...bookingForm, discountReason: e.target.value })}
                        placeholder="Reason for discount"
                      />
                    </div>
                  </div>

                  {bookingForm.discountAmount > 0 && (
                    <Card className="bg-green-50 border-green-200">
                      <CardContent className="pt-4">
                        <div className="flex justify-between text-lg">
                          <span className="font-medium text-green-700">Net Amount</span>
                          <span className="font-bold text-green-700">
                            {formatCurrency(selectedProperty.currentPrice * 1.05 - bookingForm.discountAmount)}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </>
              )}
            </TabsContent>
            
            <TabsContent value="documents" className="space-y-4 mt-4">
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Required documents for booking confirmation:
                </p>
                {DOCUMENT_CHECKLIST.map((doc) => (
                  <div key={doc.id} className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                    <Checkbox id={doc.id} />
                    <div className="flex-1">
                      <Label htmlFor={doc.id} className="font-medium cursor-pointer">
                        {doc.name}
                      </Label>
                      {doc.required && (
                        <Badge variant="outline" className="ml-2 text-xs">Required</Badge>
                      )}
                    </div>
                    <Badge variant="secondary">{doc.status}</Badge>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={bookingForm.notes}
                  onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                  placeholder="Additional notes..."
                  rows={3}
                />
              </div>
            </TabsContent>
          </Tabs>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateBookingOpen(false)}>Cancel</Button>
            <Button 
              onClick={handleCreateBooking} 
              disabled={!bookingForm.customerId || !bookingForm.propertyId}
            >
              Create Booking
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Booking Detail Dialog */}
      <Dialog open={bookingDetailOpen} onOpenChange={setBookingDetailOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Booking Details</DialogTitle>
            <DialogDescription>{selectedBooking?.bookingNumber}</DialogDescription>
          </DialogHeader>
          {selectedBooking && (
            <Tabs defaultValue="info" className="w-full">
              <TabsList>
                <TabsTrigger value="info">Information</TabsTrigger>
                <TabsTrigger value="payments">Payment Schedule</TabsTrigger>
                <TabsTrigger value="documents">Documents</TabsTrigger>
              </TabsList>
              
              <TabsContent value="info" className="mt-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">Customer Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {selectedBooking.customer?.name?.charAt(0).toUpperCase() || 'C'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{selectedBooking.customer?.name}</p>
                          <p className="text-sm text-muted-foreground">{selectedBooking.customer?.phone}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Email</p>
                        <p className="font-medium">{selectedBooking.customer?.email || '-'}</p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">Property Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-sm text-muted-foreground">Unit Number</p>
                          <p className="font-medium">{selectedBooking.property?.unitNumber}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Configuration</p>
                          <p className="font-medium">{selectedBooking.property?.configuration}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-sm text-muted-foreground">Area</p>
                          <p className="font-medium">{selectedBooking.property?.area} sq.ft</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Floor</p>
                          <p className="font-medium">{selectedBooking.property?.floorNumber}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Project</p>
                        <p className="font-medium">{selectedBooking.project?.name}</p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="lg:col-span-2">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">Payment Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-sm text-muted-foreground">Base Amount</p>
                          <p className="font-medium">{formatCurrency(selectedBooking.baseAmount)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">GST</p>
                          <p className="font-medium">{formatCurrency(selectedBooking.gstAmount)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Other Charges</p>
                          <p className="font-medium">{formatCurrency(selectedBooking.otherCharges)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Discount</p>
                          <p className="font-medium text-green-600">-{formatCurrency(selectedBooking.discountAmount)}</p>
                        </div>
                      </div>
                      <Separator className="my-4" />
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="text-sm text-muted-foreground">Total Amount</p>
                          <p className="text-2xl font-bold">{formatCurrency(selectedBooking.totalAmount)}</p>
                        </div>
                        <Badge className={BOOKING_STATUS_COLORS[selectedBooking.status]}>
                          {selectedBooking.status}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="lg:col-span-2">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">Booking Timeline</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-sm text-muted-foreground">Booking Date</p>
                          <p className="font-medium">{formatDate(selectedBooking.bookingDate)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Agreement Number</p>
                          <p className="font-medium">{selectedBooking.agreementNumber || '-'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Expected Possession</p>
                          <p className="font-medium">{formatDate(selectedBooking.expectedPossessionDate)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Payment Plan</p>
                          <p className="font-medium">
                            {PAYMENT_PLAN_TYPES.find(p => p.value === selectedBooking.paymentPlanType)?.label || selectedBooking.paymentPlanType}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
              
              <TabsContent value="payments" className="mt-4">
                {detailsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : bookingPayments.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No payment schedule found
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>#</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Due Amount</TableHead>
                          <TableHead>Paid Amount</TableHead>
                          <TableHead>Outstanding</TableHead>
                          <TableHead>Due Date</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {bookingPayments.map((payment, index) => (
                          <TableRow key={payment.id}>
                            <TableCell>{payment.installmentNumber || index + 1}</TableCell>
                            <TableCell>{payment.paymentType}</TableCell>
                            <TableCell>{formatCurrency(payment.dueAmount)}</TableCell>
                            <TableCell>{formatCurrency(payment.paidAmount)}</TableCell>
                            <TableCell>{formatCurrency(payment.outstandingAmount)}</TableCell>
                            <TableCell>{formatDate(payment.dueDate)}</TableCell>
                            <TableCell>
                              <Badge className={PAYMENT_STATUS_COLORS[payment.status]}>
                                {payment.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="documents" className="mt-4">
                <div className="space-y-3">
                  {DOCUMENT_CHECKLIST.map((doc) => (
                    <div key={doc.id} className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                      <FileCheck className={`h-5 w-5 ${doc.status === 'VERIFIED' ? 'text-green-500' : 'text-gray-400'}`} />
                      <div className="flex-1">
                        <p className="font-medium">{doc.name}</p>
                        {doc.required && (
                          <p className="text-xs text-muted-foreground">Required</p>
                        )}
                      </div>
                      <Badge variant={doc.status === 'VERIFIED' ? 'default' : 'secondary'}>
                        {doc.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setBookingDetailOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default MyBookingsPage;
