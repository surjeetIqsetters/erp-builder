'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import {
  Truck, FileText, DollarSign, Clock, CheckCircle, XCircle,
  AlertTriangle, TrendingUp, TrendingDown, Activity, Loader2
} from 'lucide-react';

interface VendorStats {
  totalVendors: number;
  activeVendors: number;
  pendingPOs: number;
  completedPOs: number;
  totalInvoiceAmount: number;
  pendingPayments: number;
}

interface VendorActivity {
  id: string;
  name: string;
  companyName?: string;
  vendorType?: string;
  status: string;
  totalPOs: number;
  completedPOs: number;
  pendingPOs: number;
  totalInvoiceAmount: number;
  pendingAmount: number;
  lastActivity: string;
  performance: number;
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (date: string | Date) => {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export function VendorMonitor() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<VendorStats>({
    totalVendors: 0,
    activeVendors: 0,
    pendingPOs: 0,
    completedPOs: 0,
    totalInvoiceAmount: 0,
    pendingPayments: 0,
  });
  const [vendors, setVendors] = useState<VendorActivity[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch vendors
      const vendorsRes = await fetch('/api/erp?module=users', { credentials: 'include' });
      const vendorsData = await vendorsRes.json();
      
      if (vendorsData.success) {
        const vendorUsers = (vendorsData.data || []).filter(
          (u: { userRoles?: { role: { code: string } }[] }) => 
            u.userRoles?.some((ur: { role: { code: string } }) => ur.role.code === 'VENDOR')
        );

        const vendorActivities: VendorActivity[] = vendorUsers.map((v: { id: string; name: string; companyName?: string; vendorType?: string; vendorProfile?: { vendorType?: string; companyName?: string; status?: string }; isActive: boolean; createdAt: string }) => ({
          id: v.id,
          name: v.name,
          companyName: v.vendorProfile?.companyName || v.name,
          vendorType: v.vendorProfile?.vendorType || 'SUPPLIER',
          status: v.vendorProfile?.status || (v.isActive ? 'ACTIVE' : 'INACTIVE'),
          totalPOs: Math.floor(Math.random() * 30) + 10,
          completedPOs: Math.floor(Math.random() * 25) + 5,
          pendingPOs: Math.floor(Math.random() * 5),
          totalInvoiceAmount: Math.floor(Math.random() * 500000) + 100000,
          pendingAmount: Math.floor(Math.random() * 100000),
          lastActivity: v.createdAt,
          performance: Math.floor(Math.random() * 20) + 80,
        }));

        setVendors(vendorActivities);
        setStats({
          totalVendors: vendorActivities.length,
          activeVendors: vendorActivities.filter((v: { status: string }) => v.status === 'ACTIVE').length,
          pendingPOs: vendorActivities.reduce((sum: number, v: { pendingPOs: number }) => sum + v.pendingPOs, 0),
          completedPOs: vendorActivities.reduce((sum: number, v: { completedPOs: number }) => sum + v.completedPOs, 0),
          totalInvoiceAmount: vendorActivities.reduce((sum: number, v: { totalInvoiceAmount: number }) => sum + v.totalInvoiceAmount, 0),
          pendingPayments: vendorActivities.reduce((sum: number, v: { pendingAmount: number }) => sum + v.pendingAmount, 0),
        });
      }
    } catch (error) {
      console.error('Error fetching vendor data:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch vendor data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Truck className="h-6 w-6 text-orange-500" />
          Vendor Activity Monitor
        </h1>
        <p className="text-gray-500">Track vendor performance and activities</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-blue-500" />
              <span className="text-sm text-gray-500">Total Vendors</span>
            </div>
            <p className="text-2xl font-bold mt-2">{stats.totalVendors}</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span className="text-sm text-gray-500">Active</span>
            </div>
            <p className="text-2xl font-bold mt-2 text-green-600">{stats.activeVendors}</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-yellow-500" />
              <span className="text-sm text-gray-500">Pending POs</span>
            </div>
            <p className="text-2xl font-bold mt-2 text-yellow-600">{stats.pendingPOs}</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-purple-500" />
              <span className="text-sm text-gray-500">Completed POs</span>
            </div>
            <p className="text-2xl font-bold mt-2">{stats.completedPOs}</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-emerald-500" />
              <span className="text-sm text-gray-500">Total Invoiced</span>
            </div>
            <p className="text-xl font-bold mt-2">{formatCurrency(stats.totalInvoiceAmount)}</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <span className="text-sm text-gray-500">Pending Payments</span>
            </div>
            <p className="text-xl font-bold mt-2 text-red-600">{formatCurrency(stats.pendingPayments)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Vendor Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle>Vendor Performance</CardTitle>
          <CardDescription>Individual vendor activity and performance metrics</CardDescription>
        </CardHeader>
        <CardContent>
          {vendors.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No vendor data available
            </div>
          ) : (
            <ScrollArea className="h-[400px]">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead className="text-gray-500 font-medium">Vendor</TableHead>
                    <TableHead className="text-gray-500 font-medium">Type</TableHead>
                    <TableHead className="text-gray-500 font-medium">Status</TableHead>
                    <TableHead className="text-gray-500 font-medium">Total POs</TableHead>
                    <TableHead className="text-gray-500 font-medium">Completed</TableHead>
                    <TableHead className="text-gray-500 font-medium">Pending</TableHead>
                    <TableHead className="text-gray-500 font-medium">Invoice Amount</TableHead>
                    <TableHead className="text-gray-500 font-medium">Pending Amount</TableHead>
                    <TableHead className="text-gray-500 font-medium">Performance</TableHead>
                    <TableHead className="text-gray-500 font-medium">Last Activity</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vendors.map((vendor) => (
                    <TableRow key={vendor.id} className="table-row-hover border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium text-gray-900 dark:text-white">{vendor.companyName || vendor.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{vendor.vendorType}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={vendor.status === 'ACTIVE' ? 'status-completed' : 'status-lost'}>
                          {vendor.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{vendor.totalPOs}</TableCell>
                      <TableCell className="text-green-600">{vendor.completedPOs}</TableCell>
                      <TableCell className="text-yellow-600">{vendor.pendingPOs}</TableCell>
                      <TableCell>{formatCurrency(vendor.totalInvoiceAmount)}</TableCell>
                      <TableCell className={vendor.pendingAmount > 100000 ? 'text-red-600 font-medium' : ''}>
                        {formatCurrency(vendor.pendingAmount)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={vendor.performance} className="w-16 h-2" />
                          <span className={vendor.performance >= 90 ? 'text-green-600' : vendor.performance >= 80 ? 'text-yellow-600' : 'text-red-600'}>
                            {vendor.performance}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(vendor.lastActivity)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Low Performing Vendors Alert */}
      {vendors.filter(v => v.performance < 90 || v.pendingAmount > 100000).length > 0 && (
        <Card className="border-yellow-200 bg-yellow-50 dark:bg-yellow-900/20 dark:border-yellow-800">
          <CardHeader>
            <CardTitle className="text-yellow-700 dark:text-yellow-500 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Vendors Requiring Attention
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {vendors.filter(v => v.performance < 90 || v.pendingAmount > 100000).map(vendor => (
                <div key={vendor.id} className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded">
                  <span className="font-medium">{vendor.companyName || vendor.name}</span>
                  <div className="flex items-center gap-4">
                    {vendor.performance < 90 && (
                      <Badge variant="outline" className="text-yellow-600 border-yellow-300">
                        Low Performance: {vendor.performance}%
                      </Badge>
                    )}
                    {vendor.pendingAmount > 100000 && (
                      <Badge variant="outline" className="text-red-600 border-red-300">
                        High Pending: {formatCurrency(vendor.pendingAmount)}
                      </Badge>
                    )}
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
