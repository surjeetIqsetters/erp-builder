'use client';

import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useSupportTickets } from '@/hooks/use-erp-api';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Headphones,
  Ticket,
  Clock,
  Users,
  AlertTriangle,
  CheckCircle,
  BookOpen,
  ArrowUpRight,
  MessageSquare,
  TrendingUp,
  TrendingDown,
  Bell,
  Search,
  Filter,
  Plus,
  Eye,
  Edit,
  Trash2,
  ExternalLink,
  Calendar,
  FileText,
  Send,
  User,
  Building2,
  Wallet,
  Hammer,
  MoreVertical,
} from 'lucide-react';

// Types
interface Notification {
  id: string;
  type: 'escalation' | 'handoff' | 'assignment';
  title: string;
  message: string;
  from: string;
  fromTeam: string;
  timestamp: string;
  priority: 'high' | 'medium' | 'low';
  read: boolean;
}

interface TicketData {
  id: string;
  ticketNumber: string;
  customer: string;
  subject: string;
  category: 'quality' | 'payment' | 'service' | 'documentation' | 'other';
  priority: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'in_progress' | 'pending' | 'resolved' | 'closed';
  assignedTo: string;
  slaDeadline: string;
  slaRemaining: number; // in minutes
  createdAt: string;
  source: 'support_exec' | 'sales' | 'construction' | 'finance' | 'direct';
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: string;
  ticketsAssigned: number;
  ticketsResolved: number;
  avgResolutionTime: string;
  satisfactionRate: number;
  status: 'online' | 'busy' | 'offline';
}

interface Escalation {
  id: string;
  ticketId: string;
  ticketNumber: string;
  customer: string;
  reason: string;
  escalatedBy: string;
  escalatedFrom: string;
  status: 'pending' | 'acknowledged' | 'in_review' | 'resolved';
  priority: 'critical' | 'high' | 'medium';
  createdAt: string;
  resolution?: string;
}

interface KnowledgeArticle {
  id: string;
  title: string;
  category: string;
  author: string;
  views: number;
  helpful: number;
  lastUpdated: string;
  status: 'published' | 'draft' | 'review';
}

// Mock Data
const mockNotifications: Notification[] = [
  {
    id: '1',
    type: 'escalation',
    title: 'Escalation Request',
    message: 'Customer complaint regarding delayed possession needs immediate attention',
    from: 'Priya Sharma',
    fromTeam: 'Support Executive',
    timestamp: '10 mins ago',
    priority: 'high',
    read: false,
  },
  {
    id: '2',
    type: 'handoff',
    title: 'Complaint Handoff from Sales',
    message: 'Customer upset about unexpected price revision during booking',
    from: 'Rahul Verma',
    fromTeam: 'Sales Team',
    timestamp: '25 mins ago',
    priority: 'medium',
    read: false,
  },
  {
    id: '3',
    type: 'escalation',
    title: 'Quality Complaint Escalation',
    message: 'Construction defects reported in Tower A, Unit 405',
    from: 'Amit Patel',
    fromTeam: 'Support Executive',
    timestamp: '1 hour ago',
    priority: 'critical',
    read: true,
  },
  {
    id: '4',
    type: 'handoff',
    title: 'Payment Issue Handoff',
    message: 'Customer facing EMI calculation discrepancies',
    from: 'Sneha Gupta',
    fromTeam: 'Finance Team',
    timestamp: '2 hours ago',
    priority: 'medium',
    read: true,
  },
];

const mockTickets: TicketData[] = [
  {
    id: '1',
    ticketNumber: 'TKT-2024-0892',
    customer: 'Rajesh Kumar',
    subject: 'Delayed possession - Tower B Unit 302',
    category: 'service',
    priority: 'critical',
    status: 'open',
    assignedTo: 'Priya Sharma',
    slaDeadline: '2024-12-20 14:00',
    slaRemaining: 120,
    createdAt: '2024-12-19 10:00',
    source: 'support_exec',
  },
  {
    id: '2',
    ticketNumber: 'TKT-2024-0891',
    customer: 'Anita Desai',
    subject: 'Water leakage in bathroom',
    category: 'quality',
    priority: 'high',
    status: 'in_progress',
    assignedTo: 'Amit Patel',
    slaDeadline: '2024-12-20 16:00',
    slaRemaining: 240,
    createdAt: '2024-12-19 09:30',
    source: 'construction',
  },
  {
    id: '3',
    ticketNumber: 'TKT-2024-0890',
    customer: 'Suresh Menon',
    subject: 'EMI deduction discrepancy',
    category: 'payment',
    priority: 'high',
    status: 'pending',
    assignedTo: 'Sneha Gupta',
    slaDeadline: '2024-12-20 12:00',
    slaRemaining: 180,
    createdAt: '2024-12-18 15:00',
    source: 'finance',
  },
  {
    id: '4',
    ticketNumber: 'TKT-2024-0889',
    customer: 'Meera Iyer',
    subject: 'Agreement amendment request',
    category: 'documentation',
    priority: 'medium',
    status: 'in_progress',
    assignedTo: 'Priya Sharma',
    slaDeadline: '2024-12-21 10:00',
    slaRemaining: 480,
    createdAt: '2024-12-18 11:00',
    source: 'sales',
  },
  {
    id: '5',
    ticketNumber: 'TKT-2024-0888',
    customer: 'Vikram Singh',
    subject: 'Parking allocation issue',
    category: 'service',
    priority: 'medium',
    status: 'resolved',
    assignedTo: 'Amit Patel',
    slaDeadline: '2024-12-19 18:00',
    slaRemaining: 0,
    createdAt: '2024-12-17 14:00',
    source: 'support_exec',
  },
  {
    id: '6',
    ticketNumber: 'TKT-2024-0887',
    customer: 'Kavitha Krishnan',
    subject: 'Clubhouse access not activated',
    category: 'service',
    priority: 'low',
    status: 'closed',
    assignedTo: 'Ravi Kumar',
    slaDeadline: '2024-12-18 12:00',
    slaRemaining: 0,
    createdAt: '2024-12-16 09:00',
    source: 'direct',
  },
];

