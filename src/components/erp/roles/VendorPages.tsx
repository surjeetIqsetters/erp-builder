'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle 
} from '@/components/ui/dialog';
import { 
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, 
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle 
} from '@/components/ui/alert-dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Building2, Package, FileText, IndianRupee, Star, Clock,
  TrendingUp, AlertTriangle, CheckCircle, Truck, Calendar,
  Phone, Mail, MapPin, Globe, CreditCard, Briefcase, Award,
  XCircle, Loader2, Search, Eye, Edit, Upload, Download,
  Plus, Filter, RefreshCw, ChevronRight, FileCheck, X,
  Shield, Ban, ExternalLink, BarChart3, PieChart, LineChart
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart as RechartsPieChart, Pie, Cell
} from 'recharts';

// ============================================
// Types
// ============================================

interface VendorUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
}

interface VendorCategory {
  id: string;
  name: string;
  code: string;
}

interface VendorDocument {
  id: string;
  name: string;
  type: string;
  status: 'VERIFIED' | 'PENDING' | 'REJECTED';
  uploadedAt: string;
}

interface VendorProfile {
  id: string;
  vendorCode: string;
  vendorType: string;
  companyName?: string;
  tradeName?: string;
  gstNumber?: string;
  panNumber?: string;
  cinNumber?: string;
  contactPerson?: string;
  contactDesignation?: string;
  alternatePhone?: string;
  website?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  bankName?: string;
  bankBranch?: string;
  status: string;
  verificationStatus: string;
  verifiedAt?: string;
  totalOrders: number;
  completedOrders: number;
  pendingOrders: number;
  onTimeDeliveryRate: number;
  qualityRating: number;
  overallRating: number;
  totalPurchaseValue: number;
  totalPaidAmount: number;
  outstandingAmount: number;
  creditLimit: number;
  creditDays: number;
  services?: string[];
  materials?: string[];
  gstCompliance?: string;
  createdAt: string;
  user: VendorUser;
  category?: VendorCategory;
  documents?: VendorDocument[];
}

interface PurchaseOrder {
  id: string;
  poNumber: string;
  poDate: string;
  poType: string;
  subject: string;
  description?: string;
  deliveryDate?: string;
  actualDeliveryDate?: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: string;
  project?: { id: string; name: string; code: string };
  items?: { description: string; quantity: number; unit: string; rate: number; amount: number }[];
  termsAndConditions?: string;
  paymentTerms?: string;
  deliveryAddress?: string;
  createdAt: string;
}

interface VendorInvoice {
  id: string;
  invoiceNumber: string;
  gstInvoiceNumber?: string;
  invoiceDate: string;
  dueDate: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: string;
  paidAmount: number;
  paymentDate?: string;
  paymentReference?: string;
  purchaseOrder?: {
    id: string;
    poNumber: string;
    subject: string;
    project?: { id: string; name: string };
  };
  attachmentUrl?: string;
  notes?: string;
  rejectionReason?: string;
  createdAt: string;
}

interface VendorContract {
  id: string;
  contractNumber: string;
  contractType: string;
  title: string;
  description?: string;
  scopeOfWork?: string;
  startDate: string;
  endDate: string;
  contractValue: number;
  currency: string;
  status: string;
  termsAndConditions?: string;
  paymentTerms?: string;
  contractDocument?: string;
  autoRenewal: boolean;
  renewalNoticeDays?: number;
  daysRemaining: number;
  renewalAlert?: string;
  totalOrdersUnderContract?: number;
  totalValueDelivered?: number;
  createdAt: string;
}

interface PerformanceData {
  summary: {
    overallRating: number;
    qualityRating: number;
    deliveryRating: number;
    communicationRating: number;
    pricingRating: number;
    totalOrders: number;
    onTimeDeliveries: number;
    onTimeDeliveryRate: number;
    averageResponseTime: string;
    totalValue: number;
    disputedAmount: number;
  };
  ratings: { rating: number; count: number; percentage: number }[];
  monthlyTrend: { month: string; orders: number; onTimeDelivery: number; quality: number; rating: number }[];
  reviews: {
    id: string;
    project: string;
    poNumber?: string;
    reviewDate: string;
    qualityRating: number;
    deliveryRating: number;
    communicationRating: number;
    overallRating: number;
    comments?: string;
    reviewer?: string;
    reviewerRole?: string;
  }[];
  categories: { name: string; score: number; maxScore: number; trend: string; change?: string }[];
  recentIssues?: { date: string; type: string; description: string; resolution?: string; status: string }[];
}

// ============================================
// Status Configuration
// ============================================

const VERIFICATION_STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  'PENDING': { label: 'Pending', color: 'bg-yellow-100 text-yellow-800', icon: <Clock className="h-4 w-4" /> },
  'IN_PROGRESS': { label: 'In Progress', color: 'bg-blue-100 text-blue-800', icon: <Loader2 className="h-4 w-4 animate-spin" /> },
  'VERIFIED': { label: 'Verified', color: 'bg-green-100 text-green-800', icon: <CheckCircle className="h-4 w-4" /> },
  'REJECTED': { label: 'Rejected', color: 'bg-red-100 text-red-800', icon: <XCircle className="h-4 w-4" /> },
};

