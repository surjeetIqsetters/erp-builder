'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { UniversalTable, ColumnDef, TableAction } from '@/components/erp/common/UniversalTable';
import {
  Building2, Plus, Eye, Edit, Trash2, RefreshCw, IndianRupee,
  FileText, Package, Star, AlertTriangle, CheckCircle, Clock,
  Truck, Phone, Mail, MapPin, Globe, CreditCard, Briefcase,
  Award, TrendingUp, XCircle, Loader2, Search
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Types
interface VendorCategory {
  id: string;
  name: string;
  code: string;
}

interface VendorUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
}

interface VendorProfile {
  id: string;
  vendorCode: string;
  vendorType: string;
  companyName?: string;
  tradeName?: string;
  gstNumber?: string;
  status: string;
  verificationStatus: string;
  overallRating: number;
  contactPerson?: string;
  city?: string;
  state?: string;
  totalPurchaseValue: number;
  outstandingAmount: number;
  totalOrders: number;
  completedOrders: number;
  user: VendorUser;
  category?: VendorCategory;
}

// Status configuration
const STATUS_CONFIG: Record<string, { label: string; color: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  'PENDING': { label: 'Pending', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', variant: 'outline' },
  'VERIFIED': { label: 'Verified', color: 'bg-blue-100 text-blue-800 border-blue-200', variant: 'outline' },
  'ACTIVE': { label: 'Active', color: 'bg-green-100 text-green-800 border-green-200', variant: 'outline' },
  'SUSPENDED': { label: 'Suspended', color: 'bg-orange-100 text-orange-800 border-orange-200', variant: 'secondary' },
  'BLACKLISTED': { label: 'Blacklisted', color: 'bg-red-100 text-red-800 border-red-200', variant: 'destructive' },
};

const VENDOR_TYPES = [
  { value: 'INDIVIDUAL', label: 'Individual' },
  { value: 'PROPRIETORSHIP', label: 'Proprietorship' },
  { value: 'PARTNERSHIP', label: 'Partnership' },
  { value: 'PRIVATE_LIMITED', label: 'Private Limited' },
  { value: 'PUBLIC_LIMITED', label: 'Public Limited' },
];

// Column definitions
const getVendorColumns = (): ColumnDef<VendorProfile>[] => [
  {
    id: 'vendorCode',
    header: 'Vendor Code',
    accessor: 'vendorCode',
    type: 'text',
    sortable: true,
    filterable: true,
    width: 120,
    sticky: 'left',
  },
  {
    id: 'companyName',
    header: 'Company',
    accessor: (row) => row.companyName || row.tradeName || '-',
    type: 'text',
    sortable: true,
    filterable: true,
    width: 180,
  },
  {
    id: 'contactPerson',
    header: 'Contact',
    accessor: (row) => row.contactPerson || row.user?.name || '-',
    type: 'text',
    width: 150,
  },
  {
    id: 'vendorType',
    header: 'Type',
    accessor: (row) => VENDOR_TYPES.find(t => t.value === row.vendorType)?.label || row.vendorType,
    type: 'text',
    width: 120,
  },
  {
    id: 'category',
    header: 'Category',
    accessor: (row) => row.category?.name || '-',
    type: 'text',
    width: 120,
  },
  {
    id: 'city',
    header: 'Location',
    accessor: (row) => row.city && row.state ? `${row.city}, ${row.state}` : row.city || row.state || '-',
    type: 'text',
    width: 140,
  },
  {
    id: 'totalPurchaseValue',
    header: 'Total Purchase',
    accessor: 'totalPurchaseValue',
    type: 'currency',
    sortable: true,
    width: 130,
    align: 'right',
  },
  {
    id: 'outstandingAmount',
    header: 'Outstanding',
    accessor: 'outstandingAmount',
    type: 'currency',
    sortable: true,
    width: 120,
    align: 'right',
  },
  {
    id: 'overallRating',
    header: 'Rating',
    accessor: 'overallRating',
    type: 'custom',
    sortable: true,
    width: 100,
    align: 'center',
    cell: (value) => {
      const rating = Number(value) || 0;
      return (
        <div className="flex items-center justify-center gap-1">
          <Star className={cn("h-4 w-4", rating >= 4 ? "text-yellow-500 fill-yellow-500" : rating >= 3 ? "text-yellow-400" : "text-gray-300")} />
          <span className="font-medium">{rating.toFixed(1)}</span>
        </div>
      );
    },
  },
  {
    id: 'status',
    header: 'Status',
    accessor: 'status',
    type: 'status',
    sortable: true,
    filterable: true,
    width: 100,
    statusConfig: STATUS_CONFIG,
    filterOptions: Object.entries(STATUS_CONFIG).map(([value, config]) => ({
      label: config.label,
      value,
    })),
  },
];

export function VendorManagementPage() {
  // State
  const [vendors, setVendors] = useState<VendorProfile[]>([]);
  const [categories, setCategories] = useState<VendorCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    pending: 0,
    totalPurchaseValue: 0,
    outstandingAmount: 0,
    avgRating: 0,
  });
  
  // Filters
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedVendor, setSelectedVendor] = useState<VendorProfile | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [vendorToDelete, setVendorToDelete] = useState<VendorProfile | null>(null);
  const [saving, setSaving] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    email: '',
    phone: '',
    vendorType: 'PRIVATE_LIMITED',
    companyName: '',
    tradeName: '',
    contactPerson: '',
    contactDesignation: '',
    gstNumber: '',
    panNumber: '',
    cinNumber: '',
    msmeNumber: '',
    msmeType: '',
    categoryId: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
    website: '',
    bankAccountNumber: '',
    bankIfsc: '',
    bankName: '',
    bankBranch: '',
    creditLimit: '0',
    creditDays: '30',
    services: '',
    materials: '',
  });
  
  // Fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Build query params
      const params = new URLSearchParams();
      if (selectedStatus && selectedStatus !== 'all') {
        params.append('status', selectedStatus);
      }
      if (selectedType && selectedType !== 'all') {
        params.append('vendorType', selectedType);
      }
      if (searchQuery) {
        params.append('search', searchQuery);
      }
      
      const [vendorsRes, categoriesRes] = await Promise.all([
        fetch(`/api/v1/vendors?${params.toString()}`),
        fetch('/api/v1/crud?model=vendorcategory'),
      ]);
      
      const vendorsData = await vendorsRes.json();
      const categoriesData = await categoriesRes.json();
      
      if (vendorsData.success) {
        setVendors(vendorsData.data.vendors);
        setStats({
          total: vendorsData.data.stats.total,
          active: vendorsData.data.statusCounts?.ACTIVE || 0,
          pending: vendorsData.data.statusCounts?.PENDING || 0,
          totalPurchaseValue: vendorsData.data.stats.totalPurchaseValue,
          outstandingAmount: vendorsData.data.stats.outstandingAmount,
          avgRating: vendorsData.data.stats.avgRating,
        });
      }
      
      if (categoriesData.success) {
        setCategories(categoriesData.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedStatus, selectedType, searchQuery]);
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  // Handle create vendor
  const handleCreate = () => {
    setSelectedVendor(null);
    setFormData({
      email: '',
      phone: '',
      vendorType: 'PRIVATE_LIMITED',
      companyName: '',
      tradeName: '',
      contactPerson: '',
      contactDesignation: '',
      gstNumber: '',
      panNumber: '',
      cinNumber: '',
      msmeNumber: '',
      msmeType: '',
      categoryId: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India',
      website: '',
      bankAccountNumber: '',
      bankIfsc: '',
      bankName: '',
      bankBranch: '',
      creditLimit: '0',
      creditDays: '30',
      services: '',
      materials: '',
    });
    setFormMode('create');
    setFormOpen(true);
  };
  
  // Handle edit vendor
  const handleEdit = (vendor: VendorProfile) => {
    setSelectedVendor(vendor);
    setFormData({
      email: vendor.user?.email || '',
      phone: vendor.user?.phone || '',
      vendorType: vendor.vendorType || 'PRIVATE_LIMITED',
      companyName: vendor.companyName || '',
      tradeName: vendor.tradeName || '',
      contactPerson: vendor.contactPerson || '',
      contactDesignation: '',
      gstNumber: vendor.gstNumber || '',
      panNumber: '',
      cinNumber: '',
      msmeNumber: '',
      msmeType: '',
      categoryId: vendor.category?.id || '',
      addressLine1: '',
      addressLine2: '',
      city: vendor.city || '',
      state: vendor.state || '',
      pincode: '',
      country: 'India',
      website: '',
      bankAccountNumber: '',
      bankIfsc: '',
      bankName: '',
      bankBranch: '',
      creditLimit: '0',
      creditDays: '30',
      services: '',
      materials: '',
    });
    setFormMode('edit');
    setFormOpen(true);
  };
  
  // Handle view vendor
  const handleView = (vendor: VendorProfile) => {
    setSelectedVendor(vendor);
    setFormMode('view');
    setFormOpen(true);
  };
  
  // Handle delete vendor
  const handleDelete = (vendor: VendorProfile) => {
    setVendorToDelete(vendor);
    setDeleteConfirmOpen(true);
  };
  
  // Confirm delete
  const confirmDelete = async () => {
    if (!vendorToDelete) return;
    
    try {
      const response = await fetch(`/api/v1/vendors/${vendorToDelete.id}`, {
        method: 'DELETE',
      });
      
      const data = await response.json();
      
      if (data.success) {
        setVendors(prev => prev.filter(v => v.id !== vendorToDelete.id));
        setDeleteConfirmOpen(false);
        setVendorToDelete(null);
      }
    } catch (error) {
      console.error('Error deleting vendor:', error);
    }
  };
  
  // Handle form submit
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const url = selectedVendor 
        ? `/api/v1/vendors/${selectedVendor.id}`
        : '/api/v1/vendors';
      
      const method = selectedVendor ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      
      const data = await response.json();
      
      if (data.success) {
        fetchData();
        setFormOpen(false);
        setSelectedVendor(null);
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      console.error('Error saving vendor:', error);
    } finally {
      setSaving(false);
    }
  };
  
  // Table actions
  const tableActions: TableAction<VendorProfile>[] = [
    {
      id: 'view',
      label: 'View Details',
      icon: <Eye className="h-4 w-4 mr-2" />,
      onClick: handleView,
    },
    {
      id: 'edit',
      label: 'Edit',
      icon: <Edit className="h-4 w-4 mr-2" />,
      onClick: handleEdit,
      show: (row) => row.status !== 'BLACKLISTED',
    },
    {
      id: 'delete',
      label: 'Blacklist',
      icon: <Trash2 className="h-4 w-4 mr-2" />,
      onClick: handleDelete,
      variant: 'destructive',
      show: (row) => row.status !== 'BLACKLISTED',
    },
  ];
  
  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(value);
  };
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Building2 className="h-7 w-7" />
            Vendor Management
          </h1>
          <p className="text-gray-500 mt-1">
            Manage vendors, suppliers, and service providers
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchData}>
            <RefreshCw className={cn("h-4 w-4 mr-2", loading && "animate-spin")} />
            Refresh
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Add Vendor
          </Button>
        </div>
      </div>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Vendors</p>
                <p className="text-2xl font-bold">{stats.total.toLocaleString()}</p>
              </div>
              <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Building2 className="h-6 w-6 text-blue-600" />
              </div>
            </div>
            <div className="mt-2 flex items-center gap-4 text-sm">
              <span className="text-green-600">{stats.active} Active</span>
              <span className="text-yellow-600">{stats.pending} Pending</span>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Purchase</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(stats.totalPurchaseValue)}
                </p>
              </div>
              <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
                <Package className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Outstanding</p>
                <p className="text-2xl font-bold text-amber-600">
                  {formatCurrency(stats.outstandingAmount)}
                </p>
              </div>
              <div className="h-12 w-12 bg-amber-100 rounded-full flex items-center justify-center">
                <IndianRupee className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Avg Rating</p>
                <p className="text-2xl font-bold flex items-center gap-1">
                  <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                  {stats.avgRating.toFixed(1)}
                </p>
              </div>
              <div className="h-12 w-12 bg-yellow-100 rounded-full flex items-center justify-center">
                <Award className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Filters */}
      <Card>
        <CardContent className="py-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by company, code, GST..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {Object.entries(STATUS_CONFIG).map(([value, config]) => (
                  <SelectItem key={value} value={value}>
                    {config.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={selectedType} onValueChange={setSelectedType}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {VENDOR_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
      
      {/* Data Table */}
      <Card>
        <CardContent className="pt-6">
          <UniversalTable
            data={vendors}
            columns={getVendorColumns()}
            actions={tableActions}
            loading={loading}
            config={{
              enableSearch: false,
              enableFilter: true,
              enableSort: true,
              enablePagination: true,
              enableSelection: true,
              enableColumnToggle: true,
              enableExport: true,
              enableRowActions: true,
              pageSize: 20,
              stickyHeader: true,
              emptyMessage: 'No vendors found',
            }}
            onRowClick={handleView}
            onRowDoubleClick={handleEdit}
            searchPlaceholder="Search vendors..."
            exportFilename="vendors-export"
          />
        </CardContent>
      </Card>
      
      {/* Vendor Form Modal */}
      <Dialog open={formOpen} onOpenChange={(isOpen) => !isOpen && setFormOpen(false)}>
        <DialogContent className="max-w-4xl max-h-[95vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              {formMode === 'create' ? 'Add New Vendor' : formMode === 'edit' ? 'Edit Vendor' : 'Vendor Details'}
            </DialogTitle>
            <DialogDescription>
              {formMode === 'create' 
                ? 'Fill in the details to add a new vendor' 
                : formMode === 'edit' 
                  ? 'Update the vendor details' 
                  : 'View vendor details'}
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleFormSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 dark:text-white">Basic Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="vendor@company.com"
                    disabled={formMode === 'view'}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    disabled={formMode === 'view'}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="vendorType">Vendor Type *</Label>
                  <Select
                    value={formData.vendorType}
                    onValueChange={(v) => setFormData({ ...formData, vendorType: v })}
                    disabled={formMode === 'view'}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {VENDOR_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="categoryId">Category</Label>
                  <Select
                    value={formData.categoryId}
                    onValueChange={(v) => setFormData({ ...formData, categoryId: v })}
                    disabled={formMode === 'view'}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NO_CATEGORY">No Category</SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input
                    id="companyName"
                    value={formData.companyName}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    placeholder="ABC Constructions Pvt Ltd"
                    disabled={formMode === 'view'}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="tradeName">Trade Name</Label>
                  <Input
                    id="tradeName"
                    value={formData.tradeName}
                    onChange={(e) => setFormData({ ...formData, tradeName: e.target.value })}
                    placeholder="ABC Builders"
                    disabled={formMode === 'view'}
                  />
                </div>
              </div>
            </div>
            
            {/* Contact Details */}
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 dark:text-white">Contact Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contactPerson">Contact Person</Label>
                  <Input
                    id="contactPerson"
                    value={formData.contactPerson}
                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                    placeholder="John Doe"
                    disabled={formMode === 'view'}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    placeholder="https://www.company.com"
                    disabled={formMode === 'view'}
                  />
                </div>
              </div>
            </div>
            
            {/* GST & Registration */}
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 dark:text-white">GST & Registration</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="gstNumber">GST Number</Label>
                  <Input
                    id="gstNumber"
                    value={formData.gstNumber}
                    onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                    placeholder="22AAAAA0000A1Z5"
                    disabled={formMode === 'view'}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="panNumber">PAN Number</Label>
                  <Input
                    id="panNumber"
                    value={formData.panNumber}
                    onChange={(e) => setFormData({ ...formData, panNumber: e.target.value })}
                    placeholder="AAAAA0000A"
                    disabled={formMode === 'view'}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="cinNumber">CIN Number</Label>
                  <Input
                    id="cinNumber"
                    value={formData.cinNumber}
                    onChange={(e) => setFormData({ ...formData, cinNumber: e.target.value })}
                    placeholder="U12345MH2020PTC123456"
                    disabled={formMode === 'view'}
                  />
                </div>
              </div>
            </div>
            
            {/* Address */}
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 dark:text-white">Address</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="addressLine1">Address Line 1</Label>
                  <Input
                    id="addressLine1"
                    value={formData.addressLine1}
                    onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
                    placeholder="123, Industrial Area"
                    disabled={formMode === 'view'}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="Mumbai"
                    disabled={formMode === 'view'}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    placeholder="Maharashtra"
                    disabled={formMode === 'view'}
                  />
                </div>
              </div>
            </div>
            
            {/* Bank Details */}
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 dark:text-white">Bank Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="bankName">Bank Name</Label>
                  <Input
                    id="bankName"
                    value={formData.bankName}
                    onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                    placeholder="State Bank of India"
                    disabled={formMode === 'view'}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="bankAccountNumber">Account Number</Label>
                  <Input
                    id="bankAccountNumber"
                    value={formData.bankAccountNumber}
                    onChange={(e) => setFormData({ ...formData, bankAccountNumber: e.target.value })}
                    placeholder="1234567890"
                    disabled={formMode === 'view'}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="bankIfsc">IFSC Code</Label>
                  <Input
                    id="bankIfsc"
                    value={formData.bankIfsc}
                    onChange={(e) => setFormData({ ...formData, bankIfsc: e.target.value })}
                    placeholder="SBIN0001234"
                    disabled={formMode === 'view'}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="bankBranch">Branch</Label>
                  <Input
                    id="bankBranch"
                    value={formData.bankBranch}
                    onChange={(e) => setFormData({ ...formData, bankBranch: e.target.value })}
                    placeholder="Andheri West"
                    disabled={formMode === 'view'}
                  />
                </div>
              </div>
            </div>
            
            {formMode !== 'view' && (
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      {formMode === 'create' ? 'Create Vendor' : 'Save Changes'}
                    </>
                  )}
                </Button>
              </DialogFooter>
            )}
          </form>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Blacklist Vendor</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to blacklist <strong>{vendorToDelete?.companyName || vendorToDelete?.vendorCode}</strong>?
              This action will prevent them from receiving new orders.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              Blacklist
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default VendorManagementPage;
