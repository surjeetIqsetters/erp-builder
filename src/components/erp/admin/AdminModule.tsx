/**
 * ============================================
 * ADMIN MODULE COMPONENT
 * ============================================
 * 
 * Purpose: User management, role management, and permission matrix UI
 * 
 * Features:
 * - User CRUD operations
 * - Role management with drag-and-drop permissions
 * - Permission matrix visualization
 * - System configuration
 * - Audit logging
 * 
 * @module components/erp/admin/AdminModule
 */

'use client';

import React, { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import {
  Users,
  Shield,
  Key,
  Settings,
  Search,
  Plus,
  MoreVertical,
  Edit3,
  Trash2,
  Eye,
  Lock,
  Unlock,
  Activity,
  Database,
  Server,
  Mail,
  Bell,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Download,
  Upload,
  UserPlus,
  UserCog,
  Building,
  Globe,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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

// ============================================
// TYPES
// ============================================

type UserRole = 'SUPER_ADMIN' | 'SALES_DIRECTOR' | 'SALES_MANAGER' | 'TEAM_LEADER' | 'SALES_EXECUTIVE' | 'TELECALLER' | 'FINANCE_MANAGER' | 'LEGAL_OFFICER' | 'CONSTRUCTION_MANAGER' | 'CRM_ADMIN' | 'CHANNEL_PARTNER' | 'CUSTOMER';
type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING_ACTIVATION';

interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: UserRole;
  department: string;
  status: UserStatus;
  lastLogin: Date | null;
  createdAt: Date;
  avatar?: string;
  permissions: string[];
  twoFactorEnabled: boolean;
}

interface Role {
  id: string;
  code: string;
  name: string;
  type: 'INTERNAL' | 'EXTERNAL' | 'CUSTOMER';
  userCount: number;
  permissionCount: number;
  level: number;
  isActive: boolean;
  isSystem: boolean;
}

interface Permission {
  id: string;
  code: string;
  name: string;
  module: string;
  action: 'CREATE' | 'READ' | 'UPDATE' | 'DELETE' | 'APPROVE' | 'EXPORT' | 'MANAGE_ALL';
  description: string;
}

interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  module: string;
  entity: string;
  timestamp: Date;
  ipAddress: string;
  status: 'SUCCESS' | 'FAILURE';
}

// ============================================
// MOCK DATA
// ============================================

const mockUsers: User[] = [
  { id: 'USR001', email: 'admin@realestate.com', name: 'Admin User', phone: '+91 98765 43210', role: 'SUPER_ADMIN', department: 'Management', status: 'ACTIVE', lastLogin: new Date('2024-01-22T10:00:00'), createdAt: new Date('2023-01-01'), permissions: ['ALL'], twoFactorEnabled: true },
  { id: 'USR002', email: 'sales.director@realestate.com', name: 'Vikram Singh', phone: '+91 98765 43211', role: 'SALES_DIRECTOR', department: 'Sales', status: 'ACTIVE', lastLogin: new Date('2024-01-22T09:30:00'), createdAt: new Date('2023-03-15'), permissions: ['leads.*', 'bookings.*', 'reports.*'], twoFactorEnabled: true },
  { id: 'USR003', email: 'sales.manager@realestate.com', name: 'Priya Sharma', phone: '+91 98765 43212', role: 'SALES_MANAGER', department: 'Sales', status: 'ACTIVE', lastLogin: new Date('2024-01-22T08:45:00'), createdAt: new Date('2023-05-20'), permissions: ['leads.*', 'bookings.read', 'bookings.create'], twoFactorEnabled: false },
  { id: 'USR004', email: 'team.leader@realestate.com', name: 'Rahul Verma', phone: '+91 98765 43213', role: 'TEAM_LEADER', department: 'Sales', status: 'ACTIVE', lastLogin: new Date('2024-01-21T17:00:00'), createdAt: new Date('2023-06-10'), permissions: ['leads.team', 'bookings.read'], twoFactorEnabled: false },
  { id: 'USR005', email: 'sales.exec@realestate.com', name: 'Anjali Patel', phone: '+91 98765 43214', role: 'SALES_EXECUTIVE', department: 'Sales', status: 'ACTIVE', lastLogin: new Date('2024-01-22T09:00:00'), createdAt: new Date('2023-08-01'), permissions: ['leads.own', 'bookings.read'], twoFactorEnabled: false },
  { id: 'USR006', email: 'telecaller@realestate.com', name: 'Suresh Kumar', phone: '+91 98765 43215', role: 'TELECALLER', department: 'Sales', status: 'INACTIVE', lastLogin: new Date('2024-01-15T14:00:00'), createdAt: new Date('2023-09-01'), permissions: ['leads.own'], twoFactorEnabled: false },
  { id: 'USR007', email: 'finance@realestate.com', name: 'Meera Iyer', phone: '+91 98765 43216', role: 'FINANCE_MANAGER', department: 'Finance', status: 'ACTIVE', lastLogin: new Date('2024-01-22T09:15:00'), createdAt: new Date('2023-02-01'), permissions: ['payments.*', 'commissions.*', 'reports.financial'], twoFactorEnabled: true },
  { id: 'USR008', email: 'legal@realestate.com', name: 'Arun Menon', phone: '+91 98765 43217', role: 'LEGAL_OFFICER', department: 'Legal', status: 'ACTIVE', lastLogin: new Date('2024-01-21T11:00:00'), createdAt: new Date('2023-04-01'), permissions: ['agreements.*', 'kyc.*'], twoFactorEnabled: true },
];

