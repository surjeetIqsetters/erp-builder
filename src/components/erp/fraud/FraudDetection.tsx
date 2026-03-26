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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertTriangle, Search, Plus, Filter, MoreHorizontal, Eye, Edit, Trash2,
  Phone, Mail, Shield, AlertCircle, CheckCircle, Clock, AlertOctagon,
  TrendingUp, TrendingDown, Activity, UserX, FileWarning, Ban, Flag,
  DollarSign, Calendar, User, ChevronDown, ArrowUpDown, XCircle, Loader2
} from 'lucide-react';
import { useFraudAlerts } from '@/hooks/use-erp-api';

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

// Mock fraud alerts data
const mockFraudAlerts = [
  { id: 'FR001', type: 'SUSPICIOUS_PAYMENT', severity: 'HIGH', customer: 'Ramesh Kumar', booking: 'BKG-2024-0156', amount: 15000000, description: 'Multiple high-value payments from different accounts', status: 'OPEN', createdAt: '2024-03-18', assignedTo: 'Risk Team' },
  { id: 'FR002', type: 'IDENTITY_MISMATCH', severity: 'CRITICAL', customer: 'Ananya Singh', booking: 'BKG-2024-0189', amount: 8500000, description: 'KYC documents show different person in photograph', status: 'UNDER_REVIEW', createdAt: '2024-03-17', assignedTo: 'Compliance Team' },
  { id: 'FR003', type: 'RAPID_BOOKINGS', severity: 'MEDIUM', customer: 'Vikram Enterprises', booking: 'Multiple', amount: 45000000, description: '5 bookings within 48 hours from same entity', status: 'ESCALATED', createdAt: '2024-03-16', assignedTo: 'Senior Manager' },
  { id: 'FR004', type: 'PAYMENT_BOUNCE', severity: 'LOW', customer: 'Sunita Reddy', booking: 'BKG-2024-0201', amount: 2500000, description: 'Booking amount cheque bounced twice', status: 'RESOLVED', createdAt: '2024-03-15', assignedTo: 'Accounts Team' },
  { id: 'FR005', type: 'DOCUMENT_TAMPERING', severity: 'CRITICAL', customer: 'Mohan Das', booking: 'BKG-2024-0178', amount: 12000000, description: 'PAN card appears to be digitally altered', status: 'OPEN', createdAt: '2024-03-14', assignedTo: 'Legal Team' },
  { id: 'FR006', type: 'BLACKLISTED_ENTITY', severity: 'CRITICAL', customer: 'Global Traders LLP', booking: 'BKG-2024-0225', amount: 28000000, description: 'Company found in RBI blacklist database', status: 'UNDER_REVIEW', createdAt: '2024-03-13', assignedTo: 'Compliance Team' },
  { id: 'FR007', type: 'UNUSUAL_PATTERN', severity: 'MEDIUM', customer: 'Priya Venkatesh', booking: 'BKG-2024-0198', amount: 9800000, description: 'Booking pattern matches known fraud schemes', status: 'OPEN', createdAt: '2024-03-12', assignedTo: 'Risk Team' },
  { id: 'FR008', type: 'SUSPICIOUS_PAYMENT', severity: 'HIGH', customer: 'Arjun Nair', booking: 'BKG-2024-0245', amount: 18500000, description: 'Payment received from offshore account', status: 'ESCALATED', createdAt: '2024-03-11', assignedTo: 'Senior Manager' },
];

// Stats data
const fraudStats = [
  { label: 'Total Alerts', value: 47, icon: AlertTriangle, color: 'amber', change: '+5' },
  { label: 'Critical', value: 8, icon: AlertOctagon, color: 'red', change: '+2' },
  { label: 'Open Cases', value: 23, icon: Clock, color: 'blue', change: '+3' },
  { label: 'Resolved', value: 24, icon: CheckCircle, color: 'green', change: '+8' },
];

// Risk distribution
const riskDistribution = [
  { level: 'Critical', count: 8, color: 'bg-red-500' },
  { level: 'High', count: 12, color: 'bg-orange-500' },
  { level: 'Medium', count: 15, color: 'bg-yellow-500' },
  { level: 'Low', count: 12, color: 'bg-green-500' },
];

