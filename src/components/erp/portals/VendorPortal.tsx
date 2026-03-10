'use client';

import React, { useState } from 'react';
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
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Building2, DollarSign, FileText, Calendar, Download, Upload,
  CreditCard, Wallet, Clock, CheckCircle, AlertCircle, Eye, MessageSquare,
  Phone, Mail, MapPin, Bell, Settings, User, ChevronRight, TrendingUp,
  FileCheck, AlertTriangle, HelpCircle, Send, Package, Truck, Star,
  BarChart3, Award, Target, Briefcase, CreditCard as CardIcon, Banknote
} from 'lucide-react';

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

// Mock vendor data
const mockVendor = {
  id: 'VEN001',
  companyName: 'Sharma Construction Co.',
  tradeName: 'SCC Builders',
  vendorCode: 'V-2024-001',
  email: 'info@sharmaconstruction.com',
  phone: '+91 98765 43210',
  address: 'Industrial Area, Sector 18, Noida, UP',
  gstNumber: '09AABCS1234P1ZA',
  category: 'Construction Materials',
  tier: 'GOLD',
  status: 'APPROVED',
  rating: 4.5,
  totalOrders: 45,
  completedOrders: 38,
  pendingOrders: 5,
  totalRevenue: 8500000,
  outstandingAmount: 1250000,
  creditLimit: 2000000,
  creditDays: 30,
};

// Mock orders
const mockOrders = [
  { id: 'PO-2024-0156', project: 'Prestige Lakeside', item: 'Cement - OPC 53 Grade', quantity: '500 Bags', amount: 287500, status: 'DELIVERED', date: '2024-03-10', deliveryDate: '2024-03-15' },
  { id: 'PO-2024-0157', project: 'Brigade Gateway', item: 'Steel TMT Bars', quantity: '10 Tons', amount: 750000, status: 'IN_TRANSIT', date: '2024-03-12', deliveryDate: '2024-03-18' },
  { id: 'PO-2024-0158', project: 'Prestige Lakeside', item: 'Bricks - Red Clay', quantity: '50000 pcs', amount: 175000, status: 'PENDING', date: '2024-03-14', deliveryDate: '2024-03-20' },
  { id: 'PO-2024-0159', project: 'Urban Heights', item: 'Sand - River Sand', quantity: '100 Brass', amount: 450000, status: 'PROCESSING', date: '2024-03-15', deliveryDate: '2024-03-22' },
  { id: 'PO-2024-0160', project: 'Brigade Gateway', item: 'Aggregates', quantity: '200 Brass', amount: 320000, status: 'PENDING', date: '2024-03-16', deliveryDate: '2024-03-23' },
];

// Mock payments
const mockPayments = [
  { id: 'PAY-V001', invoice: 'INV-2024-0456', amount: 450000, status: 'PAID', paidDate: '2024-03-05', method: 'Bank Transfer' },
  { id: 'PAY-V002', invoice: 'INV-2024-0457', amount: 287500, status: 'PAID', paidDate: '2024-03-10', method: 'Bank Transfer' },
  { id: 'PAY-V003', invoice: 'INV-2024-0458', amount: 325000, status: 'PROCESSING', expectedDate: '2024-03-20', method: 'Bank Transfer' },
  { id: 'PAY-V004', invoice: 'INV-2024-0459', amount: 640000, status: 'PENDING', expectedDate: '2024-03-25', method: 'Bank Transfer' },
];

// Mock documents
const mockDocuments = [
  { id: 'DOC-V001', name: 'Vendor Agreement', type: 'PDF', size: '1.2 MB', date: '2024-01-01', category: 'Agreement' },
  { id: 'DOC-V002', name: 'GST Certificate', type: 'PDF', size: '245 KB', date: '2024-01-01', category: 'KYC' },
  { id: 'DOC-V003', name: 'PAN Card', type: 'PDF', size: '180 KB', date: '2024-01-01', category: 'KYC' },
  { id: 'DOC-V004', name: 'Invoice INV-2024-0456', type: 'PDF', size: '156 KB', date: '2024-03-01', category: 'Invoice' },
];

// Mock performance data
const performanceData = {
  onTimeDelivery: 92,
  qualityRating: 4.5,
  orderCompletion: 95,
  responseTime: '2.5 hrs',
};

interface VendorPortalProps {
  vendorId?: string;
}

