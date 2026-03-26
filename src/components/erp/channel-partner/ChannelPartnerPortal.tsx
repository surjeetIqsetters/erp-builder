'use client';

/**
 * ============================================
 * CHANNEL PARTNER PORTAL COMPONENT
 * ============================================
 * 
 * Purpose: Self-service portal for channel partners
 * 
 * Features:
 * - Partner dashboard with statistics
 * - Lead submission and tracking
 * - Commission tracking and payout history
 * - Document management
 * - Performance analytics
 * - Profile management
 */

import React, { useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Users, 
  Building2, 
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  Plus,
  Search,
  Filter,
  Download,
  Upload,
  Eye,
  Edit,
  FileText,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  BarChart3,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Star,
  Award,
  Target,
  Briefcase,
  Receipt,
  CreditCard
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLeads, useChannelPartners, useCommissions } from '@/hooks/use-erp-api';
import { Loader2 } from 'lucide-react';

// ============================================
// TYPES
// ============================================

interface PartnerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  agencyName?: string;
  partnerType: 'INDIVIDUAL' | 'FIRM' | 'COMPANY';
  partnerCode: string;
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED';
  reraRegistration?: string;
  gstNumber?: string;
  panNumber?: string;
  joinedAt: string;
  tier: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
  totalEarnings: number;
  totalLeads: number;
  convertedLeads: number;
}

interface LeadSubmission {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  projectInterest?: string;
  budgetMin?: number;
  budgetMax?: number;
  status: 'NEW' | 'CONTACTED' | 'SITE_VISIT' | 'NEGOTIATION' | 'BOOKED' | 'LOST';
  createdAt: string;
  commission?: number;
}

interface CommissionRecord {
  id: string;
  bookingId: string;
  customerName: string;
  projectName: string;
  unitNumber: string;
  bookingAmount: number;
  commissionRate: number;
  grossCommission: number;
  tdsAmount: number;
  netCommission: number;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'ON_HOLD';
  payableAmount: number;
  paidAmount: number;
  createdAt: string;
  paidAt?: string;
}

interface PayoutRecord {
  id: string;
  payoutNumber: string;
  amount: number;
  status: 'PROCESSING' | 'COMPLETED' | 'FAILED';
  bankAccount: string;
  createdAt: string;
  commissions: string[];
}

interface PartnerDashboardStats {
  totalLeads: number;
  convertedLeads: number;
  conversionRate: number;
  totalBookings: number;
  totalEarnings: number;
  pendingCommission: number;
  paidCommission: number;
  monthlyLeads: number;
  monthlyEarnings: number;
  tier: PartnerProfile['tier'];
  nextTierThreshold: number;
  tierProgress: number;
}

// ============================================
// MOCK DATA
// ============================================

const mockPartnerProfile: PartnerProfile = {
  id: 'CP001',
  name: 'Rajesh Kumar',
  email: 'rajesh@propertyconsultants.com',
  phone: '+91 9876543210',
  agencyName: 'Property Consultants India',
  partnerType: 'FIRM',
  partnerCode: 'PCIND001',
  status: 'ACTIVE',
  reraRegistration: 'RERA12345',
  gstNumber: 'GST123456789',
  panNumber: 'ABCDE1234F',
  joinedAt: '2023-01-15',
  tier: 'GOLD',
  totalEarnings: 4500000,
  totalLeads: 320,
  convertedLeads: 85,
};

const mockDashboardStats: PartnerDashboardStats = {
  totalLeads: 320,
  convertedLeads: 85,
  conversionRate: 26.6,
  totalBookings: 85,
  totalEarnings: 4500000,
  pendingCommission: 850000,
  paidCommission: 3650000,
  monthlyLeads: 28,
  monthlyEarnings: 380000,
  tier: 'GOLD',
  nextTierThreshold: 5000000,
  tierProgress: 90,
};

