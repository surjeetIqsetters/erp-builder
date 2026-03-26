'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
  Phone, PhoneCall, Users, Calendar, CheckCircle, Clock, FileText, Headphones,
  Target, TrendingUp, UserCheck, ArrowRight, Send, Bell, AlertCircle,
  ChevronRight, Play, Pause, MessageSquare, Building2, X, Eye, Edit,
  Volume2, VolumeX, Mic, MicOff, PhoneOff, UserPlus, Loader2
} from 'lucide-react';
import { useLeads, useDashboardStats } from '@/hooks/use-erp-api';
import { LeadScoringWidget, NextActionsWidget } from '@/components/analytics';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Format date
const formatDate = (date: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

// Format time
const formatTime = (date: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

// Mock telecaller data
const mockTelecaller = {
  id: 'TC-001',
  name: 'Sneha Reddy',
  email: 'sneha.reddy@realestateserp.com',
  phone: '+91 98765 12345',
  callsToday: 42,
  callsTarget: 60,
  appointmentsSet: 8,
  qualifiedLeads: 12,
  connectRate: 68,
  avgCallDuration: '4:32',
};

// Mock workflow notifications from Sales Manager
const mockWorkflowNotifications = [
  { id: 'WF-001', type: 'LEAD_ASSIGNMENT', title: 'New Leads Assigned', message: '5 new leads assigned from Sales Manager Rajesh Kumar', priority: 'HIGH', time: '10 mins ago', read: false },
  { id: 'WF-002', type: 'TARGET_UPDATE', title: 'Daily Target Updated', message: 'Call target increased to 70 calls for today due to new campaign', priority: 'MEDIUM', time: '1 hour ago', read: false },
  { id: 'WF-003', type: 'PRIORITY_LEAD', title: 'Priority Lead Alert', message: 'Lead Amit Sharma marked as priority - immediate follow-up required', priority: 'HIGH', time: '2 hours ago', read: true },
  { id: 'WF-004', type: 'FEEDBACK', title: 'Manager Feedback', message: 'Great job on qualifying leads yesterday! Keep up the momentum.', priority: 'LOW', time: '3 hours ago', read: true },
];

// Mock call queue
const mockCallQueue = [
  { id: 'LD-2024-0201', name: 'Ramesh Gupta', phone: '+91 99887 76655', project: 'Prestige Lakeside', priority: 'HIGH', source: 'Website', lastContact: null, notes: 'Requested callback for 2BHK' },
  { id: 'LD-2024-0202', name: 'Anita Desai', phone: '+91 88776 65544', project: 'Brigade Gateway', priority: 'HIGH', source: 'Reference', lastContact: '2024-03-14', notes: 'Interested in 3BHK' },
  { id: 'LD-2024-0203', name: 'Vikash Singh', phone: '+91 77665 54433', project: 'Urban Heights', priority: 'MEDIUM', source: 'Social Media', lastContact: null, notes: 'Budget inquiry' },
  { id: 'LD-2024-0204', name: 'Priya Nair', phone: '+91 66554 43322', project: 'Prestige Lakeside', priority: 'MEDIUM', source: 'Event', lastContact: '2024-03-13', notes: 'Visited stall at property expo' },
  { id: 'LD-2024-0205', name: 'Karthik Menon', phone: '+91 55443 32211', project: 'Brigade Gateway', priority: 'LOW', source: 'Walk-in', lastContact: '2024-03-12', notes: 'Looking for investment property' },
  { id: 'LD-2024-0206', name: 'Deepa Sharma', phone: '+91 44332 21100', project: 'Urban Heights', priority: 'HIGH', source: 'Website', lastContact: null, notes: 'Immediate requirement' },
];

// Mock my leads
const mockMyLeads = [
  { id: 'LD-2024-0191', name: 'Suresh Patel', phone: '+91 98765 43210', project: 'Prestige Lakeside', status: 'QUALIFIED', stage: 'HANDED_OVER', priority: 'HIGH', lastCall: '2024-03-15', callOutcome: 'CONNECTED', notes: 'Ready for site visit' },
  { id: 'LD-2024-0192', name: 'Meera Iyer', phone: '+91 87654 32109', project: 'Brigade Gateway', status: 'QUALIFIED', stage: 'APPOINTMENT_SET', priority: 'HIGH', lastCall: '2024-03-15', callOutcome: 'CONNECTED', notes: 'Appointment confirmed for 18th' },
  { id: 'LD-2024-0193', name: 'Rahul Verma', phone: '+91 76543 21098', project: 'Urban Heights', status: 'FOLLOW_UP', stage: 'IN_PROGRESS', priority: 'MEDIUM', lastCall: '2024-03-14', callOutcome: 'CALLBACK', notes: 'Call back after 2 PM' },
  { id: 'LD-2024-0194', name: 'Kavitha Rao', phone: '+91 65432 10987', project: 'Prestige Lakeside', status: 'NOT_INTERESTED', stage: 'CLOSED', priority: 'LOW', lastCall: '2024-03-14', callOutcome: 'NOT_INTERESTED', notes: 'Budget not matching' },
  { id: 'LD-2024-0195', name: 'Arun Kumar', phone: '+91 54321 09876', project: 'Brigade Gateway', status: 'NEW', stage: 'NEW', priority: 'MEDIUM', lastCall: null, callOutcome: null, notes: 'Fresh lead from website' },
];

// Mock appointments
const mockAppointments = [
  { id: 'APT-001', lead: 'Suresh Patel', phone: '+91 98765 43210', project: 'Prestige Lakeside', date: '2024-03-18', time: '10:00 AM', salesExecutive: 'Ravi Kumar', status: 'CONFIRMED', notes: '2BHK site visit' },
  { id: 'APT-002', lead: 'Meera Iyer', phone: '+91 87654 32109', project: 'Brigade Gateway', date: '2024-03-18', time: '2:00 PM', salesExecutive: 'Priya Sharma', status: 'CONFIRMED', notes: '3BHK demonstration' },
  { id: 'APT-003', lead: 'Rahul Verma', phone: '+91 76543 21098', project: 'Urban Heights', date: '2024-03-19', time: '11:30 AM', salesExecutive: 'Pending Assignment', status: 'PENDING', notes: 'Initial site visit' },
  { id: 'APT-004', lead: 'Kavitha Rao', phone: '+91 65432 10987', project: 'Prestige Lakeside', date: '2024-03-16', time: '4:00 PM', salesExecutive: 'Ravi Kumar', status: 'COMPLETED', notes: 'Completed - not interested' },
];

// Mock sales executives for assignment
const mockSalesExecutives = [
  { id: 'SE-001', name: 'Ravi Kumar', available: true, specialization: 'Prestige Lakeside' },
  { id: 'SE-002', name: 'Priya Sharma', available: true, specialization: 'Brigade Gateway' },
  { id: 'SE-003', name: 'Amit Singh', available: false, specialization: 'Urban Heights' },
  { id: 'SE-004', name: 'Neha Gupta', available: true, specialization: 'All Projects' },
];

// Mock call scripts
const mockCallScripts = [
  {
    id: 'SCR-001',
    title: 'Initial Contact Script',
    category: 'NEW_LEAD',
    script: `Hello, am I speaking with [Customer Name]?

This is [Your Name] calling from RealEstate ERP. We received your inquiry about [Project Name].

I wanted to:
1. Confirm your interest in the property
2. Understand your requirements better
3. Share relevant information about the project

May I ask a few quick questions?

- What type of property are you looking for? (1BHK/2BHK/3BHK/Villa)
- What is your preferred budget range?
- When are you planning to make the purchase?
- Is this for self-use or investment?

Based on your requirements, I can arrange a site visit for you. Would [suggest date/time] work for you?

Thank you for your time. I'll send you the project details on WhatsApp. Have a great day!`
  },
  {
    id: 'SCR-002',
    title: 'Follow-up Call Script',
    category: 'FOLLOW_UP',
    script: `Hello [Customer Name], this is [Your Name] from RealEstate ERP.

I'm calling to follow up on our previous conversation about [Project Name].

I wanted to check if you've had a chance to review the project details I shared.

[If yes] Do you have any questions about the project?

[If no] Would you like me to share more details about the amenities and pricing?

I can also arrange a site visit this weekend if you're interested. We have some exclusive offers available this month.

What would work best for you?`
  },
  {
    id: 'SCR-003',
    title: 'Appointment Confirmation Script',
    category: 'APPOINTMENT',
    script: `Hello [Customer Name], this is [Your Name] from RealEstate ERP.

I'm calling to confirm your site visit appointment:
- Project: [Project Name]
- Date: [Date]
- Time: [Time]

Our Sales Executive [SE Name] will be meeting you at the site.

Could you please confirm your availability?

[Address and landmark details]

Is there anything specific you'd like to know before the visit?

Thank you for choosing us. Looking forward to meeting you!`
  },
  {
    id: 'SCR-004',
    title: 'Objection Handling Script',
    category: 'OBJECTIONS',
    script: `Common objections and responses:

1. "Price is too high"
   → "I understand budget is important. Let me share about our flexible payment plans and current offers. We also have properties at different price points. May I know your comfortable budget range?"

2. "Not interested right now"
   → "I completely understand. May I ask when would be a better time to connect? I can add you to our priority list for future launches."

3. "Already looking at other options"
   → "That's great you're actively exploring! I'd love to share what makes our project unique. Would a quick comparison help you make a better decision?"

4. "Need to discuss with family"
   → "Absolutely, family involvement is important. Shall I send detailed brochures that you can share with them? I can also arrange a family site visit."`
  },
];

// Mock today's call log
const mockTodayCallLog = [
  { id: 'CL-001', time: '09:15 AM', lead: 'Ramesh Gupta', duration: '5:23', outcome: 'CONNECTED', notes: 'Interested in 2BHK, scheduled callback' },
  { id: 'CL-002', time: '09:28 AM', lead: 'Anita Desai', duration: '8:45', outcome: 'CONNECTED', notes: 'Qualified - appointment set for 18th' },
  { id: 'CL-003', time: '09:42 AM', lead: 'Vikash Singh', duration: '0:00', outcome: 'NO_ANSWER', notes: 'Will retry in afternoon' },
  { id: 'CL-004', time: '10:05 AM', lead: 'Priya Nair', duration: '3:12', outcome: 'CALLBACK', notes: 'Asked to call after 2 PM' },
  { id: 'CL-005', time: '10:22 AM', lead: 'Karthik Menon', duration: '6:34', outcome: 'CONNECTED', notes: 'Looking for investment, shared details' },
];

export function TelecallerPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [callDialogOpen, setCallDialogOpen] = useState(false);
  const [qualificationDialogOpen, setQualificationDialogOpen] = useState(false);
  const [appointmentDialogOpen, setAppointmentDialogOpen] = useState(false);
  const [scriptDialogOpen, setScriptDialogOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<typeof mockCallQueue[0] | null>(null);
  const [selectedScript, setSelectedScript] = useState<typeof mockCallScripts[0] | null>(null);
  const [isCallActive, setIsCallActive] = useState(false);
  const [callTimer, setCallTimer] = useState(0);
  const [notificationsPanel, setNotificationsPanel] = useState(false);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from APIs
  const { data: leadsData, isLoading: leadsLoading } = useLeads({ limit: 50 });
  const { data: dashboardStats, isLoading: statsLoading } = useDashboardStats();

  const isLoading = leadsLoading || statsLoading;

  // Enable real data when APIs have loaded
  React.useEffect(() => {
    if (leadsData || dashboardStats) {
      setUseRealData(true);
    }
  }, [leadsData, dashboardStats]);

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'QUALIFIED': return 'bg-green-100 text-green-700 border-green-200';
      case 'NEW': return 'bg-cyan-100 text-cyan-700 border-cyan-200';
      case 'FOLLOW_UP': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'NOT_INTERESTED': return 'bg-gray-100 text-gray-700 border-gray-200';
      case 'CONFIRMED': return 'bg-green-100 text-green-700 border-green-200';
      case 'PENDING': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'COMPLETED': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'HANDED_OVER': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'APPOINTMENT_SET': return 'bg-teal-100 text-teal-700 border-teal-200';
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'CLOSED': return 'bg-gray-100 text-gray-700 border-gray-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'bg-red-100 text-red-700 border-red-200';
      case 'MEDIUM': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'LOW': return 'bg-green-100 text-green-700 border-green-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getOutcomeColor = (outcome: string) => {
    switch (outcome) {
      case 'CONNECTED': return 'bg-green-100 text-green-700';
      case 'NO_ANSWER': return 'bg-gray-100 text-gray-700';
      case 'BUSY': return 'bg-amber-100 text-amber-700';
      case 'CALLBACK': return 'bg-blue-100 text-blue-700';
      case 'NOT_INTERESTED': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'LEAD_ASSIGNMENT': return <Users className="h-4 w-4 text-cyan-600" />;
      case 'TARGET_UPDATE': return <Target className="h-4 w-4 text-amber-600" />;
      case 'PRIORITY_LEAD': return <AlertCircle className="h-4 w-4 text-red-600" />;
      case 'FEEDBACK': return <MessageSquare className="h-4 w-4 text-green-600" />;
      default: return <Bell className="h-4 w-4 text-gray-600" />;
    }
  };

  // Compute telecaller stats from API data
  const computedTelecaller = useMemo(() => {
    if (!useRealData || !leadsData?.leads) {
      return mockTelecaller;
    }
    const leads = leadsData.leads;
    const qualifiedCount = leads.filter((l: any) => l.status === 'QUALIFIED').length;
    const appointmentsCount = leads.filter((l: any) => l.status === 'SITE_VISIT_SCHEDULED').length;
    const connectRate = leads.length > 0 ? Math.round((qualifiedCount / leads.length) * 100) : 0;
    
    return {
      ...mockTelecaller,
      callsToday: leads.length,
      qualifiedLeads: qualifiedCount,
      appointmentsSet: appointmentsCount,
      connectRate: connectRate,
    };
  }, [leadsData, useRealData]);

  // Compute call queue from real leads
  const computedCallQueue = useMemo(() => {
    if (!useRealData || !leadsData?.leads) {
      return mockCallQueue;
    }
    return leadsData.leads.slice(0, 10).map((lead: any) => ({
      id: lead.id,
      name: lead.name,
      phone: lead.phone || lead.email,
      project: lead.projectName || 'Unknown',
      status: lead.status,
      priority: lead.priority || 'MEDIUM',
      lastCallAt: lead.lastActivityAt,
      notes: lead.notes || '',
    }));
  }, [leadsData, useRealData]);

  const callProgress = (computedTelecaller.callsToday / computedTelecaller.callsTarget) * 100;

  const handleStartCall = (lead: typeof mockCallQueue[0]) => {
    setSelectedLead(lead);
    setIsCallActive(true);
    setCallDialogOpen(true);
  };

  const handleEndCall = () => {
    setIsCallActive(false);
    setCallDialogOpen(false);
    setQualificationDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header with Cyan Gradient */}
      <Card className="bg-gradient-to-r from-cyan-600 to-cyan-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  {computedTelecaller.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{computedTelecaller.name}</h2>
                <div className="flex items-center gap-2 text-cyan-100 text-sm">
                  <span>Telecaller / BDE</span>
                  <span>•</span>
                  <span>{computedTelecaller.email}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              {/* Daily Call Target Progress */}
              <div className="text-right">
                <p className="text-sm text-cyan-100">Daily Call Target</p>
                <p className="text-2xl font-bold">{computedTelecaller.callsToday}/{computedTelecaller.callsTarget}</p>
                <Progress value={callProgress} className="w-32 h-2 bg-white/20 mt-1" />
              </div>
              {/* Notifications */}
              <div className="relative">
                <Button 
                  variant="ghost" 
                  className="text-white hover:bg-white/10 relative"
                  onClick={() => setNotificationsPanel(!notificationsPanel)}
                >
                  <Bell className="h-5 w-5" />
                  {mockWorkflowNotifications.filter(n => !n.read).length > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 rounded-full text-xs flex items-center justify-center">
                      {mockWorkflowNotifications.filter(n => !n.read).length}
                    </span>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notifications Panel */}
      {notificationsPanel && (
        <Card className="border-cyan-200 bg-cyan-50 dark:bg-cyan-900/10">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg text-cyan-800 dark:text-cyan-200">Workflow Notifications</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setNotificationsPanel(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <CardDescription>Updates from Sales Manager</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="max-h-64">
              <div className="space-y-3">
                {mockWorkflowNotifications.map((notification) => (
                  <div 
                    key={notification.id} 
                    className={cn(
                      "flex items-start gap-3 p-3 rounded-lg border",
                      notification.read ? "bg-white dark:bg-gray-800" : "bg-cyan-100 dark:bg-cyan-900/30 border-cyan-200"
                    )}
                  >
                    <div className="p-2 bg-white dark:bg-gray-700 rounded-lg">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-gray-900 dark:text-white">{notification.title}</p>
                        <Badge className={getPriorityColor(notification.priority)}>{notification.priority}</Badge>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{notification.message}</p>
                      <p className="text-xs text-gray-400 mt-1">{notification.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Calls Today</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{computedTelecaller.callsToday}</p>
                <p className="text-xs text-gray-400">Target: {computedTelecaller.callsTarget}</p>
              </div>
              <div className="p-3 bg-cyan-100 dark:bg-cyan-900/20 rounded-lg">
                <PhoneCall className="h-6 w-6 text-cyan-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Appointments Set</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{computedTelecaller.appointmentsSet}</p>
                <p className="text-xs text-green-600">This session</p>
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg">
                <Calendar className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Qualified Leads</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{computedTelecaller.qualifiedLeads}</p>
                <p className="text-xs text-purple-600">Passed to SE</p>
              </div>
              <div className="p-3 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                <UserCheck className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Connect Rate</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{computedTelecaller.connectRate}%</p>
                <Progress value={computedTelecaller.connectRate} className="w-16 h-1.5 mt-1" />
              </div>
              <div className="p-3 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
                <TrendingUp className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="call-queue">Call Queue</TabsTrigger>
          <TabsTrigger value="my-leads">My Leads</TabsTrigger>
          <TabsTrigger value="appointments">Appointments</TabsTrigger>
          <TabsTrigger value="scripts">Scripts</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          {/* Analytics Widgets */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <LeadScoringWidget limit={5} />
            <NextActionsWidget limit={4} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily Call Target */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Target className="h-5 w-5 text-cyan-600" />
                  Daily Call Target Progress
                </CardTitle>
                <CardDescription>Track your daily calling goals</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-bold text-gray-900 dark:text-white">{computedTelecaller.callsToday}</span>
                  <span className="text-gray-500">of {computedTelecaller.callsTarget} calls</span>
                </div>
                <Progress value={callProgress} className="h-3" />
                <div className="grid grid-cols-3 gap-4 pt-2">
                  <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <p className="text-lg font-bold text-green-600">{computedTelecaller.qualifiedLeads}</p>
                    <p className="text-xs text-gray-500">Connected</p>
                  </div>
                  <div className="text-center p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                    <p className="text-lg font-bold text-amber-600">{Math.floor(computedTelecaller.callsToday * 0.15)}</p>
                    <p className="text-xs text-gray-500">No Answer</p>
                  </div>
                  <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <p className="text-lg font-bold text-blue-600">{computedTelecaller.appointmentsSet}</p>
                    <p className="text-xs text-gray-500">Appointments</p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 text-sm text-gray-500">
                  <span>Leads processed today</span>
                  <span>{Math.max(0, computedTelecaller.callsTarget - computedTelecaller.callsToday)} calls remaining</span>
                </div>
              </CardContent>
            </Card>

            {/* Priority Call Queue */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Phone className="h-5 w-5 text-cyan-600" />
                    Priority Call Queue
                  </CardTitle>
                  <CardDescription>High priority leads to call</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('call-queue')}>
                  View All <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {computedCallQueue.filter((l: any) => l.priority === 'HIGH').slice(0, 4).map((lead: any) => (
                    <div key={lead.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100 dark:border-red-900/30">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9 bg-red-100">
                          <AvatarFallback className="text-red-700">{lead.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{lead.name}</p>
                          <p className="text-xs text-gray-500">{lead.project} • {lead.phone}</p>
                        </div>
                      </div>
                      <Button size="sm" onClick={() => handleStartCall(lead)}>
                        <Phone className="h-4 w-4 mr-1" /> Call
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Today's Call Log */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Clock className="h-5 w-5 text-cyan-600" />
                  Today's Call Log
                </CardTitle>
                <CardDescription>Recent call activity</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="max-h-64">
                  <div className="space-y-2">
                    {computedCallQueue.slice(0, 5).map((lead: any, idx: number) => (
                      <div key={lead.id} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="text-xs text-gray-500 w-16">#{idx + 1}</div>
                          <div>
                            <p className="font-medium text-sm text-gray-900 dark:text-white">{lead.name}</p>
                            <p className="text-xs text-gray-500">{lead.project}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getPriorityColor(lead.priority)} variant="outline">
                            {lead.priority}
                          </Badge>
                        </div>
                      </div>
                    ))}
                    {computedCallQueue.length === 0 && (
                      <p className="text-center text-gray-500 py-4">No recent activity</p>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  <Button className="h-auto py-4 flex-col bg-cyan-600 hover:bg-cyan-700" onClick={() => setActiveTab('call-queue')}>
                    <PhoneCall className="h-5 w-5 mb-1" />
                    <span className="text-sm">Start Calling</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col" onClick={() => setAppointmentDialogOpen(true)}>
                    <Calendar className="h-5 w-5 mb-1" />
                    <span className="text-sm">Set Appointment</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col" onClick={() => setActiveTab('scripts')}>
                    <FileText className="h-5 w-5 mb-1" />
                    <span className="text-sm">View Scripts</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col" onClick={() => setActiveTab('my-leads')}>
                    <Users className="h-5 w-5 mb-1" />
                    <span className="text-sm">My Leads</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Call Queue Tab */}
        <TabsContent value="call-queue" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Call Queue</CardTitle>
                <CardDescription>Leads waiting to be contacted</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Filter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priority</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="LOW">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Lead</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Project Interest</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Last Contact</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {computedCallQueue.map((lead: any) => (
                    <TableRow key={lead.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-cyan-100 text-cyan-700">{lead.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{lead.name}</p>
                            <p className="text-xs text-gray-500">{lead.notes}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-sm">{lead.phone}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-gray-400" />
                          {lead.project}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getPriorityColor(lead.priority)}>{lead.priority}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{lead.source}</Badge>
                      </TableCell>
                      <TableCell>
                        {lead.lastContact ? formatDate(lead.lastContact) : <span className="text-gray-400">Never</span>}
                      </TableCell>
                      <TableCell>
                        <Button size="sm" onClick={() => handleStartCall(lead)}>
                          <Phone className="h-4 w-4 mr-1" /> Call
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* My Leads Tab */}
        <TabsContent value="my-leads" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>My Leads</CardTitle>
              <CardDescription>Leads you are currently handling</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Lead</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Last Call</TableHead>
                    <TableHead>Outcome</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {computedCallQueue.map((lead: any) => (
                    <TableRow key={lead.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-cyan-100 text-cyan-700">{lead.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{lead.name}</p>
                            <p className="text-xs text-gray-500">{lead.phone}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{lead.project}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(lead.status || 'NEW')}>{(lead.status || 'NEW').replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{"New".replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>
                        {lead.lastCallAt ? formatDate(lead.lastCallAt) : <span className="text-gray-400">-</span>}
                      </TableCell>
                      <TableCell>
                        <Badge className={getPriorityColor(lead.priority)} variant="outline">
                          {lead.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => { setSelectedLead(lead); setCallDialogOpen(true); }}>
                            <Phone className="h-4 w-4" />
                          </Button>
                          {(lead.status === 'QUALIFIED' || lead.priority === 'HIGH') && (
                            <Button variant="ghost" size="sm" onClick={() => setAppointmentDialogOpen(true)}>
                              <Calendar className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Appointments Tab */}
        <TabsContent value="appointments" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Appointments</CardTitle>
                <CardDescription>Site visits scheduled with Sales Executives</CardDescription>
              </div>
              <Button onClick={() => setAppointmentDialogOpen(true)}>
                <Calendar className="h-4 w-4 mr-2" /> Schedule Appointment
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Lead</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Sales Executive</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {computedCallQueue.filter((l: any) => l.status === 'QUALIFIED' || l.priority === 'HIGH').slice(0, 5).map((lead: any) => (
                    <TableRow key={lead.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{lead.name}</p>
                          <p className="text-xs text-gray-500">{lead.phone}</p>
                        </div>
                      </TableCell>
                      <TableCell>{lead.project}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">Pending</p>
                          <p className="text-xs text-gray-500">Schedule visit</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">Unassigned</Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className="bg-amber-100 text-amber-700">PENDING</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => setAppointmentDialogOpen(true)}>Schedule</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {computedCallQueue.filter((l: any) => l.status === 'QUALIFIED' || l.priority === 'HIGH').length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                        No pending appointments. Qualify leads to schedule site visits.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Scripts Tab */}
        <TabsContent value="scripts" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Headphones className="h-5 w-5 text-cyan-600" />
                Call Scripts
              </CardTitle>
              <CardDescription>Reference scripts for different call scenarios</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {mockCallScripts.map((script) => (
                  <Card key={script.id} className="border hover:border-cyan-300 transition-colors">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">{script.title}</CardTitle>
                        <Badge variant="outline">{script.category.replace('_', ' ')}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-2">
                      <p className="text-sm text-gray-500 line-clamp-3">
                        {script.script.substring(0, 150)}...
                      </p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="mt-3 w-full"
                        onClick={() => { setSelectedScript(script); setScriptDialogOpen(true); }}
                      >
                        <Eye className="h-4 w-4 mr-2" /> View Full Script
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Call Dialog */}
      <Dialog open={callDialogOpen} onOpenChange={setCallDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Phone className="h-5 w-5 text-cyan-600" />
              {isCallActive ? 'Active Call' : 'Start Call'}
            </DialogTitle>
            <DialogDescription>
              {selectedLead?.name} • {selectedLead?.phone}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
              <Avatar className="h-16 w-16 mx-auto mb-3">
                <AvatarFallback className="bg-cyan-100 text-cyan-700 text-xl">
                  {selectedLead?.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <p className="font-medium text-lg">{selectedLead?.name}</p>
              <p className="text-sm text-gray-500">{selectedLead?.project}</p>
              <p className="text-xs text-gray-400 mt-1">{selectedLead?.notes}</p>
            </div>
            {isCallActive ? (
              <div className="flex flex-col items-center gap-4">
                <div className="text-3xl font-mono text-cyan-600">
                  {Math.floor(callTimer / 60)}:{(callTimer % 60).toString().padStart(2, '0')}
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="icon">
                    <Mic className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="icon">
                    <Volume2 className="h-4 w-4" />
                  </Button>
                  <Button 
                    className="bg-red-600 hover:bg-red-700"
                    onClick={handleEndCall}
                  >
                    <PhoneOff className="h-4 w-4 mr-2" /> End Call
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex justify-center">
                <Button 
                  className="bg-green-600 hover:bg-green-700"
                  onClick={() => setIsCallActive(true)}
                >
                  <Phone className="h-4 w-4 mr-2" /> Start Call
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Lead Qualification Dialog */}
      <Dialog open={qualificationDialogOpen} onOpenChange={setQualificationDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Lead Qualification</DialogTitle>
            <DialogDescription>Update lead status after call with {selectedLead?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Call Outcome *</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select outcome" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CONNECTED">Connected</SelectItem>
                    <SelectItem value="NO_ANSWER">No Answer</SelectItem>
                    <SelectItem value="BUSY">Busy</SelectItem>
                    <SelectItem value="CALLBACK">Callback Requested</SelectItem>
                    <SelectItem value="NOT_INTERESTED">Not Interested</SelectItem>
                    <SelectItem value="WRONG_NUMBER">Wrong Number</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Call Duration</Label>
                <Input placeholder="e.g., 5:30" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Lead Status</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="QUALIFIED">Qualified</SelectItem>
                    <SelectItem value="FOLLOW_UP">Follow Up</SelectItem>
                    <SelectItem value="NOT_INTERESTED">Not Interested</SelectItem>
                    <SelectItem value="NEW">New</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select defaultValue={selectedLead?.priority}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="LOW">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Budget Range</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select budget" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="50-75L">50L - 75L</SelectItem>
                  <SelectItem value="75L-1Cr">75L - 1Cr</SelectItem>
                  <SelectItem value="1-1.5Cr">1Cr - 1.5Cr</SelectItem>
                  <SelectItem value="1.5-2Cr">1.5Cr - 2Cr</SelectItem>
                  <SelectItem value="2Cr+">2Cr+</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Call Notes *</Label>
              <Textarea placeholder="Summary of conversation, requirements, objections..." rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Next Follow-up</Label>
                <Input type="datetime-local" />
              </div>
              <div className="space-y-2">
                <Label>Interested In</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Property type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1BHK">1 BHK</SelectItem>
                    <SelectItem value="2BHK">2 BHK</SelectItem>
                    <SelectItem value="3BHK">3 BHK</SelectItem>
                    <SelectItem value="VILLA">Villa</SelectItem>
                    <SelectItem value="PLOT">Plot</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 bg-cyan-50 dark:bg-cyan-900/20 rounded-lg">
              <CheckCircle className="h-4 w-4 text-cyan-600" />
              <span className="text-sm text-cyan-700 dark:text-cyan-300">
                Qualified leads will be passed to Sales Executive for site visit
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQualificationDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => { setQualificationDialogOpen(false); }}>
              <CheckCircle className="h-4 w-4 mr-2" /> Save & Qualify
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Appointment Scheduling Dialog */}
      <Dialog open={appointmentDialogOpen} onOpenChange={setAppointmentDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Schedule Appointment</DialogTitle>
            <DialogDescription>Book site visit with Sales Executive assignment</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Select Lead *</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose lead" />
                  </SelectTrigger>
                  <SelectContent>
                    {computedCallQueue.filter((l: any) => l.priority === 'HIGH').map((lead: any) => (
                      <SelectItem key={lead.id} value={lead.id}>
                        {lead.name} - {lead.project}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Project</Label>
                <Input disabled placeholder="Auto-filled from lead" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Appointment Date *</Label>
                <Input type="date" />
              </div>
              <div className="space-y-2">
                <Label>Time *</Label>
                <Input type="time" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Assign Sales Executive *</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select executive" />
                </SelectTrigger>
                <SelectContent>
                  {mockSalesExecutives.map((se) => (
                    <SelectItem key={se.id} value={se.id} disabled={!se.available}>
                      <div className="flex items-center gap-2">
                        {se.name}
                        {!se.available && <Badge variant="outline" className="text-xs">Busy</Badge>}
                        <span className="text-xs text-gray-400">({se.specialization})</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Appointment Notes</Label>
              <Textarea placeholder="Site visit details, customer preferences..." rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <UserPlus className="h-4 w-4 text-green-600" />
                <span className="text-sm text-green-700">SE will be notified</span>
              </div>
              <div className="flex items-center gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <Send className="h-4 w-4 text-blue-600" />
                <span className="text-sm text-blue-700">SMS to customer</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAppointmentDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setAppointmentDialogOpen(false)}>
              <Calendar className="h-4 w-4 mr-2" /> Schedule Appointment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Script View Dialog */}
      <Dialog open={scriptDialogOpen} onOpenChange={setScriptDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>{selectedScript?.title}</DialogTitle>
            <DialogDescription>
              <Badge variant="outline">{selectedScript?.category.replace('_', ' ')}</Badge>
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[50vh]">
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <pre className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300 font-sans">
                {selectedScript?.script}
              </pre>
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScriptDialogOpen(false)}>Close</Button>
            <Button onClick={() => { setScriptDialogOpen(false); setActiveTab('call-queue'); }}>
              <Phone className="h-4 w-4 mr-2" /> Use This Script
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default TelecallerPortal;
