'use client';

/**
 * ============================================
 * WHATSAPP INTEGRATION COMPONENT
 * ============================================
 * 
 * Purpose: Comprehensive UI for WhatsApp Business API integration
 * 
 * Features:
 * - Conversation Management (list, search, filter, detail view, send messages)
 * - Template Management (list approved templates, preview with variables)
 * - Automation Rules (create, view, toggle lead event automations)
 * - Analytics Dashboard (message stats, response rate, template usage)
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { format, formatDistanceToNow, isToday, isYesterday, parseISO } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { useWhatsAppAnalytics, useWhatsAppAutomations } from '@/hooks/use-erp-api';
import { Loader2 } from 'lucide-react';
import {
  MessageCircle,
  Send,
  FileText,
  BarChart3,
  Settings,
  Plus,
  Search,
  RefreshCw,
  Eye,
  Edit,
  Trash2,
  Users,
  Calendar,
  Activity,
  Phone,
  Mail,
  Check,
  CheckCheck,
  Clock,
  Bot,
  Zap,
  Image,
  File,
  Video,
  Paperclip,
  MoreVertical,
  ChevronRight,
  Filter,
  Download,
  UserPlus,
  Bell,
  BellOff,
  ArrowRight,
  Sparkles,
  AlertCircle,
  TrendingUp,
  MessageSquare,
  Reply,
  X,
  CheckCircle,
  XCircle,
  Timer,
  Target,
  Layers,
  Play,
  Pause
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

// ============================================
// TYPES
// ============================================

interface WhatsAppMessage {
  id: string;
  conversationId: string;
  direction: 'INBOUND' | 'OUTBOUND';
  type: 'TEXT' | 'TEMPLATE' | 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'AUDIO';
  content: string;
  templateId?: string;
  templateName?: string;
  mediaUrl?: string;
  status: 'SENT' | 'DELIVERED' | 'READ' | 'FAILED' | 'PENDING';
  timestamp: string;
  error?: string;
}

interface WhatsAppConversation {
  id: string;
  phoneNumber: string;
  contactName?: string;
  leadId?: string;
  leadName?: string;
  lastMessage?: string;
  lastMessageAt?: string;
  unreadCount: number;
  status: 'ACTIVE' | 'RESOLVED' | 'PENDING';
  assignedTo?: {
    id: string;
    name: string;
    avatar?: string;
  };
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

interface WhatsAppTemplate {
  id: string;
  name: string;
  code: string;
  category: 'AUTHENTICATION' | 'MARKETING' | 'UTILITY' | 'TRANSACTIONAL';
  language: string;
  body: string;
  header?: string;
  footer?: string;
  variables: string[];
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  usageCount: number;
}

interface AutomationRule {
  id: string;
  name: string;
  description?: string;
  trigger: 'LEAD_CREATED' | 'LEAD_ASSIGNED' | 'SITE_VISIT_SCHEDULED' | 'BOOKING_CONFIRMED' | 'PAYMENT_RECEIVED' | 'FOLLOW_UP_DUE';
  templateId: string;
  templateName: string;
  delay: number;
  delayUnit: 'MINUTES' | 'HOURS' | 'DAYS';
  isActive: boolean;
  conditions?: {
    field: string;
    operator: string;
    value: string;
  }[];
  createdAt: string;
  lastTriggeredAt?: string;
  triggerCount: number;
}

interface WhatsAppAnalytics {
  totalMessages: number;
  sent: number;
  delivered: number;
  read: number;
  failed: number;
  deliveryRate: number;
  readRate: number;
  responseRate: number;
  avgResponseTime: number;
  conversationsCount: number;
  activeConversations: number;
  templatesUsage: {
    templateId: string;
    templateName: string;
    usageCount: number;
    successRate: number;
  }[];
  dailyStats: {
    date: string;
    sent: number;
    delivered: number;
    read: number;
  }[];
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: string;
}

// ============================================
// MOCK DATA
// ============================================

const mockConversations: WhatsAppConversation[] = [
  {
    id: 'WC001',
    phoneNumber: '+91 98765 43210',
    contactName: 'Rahul Sharma',
    leadId: 'L001',
    leadName: 'Rahul Sharma - 3BHK',
    lastMessage: 'Thank you for the information. I will visit the site this weekend.',
    lastMessageAt: '2024-01-15T14:30:00',
    unreadCount: 2,
    status: 'ACTIVE',
    assignedTo: { id: 'U001', name: 'Priya Singh', avatar: '' },
    tags: ['Hot Lead', '3BHK'],
    createdAt: '2024-01-10T10:00:00',
    updatedAt: '2024-01-15T14:30:00'
  },
  {
    id: 'WC002',
    phoneNumber: '+91 87654 32109',
    contactName: 'Priya Patel',
    leadId: 'L002',
    leadName: 'Priya Patel - 2BHK',
    lastMessage: 'What is the possession date for Tower A?',
    lastMessageAt: '2024-01-15T12:15:00',
    unreadCount: 0,
    status: 'ACTIVE',
    assignedTo: { id: 'U002', name: 'Amit Kumar', avatar: '' },
    tags: ['2BHK', 'Tower A'],
    createdAt: '2024-01-08T09:00:00',
    updatedAt: '2024-01-15T12:15:00'
  },
  {
    id: 'WC003',
    phoneNumber: '+91 76543 21098',
    contactName: 'Amit Joshi',
    leadId: 'L003',
    leadName: 'Amit Joshi - Investment',
    lastMessage: 'Can you share the floor plan for 4BHK units?',
    lastMessageAt: '2024-01-14T16:45:00',
    unreadCount: 5,
    status: 'PENDING',
    assignedTo: { id: 'U001', name: 'Priya Singh', avatar: '' },
    tags: ['4BHK', 'Investment'],
    createdAt: '2024-01-05T11:30:00',
    updatedAt: '2024-01-14T16:45:00'
  },
  {
    id: 'WC004',
    phoneNumber: '+91 65432 10987',
    contactName: 'Sneha Reddy',
    leadName: 'Sneha Reddy - Commercial',
    lastMessage: 'Looking forward to the site visit tomorrow.',
    lastMessageAt: '2024-01-15T10:00:00',
    unreadCount: 0,
    status: 'RESOLVED',
    tags: ['Commercial', 'Site Visit'],
    createdAt: '2024-01-12T14:00:00',
    updatedAt: '2024-01-15T10:00:00'
  },
  {
    id: 'WC005',
    phoneNumber: '+91 54321 09876',
    contactName: 'Vikram Mehta',
    leadId: 'L005',
    leadName: 'Vikram Mehta - 2BHK',
    lastMessage: 'Is parking included in the price?',
    lastMessageAt: '2024-01-13T09:30:00',
    unreadCount: 1,
    status: 'ACTIVE',
    assignedTo: { id: 'U003', name: 'Rahul Verma', avatar: '' },
    tags: ['2BHK', 'Price Inquiry'],
    createdAt: '2024-01-06T08:00:00',
    updatedAt: '2024-01-13T09:30:00'
  }
];

const mockMessages: WhatsAppMessage[] = [
  {
    id: 'WM001',
    conversationId: 'WC001',
    direction: 'INBOUND',
    type: 'TEXT',
    content: 'Hi, I am interested in the 3BHK apartments in Sunrise Heights.',
    status: 'READ',
    timestamp: '2024-01-15T10:00:00'
  },
  {
    id: 'WM002',
    conversationId: 'WC001',
    direction: 'OUTBOUND',
    type: 'TEMPLATE',
    content: 'Thank you for your interest in Sunrise Heights! Our 3BHK apartments range from 1450-1650 sq.ft. Would you like to schedule a site visit?',
    templateId: 'TPL001',
    templateName: 'lead_welcome',
    status: 'READ',
    timestamp: '2024-01-15T10:05:00'
  },
  {
    id: 'WM003',
    conversationId: 'WC001',
    direction: 'INBOUND',
    type: 'TEXT',
    content: 'Yes, I would like to visit this Saturday. What time is convenient?',
    status: 'READ',
    timestamp: '2024-01-15T11:30:00'
  },
  {
    id: 'WM004',
    conversationId: 'WC001',
    direction: 'OUTBOUND',
    type: 'TEXT',
    content: 'Saturday works perfectly! We have slots available at 10 AM and 3 PM. Which would you prefer?',
    status: 'READ',
    timestamp: '2024-01-15T11:35:00'
  },
  {
    id: 'WM005',
    conversationId: 'WC001',
    direction: 'INBOUND',
    type: 'TEXT',
    content: '10 AM would be great. Please share the location.',
    status: 'READ',
    timestamp: '2024-01-15T12:00:00'
  },
  {
    id: 'WM006',
    conversationId: 'WC001',
    direction: 'OUTBOUND',
    type: 'IMAGE',
    content: 'Here is the location map for Sunrise Heights. Our sales executive Priya will be there to assist you.',
    mediaUrl: '/images/location-map.jpg',
    status: 'DELIVERED',
    timestamp: '2024-01-15T12:05:00'
  },
  {
    id: 'WM007',
    conversationId: 'WC001',
    direction: 'INBOUND',
    type: 'TEXT',
    content: 'Thank you for the information. I will visit the site this weekend.',
    status: 'READ',
    timestamp: '2024-01-15T14:30:00'
  }
];

const mockTemplates: WhatsAppTemplate[] = [
  {
    id: 'TPL001',
    name: 'Lead Welcome',
    code: 'lead_welcome',
    category: 'MARKETING',
    language: 'en',
    body: 'Thank you for your interest in {{project_name}}! Our {{configuration}} apartments offer premium amenities. Would you like to schedule a site visit?',
    header: 'Welcome to {{company_name}}',
    footer: 'Reply STOP to unsubscribe',
    variables: ['project_name', 'configuration', 'company_name'],
    status: 'APPROVED',
    usageCount: 1250
  },
  {
    id: 'TPL002',
    name: 'Site Visit Reminder',
    code: 'site_visit_reminder',
    category: 'UTILITY',
    language: 'en',
    body: 'Hi {{customer_name}}, this is a reminder about your site visit to {{project_name}} scheduled for {{visit_date}} at {{visit_time}}. Our executive {{executive_name}} will be there to assist you.',
    header: 'Site Visit Reminder',
    variables: ['customer_name', 'project_name', 'visit_date', 'visit_time', 'executive_name'],
    status: 'APPROVED',
    usageCount: 890
  },
  {
    id: 'TPL003',
    name: 'Payment Reminder',
    code: 'payment_reminder',
    category: 'UTILITY',
    language: 'en',
    body: 'Dear {{customer_name}}, your payment of ₹{{amount}} for {{project_name}} - {{unit_number}} is due on {{due_date}}. Please make the payment to avoid late charges.',
    header: 'Payment Due Reminder',
    variables: ['customer_name', 'amount', 'project_name', 'unit_number', 'due_date'],
    status: 'APPROVED',
    usageCount: 456
  },
  {
    id: 'TPL004',
    name: 'Booking Confirmation',
    code: 'booking_confirmation',
    category: 'TRANSACTIONAL',
    language: 'en',
    body: 'Congratulations {{customer_name}}! Your booking for {{configuration}} at {{project_name}} (Unit: {{unit_number}}) has been confirmed. Booking ID: {{booking_id}}. Total Amount: ₹{{total_amount}}.',
    header: 'Booking Confirmed!',
    footer: 'Thank you for choosing us',
    variables: ['customer_name', 'configuration', 'project_name', 'unit_number', 'booking_id', 'total_amount'],
    status: 'APPROVED',
    usageCount: 234
  },
  {
    id: 'TPL005',
    name: 'Follow-up Message',
    code: 'follow_up_message',
    category: 'MARKETING',
    language: 'en',
    body: 'Hi {{customer_name}}, we noticed you were interested in {{project_name}}. We have some exciting offers this month! Would you like to know more?',
    variables: ['customer_name', 'project_name'],
    status: 'APPROVED',
    usageCount: 678
  },
  {
    id: 'TPL006',
    name: 'OTP Verification',
    code: 'otp_verification',
    category: 'AUTHENTICATION',
    language: 'en',
    body: 'Your verification code is {{otp_code}}. Valid for 10 minutes. Do not share this code.',
    variables: ['otp_code'],
    status: 'APPROVED',
    usageCount: 15000
  },
  {
    id: 'TPL007',
    name: 'New Project Launch',
    code: 'new_project_launch',
    category: 'MARKETING',
    language: 'en',
    body: 'Exciting news! {{project_name}} is now open for bookings in {{location}}. Starting at ₹{{starting_price}}. Pre-launch offers available! Book your site visit today.',
    header: 'New Launch Alert!',
    variables: ['project_name', 'location', 'starting_price'],
    status: 'PENDING',
    usageCount: 0
  }
];

const mockAutomationRules: AutomationRule[] = [
  {
    id: 'AR001',
    name: 'New Lead Welcome',
    description: 'Send welcome message when a new lead is created',
    trigger: 'LEAD_CREATED',
    templateId: 'TPL001',
    templateName: 'lead_welcome',
    delay: 5,
    delayUnit: 'MINUTES',
    isActive: true,
    createdAt: '2024-01-01T10:00:00',
    lastTriggeredAt: '2024-01-15T14:00:00',
    triggerCount: 156
  },
  {
    id: 'AR002',
    name: 'Site Visit Reminder (1 Day Before)',
    description: 'Send reminder 1 day before scheduled site visit',
    trigger: 'SITE_VISIT_SCHEDULED',
    templateId: 'TPL002',
    templateName: 'site_visit_reminder',
    delay: 24,
    delayUnit: 'HOURS',
    isActive: true,
    createdAt: '2024-01-02T11:00:00',
    lastTriggeredAt: '2024-01-14T10:00:00',
    triggerCount: 89
  },
  {
    id: 'AR003',
    name: 'Payment Due Reminder',
    description: 'Send payment reminder 3 days before due date',
    trigger: 'PAYMENT_RECEIVED',
    templateId: 'TPL003',
    templateName: 'payment_reminder',
    delay: 3,
    delayUnit: 'DAYS',
    isActive: true,
    createdAt: '2024-01-03T09:00:00',
    lastTriggeredAt: '2024-01-15T08:00:00',
    triggerCount: 234
  },
  {
    id: 'AR004',
    name: 'Booking Confirmation',
    description: 'Send confirmation message on successful booking',
    trigger: 'BOOKING_CONFIRMED',
    templateId: 'TPL004',
    templateName: 'booking_confirmation',
    delay: 0,
    delayUnit: 'MINUTES',
    isActive: true,
    createdAt: '2024-01-04T10:00:00',
    lastTriggeredAt: '2024-01-15T16:30:00',
    triggerCount: 45
  },
  {
    id: 'AR005',
    name: 'Lead Assignment Notification',
    description: 'Send welcome when lead is assigned to sales executive',
    trigger: 'LEAD_ASSIGNED',
    templateId: 'TPL001',
    templateName: 'lead_welcome',
    delay: 10,
    delayUnit: 'MINUTES',
    isActive: false,
    createdAt: '2024-01-05T08:00:00',
    triggerCount: 0
  },
  {
    id: 'AR006',
    name: 'Follow-up Reminder',
    description: 'Send follow-up message when follow-up is due',
    trigger: 'FOLLOW_UP_DUE',
    templateId: 'TPL005',
    templateName: 'follow_up_message',
    delay: 0,
    delayUnit: 'MINUTES',
    isActive: true,
    createdAt: '2024-01-06T10:00:00',
    lastTriggeredAt: '2024-01-15T11:00:00',
    triggerCount: 67
  }
];

const mockAnalytics: WhatsAppAnalytics = {
  totalMessages: 18500,
  sent: 18250,
  delivered: 17900,
  read: 12450,
  failed: 250,
  deliveryRate: 98.1,
  readRate: 69.6,
  responseRate: 45.2,
  avgResponseTime: 2.5,
  conversationsCount: 1250,
  activeConversations: 156,
  templatesUsage: [
    { templateId: 'TPL001', templateName: 'lead_welcome', usageCount: 1250, successRate: 98.5 },
    { templateId: 'TPL002', templateName: 'site_visit_reminder', usageCount: 890, successRate: 99.2 },
    { templateId: 'TPL005', templateName: 'follow_up_message', usageCount: 678, successRate: 97.8 },
    { templateId: 'TPL003', templateName: 'payment_reminder', usageCount: 456, successRate: 98.9 },
    { templateId: 'TPL004', templateName: 'booking_confirmation', usageCount: 234, successRate: 99.5 }
  ],
  dailyStats: [
    { date: '2024-01-09', sent: 580, delivered: 570, read: 398 },
    { date: '2024-01-10', sent: 620, delivered: 608, read: 425 },
    { date: '2024-01-11', sent: 545, delivered: 535, read: 372 },
    { date: '2024-01-12', sent: 710, delivered: 698, read: 487 },
    { date: '2024-01-13', sent: 490, delivered: 480, read: 335 },
    { date: '2024-01-14', sent: 625, delivered: 612, read: 427 },
    { date: '2024-01-15', sent: 680, delivered: 667, read: 466 }
  ]
};

const mockTeamMembers: TeamMember[] = [
  { id: 'U001', name: 'Priya Singh', email: 'priya@realestate.com', role: 'Sales Executive' },
  { id: 'U002', name: 'Amit Kumar', email: 'amit@realestate.com', role: 'Sales Executive' },
  { id: 'U003', name: 'Rahul Verma', email: 'rahul@realestate.com', role: 'Team Lead' },
  { id: 'U004', name: 'Sneha Patel', email: 'sneha@realestate.com', role: 'Sales Executive' },
  { id: 'U005', name: 'Vikram Shah', email: 'vikram@realestate.com', role: 'Manager' }
];

// ============================================
// HELPER FUNCTIONS
// ============================================

const formatPhone = (phone: string) => {
  return phone.replace(/(\+\d{2})\s?(\d{5})\s?(\d{5})/, '$1 $2 $3');
};

const getMessageStatusIcon = (status: WhatsAppMessage['status'], direction: WhatsAppMessage['direction']) => {
  if (direction === 'INBOUND') return null;
  
  switch (status) {
    case 'SENT':
      return <Check className="h-4 w-4 text-muted-foreground" />;
    case 'DELIVERED':
      return <CheckCheck className="h-4 w-4 text-muted-foreground" />;
    case 'READ':
      return <CheckCheck className="h-4 w-4 text-blue-500" />;
    case 'FAILED':
      return <AlertCircle className="h-4 w-4 text-red-500" />;
    case 'PENDING':
      return <Clock className="h-4 w-4 text-yellow-500" />;
    default:
      return null;
  }
};

const getStatusColor = (status: WhatsAppConversation['status']) => {
  switch (status) {
    case 'ACTIVE':
      return 'bg-green-500';
    case 'RESOLVED':
      return 'bg-gray-400';
    case 'PENDING':
      return 'bg-yellow-500';
    default:
      return 'bg-gray-400';
  }
};

const getTemplateCategoryColor = (category: WhatsAppTemplate['category']) => {
  switch (category) {
    case 'AUTHENTICATION':
      return 'bg-purple-100 text-purple-700';
    case 'MARKETING':
      return 'bg-blue-100 text-blue-700';
    case 'UTILITY':
      return 'bg-green-100 text-green-700';
    case 'TRANSACTIONAL':
      return 'bg-orange-100 text-orange-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
};

const getTriggerLabel = (trigger: AutomationRule['trigger']) => {
  const labels: Record<AutomationRule['trigger'], string> = {
    LEAD_CREATED: 'Lead Created',
    LEAD_ASSIGNED: 'Lead Assigned',
    SITE_VISIT_SCHEDULED: 'Site Visit Scheduled',
    BOOKING_CONFIRMED: 'Booking Confirmed',
    PAYMENT_RECEIVED: 'Payment Received',
    FOLLOW_UP_DUE: 'Follow-up Due'
  };
  return labels[trigger];
};

const getTriggerIcon = (trigger: AutomationRule['trigger']) => {
  switch (trigger) {
    case 'LEAD_CREATED':
      return <UserPlus className="h-4 w-4" />;
    case 'LEAD_ASSIGNED':
      return <Users className="h-4 w-4" />;
    case 'SITE_VISIT_SCHEDULED':
      return <Calendar className="h-4 w-4" />;
    case 'BOOKING_CONFIRMED':
      return <CheckCircle className="h-4 w-4" />;
    case 'PAYMENT_RECEIVED':
      return <Download className="h-4 w-4" />;
    case 'FOLLOW_UP_DUE':
      return <Clock className="h-4 w-4" />;
    default:
      return <Zap className="h-4 w-4" />;
  }
};

// ============================================
// MAIN COMPONENT
// ============================================

export function WhatsAppIntegration() {
  // State management
  const [activeTab, setActiveTab] = useState('conversations');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedConversation, setSelectedConversation] = useState<WhatsAppConversation | null>(null);
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [analytics, setAnalytics] = useState<WhatsAppAnalytics>(mockAnalytics);
  const [conversations, setConversations] = useState<WhatsAppConversation[]>(mockConversations);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>(mockTemplates);
  const [automationRules, setAutomationRules] = useState<AutomationRule[]>(mockAutomationRules);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from APIs
  const { data: analyticsData, isLoading: analyticsLoading } = useWhatsAppAnalytics();
  const { data: automationsData, isLoading: automationsLoading } = useWhatsAppAutomations();

  const isLoading = analyticsLoading || automationsLoading;

  // Update data when API loads
  React.useEffect(() => {
    if (analyticsData) {
      setAnalytics(analyticsData);
      setUseRealData(true);
    }
    if (automationsData?.automations) {
      setAutomationRules(automationsData.automations);
    }
  }, [analyticsData, automationsData]);
  
  // Dialog states
  const [showSendMessageDialog, setShowSendMessageDialog] = useState(false);
  const [showTemplatePreview, setShowTemplatePreview] = useState(false);
  const [showNewAutomationDialog, setShowNewAutomationDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<WhatsAppTemplate | null>(null);
  const [selectedMessageType, setSelectedMessageType] = useState<'TEXT' | 'TEMPLATE' | 'IMAGE'>('TEXT');
  const [templateVariables, setTemplateVariables] = useState<Record<string, string>>({});
  
  const { toast } = useToast();

  // ============================================
  // COMPUTED VALUES
  // ============================================

  const filteredConversations = useMemo(() => {
    return conversations.filter(conv => {
      const matchesSearch = 
        conv.contactName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conv.phoneNumber.includes(searchQuery) ||
        conv.leadName?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || conv.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [conversations, searchQuery, statusFilter]);

  const activeConversations = useMemo(() => {
    return conversations.filter(c => c.status === 'ACTIVE').length;
  }, [conversations]);

  const totalUnread = useMemo(() => {
    return conversations.reduce((sum, c) => sum + c.unreadCount, 0);
  }, [conversations]);

  // ============================================
  // HANDLERS
  // ============================================

  const handleConversationSelect = useCallback((conversation: WhatsAppConversation) => {
    setSelectedConversation(conversation);
    // Fetch messages for this conversation
    setMessages(mockMessages.filter(m => m.conversationId === conversation.id));
    
    // Mark as read
    if (conversation.unreadCount > 0) {
      setConversations(prev => 
        prev.map(c => 
          c.id === conversation.id ? { ...c, unreadCount: 0 } : c
        )
      );
    }
  }, []);

  const handleSendMessage = useCallback(async () => {
    if (!selectedConversation || !newMessage.trim()) return;

    setIsLoading(true);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const newMsg: WhatsAppMessage = {
        id: `WM${Date.now()}`,
        conversationId: selectedConversation.id,
        direction: 'OUTBOUND',
        type: selectedMessageType,
        content: newMessage,
        status: 'SENT',
        timestamp: new Date().toISOString()
      };
      
      setMessages(prev => [...prev, newMsg]);
      setNewMessage('');
      
      toast({
        title: 'Message Sent',
        description: 'Your WhatsApp message has been sent successfully.',
      });
    } catch {
      toast({
        title: 'Error',
        description: 'Failed to send message. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  }, [selectedConversation, newMessage, selectedMessageType, toast]);

  const handleTemplateSend = useCallback(async (template: WhatsAppTemplate) => {
    if (!selectedConversation) return;

    setIsLoading(true);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Replace variables in template
      let content = template.body;
      template.variables.forEach(variable => {
        const value = templateVariables[variable] || `{{${variable}}}`;
        content = content.replace(new RegExp(`{{${variable}}}`, 'g'), value);
      });

      const newMsg: WhatsAppMessage = {
        id: `WM${Date.now()}`,
        conversationId: selectedConversation.id,
        direction: 'OUTBOUND',
        type: 'TEMPLATE',
        content,
        templateId: template.id,
        templateName: template.code,
        status: 'SENT',
        timestamp: new Date().toISOString()
      };
      
      setMessages(prev => [...prev, newMsg]);
      setShowTemplatePreview(false);
      setTemplateVariables({});
      
      toast({
        title: 'Template Sent',
        description: `Template "${template.name}" has been sent successfully.`,
      });
    } catch {
      toast({
        title: 'Error',
        description: 'Failed to send template. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  }, [selectedConversation, templateVariables, toast]);

  const handleToggleAutomation = useCallback((ruleId: string) => {
    setAutomationRules(prev => 
      prev.map(rule => 
        rule.id === ruleId ? { ...rule, isActive: !rule.isActive } : rule
      )
    );
    
    toast({
      title: 'Automation Updated',
      description: 'Automation rule status has been updated.',
    });
  }, [toast]);

  const handleAssignConversation = useCallback((memberId: string) => {
    if (!selectedConversation) return;
    
    const member = mockTeamMembers.find(m => m.id === memberId);
    if (!member) return;

    setConversations(prev =>
      prev.map(c =>
        c.id === selectedConversation.id
          ? { ...c, assignedTo: { id: member.id, name: member.name } }
          : c
      )
    );
    
    setSelectedConversation(prev => 
      prev ? { ...prev, assignedTo: { id: member.id, name: member.name } } : null
    );
    
    setShowAssignDialog(false);
    
    toast({
      title: 'Conversation Assigned',
      description: `Conversation assigned to ${member.name}.`,
    });
  }, [selectedConversation, toast]);

  const handleRefreshAnalytics = useCallback(async () => {
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 500));
    setAnalytics(mockAnalytics);
    setIsLoading(false);
    
    toast({
      title: 'Analytics Refreshed',
      description: 'WhatsApp analytics have been updated.',
    });
  }, [toast]);

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">WhatsApp Integration</h2>
          <p className="text-muted-foreground">Manage conversations, templates, and automation</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleRefreshAnalytics} disabled={isLoading}>
            <RefreshCw className={cn("mr-2 h-4 w-4", isLoading && "animate-spin")} />
            Refresh
          </Button>
          <Button className="bg-green-600 hover:bg-green-700">
            <MessageCircle className="mr-2 h-4 w-4" />
            New Conversation
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Conversations</CardTitle>
            <MessageCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeConversations}</div>
            <p className="text-xs text-muted-foreground">
              {totalUnread > 0 ? (
                <span className="text-red-500">{totalUnread} unread messages</span>
              ) : (
                'All messages read'
              )}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Messages Today</CardTitle>
            <Send className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.dailyStats[analytics.dailyStats.length - 1]?.sent || 0}</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">{analytics.deliveryRate}%</span> delivery rate
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Read Rate</CardTitle>
            <Eye className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.readRate}%</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">{analytics.responseRate}%</span> response rate
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Automations</CardTitle>
            <Bot className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{automationRules.filter(r => r.isActive).length}</div>
            <p className="text-xs text-muted-foreground">
              {automationRules.filter(r => !r.isActive).length} paused
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4 lg:w-[500px]">
          <TabsTrigger value="conversations">
            <MessageCircle className="mr-2 h-4 w-4" />
            Conversations
            {totalUnread > 0 && (
              <Badge variant="destructive" className="ml-2 px-1.5 py-0 text-xs">
                {totalUnread}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="templates">
            <FileText className="mr-2 h-4 w-4" />
            Templates
          </TabsTrigger>
          <TabsTrigger value="automation">
            <Zap className="mr-2 h-4 w-4" />
            Automation
          </TabsTrigger>
          <TabsTrigger value="analytics">
            <BarChart3 className="mr-2 h-4 w-4" />
            Analytics
          </TabsTrigger>
        </TabsList>

        {/* Conversations Tab */}
        <TabsContent value="conversations" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-3 h-[calc(100vh-350px)]">
            {/* Conversations List */}
            <Card className="lg:col-span-1">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search conversations..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[120px]">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="PENDING">Pending</SelectItem>
                      <SelectItem value="RESOLVED">Resolved</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[calc(100vh-470px)]">
                  <div className="divide-y">
                    {filteredConversations.length === 0 ? (
                      <div className="p-8 text-center text-muted-foreground">
                        <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>No conversations found</p>
                      </div>
                    ) : (
                      filteredConversations.map(conversation => (
                        <div
                          key={conversation.id}
                          onClick={() => handleConversationSelect(conversation)}
                          className={cn(
                            "p-4 cursor-pointer hover:bg-muted/50 transition-colors",
                            selectedConversation?.id === conversation.id && "bg-muted"
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <div className="relative">
                              <Avatar>
                                <AvatarFallback className="bg-green-100 text-green-700">
                                  {conversation.contactName?.charAt(0) || 'U'}
                                </AvatarFallback>
                              </Avatar>
                              <span className={cn(
                                "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background",
                                getStatusColor(conversation.status)
                              )} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <p className="font-medium truncate">{conversation.contactName || conversation.phoneNumber}</p>
                                {conversation.lastMessageAt && (
                                  <span className="text-xs text-muted-foreground">
                                    {isToday(parseISO(conversation.lastMessageAt))
                                      ? format(parseISO(conversation.lastMessageAt), 'HH:mm')
                                      : isYesterday(parseISO(conversation.lastMessageAt))
                                      ? 'Yesterday'
                                      : format(parseISO(conversation.lastMessageAt), 'dd/MM/yy')}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground truncate">{conversation.lastMessage}</p>
                              <div className="flex items-center justify-between mt-1">
                                <div className="flex items-center gap-1">
                                  {conversation.tags.slice(0, 2).map(tag => (
                                    <Badge key={tag} variant="outline" className="text-xs px-1.5 py-0">
                                      {tag}
                                    </Badge>
                                  ))}
                                </div>
                                {conversation.unreadCount > 0 && (
                                  <Badge className="bg-green-600 text-xs px-1.5 py-0.5">
                                    {conversation.unreadCount}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Conversation Detail */}
            <Card className="lg:col-span-2 flex flex-col">
              {selectedConversation ? (
                <>
                  {/* Conversation Header */}
                  <CardHeader className="pb-3 border-b">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback className="bg-green-100 text-green-700">
                            {selectedConversation.contactName?.charAt(0) || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <CardTitle className="text-lg">{selectedConversation.contactName}</CardTitle>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Phone className="h-3 w-3" />
                            {selectedConversation.phoneNumber}
                            {selectedConversation.leadName && (
                              <>
                                <span>•</span>
                                <Badge variant="outline" className="text-xs">{selectedConversation.leadName}</Badge>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm">
                              <UserPlus className="mr-2 h-4 w-4" />
                              Assign
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Assign Conversation</DialogTitle>
                              <DialogDescription>
                                Assign this conversation to a team member
                              </DialogDescription>
                            </DialogHeader>
                            <div className="py-4">
                              <Label className="mb-2 block">Select Team Member</Label>
                              <ScrollArea className="h-[200px]">
                                <div className="space-y-2">
                                  {mockTeamMembers.map(member => (
                                    <div
                                      key={member.id}
                                      onClick={() => handleAssignConversation(member.id)}
                                      className={cn(
                                        "flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-muted",
                                        selectedConversation.assignedTo?.id === member.id && "bg-muted border-green-500"
                                      )}
                                    >
                                      <Avatar className="h-8 w-8">
                                        <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                                      </Avatar>
                                      <div>
                                        <p className="font-medium text-sm">{member.name}</p>
                                        <p className="text-xs text-muted-foreground">{member.role}</p>
                                      </div>
                                      {selectedConversation.assignedTo?.id === member.id && (
                                        <Check className="h-4 w-4 text-green-600 ml-auto" />
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </ScrollArea>
                            </div>
                          </DialogContent>
                        </Dialog>
                        <Button variant="outline" size="sm">
                          <BellOff className="mr-2 h-4 w-4" />
                          Mute
                        </Button>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-48" align="end">
                            <div className="space-y-1">
                              <Button variant="ghost" size="sm" className="w-full justify-start">
                                <Eye className="mr-2 h-4 w-4" />
                                Mark as Unread
                              </Button>
                              <Button variant="ghost" size="sm" className="w-full justify-start">
                                <Check className="mr-2 h-4 w-4" />
                                Mark as Resolved
                              </Button>
                              <Separator />
                              <Button variant="ghost" size="sm" className="w-full justify-start text-red-600">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Conversation
                              </Button>
                            </div>
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>
                    {selectedConversation.assignedTo && (
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs text-muted-foreground">Assigned to:</span>
                        <Badge variant="secondary" className="text-xs">
                          {selectedConversation.assignedTo.name}
                        </Badge>
                      </div>
                    )}
                  </CardHeader>

                  {/* Messages */}
                  <CardContent className="flex-1 overflow-hidden p-0">
                    <ScrollArea className="h-[calc(100vh-550px)] p-4">
                      <div className="space-y-4">
                        {messages.length === 0 ? (
                          <div className="text-center text-muted-foreground py-8">
                            <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                            <p>No messages yet</p>
                          </div>
                        ) : (
                          messages.map(message => (
                            <div
                              key={message.id}
                              className={cn(
                                "flex gap-2",
                                message.direction === 'OUTBOUND' ? 'justify-end' : 'justify-start'
                              )}
                            >
                              {message.direction === 'INBOUND' && (
                                <Avatar className="h-8 w-8 mt-0.5">
                                  <AvatarFallback className="bg-green-100 text-green-700 text-xs">
                                    {selectedConversation.contactName?.charAt(0) || 'U'}
                                  </AvatarFallback>
                                </Avatar>
                              )}
                              <div
                                className={cn(
                                  "max-w-[70%] rounded-lg p-3",
                                  message.direction === 'OUTBOUND'
                                    ? 'bg-green-600 text-white'
                                    : 'bg-muted'
                                )}
                              >
                                {message.type === 'IMAGE' && message.mediaUrl && (
                                  <div className="mb-2 rounded overflow-hidden bg-muted/20">
                                    <div className="h-32 w-48 flex items-center justify-center bg-muted/30">
                                      {/* eslint-disable-next-line jsx-a11y/alt-text */}
                                      <Image className="h-8 w-8 opacity-50" />
                                    </div>
                                  </div>
                                )}
                                <p className="text-sm">{message.content}</p>
                                <div
                                  className={cn(
                                    "flex items-center justify-end gap-1 mt-1",
                                    message.direction === 'OUTBOUND' ? 'text-white/70' : 'text-muted-foreground'
                                  )}
                                >
                                  <span className="text-xs">
                                    {format(parseISO(message.timestamp), 'HH:mm')}
                                  </span>
                                  {getMessageStatusIcon(message.status, message.direction)}
                                </div>
                              </div>
                              {message.direction === 'OUTBOUND' && (
                                <Avatar className="h-8 w-8 mt-0.5">
                                  <AvatarFallback className="text-xs">SE</AvatarFallback>
                                </Avatar>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </ScrollArea>
                  </CardContent>

                  {/* Message Input */}
                  <CardFooter className="border-t p-4">
                    <div className="flex items-end gap-2 w-full">
                      <div className="flex gap-1">
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <Paperclip className="h-4 w-4" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-48" align="start">
                            <div className="space-y-1">
                              <Button variant="ghost" size="sm" className="w-full justify-start">
                                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                                <Image className="mr-2 h-4 w-4" />
                                Image
                              </Button>
                              <Button variant="ghost" size="sm" className="w-full justify-start">
                                <Video className="mr-2 h-4 w-4" />
                                Video
                              </Button>
                              <Button variant="ghost" size="sm" className="w-full justify-start">
                                <File className="mr-2 h-4 w-4" />
                                Document
                              </Button>
                            </div>
                          </PopoverContent>
                        </Popover>
                        <Dialog open={showTemplatePreview} onOpenChange={setShowTemplatePreview}>
                          <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" title="Use Template">
                              <FileText className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl max-h-[80vh]">
                            <DialogHeader>
                              <DialogTitle>Select Template</DialogTitle>
                              <DialogDescription>
                                Choose an approved WhatsApp template to send
                              </DialogDescription>
                            </DialogHeader>
                            <ScrollArea className="h-[400px] py-4">
                              <div className="space-y-3">
                                {templates.filter(t => t.status === 'APPROVED').map(template => (
                                  <div
                                    key={template.id}
                                    className={cn(
                                      "border rounded-lg p-4 cursor-pointer hover:bg-muted/50 transition-colors",
                                      selectedTemplate?.id === template.id && "bg-muted border-green-500"
                                    )}
                                    onClick={() => setSelectedTemplate(template)}
                                  >
                                    <div className="flex items-center justify-between mb-2">
                                      <div className="flex items-center gap-2">
                                        <p className="font-medium">{template.name}</p>
                                        <Badge className={getTemplateCategoryColor(template.category)}>
                                          {template.category}
                                        </Badge>
                                      </div>
                                      <code className="text-xs bg-muted px-2 py-0.5 rounded">{template.code}</code>
                                    </div>
                                    <p className="text-sm text-muted-foreground">{template.body}</p>
                                    {template.variables.length > 0 && (
                                      <div className="flex flex-wrap gap-1 mt-2">
                                        {template.variables.map(v => (
                                          <Badge key={v} variant="outline" className="text-xs">
                                            {`{{${v}}}`}
                                          </Badge>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </ScrollArea>
                            {selectedTemplate && (
                              <div className="border-t pt-4 space-y-4">
                                <div>
                                  <h4 className="font-medium mb-2">Template Variables</h4>
                                  <div className="grid grid-cols-2 gap-3">
                                    {selectedTemplate.variables.map(variable => (
                                      <div key={variable}>
                                        <Label className="text-xs">{variable}</Label>
                                        <Input
                                          value={templateVariables[variable] || ''}
                                          onChange={(e) => setTemplateVariables(prev => ({
                                            ...prev,
                                            [variable]: e.target.value
                                          }))}
                                          placeholder={`Enter ${variable}`}
                                          className="mt-1"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                </div>
                                <div className="bg-muted rounded-lg p-3">
                                  <p className="text-xs text-muted-foreground mb-1">Preview</p>
                                  <p className="text-sm">
                                    {selectedTemplate.body.replace(
                                      /\{\{(\w+)\}\}/g,
                                      (_, key) => templateVariables[key] || `{{${key}}}`
                                    )}
                                  </p>
                                </div>
                              </div>
                            )}
                            <DialogFooter>
                              <Button variant="outline" onClick={() => setShowTemplatePreview(false)}>
                                Cancel
                              </Button>
                              <Button
                                onClick={() => selectedTemplate && handleTemplateSend(selectedTemplate)}
                                disabled={!selectedTemplate || isLoading}
                                className="bg-green-600 hover:bg-green-700"
                              >
                                <Send className="mr-2 h-4 w-4" />
                                Send Template
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </div>
                      <div className="flex-1">
                        <Textarea
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          placeholder="Type a message..."
                          className="resize-none min-h-[40px] max-h-[120px]"
                          rows={1}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleSendMessage();
                            }
                          }}
                        />
                      </div>
                      <Button
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim() || isLoading}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardFooter>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center text-muted-foreground">
                    <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p className="font-medium">Select a conversation</p>
                    <p className="text-sm">Choose a conversation from the list to view messages</p>
                  </div>
                </div>
              )}
            </Card>
          </div>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search templates..."
                  className="pl-8 w-[300px]"
                />
              </div>
              <Select defaultValue="all">
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="MARKETING">Marketing</SelectItem>
                  <SelectItem value="UTILITY">Utility</SelectItem>
                  <SelectItem value="TRANSACTIONAL">Transactional</SelectItem>
                  <SelectItem value="AUTHENTICATION">Authentication</SelectItem>
                </SelectContent>
              </Select>
              <Select defaultValue="all">
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Template
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {templates.map(template => (
              <Card key={template.id} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{template.name}</CardTitle>
                    <Badge className={getTemplateCategoryColor(template.category)}>
                      {template.category}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="text-xs bg-muted px-2 py-0.5 rounded">{template.code}</code>
                    <Badge
                      variant={template.status === 'APPROVED' ? 'default' : 'secondary'}
                      className={cn(
                        template.status === 'APPROVED' && 'bg-green-600',
                        template.status === 'PENDING' && 'bg-yellow-500',
                        template.status === 'REJECTED' && 'bg-red-500'
                      )}
                    >
                      {template.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {template.header && (
                    <div className="text-sm font-medium text-muted-foreground">{template.header}</div>
                  )}
                  <p className="text-sm">{template.body}</p>
                  {template.footer && (
                    <div className="text-xs text-muted-foreground">{template.footer}</div>
                  )}
                  {template.variables.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {template.variables.map(v => (
                        <Badge key={v} variant="outline" className="text-xs">
                          {`{{${v}}}`}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <Separator />
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>Used {template.usageCount.toLocaleString()} times</span>
                    <span>{template.language}</span>
                  </div>
                </CardContent>
                <CardFooter className="bg-muted/50 border-t">
                  <div className="flex items-center justify-between w-full">
                    <Button variant="ghost" size="sm">
                      <Eye className="mr-2 h-4 w-4" />
                      Preview
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Edit className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Automation Tab */}
        <TabsContent value="automation" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium">Automation Rules</h3>
              <p className="text-sm text-muted-foreground">
                Automatically send WhatsApp messages based on lead events
              </p>
            </div>
            <Dialog open={showNewAutomationDialog} onOpenChange={setShowNewAutomationDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Automation
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>Create Automation Rule</DialogTitle>
                  <DialogDescription>
                    Set up automatic WhatsApp messages for lead events
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Rule Name</Label>
                    <Input placeholder="e.g., New Lead Welcome Message" />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea placeholder="Describe what this automation does..." rows={2} />
                  </div>
                  <div className="space-y-2">
                    <Label>Trigger Event</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select trigger event" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="LEAD_CREATED">Lead Created</SelectItem>
                        <SelectItem value="LEAD_ASSIGNED">Lead Assigned</SelectItem>
                        <SelectItem value="SITE_VISIT_SCHEDULED">Site Visit Scheduled</SelectItem>
                        <SelectItem value="BOOKING_CONFIRMED">Booking Confirmed</SelectItem>
                        <SelectItem value="PAYMENT_RECEIVED">Payment Received</SelectItem>
                        <SelectItem value="FOLLOW_UP_DUE">Follow-up Due</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>WhatsApp Template</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select template" />
                      </SelectTrigger>
                      <SelectContent>
                        {templates.filter(t => t.status === 'APPROVED').map(template => (
                          <SelectItem key={template.id} value={template.id}>
                            {template.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Delay</Label>
                      <Input type="number" defaultValue={0} min={0} />
                    </div>
                    <div className="space-y-2">
                      <Label>Unit</Label>
                      <Select defaultValue="MINUTES">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="MINUTES">Minutes</SelectItem>
                          <SelectItem value="HOURS">Hours</SelectItem>
                          <SelectItem value="DAYS">Days</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowNewAutomationDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={() => setShowNewAutomationDialog(false)}>
                    Create Automation
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4">
            {automationRules.map(rule => (
              <Card key={rule.id}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className={cn(
                        "p-2 rounded-lg",
                        rule.isActive ? "bg-green-100" : "bg-gray-100"
                      )}>
                        <div className={cn(
                          "h-5 w-5",
                          rule.isActive ? "text-green-600" : "text-gray-400"
                        )}>
                          {getTriggerIcon(rule.trigger)}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium">{rule.name}</h4>
                          <Badge variant={rule.isActive ? 'default' : 'secondary'} className={cn(
                            rule.isActive && 'bg-green-600'
                          )}>
                            {rule.isActive ? 'Active' : 'Paused'}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{rule.description}</p>
                        <div className="flex items-center gap-4 mt-2 text-sm">
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <Zap className="h-3 w-3" />
                            {getTriggerLabel(rule.trigger)}
                          </div>
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <FileText className="h-3 w-3" />
                            {rule.templateName}
                          </div>
                          {rule.delay > 0 && (
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {rule.delay} {rule.delayUnit.toLowerCase()} delay
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right mr-4">
                        <p className="text-sm font-medium">{rule.triggerCount} triggers</p>
                        {rule.lastTriggeredAt && (
                          <p className="text-xs text-muted-foreground">
                            Last: {formatDistanceToNow(parseISO(rule.lastTriggeredAt))} ago
                          </p>
                        )}
                      </div>
                      <Switch
                        checked={rule.isActive}
                        onCheckedChange={() => handleToggleAutomation(rule.id)}
                      />
                      <Button variant="ghost" size="icon">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-4">
          {/* Overview Stats */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Messages</CardTitle>
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.totalMessages.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">
                  {analytics.sent.toLocaleString()} sent, {analytics.failed.toLocaleString()} failed
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Delivery Rate</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{analytics.deliveryRate}%</div>
                <p className="text-xs text-muted-foreground">
                  {analytics.delivered.toLocaleString()} of {analytics.sent.toLocaleString()} delivered
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Read Rate</CardTitle>
                <Eye className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">{analytics.readRate}%</div>
                <p className="text-xs text-muted-foreground">
                  {analytics.read.toLocaleString()} messages read
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Response Rate</CardTitle>
                <Reply className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-600">{analytics.responseRate}%</div>
                <p className="text-xs text-muted-foreground">
                  Avg response time: {analytics.avgResponseTime}h
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Charts Row */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Daily Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Message Activity (Last 7 Days)</CardTitle>
                <CardDescription>Daily message sent, delivered, and read counts</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analytics.dailyStats.map((day, index) => (
                    <div key={day.date} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">
                          {format(parseISO(day.date), 'EEE, MMM dd')}
                        </span>
                        <span className="text-muted-foreground">
                          {day.sent} sent
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <Progress 
                            value={(day.sent / 750) * 100} 
                            className="h-2 bg-blue-100 [&>div]:bg-blue-500"
                          />
                          <p className="text-xs text-muted-foreground mt-1">{day.sent} sent</p>
                        </div>
                        <div>
                          <Progress 
                            value={(day.delivered / 750) * 100} 
                            className="h-2 bg-green-100 [&>div]:bg-green-500"
                          />
                          <p className="text-xs text-muted-foreground mt-1">{day.delivered} delivered</p>
                        </div>
                        <div>
                          <Progress 
                            value={(day.read / 750) * 100} 
                            className="h-2 bg-purple-100 [&>div]:bg-purple-500"
                          />
                          <p className="text-xs text-muted-foreground mt-1">{day.read} read</p>
                        </div>
                      </div>
                      {index < analytics.dailyStats.length - 1 && <Separator className="mt-2" />}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Template Usage */}
            <Card>
              <CardHeader>
                <CardTitle>Template Usage</CardTitle>
                <CardDescription>Most used templates and their success rates</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analytics.templatesUsage.slice(0, 5).map((template, index) => (
                    <div key={template.templateId} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-muted text-xs font-medium">
                            {index + 1}
                          </span>
                          <span className="font-medium text-sm">{template.templateName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">
                            {template.usageCount.toLocaleString()} uses
                          </span>
                          <Badge variant="outline" className="text-xs">
                            {template.successRate}% success
                          </Badge>
                        </div>
                      </div>
                      <Progress 
                        value={(template.usageCount / analytics.templatesUsage[0].usageCount) * 100}
                        className="h-2"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Conversation Stats */}
          <div className="grid gap-4 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Conversation Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full bg-green-500" />
                      <span className="text-sm">Active</span>
                    </div>
                    <span className="font-medium">{conversations.filter(c => c.status === 'ACTIVE').length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full bg-yellow-500" />
                      <span className="text-sm">Pending</span>
                    </div>
                    <span className="font-medium">{conversations.filter(c => c.status === 'PENDING').length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full bg-gray-400" />
                      <span className="text-sm">Resolved</span>
                    </div>
                    <span className="font-medium">{conversations.filter(c => c.status === 'RESOLVED').length}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Response Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Average Response Time</span>
                    <span className="font-medium">{analytics.avgResponseTime} hours</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Response Rate</span>
                    <span className="font-medium text-green-600">{analytics.responseRate}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Total Conversations</span>
                    <span className="font-medium">{analytics.conversationsCount.toLocaleString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Automation Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Active Automations</span>
                    <span className="font-medium">{automationRules.filter(r => r.isActive).length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Total Triggers</span>
                    <span className="font-medium">
                      {automationRules.reduce((sum, r) => sum + r.triggerCount, 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Paused Automations</span>
                    <span className="font-medium text-yellow-600">
                      {automationRules.filter(r => !r.isActive).length}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Export Options */}
          <Card>
            <CardHeader>
              <CardTitle>Export Reports</CardTitle>
              <CardDescription>Download detailed analytics reports</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  Export All Data
                </Button>
                <Button variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  Template Usage Report
                </Button>
                <Button variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  Conversation Report
                </Button>
                <Button variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  Automation Report
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default WhatsAppIntegration;
