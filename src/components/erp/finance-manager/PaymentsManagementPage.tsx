'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { 
  IndianRupee, Plus, Search, CheckCircle2, Clock, AlertTriangle,
  Send, Eye, Download, Calendar, CreditCard, Wallet, TrendingUp,
  FileText, User, Building2, Filter
} from 'lucide-react';

interface Payment {
  id: string;
  paymentNumber: string;
  customerName: string;
  bookingNumber: string;
  projectName: string;
  unitNumber: string;
  dueAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  dueDate: string;
  paidDate?: string;
  status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';
  paymentMethod?: string;
  milestone: string;
}

const MOCK_PAYMENTS: Payment[] = [
  {
    id: '1',
    paymentNumber: 'PAY-2024-001',
    customerName: 'Rajesh Kumar',
    bookingNumber: 'BK-2024-001',
    projectName: 'Green Valley',
    unitNumber: 'A-301',
    dueAmount: 850000,
    paidAmount: 850000,
    outstandingAmount: 0,
    dueDate: '2024-02-15',
    paidDate: '2024-02-14',
    status: 'PAID',
    paymentMethod: 'NEFT',
    milestone: 'Booking Amount',
  },
  {
    id: '2',
    paymentNumber: 'PAY-2024-002',
    customerName: 'Priya Sharma',
    bookingNumber: 'BK-2024-002',
    projectName: 'Sunrise Heights',
    unitNumber: 'B-202',
    dueAmount: 500000,
    paidAmount: 500000,
    outstandingAmount: 0,
    dueDate: '2024-02-20',
    paidDate: '2024-02-19',
    status: 'PAID',
    paymentMethod: 'Cheque',
    milestone: 'Agreement',
  },
  {
    id: '3',
    paymentNumber: 'PAY-2024-003',
    customerName: 'Amit Patel',
    bookingNumber: 'BK-2024-003',
    projectName: 'Urban Oasis',
    unitNumber: 'C-405',
    dueAmount: 1200000,
    paidAmount: 600000,
    outstandingAmount: 600000,
    dueDate: '2024-03-15',
    status: 'PARTIAL',
    milestone: 'Foundation',
  },
  {
    id: '4',
    paymentNumber: 'PAY-2024-004',
    customerName: 'Sunita Reddy',
    bookingNumber: 'BK-2024-004',
    projectName: 'Green Valley',
    unitNumber: 'D-501',
    dueAmount: 1500000,
    paidAmount: 0,
    outstandingAmount: 1500000,
    dueDate: '2024-03-05',
    status: 'OVERDUE',
    milestone: 'First Slab',
  },
  {
    id: '5',
    paymentNumber: 'PAY-2024-005',
    customerName: 'Vikram Singh',
    bookingNumber: 'BK-2024-005',
    projectName: 'Sunrise Heights',
    unitNumber: 'E-101',
    dueAmount: 800000,
    paidAmount: 0,
    outstandingAmount: 800000,
    dueDate: '2024-03-20',
    status: 'PENDING',
    milestone: 'Brickwork',
  },
];

const STATUS_CONFIG: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; className: string }> = {
  PAID: { label: 'Paid', variant: 'default', className: 'bg-green-600' },
  PARTIAL: { label: 'Partial', variant: 'secondary', className: 'bg-yellow-600 text-white' },
  PENDING: { label: 'Pending', variant: 'outline', className: '' },
  OVERDUE: { label: 'Overdue', variant: 'destructive', className: '' },
};

