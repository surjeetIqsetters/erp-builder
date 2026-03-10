'use client';

import { useState, useEffect } from 'react';
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
  Button, Input, Badge, Avatar, AvatarFallback,
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
  ScrollArea, Separator, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger
} from '@/components/ui';
import {
  Users, Search, Shield, User, Building2, Briefcase, Crown,
  Mail, Phone, ChevronRight, RefreshCw, Loader2, Check, X, Eye
} from 'lucide-react';

interface Permission {
  code: string;
  name: string;
}

interface Role {
  id: string;
  code: string;
  name: string;
  type: string;
  level: number;
  isPrimary: boolean;
  permissions: string[];
}

interface Account {
  id: string;
  email: string;
  name: string;
  phone?: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  roles: Role[];
  profileType?: string;
}

interface AccountSwitcherProps {
  currentUserId?: string;
  onSwitch: (user: any, token: string) => void;
}

const getRoleBadgeColor = (type: string, code: string) => {
  if (code.includes('SUPER') || code.includes('ADMIN')) return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
  if (type === 'INTERNAL') return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
  if (type === 'EXTERNAL') return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
  return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
};

const getRoleIcon = (code: string) => {
  if (code.includes('SUPER') || code.includes('ADMIN')) return <Crown className="h-3 w-3" />;
  if (code.includes('SALES')) return <Briefcase className="h-3 w-3" />;
  if (code.includes('CHANNEL') || code.includes('PARTNER')) return <Building2 className="h-3 w-3" />;
  return <User className="h-3 w-3" />;
};

export function AccountSwitcher({ currentUserId, onSwitch }: AccountSwitcherProps) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'internal' | 'external' | 'customer'>('all');
  const [switching, setSwitching] = useState<string | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const fetchAccounts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/accounts');
      const data = await res.json();
      if (data.success) {
        setAccounts(data.data);
      }
    } catch (err) {
      console.error('Error fetching accounts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleSwitch = async (userId: string, roleId?: string) => {
    setSwitching(userId);
    try {
      const res = await fetch('/api/admin/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, roleId }),
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('erp_token', data.data.accessToken);
        localStorage.setItem('erp_user', JSON.stringify(data.data.user));
        onSwitch(data.data.user, data.data.accessToken);
      }
    } catch (err) {
      console.error('Error switching account:', err);
    } finally {
      setSwitching(null);
      setDetailOpen(false);
    }
  };

  const filteredAccounts = accounts.filter(acc => {
    const matchesSearch = 
      acc.name.toLowerCase().includes(search.toLowerCase()) ||
      acc.email.toLowerCase().includes(search.toLowerCase()) ||
      acc.roles.some(r => r.name.toLowerCase().includes(search.toLowerCase()));
    
    const matchesFilter = filter === 'all' || 
      acc.roles.some(r => r.type.toLowerCase() === filter);
    
    return matchesSearch && matchesFilter;
  });

  const groupedAccounts = filteredAccounts.reduce((acc, account) => {
    const primaryRole = account.roles.find(r => r.isPrimary) || account.roles[0];
    const type = primaryRole?.type || 'CUSTOMER';
    if (!acc[type]) acc[type] = [];
    acc[type].push(account);
    return acc;
  }, {} as Record<string, Account[]>);

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="h-5 w-5" />
              Account Panel
            </CardTitle>
            <CardDescription>
              Click any account to instantly sign in
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={fetchAccounts} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            className="pl-9"
            placeholder="Search by name, email, or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 flex-wrap">
          {[
            { key: 'all', label: 'All' },
            { key: 'internal', label: 'Internal' },
            { key: 'external', label: 'External' },
            { key: 'customer', label: 'Customer' },
          ].map(({ key, label }) => (
            <Button
              key={key}
              variant={filter === key ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(key as any)}
            >
              {label}
            </Button>
          ))}
        </div>

        {/* Account List */}
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        ) : (
          <ScrollArea className="h-[400px] pr-4">
            <div className="space-y-6">
              {Object.entries(groupedAccounts).map(([type, accs]) => (
                <div key={type}>
                  <h4 className="text-sm font-medium text-gray-500 mb-2 uppercase tracking-wide">
                    {type} ({accs.length})
                  </h4>
                  <div className="space-y-2">
                    {accs.map((account) => (
                      <div
                        key={account.id}
                        className={`
                          p-3 rounded-lg border border-gray-200 dark:border-gray-700 
                          hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer
                          transition-all duration-200
                          ${currentUserId === account.id ? 'ring-2 ring-primary' : ''}
                        `}
                        onClick={() => {
                          setSelectedAccount(account);
                          setDetailOpen(true);
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarFallback className={`
                              ${account.isActive ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900' : 'bg-gray-300 dark:bg-gray-600'}
                            `}>
                              {account.name.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-medium truncate">{account.name}</span>
                              {!account.isActive && (
                                <Badge variant="secondary" className="text-xs">Inactive</Badge>
                              )}
                              {currentUserId === account.id && (
                                <Badge className="text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                                  Current
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                              <Mail className="h-3 w-3" />
                              <span className="truncate">{account.email}</span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1 justify-end">
                            {account.roles.slice(0, 2).map((role) => (
                              <Badge key={role.id} className={`text-xs ${getRoleBadgeColor(role.type, role.code)}`}>
                                {getRoleIcon(role.code)}
                                <span className="ml-1">{role.name}</span>
                              </Badge>
                            ))}
                            {account.roles.length > 2 && (
                              <Badge variant="outline" className="text-xs">
                                +{account.roles.length - 2}
                              </Badge>
                            )}
                          </div>
                          <ChevronRight className="h-4 w-4 text-gray-400" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>

      {/* Account Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Account Details</DialogTitle>
            <DialogDescription>
              View account info and switch to this account
            </DialogDescription>
          </DialogHeader>
          {selectedAccount && (
            <div className="space-y-4">
              {/* Account Info */}
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="text-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900">
                    {selectedAccount.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-lg font-semibold">{selectedAccount.name}</h3>
                  <p className="text-sm text-gray-500">{selectedAccount.email}</p>
                  {selectedAccount.phone && (
                    <p className="text-sm text-gray-500 flex items-center gap-1">
                      <Phone className="h-3 w-3" />
                      {selectedAccount.phone}
                    </p>
                  )}
                </div>
              </div>

              <Separator />

              {/* Roles */}
              <div>
                <h4 className="text-sm font-medium mb-2">Available Roles</h4>
                <div className="space-y-2">
                  {selectedAccount.roles.map((role) => (
                    <div
                      key={role.id}
                      className={`
                        p-3 rounded-lg border border-gray-200 dark:border-gray-700
                        hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer
                        transition-colors
                      `}
                      onClick={() => handleSwitch(selectedAccount.id, role.id)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge className={getRoleBadgeColor(role.type, role.code)}>
                            {getRoleIcon(role.code)}
                            <span className="ml-1">{role.name}</span>
                          </Badge>
                          {role.isPrimary && (
                            <Badge variant="outline" className="text-xs">Primary</Badge>
                          )}
                        </div>
                        <Button
                          size="sm"
                          disabled={switching === selectedAccount.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSwitch(selectedAccount.id, role.id);
                          }}
                        >
                          {switching === selectedAccount.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : currentUserId === selectedAccount.id ? (
                            <>
                              <Eye className="h-4 w-4 mr-1" />
                              Current
                            </>
                          ) : (
                            <>
                              <Shield className="h-4 w-4 mr-1" />
                              Sign In
                            </>
                          )}
                        </Button>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Level {role.level} • {role.type} • {role.permissions.length} permissions
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
