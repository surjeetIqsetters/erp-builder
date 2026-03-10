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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Users, Building2, DollarSign, FileText, Calendar, Download, Upload,
  CreditCard, Wallet, Clock, CheckCircle, AlertCircle, Eye, MessageSquare,
  Phone, Mail, MapPin, Bell, Settings, User, ChevronRight, TrendingUp,
  Award, Target, Briefcase, Percent, Star, Gift, ArrowUpRight, UserPlus,
  BarChart3, PieChart, ExternalLink, Send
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
const mockPartner = {
  id: 'CP001',
  companyName: 'Prime Realty Solutions',
  email: 'contact@primerealty.com',
  phone: '+91 98765 43210',
  address: 'Business Park, Sector 15, Gurgaon, HR',
  tier: 'GOLD',
  status: 'ACTIVE',
  joinDate: '2023-01-15',
  totalSales: 125000000,
  totalCommission: 6250000,
  pendingCommission: 1250000,
  leadsGenerated: 45,
  conversions: 12,
  conversionRate: 26.7,
  commissionRate: 5.0,
};

// Mock leads
const mockLeads = [
  { id: 'LD-2024-0156', name: 'Amit Kumar', phone: '+91 98765 12345', project: 'Prestige Lakeside', status: 'HOT', stage: 'SITE_VISIT', date: '2024-03-14', source: 'Website' },
  { id: 'LD-2024-0157', name: 'Priya Singh', phone: '+91 87654 23456', project: 'Brigade Gateway', status: 'WARM', stage: 'FOLLOW_UP', date: '2024-03-13', source: 'Reference' },
  { id: 'LD-2024-0158', name: 'Rajesh Verma', phone: '+91 76543 34567', project: 'Urban Heights', status: 'COLD', stage: 'NEW', date: '2024-03-12', source: 'Social Media' },
  { id: 'LD-2024-0159', name: 'Sneha Patel', phone: '+91 65432 45678', project: 'Prestige Lakeside', status: 'HOT', stage: 'NEGOTIATION', date: '2024-03-11', source: 'Event' },
  { id: 'LD-2024-0160', name: 'Vikram Sharma', phone: '+91 54321 56789', project: 'Brigade Gateway', status: 'CONVERTED', stage: 'BOOKED', date: '2024-03-10', source: 'Website' },
];

// Mock bookings
const mockBookings = [
  { id: 'BKG-2024-0256', customer: 'Vikram Sharma', project: 'Prestige Lakeside', unit: 'A-1204', amount: 12500000, commission: 625000, status: 'CONFIRMED', date: '2024-03-10' },
  { id: 'BKG-2024-0234', customer: 'Anjali Mehta', project: 'Brigade Gateway', unit: 'B-803', amount: 8500000, commission: 425000, status: 'CONFIRMED', date: '2024-03-05' },
  { id: 'BKG-2024-0220', customer: 'Rohit Gupta', project: 'Urban Heights', unit: 'C-502', amount: 6500000, commission: 325000, status: 'PENDING', date: '2024-03-01' },
];

// Mock commissions
const mockCommissions = [
  { id: 'COM-001', booking: 'BKG-2024-0256', amount: 625000, status: 'PAID', date: '2024-03-15', paidDate: '2024-03-20' },
  { id: 'COM-002', booking: 'BKG-2024-0234', amount: 425000, status: 'PROCESSING', date: '2024-03-10', expectedDate: '2024-03-25' },
  { id: 'COM-003', booking: 'BKG-2024-0220', amount: 325000, status: 'PENDING', date: '2024-03-05', expectedDate: '2024-03-30' },
  { id: 'COM-004', booking: 'BKG-2024-0198', amount: 425000, status: 'PAID', date: '2024-02-28', paidDate: '2024-03-05' },
];

// Mock tier benefits
const tierBenefits = {
  BRONZE: { commissionRate: 3.0, leadsLimit: 10, supportLevel: 'Email', trainingAccess: false },
  SILVER: { commissionRate: 4.0, leadsLimit: 25, supportLevel: 'Phone', trainingAccess: true },
  GOLD: { commissionRate: 5.0, leadsLimit: 50, supportLevel: 'Priority', trainingAccess: true },
  PLATINUM: { commissionRate: 6.0, leadsLimit: 'Unlimited', supportLevel: 'Dedicated', trainingAccess: true },
};

