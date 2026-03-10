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
import {
  Users, Phone, Mail, Building2, Search, Plus, Eye, Edit,
  DollarSign, Home, Calendar, FileText, CheckCircle, Clock,
  AlertTriangle, RefreshCw, MoreHorizontal, Download, Filter,
  TrendingUp, Briefcase, User, CreditCard, Receipt
} from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

// Types
interface Customer {
  id: string;
  customerNumber?: string;
  name: string;
  phone: string;
  email?: string;
  type: 'INDIVIDUAL' | 'JOINT' | 'COMPANY' | 'NRI';
  status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED';
  kycStatus: 'PENDING' | 'IN_PROGRESS' | 'VERIFIED' | 'REJECTED';
  panNumber?: string;
  aadhaarNumber?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  nationality?: string;
  occupation?: string;
  companyName?: string;
  annualIncome?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  assignedToId?: string;
  assignedTo?: { id: string; name: string };
  bookings?: Booking[];
  _count?: { bookings: number };
}

interface Booking {
  id: string;
  bookingNumber: string;
  propertyId: string;
  property?: {
    id: string;
    unitNumber: string;
    configuration: string;
    area: number;
  };
  project?: {
    id: string;
    name: string;
  };
  totalAmount: number;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED';
  bookingDate: Date;
  paidAmount?: number;
  pendingAmount?: number;
}

interface Payment {
  id: string;
  paymentNumber: string;
  bookingId: string;
  paymentType: string;
  dueAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  dueDate: Date;
  paidDate?: Date;
  status: 'PENDING' | 'PAID' | 'OVERDUE' | 'PARTIAL';
}

// Constants
const CUSTOMER_TYPES = [
  { value: 'INDIVIDUAL', label: 'Individual' },
  { value: 'JOINT', label: 'Joint' },
  { value: 'COMPANY', label: 'Company' },
  { value: 'NRI', label: 'NRI' },
];

const KYC_STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  IN_PROGRESS: 'bg-blue-100 text-blue-700 border-blue-200',
  VERIFIED: 'bg-green-100 text-green-700 border-green-200',
  REJECTED: 'bg-red-100 text-red-700 border-red-200',
};

const CUSTOMER_STATUS_COLORS: Record<string, string> = {
  ACTIVE: 'bg-green-100 text-green-700 border-green-200',
  INACTIVE: 'bg-gray-100 text-gray-700 border-gray-200',
  BLOCKED: 'bg-red-100 text-red-700 border-red-200',
};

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