const mockTeamMembers: TeamMember[] = [
  {
    id: '1',
    name: 'Priya Sharma',
    email: 'priya.sharma@realestateserp.com',
    role: 'Senior Support Executive',
    ticketsAssigned: 12,
    ticketsResolved: 8,
    avgResolutionTime: '2.5 hrs',
    satisfactionRate: 94,
    status: 'online',
  },
  {
    id: '2',
    name: 'Amit Patel',
    email: 'amit.patel@realestateserp.com',
    role: 'Support Executive',
    ticketsAssigned: 15,
    ticketsResolved: 10,
    avgResolutionTime: '3.2 hrs',
    satisfactionRate: 88,
    status: 'busy',
  },
  {
    id: '3',
    name: 'Sneha Gupta',
    email: 'sneha.gupta@realestateserp.com',
    role: 'Support Executive',
    ticketsAssigned: 10,
    ticketsResolved: 7,
    avgResolutionTime: '2.8 hrs',
    satisfactionRate: 91,
    status: 'online',
  },
  {
    id: '4',
    name: 'Ravi Kumar',
    email: 'ravi.kumar@realestateserp.com',
    role: 'Support Executive',
    ticketsAssigned: 8,
    ticketsResolved: 6,
    avgResolutionTime: '3.5 hrs',
    satisfactionRate: 85,
    status: 'offline',
  },
  {
    id: '5',
    name: 'Neha Reddy',
    email: 'neha.reddy@realestateserp.com',
    role: 'Junior Support Executive',
    ticketsAssigned: 6,
    ticketsResolved: 4,
    avgResolutionTime: '4.0 hrs',
    satisfactionRate: 82,
    status: 'online',
  },
];

const mockEscalations: Escalation[] = [
  {
    id: '1',
    ticketId: '1',
    ticketNumber: 'TKT-2024-0892',
    customer: 'Rajesh Kumar',
    reason: 'Customer threatening legal action due to 6-month possession delay',
    escalatedBy: 'Priya Sharma',
    escalatedFrom: 'Support Executive',
    status: 'pending',
    priority: 'critical',
    createdAt: '2024-12-19 10:30',
  },
  {
    id: '2',
    ticketId: '2',
    ticketNumber: 'TKT-2024-0891',
    customer: 'Anita Desai',
    reason: 'Construction quality issue - multiple repair attempts failed',
    escalatedBy: 'Amit Patel',
    escalatedFrom: 'Support Executive',
    status: 'in_review',
    priority: 'high',
    createdAt: '2024-12-19 09:45',
  },
  {
    id: '3',
    ticketId: '3',
    ticketNumber: 'TKT-2024-0890',
    customer: 'Suresh Menon',
    reason: 'Payment gateway error causing double deduction',
    escalatedBy: 'Finance Team',
    escalatedFrom: 'Finance',
    status: 'acknowledged',
    priority: 'high',
    createdAt: '2024-12-18 16:00',
    resolution: 'Coordination with payment gateway initiated. Refund process started.',
  },
];

