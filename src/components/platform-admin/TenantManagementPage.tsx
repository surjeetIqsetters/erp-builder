'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Building2, Plus, Search, MoreHorizontal, Eye, Edit, Trash2, 
  UserPlus, Settings, Crown, Shield, Users, Activity, TrendingUp,
  CreditCard, Calendar, Mail, Phone, MapPin, AlertTriangle
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';

interface Tenant {
  id: string;
  name: string;
  slug: string;
  email: string;
  phone?: string;
  status: 'TRIAL' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
  maxUsers: number;
  maxProjects: number;
  createdAt: string;
  trialEndsAt?: string;
  subscription?: {
    planName: string;
    billingCycle: string;
    status: string;
    finalAmount: number;
  };
  usersCount: number;
}

// Mock data for demo
const MOCK_TENANTS: Tenant[] = [
  {
    id: '1',
    name: 'ABC Builders Pvt Ltd',
    slug: 'abc-builders',
    email: 'contact@abcbuilders.com',
    phone: '+91-9876543210',
    status: 'ACTIVE',
    maxUsers: 50,
    maxProjects: 10,
    createdAt: '2024-01-15',
    subscription: { planName: 'Enterprise', billingCycle: 'YEARLY', status: 'ACTIVE', finalAmount: 499990 },
    usersCount: 45,
  },
  {
    id: '2',
    name: 'XYZ Constructions',
    slug: 'xyz-constructions',
    email: 'info@xyzconstructions.com',
    phone: '+91-8765432109',
    status: 'ACTIVE',
    maxUsers: 25,
    maxProjects: 5,
    createdAt: '2024-02-20',
    subscription: { planName: 'Professional', billingCycle: 'MONTHLY', status: 'ACTIVE', finalAmount: 14999 },
    usersCount: 22,
  },
  {
    id: '3',
    name: 'Dream Home Developers',
    slug: 'dream-home',
    email: 'hello@dreamhome.dev',
    phone: '+91-7654321098',
    status: 'TRIAL',
    maxUsers: 10,
    maxProjects: 3,
    createdAt: '2024-03-01',
    trialEndsAt: '2024-03-15',
    usersCount: 5,
  },
  {
    id: '4',
    name: 'Green Valley Projects',
    slug: 'green-valley',
    email: 'sales@greenvalley.com',
    phone: '+91-6543210987',
    status: 'ACTIVE',
    maxUsers: 25,
    maxProjects: 5,
    createdAt: '2024-01-10',
    subscription: { planName: 'Professional', billingCycle: 'YEARLY', status: 'ACTIVE', finalAmount: 149990 },
    usersCount: 18,
  },
  {
    id: '5',
    name: 'Sunrise Properties',
    slug: 'sunrise-properties',
    email: 'info@sunriseproperties.com',
    status: 'SUSPENDED',
    maxUsers: 10,
    maxProjects: 3,
    createdAt: '2023-12-01',
    subscription: { planName: 'Starter', billingCycle: 'MONTHLY', status: 'SUSPENDED', finalAmount: 4999 },
    usersCount: 8,
  },
];

const PLANS = [
  { id: 'starter', name: 'Starter', price: 4999, maxUsers: 10, maxProjects: 3 },
  { id: 'professional', name: 'Professional', price: 14999, maxUsers: 50, maxProjects: 10 },
  { id: 'enterprise', name: 'Enterprise', price: 49999, maxUsers: -1, maxProjects: -1 },
];

