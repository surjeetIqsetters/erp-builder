/**
 * ============================================
 * UNIFIED ROLE-SPECIFIC DASHBOARDS
 * ============================================
 * 
 * Comprehensive dashboards for 8 essential roles:
 * 1. Platform Owner - Multi-tenant SaaS platform management
 * 2. Super Admin - Full tenant administration
 * 3. Sales Executive - Lead and customer management
 * 4. Finance Manager - Financial operations
 * 5. Legal Manager - Legal and compliance
 * 6. Customer - End customer portal
 * 7. Channel Partner - External sales partner
 * 8. Vendor - Supplier/Service provider
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Building2, Users, IndianRupee, Target, Calendar, FileText, 
  AlertTriangle, Clock, Phone, Mail, MapPin, BarChart3, Activity,
  Bell, Settings, Briefcase, Award, Home, Upload, Plus, RefreshCw,
  FileCheck, HardHat, Shield, Banknote, TrendingUp, TrendingDown,
  DollarSign, ShoppingBag, CheckCircle2, XCircle, Timer, Send,
  Eye, Download, CreditCard, Landmark, Gavel, ClipboardCheck,
  Package, Truck, FileSignature, Wallet, Percent, PieChart
} from 'lucide-react';

// ============================================
// ROLE TYPES - 8 ESSENTIAL ROLES
// ============================================

export type UserRole = 
  | 'platform_owner'
  | 'super_admin'
  | 'sales_executive'
  | 'finance_manager'
  | 'legal_manager'
  | 'customer'
  | 'channel_partner'
  | 'vendor';

// Mapping from database role codes to dashboard role types
export const ROLE_CODE_MAPPING: Record<string, UserRole> = {
  'PLATFORM_OWNER': 'platform_owner',
  'SUPER_ADMIN': 'super_admin',
  'SALES_EXECUTIVE': 'sales_executive',
  'FINANCE_MANAGER': 'finance_manager',
  'LEGAL_MANAGER': 'legal_manager',
  'CUSTOMER': 'customer',
  'CHANNEL_PARTNER': 'channel_partner',
  'VENDOR': 'vendor',
};

// Helper function to convert database role code to dashboard role
export function mapRoleCode(roleCode: string): UserRole {
  const normalizedCode = roleCode.toUpperCase();
  return ROLE_CODE_MAPPING[normalizedCode] || 'sales_executive';
}

// Role configuration
interface RoleConfig {
  title: string;
  description: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
  modules: string[];
}

const ROLE_CONFIGS: Record<UserRole, RoleConfig> = {
  platform_owner: {
    title: 'Platform Owner',
    description: 'Multi-tenant SaaS platform management - manage all tenants, subscriptions, and platform settings',
    icon: Landmark,
    color: 'text-purple-600',
    bgColor: 'bg-purple-100',
    modules: ['Dashboard', 'Tenants', 'Subscriptions', 'Plans', 'Usage', 'Billing', 'Settings']
  },
  super_admin: {
    title: 'Super Administrator',
    description: 'Full system administration within tenant - manage users, roles, and all settings',
    icon: Shield,
    color: 'text-red-600',
    bgColor: 'bg-red-100',
    modules: ['Dashboard', 'Users', 'Roles', 'Projects', 'Properties', 'Settings', 'Audit Logs']
  },
  sales_executive: {
    title: 'Sales Executive',
    description: 'Manage leads, customers, bookings, and site visits',
    icon: Target,
    color: 'text-blue-600',
    bgColor: 'bg-blue-100',
    modules: ['Dashboard', 'Leads', 'Customers', 'Bookings', 'Site Visits', 'Inventory', 'Reports']
  },
  finance_manager: {
    title: 'Finance Manager',
    description: 'Manage payments, commissions, financial reports, and approvals',
    icon: IndianRupee,
    color: 'text-green-600',
    bgColor: 'bg-green-100',
    modules: ['Dashboard', 'Payments', 'Commissions', 'Collections', 'Reports', 'Approvals']
  },
  legal_manager: {
    title: 'Legal Manager',
    description: 'Manage KYC verification, agreements, compliance, and legal documents',
    icon: Gavel,
    color: 'text-orange-600',
    bgColor: 'bg-orange-100',
    modules: ['Dashboard', 'KYC', 'Agreements', 'Documents', 'Compliance', 'Reports']
  },
  customer: {
    title: 'Customer',
    description: 'View bookings, payments, documents, and raise support tickets',
    icon: Home,
    color: 'text-teal-600',
    bgColor: 'bg-teal-100',
    modules: ['Dashboard', 'My Bookings', 'Payments', 'Documents', 'Support', 'Profile']
  },
  channel_partner: {
    title: 'Channel Partner',
    description: 'Register leads, track commissions, and manage referrals',
    icon: Users,
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-100',
    modules: ['Dashboard', 'My Leads', 'Bookings', 'Commissions', 'Inventory', 'Documents']
  },
  vendor: {
    title: 'Vendor',
    description: 'Manage purchase orders, invoices, and payments',
    icon: Package,
    color: 'text-amber-600',
    bgColor: 'bg-amber-100',
    modules: ['Dashboard', 'Purchase Orders', 'Invoices', 'Payments', 'Documents', 'Profile']
  },
};

// ============================================
// PLATFORM OWNER DASHBOARD
// ============================================

function PlatformOwnerDashboard() {
  const [stats, setStats] = useState({
    totalTenants: 0,
    activeTenants: 0,
    totalRevenue: 0,
    mrr: 0,
    totalUsers: 0,
    trialTenants: 0,
  });

  useEffect(() => {
    // Fetch platform stats
    fetch('/api/platform/stats')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setStats({
            totalTenants: data.stats?.totalTenants || 5,
            activeTenants: data.stats?.activeTenants || 4,
            totalRevenue: data.stats?.totalRevenue || 2500000,
            mrr: data.stats?.mrr || 180000,
            totalUsers: data.stats?.totalUsers || 150,
            trialTenants: data.stats?.trialTenants || 1,
          });
        }
      })
      .catch(() => {
        // Use default values
      });
  }, []);

  const recentTenants = [
    { name: 'ABC Builders Pvt Ltd', plan: 'Enterprise', status: 'ACTIVE', users: 45 },
    { name: 'XYZ Constructions', plan: 'Professional', status: 'ACTIVE', users: 25 },
    { name: 'Dream Home Developers', plan: 'Starter', status: 'TRIAL', users: 8 },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-purple-600" />
              <span className="text-sm text-muted-foreground">Total Tenants</span>
            </div>
            <p className="text-2xl font-bold mt-2">{stats.totalTenants}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <span className="text-sm text-muted-foreground">Active</span>
            </div>
            <p className="text-2xl font-bold mt-2">{stats.activeTenants}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Timer className="h-5 w-5 text-yellow-600" />
              <span className="text-sm text-muted-foreground">On Trial</span>
            </div>
            <p className="text-2xl font-bold mt-2">{stats.trialTenants}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-600" />
              <span className="text-sm text-muted-foreground">Total Users</span>
            </div>
            <p className="text-2xl font-bold mt-2">{stats.totalUsers}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <IndianRupee className="h-5 w-5 text-green-600" />
              <span className="text-sm text-muted-foreground">MRR</span>
            </div>
            <p className="text-2xl font-bold mt-2">₹{(stats.mrr / 1000).toFixed(0)}K</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-600" />
              <span className="text-sm text-muted-foreground">Total Revenue</span>
            </div>
            <p className="text-2xl font-bold mt-2">₹{(stats.totalRevenue / 100000).toFixed(1)}L</p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Chart & Tenant Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Revenue Overview
            </CardTitle>
            <CardDescription>Monthly recurring revenue trend</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map((month, i) => (
                <div key={month} className="flex items-center gap-4">
                  <span className="w-10 text-sm text-muted-foreground">{month}</span>
                  <Progress value={60 + i * 8} className="flex-1 h-2" />
                  <span className="text-sm font-medium w-16">₹{(120 + i * 15)}K</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Plan Distribution
            </CardTitle>
            <CardDescription>Tenants by subscription plan</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { plan: 'Enterprise', count: 1, revenue: '₹49,999/mo', color: 'bg-purple-500' },
                { plan: 'Professional', count: 2, revenue: '₹14,999/mo', color: 'bg-blue-500' },
                { plan: 'Starter', count: 1, revenue: '₹4,999/mo', color: 'bg-green-500' },
                { plan: 'Trial', count: 1, revenue: 'Free', color: 'bg-gray-400' },
              ].map((item) => (
                <div key={item.plan} className="flex items-center gap-4">
                  <div className={`w-3 h-3 rounded-full ${item.color}`} />
                  <span className="flex-1 font-medium">{item.plan}</span>
                  <Badge variant="secondary">{item.count} tenants</Badge>
                  <span className="text-sm text-muted-foreground">{item.revenue}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Tenants */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Tenants</CardTitle>
            <Button size="sm" variant="outline">View All</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentTenants.map((tenant, i) => (
              <div key={i} className="flex items-center gap-4 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer">
                <Avatar>
                  <AvatarFallback className="bg-purple-100 text-purple-600">
                    {tenant.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-medium">{tenant.name}</p>
                  <p className="text-sm text-muted-foreground">{tenant.users} users • {tenant.plan}</p>
                </div>
                <Badge variant={tenant.status === 'ACTIVE' ? 'default' : 'secondary'}>
                  {tenant.status}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Button className="h-auto py-4 flex-col gap-2" variant="outline">
          <Plus className="h-5 w-5" />
          <span>Add Tenant</span>
        </Button>
        <Button className="h-auto py-4 flex-col gap-2" variant="outline">
          <CreditCard className="h-5 w-5" />
          <span>Manage Plans</span>
        </Button>
        <Button className="h-auto py-4 flex-col gap-2" variant="outline">
          <BarChart3 className="h-5 w-5" />
          <span>View Reports</span>
        </Button>
        <Button className="h-auto py-4 flex-col gap-2" variant="outline">
          <Settings className="h-5 w-5" />
          <span>Platform Settings</span>
        </Button>
      </div>
    </div>
  );
}

// ============================================
// SUPER ADMIN DASHBOARD
// ============================================

function SuperAdminDashboard({ onModuleChange }: { onModuleChange?: (moduleId: string) => void }) {
  const stats = [
    { label: 'Total Users', value: '156', icon: Users, color: 'text-blue-600' },
    { label: 'Active Projects', value: '8', icon: Building2, color: 'text-green-600' },
    { label: 'Total Properties', value: '1,245', icon: Home, color: 'text-purple-600' },
    { label: 'Active Bookings', value: '342', icon: FileText, color: 'text-orange-600' },
  ];

  const recentActivities = [
    { action: 'New user created', user: 'Admin', time: '5 mins ago' },
    { action: 'Project updated', user: 'Manager', time: '1 hour ago' },
    { action: 'Role assigned', user: 'Admin', time: '2 hours ago' },
    { action: 'Settings changed', user: 'Admin', time: '3 hours ago' },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
                <stat.icon className={`h-8 w-8 ${stat.color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Management Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">User Management</CardTitle>
            <CardDescription>Manage users and their roles</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => onModuleChange?.('users')}
            >
              <Users className="h-4 w-4 mr-2" />
              View All Users
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => onModuleChange?.('users')}
            >
              <Plus className="h-4 w-4 mr-2" />
              Create New User
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => onModuleChange?.('rbac')}
            >
              <Shield className="h-4 w-4 mr-2" />
              Manage Roles
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Project Management</CardTitle>
            <CardDescription>Manage projects and properties</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => onModuleChange?.('projects')}
            >
              <Building2 className="h-4 w-4 mr-2" />
              View Projects
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => onModuleChange?.('properties')}
            >
              <Home className="h-4 w-4 mr-2" />
              Property Inventory
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => onModuleChange?.('bookings')}
            >
              <FileText className="h-4 w-4 mr-2" />
              Booking Management
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">System Settings</CardTitle>
            <CardDescription>Configure system preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => onModuleChange?.('admin')}
            >
              <Settings className="h-4 w-4 mr-2" />
              General Settings
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => onModuleChange?.('audit-logs')}
            >
              <FileCheck className="h-4 w-4 mr-2" />
              Audit Logs
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => onModuleChange?.('notifications')}
            >
              <Bell className="h-4 w-4 mr-2" />
              Notifications
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentActivities.map((activity, i) => (
              <div key={i} className="flex items-center gap-4 p-3 border rounded-lg">
                <Activity className="h-5 w-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="font-medium">{activity.action}</p>
                  <p className="text-sm text-muted-foreground">by {activity.user}</p>
                </div>
                <span className="text-sm text-muted-foreground">{activity.time}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================
// SALES EXECUTIVE DASHBOARD
// ============================================

function SalesExecutiveDashboard() {
  const stats = [
    { label: 'My Leads', value: '24', change: '+3 today', icon: Target },
    { label: 'Site Visits', value: '8', change: '2 scheduled', icon: Calendar },
    { label: 'Bookings', value: '3', change: 'This month', icon: FileText },
    { label: 'Conversion', value: '18%', change: '+2%', icon: TrendingUp },
  ];

  const myLeads = [
    { name: 'Rajesh Kumar', phone: '+91-98765-43210', status: 'HOT', project: 'Green Valley' },
    { name: 'Priya Sharma', phone: '+91-87654-32109', status: 'WARM', project: 'Sunrise Heights' },
    { name: 'Amit Patel', phone: '+91-76543-21098', status: 'NEW', project: 'Urban Oasis' },
  ];

  const upcomingVisits = [
    { customer: 'Rajesh Kumar', project: 'Green Valley', date: 'Today, 3:00 PM' },
    { customer: 'Priya Sharma', project: 'Sunrise Heights', date: 'Tomorrow, 11:00 AM' },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-green-600">{stat.change}</p>
                </div>
                <stat.icon className="h-6 w-6 text-blue-600" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Button className="h-auto py-4 flex-col gap-1">
          <Plus className="h-5 w-5" />
          <span>Add Lead</span>
        </Button>
        <Button variant="outline" className="h-auto py-4 flex-col gap-1">
          <Calendar className="h-5 w-5" />
          <span>Schedule Visit</span>
        </Button>
        <Button variant="outline" className="h-auto py-4 flex-col gap-1">
          <Phone className="h-5 w-5" />
          <span>Call Lead</span>
        </Button>
        <Button variant="outline" className="h-auto py-4 flex-col gap-1">
          <Building2 className="h-5 w-5" />
          <span>View Inventory</span>
        </Button>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My Leads */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>My Leads</CardTitle>
              <Button size="sm" variant="outline">View All</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {myLeads.map((lead, i) => (
                <div key={i} className="flex items-center gap-4 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer">
                  <Avatar>
                    <AvatarFallback>{lead.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium">{lead.name}</p>
                    <p className="text-sm text-muted-foreground">{lead.project}</p>
                  </div>
                  <Badge variant={
                    lead.status === 'HOT' ? 'destructive' : 
                    lead.status === 'WARM' ? 'default' : 'secondary'
                  }>
                    {lead.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Visits */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Upcoming Site Visits</CardTitle>
              <Button size="sm" variant="outline">Calendar</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {upcomingVisits.map((visit, i) => (
                <div key={i} className="flex items-center gap-4 p-3 border rounded-lg">
                  <div className="bg-blue-100 text-blue-600 p-2 rounded-lg">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{visit.customer}</p>
                    <p className="text-sm text-muted-foreground">{visit.project}</p>
                  </div>
                  <span className="text-sm font-medium">{visit.date}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Follow-up Tasks */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Follow-up Tasks
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border rounded-lg bg-red-50">
              <p className="font-medium text-red-700">Overdue</p>
              <p className="text-2xl font-bold text-red-600">2</p>
            </div>
            <div className="p-4 border rounded-lg bg-yellow-50">
              <p className="font-medium text-yellow-700">Due Today</p>
              <p className="text-2xl font-bold text-yellow-600">5</p>
            </div>
            <div className="p-4 border rounded-lg bg-blue-50">
              <p className="font-medium text-blue-700">Upcoming</p>
              <p className="text-2xl font-bold text-blue-600">12</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================
// FINANCE MANAGER DASHBOARD
// ============================================

function FinanceManagerDashboard() {
  const stats = [
    { label: 'Collected This Month', value: '₹12.5 Cr', icon: IndianRupee, color: 'text-green-600' },
    { label: 'Outstanding Dues', value: '₹8.2 Cr', icon: AlertTriangle, color: 'text-red-600' },
    { label: 'Overdue Payments', value: '₹2.1 Cr', icon: Clock, color: 'text-orange-600' },
    { label: 'Commission Payable', value: '₹45.8L', icon: Users, color: 'text-purple-600' },
  ];

  const pendingPayments = [
    { customer: 'Rajesh Kumar', amount: '₹15.5L', due: '5 days overdue', status: 'OVERDUE' },
    { customer: 'Priya Sharma', amount: '₹8.2L', due: 'Due in 3 days', status: 'UPCOMING' },
    { customer: 'Amit Patel', amount: '₹12.0L', due: 'Due today', status: 'DUE_TODAY' },
  ];

  const commissions = [
    { partner: 'ABC Realtors', amount: '₹12.5L', bookings: 5, status: 'PENDING' },
    { partner: 'XYZ Properties', amount: '₹8.2L', bookings: 3, status: 'APPROVED' },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
                <stat.icon className={`h-8 w-8 ${stat.color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Collection Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Collection Overview</CardTitle>
          <CardDescription>Monthly collection performance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <span className="w-24 text-sm">Target</span>
              <Progress value={100} className="flex-1 h-3 bg-gray-200" />
              <span className="w-20 text-sm font-medium">₹15 Cr</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="w-24 text-sm">Collected</span>
              <Progress value={83} className="flex-1 h-3" />
              <span className="w-20 text-sm font-medium text-green-600">₹12.5 Cr</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="w-24 text-sm">Outstanding</span>
              <Progress value={55} className="flex-1 h-3 bg-red-100" />
              <span className="w-20 text-sm font-medium text-red-600">₹8.2 Cr</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Payments */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Pending Payments</CardTitle>
              <Button size="sm">Send Reminder</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingPayments.map((payment, i) => (
                <div key={i} className="flex items-center gap-4 p-3 border rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium">{payment.customer}</p>
                    <p className="text-sm text-muted-foreground">{payment.due}</p>
                  </div>
                  <span className="font-medium">{payment.amount}</span>
                  <Badge variant={
                    payment.status === 'OVERDUE' ? 'destructive' :
                    payment.status === 'DUE_TODAY' ? 'default' : 'secondary'
                  }>
                    {payment.status.replace('_', ' ')}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Commission Approvals */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Commission Approvals</CardTitle>
              <Button size="sm" variant="outline">View All</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {commissions.map((comm, i) => (
                <div key={i} className="flex items-center gap-4 p-3 border rounded-lg">
                  <Avatar>
                    <AvatarFallback>{comm.partner.slice(0, 2)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium">{comm.partner}</p>
                    <p className="text-sm text-muted-foreground">{comm.bookings} bookings</p>
                  </div>
                  <span className="font-medium">{comm.amount}</span>
                  <Badge variant={comm.status === 'APPROVED' ? 'default' : 'secondary'}>
                    {comm.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Button className="h-auto py-4 flex-col gap-1" variant="outline">
          <Plus className="h-5 w-5" />
          <span>Record Payment</span>
        </Button>
        <Button className="h-auto py-4 flex-col gap-1" variant="outline">
          <FileText className="h-5 w-5" />
          <span>Generate Receipt</span>
        </Button>
        <Button className="h-auto py-4 flex-col gap-1" variant="outline">
          <Download className="h-5 w-5" />
          <span>Export Report</span>
        </Button>
        <Button className="h-auto py-4 flex-col gap-1" variant="outline">
          <Send className="h-5 w-5" />
          <span>Send Reminder</span>
        </Button>
      </div>
    </div>
  );
}

// ============================================
// LEGAL MANAGER DASHBOARD
// ============================================

function LegalManagerDashboard() {
  const stats = [
    { label: 'Pending KYC', value: '12', icon: FileCheck, color: 'text-orange-600' },
    { label: 'Agreements Pending', value: '8', icon: FileSignature, color: 'text-blue-600' },
    { label: 'Documents to Verify', value: '25', icon: ClipboardCheck, color: 'text-purple-600' },
    { label: 'Compliance Issues', value: '2', icon: AlertTriangle, color: 'text-red-600' },
  ];

  const pendingKYC = [
    { customer: 'Rajesh Kumar', docs: '3/5', status: 'INCOMPLETE', submitted: '2 days ago' },
    { customer: 'Priya Sharma', docs: '5/5', status: 'PENDING_REVIEW', submitted: '1 day ago' },
    { customer: 'Amit Patel', docs: '5/5', status: 'PENDING_REVIEW', submitted: 'Today' },
  ];

  const agreements = [
    { booking: 'BK-001', customer: 'Rajesh Kumar', type: 'Sale Deed', status: 'DRAFT' },
    { booking: 'BK-002', customer: 'Priya Sharma', type: 'Agreement', status: 'SENT' },
    { booking: 'BK-003', customer: 'Amit Patel', type: 'Sale Deed', status: 'SIGNED' },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
                <stat.icon className={`h-8 w-8 ${stat.color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending KYC */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Pending KYC Verifications</CardTitle>
              <Button size="sm">Verify All</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingKYC.map((kyc, i) => (
                <div key={i} className="flex items-center gap-4 p-3 border rounded-lg">
                  <Avatar>
                    <AvatarFallback>{kyc.customer.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium">{kyc.customer}</p>
                    <p className="text-sm text-muted-foreground">{kyc.docs} docs • {kyc.submitted}</p>
                  </div>
                  <Badge variant={
                    kyc.status === 'INCOMPLETE' ? 'destructive' : 'secondary'
                  }>
                    {kyc.status.replace('_', ' ')}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Agreement Status */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Agreement Status</CardTitle>
              <Button size="sm" variant="outline">View All</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {agreements.map((agreement, i) => (
                <div key={i} className="flex items-center gap-4 p-3 border rounded-lg">
                  <FileSignature className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="font-medium">{agreement.booking} - {agreement.customer}</p>
                    <p className="text-sm text-muted-foreground">{agreement.type}</p>
                  </div>
                  <Badge variant={
                    agreement.status === 'SIGNED' ? 'default' :
                    agreement.status === 'SENT' ? 'secondary' : 'outline'
                  }>
                    {agreement.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Compliance Checklist */}
      <Card>
        <CardHeader>
          <CardTitle>Compliance Checklist</CardTitle>
          <CardDescription>RERA and regulatory compliance status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { item: 'RERA Registration', status: 'COMPLIANT' },
              { item: 'Quarterly Updates', status: 'PENDING' },
              { item: 'Project Approvals', status: 'COMPLIANT' },
              { item: 'Environmental Clearances', status: 'COMPLIANT' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3 p-3 border rounded-lg">
                {item.status === 'COMPLIANT' ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-yellow-600" />
                )}
                <div>
                  <p className="font-medium text-sm">{item.item}</p>
                  <p className="text-xs text-muted-foreground">{item.status}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Button className="h-auto py-4 flex-col gap-1" variant="outline">
          <FileCheck className="h-5 w-5" />
          <span>Verify KYC</span>
        </Button>
        <Button className="h-auto py-4 flex-col gap-1" variant="outline">
          <FileSignature className="h-5 w-5" />
          <span>Generate Agreement</span>
        </Button>
        <Button className="h-auto py-4 flex-col gap-1" variant="outline">
          <Upload className="h-5 w-5" />
          <span>Upload Document</span>
        </Button>
        <Button className="h-auto py-4 flex-col gap-1" variant="outline">
          <ClipboardCheck className="h-5 w-5" />
          <span>Compliance Report</span>
        </Button>
      </div>
    </div>
  );
}

// ============================================
// CUSTOMER DASHBOARD
// ============================================

function CustomerDashboard() {
  const bookingInfo = {
    project: 'Green Valley',
    unit: 'A-301',
    configuration: '3 BHK',
    area: '1,450 sq.ft',
    totalAmount: '₹85L',
    paidAmount: '₹42.5L',
    progress: 65,
    nextPayment: { amount: '₹8.5L', date: '15 Mar 2024' },
  };

  const paymentSchedule = [
    { milestone: 'Booking Amount', amount: '₹8.5L', status: 'PAID', date: 'Jan 2024' },
    { milestone: 'Agreement', amount: '₹17L', status: 'PAID', date: 'Feb 2024' },
    { milestone: 'Foundation', amount: '₹17L', status: 'PAID', date: 'Mar 2024' },
    { milestone: 'First Slab', amount: '₹8.5L', status: 'UPCOMING', date: 'May 2024' },
    { milestone: 'Brickwork', amount: '₹8.5L', status: 'PENDING', date: 'Jul 2024' },
  ];

  const documents = [
    { name: 'Booking Receipt', status: 'AVAILABLE' },
    { name: 'Agreement Copy', status: 'AVAILABLE' },
    { name: 'Payment Schedule', status: 'AVAILABLE' },
    { name: 'Possession Letter', status: 'PENDING' },
  ];

  return (
    <div className="space-y-6">
      {/* Booking Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>My Booking</CardTitle>
            <Badge variant="default" className="bg-green-600">Confirmed</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Project</p>
              <p className="font-medium">{bookingInfo.project}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Unit</p>
              <p className="font-medium">{bookingInfo.unit}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Configuration</p>
              <p className="font-medium">{bookingInfo.configuration}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Area</p>
              <p className="font-medium">{bookingInfo.area}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Amount</p>
              <p className="font-medium">{bookingInfo.totalAmount}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Paid Amount</p>
              <p className="font-medium text-green-600">{bookingInfo.paidAmount}</p>
            </div>
          </div>
          <Separator className="my-4" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Next Payment Due</p>
              <p className="font-medium">{bookingInfo.nextPayment.amount} by {bookingInfo.nextPayment.date}</p>
            </div>
            <Button>Pay Now</Button>
          </div>
        </CardContent>
      </Card>

      {/* Construction Progress */}
      <Card>
        <CardHeader>
          <CardTitle>Construction Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-4">
            <Progress value={bookingInfo.progress} className="flex-1 h-3" />
            <span className="font-medium">{bookingInfo.progress}% Complete</span>
          </div>
          <p className="text-sm text-muted-foreground">Expected possession: December 2024</p>
        </CardContent>
      </Card>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment Schedule */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Payment Schedule</CardTitle>
              <Button size="sm" variant="outline">Download</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {paymentSchedule.map((payment, i) => (
                <div key={i} className="flex items-center gap-4 p-3 border rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium">{payment.milestone}</p>
                    <p className="text-sm text-muted-foreground">{payment.date}</p>
                  </div>
                  <span className="font-medium">{payment.amount}</span>
                  <Badge variant={
                    payment.status === 'PAID' ? 'default' :
                    payment.status === 'UPCOMING' ? 'secondary' : 'outline'
                  }>
                    {payment.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Documents */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>My Documents</CardTitle>
              <Button size="sm" variant="outline">Upload</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {documents.map((doc, i) => (
                <div key={i} className="flex items-center gap-4 p-3 border rounded-lg">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  <span className="flex-1 font-medium">{doc.name}</span>
                  {doc.status === 'AVAILABLE' ? (
                    <Button size="sm" variant="ghost">
                      <Download className="h-4 w-4 mr-1" />
                      Download
                    </Button>
                  ) : (
                    <Badge variant="outline">Pending</Badge>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Support */}
      <Card>
        <CardHeader>
          <CardTitle>Need Help?</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-4">
          <Button className="flex-1">Raise Support Ticket</Button>
          <Button variant="outline" className="flex-1">Contact Sales Team</Button>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================
// CHANNEL PARTNER DASHBOARD
// ============================================

function ChannelPartnerDashboard() {
  const stats = [
    { label: 'My Leads', value: '35', icon: Target },
    { label: 'Bookings', value: '12', icon: FileText },
    { label: 'Commission Earned', value: '₹18.5L', icon: IndianRupee },
    { label: 'Commission Due', value: '₹4.2L', icon: Wallet },
  ];

  const myLeads = [
    { name: 'Suresh Kumar', phone: '+91-98765-43210', status: 'HOT', project: 'Green Valley' },
    { name: 'Meera Patel', phone: '+91-87654-32109', status: 'WARM', project: 'Sunrise Heights' },
    { name: 'Ravi Singh', phone: '+91-76543-21098', status: 'NEW', project: 'Urban Oasis' },
  ];

  const commissionHistory = [
    { booking: 'BK-001', customer: 'Rajesh Kumar', amount: '₹2.5L', status: 'PAID', date: 'Jan 2024' },
    { booking: 'BK-002', customer: 'Priya Sharma', amount: '₹1.8L', status: 'PAID', date: 'Feb 2024' },
    { booking: 'BK-003', customer: 'Amit Patel', amount: '₹2.2L', status: 'PENDING', date: 'Mar 2024' },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
                <stat.icon className="h-6 w-6 text-indigo-600" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="flex gap-3">
        <Button><Plus className="h-4 w-4 mr-1" /> Register Lead</Button>
        <Button variant="outline"><Building2 className="h-4 w-4 mr-1" /> View Inventory</Button>
        <Button variant="outline"><IndianRupee className="h-4 w-4 mr-1" /> Commission Statement</Button>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My Leads */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>My Leads</CardTitle>
              <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Lead</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {myLeads.map((lead, i) => (
                <div key={i} className="flex items-center gap-4 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer">
                  <Avatar>
                    <AvatarFallback>{lead.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium">{lead.name}</p>
                    <p className="text-sm text-muted-foreground">{lead.project}</p>
                  </div>
                  <Badge variant={
                    lead.status === 'HOT' ? 'destructive' : 
                    lead.status === 'WARM' ? 'default' : 'secondary'
                  }>
                    {lead.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Commission History */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Commission History</CardTitle>
              <Button size="sm" variant="outline">View All</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {commissionHistory.map((comm, i) => (
                <div key={i} className="flex items-center gap-4 p-3 border rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium">{comm.booking} - {comm.customer}</p>
                    <p className="text-sm text-muted-foreground">{comm.date}</p>
                  </div>
                  <span className="font-medium text-green-600">{comm.amount}</span>
                  <Badge variant={comm.status === 'PAID' ? 'default' : 'secondary'}>
                    {comm.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Available Projects */}
      <Card>
        <CardHeader>
          <CardTitle>Available Projects</CardTitle>
          <CardDescription>Projects you can sell</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { name: 'Green Valley', units: 45, priceRange: '₹65L - ₹1.2Cr' },
              { name: 'Sunrise Heights', units: 32, priceRange: '₹55L - ₹95L' },
              { name: 'Urban Oasis', units: 28, priceRange: '₹75L - ₹1.5Cr' },
            ].map((project, i) => (
              <div key={i} className="p-4 border rounded-lg">
                <p className="font-medium">{project.name}</p>
                <p className="text-sm text-muted-foreground">{project.units} units available</p>
                <p className="text-sm font-medium mt-2">{project.priceRange}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================
// VENDOR DASHBOARD
// ============================================

function VendorDashboard() {
  const stats = [
    { label: 'Active POs', value: '5', icon: FileText },
    { label: 'Pending Invoices', value: '3', icon: FileCheck },
    { label: 'Total Revenue', value: '₹45.2L', icon: IndianRupee },
    { label: 'Pending Payments', value: '₹8.5L', icon: Clock },
  ];

  const purchaseOrders = [
    { poNumber: 'PO-2024-001', item: 'Steel TMT Bars', qty: '50 Tons', amount: '₹12.5L', status: 'ACTIVE' },
    { poNumber: 'PO-2024-002', item: 'Cement Bags', qty: '2000 Bags', amount: '₹8.0L', status: 'DELIVERED' },
    { poNumber: 'PO-2024-003', item: 'Bricks', qty: '50000 pcs', amount: '₹2.5L', status: 'PENDING' },
  ];

  const invoices = [
    { invoiceNo: 'INV-001', amount: '₹12.5L', status: 'PAID', date: 'Jan 2024' },
    { invoiceNo: 'INV-002', amount: '₹8.0L', status: 'PENDING', date: 'Feb 2024' },
    { invoiceNo: 'INV-003', amount: '₹5.2L', status: 'SUBMITTED', date: 'Mar 2024' },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
                <stat.icon className="h-6 w-6 text-amber-600" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="flex gap-3">
        <Button><Plus className="h-4 w-4 mr-1" /> Submit Invoice</Button>
        <Button variant="outline"><FileText className="h-4 w-4 mr-1" /> View All POs</Button>
        <Button variant="outline"><Wallet className="h-4 w-4 mr-1" /> Payment Status</Button>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Purchase Orders */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Purchase Orders</CardTitle>
              <Button size="sm" variant="outline">View All</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {purchaseOrders.map((po, i) => (
                <div key={i} className="flex items-center gap-4 p-3 border rounded-lg">
                  <Package className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="font-medium">{po.poNumber}</p>
                    <p className="text-sm text-muted-foreground">{po.item} • {po.qty}</p>
                  </div>
                  <span className="font-medium">{po.amount}</span>
                  <Badge variant={
                    po.status === 'ACTIVE' ? 'default' :
                    po.status === 'DELIVERED' ? 'secondary' : 'outline'
                  }>
                    {po.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Invoices */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>My Invoices</CardTitle>
              <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Create Invoice</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {invoices.map((inv, i) => (
                <div key={i} className="flex items-center gap-4 p-3 border rounded-lg">
                  <FileCheck className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="font-medium">{inv.invoiceNo}</p>
                    <p className="text-sm text-muted-foreground">{inv.date}</p>
                  </div>
                  <span className="font-medium">{inv.amount}</span>
                  <Badge variant={
                    inv.status === 'PAID' ? 'default' :
                    inv.status === 'PENDING' ? 'secondary' : 'outline'
                  }>
                    {inv.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delivery Schedule */}
      <Card>
        <CardHeader>
          <CardTitle>Upcoming Deliveries</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { item: 'Steel TMT Bars', date: '15 Mar 2024', location: 'Site A' },
              { item: 'Cement Bags', date: '18 Mar 2024', location: 'Site B' },
              { item: 'Sand', date: '20 Mar 2024', location: 'Site A' },
            ].map((delivery, i) => (
              <div key={i} className="p-4 border rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Truck className="h-5 w-5 text-amber-600" />
                  <span className="font-medium">{delivery.item}</span>
                </div>
                <p className="text-sm text-muted-foreground">{delivery.date}</p>
                <p className="text-sm font-medium">{delivery.location}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Support */}
      <Card>
        <CardHeader>
          <CardTitle>Need Help?</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-4">
          <Button className="flex-1" variant="outline">Contact Procurement</Button>
          <Button className="flex-1" variant="outline">Raise Issue</Button>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================
// MAIN ROLE DASHBOARD COMPONENT
// ============================================

interface RoleDashboardProps {
  role: UserRole;
  onModuleChange?: (moduleId: string) => void;
}

export function RoleDashboard({ role, onModuleChange }: RoleDashboardProps) {
  const config = ROLE_CONFIGS[role] || ROLE_CONFIGS.sales_executive;
  const Icon = config.icon;

  const renderDashboard = () => {
    switch (role) {
      case 'platform_owner':
        return <PlatformOwnerDashboard onModuleChange={onModuleChange} />;
      case 'super_admin':
        return <SuperAdminDashboard onModuleChange={onModuleChange} />;
      case 'sales_executive':
        return <SalesExecutiveDashboard onModuleChange={onModuleChange} />;
      case 'finance_manager':
        return <FinanceManagerDashboard onModuleChange={onModuleChange} />;
      case 'legal_manager':
        return <LegalManagerDashboard onModuleChange={onModuleChange} />;
      case 'customer':
        return <CustomerDashboard onModuleChange={onModuleChange} />;
      case 'channel_partner':
        return <ChannelPartnerDashboard onModuleChange={onModuleChange} />;
      case 'vendor':
        return <VendorDashboard onModuleChange={onModuleChange} />;
      default:
        return <SalesExecutiveDashboard onModuleChange={onModuleChange} />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Role Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-lg ${config.bgColor}`}>
            <Icon className={`h-6 w-6 ${config.color}`} />
          </div>
          <div>
            <h2 className="text-2xl font-bold">{config.title} Dashboard</h2>
            <p className="text-muted-foreground">{config.description}</p>
          </div>
        </div>
        <Button variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-1" />
          Refresh
        </Button>
      </div>

      {/* Dashboard Content */}
      {renderDashboard()}
    </div>
  );
}

// ============================================
// ROLE SWITCHER (For Demo/Testing)
// ============================================

interface RoleSwitcherProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
}

export function RoleSwitcher({ currentRole, onRoleChange }: RoleSwitcherProps) {
  const roleCategories = {
    'Platform': ['platform_owner'] as UserRole[],
    'Admin': ['super_admin'] as UserRole[],
    'Internal': ['sales_executive', 'finance_manager', 'legal_manager'] as UserRole[],
    'External': ['customer', 'channel_partner', 'vendor'] as UserRole[],
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Switch Role</CardTitle>
        <CardDescription>View dashboards from different perspectives</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="Internal">
          <TabsList className="w-full">
            {Object.keys(roleCategories).map((cat) => (
              <TabsTrigger key={cat} value={cat} className="flex-1">{cat}</TabsTrigger>
            ))}
          </TabsList>
          {Object.entries(roleCategories).map(([cat, roles]) => (
            <TabsContent key={cat} value={cat} className="mt-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {roles.map((r) => (
                  <Button 
                    key={r} 
                    variant={currentRole === r ? 'default' : 'outline'} 
                    onClick={() => onRoleChange(r)}
                    className="justify-start"
                  >
                    {ROLE_CONFIGS[r].title}
                  </Button>
                ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}

export default RoleDashboard;
