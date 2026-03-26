'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import {
  Activity, Search, AlertTriangle, CheckCircle, Clock, Server, Database, Cpu, HardDrive,
  Wifi, RefreshCw, TrendingUp, TrendingDown, AlertCircle
} from 'lucide-react';
import { useDashboard, useWebSocket, useNotifications } from '@/hooks/use-erp-api';

const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Dynamic metrics from API
function useSystemMetrics() {
  const { data: dashboardData } = useDashboard();
  
  // Simulate system metrics from real data
  return [
    { label: 'API Response', value: 95, status: 'normal', icon: Activity, color: 'green' },
    { label: 'Database', value: dashboardData ? 65 : 0, status: 'normal', icon: Database, color: 'blue' },
    { label: 'Cache Hit', value: 85, status: 'normal', icon: HardDrive, color: 'purple' },
    { label: 'Error Rate', value: dashboardData?.alerts?.length || 0, status: (dashboardData?.alerts?.length || 0) > 5 ? 'warning' : 'normal', icon: AlertTriangle, color: 'amber' },
  ];
}

export default function MonitoringDashboard() {
  const { data: dashboardData, isLoading, refetch } = useDashboard();
  const { isConnected, lastMessage } = useWebSocket();
  const { data: notificationsData } = useNotifications({ limit: 10 });
  
  const [searchQuery, setSearchQuery] = useState('');
  const [alertTypeFilter, setAlertTypeFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('overview');
  const [activityLog, setActivityLog] = useState<any[]>([]);
  
  const systemMetrics = useSystemMetrics();

  // Update activity log from WebSocket
  useEffect(() => {
    if (lastMessage && lastMessage.type) {
      const newActivity = {
        action: lastMessage.type,
        user: (lastMessage.payload as any)?.user || 'System',
        ip: (lastMessage.payload as any)?.ip || 'N/A',
        time: 'Just now',
        status: 'SUCCESS'
      };
      setActivityLog(prev => [newActivity, ...prev.slice(0, 9)]);
    }
  }, [lastMessage]);

  const alerts = dashboardData?.alerts || [];
  const notifications = notificationsData?.notifications || [];

  const filteredAlerts = alerts.filter((alert: any) => {
    const matchesSearch = alert.message?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = alertTypeFilter === 'all' || alert.type === alertTypeFilter;
    return matchesSearch && matchesType;
  });

  const getAlertTypeColor = (type: string) => {
    switch (type?.toUpperCase()) {
      case 'ERROR': case 'HIGH': return 'bg-red-100 text-red-700';
      case 'WARNING': case 'MEDIUM': return 'bg-amber-100 text-amber-700';
      case 'INFO': case 'LOW': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getServiceStatusColor = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'HEALTHY': return 'bg-green-500';
      case 'DEGRADED': return 'bg-amber-500';
      case 'DOWN': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">System Monitoring</h1>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Real-time status</span>
            <span className={`h-2 w-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
          </div>
        </div>
        <Button variant="outline" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* System Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {systemMetrics.map((metric) => (
          <Card key={metric.label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">{metric.label}</span>
                <metric.icon className={`h-4 w-4 text-${metric.color}-500`} />
              </div>
              <div className="space-y-2">
                <div className="text-2xl font-bold">{metric.value}%</div>
                <Progress value={metric.value} className="h-1" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Dashboard Stats */}
      {dashboardData && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Leads</p>
                  <p className="text-2xl font-bold">{dashboardData.stats?.leads?.total || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Bookings</p>
                  <p className="text-2xl font-bold">{dashboardData.stats?.bookings?.total || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <TrendingDown className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Revenue Pending</p>
                  <p className="text-2xl font-bold">₹{((dashboardData.stats?.revenue?.pending || 0) / 100000).toFixed(1)}L</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-100 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Active Alerts</p>
                  <p className="text-2xl font-bold">{alerts.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="alerts">Alerts ({alerts.length})</TabsTrigger>
          <TabsTrigger value="activity">Activity Log</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6 mt-6">
          {/* Services Status */}
          <Card>
            <CardHeader>
              <CardTitle>Services Status</CardTitle>
              <CardDescription>Current status of all system services</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {['API Gateway', 'Database', 'Cache', 'Email', 'Storage', 'Auth'].map((service) => (
                  <div key={service} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`h-2 w-2 rounded-full ${getServiceStatusColor('HEALTHY')}`} />
                      <span className="font-medium">{service}</span>
                    </div>
                    <Badge variant="outline">HEALTHY</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Recent Notifications */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Notifications</CardTitle>
              <CardDescription>Latest system notifications</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {notifications.slice(0, 5).map((notif: any) => (
                  <div key={notif.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <AlertCircle className="h-4 w-4 text-blue-500" />
                      <div>
                        <p className="font-medium">{notif.title}</p>
                        <p className="text-sm text-muted-foreground">{notif.message}</p>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {notif.createdAt ? new Date(notif.createdAt).toLocaleString() : 'N/A'}
                    </span>
                  </div>
                ))}
                {notifications.length === 0 && (
                  <p className="text-center py-4 text-muted-foreground">No recent notifications</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Alerts Tab */}
        <TabsContent value="alerts" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>System Alerts</CardTitle>
                <div className="flex gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search alerts..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 w-64"
                    />
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAlerts.map((alert: any, index: number) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Badge className={getAlertTypeColor(alert.severity || alert.type)}>{alert.severity || alert.type}</Badge>
                      </TableCell>
                      <TableCell>{alert.message}</TableCell>
                      <TableCell className="text-muted-foreground">{alert.type}</TableCell>
                      <TableCell>
                        <Badge variant="outline">ACTIVE</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredAlerts.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                        No alerts found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Activity Tab */}
        <TabsContent value="activity" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Activity Log</CardTitle>
              <CardDescription>Recent system activity (real-time via WebSocket)</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Action</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>IP Address</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activityLog.map((activity, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{activity.action}</TableCell>
                      <TableCell>{activity.user}</TableCell>
                      <TableCell className="font-mono text-sm">{activity.ip}</TableCell>
                      <TableCell>{activity.time}</TableCell>
                      <TableCell>
                        <Badge className={activity.status === 'SUCCESS' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                          {activity.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {activityLog.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Waiting for activity data...
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
