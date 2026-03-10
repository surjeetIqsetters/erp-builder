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
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Users, Target, TrendingUp, Calendar as CalendarIcon, CheckCircle,
  ArrowRight, UserPlus, Phone, Mail, Award, DollarSign, Clock,
  AlertCircle, Bell, Plus, Send, Eye, BarChart3, ChevronRight,
  Building2, MapPin, MessageSquare, AlertTriangle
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

// Mock team leader data
const mockTeamLeader = {
  id: 'TL-001',
  name: 'Amit Verma',
  email: 'amit.verma@realestateserp.com',
  teamSize: 4,
  target: 100000000,
  achieved: 68000000,
  teamBookings: 12,
  teamRevenue: 68000000,
  leadsToAssign: 8,
  pendingFollowUps: 15,
};

// Mock team members (executives under team leader)
const mockExecutives = [
  { 
    id: 'SE-101', 
    name: 'Rohit Sharma', 
    email: 'rohit.sharma@realestateserp.com', 
    phone: '+91 98765 11111',
    target: 25000000, 
    achieved: 18500000, 
    leads: 28, 
    conversions: 4, 
    conversionRate: 32.5, 
    siteVisits: 8,
    callsToday: 18,
    status: 'ACTIVE',
    performance: 'GOOD'
  },
  { 
    id: 'SE-102', 
    name: 'Sneha Patel', 
    email: 'sneha.patel@realestateserp.com', 
    phone: '+91 98765 22222',
    target: 25000000, 
    achieved: 22000000, 
    leads: 35, 
    conversions: 5, 
    conversionRate: 38.5, 
    siteVisits: 12,
    callsToday: 22,
    status: 'ACTIVE',
    performance: 'EXCELLENT'
  },
  { 
    id: 'SE-103', 
    name: 'Kiran Desai', 
    email: 'kiran.desai@realestateserp.com', 
    phone: '+91 98765 33333',
    target: 25000000, 
    achieved: 15000000, 
    leads: 22, 
    conversions: 2, 
    conversionRate: 18.5, 
    siteVisits: 5,
    callsToday: 12,
    status: 'ACTIVE',
    performance: 'NEEDS_ATTENTION'
  },
  { 
    id: 'SE-104', 
    name: 'Manish Joshi', 
    email: 'manish.joshi@realestateserp.com', 
    phone: '+91 98765 44444',
    target: 25000000, 
    achieved: 12500000, 
    leads: 18, 
    conversions: 1, 
    conversionRate: 15.2, 
    siteVisits: 4,
    callsToday: 8,
    status: 'ACTIVE',
    performance: 'NEEDS_ATTENTION'
  },
];

// Mock leads to distribute
const mockUnassignedLeads = [
  { id: 'LD-2024-0201', name: 'Vikram Mehta', phone: '+91 88765 12345', project: 'Prestige Lakeside', budget: '1.5Cr-2Cr', status: 'NEW', source: 'Website', priority: 'HIGH', assignedFrom: 'Sales Manager Priya', receivedAt: '2h ago' },
  { id: 'LD-2024-0202', name: 'Anita Reddy', phone: '+91 88765 23456', project: 'Brigade Gateway', budget: '80L-1Cr', status: 'NEW', source: 'Reference', priority: 'MEDIUM', assignedFrom: 'Sales Manager Priya', receivedAt: '4h ago' },
  { id: 'LD-2024-0203', name: 'Suresh Kumar', phone: '+91 88765 34567', project: 'Urban Heights', budget: '50L-75L', status: 'NEW', source: 'Walk-in', priority: 'LOW', assignedFrom: 'Sales Manager Priya', receivedAt: '1d ago' },
  { id: 'LD-2024-0204', name: 'Priya Nair', phone: '+91 88765 45678', project: 'Prestige Lakeside', budget: '1.2Cr-1.5Cr', status: 'NEW', source: 'Event', priority: 'HIGH', assignedFrom: 'Sales Manager Priya', receivedAt: '30m ago' },
  { id: 'LD-2024-0205', name: 'Rajesh Gupta', phone: '+91 88765 56789', project: 'Brigade Gateway', budget: '1Cr-1.2Cr', status: 'NEW', source: 'Social Media', priority: 'MEDIUM', assignedFrom: 'Sales Manager Priya', receivedAt: '6h ago' },
];

