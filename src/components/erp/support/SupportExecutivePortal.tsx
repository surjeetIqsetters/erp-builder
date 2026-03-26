'use client';

import { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Badge
} from '@/components/ui/badge';
import {
  Button
} from '@/components/ui/button';
import {
  Progress
} from '@/components/ui/progress';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Input
} from '@/components/ui/input';
import {
  Label
} from '@/components/ui/label';
import {
  Textarea
} from '@/components/ui/textarea';
import {
  ScrollArea
} from '@/components/ui/scroll-area';
import {
  Separator
} from '@/components/ui/separator';
import {
  Headphones,
  Ticket,
  Users,
  MessageSquare,
  Clock,
  CheckCircle,
  ArrowUpRight,
  Bell,
  AlertTriangle,
  Phone,
  Mail,
  Search,
  Filter,
  Calendar,
  FileText,
  Send,
  User,
  Building,
  BookOpen,
  ChevronRight,
  X,
  TrendingUp,
  Loader2,
} from 'lucide-react';
import { useSupportTickets } from '@/hooks/use-erp-api';

// Types
interface TicketData {
  id: string;
  subject: string;
  customer: string;
  customerEmail: string;
  status: 'open' | 'in_progress' | 'pending' | 'resolved' | 'escalated';
  priority: 'low' | 'medium' | 'high' | 'critical';
  category: string;
  slaDeadline: Date;
  createdAt: Date;
  lastUpdated: Date;
  assignedBy: string;
  description: string;
}

interface Notification {
  id: string;
  type: 'assignment' | 'escalation_return' | 'reminder' | 'info';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  fromLead: boolean;
}

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  totalTickets: number;
  resolvedTickets: number;
  lastContact: Date;
  property: string;
}

interface CommunicationLog {
  id: string;
  ticketId: string;
  type: 'call' | 'email' | 'chat';
  summary: string;
  timestamp: Date;
  duration?: number;
}

interface KnowledgeArticle {
  id: string;
  title: string;
  category: string;
  views: number;
  helpful: number;
  lastUpdated: Date;
}

// Mock Data
const mockTickets: TicketData[] = [
  {
    id: 'TKT-001',
    subject: 'Payment not reflected in account',
    customer: 'Amit Sharma',
    customerEmail: 'amit.sharma@email.com',
    status: 'in_progress',
    priority: 'high',
    category: 'Payments',
    slaDeadline: new Date(Date.now() + 2 * 60 * 60 * 1000),
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
    lastUpdated: new Date(Date.now() - 30 * 60 * 1000),
    assignedBy: 'Priya Singh (Support Lead)',
    description: 'Customer made a payment of Rs. 5,00,000 but it is not showing in their account.',
  },
  {
    id: 'TKT-002',
    subject: 'Unable to download agreement',
    customer: 'Priya Patel',
    customerEmail: 'priya.patel@email.com',
    status: 'open',
    priority: 'medium',
    category: 'Documents',
    slaDeadline: new Date(Date.now() + 6 * 60 * 60 * 1000),
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    lastUpdated: new Date(Date.now() - 2 * 60 * 60 * 1000),
    assignedBy: 'Priya Singh (Support Lead)',
    description: 'Customer is unable to download the sale agreement from the portal.',
  },
  {
    id: 'TKT-003',
    subject: 'Construction delay inquiry',
    customer: 'Rajesh Kumar',
    customerEmail: 'rajesh.kumar@email.com',
    status: 'pending',
    priority: 'high',
    category: 'Construction',
    slaDeadline: new Date(Date.now() + 1 * 60 * 60 * 1000),
    createdAt: new Date(Date.now() - 8 * 60 * 60 * 1000),
    lastUpdated: new Date(Date.now() - 1 * 60 * 60 * 1000),
    assignedBy: 'Priya Singh (Support Lead)',
    description: 'Customer asking about the delay in Phase 2 construction completion.',
  },
  {
    id: 'TKT-004',
    subject: 'Wrong property details shown',
    customer: 'Sneha Reddy',
    customerEmail: 'sneha.reddy@email.com',
    status: 'resolved',
    priority: 'low',
    category: 'Data Issue',
    slaDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000),
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    lastUpdated: new Date(Date.now() - 2 * 60 * 60 * 1000),
    assignedBy: 'Priya Singh (Support Lead)',
    description: 'Property details showing incorrect carpet area in the portal.',
  },
  {
    id: 'TKT-005',
    subject: 'Refund request for booking cancellation',
    customer: 'Vikram Singh',
    customerEmail: 'vikram.singh@email.com',
    status: 'escalated',
    priority: 'critical',
    category: 'Refunds',
    slaDeadline: new Date(Date.now() + 30 * 60 * 1000),
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
    lastUpdated: new Date(Date.now() - 15 * 60 * 1000),
    assignedBy: 'Priya Singh (Support Lead)',
    description: 'Customer requesting refund for cancelled booking. Amount: Rs. 10,00,000.',
  },
];

