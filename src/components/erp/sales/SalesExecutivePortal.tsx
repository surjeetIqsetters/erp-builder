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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Users, Phone, Mail, Calendar, Clock, Target, TrendingUp, Award,
  DollarSign, CheckCircle, AlertCircle, Plus, Search, Filter,
  PhoneCall, MessageSquare, MapPin, Building2, ChevronRight, Send,
  FileText, Eye, Edit, Bell, UserCheck, Timer, BarChart3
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

// Mock executive data
const mockExecutive = {
  id: 'SE-001',
  name: 'Ravi Kumar',
  email: 'ravi.kumar@realestateserp.com',
  phone: '+91 98765 43210',
  target: 50000000,
  achieved: 32500000,
  leadsToday: 8,
  callsToday: 25,
  siteVisits: 3,
  conversions: 2,
};

// Mock leads
const mockLeads = [
  { id: 'LD-2024-0156', name: 'Amit Sharma', phone: '+91 98765 12345', project: 'Prestige Lakeside', budget: '1.5Cr-2Cr', status: 'HOT', stage: 'SITE_VISIT', priority: 'HIGH', nextFollowUp: '2024-03-16', source: 'Website' },
  { id: 'LD-2024-0157', name: 'Priya Verma', phone: '+91 87654 23456', project: 'Brigade Gateway', budget: '80L-1Cr', status: 'WARM', stage: 'FOLLOW_UP', priority: 'MEDIUM', nextFollowUp: '2024-03-17', source: 'Reference' },
  { id: 'LD-2024-0158', name: 'Rajesh Kumar', phone: '+91 76543 34567', project: 'Urban Heights', budget: '50L-75L', status: 'COLD', stage: 'NEW', priority: 'LOW', nextFollowUp: '2024-03-18', source: 'Social Media' },
  { id: 'LD-2024-0159', name: 'Sneha Patel', phone: '+91 65432 45678', project: 'Prestige Lakeside', budget: '1.2Cr-1.5Cr', status: 'HOT', stage: 'NEGOTIATION', priority: 'HIGH', nextFollowUp: '2024-03-16', source: 'Event' },
  { id: 'LD-2024-0160', name: 'Vikram Singh', phone: '+91 54321 56789', project: 'Brigade Gateway', budget: '1Cr-1.2Cr', status: 'WARM', stage: 'QUALIFIED', priority: 'MEDIUM', nextFollowUp: '2024-03-19', source: 'Walk-in' },
];

// Mock tasks
const mockTasks = [
  { id: 'TSK-001', title: 'Call Amit Sharma', type: 'CALL', dueDate: '2024-03-16', priority: 'HIGH', status: 'PENDING', lead: 'Amit Sharma' },
  { id: 'TSK-002', title: 'Site Visit - Priya Verma', type: 'SITE_VISIT', dueDate: '2024-03-17', priority: 'HIGH', status: 'SCHEDULED', lead: 'Priya Verma' },
  { id: 'TSK-003', title: 'Send quotation to Rajesh', type: 'EMAIL', dueDate: '2024-03-18', priority: 'MEDIUM', status: 'PENDING', lead: 'Rajesh Kumar' },
  { id: 'TSK-004', title: 'Follow up with Sneha', type: 'CALL', dueDate: '2024-03-16', priority: 'HIGH', status: 'PENDING', lead: 'Sneha Patel' },
];

// Mock site visits
const mockSiteVisits = [
  { id: 'SV-001', lead: 'Amit Sharma', project: 'Prestige Lakeside', date: '2024-03-16', time: '10:00 AM', status: 'SCHEDULED', confirmed: true },
  { id: 'SV-002', lead: 'Priya Verma', project: 'Brigade Gateway', date: '2024-03-17', time: '2:00 PM', status: 'SCHEDULED', confirmed: false },
  { id: 'SV-003', lead: 'Rajesh Kumar', project: 'Urban Heights', date: '2024-03-18', time: '11:30 AM', status: 'PENDING', confirmed: false },
];

