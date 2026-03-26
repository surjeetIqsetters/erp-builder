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
import {
  Users, TrendingUp, Target, Award, DollarSign, CheckCircle,
  Calendar, Clock, BarChart3, PieChart, ArrowUpRight, ArrowDownRight,
  Phone, Mail, Plus, Eye, Edit, Send, ChevronRight, UserPlus,
  Building2, Settings, Bell, Filter, Search, MoreHorizontal, Loader2
} from 'lucide-react';
import { useLeads, useBookings, useSalesReport, useDashboardStats } from '@/hooks/use-erp-api';
import { AgentPerformanceWidget, NextActionsWidget } from '@/components/analytics';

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

// Mock manager data
const mockManager = {
  id: 'SM-001',
  name: 'Priya Sharma',
  email: 'priya.sharma@realestateserp.com',
  teamSize: 8,
  teamTarget: 200000000,
  teamAchieved: 145000000,
  teamConversions: 24,
  avgConversionRate: 28.5,
};

// Mock team members
const mockTeamMembers = [
  { id: 'SE-001', name: 'Ravi Kumar', email: 'ravi.kumar@realestateserp.com', target: 50000000, achieved: 32500000, leads: 45, conversions: 5, conversionRate: 32.5, status: 'ACTIVE' },
  { id: 'SE-002', name: 'Anita Singh', email: 'anita.singh@realestateserp.com', target: 50000000, achieved: 42000000, leads: 52, conversions: 7, conversionRate: 38.5, status: 'ACTIVE' },
  { id: 'SE-003', name: 'Vikram Patel', email: 'vikram.patel@realestateserp.com', target: 50000000, achieved: 28000000, leads: 38, conversions: 4, conversionRate: 24.1, status: 'ACTIVE' },
  { id: 'SE-004', name: 'Neha Gupta', email: 'neha.gupta@realestateserp.com', target: 50000000, achieved: 18500000, leads: 30, conversions: 3, conversionRate: 22.0, status: 'ACTIVE' },
  { id: 'SE-005', name: 'Amit Verma', email: 'amit.verma@realestateserp.com', target: 50000000, achieved: 24000000, leads: 42, conversions: 5, conversionRate: 28.5, status: 'ACTIVE' },
];

// Mock team leads (unassigned or requiring attention)
const mockTeamLeads = [
  { id: 'LD-2024-0161', name: 'Rohit Mehta', executive: 'Ravi Kumar', project: 'Prestige Lakeside', status: 'HOT', stage: 'NEGOTIATION', priority: 'HIGH', unassignedSince: '2h' },
  { id: 'LD-2024-0162', name: 'Sunita Rao', executive: 'Anita Singh', project: 'Brigade Gateway', status: 'WARM', stage: 'FOLLOW_UP', priority: 'MEDIUM', unassignedSince: '1d' },
  { id: 'LD-2024-0163', name: 'Kiran Desai', executive: null, project: 'Urban Heights', status: 'NEW', stage: 'NEW', priority: 'HIGH', unassignedSince: '30m' },
  { id: 'LD-2024-0164', name: 'Manish Joshi', executive: 'Vikram Patel', project: 'Prestige Lakeside', status: 'HOT', stage: 'SITE_VISIT', priority: 'HIGH', unassignedSince: '3h' },
];

// Mock team performance
const mockPerformance = [
  { period: 'This Week', leads: 85, calls: 340, siteVisits: 22, conversions: 8, revenue: 45000000 },
  { period: 'Last Week', leads: 78, calls: 320, siteVisits: 18, conversions: 6, revenue: 32000000 },
  { period: 'This Month', leads: 320, calls: 1280, siteVisits: 85, conversions: 24, revenue: 145000000 },
];