export default function FraudDetection() {
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedAlert, setSelectedAlert] = useState<typeof mockFraudAlerts[0] | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [investigateOpen, setInvestigateOpen] = useState(false);
  const [alerts, setAlerts] = useState(mockFraudAlerts);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from API
  const { data: fraudData, isLoading } = useFraudAlerts({
    severity: severityFilter !== 'all' ? severityFilter : undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    limit: 50
  });

  // Update data when API loads
  React.useEffect(() => {
    if (fraudData?.alerts) {
      const mappedAlerts = fraudData.alerts.map((alert: { 
        id: string; 
        type: string; 
        severity: string; 
        description: string; 
        status: string; 
        createdAt: string;
        relatedId?: string;
        relatedType?: string;
      }) => ({
        id: alert.id,
        type: alert.type,
        severity: alert.severity,
        customer: 'Customer',
        booking: alert.relatedId || 'N/A',
        amount: 0,
        description: alert.description,
        status: alert.status,
        createdAt: alert.createdAt,
        assignedTo: 'Risk Team',
      }));
      setAlerts(mappedAlerts);
      setUseRealData(true);
    }
  }, [fraudData]);

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  // Filter alerts
  const filteredAlerts = alerts.filter((alert: { customer: string; id: string; type: string; severity: string; status: string }) => {
    const matchesSearch = alert.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          alert.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          alert.type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSeverity = severityFilter === 'all' || alert.severity === severityFilter;
    const matchesStatus = statusFilter === 'all' || alert.status === statusFilter;
    return matchesSearch && matchesSeverity && matchesStatus;
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'HIGH': return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'LOW': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN': return 'status-new';
      case 'UNDER_REVIEW': return 'status-pending';
      case 'ESCALATED': return 'status-negotiation';
      case 'RESOLVED': return 'status-completed';
      default: return 'status-pending';
    }
  };

  const getTypeLabel = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {fraudStats.map((stat, idx) => (
          <Card key={idx} className="card-hover">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {stat.value}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">{stat.change} this week</p>
                </div>
                <div className={cn(
                  "p-3 rounded-xl",
                  stat.color === 'amber' && "stat-gradient-amber",
                  stat.color === 'red' && "stat-gradient-rose",
                  stat.color === 'blue' && "stat-gradient-blue",
                  stat.color === 'green' && "stat-gradient-green"
                )}>
                  <stat.icon className={cn(
                    "h-5 w-5",
                    stat.color === 'amber' && "text-amber-600",
                    stat.color === 'red' && "text-red-600",
                    stat.color === 'blue' && "text-blue-600",
                    stat.color === 'green' && "text-green-600"
                  )} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Risk Distribution */}
      <Card>
        <CardHeader>
          <CardTitle>Risk Distribution</CardTitle>
          <CardDescription>Alerts by severity level</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-4 h-32">
            {riskDistribution.map((risk, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                <div 
                  className={cn("w-full rounded-t transition-all", risk.color)}
                  style={{ height: `${(risk.count / 15) * 100}px` }}
                />
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{risk.level}</span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">{risk.count}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by ID, customer, or type..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severity</SelectItem>
                <SelectItem value="CRITICAL">Critical</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="OPEN">Open</SelectItem>
                <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                <SelectItem value="ESCALATED">Escalated</SelectItem>
                <SelectItem value="RESOLVED">Resolved</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline">
              <Filter className="h-4 w-4 mr-2" />
              More Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{filteredAlerts.length} fraud alerts found</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            Export Report
          </Button>
          <Button variant="outline" size="sm">
            Configure Rules
          </Button>
        </div>
      </div>

      {/* Alerts Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-gray-200 dark:border-gray-700">
                <TableHead className="text-gray-500 font-medium">Alert ID</TableHead>
                <TableHead className="text-gray-500 font-medium">Type</TableHead>
                <TableHead className="text-gray-500 font-medium">Customer</TableHead>
                <TableHead className="text-gray-500 font-medium">Amount</TableHead>
                <TableHead className="text-gray-500 font-medium">Severity</TableHead>
                <TableHead className="text-gray-500 font-medium">Status</TableHead>
                <TableHead className="text-gray-500 font-medium">Assigned To</TableHead>
                <TableHead className="text-gray-500 font-medium">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAlerts.map((alert) => (
                <TableRow key={alert.id} className="table-row-hover border-b border-gray-100 dark:border-gray-800">
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <AlertTriangle className={cn(
                        "h-4 w-4",
                        alert.severity === 'CRITICAL' && "text-red-500",
                        alert.severity === 'HIGH' && "text-orange-500",
                        alert.severity === 'MEDIUM' && "text-yellow-500",
                        alert.severity === 'LOW' && "text-green-500"
                      )} />
                      <span className="font-medium text-gray-900 dark:text-white">{alert.id}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{getTypeLabel(alert.type)}</p>
                      <p className="text-xs text-gray-500">{alert.booking}</p>
                    </div>
                  </TableCell>
                  <TableCell className="text-gray-600 dark:text-gray-300">{alert.customer}</TableCell>
                  <TableCell className="font-medium text-gray-900 dark:text-white">
                    {formatCurrency(alert.amount)}
                  </TableCell>
                  <TableCell>
                    <Badge className={getSeverityColor(alert.severity)}>{alert.severity}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(alert.status)}>{alert.status.replace('_', ' ')}</Badge>
                  </TableCell>
                  <TableCell className="text-gray-600 dark:text-gray-300">{alert.assignedTo}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => { setSelectedAlert(alert); setDetailOpen(true); }}>
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setSelectedAlert(alert); setInvestigateOpen(true); }}>
                          <Search className="h-4 w-4 mr-2" />
                          Investigate
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Flag className="h-4 w-4 mr-2" />
                          Escalate
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem>
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Mark Resolved
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Alert Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Fraud Alert - {selectedAlert?.id}
            </DialogTitle>
          </DialogHeader>
          {selectedAlert && (
            <div className="space-y-6">
              {/* Status Badges */}
              <div className="flex flex-wrap gap-2">
                <Badge className={getSeverityColor(selectedAlert.severity)}>{selectedAlert.severity}</Badge>
                <Badge className={getStatusColor(selectedAlert.status)}>{selectedAlert.status.replace('_', ' ')}</Badge>
              </div>

              {/* Details */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Customer</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAlert.customer}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Booking</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAlert.booking}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Amount Involved</p>
                  <p className="font-medium text-gray-900 dark:text-white">{formatCurrency(selectedAlert.amount)}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Assigned To</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedAlert.assignedTo}</p>
                </div>
              </div>

              {/* Description */}
              <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800">
                <p className="text-sm font-medium text-red-700 dark:text-red-400 mb-1">Alert Description</p>
                <p className="text-sm text-red-600 dark:text-red-300">{selectedAlert.description}</p>
              </div>

              {/* Timeline */}
              <div className="text-sm text-gray-500">
                <p>Alert raised on: {formatDate(selectedAlert.createdAt)}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailOpen(false)}>Close</Button>
            <Button variant="destructive" onClick={() => { setDetailOpen(false); setInvestigateOpen(true); }}>
              <Search className="h-4 w-4 mr-2" />
              Investigate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Investigation Dialog */}
      <Dialog open={investigateOpen} onOpenChange={setInvestigateOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Investigation Notes</DialogTitle>
            <DialogDescription>Add investigation findings for {selectedAlert?.id}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Investigation Status</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="pending_info">Pending Information</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="false_positive">False Positive</SelectItem>
                  <SelectItem value="confirmed_fraud">Confirmed Fraud</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Action Taken</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select action" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Action Required</SelectItem>
                  <SelectItem value="hold_booking">Hold Booking</SelectItem>
                  <SelectItem value="freeze_payment">Freeze Payment</SelectItem>
                  <SelectItem value="request_docs">Request Additional Documents</SelectItem>
                  <SelectItem value="legal_action">Initiate Legal Action</SelectItem>
                  <SelectItem value="report_authorities">Report to Authorities</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Investigation Notes</Label>
              <Textarea placeholder="Document your findings and actions taken..." rows={4} />
            </div>
            <div className="space-y-2">
              <Label>Escalate To</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select team member" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manager">Senior Manager</SelectItem>
                  <SelectItem value="legal">Legal Team</SelectItem>
                  <SelectItem value="compliance">Compliance Team</SelectItem>
                  <SelectItem value="risk">Risk Committee</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInvestigateOpen(false)}>Cancel</Button>
            <Button onClick={() => setInvestigateOpen(false)}>Submit Investigation</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
