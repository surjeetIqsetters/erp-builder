/**
 * ============================================
 * ADVANCED RBAC MANAGEMENT COMPONENT
 * ============================================
 * 
 * Connected to real database with full CRUD operations
 * No hardcoded data - all data comes from API
 */

'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import {
  Shield,
  Users,
  Key,
  Lock,
  Unlock,
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  MoreVertical,
  Copy,
  Download,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Building2,
  UserCog,
  Activity,
  ChevronDown,
  ChevronRight,
  Save,
  Loader2,
  UserPlus,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ============================================
// TYPES
// ============================================

interface Permission {
  id: string;
  code: string;
  name: string;
  description?: string;
  module: string;
  action: string;
  scope: string;
  isActive: boolean;
}

interface Role {
  id: string;
  code: string;
  name: string;
  description?: string;
  type: string;
  level: number;
  isActive: boolean;
  isSystem: boolean;
  accessScope: string;
  permissionCount: number;
  userCount: number;
  createdAt: string;
  permissions?: Permission[];
}

interface UserRole {
  id: string;
  roleId: string;
  role: {
    id: string;
    code: string;
    name: string;
  };
  isPrimary: boolean;
}

interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  status: string;
  currentRole?: {
    id: string;
    code: string;
    name: string;
  };
  roles: UserRole[];
  createdAt: string;
}

interface AuditLog {
  id: string;
  userId?: string;
  user?: { name: string };
  action: string;
  module: string;
  entityType: string;
  entityId?: string;
  ipAddress?: string;
  statusCode?: number;
  createdAt: string;
}

// ============================================
// CONSTANTS
// ============================================

const ROLE_TYPES = [
  { value: 'INTERNAL', label: 'Internal Staff', color: 'bg-blue-100 text-blue-800' },
  { value: 'EXTERNAL', label: 'External Partner', color: 'bg-green-100 text-green-800' },
  { value: 'CUSTOMER', label: 'Customer', color: 'bg-purple-100 text-purple-800' },
];

const MODULES = [
  'dashboard', 'leads', 'customers', 'properties', 'projects', 'bookings',
  'payments', 'commissions', 'agreements', 'construction', 'vendors',
  'reports', 'settings', 'users', 'roles', 'notifications', 'kyc', 'support', 'warranty'
];

const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve', 'export', 'import', 'manage'];

const ACCESS_SCOPES = [
  { value: 'OWN', label: 'Own Records Only' },
  { value: 'TEAM', label: 'Team Records' },
  { value: 'DEPARTMENT', label: 'Department Records' },
  { value: 'PROJECT', label: 'Project Level' },
  { value: 'ALL', label: 'All Records' },
];

// ============================================
// UTILITY FUNCTIONS
// ============================================

const getRoleTypeBadge = (type: string) => {
  const config = ROLE_TYPES.find(r => r.value === type);
  return (
    <span className={cn('px-2 py-1 rounded-full text-xs font-medium', config?.color || 'bg-gray-100')}>
      {config?.label || type}
    </span>
  );
};

const formatDate = (date: string | Date) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

// ============================================
// MAIN COMPONENT
// ============================================