const mockRoles: Role[] = [
  { id: 'ROLE001', code: 'SUPER_ADMIN', name: 'Super Admin', type: 'INTERNAL', userCount: 1, permissionCount: 85, level: 1, isActive: true, isSystem: true },
  { id: 'ROLE002', code: 'SALES_DIRECTOR', name: 'Sales Director', type: 'INTERNAL', userCount: 1, permissionCount: 62, level: 2, isActive: true, isSystem: true },
  { id: 'ROLE003', code: 'SALES_MANAGER', name: 'Sales Manager', type: 'INTERNAL', userCount: 3, permissionCount: 45, level: 3, isActive: true, isSystem: true },
  { id: 'ROLE004', code: 'TEAM_LEADER', name: 'Team Leader', type: 'INTERNAL', userCount: 5, permissionCount: 32, level: 4, isActive: true, isSystem: true },
  { id: 'ROLE005', code: 'SALES_EXECUTIVE', name: 'Sales Executive', type: 'INTERNAL', userCount: 15, permissionCount: 18, level: 5, isActive: true, isSystem: true },
  { id: 'ROLE006', code: 'TELECALLER', name: 'Telecaller', type: 'INTERNAL', userCount: 8, permissionCount: 12, level: 6, isActive: true, isSystem: true },
  { id: 'ROLE007', code: 'FINANCE_MANAGER', name: 'Finance Manager', type: 'INTERNAL', userCount: 2, permissionCount: 35, level: 3, isActive: true, isSystem: true },
  { id: 'ROLE008', code: 'CHANNEL_PARTNER', name: 'Channel Partner', type: 'EXTERNAL', userCount: 25, permissionCount: 15, level: 5, isActive: true, isSystem: false },
  { id: 'ROLE009', code: 'CUSTOMER', name: 'Customer', type: 'CUSTOMER', userCount: 150, permissionCount: 8, level: 7, isActive: true, isSystem: true },
];

const mockModules = [
  'Leads', 'Customers', 'Properties', 'Bookings', 'Payments', 'Commissions', 'Agreements', 'KYC', 'Reports', 'Settings', 'Users', 'Notifications'
];

