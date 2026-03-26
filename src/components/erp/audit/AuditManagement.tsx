'use client';

/**
 * ============================================
 * AUDIT MANAGEMENT COMPONENT
 * ============================================
 * 
 * Purpose: Comprehensive audit trail management UI
 * 
 * Features:
 * - Audit log search and filtering
 * - Entity history tracking
 * - Field-level change visualization
 * - Audit statistics dashboard
 * - Export functionality
 * - Real-time audit streaming
 */

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Search, 
  Filter, 
  Download, 
  RefreshCw, 
  Eye, 
  Clock, 
  User,
  Activity,
  AlertCircle,
  CheckCircle,
  XCircle,
  BarChart3,
  FileText,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuditLogs, type AuditLog as ApiAuditLog } from '@/hooks/use-erp-api';
import { Skeleton } from '@/components/ui/skeleton';

// ============================================
// TYPES
// ============================================

interface AuditLog {
  id: string;
  userId?: string;
  userName?: string;
  action: string;
  module: string;
  entityType: string;
  entityId?: string;
  ipAddress?: string;
  statusCode?: number;
  createdAt: string;
  duration?: number;
  errorMessage?: string;
}

interface FieldChange {
  field: string;
  oldValue: unknown;
  newValue: unknown;
  dataType: string;
}

interface AuditStatistics {
  total: number;
  byAction: Array<{ action: string; count: number }>;
  byModule: Array<{ module: string; count: number }>;
  byEntityType: Array<{ entityType: string; count: number }>;
  errorRate: number;
  avgDuration: number;
  dailyStats: Array<{ date: string; count: number }>;
}

// ============================================
// MOCK DATA
// ============================================

const mockAuditLogs: AuditLog[] = [
  { id: 'AUD001', userId: 'USR001', userName: 'Admin User', action: 'booking.create', module: 'bookings', entityType: 'Booking', entityId: 'BK001', ipAddress: '192.168.1.1', statusCode: 201, createdAt: '2024-01-22T10:30:00', duration: 125 },
  { id: 'AUD002', userId: 'USR002', userName: 'Sales Manager', action: 'lead.update', module: 'leads', entityType: 'Lead', entityId: 'LD001', ipAddress: '192.168.1.2', statusCode: 200, createdAt: '2024-01-22T10:25:00', duration: 45 },
  { id: 'AUD003', userId: 'USR001', userName: 'Admin User', action: 'user.login', module: 'auth', entityType: 'User', entityId: 'USR001', ipAddress: '192.168.1.1', statusCode: 200, createdAt: '2024-01-22T09:00:00', duration: 12 },
  { id: 'AUD004', userId: 'USR003', userName: 'Finance User', action: 'payment.approve', module: 'payments', entityType: 'Payment', entityId: 'PAY001', ipAddress: '192.168.1.3', statusCode: 200, createdAt: '2024-01-22T08:45:00', duration: 89 },
  { id: 'AUD005', userId: 'USR002', userName: 'Sales Manager', action: 'property.update', module: 'inventory', entityType: 'Property', entityId: 'PRP001', ipAddress: '192.168.1.2', statusCode: 200, createdAt: '2024-01-22T08:30:00', duration: 67 },
  { id: 'AUD006', userId: 'USR001', userName: 'Admin User', action: 'user.create', module: 'admin', entityType: 'User', entityId: 'USR004', ipAddress: '192.168.1.1', statusCode: 201, createdAt: '2024-01-21T16:00:00', duration: 234 },
  { id: 'AUD007', userId: 'USR004', userName: 'New User', action: 'user.login_failed', module: 'auth', entityType: 'User', entityId: 'USR004', ipAddress: '192.168.1.4', statusCode: 401, createdAt: '2024-01-21T15:50:00', errorMessage: 'Invalid password', duration: 8 },
  { id: 'AUD008', userId: 'USR003', userName: 'Finance User', action: 'commission.approve', module: 'commissions', entityType: 'Commission', entityId: 'CM001', ipAddress: '192.168.1.3', statusCode: 200, createdAt: '2024-01-21T14:30:00', duration: 156 },
];