export function VendorPortal({ vendorId }: VendorPortalProps) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedOrder, setSelectedOrder] = useState<typeof mockOrders[0] | null>(null);
  const [orderDetailOpen, setOrderDetailOpen] = useState(false);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DELIVERED': return 'status-completed';
      case 'IN_TRANSIT': return 'status-in-progress';
      case 'PENDING': return 'status-pending';
      case 'PROCESSING': return 'status-in-progress';
      case 'PAID': return 'status-completed';
      case 'APPROVED': return 'status-completed';
      case 'REJECTED': return 'status-blocked';
      case 'ON_HOLD': return 'status-pending';
      default: return 'status-pending';
    }
  };

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'PLATINUM': return 'bg-gradient-to-r from-slate-100 to-slate-200 text-slate-700 border-slate-300';
      case 'GOLD': return 'bg-gradient-to-r from-amber-100 to-yellow-200 text-amber-700 border-amber-300';
      case 'SILVER': return 'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 border-gray-300';
      case 'BRONZE': return 'bg-gradient-to-r from-orange-100 to-orange-200 text-orange-700 border-orange-300';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Vendor Header Card */}
      <Card className="bg-gradient-to-r from-gray-900 to-gray-800 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 border-2 border-white/20">
                <AvatarFallback className="bg-white/20 text-white text-xl">
                  {mockVendor.companyName.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{mockVendor.companyName}</h2>
                <div className="flex flex-wrap items-center gap-3 text-sm text-gray-300">
                  <span className="flex items-center gap-1">
                    <Briefcase className="h-3 w-3" /> {mockVendor.category}
                  </span>
                  <span className="flex items-center gap-1">
                    <Star className="h-3 w-3 text-yellow-400" /> {mockVendor.rating}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge className={getTierColor(mockVendor.tier)}>{mockVendor.tier} Partner</Badge>
              <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                <CheckCircle className="h-3 w-3 mr-1" /> {mockVendor.status}
              </Badge>
              <Button variant="outline" size="sm" className="text-white border-white/20 hover:bg-white/10" onClick={() => setProfileDialogOpen(true)}>
                <Settings className="h-4 w-4 mr-2" /> Edit Profile
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Orders</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockVendor.totalOrders}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20">
                <Package className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Completed</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockVendor.completedOrders}</p>
              </div>
              <div className="p-3 rounded-xl bg-green-50 dark:bg-green-900/20">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockVendor.pendingOrders}</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20">
                <Clock className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Revenue</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{formatCurrency(mockVendor.totalRevenue)}</p>
              </div>
              <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-900/20">
                <TrendingUp className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Outstanding</p>
                <p className="text-xl font-bold text-amber-600">{formatCurrency(mockVendor.outstandingAmount)}</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20">
                <Banknote className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="profile">Profile</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Performance Metrics */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Performance Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">On-Time Delivery</span>
                      <span className="font-semibold text-gray-900 dark:text-white">{performanceData.onTimeDelivery}%</span>
                    </div>
                    <Progress value={performanceData.onTimeDelivery} className="h-2" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Quality Rating</span>
                      <span className="font-semibold text-gray-900 dark:text-white">{performanceData.qualityRating}/5.0</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} className={cn("h-4 w-4", star <= Math.floor(performanceData.qualityRating) ? "text-yellow-400 fill-yellow-400" : "text-gray-300")} />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Order Completion</span>
                      <span className="font-semibold text-gray-900 dark:text-white">{performanceData.orderCompletion}%</span>
                    </div>
                    <Progress value={performanceData.orderCompletion} className="h-2" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Avg Response Time</span>
                      <span className="font-semibold text-gray-900 dark:text-white">{performanceData.responseTime}</span>
                    </div>
                    <Progress value={75} className="h-2" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Credit Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Credit Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <p className="text-sm text-blue-600">Credit Limit</p>
                  <p className="text-xl font-bold text-blue-700 dark:text-blue-400">{formatCurrency(mockVendor.creditLimit)}</p>
                </div>
                <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                  <p className="text-sm text-amber-600">Outstanding</p>
                  <p className="text-xl font-bold text-amber-700 dark:text-amber-400">{formatCurrency(mockVendor.outstandingAmount)}</p>
                </div>
                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <p className="text-sm text-green-600">Available Credit</p>
                  <p className="text-xl font-bold text-green-700 dark:text-green-400">{formatCurrency(mockVendor.creditLimit - mockVendor.outstandingAmount)}</p>
                </div>
                <div className="text-sm text-gray-500">
                  <p>Credit Terms: {mockVendor.creditDays} days</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Orders */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Recent Orders</CardTitle>
              <Button variant="link" onClick={() => setActiveTab('orders')}>
                View All <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Order ID</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockOrders.slice(0, 4).map((order) => (
                    <TableRow key={order.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{order.id}</TableCell>
                      <TableCell>{order.project}</TableCell>
                      <TableCell>{order.item}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(order.amount)}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(order.status)}>{order.status.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" onClick={() => { setSelectedOrder(order); setOrderDetailOpen(true); }}>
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

        {/* Orders Tab */}
        <TabsContent value="orders" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Purchase Orders</CardTitle>
              <div className="flex gap-2">
                <select className="h-9 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm">
                  <option value="all">All Status</option>
                  <option value="PENDING">Pending</option>
                  <option value="PROCESSING">Processing</option>
                  <option value="IN_TRANSIT">In Transit</option>
                  <option value="DELIVERED">Delivered</option>
                </select>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Order ID</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Delivery Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockOrders.map((order) => (
                    <TableRow key={order.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{order.id}</TableCell>
                      <TableCell>{order.project}</TableCell>
                      <TableCell>{order.item}</TableCell>
                      <TableCell>{order.quantity}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(order.amount)}</TableCell>
                      <TableCell>{formatDate(order.deliveryDate)}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(order.status)}>{order.status.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => { setSelectedOrder(order); setOrderDetailOpen(true); }}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          {order.status === 'DELIVERED' && (
                            <Button variant="ghost" size="sm" onClick={() => setInvoiceDialogOpen(true)}>
                              <FileText className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Payment History</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>Payment ID</TableHead>
                      <TableHead>Invoice</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockPayments.map((payment) => (
                      <TableRow key={payment.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell className="font-medium">{payment.id}</TableCell>
                        <TableCell>{payment.invoice}</TableCell>
                        <TableCell className="font-medium">{formatCurrency(payment.amount)}</TableCell>
                        <TableCell>{formatDate(payment.paidDate || payment.expectedDate || '')}</TableCell>
                        <TableCell>{payment.method}</TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(payment.status)}>{payment.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Bank Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Bank Name</p>
                  <p className="font-medium text-gray-900 dark:text-white">HDFC Bank</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Account Number</p>
                  <p className="font-medium text-gray-900 dark:text-white">XXXX XXXX 4521</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">IFSC Code</p>
                  <p className="font-medium text-gray-900 dark:text-white">HDFC0001234</p>
                </div>
                <Button variant="outline" className="w-full">
                  <Settings className="h-4 w-4 mr-2" /> Update Bank Details
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>My Documents</CardTitle>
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
                      <TableCell><Badge variant="outline">{doc.category}</Badge></TableCell>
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

        {/* Profile Tab */}
        <TabsContent value="profile" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Company Profile</CardTitle>
              <CardDescription>Manage your business information</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <Label>Company Name</Label>
                    <Input defaultValue={mockVendor.companyName} />
                  </div>
                  <div>
                    <Label>Trade Name</Label>
                    <Input defaultValue={mockVendor.tradeName} />
                  </div>
                  <div>
                    <Label>Email</Label>
                    <Input defaultValue={mockVendor.email} type="email" />
                  </div>
                  <div>
                    <Label>Phone</Label>
                    <Input defaultValue={mockVendor.phone} />
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <Label>GST Number</Label>
                    <Input defaultValue={mockVendor.gstNumber} />
                  </div>
                  <div>
                    <Label>Address</Label>
                    <Textarea defaultValue={mockVendor.address} rows={3} />
                  </div>
                  <div>
                    <Label>Category</Label>
                    <Input defaultValue={mockVendor.category} disabled />
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <Button variant="outline">Cancel</Button>
                <Button>Save Changes</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Order Detail Dialog */}
      <Dialog open={orderDetailOpen} onOpenChange={setOrderDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
            <DialogDescription>{selectedOrder?.id}</DialogDescription>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Project</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedOrder.project}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Item</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedOrder.item}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Quantity</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedOrder.quantity}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Amount</p>
                  <p className="font-medium text-gray-900 dark:text-white">{formatCurrency(selectedOrder.amount)}</p>
                </div>
              </div>
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-blue-600">Status</span>
                  <Badge className={getStatusColor(selectedOrder.status)}>{selectedOrder.status.replace('_', ' ')}</Badge>
                </div>
              </div>
              <div className="text-sm text-gray-500">
                <p>Order Date: {formatDate(selectedOrder.date)}</p>
                <p>Expected Delivery: {formatDate(selectedOrder.deliveryDate)}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOrderDetailOpen(false)}>Close</Button>
            {selectedOrder?.status === 'PENDING' && (
              <Button>Accept Order</Button>
            )}
            {selectedOrder?.status === 'IN_TRANSIT' && (
              <Button>Mark Delivered</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Invoice Dialog */}
      <Dialog open={invoiceDialogOpen} onOpenChange={setInvoiceDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Generate Invoice</DialogTitle>
            <DialogDescription>Create invoice for delivered order</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Invoice Number</Label>
              <Input placeholder="INV-2024-XXXX" />
            </div>
            <div className="space-y-2">
              <Label>Invoice Date</Label>
              <Input type="date" />
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea placeholder="Additional notes..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInvoiceDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setInvoiceDialogOpen(true)}>Generate Invoice</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default VendorPortal;