const mockAuditLogs: AuditLog[] = [
  { id: 'LOG001', userId: 'USR002', userName: 'Vikram Singh', action: 'CREATE', module: 'Bookings', entity: 'BK-2024-001', timestamp: new Date('2024-01-22T10:15:00'), ipAddress: '192.168.1.100', status: 'SUCCESS' },
  { id: 'LOG002', userId: 'USR003', userName: 'Priya Sharma', action: 'UPDATE', module: 'Leads', entity: 'LD-2024-015', timestamp: new Date('2024-01-22T10:10:00'), ipAddress: '192.168.1.105', status: 'SUCCESS' },
  { id: 'LOG003', userId: 'USR005', userName: 'Anjali Patel', action: 'LOGIN', module: 'Auth', entity: 'Session', timestamp: new Date('2024-01-22T09:00:00'), ipAddress: '192.168.1.120', status: 'SUCCESS' },
  { id: 'LOG004', userId: 'USR006', userName: 'Suresh Kumar', action: 'LOGIN', module: 'Auth', entity: 'Session', timestamp: new Date('2024-01-22T08:55:00'), ipAddress: '192.168.1.125', status: 'FAILURE' },
  { id: 'LOG005', userId: 'USR007', userName: 'Meera Iyer', action: 'APPROVE', module: 'Payments', entity: 'PAY-2024-008', timestamp: new Date('2024-01-22T09:20:00'), ipAddress: '192.168.1.130', status: 'SUCCESS' },
];

// ============================================
// UTILITY FUNCTIONS
// ============================================

const getStatusBadge = (status: UserStatus) => {
  const config: Record<UserStatus, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; color: string }> = {
    ACTIVE: { variant: 'default', color: 'bg-green-500' },
    INACTIVE: { variant: 'secondary', color: 'bg-gray-500' },
    SUSPENDED: { variant: 'destructive', color: 'bg-red-500' },
    PENDING_ACTIVATION: { variant: 'outline', color: 'bg-yellow-500' },
  };
  const { variant } = config[status];
  return <Badge variant={variant}>{status.replace('_', ' ')}</Badge>;
};