export function PaymentsManagementPage() {
  const [payments, setPayments] = useState<Payment[]>(MOCK_PAYMENTS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [recordDialogOpen, setRecordDialogOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  const filteredPayments = payments.filter(payment => {
    const matchesSearch = payment.customerName.toLowerCase().includes(search.toLowerCase()) ||
      payment.paymentNumber.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || payment.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Stats
  const stats = {
    totalDue: payments.reduce((sum, p) => sum + p.dueAmount, 0),
    totalCollected: payments.reduce((sum, p) => sum + p.paidAmount, 0),
    totalOutstanding: payments.reduce((sum, p) => sum + p.outstandingAmount, 0),
    overdueCount: payments.filter(p => p.status === 'OVERDUE').length,
    overdueAmount: payments.filter(p => p.status === 'OVERDUE').reduce((sum, p) => sum + p.outstandingAmount, 0),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Payments Management</h2>
          <p className="text-muted-foreground">Track and manage customer payments</p>
        </div>
        <Dialog open={recordDialogOpen} onOpenChange={setRecordDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Record Payment
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Record Payment</DialogTitle>
              <DialogDescription>Enter payment details</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Payment Number</Label>
                <Input placeholder="PAY-2024-XXX" />
              </div>
              <div className="space-y-2">
                <Label>Amount</Label>
                <Input type="number" placeholder="500000" />
              </div>
              <div className="space-y-2">
                <Label>Payment Method</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select method" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NEFT">NEFT</SelectItem>
                    <SelectItem value="RTGS">RTGS</SelectItem>
                    <SelectItem value="IMPS">IMPS</SelectItem>
                    <SelectItem value="CHEQUE">Cheque</SelectItem>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="CARD">Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Transaction Reference</Label>
                <Input placeholder="UTR/Cheque Number" />
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea placeholder="Additional notes..." rows={2} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRecordDialogOpen(false)}>Cancel</Button>
              <Button onClick={() => setRecordDialogOpen(false)}>Record Payment</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <IndianRupee className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Due</p>
                <p className="text-xl font-bold">{formatCurrency(stats.totalDue)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Collected</p>
                <p className="text-xl font-bold text-green-600">{formatCurrency(stats.totalCollected)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-yellow-600" />
              <div>
                <p className="text-sm text-muted-foreground">Outstanding</p>
                <p className="text-xl font-bold">{formatCurrency(stats.totalOutstanding)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-8 w-8 text-red-600" />
              <div>
                <p className="text-sm text-muted-foreground">Overdue</p>
                <p className="text-xl font-bold text-red-600">{stats.overdueCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-purple-600" />
              <div>
                <p className="text-sm text-muted-foreground">Collection Rate</p>
                <p className="text-xl font-bold">{Math.round((stats.totalCollected / stats.totalDue) * 100)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Collection Progress */}
      <Card>
        <CardHeader>
          <CardTitle>Collection Progress</CardTitle>
          <CardDescription>Monthly collection target vs actual</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm">Target: {formatCurrency(50000000)}</span>
                <span className="text-sm font-medium">{formatCurrency(stats.totalCollected)}</span>
              </div>
              <Progress value={(stats.totalCollected / 50000000) * 100} className="h-3" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by customer or payment number..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="PAID">Paid</SelectItem>
                <SelectItem value="PARTIAL">Partial</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="OVERDUE">Overdue</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Payments Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Payment #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Project / Unit</TableHead>
                <TableHead>Milestone</TableHead>
                <TableHead>Due Amount</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Outstanding</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPayments.map(payment => (
                <TableRow key={payment.id}>
                  <TableCell>
                    <span className="font-medium">{payment.paymentNumber}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="text-xs">
                          {payment.customerName.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{payment.customerName}</p>
                        <p className="text-xs text-muted-foreground">{payment.bookingNumber}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p>{payment.projectName}</p>
                    <p className="text-xs text-muted-foreground">{payment.unitNumber}</p>
                  </TableCell>
                  <TableCell>{payment.milestone}</TableCell>
                  <TableCell>{formatCurrency(payment.dueAmount)}</TableCell>
                  <TableCell className="text-green-600">{formatCurrency(payment.paidAmount)}</TableCell>
                  <TableCell className="font-medium">{formatCurrency(payment.outstandingAmount)}</TableCell>
                  <TableCell>{new Date(payment.dueDate).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_CONFIG[payment.status].variant} className={STATUS_CONFIG[payment.status].className}>
                      {STATUS_CONFIG[payment.status].label}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                      {payment.status !== 'PAID' && (
                        <Button variant="ghost" size="sm">
                          <IndianRupee className="h-4 w-4" />
                        </Button>
                      )}
                      <Button variant="ghost" size="sm">
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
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

export default PaymentsManagementPage;