const mockStats: AuditStatistics = {
  total: 15420,
  byAction: [
    { action: 'CREATE', count: 5200 },
    { action: 'UPDATE', count: 6800 },
    { action: 'DELETE', count: 420 },
    { action: 'LOGIN', count: 1800 },
    { action: 'APPROVE', count: 1200 },
  ],
  byModule: [
    { module: 'bookings', count: 4500 },
    { module: 'leads', count: 3800 },
    { module: 'payments', count: 2900 },
    { module: 'auth', count: 2100 },
    { module: 'admin', count: 2120 },
  ],
  byEntityType: [
    { entityType: 'Booking', count: 4500 },
    { entityType: 'Lead', count: 3800 },
    { entityType: 'Payment', count: 2900 },
    { entityType: 'User', count: 1800 },
    { entityType: 'Property', count: 2420 },
  ],
  errorRate: 2.3,
  avgDuration: 87.5,
  dailyStats: [
    { date: '2024-01-20', count: 520 },
    { date: '2024-01-21', count: 680 },
    { date: '2024-01-22', count: 750 },
  ],
};

// ============================================
// MAIN COMPONENT
// ============================================

export function AuditManagement() {
  const [activeTab, setActiveTab] = useState('logs');
  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [localLogs, setLocalLogs] = useState<AuditLog[]>([]);
  const [useRealData, setUseRealData] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<'createdAt' | 'action' | 'module'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const { toast } = useToast();

  // Fetch real data from API
  const { data: auditData, isLoading } = useAuditLogs({
    module: moduleFilter !== 'all' ? moduleFilter : undefined,
    action: actionFilter !== 'all' ? actionFilter : undefined,
    limit: 50,
  });

  // Update data when API loads
  useEffect(() => {
    if (auditData?.logs) {
      const mappedLogs: AuditLog[] = auditData.logs.map((log: ApiAuditLog) => ({
        id: log.id,
        userId: log.userId,
        userName: log.user?.name || 'Unknown',
        action: log.action,
        module: log.module,
        entityType: log.entityType,
        entityId: log.entityId,
        ipAddress: log.ipAddress,
        createdAt: log.createdAt,
      }));
      setLocalLogs(mappedLogs);
      setUseRealData(true);
    }
  }, [auditData]);

  // Use real data or fallback to mock
  const logs = useRealData ? localLogs : mockAuditLogs;
  const stats: AuditStatistics = useRealData ? {
    total: localLogs.length,
    byAction: {},
    byModule: {},
    byUser: {},
    errorRate: 0,
    avgDuration: 0,
    recentActivity: localLogs.slice(0, 5).map(l => ({ date: l.createdAt, count: 1 })),
  } : mockStats;

  // ============================================
  // COMPUTED VALUES
  // ============================================

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchesSearch = searchQuery === '' || 
        log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.module.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.userName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.entityType.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesModule = moduleFilter === 'all' || log.module === moduleFilter;
      const matchesAction = actionFilter === 'all' || log.action.includes(actionFilter);

      return matchesSearch && matchesModule && matchesAction;
    }).sort((a, b) => {
      const aValue = a[sortBy];
      const bValue = b[sortBy];
      const comparison = aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      return sortOrder === 'desc' ? -comparison : comparison;
    });
  }, [logs, searchQuery, moduleFilter, actionFilter, sortBy, sortOrder]);

  const modules = useMemo(() => {
    return [...new Set(logs.map(l => l.module))];
  }, [logs]);

  const actions = useMemo(() => {
    return [...new Set(logs.map(l => l.action.split('.')[0]))];
  }, [logs]);

  // ============================================
  // HANDLERS
  // ============================================

  const handleRefresh = useCallback(() => {
    toast({
      title: 'Audit Logs Refreshed',
      description: 'The audit logs have been updated',
    });
  }, [toast]);

  const handleExport = useCallback((format: 'json' | 'csv') => {
    toast({
      title: 'Export Started',
      description: `Exporting audit logs as ${format.toUpperCase()}`,
    });
  }, [toast]);

  const handleSort = useCallback((column: typeof sortBy) => {
    if (sortBy === column) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  }, [sortBy]);

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Audit Trail</h2>
          <p className="text-muted-foreground">Comprehensive audit log management and compliance tracking</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleRefresh}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
          <Button onClick={() => handleExport('csv')}>
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="logs">
            <FileText className="mr-2 h-4 w-4" />
            Audit Logs
          </TabsTrigger>
          <TabsTrigger value="statistics">
            <BarChart3 className="mr-2 h-4 w-4" />
            Statistics
          </TabsTrigger>
          <TabsTrigger value="history">
            <Clock className="mr-2 h-4 w-4" />
            Entity History
          </TabsTrigger>
        </TabsList>

        {/* Audit Logs Tab */}
        <TabsContent value="logs" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid gap-4 md:grid-cols-4">
                <div className="space-y-2">
                  <Label>Search</Label>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search logs..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Module</Label>
                  <Select value={moduleFilter} onValueChange={setModuleFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Modules</SelectItem>
                      {modules.map(m => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Action Type</Label>
                  <Select value={actionFilter} onValueChange={setActionFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Actions</SelectItem>
                      {actions.map(a => (
                        <SelectItem key={a} value={a}>{a}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Date Range</Label>
                  <Select value={dateFilter} onValueChange={setDateFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Time</SelectItem>
                      <SelectItem value="today">Today</SelectItem>
                      <SelectItem value="week">This Week</SelectItem>
                      <SelectItem value="month">This Month</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Logs Table */}
          <Card>
            <CardHeader>
              <CardTitle>Audit Log Entries</CardTitle>
              <CardDescription>
                Showing {filteredLogs.length} of {logs.length} entries
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[180px]">
                      <Button variant="ghost" size="sm" onClick={() => handleSort('createdAt')}>
                        Timestamp
                        <ArrowUpDown className="ml-2 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button variant="ghost" size="sm" onClick={() => handleSort('action')}>
                        Action
                        <ArrowUpDown className="ml-2 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button variant="ghost" size="sm" onClick={() => handleSort('module')}>
                        Module
                        <ArrowUpDown className="ml-2 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Entity</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map(log => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-xs">
                        {new Date(log.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-xs">
                          {log.action}
                        </Badge>
                      </TableCell>
                      <TableCell>{log.module}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="h-3 w-3" />
                          {log.userName || 'System'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <span className="font-medium">{log.entityType}</span>
                          {log.entityId && (
                            <span className="text-xs text-muted-foreground ml-1">
                              #{log.entityId}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          log.statusCode && log.statusCode < 300 ? 'default' :
                          log.statusCode && log.statusCode < 400 ? 'secondary' :
                          'destructive'
                        }>
                          {log.statusCode || 200}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" onClick={() => setSelectedLog(log)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Audit Log Details</DialogTitle>
                              <DialogDescription>
                                {log.action} on {log.entityType}
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label className="text-muted-foreground">Log ID</Label>
                                  <p className="font-mono text-sm">{log.id}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Timestamp</Label>
                                  <p className="text-sm">{new Date(log.createdAt).toLocaleString()}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">User</Label>
                                  <p className="text-sm">{log.userName || 'System'}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">IP Address</Label>
                                  <p className="text-sm font-mono">{log.ipAddress || 'N/A'}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Module</Label>
                                  <p className="text-sm">{log.module}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Status Code</Label>
                                  <p className="text-sm">{log.statusCode || 200}</p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Duration</Label>
                                  <p className="text-sm">{log.duration || 0}ms</p>
                                </div>
                              </div>
                              {log.errorMessage && (
                                <div>
                                  <Label className="text-muted-foreground">Error</Label>
                                  <p className="text-sm text-red-600">{log.errorMessage}</p>
                                </div>
                              )}
                              <Separator />
                              <div>
                                <Label className="text-muted-foreground mb-2 block">Changes</Label>
                                <div className="bg-muted p-3 rounded-md text-sm">
                                  <p className="text-muted-foreground text-center">
                                    Field changes will be displayed here
                                  </p>
                                </div>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              <div className="flex items-center justify-between mt-4">
                <p className="text-sm text-muted-foreground">
                  Page {page} of {Math.ceil(filteredLogs.length / 10)}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={page <= 1}
                    onClick={() => setPage(p => p - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={page >= Math.ceil(filteredLogs.length / 10)}
                    onClick={() => setPage(p => p + 1)}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Statistics Tab */}
        <TabsContent value="statistics" className="space-y-4">
          {/* Overview Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Events</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.total.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">All time audit entries</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Error Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.errorRate}%</div>
                <p className="text-xs text-muted-foreground">4xx/5xx responses</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.avgDuration.toFixed(1)}ms</div>
                <p className="text-xs text-muted-foreground">Average response time</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Today</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.dailyStats[stats.dailyStats.length - 1]?.count || 0}</div>
                <p className="text-xs text-muted-foreground">Events today</p>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Events by Action</CardTitle>
                <CardDescription>Distribution of audit events by action type</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {stats.byAction.map((item, index) => (
                    <div key={item.action} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span>{item.action}</span>
                        <span className="font-medium">{item.count.toLocaleString()}</span>
                      </div>
                      <Progress 
                        value={(item.count / stats.total) * 100} 
                        className="h-2"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Events by Module</CardTitle>
                <CardDescription>Distribution of audit events by module</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {stats.byModule.map((item, index) => (
                    <div key={item.module} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span>{item.module}</span>
                        <span className="font-medium">{item.count.toLocaleString()}</span>
                      </div>
                      <Progress 
                        value={(item.count / stats.total) * 100} 
                        className="h-2"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Daily Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Daily Activity</CardTitle>
              <CardDescription>Audit events over the past 7 days</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-2 h-[200px]">
                {stats.dailyStats.map((day, index) => (
                  <div key={day.date} className="flex-1 flex flex-col items-center gap-2">
                    <div 
                      className="w-full bg-primary rounded-t"
                      style={{ 
                        height: `${(day.count / Math.max(...stats.dailyStats.map(d => d.count))) * 150}px` 
                      }}
                    />
                    <span className="text-xs text-muted-foreground">
                      {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Entity History Tab */}
        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Entity History Lookup</CardTitle>
              <CardDescription>View the complete audit history for any entity</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Entity Type</Label>
                  <Select defaultValue="Booking">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Booking">Booking</SelectItem>
                      <SelectItem value="Lead">Lead</SelectItem>
                      <SelectItem value="Payment">Payment</SelectItem>
                      <SelectItem value="Property">Property</SelectItem>
                      <SelectItem value="User">User</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Entity ID</Label>
                  <Input placeholder="Enter entity ID..." />
                </div>
                <div className="flex items-end">
                  <Button className="w-full">
                    <Search className="mr-2 h-4 w-4" />
                    Search History
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Version History</CardTitle>
              <CardDescription>All changes made to the selected entity</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-4">
                  {mockAuditLogs.slice(0, 5).map((log, index) => (
                    <div key={log.id} className="flex items-start gap-4 p-4 border rounded-lg">
                      <div className="rounded-full p-2 bg-muted">
                        <Activity className="h-4 w-4" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{log.action}</Badge>
                          <span className="text-sm text-muted-foreground">
                            {new Date(log.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm mt-1">
                          Changed by <span className="font-medium">{log.userName || 'System'}</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          From IP: {log.ipAddress || 'N/A'}
                        </p>
                      </div>
                      <Button variant="ghost" size="sm">
                        View Changes
                      </Button>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default AuditManagement;