const mockNotifications: Notification[] = [
  {
    id: 'N-001',
    type: 'assignment',
    title: 'New Ticket Assigned',
    message: 'TKT-005 has been assigned to you by Support Lead. Priority: Critical',
    timestamp: new Date(Date.now() - 15 * 60 * 1000),
    read: false,
    fromLead: true,
  },
  {
    id: 'N-002',
    type: 'escalation_return',
    title: 'Escalation Returned',
    message: 'TKT-003 has been returned from Support Lead for additional information.',
    timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000),
    read: false,
    fromLead: true,
  },
  {
    id: 'N-003',
    type: 'reminder',
    title: 'SLA Reminder',
    message: 'TKT-001 is approaching SLA deadline. 2 hours remaining.',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
    read: true,
    fromLead: false,
  },
  {
    id: 'N-004',
    type: 'assignment',
    title: 'New Ticket Assigned',
    message: 'TKT-002 has been assigned to you for resolution.',
    timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000),
    read: true,
    fromLead: true,
  },
];

const mockCustomers: Customer[] = [
  {
    id: 'C-001',
    name: 'Amit Sharma',
    email: 'amit.sharma@email.com',
    phone: '+91 98765 43210',
    totalTickets: 5,
    resolvedTickets: 4,
    lastContact: new Date(Date.now() - 30 * 60 * 1000),
    property: 'Prestige Lakeside - Unit A-402',
  },
  {
    id: 'C-002',
    name: 'Priya Patel',
    email: 'priya.patel@email.com',
    phone: '+91 87654 32109',
    totalTickets: 3,
    resolvedTickets: 2,
    lastContact: new Date(Date.now() - 2 * 60 * 60 * 1000),
    property: 'Brigade Gateway - Unit B-501',
  },
  {
    id: 'C-003',
    name: 'Rajesh Kumar',
    email: 'rajesh.kumar@email.com',
    phone: '+91 76543 21098',
    totalTickets: 8,
    resolvedTickets: 6,
    lastContact: new Date(Date.now() - 1 * 60 * 60 * 1000),
    property: 'Sobha Dream Acres - Phase 2',
  },
  {
    id: 'C-004',
    name: 'Sneha Reddy',
    email: 'sneha.reddy@email.com',
    phone: '+91 65432 10987',
    totalTickets: 2,
    resolvedTickets: 2,
    lastContact: new Date(Date.now() - 24 * 60 * 60 * 1000),
    property: 'Phoenix One - Unit C-301',
  },
];