// Mock follow-ups
const mockFollowUps = [
  { id: 'FU-001', lead: 'Sneha Patel', type: 'Call', scheduledFor: '2024-03-16 09:00', purpose: 'Discuss pricing', status: 'PENDING' },
  { id: 'FU-002', lead: 'Vikram Singh', type: 'Meeting', scheduledFor: '2024-03-17 14:00', purpose: 'Final negotiation', status: 'SCHEDULED' },
  { id: 'FU-003', lead: 'Priya Verma', type: 'Site Visit', scheduledFor: '2024-03-17 14:00', purpose: 'Property tour', status: 'SCHEDULED' },
];

export function SalesExecutivePortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [logCallOpen, setLogCallOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<typeof mockLeads[0] | null>(null);
  const [leadDetailOpen, setLeadDetailOpen] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'HOT': return 'bg-red-100 text-red-700 border-red-200';
      case 'WARM': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'COLD': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'CONVERTED': return 'bg-green-100 text-green-700 border-green-200';
      case 'PENDING': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'SCHEDULED': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'COMPLETED': return 'bg-green-100 text-green-700 border-green-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'text-red-600 bg-red-50';
      case 'MEDIUM': return 'text-amber-600 bg-amber-50';
      case 'LOW': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const targetAchievement = (mockExecutive.achieved / mockExecutive.target) * 100;

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <Card className="bg-gradient-to-r from-blue-600 to-blue-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  {mockExecutive.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{mockExecutive.name}</h2>
                <div className="flex items-center gap-2 text-blue-100 text-sm">
                  <span>Sales Executive</span>
                  <span>•</span>
                  <span>{mockExecutive.email}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-blue-100">Target Achievement</p>
                <p className="text-2xl font-bold">{targetAchievement.toFixed(1)}%</p>
              </div>
              <Progress value={targetAchievement} className="w-24 h-2 bg-white/20" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Target</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white">{formatCurrency(mockExecutive.target)}</p>
              </div>
              <Target className="h-5 w-5 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Achieved</p>
                <p className="text-lg font-bold text-green-600">{formatCurrency(mockExecutive.achieved)}</p>
              </div>
              <TrendingUp className="h-5 w-5 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Today's Leads</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockExecutive.leadsToday}</p>
              </div>
              <Users className="h-5 w-5 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Calls Today</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockExecutive.callsToday}</p>
              </div>
              <PhoneCall className="h-5 w-5 text-amber-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Site Visits</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockExecutive.siteVisits}</p>
              </div>
              <MapPin className="h-5 w-5 text-teal-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Conversions</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockExecutive.conversions}</p>
              </div>
              <Award className="h-5 w-5 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="leads">My Leads</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="site-visits">Site Visits</TabsTrigger>
          <TabsTrigger value="follow-ups">Follow-ups</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Today's Focus */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Today's Focus</CardTitle>
                <CardDescription>Priority tasks for today</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockTasks.filter(t => t.status === 'PENDING' || t.status === 'SCHEDULED').slice(0, 4).map((task) => (
                  <div key={task.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className={cn(
                      "p-2 rounded-lg",
                      task.type === 'CALL' && "bg-green-100 dark:bg-green-900/20",
                      task.type === 'SITE_VISIT' && "bg-purple-100 dark:bg-purple-900/20",
                      task.type === 'EMAIL' && "bg-blue-100 dark:bg-blue-900/20"
                    )}>
                      {task.type === 'CALL' && <Phone className="h-4 w-4 text-green-600" />}
                      {task.type === 'SITE_VISIT' && <MapPin className="h-4 w-4 text-purple-600" />}
                      {task.type === 'EMAIL' && <Mail className="h-4 w-4 text-blue-600" />}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 dark:text-white">{task.title}</p>
                      <p className="text-xs text-gray-500">Due: {formatDate(task.dueDate)}</p>
                    </div>
                    <Badge className={getPriorityColor(task.priority)}>{task.priority}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Hot Leads */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Hot Leads</CardTitle>
                  <CardDescription>Requires immediate attention</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('leads')}>
                  View All <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockLeads.filter(l => l.status === 'HOT').map((lead) => (
                  <div key={lead.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100 dark:border-red-900/30">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-red-100 text-red-700">{lead.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{lead.name}</p>
                        <p className="text-xs text-gray-500">{lead.project}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => setLogCallOpen(true)}>
                        <Phone className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => { setSelectedLead(lead); setLeadDetailOpen(true); }}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Upcoming Site Visits */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Upcoming Site Visits</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {mockSiteVisits.map((visit) => (
                    <div key={visit.id} className="flex items-center gap-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                        <MapPin className="h-5 w-5 text-purple-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 dark:text-white">{visit.lead}</p>
                        <p className="text-sm text-gray-500">{visit.project}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{formatDate(visit.date)}</p>
                        <p className="text-xs text-gray-500">{visit.time}</p>
                      </div>
                    </div>
                  ))}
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
                  <Button className="h-auto py-4 flex-col" onClick={() => setAddLeadOpen(true)}>
                    <Plus className="h-5 w-5 mb-1" />
                    <span className="text-sm">Add Lead</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col" onClick={() => setLogCallOpen(true)}>
                    <PhoneCall className="h-5 w-5 mb-1" />
                    <span className="text-sm">Log Call</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col">
                    <Calendar className="h-5 w-5 mb-1" />
                    <span className="text-sm">Schedule Visit</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col">
                    <FileText className="h-5 w-5 mb-1" />
                    <span className="text-sm">Add Note</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Leads Tab */}
        <TabsContent value="leads" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>My Leads</CardTitle>
              <Button onClick={() => setAddLeadOpen(true)}>
                <Plus className="h-4 w-4 mr-2" /> Add Lead
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Lead</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Budget</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Next Follow-up</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockLeads.map((lead) => (
                    <TableRow key={lead.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback>{lead.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{lead.name}</p>
                            <p className="text-xs text-gray-500">{lead.phone}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{lead.project}</TableCell>
                      <TableCell>{lead.budget}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(lead.status)}>{lead.status}</Badge>
                      </TableCell>
                      <TableCell className="text-gray-600">{lead.stage.replace('_', ' ')}</TableCell>
                      <TableCell>{formatDate(lead.nextFollowUp)}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => setLogCallOpen(true)}>
                            <Phone className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => { setSelectedLead(lead); setLeadDetailOpen(true); }}>
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tasks Tab */}
        <TabsContent value="tasks" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>My Tasks</CardTitle>
              <CardDescription>Manage your daily activities</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mockTasks.map((task) => (
                  <div key={task.id} className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className={cn(
                      "p-2 rounded-lg",
                      task.type === 'CALL' && "bg-green-100 dark:bg-green-900/20",
                      task.type === 'SITE_VISIT' && "bg-purple-100 dark:bg-purple-900/20",
                      task.type === 'EMAIL' && "bg-blue-100 dark:bg-blue-900/20"
                    )}>
                      {task.type === 'CALL' && <Phone className="h-5 w-5 text-green-600" />}
                      {task.type === 'SITE_VISIT' && <MapPin className="h-5 w-5 text-purple-600" />}
                      {task.type === 'EMAIL' && <Mail className="h-5 w-5 text-blue-600" />}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 dark:text-white">{task.title}</p>
                      <p className="text-sm text-gray-500">Lead: {task.lead}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={getPriorityColor(task.priority)}>{task.priority}</Badge>
                      <span className="text-sm text-gray-500">{formatDate(task.dueDate)}</span>
                      <Button size="sm">Complete</Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Site Visits Tab */}
        <TabsContent value="site-visits" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Site Visits</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Lead</TableHead>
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
                      <TableCell>{visit.project}</TableCell>
                      <TableCell>{formatDate(visit.date)}</TableCell>
                      <TableCell>{visit.time}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(visit.status)}>{visit.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline">Reschedule</Button>
                          <Button size="sm">Mark Complete</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Follow-ups Tab */}
        <TabsContent value="follow-ups" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Follow-ups</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Lead</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Scheduled For</TableHead>
                    <TableHead>Purpose</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockFollowUps.map((followUp) => (
                    <TableRow key={followUp.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{followUp.lead}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{followUp.type}</Badge>
                      </TableCell>
                      <TableCell>{followUp.scheduledFor}</TableCell>
                      <TableCell>{followUp.purpose}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(followUp.status)}>{followUp.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button size="sm">Start</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Lead Dialog */}
      <Dialog open={addLeadOpen} onOpenChange={setAddLeadOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Lead</DialogTitle>
            <DialogDescription>Create a new lead entry</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Full Name *</Label>
                <Input placeholder="Customer name" />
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
                <Label>Source</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select source" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WEBSITE">Website</SelectItem>
                    <SelectItem value="REFERENCE">Reference</SelectItem>
                    <SelectItem value="SOCIAL_MEDIA">Social Media</SelectItem>
                    <SelectItem value="WALK_IN">Walk-in</SelectItem>
                    <SelectItem value="EVENT">Event</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Project Interest</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="prestige">Prestige Lakeside</SelectItem>
                    <SelectItem value="brigade">Brigade Gateway</SelectItem>
                    <SelectItem value="urban">Urban Heights</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Budget Range</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select budget" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="50-75L">50L - 75L</SelectItem>
                    <SelectItem value="75L-1Cr">75L - 1Cr</SelectItem>
                    <SelectItem value="1-1.5Cr">1Cr - 1.5Cr</SelectItem>
                    <SelectItem value="1.5-2Cr">1.5Cr - 2Cr</SelectItem>
                    <SelectItem value="2Cr+">2Cr+</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea placeholder="Additional notes..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddLeadOpen(false)}>Cancel</Button>
            <Button onClick={() => setAddLeadOpen(false)}>
              <Plus className="h-4 w-4 mr-2" /> Add Lead
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Log Call Dialog */}
      <Dialog open={logCallOpen} onOpenChange={setLogCallOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Log Call</DialogTitle>
            <DialogDescription>Record call details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Lead</Label>
              <Input defaultValue={selectedLead?.name || ''} disabled />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Duration (mins)</Label>
                <Input type="number" placeholder="15" />
              </div>
              <div className="space-y-2">
                <Label>Call Outcome</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select outcome" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CONNECTED">Connected</SelectItem>
                    <SelectItem value="NO_ANSWER">No Answer</SelectItem>
                    <SelectItem value="BUSY">Busy</SelectItem>
                    <SelectItem value="VM">Voicemail</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea placeholder="Call summary..." rows={3} />
            </div>
            <div className="space-y-2">
              <Label>Next Follow-up</Label>
              <Input type="datetime-local" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLogCallOpen(false)}>Cancel</Button>
            <Button onClick={() => setLogCallOpen(false)}>
              <CheckCircle className="h-4 w-4 mr-2" /> Save Call
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Lead Detail Dialog */}
      <Dialog open={leadDetailOpen} onOpenChange={setLeadDetailOpen}>
        <DialogContent className="max-w-lg">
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
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Project</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedLead.project}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500">Budget</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedLead.budget}</p>
                </div>
              </div>
              <div className="flex gap-4">
                <Badge className={getStatusColor(selectedLead.status)}>{selectedLead.status}</Badge>
                <Badge variant="outline">{selectedLead.stage.replace('_', ' ')}</Badge>
                <Badge className={getPriorityColor(selectedLead.priority)}>{selectedLead.priority}</Badge>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setLeadDetailOpen(false)}>Close</Button>
            <Button onClick={() => setLogCallOpen(true)}>
              <PhoneCall className="h-4 w-4 mr-2" /> Log Call
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default SalesExecutivePortal;
