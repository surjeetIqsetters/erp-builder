'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Users,
  Crown,
  CreditCard,
  Activity,
  ArrowLeft,
  Edit,
  Ban,
  CheckCircle,
  Loader2,
  HardDrive,
  Layers,
  FileText,
  DollarSign,
  TrendingUp
} from 'lucide-react';

interface TenantDetailData {
  id: string;
  name: string;
  slug: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country: string;
  pincode?: string;
  gstNumber?: string;
  panNumber?: string;
  industry?: string;
  companySize?: string;
  status: string;
  isActive: boolean;
  maxUsers: number;
  maxProjects: number;
  maxProperties: number;
  maxStorageMB: number;
  trialEndsAt?: string;
  createdAt: string;
  subscription?: {
    id: string;
    planId: string;
    billingCycle: string;
    status: string;
    baseAmount: number;
    finalAmount: number;
    startDate: string;
    endDate: string;
    plan: {
      name: string;
      code: string;
    };
  } | null;
  users: Array<{
    id: string;
    userId: string;
    role: string;
    isPrimary: boolean;
    user: {
      id: string;
      email: string;
      name: string;
      isActive: boolean;
      createdAt: string;
    };
  }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    status: string;
    totalAmount: number;
    dueDate: string;
    paidAt?: string;
    createdAt: string;
  }>;
  payments: Array<{
    id: string;
    paymentNumber: string;
    amount: number;
    status: string;
    paymentMethod: string;
    paidAt?: string;
    createdAt: string;
  }>;
  usage?: {
    activeUsers: number;
    totalLogins: number;
    leadCount: number;
    customerCount: number;
    propertyCount: number;
    projectCount: number;
    bookingCount: number;
    storageUsedMB: number;
  };
}

interface TenantDetailProps {
  tenantId: string;
  onBack: () => void;
}