export default function AdvancedRBACManagement() {
  const { toast } = useToast();
  
  // State
  const [activeTab, setActiveTab] = useState('roles');
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  
  // Data state
  const [roles, setRoles] = useState<Role[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState({ users: 0, roles: 0, permissions: 0, activeUsers: 0 });
  
  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  
  // Dialog state
  const [roleFormOpen, setRoleFormOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [permissionMatrixOpen, setPermissionMatrixOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ type: string; id: string; name: string } | null>(null);
  const [saving, setSaving] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    type: 'INTERNAL',
    level: 5,
    accessScope: 'OWN',
  });

  // Fetch all data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [rolesRes, usersRes, permissionsRes, auditRes] = await Promise.all([
        fetch('/api/v1/rbac/roles'),
        fetch('/api/v1/rbac/users'),
        fetch('/api/v1/rbac/permissions'),
        fetch('/api/v2/crud?model=auditLogs&pageSize=50'),
      ]);

      const [rolesData, usersData, permissionsData, auditData] = await Promise.all([
        rolesRes.json(),
        usersRes.json(),
        permissionsRes.json(),
        auditRes.json(),
      ]);

      if (rolesData.success) setRoles(rolesData.data);
      if (usersData.success) setUsers(usersData.data);
      if (permissionsData.success) setPermissions(permissionsData.data.data?.permissions || permissionsData.data || []);
      if (auditData.success) setAuditLogs(auditData.data);

      // Calculate stats
      setStats({
        users: usersData.data?.length || 0,
        roles: rolesData.data?.length || 0,
        permissions: Array.isArray(permissionsData.data) ? permissionsData.data.length : (permissionsData.data?.data?.permissions?.length || 0),
        activeUsers: usersData.data?.filter((u: User) => u.status === 'ACTIVE').length || 0,
      });
    } catch (error) {
      console.error('Error fetching RBAC data:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch RBAC data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setInitialLoad(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Filtered data
  const filteredRoles = useMemo(() => {
    return roles.filter(role => {
      const matchesSearch = role.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        role.code.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = typeFilter === 'all' || role.type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [roles, searchQuery, typeFilter]);

  // Handlers
  const handleCreateRole = () => {
    setSelectedRole(null);
    setFormData({
      code: '',
      name: '',
      description: '',
      type: 'INTERNAL',
      level: 5,
      accessScope: 'OWN',
    });
    setRoleFormOpen(true);
  };

  const handleEditRole = (role: Role) => {
    setSelectedRole(role);
    setFormData({
      code: role.code,
      name: role.name,
      description: role.description || '',
      type: role.type,
      level: role.level,
      accessScope: role.accessScope,
    });
    setRoleFormOpen(true);
  };

  const handleViewPermissions = (role: Role) => {
    setSelectedRole(role);
    setPermissionMatrixOpen(true);
  };

  const handleDeleteRole = (role: Role) => {
    if (role.isSystem) {
      toast({
        title: 'Cannot Delete',
        description: 'System roles cannot be deleted.',
        variant: 'destructive',
      });
      return;
    }
    setItemToDelete({ type: 'role', id: role.id, name: role.name });
    setDeleteConfirmOpen(true);
  };

  const handleSaveRole = async () => {
    setSaving(true);
    try {
      const url = selectedRole 
        ? `/api/v1/rbac/roles/${selectedRole.id}`
        : '/api/v1/rbac/roles';
      const method = selectedRole ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        toast({ 
          title: selectedRole ? 'Role Updated' : 'Role Created', 
          description: `Role "${formData.name}" has been ${selectedRole ? 'updated' : 'created'}.` 
        });
        fetchData();
        setRoleFormOpen(false);
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save role',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    
    try {
      const response = await fetch(`/api/v1/rbac/roles/${itemToDelete.id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success) {
        toast({ title: 'Role Deleted', description: `Role "${itemToDelete.name}" has been deleted.` });
        fetchData();
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete role',
        variant: 'destructive',
      });
    }
    
    setDeleteConfirmOpen(false);
    setItemToDelete(null);
  };

  const exportRoles = () => {
    const data = JSON.stringify(roles, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'roles-export.json';
    a.click();
    toast({ title: 'Export Complete', description: 'Roles have been exported to JSON.' });
  };

  // Permission matrix grouped by module
  const groupedPermissions = useMemo(() => {
    const groups: Record<string, Permission[]> = {};
    // Safety check: ensure permissions is an array before iterating
    if (!Array.isArray(permissions)) {
      return groups;
    }
    permissions.forEach(p => {
      if (!groups[p.module]) groups[p.module] = [];
      groups[p.module].push(p);
    });
    return groups;
  }, [permissions]);

  if (initialLoad) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Loading RBAC data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Shield className="h-7 w-7" />
            Advanced RBAC Management
          </h1>
          <p className="text-gray-500 mt-1">
            Manage roles, permissions, and access control
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchData} disabled={loading}>
            <RefreshCw className={cn("h-4 w-4 mr-2", loading && "animate-spin")} />
            Refresh
          </Button>
          <Button variant="outline" onClick={exportRoles}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button onClick={handleCreateRole}>
            <Plus className="h-4 w-4 mr-2" />
            Create Role
          </Button>
        </div>
      </div>
      
      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.users}</p>
                <p className="text-xs text-muted-foreground">Total Users</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <Shield className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.roles}</p>
                <p className="text-xs text-muted-foreground">Roles</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center">
                <Key className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.permissions}</p>
                <p className="text-xs text-muted-foreground">Permissions</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
                <Activity className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.activeUsers}</p>
                <p className="text-xs text-muted-foreground">Active Users</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="roles">Roles</TabsTrigger>
          <TabsTrigger value="permissions">Permissions</TabsTrigger>
          <TabsTrigger value="users">User Assignments</TabsTrigger>
          <TabsTrigger value="audit">Audit Trail</TabsTrigger>
        </TabsList>
        
        {/* Roles Tab */}
        <TabsContent value="roles" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="py-4">
              <div className="flex flex-wrap gap-4">
                <div className="flex-1 min-w-[200px]">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search roles..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {ROLE_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
          
          {/* Roles Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Role</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Level</TableHead>
                    <TableHead>Access Scope</TableHead>
                    <TableHead className="text-center">Users</TableHead>
                    <TableHead className="text-center">Permissions</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRoles.map(role => (
                    <TableRow key={role.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div>
                            <p className="font-medium">{role.name}</p>
                            <p className="text-xs text-muted-foreground">{role.code}</p>
                          </div>
                          {role.isSystem && (
                            <Badge variant="outline" className="text-xs">System</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{getRoleTypeBadge(role.type)}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">L{role.level}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{role.accessScope}</Badge>
                      </TableCell>
                      <TableCell className="text-center">{role.userCount}</TableCell>
                      <TableCell className="text-center">{role.permissionCount}</TableCell>
                      <TableCell>
                        <Badge variant={role.isActive ? 'default' : 'secondary'}>
                          {role.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleViewPermissions(role)}>
                              <Key className="h-4 w-4 mr-2" />
                              Permissions
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEditRole(role)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              className="text-red-600"
                              onClick={() => handleDeleteRole(role)}
                              disabled={role.isSystem}
                            >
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
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Permissions Tab */}
        <TabsContent value="permissions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Permission Definitions</CardTitle>
              <CardDescription>All available permissions grouped by module</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px]">
                {Object.entries(groupedPermissions).map(([module, perms]) => (
                  <div key={module} className="mb-4">
                    <div className="flex items-center gap-2 mb-2 sticky top-0 bg-background py-1 z-10">
                      <h3 className="font-medium capitalize">{module}</h3>
                      <Badge variant="secondary" className="ml-auto">{perms.length}</Badge>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pl-4">
                      {perms.map(perm => (
                        <div
                          key={perm.id}
                          className="flex items-center gap-2 p-2 border rounded-md hover:bg-muted/50"
                        >
                          <Checkbox checked={perm.isActive} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{perm.name}</p>
                            <p className="text-xs text-muted-foreground">{perm.code}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>User-Role Assignments</CardTitle>
              <CardDescription>Assign roles to users</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Current Role</TableHead>
                    <TableHead>All Roles</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.slice(0, 20).map(user => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                            {user.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium">{user.name}</p>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{user.currentRole?.name || 'No Role'}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {user.roles.map(r => (
                            <Badge key={r.id} variant="secondary" className="text-xs">
                              {r.role.name}
                              {r.isPrimary && ' (P)'}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={user.status === 'ACTIVE' ? 'default' : 'secondary'}>
                          {user.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          <Edit className="h-4 w-4 mr-2" />
                          Manage
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Audit Trail Tab */}
        <TabsContent value="audit" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Audit Trail</CardTitle>
              <CardDescription>Track all RBAC activities</CardDescription>
            </CardHeader>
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
                  {auditLogs.map(log => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-sm">
                        {formatDate(log.createdAt)}
                      </TableCell>
                      <TableCell>{log.user?.name || 'System'}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{log.action}</Badge>
                      </TableCell>
                      <TableCell>{log.module}</TableCell>
                      <TableCell className="font-mono text-sm">{log.entityType}</TableCell>
                      <TableCell className="font-mono text-sm">{log.ipAddress || '-'}</TableCell>
                      <TableCell>
                        {(log.statusCode || 200) < 400 ? (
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
      </Tabs>
      
      {/* Role Form Dialog */}
      <Dialog open={roleFormOpen} onOpenChange={setRoleFormOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{selectedRole ? 'Edit Role' : 'Create New Role'}</DialogTitle>
            <DialogDescription>
              {selectedRole ? 'Update role details' : 'Define a new role'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="code">Role Code *</Label>
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase().replace(/\s+/g, '_') })}
                  placeholder="SALES_MANAGER"
                  disabled={!!selectedRole?.isSystem}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Display Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Sales Manager"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the role..."
                rows={2}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="type">Role Type</Label>
                <Select
                  value={formData.type}
                  onValueChange={(v) => setFormData({ ...formData, type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLE_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="level">Hierarchy Level</Label>
                <Input
                  id="level"
                  type="number"
                  min={1}
                  max={10}
                  value={formData.level}
                  onChange={(e) => setFormData({ ...formData, level: parseInt(e.target.value) || 5 })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="accessScope">Access Scope</Label>
              <Select
                value={formData.accessScope}
                onValueChange={(v) => setFormData({ ...formData, accessScope: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ACCESS_SCOPES.map(scope => (
                    <SelectItem key={scope.value} value={scope.value}>{scope.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleFormOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveRole} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {selectedRole ? 'Update' : 'Create'}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Permission Matrix Dialog */}
      <Dialog open={permissionMatrixOpen} onOpenChange={setPermissionMatrixOpen}>
        <DialogContent className="max-w-[900px] max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              Permissions for {selectedRole?.name}
            </DialogTitle>
            <DialogDescription>
              {selectedRole?.permissionCount} permissions assigned
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[400px]">
            <div className="space-y-4 p-4">
              {Object.entries(groupedPermissions).map(([module, perms]) => (
                <div key={module} className="border rounded-lg p-4">
                  <h4 className="font-medium capitalize mb-2">{module}</h4>
                  <div className="flex flex-wrap gap-2">
                    {perms.map(perm => (
                      <Badge key={perm.id} variant="outline" className="text-xs">
                        {perm.action}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPermissionMatrixOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Deletion</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{itemToDelete?.name}</strong>? 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export { AdvancedRBACManagement };