const mockLeads: LeadSubmission[] = [
  { id: 'LD001', customerName: 'Amit Sharma', customerPhone: '+91 9988776655', customerEmail: 'amit@email.com', projectInterest: 'Sunset Heights', budgetMin: 5000000, budgetMax: 7000000, status: 'BOOKED', createdAt: '2024-01-20', commission: 75000 },
  { id: 'LD002', customerName: 'Priya Patel', customerPhone: '+91 8877665544', customerEmail: 'priya@email.com', projectInterest: 'Green Valley', budgetMin: 3000000, budgetMax: 4000000, status: 'NEGOTIATION', createdAt: '2024-01-18' },
  { id: 'LD003', customerName: 'Vikram Singh', customerPhone: '+91 7766554433', projectInterest: 'Royal Enclave', budgetMin: 8000000, budgetMax: 10000000, status: 'SITE_VISIT', createdAt: '2024-01-15' },
  { id: 'LD004', customerName: 'Neha Gupta', customerPhone: '+91 6655443322', customerEmail: 'neha@email.com', projectInterest: 'Sunset Heights', budgetMin: 4500000, budgetMax: 5500000, status: 'CONTACTED', createdAt: '2024-01-12' },
  { id: 'LD005', customerName: 'Suresh Reddy', customerPhone: '+91 5544332211', customerEmail: 'suresh@email.com', projectInterest: 'Lake View Apartments', budgetMin: 6000000, budgetMax: 8000000, status: 'NEW', createdAt: '2024-01-10' },
];

const mockCommissions: CommissionRecord[] = [
  { id: 'CM001', bookingId: 'BK001', customerName: 'Amit Sharma', projectName: 'Sunset Heights', unitNumber: 'A-1201', bookingAmount: 6500000, commissionRate: 1.5, grossCommission: 97500, tdsAmount: 9750, netCommission: 87750, status: 'PAID', payableAmount: 87750, paidAmount: 87750, createdAt: '2024-01-20', paidAt: '2024-01-25' },
  { id: 'CM002', bookingId: 'BK002', customerName: 'Ravi Kumar', projectName: 'Green Valley', unitNumber: 'B-504', bookingAmount: 4200000, commissionRate: 1.5, grossCommission: 63000, tdsAmount: 6300, netCommission: 56700, status: 'APPROVED', payableAmount: 56700, paidAmount: 0, createdAt: '2024-01-18' },
  { id: 'CM003', bookingId: 'BK003', customerName: 'Meera Joshi', projectName: 'Royal Enclave', unitNumber: 'C-803', bookingAmount: 9500000, commissionRate: 1.75, grossCommission: 166250, tdsAmount: 16625, netCommission: 149625, status: 'PENDING', payableAmount: 149625, paidAmount: 0, createdAt: '2024-01-15' },
  { id: 'CM004', bookingId: 'BK004', customerName: 'Sanjay Mehta', projectName: 'Lake View', unitNumber: 'D-601', bookingAmount: 7800000, commissionRate: 1.5, grossCommission: 117000, tdsAmount: 11700, netCommission: 105300, status: 'PAID', payableAmount: 105300, paidAmount: 105300, createdAt: '2024-01-10', paidAt: '2024-01-18' },
];

const mockPayouts: PayoutRecord[] = [
  { id: 'PY001', payoutNumber: 'PO-2024-001', amount: 192800, status: 'COMPLETED', bankAccount: 'XXXX1234', createdAt: '2024-01-25', commissions: ['CM001'] },
  { id: 'PY002', payoutNumber: 'PO-2024-002', amount: 105300, status: 'COMPLETED', bankAccount: 'XXXX1234', createdAt: '2024-01-18', commissions: ['CM004'] },
  { id: 'PY003', payoutNumber: 'PO-2024-003', amount: 56700, status: 'PROCESSING', bankAccount: 'XXXX1234', createdAt: '2024-01-28', commissions: ['CM002'] },
];

// ============================================
// MAIN COMPONENT
// ============================================

