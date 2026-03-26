'use client';

// ============================================
// COMMISSIONS PAGE - Finance Manager
// Commission management with approval workflow
// ============================================

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Award, Search, DollarSign, Users, TrendingUp, Calendar, CheckCircle,
  Clock, AlertTriangle, Eye, Download, MoreHorizontal, User, Building,
  RefreshCw, Percent, Wallet, FileText, Send, X, Calculator,
  ChevronDown, Filter, ArrowUpRight, Ban, CreditCard
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useCommissions } from '@/hooks/use-erp-api';
import { Skeleton } from '@/components/ui/skeleton';

// Types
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
  approvedAt?: string;
  paidAt?: string;
  paymentReference?: string;
  triggerMilestone?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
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

interface PartnerBreakdown {
  partnerId: string;
  partnerName: string;
  partnerType: string;
  totalCommissions: number;
  paidCommissions: number;
  pendingCommissions: number;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
}

// Mock data
const mockCommissions: Commission[] = [
  {
    id: '1',
    bookingId: 'BK-001',
    partnerId: 'CP-001',
    commissionType: 'PERCENTAGE',
    commissionRate: 3,
    commissionBase: 5000000,
    grossCommission: 150000,
    tdsAmount: 15000,
    otherDeductions: 0,
    netCommission: 135000,
    payableAmount: 135000,
    paidAmount: 0,
    status: 'PENDING',
    triggerMilestone: 'BOOKING_CONFIRMATION',
    createdAt: '2024-01-15',
    updatedAt: '2024-01-15',
    booking: {
      bookingNumber: 'BK-2024-0156',
      property: { unitNumber: 'A-101', project: { name: 'Prestige Lakeside' } }
    },
    partner: {
      name: 'ABC Realtors',
      code: 'CP001',
      type: 'CHANNEL_PARTNER'
    }
  },
  {
    id: '2',
    bookingId: 'BK-002',
    partnerId: 'SE-001',
    commissionType: 'PERCENTAGE',
    commissionRate: 1,
    commissionBase: 3500000,
    grossCommission: 35000,
    tdsAmount: 3500,
    otherDeductions: 0,
    netCommission: 31500,
    payableAmount: 31500,
    paidAmount: 31500,
    status: 'PAID',
    triggerMilestone: '50_PERCENT_PAYMENT',
    paidAt: '2024-02-20',
    paymentReference: 'PAY-2024-CP-001',
    createdAt: '2024-01-20',
    updatedAt: '2024-02-20',
    booking: {
      bookingNumber: 'BK-2024-0157',
      property: { unitNumber: 'B-502', project: { name: 'Brigade Gateway' } }
    },
    partner: {
      name: 'Rahul Sharma',
      code: 'SE001',
      type: 'SALES_EXECUTIVE'
    }
  },
  {
    id: '3',
    bookingId: 'BK-003',
    partnerId: 'CP-002',
    commissionType: 'PERCENTAGE',
    commissionRate: 2.5,
    commissionBase: 4200000,
    grossCommission: 105000,
    tdsAmount: 10500,
    otherDeductions: 0,
    netCommission: 94500,
    payableAmount: 94500,
    paidAmount: 50000,
    status: 'PARTIALLY_PAID',
    triggerMilestone: 'AGREEMENT_SIGNED',
    createdAt: '2024-02-01',
    updatedAt: '2024-03-15',
    booking: {
      bookingNumber: 'BK-2024-0158',
      property: { unitNumber: 'C-203', project: { name: 'Urban Heights' } }
    },
    partner: {
      name: 'XYZ Properties',
      code: 'CP002',
      type: 'CHANNEL_PARTNER'
    }
  },
  {
    id: '4',
    bookingId: 'BK-004',
    partnerId: 'TL-001',
    commissionType: 'PERCENTAGE',
    commissionRate: 0.15,
    commissionBase: 8000000,
    grossCommission: 12000,
    tdsAmount: 1200,
    otherDeductions: 0,
    netCommission: 10800,
    payableAmount: 10800,
    paidAmount: 0,
    status: 'APPROVED',
    approvedAt: '2024-03-10',
    createdAt: '2024-02-15',
    updatedAt: '2024-03-10',
    booking: {
      bookingNumber: 'BK-2024-0159',
      property: { unitNumber: 'D-401', project: { name: 'Prestige Lakeside' } }
    },
    partner: {
      name: 'Priya Verma',
      code: 'TL001',
      type: 'TEAM_LEADER'
    }
  },
  {
    id: '5',
    bookingId: 'BK-005',
    partnerId: 'CP-001',
    commissionType: 'PERCENTAGE',
    commissionRate: 3,
    commissionBase: 6000000,
    grossCommission: 180000,
    tdsAmount: 18000,
    otherDeductions: 2000,
    netCommission: 160000,
    payableAmount: 160000,
    paidAmount: 0,
    status: 'ON_HOLD',
    triggerMilestone: 'BOOKING_CONFIRMATION',
    notes: 'On hold pending verification',
    createdAt: '2024-03-01',
    updatedAt: '2024-03-05',
    booking: {
      bookingNumber: 'BK-2024-0160',
      property: { unitNumber: 'E-301', project: { name: 'Brigade Gateway' } }
    },
    partner: {
      name: 'ABC Realtors',
      code: 'CP001',
      type: 'CHANNEL_PARTNER'
    }
  }
];

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (date: string | Date) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'PAID': return 'bg-green-100 text-green-700 border-green-200';
    case 'APPROVED': return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'PARTIALLY_PAID': return 'bg-amber-100 text-amber-700 border-amber-200';
    case 'PENDING': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    case 'ON_HOLD': return 'bg-orange-100 text-orange-700 border-orange-200';
    case 'CANCELLED': return 'bg-red-100 text-red-700 border-red-200';
    default: return 'bg-gray-100 text-gray-700';
  }
};

