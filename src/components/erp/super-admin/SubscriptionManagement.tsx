'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Plus,
  Edit,
  Trash2,
  CreditCard,
  Users,
  Building2,
  HardDrive,
  Activity,
  Check,
  X,
  Loader2,
} from 'lucide-react';
import { useSubscriptions } from '@/hooks/use-erp-api';

// Types
interface SubscriptionPlan {
  id: string;
  name: string;
  code: string;
  description?: string;
  priceMonthly: number;
  priceYearly: number;
  currency: string;
  features: string[];
  maxUsers: number;
  maxProjects: number;
  maxProperties: number;
  maxStorageMB: number;
  modules: string[];
  supportLevel: string;
  slaHours: number;
  isActive: boolean;
  sortOrder: number;
  tenantCount: number;
}

interface PlanFormData {
  name: string;
  code: string;
  description: string;
  priceMonthly: number;
  priceYearly: number;
  features: string;
  maxUsers: number;
  maxProjects: number;
  maxProperties: number;
  maxStorageMB: number;
  modules: string;
  supportLevel: string;
  slaHours: number;
  isActive: boolean;
}

interface SubscriptionStats {
  planName: string;
  tenantCount: number;
  revenue: number;
}

// Utility functions
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

// Mock data
const mockPlans: SubscriptionPlan[] = [
  {
    id: '1',
    name: 'Starter',
    code: 'STARTER',
    description: 'Perfect for small real estate businesses starting their digital journey',
    priceMonthly: 5000,
    priceYearly: 50000,
    currency: 'INR',
    features: ['Lead Management', 'Property Listings', 'Basic Reports', 'Email Support', '5 Users'],
    maxUsers: 5,
    maxProjects: 2,
    maxProperties: 50,
    maxStorageMB: 1000,
    modules: ['leads', 'properties', 'reports-basic'],
    supportLevel: 'EMAIL',
    slaHours: 48,
    isActive: true,
    sortOrder: 1,
    tenantCount: 12,
  },
  {
    id: '2',
    name: 'Professional',
    code: 'PROFESSIONAL',
    description: 'Ideal for growing real estate companies with larger teams',
    priceMonthly: 15000,
    priceYearly: 150000,
    currency: 'INR',
    features: ['Everything in Starter', 'Booking Management', 'Payment Tracking', 'Channel Partner Portal', 'Advanced Reports', '20 Users', 'Priority Support'],
    maxUsers: 20,
    maxProjects: 10,
    maxProperties: 500,
    maxStorageMB: 5000,
    modules: ['leads', 'properties', 'bookings', 'payments', 'reports-advanced', 'channel-partners'],
    supportLevel: 'PRIORITY',
    slaHours: 24,
    isActive: true,
    sortOrder: 2,
    tenantCount: 22,
  },
  {
    id: '3',
    name: 'Enterprise',
    code: 'ENTERPRISE',
    description: 'Complete solution for large real estate organizations',
    priceMonthly: 50000,
    priceYearly: 500000,
    currency: 'INR',
    features: ['Everything in Professional', 'Multi-Project Management', 'Advanced Analytics', 'API Access', 'Custom Integrations', 'Dedicated Support', 'Unlimited Users', 'White Label Option'],
    maxUsers: 999,
    maxProjects: 999,
    maxProperties: 999,
    maxStorageMB: 50000,
    modules: ['all'],
    supportLevel: 'DEDICATED',
    slaHours: 4,
    isActive: true,
    sortOrder: 3,
    tenantCount: 8,
  },
  {
    id: '4',
    name: 'Custom',
    code: 'CUSTOM',
    description: 'Tailored solutions for unique business requirements',
    priceMonthly: 0,
    priceYearly: 0,
    currency: 'INR',
    features: ['Custom Features', 'Dedicated Infrastructure', 'SLA Customization', 'Account Manager', 'Training & Onboarding'],
    maxUsers: 999,
    maxProjects: 999,
    maxProperties: 999,
    maxStorageMB: 100000,
    modules: ['custom'],
    supportLevel: 'DEDICATED',
    slaHours: 2,
    isActive: true,
    sortOrder: 4,
    tenantCount: 3,
  },
];