// Mock projects
const mockProjects = [
  { id: 'PRJ-001', name: 'Prestige Lakeside', location: 'Whitefield, Bangalore', startingPrice: 8500000, status: 'ACTIVE', inventory: 45 },
  { id: 'PRJ-002', name: 'Brigade Gateway', location: 'Rajajinagar, Bangalore', startingPrice: 6500000, status: 'ACTIVE', inventory: 32 },
  { id: 'PRJ-003', name: 'Urban Heights', location: 'Electronic City, Bangalore', startingPrice: 4500000, status: 'ACTIVE', inventory: 78 },
];

interface ChannelPartnerPortalProps {
  partnerId?: string;
}

export function ChannelPartnerPortal({ partnerId }: ChannelPartnerPortalProps) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<typeof mockLeads[0] | null>(null);
  const [leadDetailOpen, setLeadDetailOpen] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'HOT': return 'bg-red-100 text-red-700 border-red-200';
      case 'WARM': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'COLD': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'CONVERTED': return 'bg-green-100 text-green-700 border-green-200';
      case 'CONFIRMED': return 'status-completed';
      case 'PENDING': return 'status-pending';
      case 'PAID': return 'status-completed';
      case 'PROCESSING': return 'status-in-progress';
      case 'ACTIVE': return 'status-completed';
      default: return 'status-pending';
    }
  };

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'PLATINUM': return 'bg-gradient-to-r from-slate-100 to-slate-200 text-slate-700 border-slate-300';
      case 'GOLD': return 'bg-gradient-to-r from-amber-100 to-yellow-200 text-amber-700 border-amber-300';
      case 'SILVER': return 'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 border-gray-300';
      case 'BRONZE': return 'bg-gradient-to-r from-orange-100 to-orange-200 text-orange-700 border-orange-300';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getNextTier = (currentTier: string) => {
    const tiers = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'];
    const currentIndex = tiers.indexOf(currentTier);
    return currentIndex < tiers.length - 1 ? tiers[currentIndex + 1] : null;
  };

  const nextTier = getNextTier(mockPartner.tier);
  const benefits = tierBenefits[mockPartner.tier as keyof typeof tierBenefits];

  return (
    <div className="space-y-6">
      {/* Partner Header Card */}
      <Card className="bg-gradient-to-r from-amber-600 to-amber-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-xl">
                  {mockPartner.companyName.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{mockPartner.companyName}</h2>
                <div className="flex flex-wrap items-center gap-3 text-sm text-amber-100">
                  <span className="flex items-center gap-1">
                    <Mail className="h-3 w-3" /> {mockPartner.email}
                  </span>
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" /> {mockPartner.phone}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge className={getTierColor(mockPartner.tier)}>{mockPartner.tier} Partner</Badge>
              <Badge className="bg-white/20 text-white border-white/30">
                <Star className="h-3 w-3 mr-1" /> {mockPartner.conversionRate}% Conversion
              </Badge>
              <Button variant="outline" size="sm" className="text-white border-white/30 hover:bg-white/10">
                <Settings className="h-4 w-4 mr-2" /> Settings
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Sales</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{formatCurrency(mockPartner.totalSales)}</p>
              </div>
              <div className="p-3 rounded-xl bg-green-50 dark:bg-green-900/20">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Commission Earned</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{formatCurrency(mockPartner.totalCommission)}</p>
              </div>
              <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-900/20">
                <Percent className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending Commission</p>
                <p className="text-xl font-bold text-amber-600">{formatCurrency(mockPartner.pendingCommission)}</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20">
                <Clock className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Leads Generated</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockPartner.leadsGenerated}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Conversions</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockPartner.conversions}</p>
              </div>
              <div className="p-3 rounded-xl bg-green-50 dark:bg-green-900/20">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="leads">My Leads</TabsTrigger>
          <TabsTrigger value="bookings">Bookings</TabsTrigger>
          <TabsTrigger value="commissions">Commissions</TabsTrigger>
          <TabsTrigger value="projects">Projects</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Button className="w-full justify-start h-auto py-3" onClick={() => setAddLeadOpen(true)}>
                    <UserPlus className="h-5 w-5 mr-3" />
                    <div className="text-left">
                      <p className="font-medium">Add New Lead</p>
                      <p className="text-xs text-gray-200">Register a potential customer</p>
                    </div>
                  </Button>
                  <Button variant="outline" className="w-full justify-start h-auto py-3">
                    <Building2 className="h-5 w-5 mr-3 text-blue-600" />
                    <div className="text-left">
                      <p className="font-medium">Browse Projects</p>
                      <p className="text-xs text-gray-500">View available inventory</p>
                    </div>
                  </Button>
                  <Button variant="outline" className="w-full justify-start h-auto py-3">
                    <FileText className="h-5 w-5 mr-3 text-green-600" />
                    <div className="text-left">
                      <p className="font-medium">Download Reports</p>
                      <p className="text-xs text-gray-500">Get your performance reports</p>
                    </div>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Tier Benefits */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Your Benefits ({mockPartner.tier})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <span className="text-gray-600 dark:text-gray-300">Commission Rate</span>
                  <span className="font-semibold text-green-600">{benefits.commissionRate}%</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <span className="text-gray-600 dark:text-gray-300">Leads Limit</span>
                  <span className="font-semibold text-gray-900 dark:text-white">{benefits.leadsLimit}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <span className="text-gray-600 dark:text-gray-300">Support Level</span>
                  <span className="font-semibold text-gray-900 dark:text-white">{benefits.supportLevel}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <span className="text-gray-600 dark:text-gray-300">Training Access</span>
                  <Badge className={benefits.trainingAccess ? 'status-completed' : 'status-blocked'}>
                    {benefits.trainingAccess ? 'Available' : 'Not Available'}
                  </Badge>
                </div>
                {nextTier && (
                  <Button className="w-full" variant="outline">
                    <ArrowUpRight className="h-4 w-4 mr-2" /> Upgrade to {nextTier}
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Commission Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Commission Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-xl">
                    <p className="text-sm text-green-600 mb-1">Current Rate</p>
                    <p className="text-3xl font-bold text-green-700 dark:text-green-400">{mockPartner.commissionRate}%</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
                      <p className="text-xs text-gray-500">This Month</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">{formatCurrency(850000)}</p>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
                      <p className="text-xs text-gray-500">Pending</p>
                      <p className="text-lg font-bold text-amber-600">{formatCurrency(mockPartner.pendingCommission)}</p>
                    </div>
                  </div>
                  <div className="p-3 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center">
                    <p className="text-sm text-gray-500">Next Payout</p>
                    <p className="font-semibold text-gray-900 dark:text-white">March 25, 2024</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Leads */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Recent Leads</CardTitle>
              <Button variant="link" onClick={() => setActiveTab('leads')}>
                View All <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Name</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockLeads.slice(0, 4).map((lead) => (
                    <TableRow key={lead.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{lead.name}</p>
                          <p className="text-xs text-gray-500">{lead.phone}</p>
                        </div>
                      </TableCell>
                      <TableCell>{lead.project}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(lead.status)}>{lead.status}</Badge>
                      </TableCell>
                      <TableCell className="text-gray-600">{lead.stage.replace('_', ' ')}</TableCell>
                      <TableCell className="text-gray-600">{formatDate(lead.date)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Leads Tab */}
        <TabsContent value="leads" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>My Leads</CardTitle>
              <Button onClick={() => setAddLeadOpen(true)}>
                <UserPlus className="h-4 w-4 mr-2" /> Add Lead
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Lead ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockLeads.map((lead) => (
                    <TableRow key={lead.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{lead.id}</TableCell>
                      <TableCell className="font-medium text-gray-900 dark:text-white">{lead.name}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <p>{lead.phone}</p>
                        </div>
                      </TableCell>
                      <TableCell>{lead.project}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(lead.status)}>{lead.status}</Badge>
                      </TableCell>
                      <TableCell className="text-gray-600">{lead.stage.replace('_', ' ')}</TableCell>
                      <TableCell className="text-gray-600">{formatDate(lead.date)}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" onClick={() => { setSelectedLead(lead); setLeadDetailOpen(true); }}>
                          <Eye className="h-4 w-4 mr-1" /> View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bookings Tab */}
        <TabsContent value="bookings" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>My Bookings</CardTitle>
              <CardDescription>Bookings generated through your referrals</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Booking ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Commission</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockBookings.map((booking) => (
                    <TableRow key={booking.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{booking.id}</TableCell>
                      <TableCell className="font-medium text-gray-900 dark:text-white">{booking.customer}</TableCell>
                      <TableCell>{booking.project}</TableCell>
                      <TableCell>{booking.unit}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(booking.amount)}</TableCell>
                      <TableCell className="font-medium text-green-600">{formatCurrency(booking.commission)}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(booking.status)}>{booking.status}</Badge>
                      </TableCell>
                      <TableCell className="text-gray-600">{formatDate(booking.date)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Commissions Tab */}
        <TabsContent value="commissions" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Commission History</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>ID</TableHead>
                      <TableHead>Booking</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockCommissions.map((commission) => (
                      <TableRow key={commission.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell className="font-medium">{commission.id}</TableCell>
                        <TableCell>{commission.booking}</TableCell>
                        <TableCell className="font-medium text-green-600">{formatCurrency(commission.amount)}</TableCell>
                        <TableCell>{formatDate(commission.date)}</TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(commission.status)}>{commission.status}</Badge>
                        </TableCell>
                        <TableCell>
                          {commission.status === 'PAID' && (
                            <Button variant="ghost" size="sm">
                              <Download className="h-4 w-4 mr-1" /> Receipt
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Bank Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Bank Name</p>
                  <p className="font-medium text-gray-900 dark:text-white">ICICI Bank</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Account Number</p>
                  <p className="font-medium text-gray-900 dark:text-white">XXXX XXXX 7890</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">IFSC Code</p>
                  <p className="font-medium text-gray-900 dark:text-white">ICIC0001234</p>
                </div>
                <Button variant="outline" className="w-full">
                  <Settings className="h-4 w-4 mr-2" /> Update Bank Details
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Projects Tab */}
        <TabsContent value="projects" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mockProjects.map((project) => (
              <Card key={project.id} className="card-hover">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{project.name}</CardTitle>
                      <CardDescription className="flex items-center gap-1 mt-1">
                        <MapPin className="h-3 w-3" /> {project.location}
                      </CardDescription>
                    </div>
                    <Badge className="status-completed">{project.status}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Starting Price</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{formatCurrency(project.startingPrice)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Available Units</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{project.inventory}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1">
                      <Eye className="h-4 w-4 mr-1" /> View Details
                    </Button>
                    <Button size="sm" className="flex-1" onClick={() => setAddLeadOpen(true)}>
                      <UserPlus className="h-4 w-4 mr-1" /> Add Lead
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Add Lead Dialog */}
      <Dialog open={addLeadOpen} onOpenChange={setAddLeadOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Lead</DialogTitle>
            <DialogDescription>Register a potential customer</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Full Name *</Label>
                <Input placeholder="Enter customer name" />
              </div>
              <div className="space-y-2">
                <Label>Phone *</Label>
                <Input placeholder="+91 98765 43210" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" placeholder="customer@email.com" />
              </div>
              <div className="space-y-2">
                <Label>Project Interest *</Label>
                <select className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800">
                  {mockProjects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Budget Range</Label>
                <select className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800">
                  <option>50L - 75L</option>
                  <option>75L - 1Cr</option>
                  <option>1Cr - 1.5Cr</option>
                  <option>1.5Cr - 2Cr</option>
                  <option>2Cr+</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>Source</Label>
                <select className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800">
                  <option>Website</option>
                  <option>Reference</option>
                  <option>Social Media</option>
                  <option>Event</option>
                  <option>Cold Call</option>
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea placeholder="Additional information about the lead..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddLeadOpen(false)}>Cancel</Button>
            <Button onClick={() => setAddLeadOpen(false)}>
              <UserPlus className="h-4 w-4 mr-2" /> Add Lead
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Lead Detail Dialog */}
      <Dialog open={leadDetailOpen} onOpenChange={setLeadDetailOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Lead Details</DialogTitle>
            <DialogDescription>{selectedLead?.id}</DialogDescription>
          </DialogHeader>
          {selectedLead && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Name</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedLead.name}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Phone</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedLead.phone}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Project</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedLead.project}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Source</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedLead.source}</p>
                </div>
              </div>
              <div className="flex gap-4">
                <Badge className={getStatusColor(selectedLead.status)}>{selectedLead.status}</Badge>
                <span className="text-gray-600">{selectedLead.stage.replace('_', ' ')}</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setLeadDetailOpen(false)}>Close</Button>
            <Button>Update Status</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ChannelPartnerPortal;
