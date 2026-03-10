'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Megaphone, TrendingUp, Users, DollarSign, BarChart3, Calendar, Target,
  Bell, Eye, Edit, Plus, Send, ArrowUpRight, ArrowDownRight, CheckCircle,
  Clock, AlertTriangle, FileText, Mail, Phone, ExternalLink, Download,
  Building2, PieChart, Activity, Zap, Award, RefreshCw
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

// Mock Marketing Manager Data
const mockMarketingManager = {
  id: 'MM-001',
  name: 'Anita Desai',
  email: 'anita.desai@realestateserp.com',
  department: 'Marketing',
  teamSize: 5,
  totalBudget: 50000000,
  spentBudget: 28500000,
};

// Mock Workflow Notifications
const mockWorkflowNotifications = [
  { id: 'WF-001', from: 'Sales Director', message: 'Lead quality feedback: Campaign "Prestige Summer" leads showing 35% conversion', type: 'FEEDBACK', time: '15 min ago', action: 'View Details' },
  { id: 'WF-002', from: 'Channel Partner', message: 'Material request: ABC Realtors needs updated brochures for Brigade project', type: 'REQUEST', time: '45 min ago', action: 'Approve' },
  { id: 'WF-003', from: 'Sales Director', message: 'Lead handoff quality issue: 12 leads from digital campaign marked as invalid', type: 'ALERT', time: '2 hours ago', action: 'Review' },
  { id: 'WF-004', from: 'Channel Partner', message: 'Campaign support request: XYZ Properties needs social media creatives', type: 'REQUEST', time: '3 hours ago', action: 'Respond' },
  { id: 'WF-005', from: 'Finance Manager', message: 'Budget approval granted for Q2 digital marketing campaign', type: 'APPROVAL', time: '1 day ago', action: 'Acknowledge' },
];

// Mock Campaigns
const mockCampaigns = [
  { id: 'CMP-001', name: 'Prestige Summer Launch', type: 'Digital', status: 'ACTIVE', budget: 5000000, spent: 3200000, leads: 245, conversions: 42, startDate: '2024-03-01', endDate: '2024-05-31', channel: 'Google Ads, Meta' },
  { id: 'CMP-002', name: 'Brigade Gateway Promotion', type: 'Print', status: 'ACTIVE', budget: 2500000, spent: 1800000, leads: 85, conversions: 12, startDate: '2024-02-15', endDate: '2024-04-30', channel: 'Newspapers, Magazines' },
  { id: 'CMP-003', name: 'Urban Heights Radio', type: 'Radio', status: 'COMPLETED', budget: 1500000, spent: 1500000, leads: 120, conversions: 18, startDate: '2024-01-01', endDate: '2024-02-28', channel: 'FM Radio' },
  { id: 'CMP-004', name: 'Republic Day Expo', type: 'Event', status: 'COMPLETED', budget: 3000000, spent: 2800000, leads: 310, conversions: 45, startDate: '2024-01-26', endDate: '2024-01-28', channel: 'Property Expo' },
  { id: 'CMP-005', name: 'Q2 Digital Push', type: 'Digital', status: 'DRAFT', budget: 4000000, spent: 0, leads: 0, conversions: 0, startDate: '2024-04-01', endDate: '2024-06-30', channel: 'Google, Meta, LinkedIn' },
  { id: 'CMP-006', name: 'YouTube Influencer Series', type: 'Digital', status: 'PAUSED', budget: 2000000, spent: 850000, leads: 65, conversions: 8, startDate: '2024-03-15', endDate: '2024-05-15', channel: 'YouTube' },
];

// Mock Leads by Source
const mockLeadsBySource = [
  { source: 'Google Ads', leads: 520, converted: 78, cost: 4500000, percentage: 32 },
  { source: 'Meta (Facebook/Instagram)', leads: 380, converted: 52, cost: 2800000, percentage: 24 },
  { source: 'Property Portals', leads: 280, converted: 45, cost: 3500000, percentage: 17 },
  { source: 'Print Media', leads: 150, converted: 18, cost: 2200000, percentage: 9 },
  { source: 'Radio', leads: 120, converted: 15, cost: 1500000, percentage: 7 },
  { source: 'Events/Expos', leads: 310, converted: 48, cost: 3000000, percentage: 19 },
  { source: 'Referrals', leads: 85, converted: 28, cost: 500000, percentage: 5 },
  { source: 'Direct/Organic', leads: 95, converted: 22, cost: 0, percentage: 6 },
];

