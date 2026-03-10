'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  IndianRupee, Download, CreditCard, Clock, CheckCircle, AlertTriangle,
  Filter, Search, Input
} from 'lucide-react';
import { format } from 'date-fns';

// Types
interface Payment {
  id: string;
  receiptNumber: string;
  amount: number;
  paymentType: string;
  method: string;
  status: 'COMPLETED' | 'PENDING' | 'FAILED';
  paidDate?: Date;
  dueDate?: Date;
  milestone?: string;
}

// Mock data
const mockPayments: Payment[] = [
  {
    id: '1',
    receiptNumber: 'REC-2024-001',
    amount: 850000,
    paymentType: 'Booking Amount',
    method: 'NEFT',
    status: 'COMPLETED',
    paidDate: new Date('2024-01-15'),
    milestone: 'Booking',
  },
  {
    id: '2',
    receiptNumber: 'REC-2024-002',
    amount: 1700000,
    paymentType: 'Installment',
    method: 'RTGS',
    status: 'COMPLETED',
    paidDate: new Date('2024-02-15'),
    milestone: 'Agreement',
  },
  {
    id: '3',
    receiptNumber: 'REC-2024-003',
    amount: 1700000,
    paymentType: 'Installment',
    method: 'NEFT',
    status: 'COMPLETED',
    paidDate: new Date('2024-03-20'),
    milestone: 'Foundation',
  },
  {
    id: '4',
    receiptNumber: 'REC-2024-004',
    amount: 850000,
    paymentType: 'Installment',
    method: '',
    status: 'PENDING',
    dueDate: new Date('2024-05-15'),
    milestone: 'First Floor Slab',
  },
];

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function MyPaymentsPage() {
  const [payments] = useState<Payment[]>(mockPayments);
  const [searchTerm, setSearchTerm] = useState('');

  const stats = {
    totalPaid: payments.filter(p => p.status === 'COMPLETED').reduce((sum, p) => sum + p.amount, 0),
    totalPending: payments.filter(p => p.status === 'PENDING').reduce((sum, p) => sum + p.amount, 0),
    completedCount: payments.filter(p => p.status === 'COMPLETED').length,
    pendingCount: payments.filter(p => p.status === 'PENDING').length,
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-800';
      case 'PENDING': return 'bg-yellow-100 text-yellow-800';
      case 'FAILED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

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
      {stats.totalPending > 0 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <AlertTriangle className="h-8 w-8 text-orange-600" />
                <div>
                  <p className="font-semibold text-orange-800">Upcoming Payment Due</p>
                  <p className="text-sm text-orange-600">First Floor Slab - {formatCurrency(850000)} due on 15 May 2024</p>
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

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
          <CardDescription>All your payment transactions</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Receipt #</TableHead>
                <TableHead>Milestone</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="font-medium">{payment.receiptNumber}</TableCell>
                  <TableCell>{payment.milestone || payment.paymentType}</TableCell>
                  <TableCell className="font-medium">{formatCurrency(payment.amount)}</TableCell>
                  <TableCell>{payment.method || '-'}</TableCell>
                  <TableCell>
                    {payment.paidDate 
                      ? format(payment.paidDate, 'dd MMM yyyy')
                      : payment.dueDate 
                        ? `Due: ${format(payment.dueDate, 'dd MMM yyyy')}`
                        : '-'
                    }
                  </TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(payment.status)}>
                      {payment.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {payment.status === 'COMPLETED' && (
                      <Button variant="ghost" size="sm">
                        <Download className="h-4 w-4 mr-1" />
                        Receipt
                      </Button>
                    )}
                    {payment.status === 'PENDING' && (
                      <Button size="sm">
                        Pay
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
