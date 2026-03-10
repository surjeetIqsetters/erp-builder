'use client';

import { useState, useEffect } from 'react';
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
  Button, Input, Label, Textarea, Badge, Switch,
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter,
  ScrollArea, Separator, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui';
import {
  Shield, Plus, Edit, Trash2, RefreshCw, Loader2, Crown,
  Users, Check, X, ChevronDown, Save, AlertTriangle
} from 'lucide-react';

interface Permission {
  id: string;
  code: string;
  name: string;
  module: string;
  action: string;
  resource: string;
  scope: string;
}

interface RoleData {
  id: string;
  code: string;
  name: string;
  description?: string;
  type: string;
  level: number;
  isActive: boolean;
  isSystem: boolean;
  userCount: number;
  permissions: { id: string; code: string; name: string; module: string; }[];
}

interface RoleCreatorProps {
  currentUserRole?: string;
}

const ROLE_TYPES = [
  { value: 'INTERNAL', label: 'Internal (Employees)', description: 'Builder organization staff' },
  { value: 'EXTERNAL', label: 'External (Partners)', description: 'Channel partners, vendors' },
  { value: 'CUSTOMER', label: 'Customer', description: 'End customers/buyers' },
];

const LEVELS = [
  { value: 0, label: 'Level 0 - Super Admin', description: 'Full system access' },
  { value: 10, label: 'Level 10 - Admin', description: 'Administrative access' },
  { value: 20, label: 'Level 20 - Manager', description: 'Team management' },
  { value: 30, label: 'Level 30 - Senior', description: 'Senior staff' },
  { value: 40, label: 'Level 40 - Executive', description: 'Regular staff' },
  { value: 50, label: 'Level 50 - Junior', description: 'Junior staff' },
  { value: 99, label: 'Level 99 - Basic', description: 'Basic access' },
];