const getPartnerTypeLabel = (type: string) => {
  return type.replace(/_/g, ' ');
};

// Commission structure reference
const COMMISSION_STRUCTURE = [
  { type: 'SALES_EXECUTIVE', min: 0.5, max: 1.5, default: 1.0, trigger: 'Collection-based', clawback: '6 months' },
  { type: 'TEAM_LEADER', min: 0.1, max: 0.2, default: 0.15, trigger: 'Team collection', clawback: '6 months' },
  { type: 'SALES_MANAGER', min: 0.05, max: 0.1, default: 0.08, trigger: 'Department collection', clawback: '6 months' },
  { type: 'CHANNEL_PARTNER', min: 2.0, max: 5.0, default: 3.0, trigger: 'Booking/Collection', clawback: 'N/A' },
  { type: 'MASTER_CHANNEL_PARTNER', min: 0.5, max: 1.0, default: 0.75, trigger: 'Network sales', clawback: 'N/A' },
  { type: 'REFERRAL_PARTNER', min: 0.25, max: 0.5, default: 0.35, trigger: 'Booking completion', clawback: 'N/A' },
];

export function CommissionsPage() {
  const [commissions, setCommissions] = useState<Commission[]>(mockCommissions);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [filters, setFilters] = useState({
    status: 'all',
    partnerType: 'all',
    search: '',
  });
  
  // Dialogs
  const [approveOpen, setApproveOpen] = useState(false);
  const [disburseOpen, setDisburseOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [selectedCommission, setSelectedCommission] = useState<Commission | null>(null);
  
  // Form state
  const [approveForm, setApproveForm] = useState({ notes: '' });
  const [disburseForm, setDisburseForm] = useState({
    amount: 0,
    paymentReference: '',
    notes: ''
  });
  const [rejectForm, setRejectForm] = useState({ reason: '' });
  const [calculatorForm, setCalculatorForm] = useState({
    partnerType: 'CHANNEL_PARTNER',
    baseAmount: 0,
    customRate: 0,
  });

  const fetchCommissions = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/commissions');
      const data = await response.json();
      if (data.success && data.data?.length > 0) {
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

  // Filter commissions based on tab
  const getFilteredByTab = () => {
    switch (activeTab) {
      case 'pending': return commissions.filter(c => c.status === 'PENDING');
      case 'approved': return commissions.filter(c => c.status === 'APPROVED');
      case 'paid': return commissions.filter(c => c.status === 'PAID' || c.status === 'PARTIALLY_PAID');
      default: return commissions;
    }
  };

  // Apply additional filters
  const filteredCommissions = getFilteredByTab().filter((commission) => {
    if (filters.status !== 'all' && commission.status !== filters.status) return false;
    if (filters.partnerType !== 'all' && commission.partner?.type !== filters.partnerType) return false;
    if (filters.search) {
      const search = filters.search.toLowerCase();
      const matchPartner = commission.partner?.name?.toLowerCase().includes(search);
      const matchBooking = commission.booking?.bookingNumber?.toLowerCase().includes(search);
      if (!matchPartner && !matchBooking) return false;
    }
    return true;
  });

  // Statistics
  const stats = {
    total: commissions.length,
    pending: commissions.filter(c => c.status === 'PENDING').length,
    approved: commissions.filter(c => c.status === 'APPROVED').length,
    partiallyPaid: commissions.filter(c => c.status === 'PARTIALLY_PAID').length,
    paid: commissions.filter(c => c.status === 'PAID').length,
    onHold: commissions.filter(c => c.status === 'ON_HOLD').length,
    totalGross: commissions.reduce((s, c) => s + c.grossCommission, 0),
    totalTDS: commissions.reduce((s, c) => s + c.tdsAmount, 0),
    totalNet: commissions.reduce((s, c) => s + c.netCommission, 0),
    totalPaid: commissions.reduce((s, c) => s + c.paidAmount, 0),
    totalPending: commissions.filter(c => c.status !== 'PAID').reduce((s, c) => s + c.netCommission - c.paidAmount, 0),
  };

  // Partner breakdown
  const partnerBreakdown: PartnerBreakdown[] = [];
  commissions.forEach(c => {
    const existing = partnerBreakdown.find(p => p.partnerId === c.partnerId);
    if (existing) {
      existing.totalCommissions++;
      if (c.status === 'PAID') existing.paidCommissions++;
      if (c.status === 'PENDING' || c.status === 'APPROVED') existing.pendingCommissions++;
      existing.totalAmount += c.netCommission;
      existing.paidAmount += c.paidAmount;
      existing.pendingAmount += c.netCommission - c.paidAmount;
    } else {
      partnerBreakdown.push({
        partnerId: c.partnerId,
        partnerName: c.partner?.name || 'Unknown',
        partnerType: c.partner?.type || 'Unknown',
        totalCommissions: 1,
        paidCommissions: c.status === 'PAID' ? 1 : 0,
        pendingCommissions: (c.status === 'PENDING' || c.status === 'APPROVED') ? 1 : 0,
        totalAmount: c.netCommission,
        paidAmount: c.paidAmount,
        pendingAmount: c.netCommission - c.paidAmount,
      });
    }
  });

  const approveCommission = async () => {
    if (!selectedCommission) return;
    console.log('Approving commission:', selectedCommission.id);
    setApproveOpen(false);
    setApproveForm({ notes: '' });
  };

  const disburseCommission = async () => {
    if (!selectedCommission) return;
    console.log('Disbursing commission:', { commissionId: selectedCommission.id, ...disburseForm });
    setDisburseOpen(false);
    setDisburseForm({ amount: 0, paymentReference: '', notes: '' });
  };

  const rejectCommission = async () => {
    if (!selectedCommission) return;
    console.log('Rejecting commission:', { commissionId: selectedCommission.id, ...rejectForm });
    setRejectOpen(false);
    setRejectForm({ reason: '' });
  };

  const calculateCommission = () => {
    const structure = COMMISSION_STRUCTURE.find(s => s.type === calculatorForm.partnerType);
    const rate = calculatorForm.customRate || structure?.default || 0;
    const gross = (calculatorForm.baseAmount * rate) / 100;
    const tds = gross * 0.1;
    const net = gross - tds;
    return { gross, tds, net, rate };
  };

  const pendingApprovals = commissions.filter(c => c.status === 'PENDING');

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Commissions Management</h1>
          <p className="text-sm text-gray-500">Manage partner commissions and payouts</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setCalculatorOpen(true)}>
            <Calculator className="h-4 w-4 mr-2" /> Calculator
          </Button>
          <Button variant="outline" onClick={fetchCommissions}>
            <RefreshCw className="h-4 w-4 mr-2" /> Refresh
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-purple-600 dark:text-purple-400">Total</p>
                <p className="text-2xl font-bold text-purple-700 dark:text-purple-300">{stats.total}</p>
              </div>
              <Award className="h-8 w-8 text-purple-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-yellow-600 dark:text-yellow-400">Pending</p>
                <p className="text-2xl font-bold text-yellow-700 dark:text-yellow-300">{stats.pending}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-blue-600 dark:text-blue-400">Approved</p>
                <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{stats.approved}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-blue-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-green-600 dark:text-green-400">Paid</p>
                <p className="text-2xl font-bold text-green-700 dark:text-green-300">{stats.paid}</p>
              </div>
              <Wallet className="h-8 w-8 text-green-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-orange-600 dark:text-orange-400">On Hold</p>
                <p className="text-2xl font-bold text-orange-700 dark:text-orange-300">{stats.onHold}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-orange-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-red-600 dark:text-red-400">TDS Deducted</p>
                <p className="text-lg font-bold text-red-700 dark:text-red-300">{formatCurrency(stats.totalTDS)}</p>
              </div>
              <Percent className="h-8 w-8 text-red-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Gross Commission</p>
                <p className="text-2xl font-bold">{formatCurrency(stats.totalGross)}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-blue-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Net Payable</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalNet)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-green-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Disbursed</p>
                <p className="text-2xl font-bold text-blue-600">{formatCurrency(stats.totalPaid)}</p>
              </div>
              <CreditCard className="h-8 w-8 text-blue-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex items-center justify-between">
          <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
            <TabsTrigger value="all">All ({stats.total})</TabsTrigger>
            <TabsTrigger value="pending">Pending ({stats.pending})</TabsTrigger>
            <TabsTrigger value="approved">Approved ({stats.approved})</TabsTrigger>
            <TabsTrigger value="paid">Paid ({stats.paid + stats.partiallyPaid})</TabsTrigger>
          </TabsList>
          
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search..."
                className="pl-10 w-64"
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
            <Select value={filters.partnerType} onValueChange={(v) => setFilters({ ...filters, partnerType: v })}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Partner Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Partners</SelectItem>
                <SelectItem value="SALES_EXECUTIVE">Sales Executive</SelectItem>
                <SelectItem value="TEAM_LEADER">Team Leader</SelectItem>
                <SelectItem value="SALES_MANAGER">Sales Manager</SelectItem>
                <SelectItem value="CHANNEL_PARTNER">Channel Partner</SelectItem>
                <SelectItem value="MASTER_CHANNEL_PARTNER">Master Partner</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Pending Approvals Section */}
        {activeTab === 'pending' && pendingApprovals.length > 0 && (
          <TabsContent value="pending" className="mt-6 space-y-4">
            <Card className="border-amber-200 bg-amber-50 dark:bg-amber-900/10">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                    Pending Approvals ({pendingApprovals.length})
                  </CardTitle>
                </div>
                <CardDescription>Review and approve or reject commission requests</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {pendingApprovals.map((commission) => (
                  <div key={commission.id} className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-lg border">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-purple-100 text-purple-700">
                          {commission.partner?.name?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{commission.partner?.name}</p>
                        <p className="text-sm text-gray-500">
                          {commission.booking?.bookingNumber} • {commission.booking?.property?.project?.name}
                        </p>
                        <p className="text-xs text-gray-400">
                          {getPartnerTypeLabel(commission.partner?.type || '')} • {formatCurrency(commission.netCommission)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => { setSelectedCommission(commission); setRejectOpen(true); }}>
                        <X className="h-4 w-4 mr-1" /> Reject
                      </Button>
                      <Button size="sm" onClick={() => { setSelectedCommission(commission); setApproveOpen(true); }}>
                        <CheckCircle className="h-4 w-4 mr-1" /> Approve
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* All Commissions Tab */}
        <TabsContent value="all" className="mt-6">
          {/* Partner-wise Breakdown */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg">Partner-wise Breakdown</CardTitle>
              <CardDescription>Commission summary by partner</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Partner</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-center">Total</TableHead>
                      <TableHead className="text-center">Paid</TableHead>
                      <TableHead className="text-center">Pending</TableHead>
                      <TableHead className="text-right">Total Amount</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Pending</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {partnerBreakdown.map((partner) => (
                      <TableRow key={partner.partnerId}>
                        <TableCell className="font-medium">{partner.partnerName}</TableCell>
                        <TableCell>{getPartnerTypeLabel(partner.partnerType)}</TableCell>
                        <TableCell className="text-center">{partner.totalCommissions}</TableCell>
                        <TableCell className="text-center text-green-600">{partner.paidCommissions}</TableCell>
                        <TableCell className="text-center text-amber-600">{partner.pendingCommissions}</TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(partner.totalAmount)}</TableCell>
                        <TableCell className="text-right text-green-600">{formatCurrency(partner.paidAmount)}</TableCell>
                        <TableCell className="text-right text-amber-600">{formatCurrency(partner.pendingAmount)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Commissions Table for all tabs */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50 dark:bg-gray-800">
                    <TableHead className="font-semibold">Booking</TableHead>
                    <TableHead className="font-semibold">Partner</TableHead>
                    <TableHead className="font-semibold">Type</TableHead>
                    <TableHead className="font-semibold text-right">Base</TableHead>
                    <TableHead className="font-semibold">Rate</TableHead>
                    <TableHead className="font-semibold text-right">Gross</TableHead>
                    <TableHead className="font-semibold text-right">TDS</TableHead>
                    <TableHead className="font-semibold text-right">Net</TableHead>
                    <TableHead className="font-semibold text-right">Paid</TableHead>
                    <TableHead className="font-semibold">Status</TableHead>
                    <TableHead className="font-semibold text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={11} className="text-center py-12">
                        <RefreshCw className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                        <p className="mt-2 text-muted-foreground">Loading commissions...</p>
                      </TableCell>
                    </TableRow>
                  ) : filteredCommissions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={11} className="text-center py-12 text-muted-foreground">
                        <Award className="h-12 w-12 mx-auto opacity-30 mb-2" />
                        <p>No commissions found</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredCommissions.map((commission) => (
                      <TableRow key={commission.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <TableCell>
                          <div>
                            <p className="font-medium">{commission.booking?.bookingNumber}</p>
                            <p className="text-xs text-gray-500">{commission.booking?.property?.unitNumber}</p>
                            <p className="text-xs text-gray-400">{commission.booking?.property?.project?.name}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="text-xs bg-purple-100 text-purple-700">
                                {commission.partner?.name?.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{commission.partner?.name}</p>
                              <p className="text-xs text-gray-500">{getPartnerTypeLabel(commission.partner?.type || '')}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {commission.commissionType === 'PERCENTAGE' ? '%' : 'Fixed'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{formatCurrency(commission.commissionBase)}</TableCell>
                        <TableCell>
                          <span className="font-medium">{commission.commissionRate}%</span>
                        </TableCell>
                        <TableCell className="text-right">{formatCurrency(commission.grossCommission)}</TableCell>
                        <TableCell className="text-right text-red-600">{formatCurrency(commission.tdsAmount)}</TableCell>
                        <TableCell className="text-right font-bold">{formatCurrency(commission.netCommission)}</TableCell>
                        <TableCell className="text-right text-green-600">{formatCurrency(commission.paidAmount)}</TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(commission.status)}>
                            {commission.status.replace(/_/g, ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem onClick={() => { setSelectedCommission(commission); setDetailOpen(true); }}>
                                <Eye className="h-4 w-4 mr-2" /> View Details
                              </DropdownMenuItem>
                              
                              {commission.status === 'PENDING' && (
                                <>
                                  <DropdownMenuItem onClick={() => { setSelectedCommission(commission); setApproveOpen(true); }}>
                                    <CheckCircle className="h-4 w-4 mr-2" /> Approve
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => { setSelectedCommission(commission); setRejectOpen(true); }}>
                                    <Ban className="h-4 w-4 mr-2" /> Reject
                                  </DropdownMenuItem>
                                </>
                              )}
                              
                              {(commission.status === 'APPROVED' || commission.status === 'PARTIALLY_PAID') && (
                                <DropdownMenuItem onClick={() => { 
                                  setSelectedCommission(commission); 
                                  setDisburseForm({ ...disburseForm, amount: commission.netCommission - commission.paidAmount });
                                  setDisburseOpen(true); 
                                }}>
                                  <Wallet className="h-4 w-4 mr-2" /> Disburse
                                </DropdownMenuItem>
                              )}
                              
                              <DropdownMenuSeparator />
                              <DropdownMenuItem>
                                <FileText className="h-4 w-4 mr-2" /> View Statement
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Download className="h-4 w-4 mr-2" /> Export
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
      </Tabs>

      {/* Commission Structure Reference */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Commission Structure</CardTitle>
          <CardDescription>Standard commission rates by stakeholder type</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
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
          </div>
        </CardContent>
      </Card>

      {/* Approve Dialog */}
      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Approve Commission</DialogTitle>
            <DialogDescription>
              Review and approve this commission request
            </DialogDescription>
          </DialogHeader>
          
          {selectedCommission && (
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-blue-700">Partner</span>
                  <span className="font-medium">{selectedCommission.partner?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-700">Booking</span>
                  <span>{selectedCommission.booking?.bookingNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-700">Net Commission</span>
                  <span className="font-bold text-lg">{formatCurrency(selectedCommission.netCommission)}</span>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Notes (Optional)</Label>
                <Textarea
                  value={approveForm.notes}
                  onChange={(e) => setApproveForm({ notes: e.target.value })}
                  placeholder="Add any notes..."
                  rows={2}
                />
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveOpen(false)}>Cancel</Button>
            <Button onClick={approveCommission}>
              <CheckCircle className="h-4 w-4 mr-2" /> Approve
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Commission</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejection
            </DialogDescription>
          </DialogHeader>
          
          {selectedCommission && (
            <div className="space-y-4">
              <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <p className="text-red-700 font-medium">{selectedCommission.partner?.name}</p>
                <p className="text-red-600">{formatCurrency(selectedCommission.netCommission)}</p>
              </div>
              
              <div className="space-y-2">
                <Label>Reason *</Label>
                <Textarea
                  value={rejectForm.reason}
                  onChange={(e) => setRejectForm({ reason: e.target.value })}
                  placeholder="Enter rejection reason..."
                  rows={3}
                />
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={rejectCommission}>
              <Ban className="h-4 w-4 mr-2" /> Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Disburse Dialog */}
      <Dialog open={disburseOpen} onOpenChange={setDisburseOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Disburse Commission</DialogTitle>
            <DialogDescription>
              Process payment to partner
            </DialogDescription>
          </DialogHeader>
          
          {selectedCommission && (
            <div className="space-y-4">
              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-green-700">Partner</span>
                  <span className="font-medium">{selectedCommission.partner?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-green-700">Net Payable</span>
                  <span className="font-bold">{formatCurrency(selectedCommission.netCommission)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-green-700">Already Paid</span>
                  <span>{formatCurrency(selectedCommission.paidAmount)}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="text-green-700 font-medium">Remaining</span>
                  <span className="font-bold text-lg">{formatCurrency(selectedCommission.netCommission - selectedCommission.paidAmount)}</span>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Disbursement Amount *</Label>
                <Input
                  type="number"
                  value={disburseForm.amount}
                  onChange={(e) => setDisburseForm({ ...disburseForm, amount: parseFloat(e.target.value) || 0 })}
                />
              </div>
              
              <div className="space-y-2">
                <Label>Payment Reference *</Label>
                <Input
                  value={disburseForm.paymentReference}
                  onChange={(e) => setDisburseForm({ ...disburseForm, paymentReference: e.target.value })}
                  placeholder="UTR/Reference number"
                />
              </div>
              
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={disburseForm.notes}
                  onChange={(e) => setDisburseForm({ ...disburseForm, notes: e.target.value })}
                  rows={2}
                />
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setDisburseOpen(false)}>Cancel</Button>
            <Button onClick={disburseCommission}>
              <Wallet className="h-4 w-4 mr-2" /> Disburse
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Calculator Dialog */}
      <Dialog open={calculatorOpen} onOpenChange={setCalculatorOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Commission Calculator</DialogTitle>
            <DialogDescription>
              Calculate estimated commission amount
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Partner Type</Label>
              <Select value={calculatorForm.partnerType} onValueChange={(v) => setCalculatorForm({ ...calculatorForm, partnerType: v, customRate: 0 })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COMMISSION_STRUCTURE.map((s) => (
                    <SelectItem key={s.type} value={s.type}>{s.type.replace(/_/g, ' ')}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Base Amount</Label>
              <Input
                type="number"
                value={calculatorForm.baseAmount}
                onChange={(e) => setCalculatorForm({ ...calculatorForm, baseAmount: parseFloat(e.target.value) || 0 })}
              />
            </div>
            
            <div className="space-y-2">
              <Label>Commission Rate (%)</Label>
              <Input
                type="number"
                step="0.01"
                value={calculatorForm.customRate || COMMISSION_STRUCTURE.find(s => s.type === calculatorForm.partnerType)?.default || 0}
                onChange={(e) => setCalculatorForm({ ...calculatorForm, customRate: parseFloat(e.target.value) || 0 })}
              />
              <p className="text-xs text-gray-500">
                Default: {COMMISSION_STRUCTURE.find(s => s.type === calculatorForm.partnerType)?.default}% | 
                Range: {COMMISSION_STRUCTURE.find(s => s.type === calculatorForm.partnerType)?.min}% - {COMMISSION_STRUCTURE.find(s => s.type === calculatorForm.partnerType)?.max}%
              </p>
            </div>
            
            <Separator />
            
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span>Gross Commission</span>
                <span className="font-medium">{formatCurrency(calculateCommission().gross)}</span>
              </div>
              <div className="flex justify-between text-red-600">
                <span>TDS (10%)</span>
                <span>-{formatCurrency(calculateCommission().tds)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold text-lg">
                <span>Net Payable</span>
                <span className="text-green-600">{formatCurrency(calculateCommission().net)}</span>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setCalculatorOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Commission Details</DialogTitle>
            <DialogDescription>
              Complete commission information
            </DialogDescription>
          </DialogHeader>
          
          {selectedCommission && (
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-6 pr-4">
                <div className="grid grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-gray-500">Commission Info</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Type</span>
                        <span>{selectedCommission.commissionType}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Rate</span>
                        <span className="font-medium">{selectedCommission.commissionRate}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Trigger</span>
                        <span>{selectedCommission.triggerMilestone?.replace(/_/g, ' ') || '-'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Status</span>
                        <Badge className={getStatusColor(selectedCommission.status)}>
                          {selectedCommission.status.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-gray-500">Amounts</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Base</span>
                        <span>{formatCurrency(selectedCommission.commissionBase)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Gross</span>
                        <span>{formatCurrency(selectedCommission.grossCommission)}</span>
                      </div>
                      <div className="flex justify-between text-red-600">
                        <span>TDS</span>
                        <span>-{formatCurrency(selectedCommission.tdsAmount)}</span>
                      </div>
                      <div className="flex justify-between font-bold">
                        <span>Net</span>
                        <span className="text-green-600">{formatCurrency(selectedCommission.netCommission)}</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-gray-500">Partner</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-purple-100 text-purple-700">
                          {selectedCommission.partner?.name?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{selectedCommission.partner?.name}</p>
                        <p className="text-sm text-gray-500">{getPartnerTypeLabel(selectedCommission.partner?.type || '')}</p>
                        <p className="text-xs text-gray-400">{selectedCommission.partner?.code}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                {selectedCommission.notes && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-gray-500">Notes</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm">{selectedCommission.notes}</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </ScrollArea>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default CommissionsPage;
