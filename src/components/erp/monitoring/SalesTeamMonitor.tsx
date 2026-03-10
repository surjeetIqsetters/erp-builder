'use client';

import { useState, useEffect } from 'react';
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

const mockStats: SalesStats = {
  totalExecutives: 18,
  activeExecutives: 16,
  totalLeads: 420,
  newLeadsToday: 28,
  totalBookings: 85,
  totalRevenue: 18750000,
  avgConversionRate: 32,
  siteVisitsToday: 12,
};

const mockSalesTeam: SalesActivity[] = [
  { id: '1', name: 'Amit Sharma', team: 'Team Alpha', status: 'ACTIVE', leadsAssigned: 45, leadsConverted: 18, conversionRate: 40, bookings: 15, revenue: 3250000, siteVisits: 32, followUpsPending: 8, callsToday: 25, lastActivity: '2024-01-15' },
  { id: '2', name: 'Priya Patel', team: 'Team Alpha', status: 'ACTIVE', leadsAssigned: 38, leadsConverted: 14, conversionRate: 37, bookings: 12, revenue: 2600000, siteVisits: 28, followUpsPending: 6, callsToday: 22, lastActivity: '2024-01-15' },
  { id: '3', name: 'Rahul Singh', team: 'Team Beta', status: 'ACTIVE', leadsAssigned: 42, leadsConverted: 12, conversionRate: 29, bookings: 10, revenue: 2150000, siteVisits: 25, followUpsPending: 12, callsToday: 18, lastActivity: '2024-01-14' },
  { id: '4', name: 'Neha Gupta', team: 'Team Beta', status: 'ACTIVE', leadsAssigned: 35, leadsConverted: 10, conversionRate: 29, bookings: 8, revenue: 1720000, siteVisits: 22, followUpsPending: 10, callsToday: 20, lastActivity: '2024-01-15' },
  { id: '5', name: 'Vikram Joshi', team: 'Team Gamma', status: 'ACTIVE', leadsAssigned: 32, leadsConverted: 9, conversionRate: 28, bookings: 7, revenue: 1505000, siteVisits: 18, followUpsPending: 15, callsToday: 15, lastActivity: '2024-01-13' },
  { id: '6', name: 'Anita Reddy', team: 'Team Gamma', status: 'INACTIVE', leadsAssigned: 28, leadsConverted: 6, conversionRate: 21, bookings: 5, revenue: 1080000, siteVisits: 12, followUpsPending: 18, callsToday: 5, lastActivity: '2024-01-10' },
  { id: '7', name: 'Suresh Kumar', team: 'Team Alpha', status: 'ACTIVE', leadsAssigned: 40, leadsConverted: 15, conversionRate: 38, bookings: 13, revenue: 2800000, siteVisits: 30, followUpsPending: 7, callsToday: 24, lastActivity: '2024-01-15' },
  { id: '8', name: 'Deepa Nair', team: 'Team Beta', status: 'ACTIVE', leadsAssigned: 36, leadsConverted: 11, conversionRate: 31, bookings: 9, revenue: 1940000, siteVisits: 24, followUpsPending: 9, callsToday: 19, lastActivity: '2024-01-14' },
];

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
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<SalesStats | null>(null);
  const [salesTeam, setSalesTeam] = useState<SalesActivity[]>([]);

  useEffect(() => {
    setTimeout(() => {
      setStats(mockStats);
      setSalesTeam(mockSalesTeam);
      setLoading(false);
    }, 500);
  }, []);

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
