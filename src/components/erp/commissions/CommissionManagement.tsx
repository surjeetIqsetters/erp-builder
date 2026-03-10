'use client';

// ============================================
// COMMISSION MANAGEMENT MODULE
// Multi-tier commission with clawback support
// ============================================

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Award, Search, DollarSign, Users, TrendingUp, Calendar, CheckCircle,
  Clock, AlertTriangle, Eye, Download, MoreHorizontal, User, Building,
  RefreshCw, Percent, Wallet, FileText, Send
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';

interface Commission {
  id: string;
  bookingId: string;
  partnerId: string;
  
  commissionType: 'PERCENTAGE' | 'FIXED';
  commissionRate: number;
  commissionBase: number;
  
  grossCommission: number;
  tdsAmount: number;
  otherDeductions: number;
  netCommission: number;
  
  payableAmount: number;
  paidAmount: number;
  
  status: 'PENDING' | 'APPROVED' | 'PARTIALLY_PAID' | 'PAID' | 'ON_HOLD' | 'CANCELLED';
  
  approvedById?: string;
  approvedAt?: Date;
  paidAt?: Date;
  paymentReference?: string;
  
  triggerMilestone?: string;
  notes?: string;
  
  createdAt: Date;
  updatedAt: Date;
  
  booking?: {
    bookingNumber: string;
    property?: { unitNumber: string; project?: { name: string } };
  };
  partner?: {
    name: string;
    code: string;
    type: 'SALES_EXECUTIVE' | 'TEAM_LEADER' | 'SALES_MANAGER' | 'CHANNEL_PARTNER' | 'MASTER_CHANNEL_PARTNER' | 'REFERRAL_PARTNER';
  };
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (date: Date | string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

// Commission structure from the document
const COMMISSION_STRUCTURE = [
  { type: 'SALES_EXECUTIVE', min: 0.5, max: 1.5, default: 1.0, trigger: 'Collection-based', clawback: '6 months' },
  { type: 'TEAM_LEADER', min: 0.1, max: 0.2, default: 0.15, trigger: 'Team collection', clawback: '6 months' },
  { type: 'SALES_MANAGER', min: 0.05, max: 0.1, default: 0.08, trigger: 'Department collection', clawback: '6 months' },
  { type: 'CHANNEL_PARTNER', min: 2.0, max: 5.0, default: 3.0, trigger: 'Booking/Collection', clawback: 'N/A' },
  { type: 'MASTER_CHANNEL_PARTNER', min: 0.5, max: 1.0, default: 0.75, trigger: 'Network sales', clawback: 'N/A' },
  { type: 'REFERRAL_PARTNER', min: 0.25, max: 0.5, default: 0.35, trigger: 'Booking completion', clawback: 'N/A' },
];

export function CommissionManagement() {
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    status: 'all',
    type: 'all',
    search: '',
  });
  const [approveOpen, setApproveOpen] = useState(false);
  const [selectedCommission, setSelectedCommission] = useState<Commission | null>(null);