// Mock Channel Partner Support Requests
const mockPartnerRequests = [
  { id: 'PR-001', partner: 'ABC Realtors', request: 'Updated Brochures', project: 'Brigade Gateway', status: 'PENDING', priority: 'HIGH', date: '2024-03-18' },
  { id: 'PR-002', partner: 'XYZ Properties', request: 'Social Media Creatives', project: 'Prestige Lakeside', status: 'PENDING', priority: 'MEDIUM', date: '2024-03-17' },
  { id: 'PR-003', partner: 'Home Finders', request: 'Campaign Collateral', project: 'Urban Heights', status: 'COMPLETED', priority: 'LOW', date: '2024-03-15' },
  { id: 'PR-004', partner: 'Prime Estates', request: 'Video Content', project: 'Prestige Lakeside', status: 'IN_PROGRESS', priority: 'HIGH', date: '2024-03-16' },
  { id: 'PR-005', partner: 'Dream Homes', request: 'Email Templates', project: 'Multiple Projects', status: 'COMPLETED', priority: 'MEDIUM', date: '2024-03-14' },
];

// Mock Budget Allocation
const mockBudgetAllocation = [
  { category: 'Digital Marketing', allocated: 20000000, spent: 12500000, remaining: 7500000 },
  { category: 'Print Media', allocated: 8000000, spent: 5200000, remaining: 2800000 },
  { category: 'Events & Expos', allocated: 10000000, spent: 6500000, remaining: 3500000 },
  { category: 'Radio & TV', allocated: 6000000, spent: 3500000, remaining: 2500000 },
  { category: 'Content Creation', allocated: 4000000, spent: 800000, remaining: 3200000 },
  { category: 'Brand Development', allocated: 2000000, spent: 0, remaining: 2000000 },
];

// Mock Materials Library
const mockMaterials = [
  { id: 'MAT-001', name: 'Prestige Lakeside Brochure', type: 'Brochure', format: 'PDF', size: '4.2 MB', downloads: 156, lastUpdated: '2024-03-10' },
  { id: 'MAT-002', name: 'Brigade Gateway Video Tour', type: 'Video', format: 'MP4', size: '85 MB', downloads: 89, lastUpdated: '2024-03-05' },
  { id: 'MAT-003', name: 'Urban Heights Floor Plans', type: 'Document', format: 'PDF', size: '2.8 MB', downloads: 234, lastUpdated: '2024-03-12' },
  { id: 'MAT-004', name: 'Republic Day Expo Banner', type: 'Banner', format: 'PNG', size: '1.5 MB', downloads: 45, lastUpdated: '2024-01-20' },
  { id: 'MAT-005', name: 'Social Media Kit - March', type: 'Kit', format: 'ZIP', size: '28 MB', downloads: 78, lastUpdated: '2024-03-01' },
];