const PO_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  'DRAFT': { label: 'Draft', color: 'bg-gray-100 text-gray-800' },
  'PENDING_APPROVAL': { label: 'Pending Approval', color: 'bg-yellow-100 text-yellow-800' },
  'APPROVED': { label: 'Approved', color: 'bg-blue-100 text-blue-800' },
  'ISSUED': { label: 'Issued', color: 'bg-indigo-100 text-indigo-800' },
  'IN_PROGRESS': { label: 'In Progress', color: 'bg-cyan-100 text-cyan-800' },
  'PARTIALLY_RECEIVED': { label: 'Partially Received', color: 'bg-orange-100 text-orange-800' },
  'COMPLETED': { label: 'Completed', color: 'bg-green-100 text-green-800' },
  'CANCELLED': { label: 'Cancelled', color: 'bg-red-100 text-red-800' },
};

const INVOICE_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  'DRAFT': { label: 'Draft', color: 'bg-gray-100 text-gray-800' },
  'SUBMITTED': { label: 'Submitted', color: 'bg-blue-100 text-blue-800' },
  'VERIFIED': { label: 'Verified', color: 'bg-indigo-100 text-indigo-800' },
  'APPROVED': { label: 'Approved', color: 'bg-cyan-100 text-cyan-800' },
  'PAID': { label: 'Paid', color: 'bg-green-100 text-green-800' },
  'PARTIALLY_PAID': { label: 'Partially Paid', color: 'bg-orange-100 text-orange-800' },
  'REJECTED': { label: 'Rejected', color: 'bg-red-100 text-red-800' },
  'OVERDUE': { label: 'Overdue', color: 'bg-red-200 text-red-900' },
};

const CONTRACT_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  'DRAFT': { label: 'Draft', color: 'bg-gray-100 text-gray-800' },
  'ACTIVE': { label: 'Active', color: 'bg-green-100 text-green-800' },
  'EXPIRED': { label: 'Expired', color: 'bg-red-100 text-red-800' },
  'TERMINATED': { label: 'Terminated', color: 'bg-gray-200 text-gray-900' },
  'RENEWED': { label: 'Renewed', color: 'bg-blue-100 text-blue-800' },
};

const VENDOR_TYPES: Record<string, string> = {
  'INDIVIDUAL': 'Individual',
  'PROPRIETORSHIP': 'Proprietorship',
  'PARTNERSHIP': 'Partnership',
  'PRIVATE_LIMITED': 'Private Limited',
  'PUBLIC_LIMITED': 'Public Limited',
};

const CHART_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

// ============================================
// Utility Functions
// ============================================

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
};

const formatDate = (dateStr: string | Date) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatShortDate = (dateStr: string | Date) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

// ============================================
// Vendor Profile Page
// ============================================