// Mock team leads (assigned to executives)
const mockTeamLeads = [
  { id: 'LD-2024-0191', name: 'Ramesh Singh', executive: 'Rohit Sharma', executiveId: 'SE-101', project: 'Prestige Lakeside', status: 'HOT', stage: 'NEGOTIATION', priority: 'HIGH', nextFollowUp: '2024-03-16' },
  { id: 'LD-2024-0192', name: 'Kavitha Rao', executive: 'Sneha Patel', executiveId: 'SE-102', project: 'Brigade Gateway', status: 'WARM', stage: 'FOLLOW_UP', priority: 'MEDIUM', nextFollowUp: '2024-03-17' },
  { id: 'LD-2024-0193', name: 'Arun Kumar', executive: 'Kiran Desai', executiveId: 'SE-103', project: 'Urban Heights', status: 'HOT', stage: 'SITE_VISIT', priority: 'HIGH', nextFollowUp: '2024-03-16' },
  { id: 'LD-2024-0194', name: 'Deepa Sharma', executive: 'Manish Joshi', executiveId: 'SE-104', project: 'Prestige Lakeside', status: 'COLD', stage: 'NEW', priority: 'LOW', nextFollowUp: '2024-03-18' },
  { id: 'LD-2024-0195', name: 'Sanjay Patel', executive: 'Rohit Sharma', executiveId: 'SE-101', project: 'Brigade Gateway', status: 'HOT', stage: 'NEGOTIATION', priority: 'HIGH', nextFollowUp: '2024-03-16' },
];

// Mock notifications from manager and executives
const mockNotifications = [
  { id: 'NOT-001', type: 'MANAGER', title: 'New Lead Assignment', message: '5 new leads assigned from Sales Manager Priya', time: '30m ago', read: false },
  { id: 'NOT-002', type: 'ESCALATION', title: 'Escalation from Kiran Desai', message: 'Customer Ramesh Singh requesting manager intervention for pricing', time: '1h ago', read: false },
  { id: 'NOT-003', type: 'MANAGER', title: 'Monthly Target Update', message: 'Team target increased to ₹1.2 Cr for Q2', time: '2h ago', read: true },
  { id: 'NOT-004', type: 'ESCALATION', title: 'Escalation from Manish Joshi', message: 'Lead Deepa Sharma unresponsive for 5 days, needs reassignment', time: '3h ago', read: false },
  { id: 'NOT-005', type: 'MANAGER', title: 'Team Meeting Scheduled', message: 'Weekly team review with Sales Manager tomorrow 10 AM', time: '5h ago', read: true },
  { id: 'NOT-006', type: 'ESCALATION', title: 'Escalation from Rohit Sharma', message: 'Customer needs special approval for discounted pricing', time: '6h ago', read: false },
];

// Mock site visits
const mockSiteVisits = [
  { id: 'SV-101', lead: 'Ramesh Singh', executive: 'Rohit Sharma', project: 'Prestige Lakeside', date: '2024-03-16', time: '10:00 AM', status: 'SCHEDULED' },
  { id: 'SV-102', lead: 'Kavitha Rao', executive: 'Sneha Patel', project: 'Brigade Gateway', date: '2024-03-16', time: '2:00 PM', status: 'SCHEDULED' },
  { id: 'SV-103', lead: 'Arun Kumar', executive: 'Kiran Desai', project: 'Urban Heights', date: '2024-03-17', time: '11:30 AM', status: 'PENDING' },
  { id: 'SV-104', lead: 'Vikram Mehta', executive: null, project: 'Prestige Lakeside', date: '2024-03-18', time: '3:00 PM', status: 'PENDING' },
];