const getRoleTypeBadge = (type: 'INTERNAL' | 'EXTERNAL' | 'CUSTOMER') => {
  const colors = {
    INTERNAL: 'bg-blue-100 text-blue-800',
    EXTERNAL: 'bg-green-100 text-green-800',
    CUSTOMER: 'bg-purple-100 text-purple-800',
  };
  return <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[type]}`}>{type}</span>;
};

// ============================================
// SUB-COMPONENTS
// ============================================

/**
 * Statistics Cards
 */
const AdminStatsCards: React.FC = () => (
  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Total Users</p>
            <p className="text-2xl font-bold">210</p>
          </div>
          <Users className="h-8 w-8 text-muted-foreground" />
        </div>
      </CardContent>
    </Card>

    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Active Users</p>
            <p className="text-2xl font-bold text-green-600">185</p>
          </div>
          <CheckCircle className="h-8 w-8 text-green-600" />
        </div>
      </CardContent>
    </Card>

    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Roles</p>
            <p className="text-2xl font-bold">39</p>
          </div>
          <Shield className="h-8 w-8 text-blue-600" />
        </div>
      </CardContent>
    </Card>

    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Permissions</p>
            <p className="text-2xl font-bold">85</p>
          </div>
          <Key className="h-8 w-8 text-amber-600" />
        </div>
      </CardContent>
    </Card>

    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Online Now</p>
            <p className="text-2xl font-bold text-blue-600">42</p>
          </div>
          <Activity className="h-8 w-8 text-blue-600" />
        </div>
      </CardContent>
    </Card>
  </div>
);

/**
 * Permission Matrix Component
 */
const PermissionMatrix: React.FC = () => {
  const actions = ['CREATE', 'READ', 'UPDATE', 'DELETE', 'APPROVE', 'EXPORT'];

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="sticky left-0 bg-background">Module</TableHead>
            {actions.map(action => (
              <TableHead key={action} className="text-center">{action}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {mockModules.map(module => (
            <TableRow key={module}>
              <TableCell className="sticky left-0 bg-background font-medium">{module}</TableCell>
              {actions.map(action => (
                <TableCell key={`${module}-${action}`} className="text-center">
                  <Checkbox
                    id={`${module}-${action}`}
                    defaultChecked={Math.random() > 0.5}
                  />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

// ============================================
// MAIN COMPONENT
// ============================================

export default function AdminModule() {
  const [activeTab, setActiveTab] = useState('users');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [createUserDialogOpen, setCreateUserDialogOpen] = useState(false);
  const [editUserDialogOpen, setEditUserDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const { toast } = useToast();

  // Filter users
  const filteredUsers = useMemo(() => {
    return mockUsers.filter(user => {
      const matchesSearch = user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || user.status === statusFilter;
      const matchesRole = roleFilter === 'all' || user.role === roleFilter;
      return matchesSearch && matchesStatus && matchesRole;
    });
  }, [searchQuery, statusFilter, roleFilter]);

  const handleCreateUser = () => {
    toast({ title: 'User Created', description: 'New user has been added successfully.' });
    setCreateUserDialogOpen(false);
  };

  const handleEditUser = () => {
    toast({ title: 'User Updated', description: 'User details have been updated.' });
    setEditUserDialogOpen(false);
  };

  const handleDeleteUser = () => {
    toast({ title: 'User Deleted', description: 'User has been removed from the system.' });
    setDeleteDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="h-6 w-6" />
            Admin Module
          </h2>
          <p className="text-muted-foreground">
            User management, roles, and permissions
          </p>
        </div>
        <Button onClick={() => setCreateUserDialogOpen(true)}>
          <UserPlus className="h-4 w-4 mr-2" />
          Add User
        </Button>
      </div>

      {/* Statistics */}
      <AdminStatsCards />

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="roles">Roles</TabsTrigger>
          <TabsTrigger value="permissions">Permissions</TabsTrigger>
          <TabsTrigger value="audit">Audit Log</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search users..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
                <SelectItem value="PENDING_ACTIVATION">Pending</SelectItem>
              </SelectContent>
            </Select>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {mockRoles.map(role => (
                  <SelectItem key={role.id} value={role.code}>{role.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Users Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Login</TableHead>
                    <TableHead>2FA</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map(user => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                            {user.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium">{user.name}</p>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{user.role.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>{user.department}</TableCell>
                      <TableCell>{getStatusBadge(user.status)}</TableCell>
                      <TableCell>
                        {user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never'}
                      </TableCell>
                      <TableCell>
                        {user.twoFactorEnabled ? (
                          <Lock className="h-4 w-4 text-green-600" />
                        ) : (
                          <Unlock className="h-4 w-4 text-muted-foreground" />
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => { setSelectedUser(user); setEditUserDialogOpen(true); }}>
                              <Edit3 className="h-4 w-4 mr-2" />Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Key className="h-4 w-4 mr-2" />Reset Password
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Shield className="h-4 w-4 mr-2" />Impersonate
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-red-600" onClick={() => { setSelectedUser(user); setDeleteDialogOpen(true); }}>
                              <Trash2 className="h-4 w-4 mr-2" />Delete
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
        </TabsContent>

        {/* Roles Tab */}
        <TabsContent value="roles" className="space-y-4">
          <div className="flex justify-end gap-2">
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export Roles
            </Button>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Role
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Role Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Level</TableHead>
                    <TableHead>Users</TableHead>
                    <TableHead>Permissions</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockRoles.map(role => (
                    <TableRow key={role.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{role.name}</p>
                          {role.isSystem && <Badge variant="outline" className="text-xs">System</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground">{role.code}</p>
                      </TableCell>
                      <TableCell>{getRoleTypeBadge(role.type)}</TableCell>
                      <TableCell>{role.level}</TableCell>
                      <TableCell>{role.userCount}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{role.permissionCount} permissions</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={role.isActive ? 'default' : 'secondary'}>
                          {role.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4 mr-2" />
                          View Permissions
                        </Button>
                        {!role.isSystem && (
                          <Button variant="ghost" size="sm">
                            <Edit3 className="h-4 w-4 mr-2" />
                            Edit
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Permissions Tab */}
        <TabsContent value="permissions" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Permission Matrix</CardTitle>
                  <CardDescription>Configure permissions for each role</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Select defaultValue="SALES_EXECUTIVE">
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Select Role" />
                    </SelectTrigger>
                    <SelectContent>
                      {mockRoles.map(role => (
                        <SelectItem key={role.id} value={role.code}>{role.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button>Save Changes</Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <PermissionMatrix />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Audit Log Tab */}
        <TabsContent value="audit" className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex gap-2">
              <Select defaultValue="all">
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Module" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Modules</SelectItem>
                  {mockModules.map(m => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select defaultValue="all">
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="SUCCESS">Success</SelectItem>
                  <SelectItem value="FAILURE">Failure</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export Log
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Timestamp</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Module</TableHead>
                    <TableHead>Entity</TableHead>
                    <TableHead>IP Address</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockAuditLogs.map(log => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-sm">
                        {new Date(log.timestamp).toLocaleString()}
                      </TableCell>
                      <TableCell>{log.userName}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{log.action}</Badge>
                      </TableCell>
                      <TableCell>{log.module}</TableCell>
                      <TableCell className="font-mono text-sm">{log.entity}</TableCell>
                      <TableCell className="font-mono text-sm">{log.ipAddress}</TableCell>
                      <TableCell>
                        {log.status === 'SUCCESS' ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Server className="h-5 w-5" />
                  System Configuration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Database Status</p>
                    <p className="text-sm text-muted-foreground">SQLite (erp.db)</p>
                  </div>
                  <Badge className="bg-green-500">Connected</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Cache Status</p>
                    <p className="text-sm text-muted-foreground">In-Memory Cache</p>
                  </div>
                  <Badge className="bg-green-500">Active</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Session Timeout</p>
                    <p className="text-sm text-muted-foreground">15 minutes idle</p>
                  </div>
                  <Button variant="outline" size="sm">Configure</Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Email Configuration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">SMTP Server</p>
                    <p className="text-sm text-muted-foreground">smtp.example.com:587</p>
                  </div>
                  <Badge className="bg-green-500">Configured</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">From Address</p>
                    <p className="text-sm text-muted-foreground">noreply@realestate.com</p>
                  </div>
                  <Button variant="outline" size="sm">Configure</Button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Test Email</p>
                    <p className="text-sm text-muted-foreground">Send test email</p>
                  </div>
                  <Button variant="outline" size="sm">Send Test</Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Notification Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span>Email Notifications</span>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <span>SMS Notifications</span>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <span>Push Notifications</span>
                  <Switch />
                </div>
                <div className="flex items-center justify-between">
                  <span>WhatsApp Notifications</span>
                  <Switch />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Security Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Two-Factor Authentication</p>
                    <p className="text-sm text-muted-foreground">Require 2FA for all users</p>
                  </div>
                  <Switch />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Password Policy</p>
                    <p className="text-sm text-muted-foreground">Min 8 chars, 1 uppercase, 1 number</p>
                  </div>
                  <Button variant="outline" size="sm">Configure</Button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">IP Whitelist</p>
                    <p className="text-sm text-muted-foreground">0 IPs configured</p>
                  </div>
                  <Button variant="outline" size="sm">Manage</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Create User Dialog */}
      <Dialog open={createUserDialogOpen} onOpenChange={setCreateUserDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create New User</DialogTitle>
            <DialogDescription>Add a new user to the system</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">First Name</label>
                <Input placeholder="John" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Last Name</label>
                <Input placeholder="Doe" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Email</label>
              <Input type="email" placeholder="john.doe@example.com" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Phone</label>
              <Input placeholder="+91 98765 43210" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Role</label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {mockRoles.map(role => (
                      <SelectItem key={role.id} value={role.code}>{role.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Department</label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Sales">Sales</SelectItem>
                    <SelectItem value="Finance">Finance</SelectItem>
                    <SelectItem value="Legal">Legal</SelectItem>
                    <SelectItem value="Construction">Construction</SelectItem>
                    <SelectItem value="Management">Management</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="send-invite" defaultChecked />
              <label htmlFor="send-invite" className="text-sm">Send invitation email to user</label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateUserDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateUser}>
              <UserPlus className="h-4 w-4 mr-2" />
              Create User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={editUserDialogOpen} onOpenChange={setEditUserDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>Update user details</DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Name</label>
                  <Input defaultValue={selectedUser.name} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Phone</label>
                  <Input defaultValue={selectedUser.phone} />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Email</label>
                <Input defaultValue={selectedUser.email} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Role</label>
                  <Select defaultValue={selectedUser.role}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {mockRoles.map(role => (
                        <SelectItem key={role.id} value={role.code}>{role.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Status</label>
                  <Select defaultValue={selectedUser.status}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="INACTIVE">Inactive</SelectItem>
                      <SelectItem value="SUSPENDED">Suspended</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUserDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleEditUser}>
              <CheckCircle className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {selectedUser?.name}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