export function SalesManagerPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [assignLeadOpen, setAssignLeadOpen] = useState(false);
  const [selectedExecutive, setSelectedExecutive] = useState<typeof mockTeamMembers[0] | null>(null);
  const [executiveDetailOpen, setExecutiveDetailOpen] = useState(false);
  const [addExecutiveOpen, setAddExecutiveOpen] = useState(false);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from APIs
  const { data: leadsData, isLoading: leadsLoading } = useLeads({ limit: 100 });
  const { data: bookingsData, isLoading: bookingsLoading } = useBookings({ limit: 100 });
  const { data: salesData, isLoading: salesLoading } = useSalesReport();
  const { data: dashboardStats, isLoading: statsLoading } = useDashboardStats();

  const isLoading = leadsLoading || bookingsLoading || salesLoading || statsLoading;

  // Enable real data when APIs have loaded
  React.useEffect(() => {
    if (leadsData || bookingsData || salesData || dashboardStats) {
      setUseRealData(true);
    }
  }, [leadsData, bookingsData, salesData, dashboardStats]);

  // Compute stats from real data
  const teamStats = React.useMemo(() => {
    if (useRealData && dashboardStats) {
      return {
        teamTarget: 200000000,
        teamAchieved: dashboardStats.revenue?.collected || 0,
        teamConversions: dashboardStats.bookings?.total || 0,
        avgConversionRate: dashboardStats.leads?.total 
          ? ((dashboardStats.bookings?.total || 0) / dashboardStats.leads.total * 100).toFixed(1)
          : 0,
      };
    }
    return { teamTarget: mockManager.teamTarget, teamAchieved: mockManager.teamAchieved, teamConversions: mockManager.teamConversions, avgConversionRate: mockManager.avgConversionRate };
  }, [dashboardStats, useRealData]);

  const teamAchievementPercent = (teamStats.teamAchieved / teamStats.teamTarget) * 100;

  // Compute team members from real data
  const computedTeamMembers = React.useMemo(() => {
    if (!useRealData || !leadsData?.leads) {
      return mockTeamMembers;
    }
    const leads = leadsData.leads;
    const groupedByProject = leads.reduce((acc: any, lead: any) => {
      const exec = lead.assignedTo || 'Unassigned';
      if (!acc[exec]) acc[exec] = { leads: 0, conversions: 0 };
      acc[exec].leads++;
      if (lead.status === 'BOOKED' || lead.status === 'CONVERTED') acc[exec].conversions++;
      return acc;
    }, {});

    return Object.entries(groupedByProject).map(([name, data]: [string, any], idx: number) => ({
      id: `SE-${idx + 1}`,
      name,
      email: `${name.toLowerCase().replace(' ', '.')}@realestateserp.com`,
      target: 50000000,
      achieved: data.conversions * 8500000,
      leads: data.leads,
      conversions: data.conversions,
      conversionRate: data.leads > 0 ? ((data.conversions / data.leads) * 100).toFixed(1) : 0,
      status: 'ACTIVE',
    }));
  }, [leadsData, useRealData]);

  // Compute team leads requiring attention
  const computedTeamLeads = React.useMemo(() => {
    if (!useRealData || !leadsData?.leads) {
      return mockTeamLeads;
    }
    return leadsData.leads
      .filter((l: any) => l.priority === 'HIGH' || l.status === 'HOT' || l.status === 'NEW')
      .slice(0, 10)
      .map((lead: any) => ({
        id: lead.id,
        name: lead.name,
        executive: lead.assignedTo || null,
        project: lead.projectName || 'Unknown',
        status: lead.status || 'NEW',
        stage: lead.stage || 'NEW',
        priority: lead.priority || 'MEDIUM',
        unassignedSince: lead.assignedTo ? 'Assigned' : 'Unassigned',
      }));
  }, [leadsData, useRealData]);

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  const getPerformanceColor = (rate: number, target: number = 30) => {
    if (rate >= target) return 'text-green-600';
    if (rate >= target * 0.7) return 'text-amber-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Manager Header */}
      <Card className="bg-gradient-to-r from-purple-600 to-purple-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  {mockManager.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">Sales Manager</h2>
                <div className="flex items-center gap-2 text-purple-100 text-sm">
                  <span>Sales Manager</span>
                  <span>•</span>
                  <span>Team Overview</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-sm text-purple-100">Team Target</p>
                <p className="text-2xl font-bold">{formatCurrency(teamStats.teamTarget)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-purple-100">Achieved</p>
                <p className="text-2xl font-bold text-green-200">{formatCurrency(teamStats.teamAchieved)}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Team Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Team Achievement</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{teamAchievementPercent.toFixed(1)}%</p>
              </div>
              <Target className="h-5 w-5 text-purple-600" />
            </div>
            <Progress value={teamAchievementPercent} className="mt-2 h-1.5" />
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Conversions</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{teamStats.teamConversions}</p>
              </div>
              <Award className="h-5 w-5 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Avg Conversion</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{teamStats.avgConversionRate}%</p>
              </div>
              <TrendingUp className="h-5 w-5 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Hot Leads</p>
                <p className="text-2xl font-bold text-red-600">12</p>
              </div>
              <Users className="h-5 w-5 text-red-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Site Visits Today</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">8</p>
              </div>
              <Calendar className="h-5 w-5 text-amber-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending Actions</p>
                <p className="text-2xl font-bold text-amber-600">5</p>
              </div>
              <Clock className="h-5 w-5 text-amber-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="team">Team Performance</TabsTrigger>
          <TabsTrigger value="leads">Team Leads</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          {/* Analytics Widgets */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AgentPerformanceWidget />
            <NextActionsWidget limit={4} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Performers */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Top Performers</CardTitle>
                <CardDescription>This week's star performers</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {computedTeamMembers
                  .sort((a: any, b: any) => b.conversionRate - a.conversionRate)
                  .slice(0, 3)
                  .map((exec: any, idx: number) => (
                    <div key={exec.id} className={cn(
                      "flex items-center gap-4 p-3 rounded-lg",
                      idx === 0 && "bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800",
                      idx === 1 && "bg-gray-50 dark:bg-gray-800",
                      idx === 2 && "bg-orange-50 dark:bg-orange-900/10"
                    )}>
                      <div className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm",
                        idx === 0 && "bg-yellow-400 text-yellow-900",
                        idx === 1 && "bg-gray-300 text-gray-700",
                        idx === 2 && "bg-amber-600 text-white"
                      )}>
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}
                      </div>
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>{exec.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 dark:text-white">{exec.name}</p>
                        <p className="text-sm text-gray-500">{exec.conversions} conversions</p>
                      </div>
                      <div className="text-right">
                        <p className={cn("font-bold", getPerformanceColor(exec.conversionRate))}>
                          {exec.conversionRate}%
                        </p>
                        <p className="text-xs text-gray-500">conversion</p>
                      </div>
                    </div>
                  ))}
              </CardContent>
            </Card>

            {/* Requires Attention */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Requires Attention</CardTitle>
                  <CardDescription>Leads needing immediate action</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('leads')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {computedTeamLeads.filter((l: any) => l.priority === 'HIGH').slice(0, 4).map((lead: any) => (
                  <div key={lead.id} className="flex items-center gap-4 p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100 dark:border-red-900/30">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-red-100 text-red-700">{lead.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 dark:text-white">{lead.name}</p>
                      <p className="text-xs text-gray-500">{lead.executive || 'Unassigned'} • {lead.project}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-red-100 text-red-700">{lead.status}</Badge>
                      <span className="text-xs text-gray-500">{lead.unassignedSince}</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Performance Chart Placeholder */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Team Performance Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-5 gap-4">
                  {computedTeamMembers.slice(0, 5).map((exec: any) => {
                    const achievement = (exec.achieved / exec.target) * 100;
                    return (
                      <div key={exec.id} className="text-center">
                        <Avatar className="h-12 w-12 mx-auto mb-2">
                          <AvatarFallback>{exec.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{exec.name.split(' ')[0]}</p>
                        <p className={cn("text-lg font-bold", getPerformanceColor(achievement))}>
                          {achievement.toFixed(0)}%
                        </p>
                        <Progress value={achievement} className="h-1.5 mt-1" />
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Team Tab */}
        <TabsContent value="team" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Team Members</CardTitle>
              <Button onClick={() => setAddExecutiveOpen(true)}>
                <UserPlus className="h-4 w-4 mr-2" /> Add Executive
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Executive</TableHead>
                    <TableHead>Target</TableHead>
                    <TableHead>Achieved</TableHead>
                    <TableHead>Leads</TableHead>
                    <TableHead>Conversions</TableHead>
                    <TableHead>Conv. Rate</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {computedTeamMembers.map((exec: any) => {
                    const achievement = (exec.achieved / exec.target) * 100;
                    return (
                      <TableRow key={exec.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9">
                              <AvatarFallback>{exec.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-gray-900 dark:text-white">{exec.name}</p>
                              <p className="text-xs text-gray-500">{exec.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{formatCurrency(exec.target)}</TableCell>
                        <TableCell className="font-medium">{formatCurrency(exec.achieved)}</TableCell>
                        <TableCell>{exec.leads}</TableCell>
                        <TableCell>{exec.conversions}</TableCell>
                        <TableCell>
                          <span className={cn("font-medium", getPerformanceColor(exec.conversionRate))}>
                            {exec.conversionRate}%
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => { setSelectedExecutive(exec); setExecutiveDetailOpen(true); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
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
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Team Leads</CardTitle>
              <Button onClick={() => setAssignLeadOpen(true)}>
                <Plus className="h-4 w-4 mr-2" /> Assign Lead
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Lead</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {computedTeamLeads.map((lead: any) => (
                    <TableRow key={lead.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{lead.name}</p>
                          <p className="text-xs text-gray-500">{lead.id}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        {lead.executive ? (
                          <Badge variant="outline">{lead.executive}</Badge>
                        ) : (
                          <Badge className="bg-amber-100 text-amber-700">Unassigned</Badge>
                        )}
                      </TableCell>
                      <TableCell>{lead.project}</TableCell>
                      <TableCell>
                        <Badge className={cn(
                          lead.status === 'HOT' && "bg-red-100 text-red-700",
                          lead.status === 'WARM' && "bg-amber-100 text-amber-700",
                          lead.status === 'COLD' && "bg-blue-100 text-blue-700",
                          lead.status === 'NEW' && "bg-purple-100 text-purple-700"
                        )}>
                          {lead.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{lead.stage.replace('_', ' ')}</TableCell>
                      <TableCell>
                        <Badge className={cn(
                          lead.priority === 'HIGH' && "bg-red-100 text-red-700",
                          lead.priority === 'MEDIUM' && "bg-amber-100 text-amber-700",
                          lead.priority === 'LOW' && "bg-green-100 text-green-700"
                        )}>
                          {lead.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline" onClick={() => setAssignLeadOpen(true)}>
                          Assign
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[{
              period: 'Current Period',
              leads: dashboardStats?.leads?.total || 0,
              calls: dashboardStats?.leads?.total || 0,
              siteVisits: Math.floor((dashboardStats?.leads?.total || 0) * 0.15),
              conversions: dashboardStats?.bookings?.total || 0,
              revenue: dashboardStats?.revenue?.collected || 0,
            }].map((period: any, idx: number) => (
              <Card key={idx}>
                <CardHeader>
                  <CardTitle className="text-lg">{period.period}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <p className="text-xs text-gray-500">Leads</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">{period.leads}</p>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <p className="text-xs text-gray-500">Calls</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">{period.calls}</p>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <p className="text-xs text-gray-500">Site Visits</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">{period.siteVisits}</p>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <p className="text-xs text-gray-500">Conversions</p>
                      <p className="text-xl font-bold text-green-600">{period.conversions}</p>
                    </div>
                  </div>
                  <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/10 rounded-lg text-center">
                    <p className="text-sm text-green-600">Revenue</p>
                    <p className="text-2xl font-bold text-green-700 dark:text-green-400">{formatCurrency(period.revenue)}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Assign Lead Dialog */}
      <Dialog open={assignLeadOpen} onOpenChange={setAssignLeadOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Lead</DialogTitle>
            <DialogDescription>Assign lead to team member</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select Lead</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Choose lead" /></SelectTrigger>
                <SelectContent>
                  {computedTeamLeads.map((lead: any) => (
                    <SelectItem key={lead.id} value={lead.id}>{lead.name} - {lead.project}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Assign To</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Choose executive" /></SelectTrigger>
                <SelectContent>
                  {computedTeamMembers.map((exec: any) => (
                    <SelectItem key={exec.id} value={exec.id}>{exec.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Input placeholder="Assignment notes..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignLeadOpen(false)}>Cancel</Button>
            <Button onClick={() => setAssignLeadOpen(false)}>
              <Send className="h-4 w-4 mr-2" /> Assign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Executive Detail Dialog */}
      <Dialog open={executiveDetailOpen} onOpenChange={setExecutiveDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Executive Performance</DialogTitle>
            <DialogDescription>{selectedExecutive?.name}</DialogDescription>
          </DialogHeader>
          {selectedExecutive && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="text-lg">{selectedExecutive.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">{selectedExecutive.name}</p>
                  <p className="text-sm text-gray-500">{selectedExecutive.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
                  <p className="text-sm text-gray-500">Target</p>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">{formatCurrency(selectedExecutive.target)}</p>
                </div>
                <div className="p-4 bg-green-50 dark:bg-green-900/10 rounded-lg text-center">
                  <p className="text-sm text-green-600">Achieved</p>
                  <p className="text-lg font-bold text-green-700 dark:text-green-400">{formatCurrency(selectedExecutive.achieved)}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
                  <p className="text-sm text-gray-500">Leads</p>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">{selectedExecutive.leads}</p>
                </div>
                <div className="p-4 bg-blue-50 dark:bg-blue-900/10 rounded-lg text-center">
                  <p className="text-sm text-blue-600">Conversions</p>
                  <p className="text-lg font-bold text-blue-700 dark:text-blue-400">{selectedExecutive.conversions}</p>
                </div>
              </div>
              <div className="p-4 bg-purple-50 dark:bg-purple-900/10 rounded-lg text-center">
                <p className="text-sm text-purple-600">Conversion Rate</p>
                <p className={cn("text-3xl font-bold", getPerformanceColor(selectedExecutive.conversionRate))}>
                  {selectedExecutive.conversionRate}%
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setExecutiveDetailOpen(false)}>Close</Button>
            <Button variant="outline">
              <BarChart3 className="h-4 w-4 mr-2" /> View Full Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Executive Dialog */}
      <Dialog open={addExecutiveOpen} onOpenChange={setAddExecutiveOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Sales Executive</DialogTitle>
            <DialogDescription>Add new team member</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input placeholder="Enter name" />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" placeholder="executive@email.com" />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input placeholder="+91 98765 43210" />
            </div>
            <div className="space-y-2">
              <Label>Target</Label>
              <Input type="number" placeholder="50000000" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddExecutiveOpen(false)}>Cancel</Button>
            <Button onClick={() => setAddExecutiveOpen(false)}>
              <UserPlus className="h-4 w-4 mr-2" /> Add Executive
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default SalesManagerPortal;