  const fetchCommissions = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/commissions');
      const data = await response.json();
      if (data.success) {
        setCommissions(data.data);
      }
    } catch (error) {
      console.error('Error fetching commissions:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCommissions();
  }, [fetchCommissions]);

  const stats = {
    total: commissions.length,
    pending: commissions.filter(c => c.status === 'PENDING').length,
    approved: commissions.filter(c => c.status === 'APPROVED').length,
    paid: commissions.filter(c => c.status === 'PAID').length,
    totalGross: commissions.reduce((s, c) => s + c.grossCommission, 0),
    totalTDS: commissions.reduce((s, c) => s + c.tdsAmount, 0),
    totalNet: commissions.reduce((s, c) => s + c.netCommission, 0),
    totalPaid: commissions.reduce((s, c) => s + c.paidAmount, 0),
    totalPending: commissions.filter(c => c.status !== 'PAID').reduce((s, c) => s + c.netCommission - c.paidAmount, 0),
  };

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-9 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="text-xl font-bold">{stats.total}</p>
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
            <p className="text-xs text-muted-foreground">Approved</p>
            <p className="text-xl font-bold text-blue-600">{stats.approved}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Paid</p>
            <p className="text-xl font-bold text-green-600">{stats.paid}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Gross</p>
            <p className="text-lg font-bold">{formatCurrency(stats.totalGross)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">TDS</p>
            <p className="text-lg font-bold text-red-600">{formatCurrency(stats.totalTDS)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Net Payable</p>
            <p className="text-lg font-bold">{formatCurrency(stats.totalNet)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Disbursed</p>
            <p className="text-lg font-bold text-green-600">{formatCurrency(stats.totalPaid)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Pending Disb.</p>
            <p className="text-lg font-bold text-amber-600">{formatCurrency(stats.totalPending)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Commission Structure Reference */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Commission Structure</CardTitle>
          <CardDescription>Standard commission rates by stakeholder type</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Stakeholder Type</TableHead>
                <TableHead>Commission Range</TableHead>
                <TableHead>Default</TableHead>
                <TableHead>Payment Trigger</TableHead>
                <TableHead>Clawback Period</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {COMMISSION_STRUCTURE.map((item) => (
                <TableRow key={item.type}>
                  <TableCell className="font-medium">{item.type.replace(/_/g, ' ')}</TableCell>
                  <TableCell>{item.min}% - {item.max}%</TableCell>
                  <TableCell><Badge>{item.default}%</Badge></TableCell>
                  <TableCell className="text-muted-foreground">{item.trigger}</TableCell>
                  <TableCell className="text-muted-foreground">{item.clawback}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search commissions..." className="pl-10" />
        </div>
        <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="APPROVED">Approved</SelectItem>
            <SelectItem value="PAID">Paid</SelectItem>
            <SelectItem value="ON_HOLD">On Hold</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Commissions Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Booking</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Base</TableHead>
                  <TableHead>Rate</TableHead>
                  <TableHead>Gross</TableHead>
                  <TableHead>TDS</TableHead>
                  <TableHead>Net</TableHead>
                  <TableHead>Paid</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-8">Loading...</TableCell>
                  </TableRow>
                ) : commissions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                      No commissions found. Commissions are generated automatically when bookings are confirmed.
                    </TableCell>
                  </TableRow>
                ) : (
                  commissions.map((commission) => (
                    <TableRow key={commission.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{commission.booking?.bookingNumber}</p>
                          <p className="text-xs text-muted-foreground">
                            {commission.booking?.property?.unitNumber}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{commission.partner?.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {commission.partner?.type.replace(/_/g, ' ')}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {commission.commissionType === 'PERCENTAGE' ? '%' : 'Fixed'}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatCurrency(commission.commissionBase)}</TableCell>
                      <TableCell>{commission.commissionRate}%</TableCell>
                      <TableCell>{formatCurrency(commission.grossCommission)}</TableCell>
                      <TableCell className="text-red-600">{formatCurrency(commission.tdsAmount)}</TableCell>
                      <TableCell className="font-bold">{formatCurrency(commission.netCommission)}</TableCell>
                      <TableCell className="text-green-600">{formatCurrency(commission.paidAmount)}</TableCell>
                      <TableCell>
                        <Badge className={
                          commission.status === 'PAID' ? 'bg-green-500' :
                          commission.status === 'APPROVED' ? 'bg-blue-500' :
                          commission.status === 'ON_HOLD' ? 'bg-orange-500' :
                          'bg-yellow-500'
                        }>
                          {commission.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>
                              <Eye className="h-4 w-4 mr-2" /> View Details
                            </DropdownMenuItem>
                            {commission.status === 'PENDING' && (
                              <DropdownMenuItem onClick={() => { setSelectedCommission(commission); setApproveOpen(true); }}>
                                <CheckCircle className="h-4 w-4 mr-2" /> Approve
                              </DropdownMenuItem>
                            )}
                            {commission.status === 'APPROVED' && (
                              <DropdownMenuItem>
                                <Wallet className="h-4 w-4 mr-2" /> Disburse
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem>
                              <FileText className="h-4 w-4 mr-2" /> View Statement
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default CommissionManagement;