// Mock tasks
const mockTasks = [
  { id: 'TSK-101', title: 'Review Kiran Desai escalation', type: 'ESCALATION', dueDate: '2024-03-16', priority: 'HIGH', status: 'PENDING', assignedTo: 'Amit Verma' },
  { id: 'TSK-102', title: 'Assign unassigned leads', type: 'ASSIGNMENT', dueDate: '2024-03-16', priority: 'HIGH', status: 'PENDING', assignedTo: 'Amit Verma' },
  { id: 'TSK-103', title: 'Weekly team meeting', type: 'MEETING', dueDate: '2024-03-17', priority: 'MEDIUM', status: 'SCHEDULED', assignedTo: 'Amit Verma' },
  { id: 'TSK-104', title: 'Performance review - Manish Joshi', type: 'REVIEW', dueDate: '2024-03-18', priority: 'MEDIUM', status: 'PENDING', assignedTo: 'Amit Verma' },
  { id: 'TSK-105', title: 'Submit weekly report to Manager', type: 'REPORT', dueDate: '2024-03-19', priority: 'LOW', status: 'PENDING', assignedTo: 'Amit Verma' },
];

export function TeamLeaderPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [assignLeadOpen, setAssignLeadOpen] = useState(false);
  const [scheduleMeetingOpen, setScheduleMeetingOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<typeof mockUnassignedLeads[0] | null>(null);
  const [selectedExecutive, setSelectedExecutive] = useState<typeof mockExecutives[0] | null>(null);
  const [executiveDetailOpen, setExecutiveDetailOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [notificationOpen, setNotificationOpen] = useState(false);

  const teamAchievementPercent = (mockTeamLeader.achieved / mockTeamLeader.target) * 100;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'HOT': return 'bg-red-100 text-red-700 border-red-200';
      case 'WARM': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'COLD': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'NEW': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'CONVERTED': return 'bg-green-100 text-green-700 border-green-200';
      case 'PENDING': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'SCHEDULED': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'COMPLETED': return 'bg-green-100 text-green-700 border-green-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'text-red-600 bg-red-50 border-red-200';
      case 'MEDIUM': return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'LOW': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getPerformanceColor = (rate: number, target: number = 30) => {
    if (rate >= target) return 'text-green-600';
    if (rate >= target * 0.7) return 'text-amber-600';
    return 'text-red-600';
  };

  const getPerformanceBadge = (performance: string) => {
    switch (performance) {
      case 'EXCELLENT': return 'bg-green-100 text-green-700';
      case 'GOOD': return 'bg-blue-100 text-blue-700';
      case 'NEEDS_ATTENTION': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const unreadNotifications = mockNotifications.filter(n => !n.read);

  return (
    <div className="space-y-6">
      {/* Team Leader Header */}
      <Card className="bg-gradient-to-r from-teal-600 to-green-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  {mockTeamLeader.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{mockTeamLeader.name}</h2>
                <div className="flex items-center gap-2 text-teal-100 text-sm">
                  <span>Team Leader</span>
                  <span>•</span>
                  <span>{mockTeamLeader.email}</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <Badge className="bg-white/20 text-white border-white/30">
                    <Users className="h-3 w-3 mr-1" />
                    {mockTeamLeader.teamSize} Executives
                  </Badge>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-teal-100">Team Target</p>
                <p className="text-2xl font-bold">{formatCurrency(mockTeamLeader.target)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-teal-100">Achieved</p>
                <p className="text-2xl font-bold text-green-200">{formatCurrency(mockTeamLeader.achieved)}</p>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                className="bg-white/10 border-white/30 text-white hover:bg-white/20 relative"
                onClick={() => setNotificationOpen(true)}
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full text-xs flex items-center justify-center">
                    {unreadNotifications.length}
                  </span>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Workflow Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* From Sales Manager */}
        <Card className="border-l-4 border-l-purple-500">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <ArrowRight className="h-4 w-4 text-purple-600" />
              From Sales Manager
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-24">
              <div className="space-y-2">
                {mockNotifications.filter(n => n.type === 'MANAGER').slice(0, 3).map((notif) => (
                  <div key={notif.id} className={cn(
                    "flex items-start gap-2 p-2 rounded-lg text-sm",
                    !notif.read && "bg-purple-50 dark:bg-purple-900/10"
                  )}>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 dark:text-white">{notif.title}</p>
                      <p className="text-xs text-gray-500">{notif.message}</p>
                    </div>
                    <span className="text-xs text-gray-400">{notif.time}</span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Escalations from Executives */}
        <Card className="border-l-4 border-l-red-500">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              Escalations from Executives
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-24">
              <div className="space-y-2">
                {mockNotifications.filter(n => n.type === 'ESCALATION').slice(0, 3).map((notif) => (
                  <div key={notif.id} className={cn(
                    "flex items-start gap-2 p-2 rounded-lg text-sm",
                    !notif.read && "bg-red-50 dark:bg-red-900/10"
                  )}>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 dark:text-white">{notif.title}</p>
                      <p className="text-xs text-gray-500">{notif.message}</p>
                    </div>
                    <span className="text-xs text-gray-400">{notif.time}</span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Team Bookings</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockTeamLeader.teamBookings}</p>
              </div>
              <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
            </div>
            <Progress value={teamAchievementPercent} className="mt-2 h-1.5" />
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Team Revenue</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(mockTeamLeader.teamRevenue)}</p>
              </div>
              <div className="p-2 bg-teal-100 dark:bg-teal-900/20 rounded-lg">
                <TrendingUp className="h-5 w-5 text-teal-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover cursor-pointer" onClick={() => setActiveTab('leads')}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Leads to Assign</p>
                <p className="text-2xl font-bold text-amber-600">{mockTeamLeader.leadsToAssign}</p>
              </div>
              <div className="p-2 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
                <UserPlus className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Follow-ups</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockTeamLeader.pendingFollowUps}</p>
              </div>
              <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                <Clock className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="leads">Team Leads</TabsTrigger>
          <TabsTrigger value="performance">Team Performance</TabsTrigger>
          <TabsTrigger value="site-visits">Site Visits</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Lead Distribution Interface */}
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Lead Distribution</CardTitle>
                  <CardDescription>Unassigned leads from Sales Manager</CardDescription>
                </div>
                <Badge className="bg-amber-100 text-amber-700">{mockUnassignedLeads.length} Pending</Badge>
              </CardHeader>
              <CardContent>
                <ScrollArea className="max-h-80">
                  <div className="space-y-3">
                    {mockUnassignedLeads.map((lead) => (
                      <div key={lead.id} className="flex items-center gap-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className={cn(
                            lead.priority === 'HIGH' && "bg-red-100 text-red-700",
                            lead.priority === 'MEDIUM' && "bg-amber-100 text-amber-700",
                            lead.priority === 'LOW' && "bg-green-100 text-green-700"
                          )}>
                            {lead.name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-gray-900 dark:text-white">{lead.name}</p>
                            <Badge className={getPriorityColor(lead.priority)} variant="outline">{lead.priority}</Badge>
                          </div>
                          <p className="text-xs text-gray-500">{lead.project} • {lead.budget} • {lead.source}</p>
                          <p className="text-xs text-gray-400">Received {lead.receivedAt}</p>
                        </div>
                        <Button 
                          size="sm" 
                          onClick={() => { setSelectedLead(lead); setAssignLeadOpen(true); }}
                        >
                          <UserPlus className="h-4 w-4 mr-1" /> Assign
                        </Button>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Team Member Performance Cards */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Team Performance</CardTitle>
                <CardDescription>Executive performance overview</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="max-h-80">
                  <div className="space-y-3">
                    {mockExecutives.map((exec) => {
                      const achievement = (exec.achieved / exec.target) * 100;
                      return (
                        <div 
                          key={exec.id} 
                          className="p-3 border border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                          onClick={() => { setSelectedExecutive(exec); setExecutiveDetailOpen(true); }}
                        >
                          <div className="flex items-center gap-3 mb-2">
                            <Avatar className="h-9 w-9">
                              <AvatarFallback>{exec.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <p className="font-medium text-gray-900 dark:text-white text-sm">{exec.name}</p>
                              <p className="text-xs text-gray-500">{exec.leads} leads • {exec.conversions} sales</p>
                            </div>
                            <Badge className={getPerformanceBadge(exec.performance)} variant="outline">
                              {exec.performance.replace('_', ' ')}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2">
                            <Progress value={achievement} className="h-1.5 flex-1" />
                            <span className={cn("text-xs font-medium", getPerformanceColor(achievement))}>
                              {achievement.toFixed(0)}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Site Visit Calendar */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CalendarIcon className="h-5 w-5 text-teal-600" />
                  Site Visit Calendar
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  className="rounded-md border"
                />
                <div className="mt-4">
                  <p className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                    Visits on {selectedDate?.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}:
                  </p>
                  <div className="space-y-2">
                    {mockSiteVisits.filter(v => v.date === '2024-03-16').slice(0, 2).map((visit) => (
                      <div key={visit.id} className="flex items-center gap-2 p-2 bg-teal-50 dark:bg-teal-900/10 rounded-lg text-sm">
                        <MapPin className="h-4 w-4 text-teal-600" />
                        <div className="flex-1">
                          <p className="font-medium text-gray-900 dark:text-white">{visit.lead}</p>
                          <p className="text-xs text-gray-500">{visit.time} • {visit.project}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  <Button className="h-auto py-4 flex-col bg-teal-600 hover:bg-teal-700" onClick={() => setAssignLeadOpen(true)}>
                    <UserPlus className="h-5 w-5 mb-1" />
                    <span className="text-sm">Assign Lead</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col" onClick={() => setScheduleMeetingOpen(true)}>
                    <CalendarIcon className="h-5 w-5 mb-1" />
                    <span className="text-sm">Schedule Meeting</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col" onClick={() => setActiveTab('performance')}>
                    <BarChart3 className="h-5 w-5 mb-1" />
                    <span className="text-sm">View Reports</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col" onClick={() => setActiveTab('tasks')}>
                    <Target className="h-5 w-5 mb-1" />
                    <span className="text-sm">My Tasks</span>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Recent Escalations */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                  Recent Escalations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-48">
                  <div className="space-y-3">
                    {mockNotifications.filter(n => n.type === 'ESCALATION').map((notif) => (
                      <div key={notif.id} className="p-3 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-lg">
                        <p className="font-medium text-gray-900 dark:text-white text-sm">{notif.title}</p>
                        <p className="text-xs text-gray-600 mt-1">{notif.message}</p>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-xs text-gray-400">{notif.time}</span>
                          <Button size="sm" variant="outline">Resolve</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Team Leads Tab */}
        <TabsContent value="leads" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Unassigned Leads */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Unassigned Leads</CardTitle>
                <Button size="sm" onClick={() => setAssignLeadOpen(true)}>
                  <UserPlus className="h-4 w-4 mr-2" /> Quick Assign
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>Lead</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockUnassignedLeads.map((lead) => (
                      <TableRow key={lead.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{lead.name}</p>
                            <p className="text-xs text-gray-500">{lead.phone}</p>
                          </div>
                        </TableCell>
                        <TableCell>{lead.project}</TableCell>
                        <TableCell>
                          <Badge className={getPriorityColor(lead.priority)} variant="outline">{lead.priority}</Badge>
                        </TableCell>
                        <TableCell>
                          <Button size="sm" onClick={() => { setSelectedLead(lead); setAssignLeadOpen(true); }}>
                            Assign
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Assigned Team Leads */}
            <Card>
              <CardHeader>
                <CardTitle>Assigned Team Leads</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>Lead</TableHead>
                      <TableHead>Executive</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Stage</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockTeamLeads.map((lead) => (
                      <TableRow key={lead.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{lead.name}</p>
                            <p className="text-xs text-gray-500">{lead.project}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{lead.executive}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(lead.status)}>{lead.status}</Badge>
                        </TableCell>
                        <TableCell className="text-sm">{lead.stage.replace('_', ' ')}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Team Performance Tab */}
        <TabsContent value="performance" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Team Overview */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Team Performance Overview</CardTitle>
                <CardDescription>Performance metrics for all executives</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>Executive</TableHead>
                      <TableHead>Target</TableHead>
                      <TableHead>Achieved</TableHead>
                      <TableHead>Progress</TableHead>
                      <TableHead>Leads</TableHead>
                      <TableHead>Conversions</TableHead>
                      <TableHead>Conv. Rate</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockExecutives.map((exec) => {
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
                          <TableCell>
                            <div className="flex items-center gap-2 w-32">
                              <Progress value={achievement} className="h-2" />
                              <span className={cn("text-xs font-medium", getPerformanceColor(achievement))}>
                                {achievement.toFixed(0)}%
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>{exec.leads}</TableCell>
                          <TableCell>{exec.conversions}</TableCell>
                          <TableCell>
                            <span className={cn("font-medium", getPerformanceColor(exec.conversionRate))}>
                              {exec.conversionRate}%
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge className={getPerformanceBadge(exec.performance)} variant="outline">
                              {exec.performance.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Performance Cards */}
            {mockExecutives.map((exec) => (
              <Card key={exec.id} className="cursor-pointer hover:border-teal-300" onClick={() => { setSelectedExecutive(exec); setExecutiveDetailOpen(true); }}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="text-lg">{exec.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-base">{exec.name}</CardTitle>
                        <p className="text-xs text-gray-500">{exec.email}</p>
                      </div>
                    </div>
                    <Badge className={getPerformanceBadge(exec.performance)} variant="outline">
                      {exec.performance.replace('_', ' ')}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <p className="text-xs text-gray-500">Calls</p>
                      <p className="font-bold text-gray-900 dark:text-white">{exec.callsToday}</p>
                    </div>
                    <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <p className="text-xs text-gray-500">Visits</p>
                      <p className="font-bold text-gray-900 dark:text-white">{exec.siteVisits}</p>
                    </div>
                    <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <p className="text-xs text-gray-500">Leads</p>
                      <p className="font-bold text-gray-900 dark:text-white">{exec.leads}</p>
                    </div>
                    <div className="p-2 bg-green-50 dark:bg-green-900/10 rounded-lg">
                      <p className="text-xs text-green-600">Sales</p>
                      <p className="font-bold text-green-600">{exec.conversions}</p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-500">Target Achievement</span>
                      <span className={cn("font-medium", getPerformanceColor((exec.achieved / exec.target) * 100))}>
                        {((exec.achieved / exec.target) * 100).toFixed(0)}%
                      </span>
                    </div>
                    <Progress value={(exec.achieved / exec.target) * 100} className="h-2" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Site Visits Tab */}
        <TabsContent value="site-visits" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Site Visits Schedule</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>Lead</TableHead>
                      <TableHead>Executive</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockSiteVisits.map((visit) => (
                      <TableRow key={visit.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell className="font-medium">{visit.lead}</TableCell>
                        <TableCell>
                          {visit.executive ? (
                            <Badge variant="outline">{visit.executive}</Badge>
                          ) : (
                            <Badge className="bg-amber-100 text-amber-700">Unassigned</Badge>
                          )}
                        </TableCell>
                        <TableCell>{visit.project}</TableCell>
                        <TableCell>{formatDate(visit.date)}</TableCell>
                        <TableCell>{visit.time}</TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(visit.status)}>{visit.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline">Reschedule</Button>
                            <Button size="sm">Complete</Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Calendar View</CardTitle>
              </CardHeader>
              <CardContent>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  className="rounded-md border"
                />
                <div className="mt-4 space-y-2">
                  <p className="text-sm font-medium">Visits Summary:</p>
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="p-2 bg-green-50 dark:bg-green-900/10 rounded-lg">
                      <p className="text-lg font-bold text-green-600">
                        {mockSiteVisits.filter(v => v.status === 'SCHEDULED').length}
                      </p>
                      <p className="text-xs text-gray-500">Scheduled</p>
                    </div>
                    <div className="p-2 bg-amber-50 dark:bg-amber-900/10 rounded-lg">
                      <p className="text-lg font-bold text-amber-600">
                        {mockSiteVisits.filter(v => v.status === 'PENDING').length}
                      </p>
                      <p className="text-xs text-gray-500">Pending</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tasks Tab */}
        <TabsContent value="tasks" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>My Tasks</CardTitle>
                <CardDescription>Tasks and follow-ups requiring your attention</CardDescription>
              </div>
              <Button>
                <Plus className="h-4 w-4 mr-2" /> Add Task
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mockTasks.map((task) => (
                  <div key={task.id} className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className={cn(
                      "p-2 rounded-lg",
                      task.type === 'ESCALATION' && "bg-red-100 dark:bg-red-900/20",
                      task.type === 'ASSIGNMENT' && "bg-amber-100 dark:bg-amber-900/20",
                      task.type === 'MEETING' && "bg-blue-100 dark:bg-blue-900/20",
                      task.type === 'REVIEW' && "bg-purple-100 dark:bg-purple-900/20",
                      task.type === 'REPORT' && "bg-green-100 dark:bg-green-900/20"
                    )}>
                      {task.type === 'ESCALATION' && <AlertCircle className="h-5 w-5 text-red-600" />}
                      {task.type === 'ASSIGNMENT' && <UserPlus className="h-5 w-5 text-amber-600" />}
                      {task.type === 'MEETING' && <CalendarIcon className="h-5 w-5 text-blue-600" />}
                      {task.type === 'REVIEW' && <BarChart3 className="h-5 w-5 text-purple-600" />}
                      {task.type === 'REPORT' && <Target className="h-5 w-5 text-green-600" />}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 dark:text-white">{task.title}</p>
                      <p className="text-sm text-gray-500">Due: {formatDate(task.dueDate)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={getPriorityColor(task.priority)} variant="outline">{task.priority}</Badge>
                      <Badge className={getStatusColor(task.status)}>{task.status}</Badge>
                      <Button size="sm">
                        <CheckCircle className="h-4 w-4 mr-1" /> Complete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Assign Lead Dialog */}
      <Dialog open={assignLeadOpen} onOpenChange={setAssignLeadOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Lead to Executive</DialogTitle>
            <DialogDescription>Distribute lead to team member</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select Lead</Label>
              <Select defaultValue={selectedLead?.id}>
                <SelectTrigger><SelectValue placeholder="Choose lead" /></SelectTrigger>
                <SelectContent>
                  {mockUnassignedLeads.map(lead => (
                    <SelectItem key={lead.id} value={lead.id}>
                      {lead.name} - {lead.project} ({lead.priority})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Assign To Executive</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Choose executive" /></SelectTrigger>
                <SelectContent>
                  {mockExecutives.map(exec => (
                    <SelectItem key={exec.id} value={exec.id}>
                      {exec.name} - {exec.leads} leads ({exec.conversionRate}% conv.)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Assignment Notes</Label>
              <Textarea placeholder="Special instructions for this lead..." rows={3} />
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select defaultValue="HIGH">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="HIGH">High</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="LOW">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignLeadOpen(false)}>Cancel</Button>
            <Button className="bg-teal-600 hover:bg-teal-700" onClick={() => setAssignLeadOpen(false)}>
              <Send className="h-4 w-4 mr-2" /> Assign Lead
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Schedule Meeting Dialog */}
      <Dialog open={scheduleMeetingOpen} onOpenChange={setScheduleMeetingOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule Meeting</DialogTitle>
            <DialogDescription>Create a new meeting</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Meeting Title</Label>
              <Input placeholder="Team review, Training, etc." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date</Label>
                <Input type="date" />
              </div>
              <div className="space-y-2">
                <Label>Time</Label>
                <Input type="time" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Attendees</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select team members" /></SelectTrigger>
                <SelectContent>
                  {mockExecutives.map(exec => (
                    <SelectItem key={exec.id} value={exec.id}>{exec.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Agenda</Label>
              <Textarea placeholder="Meeting agenda..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleMeetingOpen(false)}>Cancel</Button>
            <Button className="bg-teal-600 hover:bg-teal-700" onClick={() => setScheduleMeetingOpen(false)}>
              <CalendarIcon className="h-4 w-4 mr-2" /> Schedule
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
                  <p className="text-sm text-gray-500">{selectedExecutive.phone}</p>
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
              <div className="grid grid-cols-3 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Calls Today</p>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">{selectedExecutive.callsToday}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
                  <p className="text-xs text-gray-500">Site Visits</p>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">{selectedExecutive.siteVisits}</p>
                </div>
                <div className="p-3 bg-teal-50 dark:bg-teal-900/10 rounded-lg text-center">
                  <p className="text-xs text-teal-600">Conv. Rate</p>
                  <p className={cn("text-lg font-bold", getPerformanceColor(selectedExecutive.conversionRate))}>
                    {selectedExecutive.conversionRate}%
                  </p>
                </div>
              </div>
              <div className="p-4 bg-teal-50 dark:bg-teal-900/10 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-teal-600">Overall Performance</p>
                  <Badge className={getPerformanceBadge(selectedExecutive.performance)} variant="outline">
                    {selectedExecutive.performance.replace('_', ' ')}
                  </Badge>
                </div>
                <Progress value={(selectedExecutive.achieved / selectedExecutive.target) * 100} className="h-2" />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setExecutiveDetailOpen(false)}>Close</Button>
            <Button variant="outline">
              <MessageSquare className="h-4 w-4 mr-2" /> Message
            </Button>
            <Button className="bg-teal-600 hover:bg-teal-700">
              <BarChart3 className="h-4 w-4 mr-2" /> Full Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Notifications Dialog */}
      <Dialog open={notificationOpen} onOpenChange={setNotificationOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Notifications</DialogTitle>
            <DialogDescription>Workflow updates and escalations</DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-80">
            <div className="space-y-3">
              {mockNotifications.map((notif) => (
                <div key={notif.id} className={cn(
                  "p-3 rounded-lg border",
                  notif.type === 'MANAGER' && "border-purple-200 bg-purple-50 dark:bg-purple-900/10",
                  notif.type === 'ESCALATION' && "border-red-200 bg-red-50 dark:bg-red-900/10",
                  !notif.read && "ring-2 ring-offset-2"
                )}>
                  <div className="flex items-start gap-2">
                    <div className={cn(
                      "p-1 rounded",
                      notif.type === 'MANAGER' && "bg-purple-100",
                      notif.type === 'ESCALATION' && "bg-red-100"
                    )}>
                      {notif.type === 'MANAGER' ? (
                        <ArrowRight className="h-4 w-4 text-purple-600" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-red-600" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 dark:text-white text-sm">{notif.title}</p>
                      <p className="text-xs text-gray-600 mt-1">{notif.message}</p>
                      <p className="text-xs text-gray-400 mt-1">{notif.time}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNotificationOpen(false)}>Close</Button>
            <Button>Mark All Read</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default TeamLeaderPortal;