export function VendorProfilePage() {
  const [profile, setProfile] = useState<VendorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<Record<string, string>>({});

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/vendor/profile');
      const data = await response.json();
      if (data.success) {
        setProfile(data.data);
        setFormData({
          companyName: data.data.companyName || '',
          tradeName: data.data.tradeName || '',
          contactPerson: data.data.contactPerson || '',
          contactDesignation: data.data.contactDesignation || '',
          alternatePhone: data.data.alternatePhone || '',
          website: data.data.website || '',
          addressLine1: data.data.addressLine1 || '',
          addressLine2: data.data.addressLine2 || '',
          city: data.data.city || '',
          state: data.data.state || '',
          pincode: data.data.pincode || '',
          bankAccountNumber: data.data.bankAccountNumber || '',
          bankIfsc: data.data.bankIfsc || '',
          bankName: data.data.bankName || '',
          bankBranch: data.data.bankBranch || '',
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch('/api/vendor/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (data.success) {
        setProfile(prev => prev ? { ...prev, ...formData } : null);
        setEditing(false);
      }
    } catch (error) {
      console.error('Error saving profile:', error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <Card>
        <CardContent className="pt-6 text-center text-muted-foreground">
          Profile not found
        </CardContent>
      </Card>
    );
  }

  const verificationStatus = VERIFICATION_STATUS_CONFIG[profile.verificationStatus] || VERIFICATION_STATUS_CONFIG['PENDING'];

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card className="bg-gradient-to-r from-blue-600 to-blue-800 text-white">
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 border-2 border-white/20">
                <AvatarFallback className="bg-blue-500 text-white text-xl">
                  {profile.companyName?.charAt(0) || profile.user.name?.charAt(0) || 'V'}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl font-bold">{profile.companyName || profile.tradeName || 'Vendor'}</h1>
                <p className="text-blue-100">{profile.vendorCode} • {VENDOR_TYPES[profile.vendorType] || profile.vendorType}</p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge className={cn('text-xs', verificationStatus.color)}>
                    {verificationStatus.icon}
                    <span className="ml-1">{verificationStatus.label}</span>
                  </Badge>
                  {profile.category && (
                    <Badge variant="outline" className="text-xs border-white/30 text-white">
                      {profile.category.name}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-1 text-yellow-300">
                <Star className="h-5 w-5 fill-yellow-300" />
                <span className="text-xl font-bold">{profile.overallRating.toFixed(1)}</span>
              </div>
              <p className="text-blue-100 text-sm">Overall Rating</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Orders</p>
                <p className="text-xl font-bold">{profile.totalOrders}</p>
              </div>
              <Package className="h-8 w-8 text-blue-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">On-Time Delivery</p>
                <p className="text-xl font-bold text-green-600">{profile.onTimeDeliveryRate}%</p>
              </div>
              <Truck className="h-8 w-8 text-green-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Purchase</p>
                <p className="text-xl font-bold">{formatCurrency(profile.totalPurchaseValue)}</p>
              </div>
              <IndianRupee className="h-8 w-8 text-emerald-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Outstanding</p>
                <p className="text-xl font-bold text-amber-600">{formatCurrency(profile.outstandingAmount)}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-amber-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Business Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Business Information */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Business Information
                </CardTitle>
                <CardDescription>Your company details</CardDescription>
              </div>
              {!editing && (
                <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {editing ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Company Name</Label>
                      <Input
                        value={formData.companyName}
                        onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Trade Name</Label>
                      <Input
                        value={formData.tradeName}
                        onChange={(e) => setFormData({ ...formData, tradeName: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Contact Person</Label>
                      <Input
                        value={formData.contactPerson}
                        onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Designation</Label>
                      <Input
                        value={formData.contactDesignation}
                        onChange={(e) => setFormData({ ...formData, contactDesignation: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Alternate Phone</Label>
                      <Input
                        value={formData.alternatePhone}
                        onChange={(e) => setFormData({ ...formData, alternatePhone: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Website</Label>
                      <Input
                        value={formData.website}
                        onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                    <Button onClick={handleSave} disabled={saving}>
                      {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      Save Changes
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Company Name</p>
                      <p className="font-medium">{profile.companyName || '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Trade Name</p>
                      <p className="font-medium">{profile.tradeName || '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Contact Person</p>
                      <p className="font-medium">{profile.contactPerson || '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Designation</p>
                      <p className="font-medium">{profile.contactDesignation || '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Email</p>
                      <p className="font-medium flex items-center gap-1">
                        <Mail className="h-4 w-4" />
                        {profile.user.email}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Phone</p>
                      <p className="font-medium flex items-center gap-1">
                        <Phone className="h-4 w-4" />
                        {profile.user.phone || '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Website</p>
                      <p className="font-medium">
                        {profile.website ? (
                          <a href={profile.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                            <Globe className="h-4 w-4" />
                            {profile.website}
                          </a>
                        ) : '-'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Registration Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Registration Details
              </CardTitle>
              <CardDescription>GST, PAN, and other registration numbers</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">GST Number</p>
                  <p className="font-medium font-mono">{profile.gstNumber || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">PAN Number</p>
                  <p className="font-medium font-mono">{profile.panNumber || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">CIN Number</p>
                  <p className="font-medium font-mono">{profile.cinNumber || '-'}</p>
                </div>
              </div>
              <Separator className="my-4" />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">GST Compliance Status</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge className={profile.gstCompliance === 'COMPLIANT' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}>
                      {profile.gstCompliance === 'COMPLIANT' ? <CheckCircle className="h-3 w-3 mr-1" /> : <AlertTriangle className="h-3 w-3 mr-1" />}
                      {profile.gstCompliance || 'Unknown'}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Address */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Address
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                {[profile.addressLine1, profile.addressLine2, profile.city, profile.state, profile.pincode].filter(Boolean).join(', ')}
              </p>
              <p className="text-sm text-muted-foreground">{profile.country}</p>
            </CardContent>
          </Card>

          {/* Bank Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Bank Details
              </CardTitle>
              <CardDescription>Payment will be made to this account</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Bank Name</p>
                  <p className="font-medium">{profile.bankName || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Branch</p>
                  <p className="font-medium">{profile.bankBranch || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Account Number</p>
                  <p className="font-medium font-mono">{profile.bankAccountNumber ? `XXXX XXXX ${profile.bankAccountNumber.slice(-4)}` : '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">IFSC Code</p>
                  <p className="font-medium font-mono">{profile.bankIfsc || '-'}</p>
                </div>
              </div>
              <Separator className="my-4" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Credit Limit</p>
                  <p className="font-medium">{formatCurrency(profile.creditLimit)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Credit Days</p>
                  <p className="font-medium">{profile.creditDays} days</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Documents & Status */}
        <div className="space-y-6">
          {/* Verification Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileCheck className="h-5 w-5" />
                Verification Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Status</span>
                  <Badge className={verificationStatus.color}>
                    {verificationStatus.icon}
                    <span className="ml-1">{verificationStatus.label}</span>
                  </Badge>
                </div>
                {profile.verifiedAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Verified On</span>
                    <span className="text-sm">{formatDate(profile.verifiedAt)}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Documents */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Documents
              </CardTitle>
              <CardDescription>Uploaded verification documents</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {profile.documents?.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">{doc.name}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(doc.uploadedAt)}</p>
                      </div>
                    </div>
                    <Badge className={doc.status === 'VERIFIED' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                      {doc.status}
                    </Badge>
                  </div>
                ))}
                <Button variant="outline" className="w-full" size="sm">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Document
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Services & Materials */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="h-5 w-5" />
                Services & Materials
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {profile.services && profile.services.length > 0 && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Services Offered</p>
                    <div className="flex flex-wrap gap-2">
                      {profile.services.map((s, i) => (
                        <Badge key={i} variant="secondary">{s}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {profile.materials && profile.materials.length > 0 && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Materials Supplied</p>
                    <div className="flex flex-wrap gap-2">
                      {profile.materials.map((m, i) => (
                        <Badge key={i} variant="outline">{m}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ============================================
// Purchase Orders Page
// ============================================

export function VendorPurchaseOrdersPage() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [stats, setStats] = useState({ total: 0, totalAmount: 0, pending: 0, inProgress: 0, completed: 0 });

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedStatus !== 'all') {
        params.append('status', selectedStatus);
      }
      const response = await fetch(`/api/vendor/purchase-orders?${params.toString()}`);
      const data = await response.json();
      if (data.success) {
        setOrders(data.data.purchaseOrders);
        setStats(data.data.stats);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedStatus]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleViewOrder = (order: PurchaseOrder) => {
    setSelectedOrder(order);
    setDetailOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Total Orders</p>
            <p className="text-xl font-bold">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Total Value</p>
            <p className="text-xl font-bold">{formatCurrency(stats.totalAmount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Pending</p>
            <p className="text-xl font-bold text-yellow-600">{stats.pending}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">In Progress</p>
            <p className="text-xl font-bold text-blue-600">{stats.inProgress}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Completed</p>
            <p className="text-xl font-bold text-green-600">{stats.completed}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  {Object.entries(PO_STATUS_CONFIG).map(([key, config]) => (
                    <SelectItem key={key} value={key}>{config.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" size="sm" onClick={fetchOrders}>
              <RefreshCw className={cn("h-4 w-4 mr-2", loading && "animate-spin")} />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Orders List */}
      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No purchase orders found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div 
                  key={order.id} 
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                  onClick={() => handleViewOrder(order)}
                >
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <Package className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium">{order.poNumber}</p>
                      <p className="text-sm text-muted-foreground">{order.subject}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {order.project && (
                          <span className="text-xs text-muted-foreground">{order.project.name}</span>
                        )}
                        <span className="text-xs text-muted-foreground">• {formatDate(order.poDate)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatCurrency(order.totalAmount)}</p>
                    <Badge className={cn('mt-1', PO_STATUS_CONFIG[order.status]?.color || 'bg-gray-100')}>
                      {PO_STATUS_CONFIG[order.status]?.label || order.status}
                    </Badge>
                    <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      Due: {order.deliveryDate ? formatDate(order.deliveryDate) : 'N/A'}
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Order Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Purchase Order Details
            </DialogTitle>
            <DialogDescription>
              {selectedOrder?.poNumber} - {selectedOrder?.subject}
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-6">
              {/* Header Info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">PO Number</p>
                  <p className="font-medium">{selectedOrder.poNumber}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">PO Date</p>
                  <p className="font-medium">{formatDate(selectedOrder.poDate)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">PO Type</p>
                  <p className="font-medium">{selectedOrder.poType}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <Badge className={PO_STATUS_CONFIG[selectedOrder.status]?.color}>
                    {PO_STATUS_CONFIG[selectedOrder.status]?.label}
                  </Badge>
                </div>
              </div>

              {selectedOrder.project && (
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground">Project</p>
                  <p className="font-medium">{selectedOrder.project.name} ({selectedOrder.project.code})</p>
                </div>
              )}

              {/* Items */}
              {selectedOrder.items && selectedOrder.items.length > 0 && (
                <div>
                  <h4 className="font-medium mb-3">Items</h4>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="text-left p-3">Description</th>
                          <th className="text-right p-3">Qty</th>
                          <th className="text-right p-3">Unit</th>
                          <th className="text-right p-3">Rate</th>
                          <th className="text-right p-3">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedOrder.items.map((item, i) => (
                          <tr key={i} className="border-t">
                            <td className="p-3">{item.description}</td>
                            <td className="p-3 text-right">{item.quantity}</td>
                            <td className="p-3 text-right">{item.unit}</td>
                            <td className="p-3 text-right">{formatCurrency(item.rate)}</td>
                            <td className="p-3 text-right">{formatCurrency(item.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-muted/50">
                        <tr>
                          <td colSpan={4} className="p-3 text-right font-medium">Subtotal</td>
                          <td className="p-3 text-right">{formatCurrency(selectedOrder.subtotal)}</td>
                        </tr>
                        <tr>
                          <td colSpan={4} className="p-3 text-right">Tax (GST)</td>
                          <td className="p-3 text-right">{formatCurrency(selectedOrder.taxAmount)}</td>
                        </tr>
                        <tr className="border-t">
                          <td colSpan={4} className="p-3 text-right font-bold">Total</td>
                          <td className="p-3 text-right font-bold">{formatCurrency(selectedOrder.totalAmount)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}

              {/* Delivery Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Delivery Date</p>
                  <p className="font-medium">{selectedOrder.deliveryDate ? formatDate(selectedOrder.deliveryDate) : 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Delivery Address</p>
                  <p className="font-medium">{selectedOrder.deliveryAddress || 'N/A'}</p>
                </div>
              </div>

              {/* Terms */}
              {selectedOrder.termsAndConditions && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Terms & Conditions</p>
                  <p className="text-sm">{selectedOrder.termsAndConditions}</p>
                </div>
              )}

              {selectedOrder.paymentTerms && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Payment Terms</p>
                  <p className="text-sm">{selectedOrder.paymentTerms}</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-2">
                <Button variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================
// Invoices Page
// ============================================

export function VendorInvoicesPage() {
  const [invoices, setInvoices] = useState<VendorInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedInvoice, setSelectedInvoice] = useState<VendorInvoice | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({ total: 0, totalAmount: 0, paidAmount: 0, pendingAmount: 0 });
  const [formData, setFormData] = useState({
    poId: '',
    invoiceDate: '',
    dueDate: '',
    subtotal: '',
    taxAmount: '',
    totalAmount: '',
    gstInvoiceNumber: '',
    notes: '',
  });

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedStatus !== 'all') {
        params.append('status', selectedStatus);
      }
      const response = await fetch(`/api/vendor/invoices?${params.toString()}`);
      const data = await response.json();
      if (data.success) {
        setInvoices(data.data.invoices);
        setStats(data.data.stats);
      }
    } catch (error) {
      console.error('Error fetching invoices:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedStatus]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handleCreateInvoice = async () => {
    setSaving(true);
    try {
      const response = await fetch('/api/vendor/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          subtotal: parseFloat(formData.subtotal),
          taxAmount: parseFloat(formData.taxAmount) || 0,
          totalAmount: parseFloat(formData.totalAmount),
        }),
      });
      const data = await response.json();
      if (data.success) {
        setCreateOpen(false);
        fetchInvoices();
        setFormData({
          poId: '',
          invoiceDate: '',
          dueDate: '',
          subtotal: '',
          taxAmount: '',
          totalAmount: '',
          gstInvoiceNumber: '',
          notes: '',
        });
      }
    } catch (error) {
      console.error('Error creating invoice:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Total Invoices</p>
            <p className="text-xl font-bold">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Total Value</p>
            <p className="text-xl font-bold">{formatCurrency(stats.totalAmount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Paid Amount</p>
            <p className="text-xl font-bold text-green-600">{formatCurrency(stats.paidAmount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Pending Amount</p>
            <p className="text-xl font-bold text-amber-600">{formatCurrency(stats.pendingAmount)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters & Actions */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  {Object.entries(INVOICE_STATUS_CONFIG).map(([key, config]) => (
                    <SelectItem key={key} value={key}>{config.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={fetchInvoices}>
                <RefreshCw className={cn("h-4 w-4 mr-2", loading && "animate-spin")} />
                Refresh
              </Button>
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                New Invoice
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Invoices List */}
      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : invoices.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No invoices found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {invoices.map((invoice) => (
                <div 
                  key={invoice.id} 
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                  onClick={() => { setSelectedInvoice(invoice); setDetailOpen(true); }}
                >
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "h-10 w-10 rounded-full flex items-center justify-center",
                      invoice.status === 'PAID' ? 'bg-green-100' : 
                      invoice.status === 'REJECTED' ? 'bg-red-100' : 'bg-amber-100'
                    )}>
                      <FileText className={cn(
                        "h-5 w-5",
                        invoice.status === 'PAID' ? 'text-green-600' : 
                        invoice.status === 'REJECTED' ? 'text-red-600' : 'text-amber-600'
                      )} />
                    </div>
                    <div>
                      <p className="font-medium">{invoice.invoiceNumber}</p>
                      <p className="text-sm text-muted-foreground">
                        PO: {invoice.purchaseOrder?.poNumber || 'N/A'}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        {invoice.purchaseOrder?.project && (
                          <span className="text-xs text-muted-foreground">{invoice.purchaseOrder.project.name}</span>
                        )}
                        <span className="text-xs text-muted-foreground">• Due: {formatDate(invoice.dueDate)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatCurrency(invoice.totalAmount)}</p>
                    <Badge className={cn('mt-1', INVOICE_STATUS_CONFIG[invoice.status]?.color || 'bg-gray-100')}>
                      {INVOICE_STATUS_CONFIG[invoice.status]?.label || invoice.status}
                    </Badge>
                    {invoice.status === 'PAID' && (
                      <p className="text-xs text-green-600 mt-1">Paid: {formatDate(invoice.paymentDate!)}</p>
                    )}
                    {invoice.status === 'PARTIALLY_PAID' && (
                      <p className="text-xs text-amber-600 mt-1">Paid: {formatCurrency(invoice.paidAmount)}</p>
                    )}
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invoice Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Invoice Details
            </DialogTitle>
            <DialogDescription>{selectedInvoice?.invoiceNumber}</DialogDescription>
          </DialogHeader>

          {selectedInvoice && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Invoice Number</p>
                  <p className="font-medium">{selectedInvoice.invoiceNumber}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Invoice Date</p>
                  <p className="font-medium">{formatDate(selectedInvoice.invoiceDate)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Due Date</p>
                  <p className="font-medium">{formatDate(selectedInvoice.dueDate)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <Badge className={INVOICE_STATUS_CONFIG[selectedInvoice.status]?.color}>
                    {INVOICE_STATUS_CONFIG[selectedInvoice.status]?.label}
                  </Badge>
                </div>
              </div>

              <div className="p-4 bg-muted/50 rounded-lg">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(selectedInvoice.subtotal)}</span>
                </div>
                <div className="flex justify-between mt-2">
                  <span className="text-muted-foreground">Tax (GST)</span>
                  <span>{formatCurrency(selectedInvoice.taxAmount)}</span>
                </div>
                <Separator className="my-2" />
                <div className="flex justify-between font-bold">
                  <span>Total</span>
                  <span>{formatCurrency(selectedInvoice.totalAmount)}</span>
                </div>
                {selectedInvoice.paidAmount > 0 && (
                  <>
                    <Separator className="my-2" />
                    <div className="flex justify-between text-green-600">
                      <span>Paid Amount</span>
                      <span>{formatCurrency(selectedInvoice.paidAmount)}</span>
                    </div>
                    <div className="flex justify-between text-amber-600">
                      <span>Outstanding</span>
                      <span>{formatCurrency(selectedInvoice.totalAmount - selectedInvoice.paidAmount)}</span>
                    </div>
                  </>
                )}
              </div>

              {selectedInvoice.purchaseOrder && (
                <div className="p-4 border rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Purchase Order</p>
                  <p className="font-medium">{selectedInvoice.purchaseOrder.poNumber}</p>
                  <p className="text-sm text-muted-foreground">{selectedInvoice.purchaseOrder.subject}</p>
                </div>
              )}

              {selectedInvoice.rejectionReason && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm font-medium text-red-800">Rejection Reason</p>
                  <p className="text-sm text-red-600">{selectedInvoice.rejectionReason}</p>
                </div>
              )}

              {selectedInvoice.notes && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Notes</p>
                  <p className="text-sm">{selectedInvoice.notes}</p>
                </div>
              )}

              <div className="flex justify-end gap-2">
                {selectedInvoice.attachmentUrl && (
                  <Button variant="outline">
                    <Download className="h-4 w-4 mr-2" />
                    Download Invoice
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Invoice Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Create New Invoice
            </DialogTitle>
            <DialogDescription>Submit a new invoice for payment</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Invoice Date</Label>
                <Input 
                  type="date" 
                  value={formData.invoiceDate}
                  onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Due Date</Label>
                <Input 
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>GST Invoice Number</Label>
              <Input 
                placeholder="27AAAAA0000A1Z5-001"
                value={formData.gstInvoiceNumber}
                onChange={(e) => setFormData({ ...formData, gstInvoiceNumber: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Subtotal</Label>
                <Input 
                  type="number"
                  value={formData.subtotal}
                  onChange={(e) => {
                    const subtotal = parseFloat(e.target.value) || 0;
                    const tax = parseFloat(formData.taxAmount) || 0;
                    setFormData({ 
                      ...formData, 
                      subtotal: e.target.value,
                      totalAmount: String(subtotal + tax)
                    });
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label>Tax (GST)</Label>
                <Input 
                  type="number"
                  value={formData.taxAmount}
                  onChange={(e) => {
                    const subtotal = parseFloat(formData.subtotal) || 0;
                    const tax = parseFloat(e.target.value) || 0;
                    setFormData({ 
                      ...formData, 
                      taxAmount: e.target.value,
                      totalAmount: String(subtotal + tax)
                    });
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label>Total</Label>
                <Input 
                  type="number"
                  value={formData.totalAmount}
                  readOnly
                  className="bg-muted"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea 
                placeholder="Additional notes..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Upload Invoice Document</Label>
              <Button variant="outline" className="w-full">
                <Upload className="h-4 w-4 mr-2" />
                Choose File
              </Button>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateInvoice} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Submit Invoice
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================
// Contracts Page
// ============================================

export function VendorContractsPage() {
  const [contracts, setContracts] = useState<VendorContract[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedContract, setSelectedContract] = useState<VendorContract | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [stats, setStats] = useState({ total: 0, active: 0, totalValue: 0, activeValue: 0, expiringSoon: 0 });

  const fetchContracts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedStatus !== 'all') {
        params.append('status', selectedStatus);
      }
      const response = await fetch(`/api/vendor/contracts?${params.toString()}`);
      const data = await response.json();
      if (data.success) {
        setContracts(data.data.contracts);
        setStats(data.data.stats);
      }
    } catch (error) {
      console.error('Error fetching contracts:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedStatus]);

  useEffect(() => {
    fetchContracts();
  }, [fetchContracts]);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Total Contracts</p>
            <p className="text-xl font-bold">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Active</p>
            <p className="text-xl font-bold text-green-600">{stats.active}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Total Value</p>
            <p className="text-xl font-bold">{formatCurrency(stats.totalValue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Active Value</p>
            <p className="text-xl font-bold text-green-600">{formatCurrency(stats.activeValue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Expiring Soon</p>
            <p className="text-xl font-bold text-amber-600">{stats.expiringSoon}</p>
          </CardContent>
        </Card>
      </div>

      {/* Renewal Alerts */}
      {contracts.filter(c => c.renewalAlert).length > 0 && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-amber-800">
              <AlertTriangle className="h-5 w-5" />
              <span className="font-medium">Renewal Alerts</span>
            </div>
            <div className="mt-2 space-y-1">
              {contracts.filter(c => c.renewalAlert).map(c => (
                <p key={c.id} className="text-sm text-amber-700">
                  {c.contractNumber} - {c.renewalAlert}
                </p>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  {Object.entries(CONTRACT_STATUS_CONFIG).map(([key, config]) => (
                    <SelectItem key={key} value={key}>{config.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" size="sm" onClick={fetchContracts}>
              <RefreshCw className={cn("h-4 w-4 mr-2", loading && "animate-spin")} />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Contracts List */}
      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          ) : contracts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No contracts found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {contracts.map((contract) => (
                <div 
                  key={contract.id} 
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                  onClick={() => { setSelectedContract(contract); setDetailOpen(true); }}
                >
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "h-10 w-10 rounded-full flex items-center justify-center",
                      contract.status === 'ACTIVE' ? 'bg-green-100' : 
                      contract.status === 'EXPIRED' ? 'bg-red-100' : 'bg-gray-100'
                    )}>
                      <FileText className={cn(
                        "h-5 w-5",
                        contract.status === 'ACTIVE' ? 'text-green-600' : 
                        contract.status === 'EXPIRED' ? 'text-red-600' : 'text-gray-600'
                      )} />
                    </div>
                    <div>
                      <p className="font-medium">{contract.contractNumber}</p>
                      <p className="text-sm text-muted-foreground">{contract.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">{contract.contractType}</Badge>
                        {contract.autoRenewal && (
                          <Badge variant="outline" className="text-xs text-blue-600">Auto-renew</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatCurrency(contract.contractValue)}</p>
                    <Badge className={cn('mt-1', CONTRACT_STATUS_CONFIG[contract.status]?.color || 'bg-gray-100')}>
                      {CONTRACT_STATUS_CONFIG[contract.status]?.label || contract.status}
                    </Badge>
                    <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {formatShortDate(contract.startDate)} - {formatShortDate(contract.endDate)}
                    </div>
                    {contract.daysRemaining > 0 && contract.daysRemaining <= 60 && (
                      <p className="text-xs text-amber-600 mt-1">{contract.daysRemaining} days remaining</p>
                    )}
                    {contract.daysRemaining <= 0 && contract.status === 'ACTIVE' && (
                      <p className="text-xs text-red-600 mt-1">Expired</p>
                    )}
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contract Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Contract Details
            </DialogTitle>
            <DialogDescription>{selectedContract?.contractNumber}</DialogDescription>
          </DialogHeader>

          {selectedContract && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Contract Number</p>
                  <p className="font-medium">{selectedContract.contractNumber}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Contract Type</p>
                  <p className="font-medium">{selectedContract.contractType}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Contract Value</p>
                  <p className="font-medium">{formatCurrency(selectedContract.contractValue)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <Badge className={CONTRACT_STATUS_CONFIG[selectedContract.status]?.color}>
                    {CONTRACT_STATUS_CONFIG[selectedContract.status]?.label}
                  </Badge>
                </div>
              </div>

              <div>
                <p className="font-medium">{selectedContract.title}</p>
                {selectedContract.description && (
                  <p className="text-sm text-muted-foreground mt-1">{selectedContract.description}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Start Date</p>
                  <p className="font-medium">{formatDate(selectedContract.startDate)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">End Date</p>
                  <p className="font-medium">{formatDate(selectedContract.endDate)}</p>
                </div>
              </div>

              {selectedContract.scopeOfWork && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Scope of Work</p>
                  <p className="text-sm">{selectedContract.scopeOfWork}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Auto Renewal</p>
                  <p className="font-medium">{selectedContract.autoRenewal ? 'Yes' : 'No'}</p>
                </div>
                {selectedContract.autoRenewal && selectedContract.renewalNoticeDays && (
                  <div>
                    <p className="text-xs text-muted-foreground">Renewal Notice Period</p>
                    <p className="font-medium">{selectedContract.renewalNoticeDays} days</p>
                  </div>
                )}
              </div>

              {selectedContract.termsAndConditions && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Terms & Conditions</p>
                  <p className="text-sm">{selectedContract.termsAndConditions}</p>
                </div>
              )}

              {selectedContract.paymentTerms && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Payment Terms</p>
                  <p className="text-sm">{selectedContract.paymentTerms}</p>
                </div>
              )}

              <div className="flex justify-end gap-2">
                {selectedContract.contractDocument && (
                  <Button variant="outline">
                    <Download className="h-4 w-4 mr-2" />
                    Download Contract
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================
// Performance Page
// ============================================

export function VendorPerformancePage() {
  const [performance, setPerformance] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchPerformance = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/vendor/performance');
      const data = await response.json();
      if (data.success) {
        setPerformance(data.data);
      }
    } catch (error) {
      console.error('Error fetching performance:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPerformance();
  }, [fetchPerformance]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!performance) {
    return (
      <Card>
        <CardContent className="pt-6 text-center text-muted-foreground">
          Performance data not available
        </CardContent>
      </Card>
    );
  }

  const { summary, ratings, monthlyTrend, reviews, categories, recentIssues } = performance;

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="bg-gradient-to-br from-yellow-50 to-amber-50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 bg-yellow-100 rounded-full flex items-center justify-center">
                <Star className="h-5 w-5 text-yellow-600 fill-yellow-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Overall Rating</p>
                <p className="text-2xl font-bold">{summary.overallRating.toFixed(1)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">On-Time Delivery</p>
            <p className="text-2xl font-bold text-green-600">{summary.onTimeDeliveryRate}%</p>
            <Progress value={summary.onTimeDeliveryRate} className="h-2 mt-2" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Quality Score</p>
            <p className="text-2xl font-bold text-blue-600">{(summary.qualityRating * 20).toFixed(0)}%</p>
            <Progress value={summary.qualityRating * 20} className="h-2 mt-2" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Total Orders</p>
            <p className="text-2xl font-bold">{summary.totalOrders}</p>
            <p className="text-xs text-muted-foreground">{summary.onTimeDeliveries} on-time</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Avg Response</p>
            <p className="text-2xl font-bold">{summary.averageResponseTime}</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LineChart className="h-5 w-5" />
              Performance Trend
            </CardTitle>
            <CardDescription>Monthly rating and on-time delivery</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsLineChart data={monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="left" domain={[0, 5]} tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'white', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                  />
                  <Line yAxisId="left" type="monotone" dataKey="rating" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6' }} name="Rating" />
                  <Line yAxisId="right" type="monotone" dataKey="onTimeDelivery" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981' }} name="On-Time %" />
                </RechartsLineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Rating Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Rating Distribution
            </CardTitle>
            <CardDescription>Breakdown of ratings received</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={ratings}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="count"
                    nameKey="rating"
                    label={({ rating, percentage }) => `${rating}★ (${percentage}%)`}
                  >
                    {ratings.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Scores */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Performance Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {categories.map((cat, index) => (
              <div key={cat.name}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">{cat.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">{cat.score}%</span>
                    {cat.change && (
                      <span className={cn(
                        "text-xs",
                        cat.change.startsWith('+') ? 'text-green-600' : 
                        cat.change.startsWith('-') ? 'text-red-600' : 'text-gray-500'
                      )}>
                        {cat.change}
                      </span>
                    )}
                  </div>
                </div>
                <Progress value={cat.score} className="h-2" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Reviews */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5" />
            Recent Reviews
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="max-h-96">
            <div className="space-y-4">
              {reviews.map((review) => (
                <div key={review.id} className="p-4 border rounded-lg">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{review.project}</p>
                      {review.poNumber && (
                        <p className="text-xs text-muted-foreground">{review.poNumber}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star 
                          key={star} 
                          className={cn(
                            "h-4 w-4",
                            star <= review.overallRating 
                              ? "text-yellow-500 fill-yellow-500" 
                              : "text-gray-300"
                          )} 
                        />
                      ))}
                      <span className="ml-1 font-medium">{review.overallRating.toFixed(1)}</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-2 mt-3">
                    <div className="text-center p-2 bg-muted/50 rounded">
                      <p className="text-xs text-muted-foreground">Quality</p>
                      <p className="font-medium">{review.qualityRating}</p>
                    </div>
                    <div className="text-center p-2 bg-muted/50 rounded">
                      <p className="text-xs text-muted-foreground">Delivery</p>
                      <p className="font-medium">{review.deliveryRating}</p>
                    </div>
                    <div className="text-center p-2 bg-muted/50 rounded">
                      <p className="text-xs text-muted-foreground">Communication</p>
                      <p className="font-medium">{review.communicationRating}</p>
                    </div>
                    <div className="text-center p-2 bg-muted/50 rounded">
                      <p className="text-xs text-muted-foreground">Overall</p>
                      <p className="font-medium">{review.overallRating.toFixed(1)}</p>
                    </div>
                  </div>

                  {review.comments && (
                    <p className="text-sm text-muted-foreground mt-3">{review.comments}</p>
                  )}

                  <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
                    <span>{review.reviewer} • {review.reviewerRole}</span>
                    <span>{formatDate(review.reviewDate)}</span>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Recent Issues */}
      {recentIssues && recentIssues.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Recent Issues
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentIssues.map((issue, index) => (
                <div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
                  <div className={cn(
                    "h-8 w-8 rounded-full flex items-center justify-center",
                    issue.status === 'RESOLVED' ? 'bg-green-100' : 'bg-amber-100'
                  )}>
                    {issue.type === 'DELAY' ? (
                      <Clock className={cn("h-4 w-4", issue.status === 'RESOLVED' ? 'text-green-600' : 'text-amber-600')} />
                    ) : (
                      <AlertTriangle className={cn("h-4 w-4", issue.status === 'RESOLVED' ? 'text-green-600' : 'text-amber-600')} />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">{issue.type}</Badge>
                      <Badge className={issue.status === 'RESOLVED' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}>
                        {issue.status}
                      </Badge>
                    </div>
                    <p className="text-sm mt-1">{issue.description}</p>
                    {issue.resolution && (
                      <p className="text-xs text-muted-foreground mt-1">Resolution: {issue.resolution}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">{formatDate(issue.date)}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================
// Vendor Dashboard Page (keep existing)
// ============================================

export function VendorDashboardPage() {
  const stats = {
    activeOrders: 5,
    pendingInvoices: 2,
    totalEarnings: 1250000,
    outstandingPayments: 185000,
    rating: 4.5,
    onTimeDelivery: 92,
  };
  
  const recentOrders = [
    { id: 'PO-2024-001', project: 'Green Valley', amount: 250000, status: 'In Progress', dueDate: '2024-03-15' },
    { id: 'PO-2024-002', project: 'Sunrise Heights', amount: 180000, status: 'Pending', dueDate: '2024-03-20' },
    { id: 'PO-2024-003', project: 'Urban Oasis', amount: 320000, status: 'Completed', dueDate: '2024-03-10' },
  ];
  
  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card className="bg-gradient-to-r from-blue-600 to-blue-800 text-white">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Welcome back, Vendor!</h1>
              <p className="text-blue-100 mt-1">Here&apos;s what&apos;s happening with your business today.</p>
            </div>
            <Building2 className="h-16 w-16 text-blue-300 opacity-50" />
          </div>
        </CardContent>
      </Card>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Orders</p>
                <p className="text-2xl font-bold">{stats.activeOrders}</p>
              </div>
              <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                <Package className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending Invoices</p>
                <p className="text-2xl font-bold">{stats.pendingInvoices}</p>
              </div>
              <div className="h-10 w-10 bg-amber-100 rounded-full flex items-center justify-center">
                <FileText className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Outstanding</p>
                <p className="text-2xl font-bold text-amber-600">
                  ₹{(stats.outstandingPayments / 100000).toFixed(1)}L
                </p>
              </div>
              <div className="h-10 w-10 bg-amber-100 rounded-full flex items-center justify-center">
                <IndianRupee className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Rating</p>
                <p className="text-2xl font-bold flex items-center gap-1">
                  <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                  {stats.rating}
                </p>
              </div>
              <div className="h-10 w-10 bg-yellow-100 rounded-full flex items-center justify-center">
                <Star className="h-5 w-5 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Performance Metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Performance Metrics
          </CardTitle>
          <CardDescription>Your delivery and quality performance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">On-Time Delivery</span>
                <span className="text-sm text-muted-foreground">{stats.onTimeDelivery}%</span>
              </div>
              <Progress value={stats.onTimeDelivery} className="h-2" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Quality Rating</span>
                <span className="text-sm text-muted-foreground">88%</span>
              </div>
              <Progress value={88} className="h-2" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Response Time</span>
                <span className="text-sm text-muted-foreground">95%</span>
              </div>
              <Progress value={95} className="h-2" />
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Recent Orders */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Orders</CardTitle>
              <CardDescription>Your latest purchase orders</CardDescription>
            </div>
            <Button variant="outline" size="sm">
              View All
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentOrders.map((order) => (
              <div key={order.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <Package className="h-5 w-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="font-medium">{order.id}</p>
                    <p className="text-sm text-muted-foreground">{order.project}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium">₹{(order.amount / 1000).toFixed(0)}K</p>
                  <Badge variant={
                    order.status === 'Completed' ? 'default' :
                    order.status === 'In Progress' ? 'secondary' : 'outline'
                  }>
                    {order.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default VendorDashboardPage;