export function MarketingManagerPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [campaignDetailOpen, setCampaignDetailOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<typeof mockCampaigns[0] | null>(null);
  const [newCampaignOpen, setNewCampaignOpen] = useState(false);
  const [partnerRequestOpen, setPartnerRequestOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<typeof mockPartnerRequests[0] | null>(null);
  const [budgetApprovalOpen, setBudgetApprovalOpen] = useState(false);

  const totalLeads = mockLeadsBySource.reduce((sum, s) => sum + s.leads, 0);
  const totalConversions = mockLeadsBySource.reduce((sum, s) => sum + s.converted, 0);
  const totalCost = mockLeadsBySource.reduce((sum, s) => sum + s.cost, 0);
  const costPerLead = totalLeads > 0 ? totalCost / totalLeads : 0;
  const conversionRate = totalLeads > 0 ? (totalConversions / totalLeads) * 100 : 0;
  const activeCampaigns = mockCampaigns.filter(c => c.status === 'ACTIVE').length;
  const budgetUtilization = (mockMarketingManager.spentBudget / mockMarketingManager.totalBudget) * 100;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-700 border-green-200';
      case 'COMPLETED': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'DRAFT': return 'bg-gray-100 text-gray-700 border-gray-200';
      case 'PAUSED': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'PENDING': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-700 border-blue-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'bg-red-100 text-red-700';
      case 'MEDIUM': return 'bg-amber-100 text-amber-700';
      case 'LOW': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Marketing Manager Header - Pink/Magenta Gradient */}
      <Card className="bg-gradient-to-r from-pink-600 to-fuchsia-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  AD
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{mockMarketingManager.name}</h2>
                <div className="flex items-center gap-2 text-pink-100 text-sm">
                  <span>Marketing Manager</span>
                  <span>•</span>
                  <span>{mockMarketingManager.email}</span>
                  <span>•</span>
                  <span>Team of {mockMarketingManager.teamSize}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-sm text-pink-100">Total Budget</p>
                <p className="text-2xl font-bold">{formatCurrency(mockMarketingManager.totalBudget)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-pink-100">Budget Utilized</p>
                <p className="text-2xl font-bold text-green-200">{budgetUtilization.toFixed(1)}%</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Workflow Notifications */}
      <Card className="border-pink-200 bg-pink-50 dark:bg-pink-900/10">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Bell className="h-5 w-5 text-pink-600" />
              Workflow Updates from Teams
            </CardTitle>
            <Badge variant="outline" className="bg-pink-100 text-pink-700">
              {mockWorkflowNotifications.length} updates
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {mockWorkflowNotifications.map((notification) => (
              <div key={notification.id} className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border border-pink-100">
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs bg-pink-100 text-pink-700">
                      {notification.from.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{notification.message}</p>
                    <p className="text-xs text-gray-500">From: {notification.from} • {notification.time}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={cn(
                    notification.type === 'FEEDBACK' && "bg-blue-100 text-blue-700",
                    notification.type === 'REQUEST' && "bg-purple-100 text-purple-700",
                    notification.type === 'ALERT' && "bg-red-100 text-red-700",
                    notification.type === 'APPROVAL' && "bg-green-100 text-green-700"
                  )}>
                    {notification.type}
                  </Badge>
                  <Button size="sm" variant="outline">{notification.action}</Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Active Campaigns</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{activeCampaigns}</p>
              </div>
              <div className="p-3 bg-pink-100 dark:bg-pink-900/20 rounded-lg">
                <Megaphone className="h-5 w-5 text-pink-600" />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">{mockCampaigns.length} total campaigns</p>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Leads Generated</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalLeads.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                <Users className="h-5 w-5 text-purple-600" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp className="h-3 w-3 text-green-600" />
              <span className="text-xs text-green-600">+12% from last month</span>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Cost Per Lead</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(costPerLead)}</p>
              </div>
              <div className="p-3 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
                <DollarSign className="h-5 w-5 text-amber-600" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-2">
              <ArrowDownRight className="h-3 w-3 text-green-600" />
              <span className="text-xs text-green-600">-8% optimized</span>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Conversion Rate</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{conversionRate.toFixed(1)}%</p>
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg">
                <Target className="h-5 w-5 text-green-600" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-2">
              <ArrowUpRight className="h-3 w-3 text-green-600" />
              <span className="text-xs text-green-600">+2.3% from last month</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
          <TabsTrigger value="leads">Leads</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="materials">Materials</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Active Campaigns Overview */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Active Campaigns</CardTitle>
                  <CardDescription>Currently running marketing campaigns</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('campaigns')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockCampaigns.filter(c => c.status === 'ACTIVE').map((campaign) => {
                  const progress = (campaign.spent / campaign.budget) * 100;
                  return (
                    <div key={campaign.id} className="p-3 bg-pink-50 dark:bg-pink-900/10 rounded-lg border border-pink-100">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{campaign.name}</p>
                          <p className="text-xs text-gray-500">{campaign.type} • {campaign.channel}</p>
                        </div>
                        <Badge className="bg-green-100 text-green-700">{campaign.status}</Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-gray-500">Budget Used</span>
                        <span className="font-medium">{formatCurrency(campaign.spent)} / {formatCurrency(campaign.budget)}</span>
                      </div>
                      <Progress value={progress} className="h-1.5" />
                      <div className="flex items-center justify-between mt-2 text-xs">
                        <span className="text-gray-500">{campaign.leads} leads • {campaign.conversions} conversions</span>
                        <Button size="sm" variant="ghost" onClick={() => { setSelectedCampaign(campaign); setCampaignDetailOpen(true); }}>
                          <Eye className="h-3 w-3 mr-1" /> Details
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Lead Source Analysis */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Lead Source Analysis</CardTitle>
                <CardDescription>Performance by marketing channel</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockLeadsBySource.slice(0, 5).map((source) => {
                  const convRate = source.leads > 0 ? (source.converted / source.leads) * 100 : 0;
                  return (
                    <div key={source.source} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-gray-900 dark:text-white text-sm">{source.source}</span>
                          <span className="text-xs text-gray-500">{source.leads} leads</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Progress value={source.percentage} className="h-1.5 flex-1" />
                          <span className="text-xs font-medium w-10">{convRate.toFixed(1)}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <Button variant="outline" size="sm" className="w-full mt-2" onClick={() => setActiveTab('leads')}>
                  View All Sources
                </Button>
              </CardContent>
            </Card>

            {/* Partner Support Requests */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Partner Support Requests</CardTitle>
                  <CardDescription>Material and campaign requests from partners</CardDescription>
                </div>
                <Badge className="bg-amber-100 text-amber-700">
                  {mockPartnerRequests.filter(r => r.status === 'PENDING').length} pending
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockPartnerRequests.filter(r => r.status === 'PENDING' || r.status === 'IN_PROGRESS').slice(0, 3).map((request) => (
                  <div key={request.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white text-sm">{request.partner}</p>
                      <p className="text-xs text-gray-500">{request.request} • {request.project}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getPriorityColor(request.priority)}>{request.priority}</Badge>
                      <Button size="sm" variant="outline" onClick={() => { setSelectedRequest(request); setPartnerRequestOpen(true); }}>
                        Action
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Budget Tracking */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Budget Tracking</CardTitle>
                  <CardDescription>Category-wise budget allocation</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setBudgetApprovalOpen(true)}>
                  Request Budget
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockBudgetAllocation.slice(0, 4).map((category) => {
                  const utilization = (category.spent / category.allocated) * 100;
                  return (
                    <div key={category.category} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-700 dark:text-gray-300">{category.category}</span>
                        <span className="text-gray-500">{utilization.toFixed(0)}%</span>
                      </div>
                      <Progress value={utilization} className="h-2" />
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Spent: {formatCurrency(category.spent)}</span>
                        <span>Remaining: {formatCurrency(category.remaining)}</span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Campaigns Tab */}
        <TabsContent value="campaigns" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Campaign Management</CardTitle>
                <CardDescription>All marketing campaigns with status and performance</CardDescription>
              </div>
              <div className="flex gap-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="paused">Paused</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={() => setNewCampaignOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" /> New Campaign
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Campaign</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Budget</TableHead>
                    <TableHead>Leads</TableHead>
                    <TableHead>Conversions</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockCampaigns.map((campaign) => {
                    const convRate = campaign.leads > 0 ? (campaign.conversions / campaign.leads) * 100 : 0;
                    return (
                      <TableRow key={campaign.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{campaign.name}</p>
                            <p className="text-xs text-gray-500">{campaign.channel}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{campaign.type}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(campaign.status)}>{campaign.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{formatCurrency(campaign.spent)}</p>
                            <p className="text-xs text-gray-500">of {formatCurrency(campaign.budget)}</p>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">{campaign.leads}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{campaign.conversions}</p>
                            <p className="text-xs text-gray-500">{convRate.toFixed(1)}% rate</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="text-sm">{formatDate(campaign.startDate)}</p>
                            <p className="text-xs text-gray-500">to {formatDate(campaign.endDate)}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => { setSelectedCampaign(campaign); setCampaignDetailOpen(true); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                            {campaign.status === 'ACTIVE' && (
                              <Button variant="ghost" size="sm">
                                <Activity className="h-4 w-4 text-pink-600" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Leads Tab */}
        <TabsContent value="leads" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Lead Source Table */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Lead Source Analysis</CardTitle>
                <CardDescription>Comprehensive breakdown of lead generation by source</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>Source</TableHead>
                      <TableHead>Leads</TableHead>
                      <TableHead>Converted</TableHead>
                      <TableHead>Conv. Rate</TableHead>
                      <TableHead>Cost</TableHead>
                      <TableHead>Cost/Lead</TableHead>
                      <TableHead>Share</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockLeadsBySource.map((source) => {
                      const convRate = source.leads > 0 ? (source.converted / source.leads) * 100 : 0;
                      const cpl = source.leads > 0 ? source.cost / source.leads : 0;
                      return (
                        <TableRow key={source.source} className="border-b border-gray-100 dark:border-gray-800">
                          <TableCell className="font-medium text-gray-900 dark:text-white">{source.source}</TableCell>
                          <TableCell>{source.leads}</TableCell>
                          <TableCell className="text-green-600 font-medium">{source.converted}</TableCell>
                          <TableCell>
                            <span className={cn(
                              "font-medium",
                              convRate >= 20 ? "text-green-600" : convRate >= 10 ? "text-amber-600" : "text-red-600"
                            )}>
                              {convRate.toFixed(1)}%
                            </span>
                          </TableCell>
                          <TableCell>{formatCurrency(source.cost)}</TableCell>
                          <TableCell>{formatCurrency(cpl)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Progress value={source.percentage} className="h-2 w-16" />
                              <span className="text-sm">{source.percentage}%</span>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Lead Quality from Sales */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Award className="h-5 w-5 text-pink-600" />
                  Lead Quality Feedback
                </CardTitle>
                <CardDescription>Feedback from Sales Director on lead quality</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { campaign: 'Prestige Summer Launch', quality: 'HIGH', conversion: '35%', feedback: 'Excellent quality, keep targeting similar audience' },
                  { campaign: 'Brigade Gateway Promo', quality: 'MEDIUM', conversion: '14%', feedback: 'Some invalid contacts, needs better filtering' },
                  { campaign: 'Republic Day Expo', quality: 'HIGH', conversion: '14.5%', feedback: 'Event leads showing strong intent' },
                ].map((item, idx) => (
                  <div key={idx} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-gray-900 dark:text-white text-sm">{item.campaign}</span>
                      <Badge className={cn(
                        item.quality === 'HIGH' && "bg-green-100 text-green-700",
                        item.quality === 'MEDIUM' && "bg-amber-100 text-amber-700",
                        item.quality === 'LOW' && "bg-red-100 text-red-700"
                      )}>
                        {item.quality}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-500">{item.feedback}</p>
                    <p className="text-xs text-pink-600 mt-1">Conversion: {item.conversion}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Lead Handoff Status */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Lead Handoff Status</CardTitle>
                <CardDescription>Leads handed off to Sales team</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-green-50 dark:bg-green-900/10 rounded-lg text-center">
                    <p className="text-2xl font-bold text-green-600">1,580</p>
                    <p className="text-sm text-gray-500">Total Handed Off</p>
                  </div>
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/10 rounded-lg text-center">
                    <p className="text-2xl font-bold text-blue-600">312</p>
                    <p className="text-sm text-gray-500">In Follow-up</p>
                  </div>
                  <div className="p-4 bg-purple-50 dark:bg-purple-900/10 rounded-lg text-center">
                    <p className="text-2xl font-bold text-purple-600">248</p>
                    <p className="text-sm text-gray-500">Converted</p>
                  </div>
                  <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded-lg text-center">
                    <p className="text-2xl font-bold text-red-600">42</p>
                    <p className="text-sm text-gray-500">Invalid/Rejected</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Performance Metrics */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Campaign Performance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-pink-50 dark:bg-pink-900/10 rounded-lg">
                    <p className="text-xs text-gray-500">Avg Conv. Rate</p>
                    <p className="text-xl font-bold text-pink-600">{conversionRate.toFixed(1)}%</p>
                  </div>
                  <div className="p-3 bg-purple-50 dark:bg-purple-900/10 rounded-lg">
                    <p className="text-xs text-gray-500">Avg CPL</p>
                    <p className="text-xl font-bold text-purple-600">{formatCurrency(costPerLead)}</p>
                  </div>
                  <div className="p-3 bg-green-50 dark:bg-green-900/10 rounded-lg">
                    <p className="text-xs text-gray-500">Total ROI</p>
                    <p className="text-xl font-bold text-green-600">285%</p>
                  </div>
                  <div className="p-3 bg-amber-50 dark:bg-amber-900/10 rounded-lg">
                    <p className="text-xs text-gray-500">Active Channels</p>
                    <p className="text-xl font-bold text-amber-600">8</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Monthly Trend */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Monthly Performance Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { month: 'January', leads: 850, conversions: 102, spend: 8500000 },
                    { month: 'February', leads: 920, conversions: 115, spend: 9200000 },
                    { month: 'March', leads: 1050, conversions: 138, spend: 10800000 },
                  ].map((month) => {
                    const convRate = (month.conversions / month.leads) * 100;
                    return (
                      <div key={month.month} className="flex items-center gap-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <div className="w-20 font-medium text-gray-900 dark:text-white">{month.month}</div>
                        <div className="flex-1">
                          <div className="flex justify-between text-sm mb-1">
                            <span>{month.leads} leads</span>
                            <span>{convRate.toFixed(1)}% conv</span>
                          </div>
                          <Progress value={convRate * 3} className="h-2" />
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-gray-900 dark:text-white">{formatCurrency(month.spend)}</p>
                          <p className="text-xs text-gray-500">spent</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Top Performing Campaigns */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Zap className="h-5 w-5 text-amber-500" />
                  Top Performers
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockCampaigns
                  .filter(c => c.status !== 'DRAFT')
                  .sort((a, b) => {
                    const rateA = a.leads > 0 ? a.conversions / a.leads : 0;
                    const rateB = b.leads > 0 ? b.conversions / b.leads : 0;
                    return rateB - rateA;
                  })
                  .slice(0, 4)
                  .map((campaign, idx) => {
                    const rate = campaign.leads > 0 ? (campaign.conversions / campaign.leads) * 100 : 0;
                    return (
                      <div key={campaign.id} className="flex items-center gap-3 p-2">
                        <div className={cn(
                          "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                          idx === 0 && "bg-yellow-400 text-yellow-900",
                          idx === 1 && "bg-gray-300 text-gray-700",
                          idx === 2 && "bg-amber-600 text-white",
                          idx === 3 && "bg-gray-200 text-gray-600"
                        )}>
                          {idx + 1}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{campaign.name}</p>
                          <p className="text-xs text-gray-500">{campaign.leads} leads</p>
                        </div>
                        <span className="text-sm font-bold text-green-600">{rate.toFixed(1)}%</span>
                      </div>
                    );
                  })}
              </CardContent>
            </Card>

            {/* Budget Summary */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Budget Utilization by Category</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Category</TableHead>
                      <TableHead>Allocated</TableHead>
                      <TableHead>Spent</TableHead>
                      <TableHead>Remaining</TableHead>
                      <TableHead>Utilization</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockBudgetAllocation.map((cat) => {
                      const utilization = (cat.spent / cat.allocated) * 100;
                      return (
                        <TableRow key={cat.category}>
                          <TableCell className="font-medium">{cat.category}</TableCell>
                          <TableCell>{formatCurrency(cat.allocated)}</TableCell>
                          <TableCell>{formatCurrency(cat.spent)}</TableCell>
                          <TableCell>{formatCurrency(cat.remaining)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Progress value={utilization} className="h-2 w-20" />
                              <span className="text-sm">{utilization.toFixed(0)}%</span>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Materials Tab */}
        <TabsContent value="materials" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Materials Library */}
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Marketing Materials Library</CardTitle>
                  <CardDescription>Banners, brochures, videos, and other assets</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Select defaultValue="all">
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="brochure">Brochures</SelectItem>
                      <SelectItem value="video">Videos</SelectItem>
                      <SelectItem value="document">Documents</SelectItem>
                      <SelectItem value="banner">Banners</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" /> Upload Material
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>Material</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Format</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Downloads</TableHead>
                      <TableHead>Last Updated</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockMaterials.map((material) => (
                      <TableRow key={material.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell className="font-medium text-gray-900 dark:text-white">{material.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{material.type}</Badge>
                        </TableCell>
                        <TableCell className="text-gray-500">{material.format}</TableCell>
                        <TableCell className="text-gray-500">{material.size}</TableCell>
                        <TableCell>
                          <span className="flex items-center gap-1">
                            <Download className="h-3 w-3" />
                            {material.downloads}
                          </span>
                        </TableCell>
                        <TableCell className="text-gray-500">{formatDate(material.lastUpdated)}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Partner Requests for Materials */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Partner Material Requests</CardTitle>
                <CardDescription>Requests from channel partners</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockPartnerRequests.map((request) => (
                  <div key={request.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white text-sm">{request.partner}</p>
                      <p className="text-xs text-gray-500">{request.request} • {request.project}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(request.status)}>{request.status}</Badge>
                      <Button size="sm" variant="ghost" onClick={() => { setSelectedRequest(request); setPartnerRequestOpen(true); }}>
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Quick Upload */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Upload</CardTitle>
                <CardDescription>Upload new marketing materials</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg p-8 text-center">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400 mb-2">Drag and drop files here</p>
                  <p className="text-xs text-gray-500 mb-4">PDF, PNG, MP4, ZIP up to 100MB</p>
                  <Button variant="outline">
                    Browse Files
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Campaign Detail Dialog */}
      <Dialog open={campaignDetailOpen} onOpenChange={setCampaignDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Campaign Details</DialogTitle>
            <DialogDescription>{selectedCampaign?.name}</DialogDescription>
          </DialogHeader>
          {selectedCampaign && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Campaign ID</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedCampaign.id}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Type</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedCampaign.type}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Status</p>
                  <Badge className={getStatusColor(selectedCampaign.status)}>{selectedCampaign.status}</Badge>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Channel</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedCampaign.channel}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 bg-pink-50 dark:bg-pink-900/10 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Budget</p>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">{formatCurrency(selectedCampaign.budget)}</p>
                </div>
                <div className="p-4 bg-purple-50 dark:bg-purple-900/10 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Spent</p>
                  <p className="text-lg font-bold text-purple-600">{formatCurrency(selectedCampaign.spent)}</p>
                </div>
                <div className="p-4 bg-green-50 dark:bg-green-900/10 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Leads</p>
                  <p className="text-lg font-bold text-green-600">{selectedCampaign.leads}</p>
                </div>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-500">Budget Utilization</span>
                  <span className="text-sm font-medium">{((selectedCampaign.spent / selectedCampaign.budget) * 100).toFixed(1)}%</span>
                </div>
                <Progress value={(selectedCampaign.spent / selectedCampaign.budget) * 100} className="h-2" />
              </div>
              <div className="flex items-center justify-between text-sm">
                <div>
                  <span className="text-gray-500">Duration: </span>
                  <span className="font-medium">{formatDate(selectedCampaign.startDate)} - {formatDate(selectedCampaign.endDate)}</span>
                </div>
                <div>
                  <span className="text-gray-500">Conversions: </span>
                  <span className="font-bold text-green-600">{selectedCampaign.conversions}</span>
                  <span className="text-gray-500 ml-1">
                    ({selectedCampaign.leads > 0 ? ((selectedCampaign.conversions / selectedCampaign.leads) * 100).toFixed(1) : 0}%)
                  </span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCampaignDetailOpen(false)}>Close</Button>
            <Button variant="outline">
              <BarChart3 className="h-4 w-4 mr-2" /> View Analytics
            </Button>
            <Button>
              <Edit className="h-4 w-4 mr-2" /> Edit Campaign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Campaign Dialog */}
      <Dialog open={newCampaignOpen} onOpenChange={setNewCampaignOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create New Campaign</DialogTitle>
            <DialogDescription>Set up a new marketing campaign</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Campaign Name</Label>
              <Input placeholder="Enter campaign name" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Campaign Type</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="digital">Digital</SelectItem>
                    <SelectItem value="print">Print</SelectItem>
                    <SelectItem value="radio">Radio</SelectItem>
                    <SelectItem value="event">Event</SelectItem>
                    <SelectItem value="outdoor">Outdoor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Budget</Label>
                <Input type="number" placeholder="Enter budget" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Marketing Channels</Label>
              <Input placeholder="e.g., Google Ads, Meta, LinkedIn" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input type="date" />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input type="date" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Campaign Objectives</Label>
              <Textarea placeholder="Describe campaign goals and target audience..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewCampaignOpen(false)}>Cancel</Button>
            <Button variant="outline">Save as Draft</Button>
            <Button onClick={() => setNewCampaignOpen(false)}>
              <Send className="h-4 w-4 mr-2" /> Create Campaign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Partner Request Dialog */}
      <Dialog open={partnerRequestOpen} onOpenChange={setPartnerRequestOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Partner Support Request</DialogTitle>
            <DialogDescription>{selectedRequest?.partner}</DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <p className="text-xs text-gray-500">Request</p>
                <p className="font-medium text-gray-900 dark:text-white">{selectedRequest.request}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Project</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedRequest.project}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Priority</p>
                  <Badge className={getPriorityColor(selectedRequest.priority)}>{selectedRequest.priority}</Badge>
                </div>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <p className="text-xs text-gray-500">Request Date</p>
                <p className="font-medium text-gray-900 dark:text-white">{formatDate(selectedRequest.date)}</p>
              </div>
              <div className="space-y-2">
                <Label>Response / Notes</Label>
                <Textarea placeholder="Add notes or response for the partner..." rows={3} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPartnerRequestOpen(false)}>Close</Button>
            <Button variant="outline">
              <Mail className="h-4 w-4 mr-2" /> Contact Partner
            </Button>
            <Button onClick={() => setPartnerRequestOpen(false)}>
              <CheckCircle className="h-4 w-4 mr-2" /> Mark Complete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Budget Approval Request Dialog */}
      <Dialog open={budgetApprovalOpen} onOpenChange={setBudgetApprovalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Request Budget Approval</DialogTitle>
            <DialogDescription>Submit budget request to Finance Manager</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Budget Category</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="digital">Digital Marketing</SelectItem>
                  <SelectItem value="print">Print Media</SelectItem>
                  <SelectItem value="events">Events & Expos</SelectItem>
                  <SelectItem value="media">Radio & TV</SelectItem>
                  <SelectItem value="content">Content Creation</SelectItem>
                  <SelectItem value="brand">Brand Development</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Requested Amount</Label>
              <Input type="number" placeholder="Enter amount" />
            </div>
            <div className="space-y-2">
              <Label>Purpose / Campaign</Label>
              <Input placeholder="Enter purpose or campaign name" />
            </div>
            <div className="space-y-2">
              <Label>Justification</Label>
              <Textarea placeholder="Explain the need for additional budget..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBudgetApprovalOpen(false)}>Cancel</Button>
            <Button onClick={() => setBudgetApprovalOpen(false)}>
              <Send className="h-4 w-4 mr-2" /> Submit Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default MarketingManagerPortal;
