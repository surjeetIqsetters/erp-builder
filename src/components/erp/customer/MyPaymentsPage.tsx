'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  IndianRupee, Download, CreditCard, Clock, CheckCircle, AlertTriangle,
  Filter, Search, Loader2
} from 'lucide-react';
import { format } from 'date-fns';

// Types matching API response
interface ApiPayment {
  id: string;
  paymentNumber: string;
  receiptNumber?: string;
  bookingId: string;
  paymentType: string;
  installmentNumber?: number;
  dueAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  dueDate: string;
  paidDate?: string;
  paymentMethod?: string;
  status: 'PENDING' | 'PAID' | 'PARTIAL' | 'OVERDUE' | 'FAILED';
  transactionReference?: string;
  booking?: {
    id: string;
    bookingNumber: string;
    property?: {
      unitNumber: string;
      configuration?: string;
      project?: { name: string };
    };
  };
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  stats?: {
    totalDue: number;
    totalPaid: number;
    totalOutstanding: number;
    count: number;
    byStatus: Record<string, { due: number; paid: number; count: number }>;
  };
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function MyPaymentsPage() {
  const [payments, setPayments] = useState<ApiPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Stats from API
  const [stats, setStats] = useState({
    totalPaid: 0,
    totalPending: 0,
    completedCount: 0,
    pendingCount: 0,
  });

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await fetch('/api/payments');
        const result: ApiResponse<ApiPayment[]> = await response.json();
        
        if (result.success) {
          setPayments(result.data);
          
          // Calculate stats from response
          if (result.stats) {
            const statusStats = result.stats.byStatus;
            setStats({
              totalPaid: statusStats.PAID?.paid || statusStats.COMPLETED?.paid || 0,
              totalPending: (statusStats.PENDING?.due || 0) + (statusStats.OVERDUE?.due || 0),
              completedCount: (statusStats.PAID?.count || 0) + (statusStats.COMPLETED?.count || 0),
              pendingCount: (statusStats.PENDING?.count || 0) + (statusStats.OVERDUE?.count || 0),
            });
          }
        } else {
          setError('Failed to load payments');
        }
      } catch (err) {
        console.error('Error fetching payments:', err);
        setError('Failed to load payments. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchPayments();
  }, []);

  // Filter payments by search term
  const filteredPayments = payments.filter(payment => 
    payment.paymentNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    payment.receiptNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    payment.paymentType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    payment.paymentMethod?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID': 
      case 'COMPLETED': 
        return 'bg-green-100 text-green-800';
      case 'PENDING': 
        return 'bg-yellow-100 text-yellow-800';
      case 'OVERDUE': 
        return 'bg-red-100 text-red-800';
      case 'PARTIAL': 
        return 'bg-blue-100 text-blue-800';
      case 'FAILED': 
        return 'bg-red-100 text-red-800';
      default: 
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'PAID': return 'Paid';
      case 'COMPLETED': return 'Completed';
      case 'PENDING': return 'Pending';
      case 'OVERDUE': return 'Overdue';
      case 'PARTIAL': return 'Partial';
      case 'FAILED': return 'Failed';
      default: return status;
    }
  };

  // Get next pending payment for the alert
  const nextPendingPayment = payments.find(p => p.status === 'PENDING' || p.status === 'OVERDUE');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading payments...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4 text-center">
          <AlertTriangle className="h-12 w-12 text-red-500" />
          <p className="text-red-600 font-medium">{error}</p>
          <Button onClick={() => window.location.reload()}>
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Payments</h1>
          <p className="text-gray-500">View payment history and receipts</p>
        </div>
        <Button>
          <CreditCard className="h-4 w-4 mr-2" />
          Pay Now
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Paid</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalPaid)}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold text-orange-600">{formatCurrency(stats.totalPending)}</p>
              </div>
              <Clock className="h-8 w-8 text-orange-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Payments Made</p>
                <p className="text-2xl font-bold">{stats.completedCount}</p>
              </div>
              <IndianRupee className="h-8 w-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Upcoming</p>
                <p className="text-2xl font-bold">{stats.pendingCount}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-yellow-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending Payment Alert */}
      {nextPendingPayment && (
        <Card className="border-orange-200 bg-orange-50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <AlertTriangle className="h-8 w-8 text-orange-600" />
                <div>
                  <p className="font-semibold text-orange-800">Payment Due</p>
                  <p className="text-sm text-orange-600">
                    {nextPendingPayment.paymentType} - {formatCurrency(nextPendingPayment.dueAmount)} 
                    {nextPendingPayment.dueDate && ` due on ${format(new Date(nextPendingPayment.dueDate), 'dd MMM yyyy')}`}
                  </p>
                </div>
              </div>
              <Button>
                <CreditCard className="h-4 w-4 mr-2" />
                Pay Now
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search Filter */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search payments..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
          <CardDescription>All your payment transactions</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {filteredPayments.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8">
              <IndianRupee className="h-12 w-12 text-gray-300 mb-4" />
              <p className="text-gray-500">No payments found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Receipt #</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPayments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-medium">
                      {payment.receiptNumber || payment.paymentNumber || '-'}
                    </TableCell>
                    <TableCell>
                      {payment.paymentType}
                      {payment.installmentNumber && ` #${payment.installmentNumber}`}
                    </TableCell>
                    <TableCell className="font-medium">
                      <div className="flex flex-col">
                        <span>{formatCurrency(payment.paidAmount || 0)}</span>
                        {payment.outstandingAmount > 0 && (
                          <span className="text-xs text-muted-foreground">
                            Due: {formatCurrency(payment.dueAmount)}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{payment.paymentMethod || '-'}</TableCell>
                    <TableCell>
                      {payment.paidDate 
                        ? format(new Date(payment.paidDate), 'dd MMM yyyy')
                        : payment.dueDate 
                          ? `Due: ${format(new Date(payment.dueDate), 'dd MMM yyyy')}`
                          : '-'
                      }
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(payment.status)}>
                        {getStatusLabel(payment.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {(payment.status === 'PAID') && (
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4 mr-1" />
                          Receipt
                        </Button>
                      )}
                      {(payment.status === 'PENDING' || payment.status === 'OVERDUE') && (
                        <Button size="sm">
                          Pay
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