export function TenantManagementPage() {
  const [tenants, setTenants] = useState<Tenant[]>(MOCK_TENANTS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    email: '',
    phone: '',
    plan: 'starter',
    billingCycle: 'MONTHLY',
  });

  const filteredTenants = tenants.filter(tenant => {
    const matchesSearch = tenant.name.toLowerCase().includes(search.toLowerCase()) ||
      tenant.email.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || tenant.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreateTenant = () => {
    // In real app, this would call API
    const newTenant: Tenant = {
      id: String(Date.now()),
      name: formData.name,
      slug: formData.slug || formData.name.toLowerCase().replace(/\s+/g, '-'),
      email: formData.email,
      phone: formData.phone,
      status: 'TRIAL',
      maxUsers: 10,
      maxProjects: 3,
      createdAt: new Date().toISOString().split('T')[0],
      trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      usersCount: 0,
    };
    setTenants([newTenant, ...tenants]);
    setCreateDialogOpen(false);
    setFormData({ name: '', slug: '', email: '', phone: '', plan: 'starter', billingCycle: 'MONTHLY' });
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline', className: string }> = {
      ACTIVE: { variant: 'default', className: 'bg-green-600' },
      TRIAL: { variant: 'secondary', className: 'bg-blue-600 text-white' },
      SUSPENDED: { variant: 'destructive', className: '' },
      CANCELLED: { variant: 'outline', className: '' },
    };
    const config = variants[status] || { variant: 'secondary', className: '' };
    return <Badge variant={config.variant} className={config.className}>{status}</Badge>;
  };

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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Tenant Management</h2>
          <p className="text-muted-foreground">Manage all tenants on the platform</p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Tenant
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Tenant</DialogTitle>
              <DialogDescription>Add a new company to the platform</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Company Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="ABC Builders Pvt Ltd"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">Slug</Label>
                <Input
                  id="slug"
                  value={formData.slug}
                  onChange={e => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="abc-builders"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  placeholder="contact@company.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+91-9876543210"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="plan">Plan</Label>
                <Select value={formData.plan} onValueChange={v => setFormData({ ...formData, plan: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select plan" />
                  </SelectTrigger>
                  <SelectContent>
                    {PLANS.map(plan => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {plan.name} - {formatCurrency(plan.price)}/mo
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="billing">Billing Cycle</Label>
                <Select value={formData.billingCycle} onValueChange={v => setFormData({ ...formData, billingCycle: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select billing cycle" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MONTHLY">Monthly</SelectItem>
                    <SelectItem value="YEARLY">Yearly (2 months free)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleCreateTenant}>Create Tenant</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Building2 className="h-8 w-8 text-purple-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Tenants</p>
                <p className="text-2xl font-bold">{tenants.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Activity className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Active</p>
                <p className="text-2xl font-bold">{tenants.filter(t => t.status === 'ACTIVE').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Calendar className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">On Trial</p>
                <p className="text-2xl font-bold">{tenants.filter(t => t.status === 'TRIAL').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-8 w-8 text-red-600" />
              <div>
                <p className="text-sm text-muted-foreground">Suspended</p>
                <p className="text-2xl font-bold">{tenants.filter(t => t.status === 'SUSPENDED').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search tenants..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="TRIAL">Trial</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tenants Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Users</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTenants.map(tenant => (
                <TableRow key={tenant.id} className="cursor-pointer hover:bg-muted/50">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-purple-100 flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-purple-600" />
                      </div>
                      <div>
                        <p className="font-medium">{tenant.name}</p>
                        <p className="text-sm text-muted-foreground">{tenant.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{getStatusBadge(tenant.status)}</TableCell>
                  <TableCell>
                    {tenant.subscription ? (
                      <div>
                        <p className="font-medium">{tenant.subscription.planName}</p>
                        <p className="text-xs text-muted-foreground">{tenant.subscription.billingCycle}</p>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">No plan</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span>{tenant.usersCount}/{tenant.maxUsers === -1 ? '∞' : tenant.maxUsers}</span>
                    </div>
                  </TableCell>
                  <TableCell>{new Date(tenant.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedTenant(tenant);
                          setDetailDialogOpen(true);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Tenant Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedTenant?.name}</DialogTitle>
            <DialogDescription>Tenant details and management</DialogDescription>
          </DialogHeader>
          {selectedTenant && (
            <Tabs defaultValue="overview">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="users">Users</TabsTrigger>
                <TabsTrigger value="usage">Usage</TabsTrigger>
                <TabsTrigger value="billing">Billing</TabsTrigger>
              </TabsList>
              <TabsContent value="overview" className="space-y-4">
                <div className="grid grid-cols-2 gap-4 pt-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium">{selectedTenant.email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Phone</p>
                    <p className="font-medium">{selectedTenant.phone || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    {getStatusBadge(selectedTenant.status)}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Created</p>
                    <p className="font-medium">{new Date(selectedTenant.createdAt).toLocaleDateString()}</p>
                  </div>
                  {selectedTenant.trialEndsAt && (
                    <div className="col-span-2">
                      <p className="text-sm text-muted-foreground">Trial Ends</p>
                      <p className="font-medium">{new Date(selectedTenant.trialEndsAt).toLocaleDateString()}</p>
                    </div>
                  )}
                </div>
              </TabsContent>
              <TabsContent value="users">
                <div className="py-4">
                  <div className="flex items-center justify-between mb-4">
                    <span>{selectedTenant.usersCount} of {selectedTenant.maxUsers === -1 ? 'Unlimited' : selectedTenant.maxUsers} users</span>
                    <Button size="sm"><UserPlus className="h-4 w-4 mr-2" />Invite User</Button>
                  </div>
                  <Progress value={selectedTenant.maxUsers === -1 ? 0 : (selectedTenant.usersCount / selectedTenant.maxUsers) * 100} />
                </div>
              </TabsContent>
              <TabsContent value="usage">
                <div className="py-4 space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <Card>
                      <CardContent className="p-4 text-center">
                        <p className="text-2xl font-bold">156</p>
                        <p className="text-sm text-muted-foreground">Leads</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4 text-center">
                        <p className="text-2xl font-bold">45</p>
                        <p className="text-sm text-muted-foreground">Customers</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4 text-center">
                        <p className="text-2xl font-bold">12</p>
                        <p className="text-sm text-muted-foreground">Projects</p>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="billing">
                <div className="py-4">
                  {selectedTenant.subscription ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{selectedTenant.subscription.planName} Plan</p>
                          <p className="text-sm text-muted-foreground">{selectedTenant.subscription.billingCycle}</p>
                        </div>
                        <p className="text-xl font-bold">{formatCurrency(selectedTenant.subscription.finalAmount)}</p>
                      </div>
                      <Button variant="outline" className="w-full">View Invoice History</Button>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No active subscription</p>
                      <Button className="mt-4">Choose a Plan</Button>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          )}
          <DialogFooter>
            {selectedTenant?.status === 'ACTIVE' && (
              <Button variant="destructive">Suspend Tenant</Button>
            )}
            {selectedTenant?.status === 'SUSPENDED' && (
              <Button>Reactivate Tenant</Button>
            )}
            {selectedTenant?.status === 'TRIAL' && (
              <Button>Convert to Paid</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default TenantManagementPage;
