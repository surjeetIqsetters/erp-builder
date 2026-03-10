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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Activity, Search, Plus, Filter, MoreHorizontal, Eye, Edit, Trash2,
  AlertTriangle, CheckCircle, Clock, Server, Database, Cpu, HardDrive,
  Wifi, Shield, Zap, RefreshCw, Download, Upload, Settings, Bell,
  TrendingUp, TrendingDown, AlertCircle, Info, XCircle, CheckCircle2
} from 'lucide-react';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Mock system metrics
const systemMetrics = [
  { label: 'CPU Usage', value: 45, status: 'normal', icon: Cpu, color: 'blue' },
  { label: 'Memory', value: 68, status: 'warning', icon: HardDrive, color: 'amber' },
  { label: 'Disk Space', value: 52, status: 'normal', icon: Database, color: 'green' },
  { label: 'Network', value: 23, status: 'normal', icon: Wifi, color: 'purple' },
];

// Mock alerts
const mockAlerts = [
  { id: 'ALT001', type: 'ERROR', message: 'Database connection timeout detected', source: 'Database Server', timestamp: '2024-03-18T15:30:00', status: 'ACTIVE' },
  { id: 'ALT002', type: 'WARNING', message: 'High memory usage on application server', source: 'App Server 1', timestamp: '2024-03-18T14:45:00', status: 'ACKNOWLEDGED' },
  { id: 'ALT003', type: 'INFO', message: 'Scheduled backup completed successfully', source: 'Backup Service', timestamp: '2024-03-18T10:00:00', status: 'RESOLVED' },
  { id: 'ALT004', type: 'ERROR', message: 'Payment gateway API response delayed', source: 'Payment Gateway', timestamp: '2024-03-18T09:15:00', status: 'ACTIVE' },
  { id: 'ALT005', type: 'WARNING', message: 'SSL certificate expires in 15 days', source: 'Security Service', timestamp: '2024-03-17T16:00:00', status: 'ACTIVE' },
];

// Mock services
const mockServices = [
  { name: 'API Gateway', status: 'HEALTHY', uptime: '99.99%', lastCheck: '2 min ago', responseTime: '45ms' },
  { name: 'Database Server', status: 'DEGRADED', uptime: '99.95%', lastCheck: '1 min ago', responseTime: '120ms' },
  { name: 'Payment Service', status: 'HEALTHY', uptime: '99.98%', lastCheck: '30 sec ago', responseTime: '85ms' },
  { name: 'Email Service', status: 'HEALTHY', uptime: '99.99%', lastCheck: '1 min ago', responseTime: '32ms' },
  { name: 'File Storage', status: 'HEALTHY', uptime: '99.97%', lastCheck: '2 min ago', responseTime: '28ms' },
  { name: 'Cache Server', status: 'HEALTHY', uptime: '99.99%', lastCheck: '30 sec ago', responseTime: '5ms' },
];

// Mock activity log
const activityLog = [
  { action: 'User Login', user: 'admin@realestateserp.com', ip: '192.168.1.100', time: '5 min ago', status: 'SUCCESS' },
  { action: 'Booking Created', user: 'priya.sharma@realestateserp.com', ip: '192.168.1.105', time: '12 min ago', status: 'SUCCESS' },
  { action: 'Payment Processed', user: 'system', ip: '127.0.0.1', time: '25 min ago', status: 'SUCCESS' },
  { action: 'Failed Login Attempt', user: 'unknown@test.com', ip: '203.45.67.89', time: '45 min ago', status: 'FAILED' },
  { action: 'Report Generated', user: 'rahul.verma@realestateserp.com', ip: '192.168.1.110', time: '1 hour ago', status: 'SUCCESS' },
];