export function RoleCreator({ currentUserRole }: RoleCreatorProps) {
  const [roles, setRoles] = useState<RoleData[]>([]);
  const [permissionsByModule, setPermissionsByModule] = useState<Record<string, Permission[]>>({});
  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Form state
  const [editOpen, setEditOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  
  // New/Edit role form
  const [editingRole, setEditingRole] = useState<RoleData | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    type: 'INTERNAL',
    level: 99,
    isActive: true,
    selectedPermissions: [] as string[],
  });

  const isSuperAdmin = currentUserRole?.includes('SUPER') || currentUserRole?.includes('ADMIN');

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/roles');
      const data = await res.json();
      if (data.success) {
        setRoles(data.data.roles);
        setPermissionsByModule(data.data.permissionsByModule);
        setAllPermissions(data.data.allPermissions);
      }
    } catch (err) {
      console.error('Error fetching roles:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      description: '',
      type: 'INTERNAL',
      level: 99,
      isActive: true,
      selectedPermissions: [],
    });
    setEditingRole(null);
  };

  const openEditDialog = (role?: RoleData) => {
    if (role) {
      setEditingRole(role);
      setFormData({
        name: role.name,
        code: role.code,
        description: role.description || '',
        type: role.type,
        level: role.level,
        isActive: role.isActive,
        selectedPermissions: role.permissions.map(p => p.id),
      });
    } else {
      resetForm();
    }
    setEditOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.code) return;
    
    setSaving(true);
    try {
      const url = '/api/admin/roles';
      const method = editingRole ? 'PUT' : 'POST';
      const body = editingRole 
        ? { id: editingRole.id, ...formData }
        : formData;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      
      const data = await res.json();
      if (data.success) {
        setEditOpen(false);
        resetForm();
        fetchData();
      } else {
        alert(data.error?.message || 'Failed to save role');
      }
    } catch (err) {
      console.error('Error saving role:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/roles?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setDeleteConfirm(null);
        fetchData();
      } else {
        alert(data.error?.message || 'Failed to delete role');
      }
    } catch (err) {
      console.error('Error deleting role:', err);
    } finally {
      setDeleting(false);
    }
  };

  const toggleModulePermissions = (module: string, select: boolean) => {
    const modulePerms = permissionsByModule[module]?.map(p => p.id) || [];
    if (select) {
      setFormData(prev => ({
        ...prev,
        selectedPermissions: [...new Set([...prev.selectedPermissions, ...modulePerms])]
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        selectedPermissions: prev.selectedPermissions.filter(id => !modulePerms.includes(id))
      }));
    }
  };

  const isModuleSelected = (module: string) => {
    const modulePerms = permissionsByModule[module] || [];
    return modulePerms.length > 0 && modulePerms.every(p => formData.selectedPermissions.includes(p.id));
  };

  const isModulePartiallySelected = (module: string) => {
    const modulePerms = permissionsByModule[module] || [];
    const selected = modulePerms.filter(p => formData.selectedPermissions.includes(p.id));
    return selected.length > 0 && selected.length < modulePerms.length;
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Role Management
            </CardTitle>
            <CardDescription>
              Create and manage custom roles with permissions
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            {isSuperAdmin && (
              <Button size="sm" onClick={() => openEditDialog()}>
                <Plus className="h-4 w-4 mr-1" />
                Create Role
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        ) : (
          <ScrollArea className="h-[500px] pr-4">
            <div className="space-y-3">
              {roles.map((role) => (
                <div
                  key={role.id}
                  className={`
                    p-4 rounded-lg border border-gray-200 dark:border-gray-700
                    ${role.isSystem ? 'bg-gray-50 dark:bg-gray-800/50' : ''}
                  `}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold">{role.name}</span>
                        <Badge variant="outline" className="font-mono text-xs">
                          {role.code}
                        </Badge>
                        {role.isSystem && (
                          <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                            <Crown className="h-3 w-3 mr-1" />
                            System
                          </Badge>
                        )}
                        <Badge className={`
                          ${role.type === 'INTERNAL' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' : ''}
                          ${role.type === 'EXTERNAL' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' : ''}
                          ${role.type === 'CUSTOMER' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : ''}
                        `}>
                          {role.type}
                        </Badge>
                        {!role.isActive && (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </div>
                      {role.description && (
                        <p className="text-sm text-gray-500 mt-1">{role.description}</p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {role.userCount} users
                        </span>
                        <span>Level {role.level}</span>
                        <span>{role.permissions.length} permissions</span>
                      </div>
                      {/* Permission badges */}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {role.permissions.slice(0, 6).map((perm) => (
                          <Badge key={perm.id} variant="secondary" className="text-xs">
                            {perm.code}
                          </Badge>
                        ))}
                        {role.permissions.length > 6 && (
                          <Badge variant="outline" className="text-xs">
                            +{role.permissions.length - 6} more
                          </Badge>
                        )}
                      </div>
                    </div>
                    {isSuperAdmin && !role.isSystem && (
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(role)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => setDeleteConfirm(role.id)}
                          disabled={role.userCount > 0}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>

      {/* Create/Edit Role Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {editingRole ? 'Edit Role' : 'Create New Role'}
            </DialogTitle>
            <DialogDescription>
              {editingRole 
                ? 'Modify role details and permissions'
                : 'Define a new role with custom permissions'
              }
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="flex-1 -mx-6 px-6">
            <div className="space-y-6 py-4">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Role Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setFormData(prev => ({
                        ...prev,
                        name,
                        code: prev.code || name.toUpperCase().replace(/\s+/g, '_')
                      }));
                    }}
                    placeholder="e.g., Sales Manager"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="code">Role Code *</Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                    placeholder="e.g., SALES_MANAGER"
                    className="font-mono"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Brief description of this role's responsibilities"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Role Type</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(v) => setFormData(prev => ({ ...prev, type: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLE_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>
                          <div>
                            <span>{t.label}</span>
                            <span className="text-xs text-gray-500 ml-2">{t.description}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Access Level</Label>
                  <Select
                    value={String(formData.level)}
                    onValueChange={(v) => setFormData(prev => ({ ...prev, level: parseInt(v) }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LEVELS.map((l) => (
                        <SelectItem key={l.value} value={String(l.value)}>
                          <div>
                            <span>{l.label}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  id="isActive"
                  checked={formData.isActive}
                  onCheckedChange={(v) => setFormData(prev => ({ ...prev, isActive: v }))}
                />
                <Label htmlFor="isActive">Active</Label>
              </div>

              <Separator />

              {/* Permissions */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Permissions</Label>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setFormData(prev => ({ 
                        ...prev, 
                        selectedPermissions: allPermissions.map(p => p.id) 
                      }))}
                    >
                      Select All
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setFormData(prev => ({ ...prev, selectedPermissions: [] }))}
                    >
                      Clear All
                    </Button>
                  </div>
                </div>
                
                <Accordion type="multiple" className="border rounded-lg">
                  {Object.entries(permissionsByModule).map(([module, perms]) => (
                    <AccordionItem key={module} value={module}>
                      <AccordionTrigger className="px-4 hover:no-underline">
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isModuleSelected(module)}
                            ref={(el) => {
                              if (el) el.indeterminate = isModulePartiallySelected(module);
                            }}
                            onChange={(e) => {
                              e.stopPropagation();
                              toggleModulePermissions(module, e.target.checked);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="h-4 w-4"
                          />
                          <span className="font-medium capitalize">{module}</span>
                          <Badge variant="secondary" className="text-xs">
                            {perms.filter(p => formData.selectedPermissions.includes(p.id)).length}/{perms.length}
                          </Badge>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-4 pb-4">
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {perms.map((perm) => (
                            <label
                              key={perm.id}
                              className={`
                                flex items-center gap-2 p-2 rounded border cursor-pointer
                                transition-colors text-sm
                                ${formData.selectedPermissions.includes(perm.id)
                                  ? 'bg-primary/10 border-primary'
                                  : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                                }
                              `}
                            >
                              <input
                                type="checkbox"
                                checked={formData.selectedPermissions.includes(perm.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setFormData(prev => ({
                                      ...prev,
                                      selectedPermissions: [...prev.selectedPermissions, perm.id]
                                    }));
                                  } else {
                                    setFormData(prev => ({
                                      ...prev,
                                      selectedPermissions: prev.selectedPermissions.filter(id => id !== perm.id)
                                    }));
                                  }
                                }}
                                className="h-4 w-4"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="font-medium truncate">{perm.action}</div>
                                <div className="text-xs text-gray-500 truncate">{perm.resource}</div>
                              </div>
                            </label>
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="border-t pt-4">
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving || !formData.name || !formData.code}>
              {saving ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-1" />
              )}
              {editingRole ? 'Update Role' : 'Create Role'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Delete Role
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this role? This action cannot be undone.
              Users with this role will need to be assigned a new role.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
              disabled={deleting}
            >
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