export function TenantDetail({ tenantId, onBack }: TenantDetailProps) {
  const [tenant, setTenant] = useState<TenantDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTenant();
  }, [tenantId]);

  const fetchTenant = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/platform/tenants/${tenantId}`);
      if (!response.ok) throw new Error('Failed to fetch tenant');
      const data = await response.json();
      setTenant(data.tenant);
    } catch (err) {
      setError('Failed to load tenant details');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      const response = await fetch(`/api/platform/tenants/${tenantId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      if (!response.ok) throw new Error('Failed to update status');
      fetchTenant();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      ACTIVE: 'bg-green-100 text-green-700 border-green-200',
      TRIAL: 'bg-blue-100 text-blue-700 border-blue-200',
      SUSPENDED: 'bg-yellow-100 text-yellow-700 border-yellow-200',
      CANCELLED: 'bg-red-100 text-red-700 border-red-200'
    };
    return styles[status] || 'bg-gray-100 text-gray-700 border-gray-200';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error || !tenant) {
    return (
      <div className="p-6">
        <div className="bg-red-50 text-red-600 p-4 rounded-lg">{error || 'Tenant not found'}</div>
      </div>
    );
  }

  const usagePercentage = (used: number, max: number) => {
    if (max === 999999) return { percentage: 0, unlimited: true };
    return { percentage: Math.min((used / max) * 100, 100), unlimited: false };
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center">
            <Building2 className="h-8 w-8 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold">{tenant.name}</h1>
              <Badge variant="outline" className={getStatusBadge(tenant.status)}>
                {tenant.status}
              </Badge>
            </div>
            <p className="text-gray-500 mt-1">{tenant.slug}</p>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <Mail className="h-4 w-4" />
                {tenant.email}
              </span>
              {tenant.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="h-4 w-4" />
                  {tenant.phone}
                </span>
              )}
              {tenant.city && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {tenant.city}, {tenant.state}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {tenant.status !== 'ACTIVE' && (
            <Button onClick={() => handleStatusChange('ACTIVE')}>
              <CheckCircle className="h-4 w-4 mr-2" />
              Activate
            </Button>
          )}
          {tenant.status !== 'SUSPENDED' && tenant.status !== 'CANCELLED' && (
            <Button variant="outline" onClick={() => handleStatusChange('SUSPENDED')}>
              <Ban className="h-4 w-4 mr-2" />
              Suspend
            </Button>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Subscription Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Crown className="h-5 w-5 text-yellow-500" />
              Subscription
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {tenant.subscription ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Plan</span>
                  <span className="font-medium">{tenant.subscription.plan.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Billing</span>
                  <span className="font-medium">{tenant.subscription.billingCycle}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Amount</span>
                  <span className="font-medium">{formatCurrency(tenant.subscription.finalAmount)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Status</span>
                  <Badge variant={tenant.subscription.status === 'ACTIVE' ? 'default' : 'secondary'}>
                    {tenant.subscription.status}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Renews</span>
                  <span className="font-medium">{formatDate(tenant.subscription.endDate)}</span>
                </div>
              </>
            ) : (
              <div className="text-center py-4 text-gray-500">
                <p>No active subscription</p>
                {tenant.trialEndsAt && (
                  <p className="text-sm mt-1">Trial ends: {formatDate(tenant.trialEndsAt)}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Resource Usage */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="h-5 w-5 text-green-500" />
              Resource Usage
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {tenant.usage ? (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-gray-400" />
                      Users
                    </span>
                    <span>{tenant.usage.activeUsers} / {tenant.maxUsers === 999999 ? '∞' : tenant.maxUsers}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-500 rounded-full"
                      style={{ width: `${usagePercentage(tenant.usage.activeUsers, tenant.maxUsers).percentage}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-gray-400" />
                      Projects
                    </span>
                    <span>{tenant.usage.projectCount} / {tenant.maxProjects === 999999 ? '∞' : tenant.maxProjects}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-500 rounded-full"
                      style={{ width: `${usagePercentage(tenant.usage.projectCount, tenant.maxProjects).percentage}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-gray-400" />
                      Properties
                    </span>
                    <span>{tenant.usage.propertyCount} / {tenant.maxProperties === 999999 ? '∞' : tenant.maxProperties}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-purple-500 rounded-full"
                      style={{ width: `${usagePercentage(tenant.usage.propertyCount, tenant.maxProperties).percentage}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <HardDrive className="h-4 w-4 text-gray-400" />
                      Storage
                    </span>
                    <span>{tenant.usage.storageUsedMB} MB / {tenant.maxStorageMB === 999999 ? '∞' : tenant.maxStorageMB + ' MB'}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-orange-500 rounded-full"
                      style={{ width: `${usagePercentage(tenant.usage.storageUsedMB, tenant.maxStorageMB).percentage}%` }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <p className="text-gray-500 text-center py-4">No usage data available</p>
            )}
          </CardContent>
        </Card>

        {/* Business Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-purple-500" />
              Business Stats
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                <p className="text-xs text-blue-600 dark:text-blue-400">Leads</p>
                <p className="text-xl font-bold text-blue-700 dark:text-blue-300">
                  {tenant.usage?.leadCount || 0}
                </p>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                <p className="text-xs text-green-600 dark:text-green-400">Customers</p>
                <p className="text-xl font-bold text-green-700 dark:text-green-300">
                  {tenant.usage?.customerCount || 0}
                </p>
              </div>
              <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg">
                <p className="text-xs text-orange-600 dark:text-orange-400">Bookings</p>
                <p className="text-xl font-bold text-orange-700 dark:text-orange-300">
                  {tenant.usage?.bookingCount || 0}
                </p>
              </div>
              <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg">
                <p className="text-xs text-purple-600 dark:text-purple-400">Logins</p>
                <p className="text-xl font-bold text-purple-700 dark:text-purple-300">
                  {tenant.usage?.totalLogins || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users & Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Users */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              Users ({tenant.users.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {tenant.users.map((ut) => (
                <div key={ut.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                      <span className="text-sm font-medium text-blue-600">
                        {ut.user.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-sm">{ut.user.name}</p>
                      <p className="text-xs text-gray-500">{ut.user.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline">{ut.role}</Badge>
                    {ut.isPrimary && (
                      <p className="text-xs text-gray-400 mt-1">Owner</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Payments */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-500" />
              Recent Payments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {tenant.payments.length > 0 ? (
                tenant.payments.map((payment) => (
                  <div key={payment.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div>
                      <p className="font-medium text-sm">{payment.paymentNumber}</p>
                      <p className="text-xs text-gray-500">{payment.paymentMethod}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatCurrency(payment.amount)}</p>
                      <Badge variant={payment.status === 'COMPLETED' ? 'default' : 'secondary'} className="text-xs">
                        {payment.status}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-8">No payments yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Company Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Company Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-gray-500">GST Number</p>
              <p className="font-medium">{tenant.gstNumber || '-'}</p>
            </div>
            <div>
              <p className="text-gray-500">PAN Number</p>
              <p className="font-medium">{tenant.panNumber || '-'}</p>
            </div>
            <div>
              <p className="text-gray-500">Industry</p>
              <p className="font-medium">{tenant.industry || '-'}</p>
            </div>
            <div>
              <p className="text-gray-500">Company Size</p>
              <p className="font-medium">{tenant.companySize || '-'}</p>
            </div>
            <div>
              <p className="text-gray-500">Address</p>
              <p className="font-medium">{tenant.address || '-'}</p>
            </div>
            <div>
              <p className="text-gray-500">City/State</p>
              <p className="font-medium">{tenant.city}, {tenant.state}</p>
            </div>
            <div>
              <p className="text-gray-500">Created</p>
              <p className="font-medium">{formatDate(tenant.createdAt)}</p>
            </div>
            <div>
              <p className="text-gray-500">Custom Domain</p>
              <p className="font-medium">-</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default TenantDetail;
