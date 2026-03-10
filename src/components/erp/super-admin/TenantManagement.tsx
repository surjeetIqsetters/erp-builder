'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
  Button, Input, Badge, Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogDescription, DialogFooter, Select, Label,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  Progress, ScrollArea, Avatar, Separator, Switch, DropdownMenu,
  DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui';
import {
  Building2, Users, Search, Filter, Plus, MoreVertical, Eye,
  Edit, Trash2, Settings, Key, Mail, Phone, Globe, Calendar,
  DollarSign, Activity, Server, Database, Shield, CheckCircle,
  XCircle, AlertTriangle, Pause, Play, RefreshCw, Download,
  ExternalLink, Copy, Clock, TrendingUp, TrendingDown, FileText,
} from 'lucide-react';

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

// Status colors
const STATUS_COLORS: Record<string, string> = {
  TRIAL: 'bg-blue-500',
  ACTIVE: 'bg-green-500',
  SUSPENDED: 'bg-yellow-500',
  CANCELLED: 'bg-red-500',
  PENDING: 'bg-gray-500',
};

const STATUS_LABELS: Record<string, string> = {
  TRIAL: 'Trial',
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  CANCELLED: 'Cancelled',
  PENDING: 'Pending',
};

export function TenantManagement() {
  const [loading, setLoading] = useState(true);
  const [tenants, setTenants] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [selectedTenant, setSelectedTenant] = useState<any>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [dialogMode, setDialogMode] = useState<'view' | 'create' | 'edit'>('view');
  const [formData, setFormData] = useState<any>({});
  const [saving, setSaving] = useState(false);

  // Fetch tenants
  const fetchTenants = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      if (planFilter) params.set('planId', planFilter);

      const response = await fetch(`/api/super-admin/tenants?${params}`);
      const data = await response.json();
      if (data.success) {
        setTenants(data.data.tenants);
      }
    } catch (error) {
      console.error('Failed to fetch tenants:', error);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, planFilter]);

  // Fetch plans
  const fetchPlans = useCallback(async () => {
    try {
      const response = await fetch('/api/super-admin/plans');
      const data = await response.json();
      if (data.success) {
        setPlans(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch plans:', error);
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchTenants(), fetchPlans()]);
  }, [fetchTenants, fetchPlans]);

  // Handle create tenant
  const handleCreate = () => {
    setFormData({
      name: '',
      slug: '',
      email: '',
      phone: '',
      planId: '',
      billingCycle: 'MONTHLY',
      adminName: '',
      adminEmail: '',
      adminPassword: '',
    });
    setDialogMode('create');
    setShowDialog(true);
  };

  // Handle edit tenant
  const handleEdit = (tenant: any) => {
    setFormData({
      ...tenant,
    });
    setSelectedTenant(tenant);
    setDialogMode('edit');
    setShowDialog(true);
  };

  // Handle view tenant
  const handleView = async (tenant: any) => {
    try {
      const response = await fetch(`/api/super-admin/tenants/${tenant.id}/usage`);
      const data = await response.json();
      if (data.success) {
        setSelectedTenant({ ...tenant, usage: data.data });
        setDialogMode('view');
        setShowDialog(true);
      }
    } catch (error) {
      console.error('Failed to fetch tenant details:', error);
    }
  };

  // Handle suspend/activate tenant
  const handleToggleStatus = async (tenant: any, newStatus: string) => {
    try {
      const response = await fetch(`/api/super-admin/tenants/${tenant.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await response.json();
      if (data.success) {
        fetchTenants();
      }
    } catch (error) {
      console.error('Failed to update tenant:', error);
    }
  };

  // Handle save tenant
  const handleSave = async () => {
    setSaving(true);
    try {
      const url = dialogMode === 'create'
        ? '/api/super-admin/tenants'
        : `/api/super-admin/tenants/${selectedTenant.id}`;
      
      const response = await fetch(url, {
        method: dialogMode === 'create' ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      
      const data = await response.json();
      if (data.success) {
        setShowDialog(false);
        fetchTenants();
      }
    } catch (error) {
      console.error('Failed to save tenant:', error);
    } finally {
      setSaving(false);
    }
  };

  // Stats
  const stats = {
    total: tenants.length,
    active: tenants.filter(t => t.status === 'ACTIVE').length,
    trial: tenants.filter(t => t.status === 'TRIAL').length,
    suspended: tenants.filter(t => t.status === 'SUSPENDED').length,
    mrr: tenants.reduce((sum, t) => sum + (t.mrr || 0), 0),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tenant Management</h1>
          <p className="text-gray-500 dark:text-gray-400">
            Manage all companies and their subscriptions
          </p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Add Tenant
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-gray-500">Total Tenants</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-green-600">{stats.active}</div>
            <p className="text-xs text-gray-500">Active</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-blue-600">{stats.trial}</div>
            <p className="text-xs text-gray-500">On Trial</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-yellow-600">{stats.suspended}</div>
            <p className="text-xs text-gray-500">Suspended</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{formatCurrency(stats.mrr)}</div>
            <p className="text-xs text-gray-500">Total MRR</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search tenants..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <option value="">All Status</option>
              <option value="TRIAL">Trial</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="CANCELLED">Cancelled</option>
            </Select>
            <Select value={planFilter} onValueChange={setPlanFilter}>
              <option value="">All Plans</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
            <Button variant="outline" onClick={() => fetchTenants()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tenants Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Tenants</CardTitle>
          <CardDescription>{tenants.length} companies registered</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[600px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Users</TableHead>
                  <TableHead>Properties</TableHead>
                  <TableHead>MRR</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenants.map((tenant) => (
                  <TableRow key={tenant.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                          <Building2 className="h-5 w-5 text-gray-500" />
                        </div>
                        <div>
                          <p className="font-medium">{tenant.name}</p>
                          <p className="text-xs text-gray-500">{tenant.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{tenant.plan}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={`${STATUS_COLORS[tenant.status]} text-white`}>
                        {STATUS_LABELS[tenant.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>{tenant.users}</TableCell>
                    <TableCell>{tenant.properties}</TableCell>
                    <TableCell>{formatCurrency(tenant.mrr)}</TableCell>
                    <TableCell>{formatDate(tenant.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleView(tenant)}>
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleEdit(tenant)}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Settings className="h-4 w-4 mr-2" />
                            Settings
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {tenant.status === 'ACTIVE' ? (
                            <DropdownMenuItem 
                              onClick={() => handleToggleStatus(tenant, 'SUSPENDED')}
                              className="text-yellow-600"
                            >
                              <Pause className="h-4 w-4 mr-2" />
                              Suspend
                            </DropdownMenuItem>
                          ) : tenant.status === 'SUSPENDED' ? (
                            <DropdownMenuItem 
                              onClick={() => handleToggleStatus(tenant, 'ACTIVE')}
                              className="text-green-600"
                            >
                              <Play className="h-4 w-4 mr-2" />
                              Activate
                            </DropdownMenuItem>
                          ) : null}
                          <DropdownMenuItem className="text-red-600">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Tenant Detail/Create Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {dialogMode === 'create' ? 'Add New Tenant' : 
               dialogMode === 'edit' ? 'Edit Tenant' : 'Tenant Details'}
            </DialogTitle>
            <DialogDescription>
              {dialogMode === 'create' 
                ? 'Create a new company account with admin user'
                : dialogMode === 'edit'
                ? 'Update tenant information'
                : 'View tenant details and usage'}
            </DialogDescription>
          </DialogHeader>

          {dialogMode === 'view' && selectedTenant ? (
            <div className="space-y-6">
              {/* Company Info */}
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                  <Building2 className="h-8 w-8 text-gray-500" />
                </div>
                <div>
                  <h3 className="text-xl font-bold">{selectedTenant.name}</h3>
                  <p className="text-gray-500">{selectedTenant.email}</p>
                </div>
                <Badge className={`${STATUS_COLORS[selectedTenant.status]} text-white ml-auto`}>
                  {STATUS_LABELS[selectedTenant.status]}
                </Badge>
              </div>

              <Separator />

              {/* Quick Stats */}
              <div className="grid grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">{selectedTenant.users}</div>
                  <p className="text-xs text-gray-500">Users</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">{selectedTenant.properties}</div>
                  <p className="text-xs text-gray-500">Properties</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">{selectedTenant.projects}</div>
                  <p className="text-xs text-gray-500">Projects</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">{formatCurrency(selectedTenant.mrr)}</div>
                  <p className="text-xs text-gray-500">MRR</p>
                </div>
              </div>

              <Separator />

              {/* Subscription */}
              <div>
                <h4 className="font-semibold mb-2">Subscription</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Plan:</span>
                    <span className="ml-2">{selectedTenant.plan}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Created:</span>
                    <span className="ml-2">{formatDate(selectedTenant.createdAt)}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => handleEdit(selectedTenant)}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
                {selectedTenant.status === 'ACTIVE' ? (
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      handleToggleStatus(selectedTenant, 'SUSPENDED');
                      setShowDialog(false);
                    }}
                  >
                    <Pause className="h-4 w-4 mr-2" />
                    Suspend
                  </Button>
                ) : selectedTenant.status === 'SUSPENDED' ? (
                  <Button 
                    variant="outline"
                    onClick={() => {
                      handleToggleStatus(selectedTenant, 'ACTIVE');
                      setShowDialog(false);
                    }}
                  >
                    <Play className="h-4 w-4 mr-2" />
                    Activate
                  </Button>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Create/Edit Form */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Company Name *</Label>
                  <Input
                    id="name"
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="ABC Builders Pvt Ltd"
                  />
                </div>
                <div>
                  <Label htmlFor="slug">URL Slug *</Label>
                  <Input
                    id="slug"
                    value={formData.slug || ''}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                    placeholder="abc-builders"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">Company Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="info@abcbuilders.com"
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              {dialogMode === 'create' && (
                <>
                  <Separator />
                  <h4 className="font-semibold">Admin User</h4>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="adminName">Admin Name *</Label>
                      <Input
                        id="adminName"
                        value={formData.adminName || ''}
                        onChange={(e) => setFormData({ ...formData, adminName: e.target.value })}
                        placeholder="John Doe"
                      />
                    </div>
                    <div>
                      <Label htmlFor="adminEmail">Admin Email *</Label>
                      <Input
                        id="adminEmail"
                        type="email"
                        value={formData.adminEmail || ''}
                        onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                        placeholder="john@abcbuilders.com"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="adminPassword">Admin Password *</Label>
                    <Input
                      id="adminPassword"
                      type="password"
                      value={formData.adminPassword || ''}
                      onChange={(e) => setFormData({ ...formData, adminPassword: e.target.value })}
                      placeholder="Minimum 8 characters"
                    />
                  </div>
                </>
              )}

              <Separator />
              <h4 className="font-semibold">Subscription</h4>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="planId">Plan</Label>
                  <Select
                    value={formData.planId || ''}
                    onValueChange={(v) => setFormData({ ...formData, planId: v })}
                  >
                    <option value="">Select Plan</option>
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} - {formatCurrency(p.priceMonthly)}/mo
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="billingCycle">Billing Cycle</Label>
                  <Select
                    value={formData.billingCycle || 'MONTHLY'}
                    onValueChange={(v) => setFormData({ ...formData, billingCycle: v })}
                  >
                    <option value="MONTHLY">Monthly</option>
                    <option value="YEARLY">Yearly (Save ~17%)</option>
                  </Select>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>
              Cancel
            </Button>
            {dialogMode !== 'view' && (
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    {dialogMode === 'create' ? 'Create Tenant' : 'Save Changes'}
                  </>
                )}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default TenantManagement;
