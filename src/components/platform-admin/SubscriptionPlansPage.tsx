'use client';

import { useState } from 'react';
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
import { Switch } from '@/components/ui/switch';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Package, Plus, Edit, Crown, Star, Check, X, Users, Building2,
  HardDrive, FolderOpen, Home, IndianRupee, TrendingUp
} from 'lucide-react';

interface SubscriptionPlan {
  id: string;
  name: string;
  code: string;
  priceMonthly: number;
  priceYearly: number;
  maxUsers: number;
  maxProjects: number;
  maxProperties: number;
  maxStorageMB: number;
  features: string[];
  supportLevel: string;
  subscribersCount: number;
  isActive: boolean;
}

const MOCK_PLANS: SubscriptionPlan[] = [
  {
    id: '1',
    name: 'Starter',
    code: 'STARTER',
    priceMonthly: 4999,
    priceYearly: 49990,
    maxUsers: 10,
    maxProjects: 3,
    maxProperties: 100,
    maxStorageMB: 1000,
    features: ['Basic CRM', 'Lead Management', 'Email Support', '1,000 SMS/month'],
    supportLevel: 'EMAIL',
    subscribersCount: 15,
    isActive: true,
  },
  {
    id: '2',
    name: 'Professional',
    code: 'PROFESSIONAL',
    priceMonthly: 14999,
    priceYearly: 149990,
    maxUsers: 50,
    maxProjects: 10,
    maxProperties: 1000,
    maxStorageMB: 5000,
    features: ['Full CRM', 'Lead & Customer Management', 'Booking Management', 'Payment Gateway', 'Priority Support', '5,000 SMS/month'],
    supportLevel: 'PRIORITY',
    subscribersCount: 28,
    isActive: true,
  },
  {
    id: '3',
    name: 'Enterprise',
    code: 'ENTERPRISE',
    priceMonthly: 49999,
    priceYearly: 499990,
    maxUsers: -1,
    maxProjects: -1,
    maxProperties: -1,
    maxStorageMB: 50000,
    features: ['Unlimited Everything', 'Advanced Analytics', 'Custom Integrations', 'Dedicated Account Manager', '24/7 Phone Support', 'Unlimited SMS'],
    supportLevel: 'DEDICATED',
    subscribersCount: 5,
    isActive: true,
  },
  {
    id: '4',
    name: 'Custom',
    code: 'CUSTOM',
    priceMonthly: 0,
    priceYearly: 0,
    maxUsers: 0,
    maxProjects: 0,
    maxProperties: 0,
    maxStorageMB: 0,
    features: ['Custom limits', 'Tailored features', 'Custom support'],
    supportLevel: 'CUSTOM',
    subscribersCount: 3,
    isActive: true,
  },
];