const mockKnowledgeArticles: KnowledgeArticle[] = [
  {
    id: '1',
    title: 'How to handle possession delay complaints',
    category: 'Process',
    author: 'Kavitha Rao',
    views: 245,
    helpful: 89,
    lastUpdated: '2024-12-15',
    status: 'published',
  },
  {
    id: '2',
    title: 'EMI calculation and dispute resolution',
    category: 'Finance',
    author: 'Sneha Gupta',
    views: 189,
    helpful: 76,
    lastUpdated: '2024-12-12',
    status: 'published',
  },
  {
    id: '3',
    title: 'Construction quality complaint workflow',
    category: 'Quality',
    author: 'Amit Patel',
    views: 156,
    helpful: 82,
    lastUpdated: '2024-12-10',
    status: 'published',
  },
  {
    id: '4',
    title: 'Agreement amendment procedures',
    category: 'Documentation',
    author: 'Priya Sharma',
    views: 134,
    helpful: 71,
    lastUpdated: '2024-12-08',
    status: 'published',
  },
  {
    id: '5',
    title: 'Handling escalations - Best practices',
    category: 'Training',
    author: 'Kavitha Rao',
    views: 98,
    helpful: 85,
    lastUpdated: '2024-12-05',
    status: 'review',
  },
  {
    id: '6',
    title: 'New ticket categorization guidelines',
    category: 'Process',
    author: 'Neha Reddy',
    views: 45,
    helpful: 38,
    lastUpdated: '2024-12-18',
    status: 'draft',
  },
];

// Helper functions
const getPriorityBadge = (priority: string) => {
  const variants: Record<string, { variant: 'destructive' | 'secondary' | 'outline'; className: string }> = {
    critical: { variant: 'destructive', className: '' },
    high: { variant: 'secondary', className: 'bg-orange-100 text-orange-800 hover:bg-orange-100' },
    medium: { variant: 'outline', className: 'border-yellow-500 text-yellow-700' },
    low: { variant: 'outline', className: 'border-green-500 text-green-700' },
  };
  const config = variants[priority] || variants.medium;
  return (
    <Badge variant={config.variant} className={config.className}>
      {priority.toUpperCase()}
    </Badge>
  );
};

const getStatusBadge = (status: string) => {
  const variants: Record<string, { variant: 'default' | 'secondary' | 'outline'; className: string }> = {
    open: { variant: 'default', className: 'bg-blue-500' },
    in_progress: { variant: 'secondary', className: 'bg-purple-100 text-purple-800' },
    pending: { variant: 'outline', className: 'border-yellow-500 text-yellow-700' },
    resolved: { variant: 'secondary', className: 'bg-green-100 text-green-800' },
    closed: { variant: 'outline', className: 'border-gray-400 text-gray-600' },
  };
  const config = variants[status] || variants.open;
  return (
    <Badge variant={config.variant} className={config.className}>
      {status.replace('_', ' ').toUpperCase()}
    </Badge>
  );
};

const getSourceIcon = (source: string) => {
  const icons: Record<string, React.ReactNode> = {
    support_exec: <Headphones className="h-4 w-4" />,
    sales: <Users className="h-4 w-4" />,
    construction: <Hammer className="h-4 w-4" />,
    finance: <Wallet className="h-4 w-4" />,
    direct: <User className="h-4 w-4" />,
  };
  return icons[source] || <Ticket className="h-4 w-4" />;
};

const getSLAStatus = (remaining: number) => {
  if (remaining <= 0) return { color: 'text-gray-500', text: 'Expired' };
  if (remaining <= 60) return { color: 'text-red-500', text: `${remaining}m` };
  if (remaining <= 180) return { color: 'text-orange-500', text: `${Math.floor(remaining / 60)}h ${remaining % 60}m` };
  return { color: 'text-green-500', text: `${Math.floor(remaining / 60)}h ${remaining % 60}m` };
};

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    online: 'bg-green-500',
    busy: 'bg-yellow-500',
    offline: 'bg-gray-400',
  };
  return colors[status] || 'bg-gray-400';
};

