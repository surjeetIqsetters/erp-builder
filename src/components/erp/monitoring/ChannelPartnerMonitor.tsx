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
  Award, Target, DollarSign, TrendingUp, TrendingDown,
  Users, Building, Activity, AlertTriangle
} from 'lucide-react';

interface PartnerStats {
  totalPartners: number;
  activePartners: number;
  totalLeads: number;
  convertedLeads: number;
  totalBookings: number;
  totalRevenue: number;
  totalCommission: number;
  pendingCommission: number;
}

interface PartnerActivity {
  id: string;
  name: string;
  type: string;
  status: string;
  leadsSubmitted: number;
  leadsConverted: number;
  conversionRate: number;
  totalBookings: number;
  revenue: number;
  commissionEarned: number;
  pendingCommission: number;
  lastActivity: string;
}

const mockStats: PartnerStats = {
  totalPartners: 45,
  activePartners: 38,
  totalLeads: 520,
  convertedLeads: 185,
  totalBookings: 142,
  totalRevenue: 28500000,
  totalCommission: 1425000,
  pendingCommission: 285000,
};

const mockPartners: PartnerActivity[] = [
  { id: '1', name: 'Rajesh Kumar', type: 'MASTER_PARTNER', status: 'ACTIVE', leadsSubmitted: 85, leadsConverted: 32, conversionRate: 38, totalBookings: 28, revenue: 5600000, commissionEarned: 280000, pendingCommission: 45000, lastActivity: '2024-01-15' },
  { id: '2', name: 'Priya Associates', type: 'CHANNEL_PARTNER', status: 'ACTIVE', leadsSubmitted: 62, leadsConverted: 25, conversionRate: 40, totalBookings: 22, revenue: 4400000, commissionEarned: 220000, pendingCommission: 35000, lastActivity: '2024-01-14' },
  { id: '3', name: 'Sharma Properties', type: 'CHANNEL_PARTNER', status: 'ACTIVE', leadsSubmitted: 48, leadsConverted: 18, conversionRate: 38, totalBookings: 15, revenue: 3000000, commissionEarned: 150000, pendingCommission: 28000, lastActivity: '2024-01-13' },
  { id: '4', name: 'Patel Realty', type: 'INDIVIDUAL_AGENT', status: 'ACTIVE', leadsSubmitted: 35, leadsConverted: 12, conversionRate: 34, totalBookings: 10, revenue: 2000000, commissionEarned: 100000, pendingCommission: 22000, lastActivity: '2024-01-12' },
  { id: '5', name: 'Singh Bros', type: 'CHANNEL_PARTNER', status: 'INACTIVE', leadsSubmitted: 28, leadsConverted: 8, conversionRate: 29, totalBookings: 7, revenue: 1400000, commissionEarned: 70000, pendingCommission: 15000, lastActivity: '2024-01-05' },
  { id: '6', name: 'Verma Consultants', type: 'MASTER_PARTNER', status: 'ACTIVE', leadsSubmitted: 55, leadsConverted: 20, conversionRate: 36, totalBookings: 18, revenue: 3600000, commissionEarned: 180000, pendingCommission: 52000, lastActivity: '2024-01-15' },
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
    year: 'numeric',
  });
};

export function ChannelPartnerMonitor() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<PartnerStats | null>(null);
  const [partners, setPartners] = useState<PartnerActivity[]>([]);

  useEffect(() => {
    setTimeout(() => {
      setStats(mockStats);
      setPartners(mockPartners);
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Award className="h-6 w-6 text-purple-500" />
          Channel Partner Monitor
        </h1>
        <p className="text-gray-500">Track partner performance and commission activities</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              <span className="text-sm text-gray-500">Total Partners</span>
            </div>
            <p className="text-2xl font-bold mt-2">{stats?.totalPartners}</p>
            <p className="text-xs text-green-600">{stats?.activePartners} active</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-orange-500" />
              <span className="text-sm text-gray-500">Leads Submitted</span>
            </div>
            <p className="text-2xl font-bold mt-2">{stats?.totalLeads}</p>
            <p className="text-xs text-green-600">{stats?.convertedLeads} converted ({Math.round((stats?.convertedLeads || 0) / (stats?.totalLeads || 1) * 100)}%)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Building className="h-5 w-5 text-green-500" />
              <span className="text-sm text-gray-500">Total Bookings</span>
            </div>
            <p className="text-2xl font-bold mt-2">{stats?.totalBookings}</p>
            <p className="text-xs text-gray-500">From partner leads</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-emerald-500" />
              <span className="text-sm text-gray-500">Total Revenue</span>
            </div>
            <p className="text-xl font-bold mt-2">{formatCurrency(stats?.totalRevenue || 0)}</p>
            <p className="text-xs text-gray-500">Via partners</p>
          </CardContent>
        </Card>
      </div>

      {/* Commission Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Commission Earned</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(stats?.totalCommission || 0)}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending Commission</p>
                <p className="text-2xl font-bold text-red-600">{formatCurrency(stats?.pendingCommission || 0)}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Partner Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle>Partner Performance</CardTitle>
          <CardDescription>Individual partner activity and performance metrics</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Partner</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Leads</TableHead>
                  <TableHead>Converted</TableHead>
                  <TableHead>Conv. Rate</TableHead>
                  <TableHead>Bookings</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Commission</TableHead>
                  <TableHead>Pending</TableHead>
                  <TableHead>Last Active</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {partners.map((partner) => (
                  <TableRow key={partner.id}>
                    <TableCell className="font-medium">{partner.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={
                        partner.type === 'MASTER_PARTNER' ? 'border-purple-300 text-purple-700' :
                        partner.type === 'CHANNEL_PARTNER' ? 'border-blue-300 text-blue-700' :
                        'border-gray-300 text-gray-700'
                      }>
                        {partner.type.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={partner.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}>
                        {partner.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{partner.leadsSubmitted}</TableCell>
                    <TableCell className="text-green-600">{partner.leadsConverted}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={partner.conversionRate} className="w-12 h-2" />
                        <span className={partner.conversionRate >= 35 ? 'text-green-600' : 'text-yellow-600'}>
                          {partner.conversionRate}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{partner.totalBookings}</TableCell>
                    <TableCell>{formatCurrency(partner.revenue)}</TableCell>
                    <TableCell className="text-green-600">{formatCurrency(partner.commissionEarned)}</TableCell>
                    <TableCell className={partner.pendingCommission > 30000 ? 'text-red-600 font-medium' : ''}>
                      {formatCurrency(partner.pendingCommission)}
                    </TableCell>
                    <TableCell>{formatDate(partner.lastActivity)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="text-yellow-700 text-base flex items-center gap-2">
              <TrendingDown className="h-4 w-4" />
              Low Conversion Partners
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {partners.filter(p => p.conversionRate < 35).map(partner => (
                <div key={partner.id} className="flex items-center justify-between p-2 bg-white rounded">
                  <span className="font-medium text-sm">{partner.name}</span>
                  <Badge variant="outline" className="text-yellow-600 border-yellow-300">
                    {partner.conversionRate}%
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="text-red-700 text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              High Pending Commission
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {partners.filter(p => p.pendingCommission > 30000).map(partner => (
                <div key={partner.id} className="flex items-center justify-between p-2 bg-white rounded">
                  <span className="font-medium text-sm">{partner.name}</span>
                  <Badge variant="outline" className="text-red-600 border-red-300">
                    {formatCurrency(partner.pendingCommission)}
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