const mockCommunications: CommunicationLog[] = [
  {
    id: 'COM-001',
    ticketId: 'TKT-001',
    type: 'call',
    summary: 'Discussed payment issue. Customer confirmed payment was made via UPI. Transaction ID collected.',
    timestamp: new Date(Date.now() - 30 * 60 * 1000),
    duration: 8,
  },
  {
    id: 'COM-002',
    ticketId: 'TKT-001',
    type: 'email',
    summary: 'Sent email requesting bank statement screenshot for verification.',
    timestamp: new Date(Date.now() - 45 * 60 * 1000),
  },
  {
    id: 'COM-003',
    ticketId: 'TKT-003',
    type: 'chat',
    summary: 'Live chat session. Customer wants construction update for Tower B.',
    timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000),
  },
  {
    id: 'COM-004',
    ticketId: 'TKT-005',
    type: 'call',
    summary: 'Initial call regarding refund. Customer is upset about delay. Escalated to Support Lead.',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
    duration: 15,
  },
];

const mockKnowledgeBase: KnowledgeArticle[] = [
  {
    id: 'KB-001',
    title: 'How to process refund requests',
    category: 'Payments',
    views: 245,
    helpful: 92,
    lastUpdated: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
  },
  {
    id: 'KB-002',
    title: 'Document download troubleshooting',
    category: 'Technical',
    views: 189,
    helpful: 88,
    lastUpdated: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
  },
  {
    id: 'KB-003',
    title: 'Construction status inquiry handling',
    category: 'Construction',
    views: 156,
    helpful: 85,
    lastUpdated: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
  },
  {
    id: 'KB-004',
    title: 'Escalation procedures',
    category: 'Process',
    views: 312,
    helpful: 95,
    lastUpdated: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
  },
  {
    id: 'KB-005',
    title: 'Customer communication templates',
    category: 'Communication',
    views: 428,
    helpful: 97,
    lastUpdated: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
  },
];

// Utility functions
const formatTimeAgo = (date: Date): string => {
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) return `${diffDays}d ago`;
  if (diffHours > 0) return `${diffHours}h ago`;
  return `${diffMins}m ago`;
};

const formatSLATime = (deadline: Date): { text: string; urgent: boolean; percentage: number } => {
  const diffMs = deadline.getTime() - Date.now();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMins / 60);

  const totalMins = 8 * 60; // Assume 8 hours SLA
  const percentage = Math.max(0, Math.min(100, ((totalMins - diffMins) / totalMins) * 100));

  if (diffMs < 0) {
    return { text: 'Overdue', urgent: true, percentage: 100 };
  }
  if (diffMins < 60) {
    return { text: `${diffMins}m left`, urgent: true, percentage };
  }
  if (diffHours < 2) {
    return { text: `${diffHours}h ${diffMins % 60}m left`, urgent: true, percentage };
  }
  return { text: `${diffHours}h left`, urgent: false, percentage };
};

const getStatusBadge = (status: TicketData['status']) => {
  const variants: Record<TicketData['status'], { variant: 'default' | 'secondary' | 'destructive' | 'outline'; className: string }> = {
    open: { variant: 'outline', className: 'bg-blue-50 text-blue-700 border-blue-200' },
    in_progress: { variant: 'default', className: 'bg-amber-50 text-amber-700 border-amber-200' },
    pending: { variant: 'secondary', className: 'bg-purple-50 text-purple-700 border-purple-200' },
    resolved: { variant: 'outline', className: 'bg-green-50 text-green-700 border-green-200' },
    escalated: { variant: 'destructive', className: 'bg-red-50 text-red-700 border-red-200' },
  };
  const labels: Record<TicketData['status'], string> = {
    open: 'Open',
    in_progress: 'In Progress',
    pending: 'Pending',
    resolved: 'Resolved',
    escalated: 'Escalated',
  };
  return (
    <Badge variant={variants[status].variant} className={variants[status].className}>
      {labels[status]}
    </Badge>
  );
};