export function SubscriptionPlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>(MOCK_PLANS);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  const formatCurrency = (amount: number) => {
    if (amount === 0) return 'Contact Sales';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getFeatureIcon = (feature: string) => {
    if (feature.includes('CRM')) return <Users className="h-4 w-4" />;
    if (feature.includes('SMS')) return <Package className="h-4 w-4" />;
    if (feature.includes('Support')) return <Star className="h-4 w-4" />;
    return <Check className="h-4 w-4" />;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Subscription Plans</h2>
          <p className="text-muted-foreground">Manage pricing plans for tenants</p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Plan
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Plan</DialogTitle>
              <DialogDescription>Define a new subscription plan</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Plan Name</Label>
                  <Input placeholder="Professional Plus" />
                </div>
                <div className="space-y-2">
                  <Label>Plan Code</Label>
                  <Input placeholder="PRO_PLUS" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Monthly Price (₹)</Label>
                  <Input type="number" placeholder="19999" />
                </div>
                <div className="space-y-2">
                  <Label>Yearly Price (₹)</Label>
                  <Input type="number" placeholder="199990" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Max Users</Label>
                  <Input type="number" placeholder="100" />
                </div>
                <div className="space-y-2">
                  <Label>Max Projects</Label>
                  <Input type="number" placeholder="20" />
                </div>
                <div className="space-y-2">
                  <Label>Max Properties</Label>
                  <Input type="number" placeholder="2000" />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
              <Button onClick={() => setCreateDialogOpen(false)}>Create Plan</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Plans Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {plans.map((plan) => (
          <Card key={plan.id} className={`relative ${plan.name === 'Professional' ? 'border-purple-500 border-2' : ''}`}>
            {plan.name === 'Professional' && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <Badge className="bg-purple-600">Most Popular</Badge>
              </div>
            )}
            <CardHeader className="text-center pb-2">
              <CardTitle className="flex items-center justify-center gap-2">
                {plan.name === 'Enterprise' && <Crown className="h-5 w-5 text-yellow-500" />}
                {plan.name}
              </CardTitle>
              <CardDescription>{plan.subscribersCount} subscribers</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center">
                <div className="text-3xl font-bold">
                  {formatCurrency(plan.priceMonthly)}
                </div>
                <p className="text-sm text-muted-foreground">/month</p>
                {plan.priceYearly > 0 && (
                  <p className="text-xs text-green-600 mt-1">
                    or {formatCurrency(plan.priceYearly)}/year (Save 2 months)
                  </p>
                )}
              </div>
              
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span>{plan.maxUsers === -1 ? 'Unlimited' : plan.maxUsers} users</span>
                </div>
                <div className="flex items-center gap-2">
                  <FolderOpen className="h-4 w-4 text-muted-foreground" />
                  <span>{plan.maxProjects === -1 ? 'Unlimited' : plan.maxProjects} projects</span>
                </div>
                <div className="flex items-center gap-2">
                  <Home className="h-4 w-4 text-muted-foreground" />
                  <span>{plan.maxProperties === -1 ? 'Unlimited' : plan.maxProperties} properties</span>
                </div>
                <div className="flex items-center gap-2">
                  <HardDrive className="h-4 w-4 text-muted-foreground" />
                  <span>{plan.maxStorageMB / 1000}GB storage</span>
                </div>
              </div>

              <div className="space-y-2">
                {plan.features.slice(0, 4).map((feature, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-green-600" />
                    <span>{feature}</span>
                  </div>
                ))}
                {plan.features.length > 4 && (
                  <p className="text-xs text-muted-foreground">+{plan.features.length - 4} more features</p>
                )}
              </div>

              <Button 
                variant={plan.name === 'Professional' ? 'default' : 'outline'} 
                className="w-full"
              >
                {plan.priceMonthly === 0 ? 'Contact Sales' : 'Edit Plan'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Plans Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Plans</CardTitle>
          <CardDescription>Detailed view of subscription plans</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Plan</TableHead>
                <TableHead>Monthly</TableHead>
                <TableHead>Yearly</TableHead>
                <TableHead>Users</TableHead>
                <TableHead>Projects</TableHead>
                <TableHead>Properties</TableHead>
                <TableHead>Storage</TableHead>
                <TableHead>Subscribers</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {plans.map((plan) => (
                <TableRow key={plan.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {plan.name === 'Enterprise' && <Crown className="h-4 w-4 text-yellow-500" />}
                      <span className="font-medium">{plan.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{formatCurrency(plan.priceMonthly)}</TableCell>
                  <TableCell>{formatCurrency(plan.priceYearly)}</TableCell>
                  <TableCell>{plan.maxUsers === -1 ? '∞' : plan.maxUsers}</TableCell>
                  <TableCell>{plan.maxProjects === -1 ? '∞' : plan.maxProjects}</TableCell>
                  <TableCell>{plan.maxProperties === -1 ? '∞' : plan.maxProperties}</TableCell>
                  <TableCell>{plan.maxStorageMB / 1000}GB</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{plan.subscribersCount}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={plan.isActive ? 'default' : 'secondary'} className={plan.isActive ? 'bg-green-600' : ''}>
                      {plan.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => setEditingPlan(plan)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Plan Features Comparison */}
      <Card>
        <CardHeader>
          <CardTitle>Feature Comparison</CardTitle>
          <CardDescription>Compare features across plans</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Feature</TableHead>
                  {plans.map(plan => (
                    <TableHead key={plan.id} className="text-center">{plan.name}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {['Basic CRM', 'Lead Management', 'Customer Management', 'Booking Management', 'Payment Gateway', 'Analytics Dashboard', 'Priority Support', 'Dedicated Manager'].map((feature) => (
                  <TableRow key={feature}>
                    <TableCell className="font-medium">{feature}</TableCell>
                    {plans.map(plan => (
                      <TableCell key={plan.id} className="text-center">
                        {plan.features.some(f => f.includes(feature.split(' ')[0])) ? (
                          <Check className="h-5 w-5 text-green-600 mx-auto" />
                        ) : (
                          <X className="h-5 w-5 text-red-400 mx-auto" />
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default SubscriptionPlansPage;