// Main Component
function SupportLeadPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [notifications, setNotifications] = useState(mockNotifications);
  const [selectedTicket, setSelectedTicket] = useState<TicketData | null>(null);
  const [selectedEscalation, setSelectedEscalation] = useState<Escalation | null>(null);
  const [showTicketDialog, setShowTicketDialog] = useState(false);
  const [showEscalationDialog, setShowEscalationDialog] = useState(false);
  const [showArticleDialog, setShowArticleDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from API
  const { data: ticketsData, isLoading, refetch: refetchTickets } = useSupportTickets({ limit: 50 });

  // Enable real data when API has loaded
  useEffect(() => {
    if (ticketsData) {
      setUseRealData(true);
    }
  }, [ticketsData]);

  // Calculate stats
  const stats = {
    openTickets: useRealData && ticketsData?.tickets 
      ? ticketsData.tickets.filter((t: { status: string }) => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length
      : mockTickets.filter(t => t.status === 'open' || t.status === 'in_progress').length,
    avgResolutionTime: '3.2 hrs',
    customerSatisfaction: 89,
    escalations: mockEscalations.filter(e => e.status === 'pending').length,
  };

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  const unreadNotifications = notifications.filter(n => !n.read).length;

  const filteredTickets = mockTickets.filter(ticket => {
    const matchesSearch = ticket.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.ticketNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPriority = filterPriority === 'all' || ticket.priority === filterPriority;
    const matchesStatus = filterStatus === 'all' || ticket.status === filterStatus;
    return matchesSearch && matchesPriority && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-cyan-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-600 via-teal-500 to-cyan-500 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm border-2 border-white/30">
                <span className="text-2xl font-bold">KR</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold">Kavitha Rao</h1>
                <p className="text-teal-100 text-sm">kavitha.rao@realestateserp.com</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/20">
                    Support Lead
                  </Badge>
                  <span className="text-xs text-teal-100">
                    Team Size: 5
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="secondary" size="sm" className="bg-white/20 text-white border-white/30 hover:bg-white/30">
                <Bell className="h-4 w-4 mr-2" />
                Notifications
                {unreadNotifications > 0 && (
                  <Badge className="ml-2 bg-red-500 text-white text-xs">
                    {unreadNotifications}
                  </Badge>
                )}
              </Button>
              <Button variant="secondary" size="sm" className="bg-white text-teal-600 hover:bg-white/90">
                <Headphones className="h-4 w-4 mr-2" />
                Support Dashboard
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Workflow Notifications */}
      {unreadNotifications > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4">
          <Card className="shadow-lg border-l-4 border-l-teal-500">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Bell className="h-5 w-5 text-teal-500" />
                Workflow Notifications
              </CardTitle>
              <CardDescription>
                Recent escalations and handoffs requiring your attention
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-48 overflow-y-auto">
                {notifications.filter(n => !n.read).map((notification) => (
                  <div
                    key={notification.id}
                    className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer"
                    onClick={() => {
                      setNotifications(prev =>
                        prev.map(n => n.id === notification.id ? { ...n, read: true } : n)
                      );
                    }}
                  >
                    <div className={`p-2 rounded-full ${
                      notification.type === 'escalation' ? 'bg-red-100 text-red-600' :
                      notification.type === 'handoff' ? 'bg-orange-100 text-orange-600' :
                      'bg-blue-100 text-blue-600'
                    }`}>
                      {notification.type === 'escalation' ? <AlertTriangle className="h-4 w-4" /> :
                       notification.type === 'handoff' ? <ArrowUpRight className="h-4 w-4" /> :
                       <Users className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm text-gray-900">{notification.title}</p>
                        {getPriorityBadge(notification.priority)}
                      </div>
                      <p className="text-sm text-gray-600 truncate">{notification.message}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        From: {notification.from} ({notification.fromTeam}) • {notification.timestamp}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm">
                      View
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Quick Stats */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-blue-500 hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Open Tickets</p>
                  <p className="text-3xl font-bold text-gray-900">{stats.openTickets}</p>
                  <p className="text-xs text-blue-600 flex items-center gap-1 mt-1">
                    <TrendingUp className="h-3 w-3" />
                    +12% from last week
                  </p>
                </div>
                <div className="p-3 bg-blue-100 rounded-full">
                  <Ticket className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500 hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Avg Resolution Time</p>
                  <p className="text-3xl font-bold text-gray-900">{stats.avgResolutionTime}</p>
                  <p className="text-xs text-green-600 flex items-center gap-1 mt-1">
                    <TrendingDown className="h-3 w-3" />
                    -8% improvement
                  </p>
                </div>
                <div className="p-3 bg-green-100 rounded-full">
                  <Clock className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-purple-500 hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Customer Satisfaction</p>
                  <p className="text-3xl font-bold text-gray-900">{stats.customerSatisfaction}%</p>
                  <p className="text-xs text-purple-600 flex items-center gap-1 mt-1">
                    <TrendingUp className="h-3 w-3" />
                    +3% this month
                  </p>
                </div>
                <div className="p-3 bg-purple-100 rounded-full">
                  <CheckCircle className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-red-500 hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Escalations</p>
                  <p className="text-3xl font-bold text-gray-900">{stats.escalations}</p>
                  <p className="text-xs text-red-600 flex items-center gap-1 mt-1">
                    <AlertTriangle className="h-3 w-3" />
                    Needs attention
                  </p>
                </div>
                <div className="p-3 bg-red-100 rounded-full">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Main Content Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-6 bg-white shadow-sm border">
            <TabsTrigger value="dashboard" className="gap-2">
              <Headphones className="h-4 w-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="tickets" className="gap-2">
              <Ticket className="h-4 w-4" />
              Tickets
            </TabsTrigger>
            <TabsTrigger value="team" className="gap-2">
              <Users className="h-4 w-4" />
              Team
            </TabsTrigger>
            <TabsTrigger value="escalations" className="gap-2">
              <AlertTriangle className="h-4 w-4" />
              Escalations
            </TabsTrigger>
            <TabsTrigger value="knowledge" className="gap-2">
              <BookOpen className="h-4 w-4" />
              Knowledge Base
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recent Tickets */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Ticket className="h-5 w-5 text-teal-500" />
                    Recent Tickets
                  </CardTitle>
                  <CardDescription>Latest support tickets requiring attention</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {mockTickets.slice(0, 5).map((ticket) => (
                      <div
                        key={ticket.id}
                        className="flex items-center justify-between p-3 rounded-lg border hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => {
                          setSelectedTicket(ticket);
                          setShowTicketDialog(true);
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-teal-100 rounded-full">
                            {getSourceIcon(ticket.source)}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{ticket.subject}</p>
                            <p className="text-xs text-gray-500">
                              {ticket.ticketNumber} • {ticket.customer}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {getPriorityBadge(ticket.priority)}
                          {getStatusBadge(ticket.status)}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Team Performance Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-teal-500" />
                    Team Performance
                  </CardTitle>
                  <CardDescription>Today's team performance snapshot</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {mockTeamMembers.slice(0, 4).map((member) => (
                      <div key={member.id} className="flex items-center gap-3">
                        <div className="relative">
                          <Avatar className="h-10 w-10">
                            <AvatarFallback className="bg-teal-100 text-teal-700">
                              {member.name.split(' ').map(n => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                          <span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${getStatusColor(member.status)}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{member.name}</p>
                          <div className="flex items-center gap-2">
                            <Progress value={member.satisfactionRate} className="h-1.5 flex-1" />
                            <span className="text-xs text-gray-500">{member.satisfactionRate}%</span>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {member.ticketsResolved}/{member.ticketsAssigned}
                        </Badge>
                      </div>
                    ))}
                  </div>
                  <Button variant="outline" className="w-full mt-4" onClick={() => setActiveTab('team')}>
                    View All Team Members
                  </Button>
                </CardContent>
              </Card>

              {/* Category Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-teal-500" />
                    Ticket Categories
                  </CardTitle>
                  <CardDescription>Distribution by category type</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {[
                      { name: 'Quality', count: 15, color: 'bg-red-500' },
                      { name: 'Payment', count: 12, color: 'bg-yellow-500' },
                      { name: 'Service', count: 22, color: 'bg-blue-500' },
                      { name: 'Documentation', count: 8, color: 'bg-green-500' },
                      { name: 'Other', count: 5, color: 'bg-gray-500' },
                    ].map((category) => (
                      <div key={category.name} className="flex items-center gap-3">
                        <div className={`h-3 w-3 rounded-full ${category.color}`} />
                        <span className="flex-1 text-sm">{category.name}</span>
                        <span className="text-sm font-medium">{category.count}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* SLA Status */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-teal-500" />
                    SLA Status
                  </CardTitle>
                  <CardDescription>Tickets approaching SLA deadline</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {mockTickets.filter(t => t.slaRemaining > 0 && t.slaRemaining <= 180).map((ticket) => (
                      <div key={ticket.id} className="flex items-center justify-between p-2 rounded bg-orange-50 border border-orange-200">
                        <div>
                          <p className="text-sm font-medium truncate max-w-[150px]">{ticket.customer}</p>
                          <p className="text-xs text-gray-500">{ticket.ticketNumber}</p>
                        </div>
                        <div className="text-right">
                          <p className={`text-sm font-medium ${getSLAStatus(ticket.slaRemaining).color}`}>
                            {getSLAStatus(ticket.slaRemaining).text}
                          </p>
                          <p className="text-xs text-gray-500">remaining</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Escalations Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-red-500" />
                    Active Escalations
                  </CardTitle>
                  <CardDescription>Escalations requiring immediate attention</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {mockEscalations.filter(e => e.status !== 'resolved').slice(0, 3).map((escalation) => (
                      <div
                        key={escalation.id}
                        className="p-3 rounded-lg border border-red-200 bg-red-50 cursor-pointer hover:bg-red-100 transition-colors"
                        onClick={() => {
                          setSelectedEscalation(escalation);
                          setShowEscalationDialog(true);
                        }}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <p className="font-medium text-sm">{escalation.ticketNumber}</p>
                          {getPriorityBadge(escalation.priority)}
                        </div>
                        <p className="text-xs text-gray-600 line-clamp-2">{escalation.reason}</p>
                        <p className="text-xs text-gray-400 mt-2">
                          From: {escalation.escalatedBy}
                        </p>
                      </div>
                    ))}
                  </div>
                  <Button variant="outline" className="w-full mt-4" onClick={() => setActiveTab('escalations')}>
                    View All Escalations
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Tickets Tab */}
          <TabsContent value="tickets">
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Ticket className="h-5 w-5 text-teal-500" />
                      Ticket Queue
                    </CardTitle>
                    <CardDescription>Manage and track support tickets</CardDescription>
                  </div>
                  <Button className="bg-teal-500 hover:bg-teal-600">
                    <Plus className="h-4 w-4 mr-2" />
                    New Ticket
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {/* Filters */}
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search tickets..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={filterPriority} onValueChange={setFilterPriority}>
                    <SelectTrigger className="w-[150px]">
                      <Filter className="h-4 w-4 mr-2" />
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Priorities</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-[150px]">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Tickets Table */}
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Ticket</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Assigned To</TableHead>
                        <TableHead>SLA Timer</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredTickets.map((ticket) => (
                        <TableRow key={ticket.id} className="cursor-pointer hover:bg-gray-50">
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="p-1.5 bg-gray-100 rounded">
                                {getSourceIcon(ticket.source)}
                              </div>
                              <div>
                                <p className="font-medium text-sm">{ticket.ticketNumber}</p>
                                <p className="text-xs text-gray-500 truncate max-w-[200px]">
                                  {ticket.subject}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{ticket.customer}</span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">
                              {ticket.category}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {getPriorityBadge(ticket.priority)}
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(ticket.status)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Avatar className="h-6 w-6">
                                <AvatarFallback className="text-xs bg-teal-100 text-teal-700">
                                  {ticket.assignedTo.split(' ').map(n => n[0]).join('')}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-sm">{ticket.assignedTo}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className={`flex items-center gap-1 ${getSLAStatus(ticket.slaRemaining).color}`}>
                              <Clock className="h-4 w-4" />
                              <span className="text-sm font-medium">
                                {getSLAStatus(ticket.slaRemaining).text}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setSelectedTicket(ticket);
                                  setShowTicketDialog(true);
                                }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Team Tab */}
          <TabsContent value="team">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-teal-500" />
                      Team Performance
                    </CardTitle>
                    <CardDescription>Monitor and manage your support team</CardDescription>
                  </div>
                  <Button variant="outline">
                    <Users className="h-4 w-4 mr-2" />
                    Add Team Member
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Member</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Tickets</TableHead>
                        <TableHead>Resolved</TableHead>
                        <TableHead>Avg Resolution</TableHead>
                        <TableHead>Satisfaction</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {mockTeamMembers.map((member) => (
                        <TableRow key={member.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="relative">
                                <Avatar className="h-10 w-10">
                                  <AvatarFallback className="bg-teal-100 text-teal-700">
                                    {member.name.split(' ').map(n => n[0]).join('')}
                                  </AvatarFallback>
                                </Avatar>
                                <span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${getStatusColor(member.status)}`} />
                              </div>
                              <div>
                                <p className="font-medium">{member.name}</p>
                                <p className="text-xs text-gray-500">{member.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{member.role}</span>
                          </TableCell>
                          <TableCell>
                            <Badge className={`${member.status === 'online' ? 'bg-green-100 text-green-800' :
                              member.status === 'busy' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'}`}>
                              {member.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="font-medium">{member.ticketsAssigned}</span>
                          </TableCell>
                          <TableCell>
                            <span className="text-green-600 font-medium">{member.ticketsResolved}</span>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{member.avgResolutionTime}</span>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Progress value={member.satisfactionRate} className="h-2 w-20" />
                              <span className="text-sm font-medium">{member.satisfactionRate}%</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="icon">
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon">
                                <MessageSquare className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Team Summary */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
                  <Card className="bg-gray-50">
                    <CardContent className="pt-4">
                      <p className="text-sm text-gray-500">Total Team Members</p>
                      <p className="text-2xl font-bold">{mockTeamMembers.length}</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-gray-50">
                    <CardContent className="pt-4">
                      <p className="text-sm text-gray-500">Online Now</p>
                      <p className="text-2xl font-bold text-green-600">
                        {mockTeamMembers.filter(m => m.status === 'online').length}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-gray-50">
                    <CardContent className="pt-4">
                      <p className="text-sm text-gray-500">Avg Team Satisfaction</p>
                      <p className="text-2xl font-bold text-purple-600">
                        {Math.round(mockTeamMembers.reduce((acc, m) => acc + m.satisfactionRate, 0) / mockTeamMembers.length)}%
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-gray-50">
                    <CardContent className="pt-4">
                      <p className="text-sm text-gray-500">Total Resolved Today</p>
                      <p className="text-2xl font-bold text-teal-600">
                        {mockTeamMembers.reduce((acc, m) => acc + m.ticketsResolved, 0)}
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Escalations Tab */}
          <TabsContent value="escalations">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-red-500" />
                      Escalation Management
                    </CardTitle>
                    <CardDescription>Handle escalated tickets and critical issues</CardDescription>
                  </div>
                  <Button className="bg-red-500 hover:bg-red-600">
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    New Escalation
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Ticket</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Reason</TableHead>
                        <TableHead>Escalated By</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {mockEscalations.map((escalation) => (
                        <TableRow key={escalation.id} className="hover:bg-red-50">
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <ExternalLink className="h-4 w-4 text-gray-400" />
                              <span className="font-medium text-sm">{escalation.ticketNumber}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{escalation.customer}</span>
                          </TableCell>
                          <TableCell>
                            <p className="text-sm truncate max-w-[200px]">{escalation.reason}</p>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="text-sm">{escalation.escalatedBy}</p>
                              <p className="text-xs text-gray-500">{escalation.escalatedFrom}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            {getPriorityBadge(escalation.priority)}
                          </TableCell>
                          <TableCell>
                            <Badge className={`${escalation.status === 'pending' ? 'bg-red-100 text-red-800' :
                              escalation.status === 'acknowledged' ? 'bg-yellow-100 text-yellow-800' :
                              escalation.status === 'in_review' ? 'bg-blue-100 text-blue-800' :
                              'bg-green-100 text-green-800'}`}>
                              {escalation.status.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{escalation.createdAt}</span>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setSelectedEscalation(escalation);
                                  setShowEscalationDialog(true);
                                }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon">
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Escalation Workflow */}
                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-4">Resolution Workflow</h4>
                  <div className="flex items-center justify-between">
                    {['Received', 'Acknowledged', 'In Review', 'Resolution Proposed', 'Resolved'].map((step, index) => (
                      <div key={step} className="flex items-center">
                        <div className="flex flex-col items-center">
                          <div className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-medium ${
                            index < 2 ? 'bg-teal-500 text-white' :
                            index === 2 ? 'bg-teal-100 text-teal-700' :
                            'bg-gray-200 text-gray-500'
                          }`}>
                            {index + 1}
                          </div>
                          <p className="text-xs mt-1 text-center">{step}</p>
                        </div>
                        {index < 4 && (
                          <div className={`h-1 w-16 ${index < 2 ? 'bg-teal-500' : 'bg-gray-200'}`} />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Knowledge Base Tab */}
          <TabsContent value="knowledge">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="h-5 w-5 text-teal-500" />
                      Knowledge Base
                    </CardTitle>
                    <CardDescription>Manage support articles and documentation</CardDescription>
                  </div>
                  <Button className="bg-teal-500 hover:bg-teal-600" onClick={() => setShowArticleDialog(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    New Article
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input placeholder="Search articles..." className="pl-10" />
                  </div>
                  <Select defaultValue="all">
                    <SelectTrigger className="w-[150px]">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      <SelectItem value="process">Process</SelectItem>
                      <SelectItem value="finance">Finance</SelectItem>
                      <SelectItem value="quality">Quality</SelectItem>
                      <SelectItem value="documentation">Documentation</SelectItem>
                      <SelectItem value="training">Training</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select defaultValue="all">
                    <SelectTrigger className="w-[150px]">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="review">In Review</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Author</TableHead>
                        <TableHead>Views</TableHead>
                        <TableHead>Helpful</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Last Updated</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {mockKnowledgeArticles.map((article) => (
                        <TableRow key={article.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-gray-400" />
                              <span className="font-medium text-sm">{article.title}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{article.category}</Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{article.author}</span>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Eye className="h-4 w-4 text-gray-400" />
                              <span className="text-sm">{article.views}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <CheckCircle className="h-4 w-4 text-green-500" />
                              <span className="text-sm">{article.helpful}%</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={`${article.status === 'published' ? 'bg-green-100 text-green-800' :
                              article.status === 'review' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'}`}>
                              {article.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{article.lastUpdated}</span>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="icon">
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon">
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon">
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Ticket Detail Dialog */}
      <Dialog open={showTicketDialog} onOpenChange={setShowTicketDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Ticket className="h-5 w-5 text-teal-500" />
              Ticket Details
            </DialogTitle>
            <DialogDescription>
              {selectedTicket?.ticketNumber}
            </DialogDescription>
          </DialogHeader>
          {selectedTicket && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-500">Customer</Label>
                  <p className="font-medium">{selectedTicket.customer}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Subject</Label>
                  <p className="font-medium">{selectedTicket.subject}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Category</Label>
                  <Badge variant="outline" className="capitalize">{selectedTicket.category}</Badge>
                </div>
                <div>
                  <Label className="text-gray-500">Priority</Label>
                  {getPriorityBadge(selectedTicket.priority)}
                </div>
                <div>
                  <Label className="text-gray-500">Status</Label>
                  {getStatusBadge(selectedTicket.status)}
                </div>
                <div>
                  <Label className="text-gray-500">Assigned To</Label>
                  <p className="font-medium">{selectedTicket.assignedTo}</p>
                </div>
                <div>
                  <Label className="text-gray-500">SLA Deadline</Label>
                  <p className="font-medium">{selectedTicket.slaDeadline}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Source</Label>
                  <div className="flex items-center gap-2">
                    {getSourceIcon(selectedTicket.source)}
                    <span className="capitalize">{selectedTicket.source.replace('_', ' ')}</span>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-gray-500">Description</Label>
                <Textarea
                  className="mt-1"
                  rows={4}
                  placeholder="Ticket description..."
                  defaultValue="Customer has been waiting for possession for 6 months beyond the promised date. Multiple follow-ups have been made but no concrete timeline provided. Customer is frustrated and considering legal action."
                  readOnly
                />
              </div>

              <div>
                <Label className="text-gray-500">Add Response</Label>
                <Textarea
                  className="mt-1"
                  rows={3}
                  placeholder="Type your response..."
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTicketDialog(false)}>
              Close
            </Button>
            <Button variant="outline">
              <ArrowUpRight className="h-4 w-4 mr-2" />
              Escalate
            </Button>
            <Button className="bg-teal-500 hover:bg-teal-600">
              <Send className="h-4 w-4 mr-2" />
              Update Ticket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Escalation Detail Dialog */}
      <Dialog open={showEscalationDialog} onOpenChange={setShowEscalationDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Escalation Details
            </DialogTitle>
            <DialogDescription>
              {selectedEscalation?.ticketNumber}
            </DialogDescription>
          </DialogHeader>
          {selectedEscalation && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-500">Customer</Label>
                  <p className="font-medium">{selectedEscalation.customer}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Priority</Label>
                  {getPriorityBadge(selectedEscalation.priority)}
                </div>
                <div>
                  <Label className="text-gray-500">Escalated By</Label>
                  <p className="font-medium">{selectedEscalation.escalatedBy}</p>
                </div>
                <div>
                  <Label className="text-gray-500">From Team</Label>
                  <p className="font-medium">{selectedEscalation.escalatedFrom}</p>
                </div>
                <div>
                  <Label className="text-gray-500">Status</Label>
                  <Badge className={`${selectedEscalation.status === 'pending' ? 'bg-red-100 text-red-800' :
                    selectedEscalation.status === 'acknowledged' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-blue-100 text-blue-800'}`}>
                    {selectedEscalation.status.replace('_', ' ')}
                  </Badge>
                </div>
                <div>
                  <Label className="text-gray-500">Created</Label>
                  <p className="font-medium">{selectedEscalation.createdAt}</p>
                </div>
              </div>

              <div>
                <Label className="text-gray-500">Reason for Escalation</Label>
                <Textarea
                  className="mt-1"
                  rows={3}
                  value={selectedEscalation.reason}
                  readOnly
                />
              </div>

              <div>
                <Label className="text-gray-500">Resolution Notes</Label>
                <Textarea
                  className="mt-1"
                  rows={3}
                  placeholder="Add resolution notes..."
                  defaultValue={selectedEscalation.resolution || ''}
                />
              </div>

              <div>
                <Label className="text-gray-500">Assign To</Label>
                <Select>
                  <SelectTrigger className="w-full mt-1">
                    <SelectValue placeholder="Select team member" />
                  </SelectTrigger>
                  <SelectContent>
                    {mockTeamMembers.filter(m => m.status === 'online').map(member => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEscalationDialog(false)}>
              Close
            </Button>
            <Button variant="outline">
              Acknowledge
            </Button>
            <Button className="bg-teal-500 hover:bg-teal-600">
              <CheckCircle className="h-4 w-4 mr-2" />
              Resolve Escalation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Article Dialog */}
      <Dialog open={showArticleDialog} onOpenChange={setShowArticleDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-teal-500" />
              New Knowledge Base Article
            </DialogTitle>
            <DialogDescription>
              Create a new article for the support team
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Title</Label>
              <Input className="mt-1" placeholder="Article title..." />
            </div>
            <div>
              <Label>Category</Label>
              <Select>
                <SelectTrigger className="w-full mt-1">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="process">Process</SelectItem>
                  <SelectItem value="finance">Finance</SelectItem>
                  <SelectItem value="quality">Quality</SelectItem>
                  <SelectItem value="documentation">Documentation</SelectItem>
                  <SelectItem value="training">Training</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Content</Label>
              <Textarea
                className="mt-1"
                rows={8}
                placeholder="Write your article content here..."
              />
            </div>
            <div>
              <Label>Status</Label>
              <Select defaultValue="draft">
                <SelectTrigger className="w-full mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="review">Submit for Review</SelectItem>
                  <SelectItem value="published">Publish Immediately</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowArticleDialog(false)}>
              Cancel
            </Button>
            <Button className="bg-teal-500 hover:bg-teal-600">
              <BookOpen className="h-4 w-4 mr-2" />
              Create Article
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export { SupportLeadPortal };
export default SupportLeadPortal;
