'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  IndianRupee, Download, Eye, Calendar, CheckCircle, Clock,
  Wallet, TrendingUp, FileText, Building, Percent, AlertTriangle
} from 'lucide-react';
import { format } from 'date-fns';

// Types
interface Commission {
  id: string;
  bookingId: string;
  bookingNumber: string;
  customerName: string;
  project: string;
  unitNumber: string;
  bookingAmount: number;
  commissionRate: number;
  grossCommission: number;
  tdsAmount: number;
  netCommission: number;
  paidAmount: number;
  status: 'PENDING' | 'APPROVED' | 'PARTIALLY_PAID' | 'PAID' | 'ON_HOLD';
  bookingDate: Date;
  approvedAt?: Date;
  paidAt?: Date;
  milestone: string;
}

// Mock data
const mockCommissions: Commission[] = [
  {
    id: '1',
    bookingId: 'B001',
    bookingNumber: 'BK-2024-001',
    customerName: 'Amit Sharma',
    project: 'Green Valley',
    unitNumber: 'A-301',
    bookingAmount: 8500000,
    commissionRate: 2,
    grossCommission: 170000,
    tdsAmount: 17000,
    netCommission: 153000,
    paidAmount: 153000,
    status: 'PAID',
    bookingDate: new Date('2024-01-15'),
    approvedAt: new Date('2024-01-20'),
    paidAt: new Date('2024-02-05'),
    milestone: 'Booking Complete',
  },
  {
    id: '2',
    bookingId: 'B002',
    bookingNumber: 'BK-2024-002',
    customerName: 'Priya Patel',
    project: 'Sunrise Heights',
    unitNumber: 'B-502',
    bookingAmount: 6500000,
    commissionRate: 2,
    grossCommission: 130000,
    tdsAmount: 13000,
    netCommission: 117000,
    paidAmount: 0,
    status: 'APPROVED',
    bookingDate: new Date('2024-02-20'),
    approvedAt: new Date('2024-02-25'),
    milestone: 'Booking Complete',
  },
  {
    id: '3',
    bookingId: 'B003',
    bookingNumber: 'BK-2024-003',
    customerName: 'Sneha Reddy',
    project: 'Green Valley',
    unitNumber: 'C-201',
    bookingAmount: 7200000,
    commissionRate: 2,
    grossCommission: 144000,
    tdsAmount: 14400,
    netCommission: 129600,
    paidAmount: 0,
    status: 'PENDING',
    bookingDate: new Date('2024-03-10'),
    milestone: 'Awaiting Agreement',
  },
];

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function PartnerCommissionsPage() {
  const [commissions] = useState<Commission[]>(mockCommissions);
  const [activeTab, setActiveTab] = useState('all');

  const stats = {
    totalEarned: commissions.filter(c => c.status === 'PAID').reduce((sum, c) => sum + c.netCommission, 0),
    pendingApproval: commissions.filter(c => c.status === 'PENDING').reduce((sum, c) => sum + c.netCommission, 0),
    approvedPending: commissions.filter(c => c.status === 'APPROVED').reduce((sum, c) => sum + c.netCommission, 0),
    totalBookings: commissions.length,
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-yellow-100 text-yellow-800';
      case 'APPROVED': return 'bg-blue-100 text-blue-800';
      case 'PARTIALLY_PAID': return 'bg-orange-100 text-orange-800';
      case 'PAID': return 'bg-green-100 text-green-800';
      case 'ON_HOLD': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Commissions</h1>
          <p className="text-gray-500">Track your earned commissions</p>
        </div>
        <Button variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Download Statement
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Earned</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalEarned)}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-400"/>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending Approval</p>
                <p className="text-2xl font-bold text-yellow-600">{formatCurrency(stats.pendingApproval)}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-400"/>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Approved - Unpaid</p>
                <p className="text-2xl font-bold text-blue-600">{formatCurrency(stats.approvedPending)}</p>
              </div>
              <Wallet className="h-8 w-8 text-blue-400"/>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Bookings</p>
                <p className="text-2xl font-bold">{stats.totalBookings}</p>
              </div>
              <Building className="h-8 w-8 text-gray-400"/>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Commission Summary Card */}
      <Card>
        <CardHeader>
          <CardTitle>Commission Summary</CardTitle>
          <CardDescription>Your commission rate: 2% on booking value</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Total Bookings Value</span>
              <span className="font-medium">{formatCurrency(commissions.reduce((sum, c) => sum + c.bookingAmount, 0))}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Gross Commission</span>
              <span className="font-medium">{formatCurrency(commissions.reduce((sum, c) => sum + c.grossCommission, 0))}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">TDS Deducted (10%)</span>
              <span className="font-medium text-red-600">-{formatCurrency(commissions.reduce((sum, c) => sum + c.tdsAmount, 0))}</span>
            </div>
            <div className="flex justify-between items-center border-t pt-4">
              <span className="font-medium">Net Commission</span>
              <span className="font-bold text-lg">{formatCurrency(commissions.reduce((sum, c) => sum + c.netCommission, 0))}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="paid">Paid</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-6">
          <CommissionTable commissions={commissions} getStatusColor={getStatusColor} />
        </TabsContent>
        <TabsContent value="pending" className="mt-6">
          <CommissionTable commissions={commissions.filter(c => c.status === 'PENDING')} getStatusColor={getStatusColor} />
        </TabsContent>
        <TabsContent value="approved" className="mt-6">
          <CommissionTable commissions={commissions.filter(c => c.status === 'APPROVED')} getStatusColor={getStatusColor} />
        </TabsContent>
        <TabsContent value="paid" className="mt-6">
          <CommissionTable commissions={commissions.filter(c => c.status === 'PAID')} getStatusColor={getStatusColor} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function CommissionTable({ commissions, getStatusColor }: { commissions: Commission[], getStatusColor: (status: string) => string }) {
  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Booking</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Project</TableHead>
              <TableHead>Booking Amount</TableHead>
              <TableHead>Commission</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {commissions.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-gray-500">No commissions found</TableCell></TableRow>
            ) : (
              commissions.map((commission) => (
                <TableRow key={commission.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{commission.bookingNumber}</p>
                      <p className="text-sm text-muted-foreground">{commission.unitNumber}</p>
                    </div>
                  </TableCell>
                  <TableCell>{commission.customerName}</TableCell>
                  <TableCell>{commission.project}</TableCell>
                  <TableCell>{formatCurrency(commission.bookingAmount)}</TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium">{formatCurrency(commission.netCommission)}</p>
                      <p className="text-xs text-muted-foreground">{commission.commissionRate}%</p>
                    </div>
                  </TableCell>
                  <TableCell><Badge className={getStatusColor(commission.status)}>{commission.status.replace('_', ' ')}</Badge></TableCell>
                  <TableCell><Button variant="ghost" size="sm"><Eye className="h-4 w-4"/></Button></TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