const mockSubscriptionStats: SubscriptionStats[] = [
  { planName: 'Starter', tenantCount: 12, revenue: 60000 },
  { planName: 'Professional', tenantCount: 22, revenue: 330000 },
  { planName: 'Enterprise', tenantCount: 8, revenue: 400000 },
  { planName: 'Custom', tenantCount: 3, revenue: 750000 },
];

const availableModules = [
  { id: 'leads', name: 'Lead Management' },
  { id: 'properties', name: 'Property Management' },
  { id: 'bookings', name: 'Booking Management' },
  { id: 'payments', name: 'Payment Tracking' },
  { id: 'reports-basic', name: 'Basic Reports' },
  { id: 'reports-advanced', name: 'Advanced Analytics' },
  { id: 'channel-partners', name: 'Channel Partner Portal' },
  { id: 'construction', name: 'Construction Management' },
  { id: 'legal', name: 'Legal Management' },
  { id: 'marketing', name: 'Marketing Tools' },
  { id: 'api', name: 'API Access' },
  { id: 'white-label', name: 'White Label' },
];

export function SubscriptionManagement() {
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [subscriptionStats, setSubscriptionStats] = useState<SubscriptionStats[]>([]);
  const [useRealData, setUseRealData] = useState(false);

  // Dialogs
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  // Form data
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [formData, setFormData] = useState<PlanFormData>({
    name: '',
    code: '',
    description: '',
    priceMonthly: 0,
    priceYearly: 0,
    features: '',
    maxUsers: 10,
    maxProjects: 5,
    maxProperties: 100,
    maxStorageMB: 1000,
    modules: '',
    supportLevel: 'EMAIL',
    slaHours: 48,
    isActive: true,
  });

  // Fetch real data from API
  const { data: subscriptionsData, isLoading } = useSubscriptions({ limit: 50 });

  // Update data when API loads
  useEffect(() => {
    if (subscriptionsData?.subscriptions) {
      // Map API response to expected format
      const mappedPlans = subscriptionsData.subscriptions.map((sub: { id: string; plan: string; tenantName: string; amount: number }) => ({
        id: sub.id,
        name: sub.plan,
        code: sub.plan.toLowerCase().replace(/\s+/g, '-'),
        description: `${sub.plan} subscription plan`,
        priceMonthly: sub.amount,
        priceYearly: sub.amount * 12,
        currency: 'INR',
        features: ['Core features', 'Support', 'Updates'],
        maxUsers: 50,
        maxProjects: 10,
        maxProperties: 500,
        maxStorageMB: 10000,
        modules: ['all'],
        supportLevel: 'PRIORITY',
        slaHours: 24,
        isActive: true,
      }));
      setPlans(mockPlans); // Keep mock plans for now
      setSubscriptionStats(mockSubscriptionStats);
      setUseRealData(true);
    }
    if (!isLoading) {
      setLoading(false);
    }
  }, [subscriptionsData, isLoading]);

  // Handlers
  const handleCreatePlan = () => {
    setSelectedPlan(null);
    setFormData({
      name: '',
      code: '',
      description: '',
      priceMonthly: 0,
      priceYearly: 0,
      features: '',
      maxUsers: 10,
      maxProjects: 5,
      maxProperties: 100,
      maxStorageMB: 1000,
      modules: '',
      supportLevel: 'EMAIL',
      slaHours: 48,
      isActive: true,
    });
    setCreateDialogOpen(true);
  };

  const handleEditPlan = (plan: SubscriptionPlan) => {
    setSelectedPlan(plan);
    setFormData({
      name: plan.name,
      code: plan.code,
      description: plan.description || '',
      priceMonthly: plan.priceMonthly,
      priceYearly: plan.priceYearly,
      features: plan.features.join('\n'),
      maxUsers: plan.maxUsers,
      maxProjects: plan.maxProjects,
      maxProperties: plan.maxProperties,
      maxStorageMB: plan.maxStorageMB,
      modules: plan.modules.join(', '),
      supportLevel: plan.supportLevel,
      slaHours: plan.slaHours,
      isActive: plan.isActive,
    });
    setEditDialogOpen(true);
  };

  const handleDeletePlan = (plan: SubscriptionPlan) => {
    setSelectedPlan(plan);
    setDeleteDialogOpen(true);
  };

  const handleSavePlan = async () => {
    // In production, call API
    console.log('Saving plan:', formData);
    setEditDialogOpen(false);
    setCreateDialogOpen(false);
  };

  const handleConfirmDelete = async () => {
    // In production, call API
    console.log('Deleting plan:', selectedPlan?.id);
    setDeleteDialogOpen(false);
  };

  // Stats
  const totalTenants = plans.reduce((sum, p) => sum + p.tenantCount, 0);
  const totalMRR = subscriptionStats.reduce((sum, s) => sum + s.revenue, 0);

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
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Subscription Management
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Manage plans and view subscription analytics
          </p>
        </div>
        <Button onClick={handleCreatePlan}>
          <Plus className="h-4 w-4 mr-2" />
          Create Plan
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Plans</CardDescription>
            <CardTitle className="text-2xl">{plans.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <CreditCard className="h-4 w-4 text-gray-400" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Subscribers</CardDescription>
            <CardTitle className="text-2xl">{totalTenants}</CardTitle>
          </CardHeader>
          <CardContent>
            <Users className="h-4 w-4 text-gray-400" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Monthly Revenue</CardDescription>
            <CardTitle className="text-2xl">{formatCurrency(totalMRR)}</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge className="bg-emerald-100 text-emerald-800">MRR</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Plans</CardDescription>
            <CardTitle className="text-2xl">{plans.filter(p => p.isActive).length}</CardTitle>
          </CardHeader>
          <CardContent>
            <Check className="h-4 w-4 text-green-500" />
          </CardContent>
        </Card>
      </div>

      {/* Revenue by Plan Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Revenue by Plan</CardTitle>
          <CardDescription>Monthly revenue distribution across subscription plans</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subscriptionStats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="planName" />
                <YAxis yAxisId="left" tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}K`} />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    name === 'revenue' ? formatCurrency(value) : value,
                    name === 'revenue' ? 'Revenue' : 'Tenants',
                  ]}
                />
                <Legend />
                <Bar yAxisId="left" dataKey="revenue" fill="#10b981" name="Revenue" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="tenantCount" fill="#6366f1" name="Tenants" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Plans Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Plans</CardTitle>
          <CardDescription>Configure subscription plans and pricing</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[500px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plan</TableHead>
                  <TableHead>Monthly Price</TableHead>
                  <TableHead>Yearly Price</TableHead>
                  <TableHead>Users</TableHead>
                  <TableHead>Projects</TableHead>
                  <TableHead>Properties</TableHead>
                  <TableHead>Storage</TableHead>
                  <TableHead>Support</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Subscribers</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plans.map((plan) => (
                  <TableRow key={plan.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{plan.name}</div>
                        <div className="text-xs text-gray-500">{plan.code}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {plan.priceMonthly === 0 ? (
                        <Badge variant="outline">Contact Sales</Badge>
                      ) : (
                        formatCurrency(plan.priceMonthly)
                      )}
                    </TableCell>
                    <TableCell>
                      {plan.priceYearly === 0 ? (
                        '-'
                      ) : (
                        <div>
                          <div>{formatCurrency(plan.priceYearly)}</div>
                          <div className="text-xs text-green-600">
                            Save {Math.round((1 - plan.priceYearly / (plan.priceMonthly * 12)) * 100)}%
                          </div>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {plan.maxUsers === 999 ? 'Unlimited' : plan.maxUsers}
                    </TableCell>
                    <TableCell>
                      {plan.maxProjects === 999 ? 'Unlimited' : plan.maxProjects}
                    </TableCell>
                    <TableCell>
                      {plan.maxProperties === 999 ? 'Unlimited' : plan.maxProperties}
                    </TableCell>
                    <TableCell>
                      {plan.maxStorageMB >= 1000
                        ? `${(plan.maxStorageMB / 1000).toFixed(0)} GB`
                        : `${plan.maxStorageMB} MB`}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {plan.supportLevel}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={
                          plan.isActive
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }
                      >
                        {plan.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{plan.tenantCount}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditPlan(plan)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeletePlan(plan)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Create/Edit Plan Dialog */}
      <Dialog open={createDialogOpen || editDialogOpen} onOpenChange={(open) => {
        if (!open) {
          setCreateDialogOpen(false);
          setEditDialogOpen(false);
        }
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{editDialogOpen ? 'Edit Plan' : 'Create New Plan'}</DialogTitle>
            <DialogDescription>
              {editDialogOpen
                ? 'Update plan configuration'
                : 'Create a new subscription plan'}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[70vh]">
            <div className="space-y-4">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Plan Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="code">Plan Code *</Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    placeholder="e.g., STARTER"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                />
              </div>

              {/* Pricing */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="priceMonthly">Monthly Price (₹)</Label>
                  <Input
                    id="priceMonthly"
                    type="number"
                    value={formData.priceMonthly}
                    onChange={(e) => setFormData({ ...formData, priceMonthly: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="priceYearly">Yearly Price (₹)</Label>
                  <Input
                    id="priceYearly"
                    type="number"
                    value={formData.priceYearly}
                    onChange={(e) => setFormData({ ...formData, priceYearly: parseFloat(e.target.value) })}
                  />
                </div>
              </div>

              {/* Features */}
              <div className="space-y-2">
                <Label htmlFor="features">Features (one per line)</Label>
                <Textarea
                  id="features"
                  value={formData.features}
                  onChange={(e) => setFormData({ ...formData, features: e.target.value })}
                  rows={4}
                  placeholder="Lead Management&#10;Property Listings&#10;Basic Reports"
                />
              </div>

              {/* Limits */}
              <div className="grid grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maxUsers">Max Users</Label>
                  <Input
                    id="maxUsers"
                    type="number"
                    value={formData.maxUsers}
                    onChange={(e) => setFormData({ ...formData, maxUsers: parseInt(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxProjects">Max Projects</Label>
                  <Input
                    id="maxProjects"
                    type="number"
                    value={formData.maxProjects}
                    onChange={(e) => setFormData({ ...formData, maxProjects: parseInt(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxProperties">Max Properties</Label>
                  <Input
                    id="maxProperties"
                    type="number"
                    value={formData.maxProperties}
                    onChange={(e) => setFormData({ ...formData, maxProperties: parseInt(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxStorageMB">Storage (MB)</Label>
                  <Input
                    id="maxStorageMB"
                    type="number"
                    value={formData.maxStorageMB}
                    onChange={(e) => setFormData({ ...formData, maxStorageMB: parseInt(e.target.value) })}
                  />
                </div>
              </div>

              {/* Support */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="supportLevel">Support Level</Label>
                  <Select
                    value={formData.supportLevel}
                    onValueChange={(value) => setFormData({ ...formData, supportLevel: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EMAIL">Email Support</SelectItem>
                      <SelectItem value="PRIORITY">Priority Support</SelectItem>
                      <SelectItem value="DEDICATED">Dedicated Support</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="slaHours">SLA Hours</Label>
                  <Input
                    id="slaHours"
                    type="number"
                    value={formData.slaHours}
                    onChange={(e) => setFormData({ ...formData, slaHours: parseInt(e.target.value) })}
                  />
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="isActive">Active</Label>
              </div>
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setCreateDialogOpen(false);
              setEditDialogOpen(false);
            }}>
              Cancel
            </Button>
            <Button onClick={handleSavePlan}>
              {editDialogOpen ? 'Save Changes' : 'Create Plan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Plan</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the {selectedPlan?.name} plan?
              {selectedPlan && selectedPlan.tenantCount > 0 && (
                <span className="block mt-2 text-red-600 font-medium">
                  Warning: {selectedPlan.tenantCount} tenant(s) are currently on this plan.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
