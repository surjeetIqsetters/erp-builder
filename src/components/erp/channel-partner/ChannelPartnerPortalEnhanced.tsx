'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Users, Search, Plus, Filter, MoreHorizontal, Eye, Edit, Trash2,
  Phone, Mail, Building, DollarSign, Calendar, FileText, TrendingUp,
  TrendingDown, Award, Star, Upload, Download, ExternalLink, BarChart3,
  UserPlus, CreditCard, Wallet, Clock, CheckCircle, AlertCircle, Target,
  Briefcase, FileCheck, Percent, ArrowUpRight, ArrowDownRight, Gift
} from 'lucide-react';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Format currency
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

// Format date
const formatDate = (date: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

// Mock partner data
const mockPartners = [
  { id: 'CP001', name: 'Prime Realty Solutions', email: 'contact@primerealty.com', phone: '+91 98765 43210', tier: 'PLATINUM', status: 'ACTIVE', totalSales: 125000000, commission: 6250000, leadsGenerated: 45, conversions: 12, joinDate: '2023-01-15' },
  { id: 'CP002', name: 'Elite Property Partners', email: 'info@eliteprops.com', phone: '+91 87654 32109', tier: 'GOLD', status: 'ACTIVE', totalSales: 85000000, commission: 4250000, leadsGenerated: 38, conversions: 9, joinDate: '2023-03-20' },
  { id: 'CP003', name: 'Metro Homes Network', email: 'sales@metrohomes.in', phone: '+91 76543 21098', tier: 'SILVER', status: 'ACTIVE', totalSales: 45000000, commission: 2250000, leadsGenerated: 25, conversions: 5, joinDate: '2023-06-10' },
  { id: 'CP004', name: 'Urban Realty Group', email: 'hello@urbanrealty.com', phone: '+91 65432 10987', tier: 'GOLD', status: 'INACTIVE', totalSales: 62000000, commission: 3100000, leadsGenerated: 30, conversions: 7, joinDate: '2023-02-28' },
  { id: 'CP005', name: 'Dream Home Consultants', email: 'dream@homecons.com', phone: '+91 54321 09876', tier: 'PLATINUM', status: 'ACTIVE', totalSales: 150000000, commission: 7500000, leadsGenerated: 55, conversions: 15, joinDate: '2022-11-05' },
];

// Mock commission data
const mockCommissions = [
  { id: 'COM001', partner: 'Dream Home Consultants', booking: 'BKG-2024-0256', amount: 18500000, commission: 925000, status: 'PAID', date: '2024-03-15' },
  { id: 'COM002', partner: 'Prime Realty Solutions', booking: 'BKG-2024-0234', amount: 12500000, commission: 625000, status: 'PENDING', date: '2024-03-14' },
  { id: 'COM003', partner: 'Elite Property Partners', booking: 'BKG-2024-0220', amount: 9800000, commission: 490000, status: 'PROCESSING', date: '2024-03-12' },
  { id: 'COM004', partner: 'Metro Homes Network', booking: 'BKG-2024-0198', amount: 8500000, commission: 425000, status: 'PAID', date: '2024-03-10' },
];

// Stats data
const partnerStats = [
  { label: 'Total Partners', value: 156, icon: Users, color: 'blue', change: '+12' },
  { label: 'Active Partners', value: 128, icon: CheckCircle, color: 'green', change: '+8' },
  { label: 'Total Sales', value: 850000000, icon: DollarSign, color: 'purple', isAmount: true },
  { label: 'Commission Paid', value: 42500000, icon: Percent, color: 'amber', isAmount: true },
];

// Leaderboard
const leaderboard = [
  { rank: 1, name: 'Dream Home Consultants', sales: 15, revenue: 150000000, tier: 'PLATINUM' },
  { rank: 2, name: 'Prime Realty Solutions', sales: 12, revenue: 125000000, tier: 'PLATINUM' },
  { rank: 3, name: 'Elite Property Partners', sales: 9, revenue: 85000000, tier: 'GOLD' },
  { rank: 4, name: 'Urban Realty Group', sales: 7, revenue: 62000000, tier: 'GOLD' },
  { rank: 5, name: 'Metro Homes Network', sales: 5, revenue: 45000000, tier: 'SILVER' },
];

export default function ChannelPartnerPortalEnhanced() {
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('partners');
  const [selectedPartner, setSelectedPartner] = useState<typeof mockPartners[0] | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [addLeadOpen, setAddLeadOpen] = useState(false);

  // Filter partners
  const filteredPartners = mockPartners.filter(partner => {
    const matchesSearch = partner.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          partner.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTier = tierFilter === 'all' || partner.tier === tierFilter;
    const matchesStatus = statusFilter === 'all' || partner.status === statusFilter;
    return matchesSearch && matchesTier && matchesStatus;
  });

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'PLATINUM': return 'bg-gradient-to-r from-slate-100 to-slate-200 text-slate-700 border-slate-300';
      case 'GOLD': return 'bg-gradient-to-r from-amber-100 to-yellow-200 text-amber-700 border-amber-300';
      case 'SILVER': return 'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 border-gray-300';
      case 'BRONZE': return 'bg-gradient-to-r from-orange-100 to-orange-200 text-orange-700 border-orange-300';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'status-completed';
      case 'INACTIVE': return 'status-lost';
      case 'PENDING': return 'status-pending';
      case 'SUSPENDED': return 'status-blocked';
      default: return 'status-pending';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {partnerStats.map((stat, idx) => (
          <Card key={idx} className="card-hover">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {stat.isAmount ? formatCurrency(stat.value) : stat.value}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">{stat.change} this month</p>
                </div>
                <div className={cn(
                  "p-3 rounded-xl",
                  stat.color === 'blue' && "stat-gradient-blue",
                  stat.color === 'green' && "stat-gradient-green",
                  stat.color === 'purple' && "stat-gradient-purple",
                  stat.color === 'amber' && "stat-gradient-amber"
                )}>
                  <stat.icon className={cn(
                    "h-5 w-5",
                    stat.color === 'blue' && "text-blue-600",
                    stat.color === 'green' && "text-green-600",
                    stat.color === 'purple' && "text-purple-600",
                    stat.color === 'amber' && "text-amber-600"
                  )} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="partners">Partners</TabsTrigger>
          <TabsTrigger value="commissions">Commissions</TabsTrigger>
          <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
          <TabsTrigger value="payouts">Payouts</TabsTrigger>
        </TabsList>

        <TabsContent value="partners" className="mt-6 space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search partners..."
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Select value={tierFilter} onValueChange={setTierFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Tier" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Tiers</SelectItem>
                    <SelectItem value="PLATINUM">Platinum</SelectItem>
                    <SelectItem value="GOLD">Gold</SelectItem>
                    <SelectItem value="SILVER">Silver</SelectItem>
                    <SelectItem value="BRONZE">Bronze</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={() => setAddLeadOpen(true)}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Partner
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          <p className="text-sm text-gray-500">{filteredPartners.length} partners found</p>

          {/* Partners Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead className="text-gray-500 font-medium">Partner</TableHead>
                    <TableHead className="text-gray-500 font-medium">Contact</TableHead>
                    <TableHead className="text-gray-500 font-medium">Tier</TableHead>
                    <TableHead className="text-gray-500 font-medium">Status</TableHead>
                    <TableHead className="text-gray-500 font-medium">Total Sales</TableHead>
                    <TableHead className="text-gray-500 font-medium">Conversions</TableHead>
                    <TableHead className="text-gray-500 font-medium">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPartners.map((partner) => (
                    <TableRow key={partner.id} className="table-row-hover border-b border-gray-100 dark:border-gray-800">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarFallback className="bg-gray-900 dark:bg-white text-white dark:text-gray-900">
                              {partner.name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{partner.name}</p>
                            <p className="text-xs text-gray-500">{partner.id}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                            <Mail className="h-3 w-3" />
                            {partner.email}
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                            <Phone className="h-3 w-3" />
                            {partner.phone}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getTierColor(partner.tier)}>{partner.tier}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(partner.status)}>{partner.status}</Badge>
                      </TableCell>
                      <TableCell className="font-medium text-gray-900 dark:text-white">
                        {formatCurrency(partner.totalSales)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900 dark:text-white">{partner.conversions}</span>
                          <span className="text-xs text-gray-500">/ {partner.leadsGenerated} leads</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => { setSelectedPartner(partner); setDetailOpen(true); }}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Profile
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit Partner
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <FileText className="h-4 w-4 mr-2" />
                              View Leads
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem>
                              <TrendingUp className="h-4 w-4 mr-2" />
                              Upgrade Tier
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="commissions" className="mt-6 space-y-6">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead className="text-gray-500 font-medium">Commission ID</TableHead>
                    <TableHead className="text-gray-500 font-medium">Partner</TableHead>
                    <TableHead className="text-gray-500 font-medium">Booking</TableHead>
                    <TableHead className="text-gray-500 font-medium">Amount</TableHead>
                    <TableHead className="text-gray-500 font-medium">Commission</TableHead>
                    <TableHead className="text-gray-500 font-medium">Status</TableHead>
                    <TableHead className="text-gray-500 font-medium">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockCommissions.map((commission) => (
                    <TableRow key={commission.id} className="table-row-hover border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium text-gray-900 dark:text-white">{commission.id}</TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300">{commission.partner}</TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300">{commission.booking}</TableCell>
                      <TableCell className="font-medium text-gray-900 dark:text-white">{formatCurrency(commission.amount)}</TableCell>
                      <TableCell className="font-medium text-green-600">{formatCurrency(commission.commission)}</TableCell>
                      <TableCell>
                        <Badge className={cn(
                          commission.status === 'PAID' && "status-completed",
                          commission.status === 'PENDING' && "status-pending",
                          commission.status === 'PROCESSING' && "status-in-progress"
                        )}>
                          {commission.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm">View</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leaderboard" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-500" />
                Partner Leaderboard
              </CardTitle>
              <CardDescription>Top performing partners this month</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {leaderboard.map((partner, idx) => (
                  <div 
                    key={idx}
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-xl transition-colors",
                      idx === 0 && "bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 border border-amber-200 dark:border-amber-800",
                      idx === 1 && "bg-gradient-to-r from-gray-50 to-slate-50 dark:from-gray-800/50 dark:to-slate-800/50 border border-gray-200 dark:border-gray-700",
                      idx === 2 && "bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 border border-orange-200 dark:border-orange-800",
                      idx > 2 && "bg-gray-50 dark:bg-gray-800/50"
                    )}
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg",
                      idx === 0 && "bg-yellow-400 text-yellow-900",
                      idx === 1 && "bg-gray-300 text-gray-700",
                      idx === 2 && "bg-amber-600 text-amber-100",
                      idx > 2 && "bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400"
                    )}>
                      {idx === 0 ? <Star className="h-5 w-5" /> : partner.rank}
                    </div>
                    <Avatar className="h-12 w-12">
                      <AvatarFallback className="bg-gray-900 dark:bg-white text-white dark:text-gray-900">
                        {partner.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900 dark:text-white">{partner.name}</p>
                      <Badge className={getTierColor(partner.tier)}>{partner.tier}</Badge>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900 dark:text-white">{partner.sales} sales</p>
                      <p className="text-sm text-gray-500">{formatCurrency(partner.revenue)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payouts" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Upcoming Payouts</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { partner: 'Dream Home Consultants', amount: 1850000, date: '2024-03-25' },
                  { partner: 'Prime Realty Solutions', amount: 1250000, date: '2024-03-28' },
                  { partner: 'Elite Property Partners', amount: 980000, date: '2024-04-01' },
                ].map((payout, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{payout.partner}</p>
                      <p className="text-sm text-gray-500">Due: {formatDate(payout.date)}</p>
                    </div>
                    <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(payout.amount)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payout History</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-64">
                  <div className="space-y-3">
                    {[
                      { partner: 'Metro Homes Network', amount: 850000, date: '2024-03-15', status: 'COMPLETED' },
                      { partner: 'Prime Realty Solutions', amount: 1500000, date: '2024-03-10', status: 'COMPLETED' },
                      { partner: 'Dream Home Consultants', amount: 2000000, date: '2024-03-05', status: 'COMPLETED' },
                      { partner: 'Elite Property Partners', amount: 1200000, date: '2024-02-28', status: 'COMPLETED' },
                      { partner: 'Urban Realty Group', amount: 950000, date: '2024-02-25', status: 'COMPLETED' },
                    ].map((payout, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg transition-colors">
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{payout.partner}</p>
                          <p className="text-xs text-gray-500">{formatDate(payout.date)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{formatCurrency(payout.amount)}</p>
                          <Badge variant="outline" className="text-xs text-green-600">Completed</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Partner Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-gray-900 dark:bg-white text-white dark:text-gray-900">
                  {selectedPartner?.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <span>{selectedPartner?.name}</span>
                <p className="text-sm font-normal text-gray-500">{selectedPartner?.id}</p>
              </div>
            </DialogTitle>
          </DialogHeader>
          {selectedPartner && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2">
                <Badge className={getTierColor(selectedPartner.tier)}>{selectedPartner.tier} Partner</Badge>
                <Badge className={getStatusColor(selectedPartner.status)}>{selectedPartner.status}</Badge>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Email</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedPartner.email}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Phone</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedPartner.phone}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Join Date</p>
                  <p className="font-medium text-gray-900 dark:text-white">{formatDate(selectedPartner.joinDate)}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Leads Generated</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedPartner.leadsGenerated}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-6 bg-gray-900 dark:bg-white rounded-xl text-center">
                  <p className="text-sm text-gray-400 dark:text-gray-600 mb-2">Total Sales</p>
                  <p className="text-2xl font-bold text-white dark:text-gray-900">{formatCurrency(selectedPartner.totalSales)}</p>
                  <p className="text-sm text-gray-400 dark:text-gray-600 mt-1">{selectedPartner.conversions} conversions</p>
                </div>
                <div className="p-6 bg-green-50 dark:bg-green-900/20 rounded-xl text-center border border-green-200 dark:border-green-800">
                  <p className="text-sm text-green-600 dark:text-green-400 mb-2">Commission Earned</p>
                  <p className="text-2xl font-bold text-green-700 dark:text-green-400">{formatCurrency(selectedPartner.commission)}</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Performance</Label>
                <div className="flex items-center gap-4">
                  <Progress value={(selectedPartner.conversions / selectedPartner.leadsGenerated) * 100} className="flex-1" />
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {((selectedPartner.conversions / selectedPartner.leadsGenerated) * 100).toFixed(1)}%
                  </span>
                </div>
                <p className="text-xs text-gray-500">Conversion rate</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailOpen(false)}>Close</Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
            <Button>
              <Edit className="h-4 w-4 mr-2" />
              Edit Partner
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Partner Dialog */}
      <Dialog open={addLeadOpen} onOpenChange={setAddLeadOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Add New Channel Partner</DialogTitle>
            <DialogDescription>Register a new channel partner</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Organization Name</Label>
                <Input placeholder="Enter company name" />
              </div>
              <div className="space-y-2">
                <Label>Tier</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select tier" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BRONZE">Bronze</SelectItem>
                    <SelectItem value="SILVER">Silver</SelectItem>
                    <SelectItem value="GOLD">Gold</SelectItem>
                    <SelectItem value="PLATINUM">Platinum</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" placeholder="partner@email.com" />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input placeholder="+91 98765 43210" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Textarea placeholder="Enter business address..." rows={2} />
            </div>
            <div className="space-y-2">
              <Label>Documents</Label>
              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-6 text-center">
                <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Upload partnership agreement & KYC documents</p>
                <Button variant="outline" size="sm" className="mt-3">Choose Files</Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddLeadOpen(false)}>Cancel</Button>
            <Button onClick={() => setAddLeadOpen(false)}>Register Partner</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
