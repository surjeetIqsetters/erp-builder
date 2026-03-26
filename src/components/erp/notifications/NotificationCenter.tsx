'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useNotifications, useMarkNotificationRead, type Notification } from '@/hooks/use-erp-api';
import {
  Bell, Search, Plus, Filter, MoreHorizontal, Eye, Edit, Trash2,
  Phone, Mail, AlertTriangle, CheckCircle, Clock, MessageSquare, Send,
  TrendingUp, User, Calendar, Building, RefreshCw, Settings, X,
  AlertCircle, Info, Star, Zap, FileText, DollarSign, Users
} from 'lucide-react';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Unified notification type for component use
interface UnifiedNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  priority: string;
  isRead: boolean;
  createdAt: string;
  action: string;
}

// Format date
const formatDate = (date: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

// Mock notifications data
const mockNotifications = [
  { id: 'NOT001', type: 'BOOKING', title: 'New Booking Received', message: 'Booking BKG-2024-0256 has been created for Unit A-505', priority: 'HIGH', status: 'UNREAD', createdAt: '2024-03-18T15:30:00', action: 'View Booking' },
  { id: 'NOT002', type: 'PAYMENT', title: 'Payment Overdue', message: 'Payment of ₹15,00,000 is overdue for Booking BKG-2024-0189', priority: 'HIGH', status: 'UNREAD', createdAt: '2024-03-18T14:00:00', action: 'View Payment' },
  { id: 'NOT003', type: 'LEAD', title: 'Hot Lead Alert', message: 'Lead L-5678 has been marked as hot. Immediate follow-up required.', priority: 'HIGH', status: 'UNREAD', createdAt: '2024-03-18T12:45:00', action: 'View Lead' },
  { id: 'NOT004', type: 'SYSTEM', title: 'KYC Expiring', message: 'KYC documents for 5 customers are expiring in the next 7 days', priority: 'MEDIUM', status: 'UNREAD', createdAt: '2024-03-18T10:00:00', action: 'View KYC' },
  { id: 'NOT005', type: 'APPROVAL', title: 'Approval Required', message: 'Discount approval request for Booking BKG-2024-0234 is pending', priority: 'MEDIUM', status: 'READ', createdAt: '2024-03-17T16:30:00', action: 'Approve' },
  { id: 'NOT006', type: 'TASK', title: 'Task Due Today', message: 'You have 5 tasks due today. Please review and complete.', priority: 'MEDIUM', status: 'READ', createdAt: '2024-03-17T09:00:00', action: 'View Tasks' },
  { id: 'NOT007', type: 'PAYMENT', title: 'Payment Received', message: 'Payment of ₹25,00,000 received for Booking BKG-2024-0201', priority: 'LOW', status: 'READ', createdAt: '2024-03-16T14:30:00', action: 'View Receipt' },
  { id: 'NOT008', type: 'SYSTEM', title: 'System Maintenance', message: 'Scheduled maintenance on March 20th, 2 AM - 4 AM IST', priority: 'LOW', status: 'READ', createdAt: '2024-03-15T11:00:00', action: 'View Details' },
  { id: 'NOT009', type: 'AGREEMENT', title: 'Agreement Signed', message: 'Agreement for Unit B-303 has been digitally signed by the customer', priority: 'LOW', status: 'READ', createdAt: '2024-03-14T16:45:00', action: 'View Agreement' },
  { id: 'NOT010', type: 'BOOKING', title: 'Booking Cancelled', message: 'Booking BKG-2024-0178 has been cancelled. Refund pending.', priority: 'HIGH', status: 'UNREAD', createdAt: '2024-03-14T10:20:00', action: 'View Cancellation' },
];

// Stats data
const notificationStats = [
  { label: 'Unread', value: 24, icon: Bell, color: 'blue' },
  { label: 'High Priority', value: 8, icon: AlertCircle, color: 'red' },
  { label: 'Today', value: 12, icon: Calendar, color: 'amber' },
  { label: 'This Week', value: 45, icon: Clock, color: 'purple' },
];

// Type breakdown
const typeBreakdown = [
  { type: 'Booking', count: 35, icon: Building, color: 'bg-blue-500' },
  { type: 'Payment', count: 28, icon: DollarSign, color: 'bg-green-500' },
  { type: 'Lead', count: 22, icon: Users, color: 'bg-purple-500' },
  { type: 'Task', count: 18, icon: Calendar, color: 'bg-amber-500' },
  { type: 'System', count: 15, icon: Settings, color: 'bg-gray-500' },
];

export default function NotificationCenter() {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedNotification, setSelectedNotification] = useState<UnifiedNotification | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notifications, setNotifications] = useState<UnifiedNotification[]>([]);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from API
  const { data: notificationsData, isLoading } = useNotifications({
    limit: 50,
    unreadOnly: statusFilter === 'UNREAD' ? true : undefined,
  });

  const { mutate: markAsRead } = useMarkNotificationRead();

  // Update data when API loads - map to UnifiedNotification
  useEffect(() => {
    if (notificationsData?.notifications) {
      const unified: UnifiedNotification[] = notificationsData.notifications.map(n => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        priority: n.priority || 'MEDIUM',
        isRead: n.isRead,
        createdAt: n.createdAt,
        action: n.action || n.actionUrl || 'View',
      }));
      setNotifications(unified);
      setUseRealData(true);
    }
  }, [notificationsData]);

  // Map mock data to UnifiedNotification
  const mockUnified: UnifiedNotification[] = mockNotifications.map(n => ({
    id: n.id,
    type: n.type,
    title: n.title,
    message: n.message,
    priority: n.priority,
    isRead: n.status === 'READ',
    createdAt: n.createdAt,
    action: n.action,
  }));

  // Filter notifications
  const sourceNotifications = useRealData ? notifications : mockUnified;
  const filteredNotifications = sourceNotifications.filter(notification => {
    const matchesSearch = notification.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          notification.message.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === 'all' || notification.type === typeFilter;
    const matchesStatus = statusFilter === 'all' || 
                          (statusFilter === 'READ' && notification.isRead) ||
                          (statusFilter === 'UNREAD' && !notification.isRead);
    return matchesSearch && matchesType && matchesStatus;
  });

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'BOOKING': return Building;
      case 'PAYMENT': return DollarSign;
      case 'LEAD': return Users;
      case 'TASK': return Calendar;
      case 'SYSTEM': return Settings;
      case 'APPROVAL': return CheckCircle;
      case 'AGREEMENT': return FileText;
      default: return Bell;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'BOOKING': return 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400';
      case 'PAYMENT': return 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400';
      case 'LEAD': return 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400';
      case 'TASK': return 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400';
      case 'SYSTEM': return 'bg-gray-100 text-gray-600 dark:bg-gray-900/30 dark:text-gray-400';
      case 'APPROVAL': return 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400';
      case 'AGREEMENT': return 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'border-l-red-500';
      case 'MEDIUM': return 'border-l-amber-500';
      case 'LOW': return 'border-l-green-500';
      default: return 'border-l-gray-500';
    }
  };

  const markAllAsRead = () => {
    // Implementation for marking all as read
    console.log('Marking all as read');
  };

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {notificationStats.map((stat, idx) => (
          <Card key={idx} className="card-hover">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stat.value}</p>
                </div>
                <div className={cn(
                  "p-3 rounded-xl",
                  stat.color === 'blue' && "stat-gradient-blue",
                  stat.color === 'red' && "stat-gradient-rose",
                  stat.color === 'amber' && "stat-gradient-amber",
                  stat.color === 'purple' && "stat-gradient-purple"
                )}>
                  <stat.icon className={cn(
                    "h-5 w-5",
                    stat.color === 'blue' && "text-blue-600",
                    stat.color === 'red' && "text-red-600",
                    stat.color === 'amber' && "text-amber-600",
                    stat.color === 'purple' && "text-purple-600"
                  )} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Notifications List */}
        <div className="lg:col-span-3 space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search notifications..."
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="BOOKING">Booking</SelectItem>
                    <SelectItem value="PAYMENT">Payment</SelectItem>
                    <SelectItem value="LEAD">Lead</SelectItem>
                    <SelectItem value="TASK">Task</SelectItem>
                    <SelectItem value="SYSTEM">System</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="UNREAD">Unread</SelectItem>
                    <SelectItem value="READ">Read</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" onClick={markAllAsRead}>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Mark All Read
                </Button>
                <Button variant="outline" onClick={() => setSettingsOpen(true)}>
                  <Settings className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          <p className="text-sm text-gray-500">{filteredNotifications.length} notifications</p>

          {/* Notifications List */}
          <Card>
            <CardContent className="p-0">
              <ScrollArea className="h-[500px]">
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {filteredNotifications.map((notification) => {
                    const TypeIcon = getTypeIcon(notification.type);
                    const isUnread = !notification.isRead;
                    return (
                      <div 
                        key={notification.id}
                        className={cn(
                          "p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer border-l-4",
                          getPriorityColor(notification.type === 'PAYMENT' ? 'HIGH' : 'MEDIUM'),
                          isUnread && "bg-blue-50/50 dark:bg-blue-900/10"
                        )}
                        onClick={() => { setSelectedNotification(notification); setDetailOpen(true); }}
                      >
                        <div className="flex items-start gap-4">
                          <div className={cn("p-2 rounded-lg", getTypeColor(notification.type))}>
                            <TypeIcon className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className={cn(
                                "font-medium",
                                !notification.isRead
                                  ? "text-gray-900 dark:text-white" 
                                  : "text-gray-600 dark:text-gray-400"
                              )}>
                                {notification.title}
                              </h4>
                              {!notification.isRead && (
                                <span className="w-2 h-2 rounded-full bg-blue-500" />
                              )}
                            </div>
                            <p className="text-sm text-gray-500 mt-1 line-clamp-2">{notification.message}</p>
                            <div className="flex items-center gap-4 mt-2">
                              <span className="text-xs text-gray-400">{formatDate(notification.createdAt)}</span>
                              <Badge variant="outline" className="text-xs">{notification.type}</Badge>
                              {notification.priority === 'HIGH' && (
                                <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-xs">
                                  High Priority
                                </Badge>
                              )}
                            </div>
                          </div>
                          <Button variant="ghost" size="sm">
                            {notification.action}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Side Panel */}
        <div className="space-y-6">
          {/* Type Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>By Type</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {typeBreakdown.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <div className={cn("w-3 h-3 rounded-full", item.color)} />
                  <span className="flex-1 text-sm text-gray-900 dark:text-white">{item.type}</span>
                  <Badge variant="secondary">{item.count}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start">
                <CheckCircle className="h-4 w-4 mr-2" />
                Mark All as Read
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <Trash2 className="h-4 w-4 mr-2" />
                Clear All Notifications
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <Settings className="h-4 w-4 mr-2" />
                Notification Settings
              </Button>
            </CardContent>
          </Card>

          {/* Priority Legend */}
          <Card>
            <CardHeader>
              <CardTitle>Priority Levels</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded border-l-4 border-red-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400">High - Immediate attention</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded border-l-4 border-amber-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400">Medium - Today</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded border-l-4 border-green-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400">Low - When possible</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Notification Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {selectedNotification && (
                <div className={cn("p-2 rounded-lg", getTypeColor(selectedNotification.type))}>
                  {React.createElement(getTypeIcon(selectedNotification.type), { className: "h-5 w-5" })}
                </div>
              )}
              {selectedNotification?.title}
            </DialogTitle>
          </DialogHeader>
          {selectedNotification && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">{selectedNotification.type}</Badge>
                <Badge className={cn(
                  selectedNotification.priority === 'HIGH' && "bg-red-100 text-red-700",
                  selectedNotification.priority === 'MEDIUM' && "bg-amber-100 text-amber-700",
                  selectedNotification.priority === 'LOW' && "bg-green-100 text-green-700"
                )}>
                  {selectedNotification.priority} Priority
                </Badge>
                {!selectedNotification.isRead && (
                  <Badge className="bg-blue-100 text-blue-700">New</Badge>
                )}
              </div>

              <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                <p className="text-gray-900 dark:text-white">{selectedNotification.message}</p>
              </div>

              <div className="text-sm text-gray-500">
                <p>Received: {formatDate(selectedNotification.createdAt)}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailOpen(false)}>Close</Button>
            <Button variant="outline">
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
            <Button>
              {selectedNotification?.action}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Settings Dialog */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Notification Settings</DialogTitle>
            <DialogDescription>Configure your notification preferences</DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            {[
              { label: 'Booking Notifications', description: 'Get notified for new bookings and updates', enabled: true },
              { label: 'Payment Alerts', description: 'Payment received, overdue, and failed alerts', enabled: true },
              { label: 'Lead Updates', description: 'New leads and status changes', enabled: true },
              { label: 'Task Reminders', description: 'Task due date reminders', enabled: false },
              { label: 'System Notifications', description: 'Maintenance and system updates', enabled: false },
            ].map((setting, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{setting.label}</p>
                  <p className="text-sm text-gray-500">{setting.description}</p>
                </div>
                <Button variant={setting.enabled ? "default" : "outline"} size="sm">
                  {setting.enabled ? 'On' : 'Off'}
                </Button>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSettingsOpen(false)}>Cancel</Button>
            <Button onClick={() => setSettingsOpen(false)}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
