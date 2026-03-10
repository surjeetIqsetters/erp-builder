'use client';

/**
 * Tally Integration Dashboard Component
 * 
 * Features:
 * - Configuration management (connection, sync settings)
 * - Manual sync controls for Payments, Invoices, Receipts
 * - Sync history and status tracking
 * - Ledger mapping management
 * - Real-time sync statistics
 * 
 * Architecture:
 * - Problem: Double entry of financial data, manual reconciliation
 * - Users: Finance Managers, Accountants
 * - API: /api/tally/sync
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
  Button, Badge, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Separator, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Tabs, TabsContent, TabsList, TabsTrigger,
  Alert, AlertDescription, AlertTitle,
  Progress, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
  Switch, ScrollArea,
} from '@/components/ui';
import {
  RefreshCw, CheckCircle2, XCircle, Clock, AlertTriangle, Settings,
  ArrowRightLeft, Play, Pause, Download, Upload, Database, Server,
  TrendingUp, Activity, Calendar, IndianRupee, Link, Unlink,
  FileText, Receipt, CreditCard, Building2, Zap, Eye,
} from 'lucide-react';
import { format } from 'date-fns';

// Types
interface TallyConfig {
  id: string;
  tallyHost: string;
  tallyPort: number;
  companyName: string;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
  lastSyncAt: string | null;
  syncPayments: boolean;
  syncInvoices: boolean;
  syncReceipts: boolean;
  syncJournals: boolean;
  gstin: string | null;
  isActive: boolean;
}

interface TallySync {
  id: string;
  syncId: string;
  syncType: string;
  syncDirection: string;
  erpEntityType: string;
  erpEntityId: string;
  tallyVoucherType: string | null;
  tallyVoucherNumber: string | null;
  amount: number;
  status: string;
  errorMessage: string | null;
  syncedAt: string | null;
  createdAt: string;
}

interface SyncStats {
  totalSynced: number;
  totalAmount: number;
  pendingCount: number;
  lastSyncAt: string | null;
}

interface LedgerMapping {
  id: string;
  entityType: string;
  erpAccountType: string;
  tallyLedgerName: string;
  tallyGroup: string | null;
  gstRate: number | null;
  isActive: boolean;
}

// Status configurations
const statusConfig: Record<string, { color: string; icon: typeof CheckCircle2; label: string }> = {
  PENDING: { color: 'bg-yellow-100 text-yellow-800', icon: Clock, label: 'Pending' },
  SYNCED: { color: 'bg-green-100 text-green-800', icon: CheckCircle2, label: 'Synced' },
  FAILED: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Failed' },
  CONFLICT: { color: 'bg-orange-100 text-orange-800', icon: AlertTriangle, label: 'Conflict' },
};

const syncTypeConfig: Record<string, { label: string; icon: typeof CreditCard }> = {
  PAYMENT: { label: 'Payment', icon: IndianRupee },
  INVOICE: { label: 'Invoice', icon: FileText },
  RECEIPT: { label: 'Receipt', icon: Receipt },
  JOURNAL: { label: 'Journal', icon: FileText },
};

export function TallyIntegrationDashboard() {
  // State
  const [config, setConfig] = useState<TallyConfig | null>(null);
  const [syncRecords, setSyncRecords] = useState<TallySync[]>([]);
  const [stats, setStats] = useState<SyncStats | null>(null);
  const [mappings, setMappings] = useState<LedgerMapping[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

  // Dialogs
  const [showConfigDialog, setShowConfigDialog] = useState(false);
  const [showMappingDialog, setShowMappingDialog] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState<string | null>(null);

  // Config form
  const [configForm, setConfigForm] = useState({
    tallyHost: 'localhost',
    tallyPort: 9000,
    companyName: '',
    autoSyncEnabled: false,
    syncIntervalMinutes: 60,
    syncPayments: true,
    syncInvoices: true,
    syncReceipts: true,
    syncJournals: false,
    gstin: '',
  });

  // Mapping form
  const [mappingForm, setMappingForm] = useState({
    entityType: 'CUSTOMER',
    erpAccountType: 'RECEIVABLE',
    tallyLedgerName: '',
    tallyGroup: 'Sundry Debtors',
    gstRate: 18,
  });

  // Fetch data
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/tally/sync', {
        credentials: 'include',
      });

      const data = await response.json();
      if (data.success) {
        setConfig(data.data.config);
        setSyncRecords(data.data.syncRecords);
        setStats(data.data.stats);
        
        if (data.data.config) {
          setConfigForm({
            tallyHost: data.data.config.tallyHost,
            tallyPort: data.data.config.tallyPort,
            companyName: data.data.config.companyName,
            autoSyncEnabled: data.data.config.autoSyncEnabled,
            syncIntervalMinutes: data.data.config.syncIntervalMinutes,
            syncPayments: data.data.config.syncPayments,
            syncInvoices: data.data.config.syncInvoices,
            syncReceipts: data.data.config.syncReceipts,
            syncJournals: data.data.config.syncJournals,
            gstin: data.data.config.gstin || '',
          });
        }
      }
    } catch (err) {
      setError('Failed to fetch Tally data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle sync
  const handleSync = async (syncType: string) => {
    try {
      setSyncing(syncType);
      const response = await fetch('/api/tally/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          syncType,
          syncDirection: 'TO_TALLY',
          mode: 'BATCH',
        }),
      });

      const data = await response.json();
      if (data.success) {
        fetchData();
      } else {
        setError(data.error || 'Sync failed');
      }
    } catch (err) {
      setError('Network error during sync');
    } finally {
      setSyncing(null);
    }
  };

  // Save config
  const handleSaveConfig = async () => {
    try {
      setSaving(true);
      // In production, this would call a config update API
      setShowConfigDialog(false);
      fetchData();
    } catch (err) {
      setError('Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Tally Integration</h2>
          <p className="text-muted-foreground">
            Synchronize financial data with Tally.ERP 9 / Tally Prime
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setShowConfigDialog(true)}>
            <Settings className="mr-2 h-4 w-4" />Configure
          </Button>
          <Button variant="outline" onClick={fetchData}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Synced</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalSynced || 0}</div>
            <p className="text-xs text-muted-foreground">Records synchronized</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Amount</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats?.totalAmount || 0)}</div>
            <p className="text-xs text-muted-foreground">Synced to Tally</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats?.pendingCount || 0}</div>
            <p className="text-xs text-muted-foreground">Awaiting sync</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Sync</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.lastSyncAt ? format(new Date(stats.lastSyncAt), 'dd MMM') : 'Never'}
            </div>
            <p className="text-xs text-muted-foreground">
              {stats?.lastSyncAt ? format(new Date(stats.lastSyncAt), 'hh:mm a') : 'No sync yet'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Connection Status */}
      {config && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${config.isActive ? 'bg-green-100' : 'bg-red-100'}`}>
                  <Server className={`h-5 w-5 ${config.isActive ? 'text-green-600' : 'text-red-600'}`} />
                </div>
                <div>
                  <p className="font-medium">{config.companyName}</p>
                  <p className="text-sm text-muted-foreground">
                    {config.tallyHost}:{config.tallyPort}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                {config.autoSyncEnabled && (
                  <Badge variant="outline" className="gap-1">
                    <Zap className="h-3 w-3" /> Auto-sync every {config.syncIntervalMinutes}m
                  </Badge>
                )}
                <Badge className={config.isActive ? 'bg-green-600' : 'bg-red-600'}>
                  {config.isActive ? 'Connected' : 'Disconnected'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="sync">Sync Controls</TabsTrigger>
          <TabsTrigger value="history">Sync History</TabsTrigger>
          <TabsTrigger value="mappings">Ledger Mappings</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Sync Scope</CardTitle>
                <CardDescription>What data is synchronized with Tally</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <IndianRupee className="h-4 w-4" />
                    <span>Payments</span>
                  </div>
                  <Switch checked={config?.syncPayments} disabled />
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    <span>Invoices</span>
                  </div>
                  <Switch checked={config?.syncInvoices} disabled />
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Receipt className="h-4 w-4" />
                    <span>Receipts</span>
                  </div>
                  <Switch checked={config?.syncReceipts} disabled />
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    <span>Journals</span>
                  </div>
                  <Switch checked={config?.syncJournals} disabled />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Activity</CardTitle>
                <CardDescription>Last 5 sync operations</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[200px]">
                  {syncRecords.slice(0, 5).map((record) => {
                    const status = statusConfig[record.status] || statusConfig.PENDING;
                    const StatusIcon = status.icon;
                    return (
                      <div key={record.id} className="flex items-center gap-3 py-2 border-b last:border-0">
                        <StatusIcon className={`h-4 w-4 ${status.color.split(' ')[0]}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{record.syncType}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(record.createdAt), 'dd MMM hh:mm a')}
                          </p>
                        </div>
                        <span className="text-sm font-medium">{formatCurrency(record.amount)}</span>
                      </div>
                    );
                  })}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Sync Controls Tab */}
        <TabsContent value="sync" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {Object.entries(syncTypeConfig).map(([key, { label, icon: Icon }]) => (
              <Card key={key}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Icon className="h-4 w-4" />
                    {label}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Button 
                    className="w-full" 
                    onClick={() => handleSync(key)}
                    disabled={syncing !== null}
                  >
                    {syncing === key ? (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        Syncing...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        Sync to Tally
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Batch Sync</CardTitle>
              <CardDescription>Synchronize all pending records at once</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-4">
              <Button onClick={() => handleSync('PAYMENT')} disabled={syncing !== null}>
                <ArrowRightLeft className="mr-2 h-4 w-4" />
                Sync All Payments
              </Button>
              <Button variant="outline" onClick={() => handleSync('INVOICE')} disabled={syncing !== null}>
                <ArrowRightLeft className="mr-2 h-4 w-4" />
                Sync All Invoices
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sync History Tab */}
        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sync ID</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Direction</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Tally Voucher</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        Loading...
                      </TableCell>
                    </TableRow>
                  ) : syncRecords.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No sync records found
                      </TableCell>
                    </TableRow>
                  ) : (
                    syncRecords.map((record) => {
                      const status = statusConfig[record.status] || statusConfig.PENDING;
                      const StatusIcon = status.icon;
                      return (
                        <TableRow key={record.id}>
                          <TableCell className="font-mono text-xs">{record.syncId}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{record.syncType}</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              {record.syncDirection === 'TO_TALLY' ? (
                                <><Upload className="h-3 w-3" /> To Tally</>
                              ) : (
                                <><Download className="h-3 w-3" /> From Tally</>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{formatCurrency(record.amount)}</TableCell>
                          <TableCell>
                            <Badge className={status.color}>
                              <StatusIcon className="mr-1 h-3 w-3" />
                              {status.label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {record.tallyVoucherNumber ? (
                              <span className="font-mono text-xs">{record.tallyVoucherNumber}</span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {format(new Date(record.createdAt), 'dd MMM yyyy')}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {format(new Date(record.createdAt), 'hh:mm a')}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Ledger Mappings Tab */}
        <TabsContent value="mappings" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-medium">Ledger Mappings</h3>
              <p className="text-sm text-muted-foreground">
                Map ERP accounts to Tally ledgers for accurate sync
              </p>
            </div>
            <Button onClick={() => setShowMappingDialog(true)}>
              <Link className="mr-2 h-4 w-4" />Add Mapping
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Entity Type</TableHead>
                    <TableHead>ERP Account</TableHead>
                    <TableHead>Tally Ledger</TableHead>
                    <TableHead>Tally Group</TableHead>
                    <TableHead>GST Rate</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mappings.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No mappings configured. Add mappings to enable accurate sync.
                      </TableCell>
                    </TableRow>
                  ) : (
                    mappings.map((mapping) => (
                      <TableRow key={mapping.id}>
                        <TableCell>{mapping.entityType}</TableCell>
                        <TableCell>{mapping.erpAccountType}</TableCell>
                        <TableCell className="font-medium">{mapping.tallyLedgerName}</TableCell>
                        <TableCell>{mapping.tallyGroup || '-'}</TableCell>
                        <TableCell>{mapping.gstRate ? `${mapping.gstRate}%` : '-'}</TableCell>
                        <TableCell>
                          <Badge className={mapping.isActive ? 'bg-green-600' : 'bg-gray-400'}>
                            {mapping.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Configuration Dialog */}
      <Dialog open={showConfigDialog} onOpenChange={setShowConfigDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Tally Configuration</DialogTitle>
            <DialogDescription>
              Configure connection to Tally.ERP 9 or Tally Prime
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="host">Tally Host</Label>
                <Input
                  id="host"
                  value={configForm.tallyHost}
                  onChange={(e) => setConfigForm({ ...configForm, tallyHost: e.target.value })}
                  placeholder="localhost"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="port">Port</Label>
                <Input
                  id="port"
                  type="number"
                  value={configForm.tallyPort}
                  onChange={(e) => setConfigForm({ ...configForm, tallyPort: parseInt(e.target.value) })}
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="company">Company Name</Label>
              <Input
                id="company"
                value={configForm.companyName}
                onChange={(e) => setConfigForm({ ...configForm, companyName: e.target.value })}
                placeholder="Company name in Tally"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="gstin">GSTIN (Optional)</Label>
              <Input
                id="gstin"
                value={configForm.gstin}
                onChange={(e) => setConfigForm({ ...configForm, gstin: e.target.value })}
                placeholder="22AAAAA0000A1Z5"
              />
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div>
                <Label>Auto Sync</Label>
                <p className="text-xs text-muted-foreground">Automatically sync at intervals</p>
              </div>
              <Switch
                checked={configForm.autoSyncEnabled}
                onCheckedChange={(checked) => setConfigForm({ ...configForm, autoSyncEnabled: checked })}
              />
            </div>

            {configForm.autoSyncEnabled && (
              <div className="grid gap-2">
                <Label>Sync Interval (minutes)</Label>
                <Select
                  value={configForm.syncIntervalMinutes.toString()}
                  onValueChange={(v) => setConfigForm({ ...configForm, syncIntervalMinutes: parseInt(v) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 minutes</SelectItem>
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="60">1 hour</SelectItem>
                    <SelectItem value="120">2 hours</SelectItem>
                    <SelectItem value="360">6 hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <Separator />

            <div className="space-y-2">
              <Label>Sync Scope</Label>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center justify-between border rounded p-2">
                  <span className="text-sm">Payments</span>
                  <Switch
                    checked={configForm.syncPayments}
                    onCheckedChange={(checked) => setConfigForm({ ...configForm, syncPayments: checked })}
                  />
                </div>
                <div className="flex items-center justify-between border rounded p-2">
                  <span className="text-sm">Invoices</span>
                  <Switch
                    checked={configForm.syncInvoices}
                    onCheckedChange={(checked) => setConfigForm({ ...configForm, syncInvoices: checked })}
                  />
                </div>
                <div className="flex items-center justify-between border rounded p-2">
                  <span className="text-sm">Receipts</span>
                  <Switch
                    checked={configForm.syncReceipts}
                    onCheckedChange={(checked) => setConfigForm({ ...configForm, syncReceipts: checked })}
                  />
                </div>
                <div className="flex items-center justify-between border rounded p-2">
                  <span className="text-sm">Journals</span>
                  <Switch
                    checked={configForm.syncJournals}
                    onCheckedChange={(checked) => setConfigForm({ ...configForm, syncJournals: checked })}
                  />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfigDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveConfig} disabled={saving}>
              {saving ? 'Saving...' : 'Save Configuration'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mapping Dialog */}
      <Dialog open={showMappingDialog} onOpenChange={setShowMappingDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Ledger Mapping</DialogTitle>
            <DialogDescription>
              Map an ERP account to a Tally ledger
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid gap-2">
              <Label>Entity Type</Label>
              <Select
                value={mappingForm.entityType}
                onValueChange={(v) => setMappingForm({ ...mappingForm, entityType: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CUSTOMER">Customer</SelectItem>
                  <SelectItem value="VENDOR">Vendor</SelectItem>
                  <SelectItem value="EMPLOYEE">Employee</SelectItem>
                  <SelectItem value="PROJECT">Project</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>ERP Account Type</Label>
              <Select
                value={mappingForm.erpAccountType}
                onValueChange={(v) => setMappingForm({ ...mappingForm, erpAccountType: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="RECEIVABLE">Receivable</SelectItem>
                  <SelectItem value="PAYABLE">Payable</SelectItem>
                  <SelectItem value="REVENUE">Revenue</SelectItem>
                  <SelectItem value="EXPENSE">Expense</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>Tally Ledger Name</Label>
              <Input
                value={mappingForm.tallyLedgerName}
                onChange={(e) => setMappingForm({ ...mappingForm, tallyLedgerName: e.target.value })}
                placeholder="Ledger name in Tally"
              />
            </div>

            <div className="grid gap-2">
              <Label>Tally Group</Label>
              <Select
                value={mappingForm.tallyGroup}
                onValueChange={(v) => setMappingForm({ ...mappingForm, tallyGroup: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Sundry Debtors">Sundry Debtors</SelectItem>
                  <SelectItem value="Sundry Creditors">Sundry Creditors</SelectItem>
                  <SelectItem value="Sales Accounts">Sales Accounts</SelectItem>
                  <SelectItem value="Purchase Accounts">Purchase Accounts</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>GST Rate (%)</Label>
              <Input
                type="number"
                value={mappingForm.gstRate}
                onChange={(e) => setMappingForm({ ...mappingForm, gstRate: parseFloat(e.target.value) })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMappingDialog(false)}>
              Cancel
            </Button>
            <Button onClick={() => setShowMappingDialog(false)}>
              Add Mapping
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive" className="fixed bottom-4 right-4 max-w-md">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

export default TallyIntegrationDashboard;