const getPriorityBadge = (priority: TicketData['priority']) => {
  const colors: Record<TicketData['priority'], string> = {
    low: 'bg-gray-100 text-gray-700',
    medium: 'bg-blue-100 text-blue-700',
    high: 'bg-orange-100 text-orange-700',
    critical: 'bg-red-100 text-red-700',
  };
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium ${colors[priority]}`}>
      {priority.charAt(0).toUpperCase() + priority.slice(1)}
    </span>
  );
};

const getNotificationIcon = (type: Notification['type']) => {
  switch (type) {
    case 'assignment':
      return <Ticket className="h-4 w-4 text-blue-600" />;
    case 'escalation_return':
      return <ArrowUpRight className="h-4 w-4 text-amber-600" />;
    case 'reminder':
      return <Clock className="h-4 w-4 text-red-600" />;
    default:
      return <Bell className="h-4 w-4 text-gray-600" />;
  }
};

// Main Component
function SupportExecutivePortal() {
  const [tickets, setTickets] = useState<TicketData[]>(mockTickets);
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications);
  const [selectedTicket, setSelectedTicket] = useState<TicketData | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showResolutionDialog, setShowResolutionDialog] = useState(false);
  const [showEscalationDialog, setShowEscalationDialog] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [escalationReason, setEscalationReason] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from API
  const { data: ticketsData, isLoading, refetch: refetchTickets } = useSupportTickets({ limit: 50 });

  // Update tickets when API data loads
  useEffect(() => {
    if (ticketsData?.tickets) {
      const apiTickets: TicketData[] = ticketsData.tickets.map((t: { id: string; subject: string; customer?: { name: string; email: string }; status: string; priority: string; category?: string; createdAt: string; updatedAt: string; assignedTo?: { name: string }; description?: string }) => ({
        id: t.id,
        subject: t.subject,
        customer: t.customer?.name || 'Customer',
        customerEmail: t.customer?.email || '',
        status: t.status === 'RESOLVED' ? 'resolved' : t.status === 'IN_PROGRESS' ? 'in_progress' : 'open',
        priority: t.priority === 'URGENT' ? 'critical' : t.priority?.toLowerCase() as TicketData['priority'],
        category: t.category || 'General',
        slaDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdAt: new Date(t.createdAt),
        lastUpdated: new Date(t.updatedAt || t.createdAt),
        assignedBy: t.assignedTo?.name || 'System',
        description: t.description || '',
      }));
      setTickets(apiTickets);
      setUseRealData(true);
    }
  }, [ticketsData]);

  // Stats calculations
  const myTickets = tickets.filter(t => t.status !== 'resolved').length;
  const resolvedToday = tickets.filter(t => t.status === 'resolved').length;
  const avgResolutionTime = '2.5h';
  const satisfactionScore = 4.7;

  const unreadNotifications = notifications.filter(n => !n.read).length;

  // Filter tickets
  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = ticket.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || ticket.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || ticket.priority === priorityFilter;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  // Handle resolution
  const handleResolve = () => {
    if (selectedTicket && resolutionNotes) {
      setTickets(tickets.map(t =>
        t.id === selectedTicket.id
          ? { ...t, status: 'resolved' as const, lastUpdated: new Date() }
          : t
      ));
      setShowResolutionDialog(false);
      setResolutionNotes('');
      setSelectedTicket(null);
    }
  };

  // Handle escalation
  const handleEscalate = () => {
    if (selectedTicket && escalationReason) {
      setTickets(tickets.map(t =>
        t.id === selectedTicket.id
          ? { ...t, status: 'escalated' as const, lastUpdated: new Date() }
          : t
      ));
      setShowEscalationDialog(false);
      setEscalationReason('');
      setSelectedTicket(null);
    }
  };

  // Mark notification as read
  const markNotificationRead = (id: string) => {
    setNotifications(notifications.map(n =>
      n.id === id ? { ...n, read: true } : n
    ));
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 dark:from-green-700 dark:to-emerald-700 text-white">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-white/20 flex items-center justify-center">
                <Headphones className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-semibold">Rahul Verma</h1>
                <p className="text-green-100 text-sm">rahul.verma@realestateserp.com</p>
              </div>
              <Badge className="ml-2 bg-white/20 text-white border-white/30 hover:bg-white/30">
                Support Executive
              </Badge>
            </div>
            <div className="flex items-center gap-4">
              {/* Notifications */}
              <div className="relative">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/20 relative"
                  onClick={() => setShowNotifications(!showNotifications)}
                >
                  <Bell className="h-5 w-5" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-xs flex items-center justify-center">
                      {unreadNotifications}
                    </span>
                  )}
                </Button>
                {showNotifications && (
                  <Card className="absolute right-0 top-12 w-80 z-50 shadow-lg">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Notifications</CardTitle>
                      <CardDescription>From Support Lead</CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                      <ScrollArea className="h-72">
                        {notifications.map((notification) => (
                          <div
                            key={notification.id}
                            className={`p-3 border-b cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 ${
                              !notification.read ? 'bg-blue-50/50 dark:bg-blue-900/20' : ''
                            }`}
                            onClick={() => markNotificationRead(notification.id)}
                          >
                            <div className="flex items-start gap-3">
                              <div className="mt-0.5">
                                {getNotificationIcon(notification.type)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                  {notification.title}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                  {notification.message}
                                </p>
                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                  {formatTimeAgo(notification.timestamp)}
                                </p>
                              </div>
                              {notification.fromLead && (
                                <Badge variant="outline" className="text-xs shrink-0">
                                  Lead
                                </Badge>
                              )}
                            </div>
                          </div>
                        ))}
                      </ScrollArea>
                    </CardContent>
                  </Card>
                )}
              </div>
              {/* Lead Info */}
              <div className="text-right hidden md:block">
                <p className="text-xs text-green-100">Reports to</p>
                <p className="text-sm font-medium">Priya Singh (Support Lead)</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
            <TabsTrigger value="dashboard" className="gap-2">
              <Headphones className="h-4 w-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="tickets" className="gap-2">
              <Ticket className="h-4 w-4" />
              My Tickets
            </TabsTrigger>
            <TabsTrigger value="customers" className="gap-2">
              <Users className="h-4 w-4" />
              Customers
            </TabsTrigger>
            <TabsTrigger value="knowledge" className="gap-2">
              <BookOpen className="h-4 w-4" />
              Knowledge Base
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">My Tickets</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">{myTickets}</p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Active assignments</p>
                    </div>
                    <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                      <Ticket className="h-6 w-6 text-green-600 dark:text-green-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Resolved Today</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">{resolvedToday}</p>
                      <p className="text-xs text-green-600 dark:text-green-400 mt-1 flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" />
                        +2 from yesterday
                      </p>
                    </div>
                    <div className="h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                      <CheckCircle className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Avg Resolution</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">{avgResolutionTime}</p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Target: 3h</p>
                    </div>
                    <div className="h-12 w-12 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                      <Clock className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Satisfaction Score</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">{satisfactionScore}<span className="text-lg">/5</span></p>
                      <p className="text-xs text-green-600 dark:text-green-400 mt-1">Above target (4.5)</p>
                    </div>
                    <div className="h-12 w-12 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                      <MessageSquare className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Workflow Notifications & Recent Tickets */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Workflow Notifications */}
              <Card className="lg:col-span-1">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Bell className="h-4 w-4" />
                    Workflow Notifications
                  </CardTitle>
                  <CardDescription>From Support Lead</CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-64">
                    <div className="space-y-3">
                      {notifications.filter(n => n.fromLead).slice(0, 5).map((notification) => (
                        <div
                          key={notification.id}
                          className={`p-3 rounded-lg border ${
                            notification.type === 'assignment'
                              ? 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-900/20'
                              : notification.type === 'escalation_return'
                              ? 'border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/20'
                              : 'border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800'
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            {getNotificationIcon(notification.type)}
                            <div className="flex-1">
                              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                {notification.title}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                {notification.message}
                              </p>
                              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                {formatTimeAgo(notification.timestamp)}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>

              {/* Recent Tickets */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Ticket className="h-4 w-4" />
                        Active Tickets
                      </CardTitle>
                      <CardDescription>Requiring attention</CardDescription>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setActiveTab('tickets')}>
                      View All
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Ticket</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>SLA</TableHead>
                        <TableHead>Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tickets.filter(t => t.status !== 'resolved').slice(0, 5).map((ticket) => {
                        const sla = formatSLATime(ticket.slaDeadline);
                        return (
                          <TableRow key={ticket.id}>
                            <TableCell>
                              <div>
                                <p className="font-medium text-sm">{ticket.id}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[150px]">
                                  {ticket.subject}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <p className="text-sm">{ticket.customer}</p>
                            </TableCell>
                            <TableCell>{getPriorityBadge(ticket.priority)}</TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <p className={`text-xs font-medium ${sla.urgent ? 'text-red-600' : 'text-gray-600 dark:text-gray-400'}`}>
                                  {sla.text}
                                </p>
                                <Progress value={sla.percentage} className="h-1" />
                              </div>
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedTicket(ticket)}
                              >
                                Handle
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>

            {/* Communication Log */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Recent Communications
                </CardTitle>
                <CardDescription>Customer interaction history</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {mockCommunications.map((comm) => (
                    <div key={comm.id} className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                      <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                        comm.type === 'call' ? 'bg-green-100 dark:bg-green-900/30' :
                        comm.type === 'email' ? 'bg-blue-100 dark:bg-blue-900/30' :
                        'bg-purple-100 dark:bg-purple-900/30'
                      }`}>
                        {comm.type === 'call' ? (
                          <Phone className="h-4 w-4 text-green-600 dark:text-green-400" />
                        ) : comm.type === 'email' ? (
                          <Mail className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        ) : (
                          <MessageSquare className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {comm.ticketId}
                          </Badge>
                          <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                            {comm.type}
                          </span>
                          {comm.duration && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {comm.duration} min
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                          {comm.summary}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                          {formatTimeAgo(comm.timestamp)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* My Tickets Tab */}
          <TabsContent value="tickets" className="space-y-6">
            {/* Filters */}
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search tickets..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full md:w-40">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="escalated">Escalated</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                    <SelectTrigger className="w-full md:w-40">
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Priority</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Ticket List */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Ticket Queue</CardTitle>
                <CardDescription>
                  {filteredTickets.length} tickets found
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Ticket ID</TableHead>
                        <TableHead>Subject</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>SLA Timer</TableHead>
                        <TableHead>Assigned By</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredTickets.map((ticket) => {
                        const sla = formatSLATime(ticket.slaDeadline);
                        return (
                          <TableRow key={ticket.id}>
                            <TableCell className="font-medium">{ticket.id}</TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium text-sm">{ticket.subject}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  {ticket.category}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="text-sm">{ticket.customer}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  {ticket.customerEmail}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>{getStatusBadge(ticket.status)}</TableCell>
                            <TableCell>{getPriorityBadge(ticket.priority)}</TableCell>
                            <TableCell>
                              <div className="space-y-1 min-w-[100px]">
                                <div className="flex items-center gap-1">
                                  {sla.urgent && <AlertTriangle className="h-3 w-3 text-red-500" />}
                                  <p className={`text-xs font-medium ${sla.urgent ? 'text-red-600' : 'text-gray-600 dark:text-gray-400'}`}>
                                    {sla.text}
                                  </p>
                                </div>
                                <Progress value={sla.percentage} className="h-1.5" />
                              </div>
                            </TableCell>
                            <TableCell>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {ticket.assignedBy}
                              </p>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedTicket(ticket);
                                    setShowResolutionDialog(true);
                                  }}
                                >
                                  Resolve
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedTicket(ticket);
                                    setShowEscalationDialog(true);
                                  }}
                                >
                                  <ArrowUpRight className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Customers Tab */}
          <TabsContent value="customers" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Customer Directory</CardTitle>
                <CardDescription>Customers with tickets assigned to you</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {mockCustomers.map((customer) => (
                    <Card key={customer.id} className="overflow-hidden">
                      <CardContent className="p-0">
                        <div className="flex items-start gap-4 p-4">
                          <Avatar className="h-12 w-12">
                            <AvatarFallback className="bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300">
                              {customer.name.split(' ').map(n => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium text-gray-900 dark:text-gray-100">
                                  {customer.name}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  {customer.email}
                                </p>
                              </div>
                              <Badge variant="outline" className="text-xs">
                                {customer.totalTickets} tickets
                              </Badge>
                            </div>
                            <Separator className="my-3" />
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                                <Phone className="h-3 w-3" />
                                {customer.phone}
                              </div>
                              <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                                <Building className="h-3 w-3" />
                                <span className="truncate">{customer.property}</span>
                              </div>
                              <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                                <CheckCircle className="h-3 w-3 text-green-500" />
                                {customer.resolvedTickets} resolved
                              </div>
                              <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                                <Clock className="h-3 w-3" />
                                Last: {formatTimeAgo(customer.lastContact)}
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Knowledge Base Tab */}
          <TabsContent value="knowledge" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base">Knowledge Base</CardTitle>
                    <CardDescription>Articles and guides for ticket resolution</CardDescription>
                  </div>
                  <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input placeholder="Search articles..." className="pl-9" />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {mockKnowledgeBase.map((article) => (
                    <div
                      key={article.id}
                      className="flex items-start gap-4 p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors"
                    >
                      <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                        <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium text-gray-900 dark:text-gray-100">
                              {article.title}
                            </p>
                            <Badge variant="outline" className="mt-1 text-xs">
                              {article.category}
                            </Badge>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {article.views} views
                            </p>
                            <p className="text-xs text-green-600 dark:text-green-400">
                              {article.helpful}% helpful
                            </p>
                          </div>
                        </div>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                          Updated {formatTimeAgo(article.lastUpdated)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Resolution Dialog */}
      <Dialog open={showResolutionDialog} onOpenChange={setShowResolutionDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Resolve Ticket</DialogTitle>
            <DialogDescription>
              {selectedTicket?.id} - {selectedTicket?.subject}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
              <div className="flex items-center gap-2 mb-2">
                <User className="h-4 w-4 text-gray-400" />
                <span className="text-sm font-medium">{selectedTicket?.customer}</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {selectedTicket?.description}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="resolution">Resolution Notes</Label>
              <Textarea
                id="resolution"
                placeholder="Describe how the issue was resolved..."
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowResolutionDialog(false)}>
              Cancel
            </Button>
            <Button
              className="bg-green-600 hover:bg-green-700"
              onClick={handleResolve}
              disabled={!resolutionNotes}
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Mark Resolved
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Escalation Dialog */}
      <Dialog open={showEscalationDialog} onOpenChange={setShowEscalationDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowUpRight className="h-5 w-5 text-amber-500" />
              Escalate to Support Lead
            </DialogTitle>
            <DialogDescription>
              {selectedTicket?.id} - {selectedTicket?.subject}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
              <p className="text-sm text-amber-800 dark:text-amber-200">
                This ticket will be escalated to Priya Singh (Support Lead) for further action.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="escalation-reason">Reason for Escalation</Label>
              <Textarea
                id="escalation-reason"
                placeholder="Explain why this ticket needs to be escalated..."
                value={escalationReason}
                onChange={(e) => setEscalationReason(e.target.value)}
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select defaultValue={selectedTicket?.priority}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEscalationDialog(false)}>
              Cancel
            </Button>
            <Button
              className="bg-amber-600 hover:bg-amber-700"
              onClick={handleEscalate}
              disabled={!escalationReason}
            >
              <ArrowUpRight className="h-4 w-4 mr-2" />
              Escalate to Lead
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Click outside to close notifications */}
      {showNotifications && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowNotifications(false)}
        />
      )}
    </div>
  );
}

// Export both named and default
export { SupportExecutivePortal };
export default SupportExecutivePortal;