export function ChannelPartnerPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [profile] = useState<PartnerProfile>(mockPartnerProfile);
  const [stats, setStats] = useState<PartnerDashboardStats>(mockDashboardStats);
  const [leads, setLeads] = useState<LeadSubmission[]>(mockLeads);
  const [commissions, setCommissions] = useState<CommissionRecord[]>(mockCommissions);
  const [payouts] = useState<PayoutRecord[]>(mockPayouts);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [useRealData, setUseRealData] = useState(false);
  const { toast } = useToast();

  // Fetch real data from APIs
  const { data: leadsData, isLoading: leadsLoading } = useLeads({ limit: 50 });
  const { data: channelPartnersData, isLoading: partnersLoading } = useChannelPartners({ limit: 1 });
  const { data: commissionsData, isLoading: commissionsLoading } = useCommissions({ limit: 50 });

  const isLoading = leadsLoading || partnersLoading || commissionsLoading;

  // Update data when API loads
  React.useEffect(() => {
    if (leadsData?.leads) {
      const apiLeads = leadsData.leads.map((l: { id: string; customerName?: string; customerPhone?: string; customerEmail?: string; projectName?: string; budgetMin?: number; budgetMax?: number; status: string; createdAt: string }) => ({
        id: l.id,
        customerName: l.customerName || 'Customer',
        customerPhone: l.customerPhone || '',
        customerEmail: l.customerEmail,
        projectInterest: l.projectName,
        budgetMin: l.budgetMin,
        budgetMax: l.budgetMax,
        status: l.status as LeadSubmission['status'],
        createdAt: l.createdAt,
      }));
      setLeads(apiLeads);
      setStats(prev => ({ ...prev, totalLeads: leadsData.leads.length }));
      setUseRealData(true);
    }
  }, [leadsData]);

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  // ============================================
  // COMPUTED VALUES
  // ============================================

  const filteredLeads = useMemo(() => {
    return leads.filter(lead => {
      const matchesSearch = searchQuery === '' ||
        lead.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lead.customerPhone.includes(searchQuery);
      const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [leads, searchQuery, statusFilter]);

  const tierColors: Record<PartnerProfile['tier'], string> = {
    BRONZE: 'bg-amber-700',
    SILVER: 'bg-gray-400',
    GOLD: 'bg-yellow-500',
    PLATINUM: 'bg-purple-600',
  };

  // ============================================
  // HANDLERS
  // ============================================

  const handleSubmitLead = useCallback((data: Record<string, unknown>) => {
    const newLead: LeadSubmission = {
      id: `LD${Date.now()}`,
      customerName: data.customerName as string,
      customerPhone: data.customerPhone as string,
      customerEmail: data.customerEmail as string,
      projectInterest: data.projectInterest as string,
      budgetMin: data.budgetMin as number,
      budgetMax: data.budgetMax as number,
      status: 'NEW',
      createdAt: new Date().toISOString(),
    };
    setLeads(prev => [newLead, ...prev]);
    toast({
      title: 'Lead Submitted',
      description: `Lead for ${data.customerName} has been submitted successfully`,
    });
  }, [toast]);

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="space-y-6">
      {/* Header with Profile */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarImage src="" />
            <AvatarFallback className="text-lg font-semibold">
              {profile.name.split(' ').map(n => n[0]).join('')}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold">{profile.agencyName || profile.name}</h2>
              <Badge className={tierColors[profile.tier]}>{profile.tier}</Badge>
              <Badge variant={profile.status === 'ACTIVE' ? 'default' : 'secondary'}>
                {profile.status}
              </Badge>
            </div>
            <p className="text-muted-foreground">Partner Code: {profile.partnerCode}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted-foreground">Total Earnings</p>
          <p className="text-2xl font-bold">₹{(stats.totalEarnings / 100000).toFixed(1)}L</p>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="dashboard">
            <BarChart3 className="mr-2 h-4 w-4" />
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="leads">
            <Users className="mr-2 h-4 w-4" />
            Leads
          </TabsTrigger>
          <TabsTrigger value="commissions">
            <DollarSign className="mr-2 h-4 w-4" />
            Commissions
          </TabsTrigger>
          <TabsTrigger value="payouts">
            <CreditCard className="mr-2 h-4 w-4" />
            Payouts
          </TabsTrigger>
          <TabsTrigger value="profile">
            <Building2 className="mr-2 h-4 w-4" />
            Profile
          </TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="space-y-4">
          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalLeads}</div>
                <p className="text-xs text-muted-foreground flex items-center">
                  <ArrowUpRight className="h-3 w-3 text-green-600 mr-1" />
                  +{stats.monthlyLeads} this month
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.conversionRate}%</div>
                <p className="text-xs text-muted-foreground">
                  {stats.convertedLeads} of {stats.totalLeads} converted
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Commission</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">₹{(stats.pendingCommission / 1000).toFixed(0)}K</div>
                <p className="text-xs text-muted-foreground">
                  ₹{(stats.paidCommission / 100000).toFixed(1)}L paid
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Monthly Earnings</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">₹{(stats.monthlyEarnings / 1000).toFixed(0)}K</div>
                <p className="text-xs text-muted-foreground">
                  This month's earnings
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Tier Progress */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                Tier Progress
              </CardTitle>
              <CardDescription>
                Progress towards {stats.tier === 'PLATINUM' ? 'maximum tier' : 'next tier'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge className={tierColors[stats.tier]}>{stats.tier}</Badge>
                  {stats.tier !== 'PLATINUM' && (
                    <>
                      <span className="text-muted-foreground">→</span>
                      <Badge className={tierColors[stats.tier === 'BRONZE' ? 'SILVER' : stats.tier === 'SILVER' ? 'GOLD' : 'PLATINUM']}>
                        {stats.tier === 'BRONZE' ? 'SILVER' : stats.tier === 'SILVER' ? 'GOLD' : 'PLATINUM'}
                      </Badge>
                    </>
                  )}
                </div>
                <span className="text-sm text-muted-foreground">
                  ₹{(stats.totalEarnings / 100000).toFixed(1)}L / ₹{(stats.nextTierThreshold / 100000).toFixed(0)}L
                </span>
              </div>
              <Progress value={stats.tierProgress} className="h-3" />
              <div className="grid grid-cols-4 gap-4 text-center">
                {(['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'] as const).map((tier) => (
                  <div key={tier} className={`p-2 rounded-lg ${stats.tier === tier ? 'bg-primary/10 border border-primary' : 'bg-muted'}`}>
                    <p className="text-xs font-medium">{tier}</p>
                    <p className="text-xs text-muted-foreground">
                      {tier === 'BRONZE' && '₹0-10L'}
                      {tier === 'SILVER' && '₹10-25L'}
                      {tier === 'GOLD' && '₹25-50L'}
                      {tier === 'PLATINUM' && '₹50L+'}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Recent Leads</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[250px]">
                  <div className="space-y-3">
                    {leads.slice(0, 5).map(lead => (
                      <div key={lead.id} className="flex items-center justify-between p-2 rounded-lg border">
                        <div>
                          <p className="font-medium text-sm">{lead.customerName}</p>
                          <p className="text-xs text-muted-foreground">{lead.projectInterest}</p>
                        </div>
                        <Badge variant="outline">{lead.status}</Badge>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Commission Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-green-50">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="text-sm">Paid</span>
                    </div>
                    <span className="font-bold">₹{(stats.paidCommission / 100000).toFixed(1)}L</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-yellow-50">
                    <div className="flex items-center gap-2">
                      <Clock className="h-5 w-5 text-yellow-600" />
                      <span className="text-sm">Pending</span>
                    </div>
                    <span className="font-bold">₹{(stats.pendingCommission / 100000).toFixed(1)}L</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-5 w-5" />
                      <span className="text-sm">Total</span>
                    </div>
                    <span className="font-bold">₹{(stats.totalEarnings / 100000).toFixed(1)}L</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Leads Tab */}
        <TabsContent value="leads" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search leads..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 w-[250px]"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="NEW">New</SelectItem>
                  <SelectItem value="CONTACTED">Contacted</SelectItem>
                  <SelectItem value="SITE_VISIT">Site Visit</SelectItem>
                  <SelectItem value="NEGOTIATION">Negotiation</SelectItem>
                  <SelectItem value="BOOKED">Booked</SelectItem>
                  <SelectItem value="LOST">Lost</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Submit Lead
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Submit New Lead</DialogTitle>
                  <DialogDescription>
                    Enter customer details to submit a new lead
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Customer Name *</Label>
                      <Input placeholder="Full name" />
                    </div>
                    <div className="space-y-2">
                      <Label>Phone Number *</Label>
                      <Input placeholder="+91 9876543210" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input placeholder="email@example.com" type="email" />
                  </div>
                  <div className="space-y-2">
                    <Label>Project Interest</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select project" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sunset-heights">Sunset Heights</SelectItem>
                        <SelectItem value="green-valley">Green Valley</SelectItem>
                        <SelectItem value="royal-enclave">Royal Enclave</SelectItem>
                        <SelectItem value="lake-view">Lake View Apartments</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Budget Min (₹)</Label>
                      <Input placeholder="5000000" type="number" />
                    </div>
                    <div className="space-y-2">
                      <Label>Budget Max (₹)</Label>
                      <Input placeholder="7000000" type="number" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Notes</Label>
                    <Textarea placeholder="Additional information..." rows={3} />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit">Submit Lead</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Budget</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead className="text-right">Commission</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLeads.map(lead => (
                    <TableRow key={lead.id}>
                      <TableCell className="font-medium">{lead.customerName}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <p>{lead.customerPhone}</p>
                          {lead.customerEmail && (
                            <p className="text-muted-foreground">{lead.customerEmail}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{lead.projectInterest || '-'}</TableCell>
                      <TableCell>
                        {lead.budgetMin && lead.budgetMax
                          ? `₹${(lead.budgetMin / 100000).toFixed(0)}L - ₹${(lead.budgetMax / 100000).toFixed(0)}L`
                          : '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          lead.status === 'BOOKED' ? 'default' :
                          lead.status === 'LOST' ? 'destructive' :
                          'outline'
                        }>
                          {lead.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(lead.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {lead.commission
                          ? `₹${(lead.commission / 1000).toFixed(0)}K`
                          : '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Commissions Tab */}
        <TabsContent value="commissions" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">₹{(stats.totalEarnings / 100000).toFixed(1)}L</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Pending</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-600">₹{(stats.pendingCommission / 100000).toFixed(1)}L</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Paid</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">₹{(stats.paidCommission / 100000).toFixed(1)}L</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Commission Records</CardTitle>
              <CardDescription>All your earned commissions</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Booking</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Project / Unit</TableHead>
                    <TableHead>Booking Amount</TableHead>
                    <TableHead>Rate</TableHead>
                    <TableHead>Net Commission</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {commissions.map(commission => (
                    <TableRow key={commission.id}>
                      <TableCell className="font-mono text-xs">{commission.bookingId}</TableCell>
                      <TableCell>{commission.customerName}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <p>{commission.projectName}</p>
                          <p className="text-muted-foreground">{commission.unitNumber}</p>
                        </div>
                      </TableCell>
                      <TableCell>₹{(commission.bookingAmount / 100000).toFixed(1)}L</TableCell>
                      <TableCell>{commission.commissionRate}%</TableCell>
                      <TableCell className="font-medium">
                        ₹{(commission.netCommission / 1000).toFixed(1)}K
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          commission.status === 'PAID' ? 'default' :
                          commission.status === 'APPROVED' ? 'secondary' :
                          commission.status === 'ON_HOLD' ? 'destructive' :
                          'outline'
                        }>
                          {commission.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payouts Tab */}
        <TabsContent value="payouts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Payout History</CardTitle>
              <CardDescription>Your commission payout records</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Payout Number</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Bank Account</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payouts.map(payout => (
                    <TableRow key={payout.id}>
                      <TableCell className="font-mono">{payout.payoutNumber}</TableCell>
                      <TableCell className="font-medium">₹{(payout.amount / 1000).toFixed(1)}K</TableCell>
                      <TableCell className="font-mono">{payout.bankAccount}</TableCell>
                      <TableCell>
                        <Badge variant={
                          payout.status === 'COMPLETED' ? 'default' :
                          payout.status === 'FAILED' ? 'destructive' :
                          'secondary'
                        }>
                          {payout.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(payout.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          <Download className="mr-2 h-3 w-3" />
                          Receipt
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Profile Tab */}
        <TabsContent value="profile" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Partner Type</Label>
                    <p className="font-medium">{profile.partnerType}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Partner Code</Label>
                    <p className="font-medium font-mono">{profile.partnerCode}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Name</Label>
                    <p className="font-medium">{profile.name}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Agency</Label>
                    <p className="font-medium">{profile.agencyName || '-'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Email</Label>
                    <p className="font-medium">{profile.email}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Phone</Label>
                    <p className="font-medium">{profile.phone}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Joined</Label>
                    <p className="font-medium">{new Date(profile.joinedAt).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Status</Label>
                    <Badge variant={profile.status === 'ACTIVE' ? 'default' : 'secondary'}>
                      {profile.status}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Registration Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">RERA Registration</Label>
                    <p className="font-medium font-mono">{profile.reraRegistration || 'Not provided'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">GST Number</Label>
                    <p className="font-medium font-mono">{profile.gstNumber || 'Not provided'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">PAN Number</Label>
                    <p className="font-medium font-mono">{profile.panNumber || 'Not provided'}</p>
                  </div>
                </div>
                <Separator />
                <div className="flex items-center gap-2">
                  <Button variant="outline" className="flex-1">
                    <Edit className="mr-2 h-4 w-4" />
                    Edit Profile
                  </Button>
                  <Button variant="outline" className="flex-1">
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Documents
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Bank Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Bank Name</Label>
                    <p className="font-medium">HDFC Bank</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Account Number</Label>
                    <p className="font-medium font-mono">XXXX1234</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">IFSC Code</Label>
                    <p className="font-medium font-mono">HDFC0001234</p>
                  </div>
                </div>
                <Button variant="outline">
                  <Edit className="mr-2 h-4 w-4" />
                  Update Bank Details
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default ChannelPartnerPortal;