export default function MonitoringDashboard() {
  const [searchQuery, setSearchQuery] = useState('');
  const [alertTypeFilter, setAlertTypeFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('overview');
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 2000);
  };

  const getAlertTypeColor = (type: string) => {
    switch (type) {
      case 'ERROR': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'WARNING': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      case 'INFO': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getServiceStatusColor = (status: string) => {
    switch (status) {
      case 'HEALTHY': return 'bg-green-500';
      case 'DEGRADED': return 'bg-amber-500';
      case 'DOWN': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const filteredAlerts = mockAlerts.filter(alert => {
    const matchesSearch = alert.message.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = alertTypeFilter === 'all' || alert.type === alertTypeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">System Monitoring</h2>
          <p className="text-gray-500">Real-time system health and performance metrics</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw className={cn("h-4 w-4 mr-2", refreshing && "animate-spin")} />
            Refresh
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export Logs
          </Button>
          <Button>
            <Settings className="h-4 w-4 mr-2" />
            Configure
          </Button>
        </div>
      </div>

      {/* System Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {systemMetrics.map((metric, idx) => (
          <Card key={idx} className="card-hover">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <div className={cn(
                  "p-3 rounded-xl",
                  metric.color === 'blue' && "stat-gradient-blue",
                  metric.color === 'amber' && "stat-gradient-amber",
                  metric.color === 'green' && "stat-gradient-green",
                  metric.color === 'purple' && "stat-gradient-purple"
                )}>
                  <metric.icon className={cn(
                    "h-5 w-5",
                    metric.color === 'blue' && "text-blue-600",
                    metric.color === 'amber' && "text-amber-600",
                    metric.color === 'green' && "text-green-600",
                    metric.color === 'purple' && "text-purple-600"
                  )} />
                </div>
                {metric.status === 'warning' && (
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                )}
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">{metric.label}</span>
                  <span className="text-lg font-semibold text-gray-900 dark:text-white">{metric.value}%</span>
                </div>
                <Progress value={metric.value} className={cn(
                  "h-2",
                  metric.value > 80 && "[&>div]:bg-red-500",
                  metric.value > 60 && metric.value <= 80 && "[&>div]:bg-amber-500"
                )} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="alerts">Alerts</TabsTrigger>
          <TabsTrigger value="services">Services</TabsTrigger>
          <TabsTrigger value="logs">Activity Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Service Status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Server className="h-5 w-5 text-gray-500" />
                  Service Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {mockServices.slice(0, 4).map((service, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={cn("w-3 h-3 rounded-full", getServiceStatusColor(service.status))} />
                        <span className="font-medium text-gray-900 dark:text-white">{service.name}</span>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-gray-500">{service.responseTime}</span>
                        <Badge variant="outline">{service.uptime}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Alerts */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-gray-500" />
                  Recent Alerts
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-64">
                  <div className="space-y-3">
                    {mockAlerts.map((alert) => (
                      <div key={alert.id} className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <div className={cn(
                          "p-1 rounded",
                          alert.type === 'ERROR' && "bg-red-100",
                          alert.type === 'WARNING' && "bg-amber-100",
                          alert.type === 'INFO' && "bg-blue-100"
                        )}>
                          {alert.type === 'ERROR' && <XCircle className="h-4 w-4 text-red-600" />}
                          {alert.type === 'WARNING' && <AlertTriangle className="h-4 w-4 text-amber-600" />}
                          {alert.type === 'INFO' && <Info className="h-4 w-4 text-blue-600" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900 dark:text-white truncate">{alert.message}</p>
                          <p className="text-xs text-gray-500">{alert.source} • {new Date(alert.timestamp).toLocaleTimeString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-green-600">6</p>
                  <p className="text-sm text-gray-500">Services Online</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-amber-600">1</p>
                  <p className="text-sm text-gray-500">Degraded</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-red-600">2</p>
                  <p className="text-sm text-gray-500">Active Alerts</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-blue-600">99.98%</p>
                  <p className="text-sm text-gray-500">Uptime</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="alerts" className="mt-6 space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search alerts..."
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Select value={alertTypeFilter} onValueChange={setAlertTypeFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="ERROR">Error</SelectItem>
                    <SelectItem value="WARNING">Warning</SelectItem>
                    <SelectItem value="INFO">Info</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline">
                  Acknowledge All
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Alerts Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead className="text-gray-500 font-medium">ID</TableHead>
                    <TableHead className="text-gray-500 font-medium">Type</TableHead>
                    <TableHead className="text-gray-500 font-medium">Message</TableHead>
                    <TableHead className="text-gray-500 font-medium">Source</TableHead>
                    <TableHead className="text-gray-500 font-medium">Time</TableHead>
                    <TableHead className="text-gray-500 font-medium">Status</TableHead>
                    <TableHead className="text-gray-500 font-medium">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAlerts.map((alert) => (
                    <TableRow key={alert.id} className="table-row-hover border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium text-gray-900 dark:text-white">{alert.id}</TableCell>
                      <TableCell>
                        <Badge className={getAlertTypeColor(alert.type)}>{alert.type}</Badge>
                      </TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300 max-w-[300px] truncate">{alert.message}</TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300">{alert.source}</TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300">
                        {new Date(alert.timestamp).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge className={cn(
                          alert.status === 'ACTIVE' && "status-new",
                          alert.status === 'ACKNOWLEDGED' && "status-pending",
                          alert.status === 'RESOLVED' && "status-completed"
                        )}>
                          {alert.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>Acknowledge</DropdownMenuItem>
                            <DropdownMenuItem>Resolve</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem>View Details</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="services" className="mt-6 space-y-6">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead className="text-gray-500 font-medium">Service</TableHead>
                    <TableHead className="text-gray-500 font-medium">Status</TableHead>
                    <TableHead className="text-gray-500 font-medium">Uptime</TableHead>
                    <TableHead className="text-gray-500 font-medium">Response Time</TableHead>
                    <TableHead className="text-gray-500 font-medium">Last Check</TableHead>
                    <TableHead className="text-gray-500 font-medium">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockServices.map((service, idx) => (
                    <TableRow key={idx} className="table-row-hover border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium text-gray-900 dark:text-white">{service.name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className={cn("w-2 h-2 rounded-full", getServiceStatusColor(service.status))} />
                          <span className="text-gray-900 dark:text-white">{service.status}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300">{service.uptime}</TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300">{service.responseTime}</TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300">{service.lastCheck}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm">Restart</Button>
                          <Button variant="ghost" size="sm">Details</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="mt-6 space-y-6">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead className="text-gray-500 font-medium">Action</TableHead>
                    <TableHead className="text-gray-500 font-medium">User</TableHead>
                    <TableHead className="text-gray-500 font-medium">IP Address</TableHead>
                    <TableHead className="text-gray-500 font-medium">Time</TableHead>
                    <TableHead className="text-gray-500 font-medium">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activityLog.map((log, idx) => (
                    <TableRow key={idx} className="table-row-hover border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium text-gray-900 dark:text-white">{log.action}</TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300">{log.user}</TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300 font-mono text-sm">{log.ip}</TableCell>
                      <TableCell className="text-gray-600 dark:text-gray-300">{log.time}</TableCell>
                      <TableCell>
                        <Badge className={cn(
                          log.status === 'SUCCESS' && "status-completed",
                          log.status === 'FAILED' && "status-lost"
                        )}>
                          {log.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
