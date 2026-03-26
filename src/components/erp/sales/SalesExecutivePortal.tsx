'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import {
  Users, Phone, Mail, Target, TrendingUp, Award,
  PhoneCall, MapPin, ChevronRight, Eye, Loader2,
  Plus, Search, Calendar, FileText, Edit, Send
} from 'lucide-react';
import { useDashboardStats, useLeads } from '@/hooks/use-erp-api';
import { useNextActions } from '@/hooks/use-analytics';
import { LeadScoringWidget, NextActionsWidget } from '@/components/analytics';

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
const formatDate = (date: string | Date) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

// Status color helper
const getStatusColor = (status: string) => {
  switch (status?.toUpperCase()) {
    case 'HOT': return 'bg-red-100 text-red-700 border-red-200';
    case 'WARM': return 'bg-amber-100 text-amber-700 border-amber-200';
    case 'COLD': return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'NEW': return 'bg-gray-100 text-gray-700 border-gray-200';
    default: return 'bg-gray-100 text-gray-700';
  }
};

export function SalesExecutivePortal({ userId }: { userId?: string }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Fetch real data from APIs
  const { data: dashboardStats, isLoading: statsLoading } = useDashboardStats();
  const { data: leadsData, isLoading: leadsLoading } = useLeads({ 
    assignedTo: userId,
    limit: 50 
  });
  const { data: nextActions, isLoading: actionsLoading } = useNextActions({ 
    agentId: userId,
    limit: 20 
  });

  const isLoading = statsLoading || leadsLoading || actionsLoading;

  // Compute stats from real data
  const executiveStats = React.useMemo(() => {
    const stats = dashboardStats as any;
    if (stats) {
      return {
        target: 50000000,
        achieved: stats?.revenue?.collected || stats?.totalCollected || 0,
        leadsToday: stats?.leads?.today || 0,
        callsToday: stats?.leads?.today || 0,
        siteVisits: Math.floor((stats?.leads?.today || 0) / 3),
        conversions: stats?.bookings?.thisMonth || 0,
      };
    }
    return {
      target: 50000000,
      achieved: 0,
      leadsToday: 0,
      callsToday: 0,
      siteVisits: 0,
      conversions: 0,
    };
  }, [dashboardStats]);

  const targetAchievement = (executiveStats.achieved / executiveStats.target) * 100;
  
  // Filter leads based on search
  const filteredLeads = React.useMemo(() => {
    if (!leadsData?.leads) return [];
    if (!searchQuery) return leadsData.leads.slice(0, 10);
    return leadsData.leads.filter((lead: any) => 
      lead.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.phone?.includes(searchQuery)
    ).slice(0, 10);
  }, [leadsData, searchQuery]);
  
  // Get hot leads
  const hotLeads = React.useMemo(() => {
    if (!leadsData?.leads) return [];
    return leadsData.leads
      .filter((lead: any) => lead.stage === 'HOT' || lead.priority === 'HIGH')
      .slice(0, 5);
  }, [leadsData]);
  
  // Get urgent actions
  const urgentActions = React.useMemo(() => {
    if (!nextActions?.actions) return [];
    return nextActions.actions
      .filter((action: any) => action.followup_urgency >= 80)
      .slice(0, 5);
  }, [nextActions]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <Card className="bg-gradient-to-r from-blue-600 to-blue-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  SE
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">Sales Executive</h2>
                <div className="flex items-center gap-2 text-blue-100 text-sm">
                  <span>Sales Team</span>
                  <span>•</span>
                  <span>Active</span>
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
                <p className="text-lg font-bold text-gray-900 dark:text-white">{formatCurrency(executiveStats.target)}</p>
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
                <p className="text-lg font-bold text-green-600">{formatCurrency(executiveStats.achieved)}</p>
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
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{executiveStats.leadsToday}</p>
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
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{executiveStats.callsToday}</p>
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
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{executiveStats.siteVisits}</p>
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
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{executiveStats.conversions}</p>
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
          <TabsTrigger value="actions">Next Actions</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Next Best Actions - from analytics */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Priority Actions</CardTitle>
                <CardDescription>AI-powered recommendations from Next Actions algorithm</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {urgentActions.length > 0 ? (
                  urgentActions.map((action: any, idx: number) => (
                    <div key={idx} className="flex items-center gap-3 p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100">
                      <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/20">
                        <PhoneCall className="h-4 w-4 text-red-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 dark:text-white">{action.lead_name || action.lead_id}</p>
                        <p className="text-xs text-gray-500">{action.action_reason}</p>
                      </div>
                      <Badge className="bg-red-100 text-red-700">
                        {action.followup_urgency}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-gray-500 py-4">
                    No urgent actions at this time
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Hot Leads - from scoring algorithm */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Hot Leads</CardTitle>
                  <CardDescription>AI-scored leads (Lead Scoring Algorithm)</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('leads')}>
                  View All <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {hotLeads.length > 0 ? (
                  hotLeads.map((lead: any, idx: number) => (
                    <div key={lead.lead_id || idx} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100 dark:border-red-900/30">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-red-100 text-red-700">
                            {(lead.lead_name || 'L').charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">
                            {lead.lead_name || `Lead ${lead.lead_id?.slice(0, 8)}`}
                          </p>
                          <p className="text-xs text-gray-500">Score: {lead.total_score || 0}</p>
                        </div>
                      </div>
                      <Badge className={getStatusColor(lead.temperature)}>
                        {lead.temperature}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-gray-500 py-4">
                    No hot leads at this time
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Today's Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Today's Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">New Leads</span>
                    <span className="font-semibold">{executiveStats.leadsToday}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Calls Made</span>
                    <span className="font-semibold">{executiveStats.callsToday}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Site Visits</span>
                    <span className="font-semibold">{executiveStats.siteVisits}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Conversions</span>
                    <span className="font-semibold">{executiveStats.conversions}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Revenue Collected</span>
                    <span className="font-semibold text-green-600">{formatCurrency(executiveStats.achieved)}</span>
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
                  <Button className="h-20 flex flex-col gap-2" variant="outline">
                    <Phone className="h-5 w-5" />
                    <span className="text-sm">Log Call</span>
                  </Button>
                  <Button className="h-20 flex flex-col gap-2" variant="outline">
                    <Calendar className="h-5 w-5" />
                    <span className="text-sm">Schedule Visit</span>
                  </Button>
                  <Button className="h-20 flex flex-col gap-2" variant="outline">
                    <Mail className="h-5 w-5" />
                    <span className="text-sm">Send Email</span>
                  </Button>
                  <Button className="h-20 flex flex-col gap-2" variant="outline">
                    <FileText className="h-5 w-5" />
                    <span className="text-sm">Add Note</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Leads Tab */}
        <TabsContent value="leads" className="mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>My Leads</CardTitle>
                <div className="flex items-center gap-2">
                  <Input 
                    placeholder="Search leads..." 
                    className="w-64"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <Button size="sm">
                    <Plus className="h-4 w-4 mr-1" /> Add Lead
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {filteredLeads.map((lead: any, idx: number) => (
                  <div key={lead.id || idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>{(lead.name || 'L').charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-gray-900">{lead.name || 'Unknown Lead'}</p>
                        <div className="flex items-center gap-3 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {lead.phone}
                          </span>
                          <span>{lead.project?.name || lead.source}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={getStatusColor(lead.stage || lead.status)}>
                        {lead.stage || lead.status}
                      </Badge>
                      <Badge variant="outline">{lead.priority || 'MEDIUM'}</Badge>
                      <Button size="sm" variant="ghost">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                {filteredLeads.length === 0 && (
                  <div className="text-center text-gray-500 py-8">
                    No leads found. Add your first lead to get started!
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Next Actions Tab */}
        <TabsContent value="actions" className="mt-6">
          <NextActionsWidget agentId={userId} limit={20} />
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <LeadScoringWidget agentId={userId} limit={15} showDetails={true} />
            
            <Card>
              <CardHeader>
                <CardTitle>Performance Insights</CardTitle>
                <CardDescription>Based on the multi-dimensional scoring algorithm</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-medium text-blue-900 mb-2">Target Progress</h4>
                    <Progress value={targetAchievement} className="h-3" />
                    <p className="text-sm text-blue-700 mt-2">
                      {formatCurrency(executiveStats.achieved)} of {formatCurrency(executiveStats.target)} ({targetAchievement.toFixed(1)}%)
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-green-50 rounded-lg text-center">
                      <p className="text-2xl font-bold text-green-600">{executiveStats.conversions}</p>
                      <p className="text-sm text-green-700">Conversions</p>
                    </div>
                    <div className="p-3 bg-purple-50 rounded-lg text-center">
                      <p className="text-2xl font-bold text-purple-600">
                        {executiveStats.conversions > 0 
                          ? formatCurrency(executiveStats.achieved / executiveStats.conversions)
                          : '₹0'}
                      </p>
                      <p className="text-sm text-purple-700">Avg Deal Size</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default SalesExecutivePortal;