export function MyCustomersPage() {
  // State
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerBookings, setCustomerBookings] = useState<Booking[]>([]);
  const [customerPayments, setCustomerPayments] = useState<Payment[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [kycFilter, setKycFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  // Dialogs
  const [createCustomerOpen, setCreateCustomerOpen] = useState(false);
  const [editCustomerOpen, setEditCustomerOpen] = useState(false);
  const [customerDetailOpen, setCustomerDetailOpen] = useState(false);

  // Forms
  const [customerForm, setCustomerForm] = useState<Partial<Customer>>({
    name: '',
    phone: '',
    email: '',
    type: 'INDIVIDUAL',
    status: 'ACTIVE',
    panNumber: '',
    aadhaarNumber: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    nationality: 'Indian',
    occupation: '',
    companyName: '',
    annualIncome: '',
    notes: '',
  });

  // Fetch customers
  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (kycFilter !== 'all') params.append('kycStatus', kycFilter);
      if (searchQuery) params.append('search', searchQuery);

      const response = await fetch(`/api/customers?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        setCustomers(data.data || []);
      } else {
        setError(data.error || 'Failed to fetch customers');
      }
    } catch (err) {
      setError('Failed to fetch customers');
      console.error('Error fetching customers:', err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, kycFilter, searchQuery]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  // Fetch customer details
  const fetchCustomerDetails = async (customerId: string) => {
    setDetailsLoading(true);
    try {
      const [bookingsRes, paymentsRes] = await Promise.all([
        fetch(`/api/bookings?customerId=${customerId}`),
        fetch(`/api/payments?customerId=${customerId}`),
      ]);
      
      const bookingsData = await bookingsRes.json();
      const paymentsData = await paymentsRes.json();
      
      if (bookingsData.success) {
        setCustomerBookings(bookingsData.data || []);
      }
      if (paymentsData.success) {
        setCustomerPayments(paymentsData.data || []);
      }
    } catch (err) {
      console.error('Error fetching customer details:', err);
    } finally {
      setDetailsLoading(false);
    }
  };

  // Create customer
  const handleCreateCustomer = async () => {
    if (!customerForm.name || !customerForm.phone) return;

    try {
      const response = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(customerForm),
      });
      const data = await response.json();

      if (data.success) {
        setCreateCustomerOpen(false);
        resetCustomerForm();
        fetchCustomers();
      }
    } catch (err) {
      console.error('Error creating customer:', err);
    }
  };

  // Update customer
  const handleUpdateCustomer = async () => {
    if (!selectedCustomer) return;

    try {
      const response = await fetch(`/api/customers/${selectedCustomer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(customerForm),
      });
      const data = await response.json();

      if (data.success) {
        setEditCustomerOpen(false);
        fetchCustomers();
      }
    } catch (err) {
      console.error('Error updating customer:', err);
    }
  };

  // Open customer detail
  const openCustomerDetail = (customer: Customer) => {
    setSelectedCustomer(customer);
    setCustomerDetailOpen(true);
    fetchCustomerDetails(customer.id);
  };

  // Open edit customer
  const openEditCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setCustomerForm({
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      type: customer.type,
      status: customer.status,
      panNumber: customer.panNumber,
      aadhaarNumber: customer.aadhaarNumber,
      address: customer.address,
      city: customer.city,
      state: customer.state,
      pincode: customer.pincode,
      nationality: customer.nationality,
      occupation: customer.occupation,
      companyName: customer.companyName,
      annualIncome: customer.annualIncome,
      notes: customer.notes,
    });
    setEditCustomerOpen(true);
  };

  // Reset customer form
  const resetCustomerForm = () => {
    setCustomerForm({
      name: '',
      phone: '',
      email: '',
      type: 'INDIVIDUAL',
      status: 'ACTIVE',
      panNumber: '',
      aadhaarNumber: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      nationality: 'Indian',
      occupation: '',
      companyName: '',
      annualIncome: '',
      notes: '',
    });
  };

  // Filter customers
  const filteredCustomers = customers.filter((customer) => {
    if (typeFilter !== 'all' && customer.type !== typeFilter) return false;
    return true;
  });

  // Stats
  const stats = {
    total: customers.length,
    active: customers.filter((c) => c.status === 'ACTIVE').length,
    verified: customers.filter((c) => c.kycStatus === 'VERIFIED').length,
    pending: customers.filter((c) => c.kycStatus === 'PENDING').length,
  };

  // Calculate total value for a customer
  const calculateTotalValue = (customer: Customer) => {
    if (!customer.bookings) return 0;
    return customer.bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Customers</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500 opacity-80" />
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Active</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500 opacity-80" />
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">KYC Verified</p>
                <p className="text-2xl font-bold text-teal-600">{stats.verified}</p>
              </div>
              <FileText className="h-8 w-8 text-teal-500 opacity-80" />
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">KYC Pending</p>
                <p className="text-2xl font-bold text-amber-600">{stats.pending}</p>
              </div>
              <Clock className="h-8 w-8 text-amber-500 opacity-80" />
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
              placeholder="Search customers..."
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
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="INACTIVE">Inactive</SelectItem>
              <SelectItem value="BLOCKED">Blocked</SelectItem>
            </SelectContent>
          </Select>

          {/* KYC Filter */}
          <Select value={kycFilter} onValueChange={setKycFilter}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="KYC Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All KYC</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
              <SelectItem value="VERIFIED">Verified</SelectItem>
              <SelectItem value="REJECTED">Rejected</SelectItem>
            </SelectContent>
          </Select>

          {/* Type Filter */}
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {CUSTOMER_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-2">
          <Button onClick={() => setCreateCustomerOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Customer
          </Button>
        </div>
      </div>

      {/* Loading/Error State */}
      {loading && (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">Loading customers...</span>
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
                    <TableHead>Name</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>KYC Status</TableHead>
                    <TableHead>Bookings</TableHead>
                    <TableHead>Total Value</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCustomers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        No customers found. Create a new customer to get started.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredCustomers.map((customer) => (
                      <TableRow 
                        key={customer.id} 
                        className="hover:bg-muted/50 cursor-pointer" 
                        onClick={() => openCustomerDetail(customer)}
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="bg-primary/10 text-primary">
                                {customer.name.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <span className="font-medium">{customer.name}</span>
                              {customer.customerNumber && (
                                <p className="text-xs text-muted-foreground">{customer.customerNumber}</p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{customer.phone}</TableCell>
                        <TableCell>{customer.email || '-'}</TableCell>
                        <TableCell>
                          <Badge className={CUSTOMER_STATUS_COLORS[customer.status] || ''}>
                            {customer.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={KYC_STATUS_COLORS[customer.kycStatus] || ''}>
                            {customer.kycStatus}
                          </Badge>
                        </TableCell>
                        <TableCell>{customer._count?.bookings || customer.bookings?.length || 0}</TableCell>
                        <TableCell>{formatCurrency(calculateTotalValue(customer))}</TableCell>
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => window.open(`tel:${customer.phone}`)}>
                              <Phone className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => window.open(`mailto:${customer.email}`)}>
                              <Mail className="h-4 w-4" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => openCustomerDetail(customer)}>
                                  <Eye className="h-4 w-4 mr-2" /> View Details
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openEditCustomer(customer)}>
                                  <Edit className="h-4 w-4 mr-2" /> Edit Customer
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem>
                                  <CreditCard className="h-4 w-4 mr-2" /> View Payments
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

      {/* Create Customer Dialog */}
      <Dialog open={createCustomerOpen} onOpenChange={setCreateCustomerOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Customer</DialogTitle>
            <DialogDescription>Add a new customer to the system</DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="address">Address</TabsTrigger>
              <TabsTrigger value="kyc">KYC Details</TabsTrigger>
            </TabsList>
            
            <TabsContent value="basic" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input
                    value={customerForm.name || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                    placeholder="Enter name"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone *</Label>
                  <Input
                    value={customerForm.phone || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                    placeholder="+91 XXXXXXXXXX"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={customerForm.email || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                    placeholder="email@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Customer Type</Label>
                  <Select value={customerForm.type} onValueChange={(v) => setCustomerForm({ ...customerForm, type: v as Customer['type'] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CUSTOMER_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Occupation</Label>
                  <Input
                    value={customerForm.occupation || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, occupation: e.target.value })}
                    placeholder="Profession"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Company Name</Label>
                  <Input
                    value={customerForm.companyName || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, companyName: e.target.value })}
                    placeholder="Company"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Annual Income</Label>
                <Select value={customerForm.annualIncome} onValueChange={(v) => setCustomerForm({ ...customerForm, annualIncome: v })}>
                  <SelectTrigger><SelectValue placeholder="Select income range" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="<5L">Below 5 Lakhs</SelectItem>
                    <SelectItem value="5-10L">5-10 Lakhs</SelectItem>
                    <SelectItem value="10-25L">10-25 Lakhs</SelectItem>
                    <SelectItem value="25-50L">25-50 Lakhs</SelectItem>
                    <SelectItem value=">50L">Above 50 Lakhs</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>
            
            <TabsContent value="address" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Address</Label>
                <Textarea
                  value={customerForm.address || ''}
                  onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
                  placeholder="Full address"
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>City</Label>
                  <Input
                    value={customerForm.city || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, city: e.target.value })}
                    placeholder="City"
                  />
                </div>
                <div className="space-y-2">
                  <Label>State</Label>
                  <Input
                    value={customerForm.state || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, state: e.target.value })}
                    placeholder="State"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Pincode</Label>
                  <Input
                    value={customerForm.pincode || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, pincode: e.target.value })}
                    placeholder="Pincode"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Nationality</Label>
                  <Input
                    value={customerForm.nationality || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, nationality: e.target.value })}
                    placeholder="Nationality"
                  />
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="kyc" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>PAN Number</Label>
                  <Input
                    value={customerForm.panNumber || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, panNumber: e.target.value.toUpperCase() })}
                    placeholder="ABCDE1234F"
                    maxLength={10}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Aadhaar Number</Label>
                  <Input
                    value={customerForm.aadhaarNumber || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, aadhaarNumber: e.target.value })}
                    placeholder="1234 5678 9012"
                    maxLength={14}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={customerForm.notes || ''}
                  onChange={(e) => setCustomerForm({ ...customerForm, notes: e.target.value })}
                  placeholder="Additional notes..."
                  rows={3}
                />
              </div>
            </TabsContent>
          </Tabs>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setCreateCustomerOpen(false); resetCustomerForm(); }}>Cancel</Button>
            <Button onClick={handleCreateCustomer} disabled={!customerForm.name || !customerForm.phone}>
              Create Customer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Customer Dialog */}
      <Dialog open={editCustomerOpen} onOpenChange={setEditCustomerOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Customer</DialogTitle>
            <DialogDescription>Update customer information</DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="address">Address</TabsTrigger>
              <TabsTrigger value="kyc">KYC Details</TabsTrigger>
            </TabsList>
            
            <TabsContent value="basic" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input
                    value={customerForm.name || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone *</Label>
                  <Input
                    value={customerForm.phone || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    value={customerForm.email || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Customer Type</Label>
                  <Select value={customerForm.type} onValueChange={(v) => setCustomerForm({ ...customerForm, type: v as Customer['type'] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CUSTOMER_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={customerForm.status} onValueChange={(v) => setCustomerForm({ ...customerForm, status: v as Customer['status'] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="INACTIVE">Inactive</SelectItem>
                      <SelectItem value="BLOCKED">Blocked</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Occupation</Label>
                  <Input
                    value={customerForm.occupation || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, occupation: e.target.value })}
                  />
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="address" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Address</Label>
                <Textarea
                  value={customerForm.address || ''}
                  onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>City</Label>
                  <Input
                    value={customerForm.city || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, city: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>State</Label>
                  <Input
                    value={customerForm.state || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, state: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Pincode</Label>
                  <Input
                    value={customerForm.pincode || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, pincode: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Nationality</Label>
                  <Input
                    value={customerForm.nationality || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, nationality: e.target.value })}
                  />
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="kyc" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>PAN Number</Label>
                  <Input
                    value={customerForm.panNumber || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, panNumber: e.target.value.toUpperCase() })}
                    maxLength={10}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Aadhaar Number</Label>
                  <Input
                    value={customerForm.aadhaarNumber || ''}
                    onChange={(e) => setCustomerForm({ ...customerForm, aadhaarNumber: e.target.value })}
                    maxLength={14}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={customerForm.notes || ''}
                  onChange={(e) => setCustomerForm({ ...customerForm, notes: e.target.value })}
                  rows={3}
                />
              </div>
            </TabsContent>
          </Tabs>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditCustomerOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdateCustomer}>Update Customer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Customer Detail Dialog */}
      <Dialog open={customerDetailOpen} onOpenChange={setCustomerDetailOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Customer Details</DialogTitle>
            <DialogDescription>{selectedCustomer?.name}</DialogDescription>
          </DialogHeader>
          {selectedCustomer && (
            <Tabs defaultValue="info" className="w-full">
              <TabsList>
                <TabsTrigger value="info">Information</TabsTrigger>
                <TabsTrigger value="bookings">Bookings ({customerBookings.length})</TabsTrigger>
                <TabsTrigger value="payments">Payments</TabsTrigger>
              </TabsList>
              
              <TabsContent value="info" className="mt-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">Contact Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-sm text-muted-foreground">Phone</p>
                          <p className="font-medium">{selectedCustomer.phone}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Email</p>
                          <p className="font-medium">{selectedCustomer.email || '-'}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-sm text-muted-foreground">Type</p>
                          <p className="font-medium">{CUSTOMER_TYPES.find(t => t.value === selectedCustomer.type)?.label}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Status</p>
                          <Badge className={CUSTOMER_STATUS_COLORS[selectedCustomer.status]}>
                            {selectedCustomer.status}
                          </Badge>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-sm text-muted-foreground">Occupation</p>
                          <p className="font-medium">{selectedCustomer.occupation || '-'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Company</p>
                          <p className="font-medium">{selectedCustomer.companyName || '-'}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">Address</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <p className="text-sm text-muted-foreground">Full Address</p>
                        <p className="font-medium">{selectedCustomer.address || '-'}</p>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <p className="text-sm text-muted-foreground">City</p>
                          <p className="font-medium">{selectedCustomer.city || '-'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">State</p>
                          <p className="font-medium">{selectedCustomer.state || '-'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Pincode</p>
                          <p className="font-medium">{selectedCustomer.pincode || '-'}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">KYC Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">KYC Status</span>
                        <Badge className={KYC_STATUS_COLORS[selectedCustomer.kycStatus]}>
                          {selectedCustomer.kycStatus}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-sm text-muted-foreground">PAN</p>
                          <p className="font-medium">{selectedCustomer.panNumber || '-'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Aadhaar</p>
                          <p className="font-medium">{selectedCustomer.aadhaarNumber ? '•••• •••• ' + selectedCustomer.aadhaarNumber.slice(-4) : '-'}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-sm text-muted-foreground">Total Bookings</p>
                          <p className="text-2xl font-bold">{customerBookings.length}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Total Value</p>
                          <p className="text-2xl font-bold">{formatCurrency(calculateTotalValue(selectedCustomer))}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-sm text-muted-foreground">Created</p>
                          <p className="font-medium">{formatDate(selectedCustomer.createdAt)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Last Updated</p>
                          <p className="font-medium">{formatDate(selectedCustomer.updatedAt)}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
              
              <TabsContent value="bookings" className="mt-4">
                {detailsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : customerBookings.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No bookings found for this customer
                  </div>
                ) : (
                  <div className="space-y-3">
                    {customerBookings.map((booking) => (
                      <Card key={booking.id}>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                                <Home className="h-5 w-5 text-primary" />
                              </div>
                              <div>
                                <p className="font-medium">{booking.bookingNumber}</p>
                                <p className="text-sm text-muted-foreground">
                                  {booking.property?.unitNumber} - {booking.property?.configuration}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-bold">{formatCurrency(booking.totalAmount)}</p>
                              <Badge variant={booking.status === 'CONFIRMED' ? 'default' : 'secondary'}>
                                {booking.status}
                              </Badge>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="payments" className="mt-4">
                {detailsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : customerPayments.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No payments found for this customer
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Payment #</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Due Amount</TableHead>
                          <TableHead>Paid Amount</TableHead>
                          <TableHead>Outstanding</TableHead>
                          <TableHead>Due Date</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {customerPayments.map((payment) => (
                          <TableRow key={payment.id}>
                            <TableCell className="font-medium">{payment.paymentNumber}</TableCell>
                            <TableCell>{payment.paymentType}</TableCell>
                            <TableCell>{formatCurrency(payment.dueAmount)}</TableCell>
                            <TableCell>{formatCurrency(payment.paidAmount)}</TableCell>
                            <TableCell>{formatCurrency(payment.outstandingAmount)}</TableCell>
                            <TableCell>{formatDate(payment.dueDate)}</TableCell>
                            <TableCell>
                              <Badge variant={payment.status === 'PAID' ? 'default' : payment.status === 'OVERDUE' ? 'destructive' : 'secondary'}>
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
            </Tabs>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCustomerDetailOpen(false)}>Close</Button>
            <Button onClick={() => { setCustomerDetailOpen(false); openEditCustomer(selectedCustomer!); }}>Edit Customer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default MyCustomersPage;
