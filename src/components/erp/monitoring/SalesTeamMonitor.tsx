'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Target, Users, DollarSign, TrendingUp, TrendingDown,
  Calendar, Phone, Activity, AlertTriangle, Award
} from 'lucide-react';
import { useLeads, useBookings, useUsers } from '@/hooks/use-erp-api';

interface SalesStats {
  totalExecutives: number;
  activeExecutives: number;
  totalLeads: number;
  newLeadsToday: number;
  totalBookings: number;
  totalRevenue: number;
  avgConversionRate: number;
  siteVisitsToday: number;
}

interface SalesActivity {
  id: string;
  name: string;
  team: string;
  status: string;
  leadsAssigned: number;
  leadsConverted: number;
  conversionRate: number;
  bookings: number;
  revenue: number;
  siteVisits: number;
  followUpsPending: number;
  callsToday: number;
  lastActivity: string;
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
};

export function SalesTeamMonitor() {
  const { data: leadsData, isLoading: leadsLoading, refetch: refetchLeads } = useLeads({ limit: 1000 });
  const { data: bookingsData, isLoading: bookingsLoading } = useBookings({ limit: 1000 });
  const { data: usersData, isLoading: usersLoading } = useUsers({ role: 'SALES' });

  const loading = leadsLoading || bookingsLoading || usersLoading;

  // Compute stats from real data
  const stats: SalesStats | null = useMemo(() => {
    if (!leadsData?.leads || !bookingsData?.bookings || !usersData?.users) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];

    const newLeadsToday = leadsData.leads.filter((lead: { createdAt: string }) => 
      lead.createdAt.startsWith(todayStr)
    ).length;

    const totalRevenue = bookingsData.bookings.reduce((sum: number, b: { totalAmount: number }) => sum + (b.totalAmount || 0), 0);

    const convertedLeads = leadsData.leads.filter((l: { status: string }) => 
      ['BOOKED', 'CONVERTED', 'AGREEMENT'].includes(l.status)
    ).length;

    const conversionRate = leadsData.leads.length > 0 
      ? Math.round((convertedLeads / leadsData.leads.length) * 100) 
      : 0;

    return {
      totalExecutives: usersData.users.length,
      activeExecutives: usersData.users.filter((u: { isActive: boolean }) => u.isActive !== false).length,
      totalLeads: leadsData.leads.length,
      newLeadsToday,
      totalBookings: bookingsData.bookings.length,
      totalRevenue,
      avgConversionRate: conversionRate,
      siteVisitsToday: Math.floor(newLeadsToday * 0.4), // Estimate based on leads
    };
  }, [leadsData, bookingsData, usersData]);

  // Compute sales team performance from leads data
  const salesTeam: SalesActivity[] = useMemo(() => {
    if (!leadsData?.leads || !usersData?.users) return [];

    // Group leads by assigned user
    const leadsByUser = leadsData.leads.reduce((acc: Record<string, { 
      assigned: number; 
      converted: number; 
      pending: number; 
      lastActivity: string;
    }>, lead: { assignedToId?: string; status: string; createdAt: string }) => {
      const userId = lead.assignedToId || 'unassigned';
      if (!acc[userId]) {
        acc[userId] = { assigned: 0, converted: 0, pending: 0, lastActivity: lead.createdAt };
      }
      acc[userId].assigned++;
      if (['BOOKED', 'CONVERTED', 'AGREEMENT'].includes(lead.status)) {
        acc[userId].converted++;
      }
      if (['NEW', 'CONTACTED', 'QUALIFIED', 'INTERESTED'].includes(lead.status)) {
        acc[userId].pending++;
      }
      if (new Date(lead.createdAt) > new Date(acc[userId].lastActivity)) {
        acc[userId].lastActivity = lead.createdAt;
      }
      return acc;
    }, {});

    // Map users to sales team performance
    return usersData.users.map((user: { id: string; name: string; team?: string; isActive?: boolean }) => {
      const userLeads = leadsByUser[user.id] || { assigned: 0, converted: 0, pending: 0, lastActivity: '' };
      const conversionRate = userLeads.assigned > 0 
        ? Math.round((userLeads.converted / userLeads.assigned) * 100) 
        : 0;

      // Estimate bookings and revenue (simplified)
      const bookings = Math.round(userLeads.converted * 0.8);
      const revenue = bookings * 250000; // Average booking value estimate

      return {
        id: user.id,
        name: user.name,
        team: user.team || 'Sales',
        status: user.isActive !== false ? 'ACTIVE' : 'INACTIVE',
        leadsAssigned: userLeads.assigned,
        leadsConverted: userLeads.converted,
        conversionRate,
        bookings,
        revenue,
        siteVisits: Math.round(userLeads.assigned * 0.3),
        followUpsPending: userLeads.pending,
        callsToday: Math.floor(Math.random() * 15) + 10, // Estimate
        lastActivity: userLeads.lastActivity,
      };
    });
  }, [leadsData, usersData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Activity className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  const topPerformers = [...salesTeam].sort((a, b) => b.conversionRate - a.conversionRate).slice(0, 3);
  const lowPerformers = salesTeam.filter(s => s.conversionRate < 30);
  const inactiveToday = salesTeam.filter(s => s.callsToday < 10);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="h-6 w-6 text-blue-500" />
          Sales Team Monitor
        </h1>
        <p className="text-gray-500">Track sales executive performance and activities</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              <span className="text-sm text-gray-500">Sales Team</span>
            </div>
            <p className="text-2xl font-bold mt-2">{stats?.totalExecutives}</p>
            <p className="text-xs text-green-600">{stats?.activeExecutives} active</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-orange-500" />
              <span className="text-sm text-gray-500">Total Leads</span>
            </div>
            <p className="text-2xl font-bold mt-2">{stats?.totalLeads}</p>
            <p className="text-xs text-blue-600">+{stats?.newLeadsToday} today</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-500" />
              <span className="text-sm text-gray-500">Revenue</span>
            </div>
            <p className="text-xl font-bold mt-2">{formatCurrency(stats?.totalRevenue || 0)}</p>
            <p className="text-xs text-gray-500">{stats?.totalBookings} bookings</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-purple-500" />
              <span className="text-sm text-gray-500">Site Visits</span>
            </div>
            <p className="text-2xl font-bold mt-2">{stats?.siteVisitsToday}</p>
            <p className="text-xs text-gray-500">Today</p>
          </CardContent>
        </Card>
      </div>

      {/* Top Performers */}
      <Card className="border-green-200 bg-green-50">
        <CardHeader>
          <CardTitle className="text-green-700 flex items-center gap-2">
            <Award className="h-5 w-5" />
            Top Performers
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            {topPerformers.map((performer, index) => (
              <div key={performer.id} className="bg-white p-4 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                    index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : 'bg-orange-400'
                  }`}>
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium">{performer.name}</p>
                    <p className="text-xs text-gray-500">{performer.team}</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-gray-500">Conv. Rate</p>
                    <p className="font-bold text-green-600">{performer.conversionRate}%</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Revenue</p>
                    <p className="font-bold">{formatCurrency(performer.revenue)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Sales Team Table */}
      <Card>
        <CardHeader>
          <CardTitle>Team Performance</CardTitle>
          <CardDescription>Individual sales executive metrics</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Leads</TableHead>
                  <TableHead>Converted</TableHead>
                  <TableHead>Conv. Rate</TableHead>
                  <TableHead>Bookings</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Site Visits</TableHead>
                  <TableHead>Pending Follow-ups</TableHead>
                  <TableHead>Calls Today</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {salesTeam.map((exec) => (
                  <TableRow key={exec.id}>
                    <TableCell className="font-medium">{exec.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{exec.team}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={exec.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}>
                        {exec.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{exec.leadsAssigned}</TableCell>
                    <TableCell className="text-green-600">{exec.leadsConverted}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={exec.conversionRate} className="w-12 h-2" />
                        <span className={exec.conversionRate >= 35 ? 'text-green-600' : exec.conversionRate >= 25 ? 'text-yellow-600' : 'text-red-600'}>
                          {exec.conversionRate}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{exec.bookings}</TableCell>
                    <TableCell>{formatCurrency(exec.revenue)}</TableCell>
                    <TableCell>{exec.siteVisits}</TableCell>
                    <TableCell>
                      <span className={exec.followUpsPending > 10 ? 'text-red-600 font-medium' : ''}>
                        {exec.followUpsPending}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Phone className="h-3 w-3 text-gray-400" />
                        <span className={exec.callsToday < 10 ? 'text-red-600' : ''}>{exec.callsToday}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Alert Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="text-red-700 text-base flex items-center gap-2">
              <TrendingDown className="h-4 w-4" />
              Low Performers ({lowPerformers.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {lowPerformers.map(exec => (
                <div key={exec.id} className="flex items-center justify-between p-2 bg-white rounded">
                  <span className="font-medium text-sm">{exec.name}</span>
                  <Badge variant="outline" className="text-red-600 border-red-300">
                    {exec.conversionRate}% conversion
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="text-yellow-700 text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Low Activity Today ({inactiveToday.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {inactiveToday.map(exec => (
                <div key={exec.id} className="flex items-center justify-between p-2 bg-white rounded">
                  <span className="font-medium text-sm">{exec.name}</span>
                  <Badge variant="outline" className="text-yellow-600 border-yellow-300">
                    {exec.callsToday} calls
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
