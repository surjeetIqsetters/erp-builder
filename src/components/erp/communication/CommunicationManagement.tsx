'use client';

/**
 * ============================================
 * COMMUNICATION MANAGEMENT COMPONENT
 * ============================================
 * 
 * Purpose: Comprehensive UI for email and SMS management
 * 
 * Features:
 * - Email/SMS sending interface
 * - Template management
 * - Campaign management
 * - Delivery tracking
 * - Statistics dashboard
 * - Webhook configuration
 */

import React, { useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { 
  Mail, 
  MessageSquare, 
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
  Activity
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMarketingCampaigns } from '@/hooks/use-erp-api';
import { Skeleton } from '@/components/ui/skeleton';

// ============================================
// TYPES
// ============================================

interface EmailTemplate {
  id: string;
  name: string;
  code: string;
  subject: string;
  category: string;
  isActive: boolean;
}

interface SMSTemplate {
  id: string;
  name: string;
  code: string;
  type: 'TRANSACTIONAL' | 'PROMOTIONAL' | 'OTP' | 'ALERT';
  isActive: boolean;
}

interface EmailCampaign {
  id: string;
  name: string;
  subject: string;
  status: 'DRAFT' | 'SCHEDULED' | 'SENDING' | 'COMPLETED' | 'CANCELLED';
  totalRecipients: number;
  sentCount: number;
  deliveredCount: number;
  openedCount: number;
  clickedCount: number;
  sentAt?: string;
}

interface CommunicationStats {
  emails: {
    total: number;
    sent: number;
    delivered: number;
    opened: number;
    clicked: number;
    bounced: number;
    deliveryRate: number;
    openRate: number;
  };
  sms: {
    total: number;
    sent: number;
    delivered: number;
    failed: number;
    deliveryRate: number;
  };
}

// ============================================
// MOCK DATA
// ============================================

const mockEmailTemplates: EmailTemplate[] = [
  { id: 'ETPL001', name: 'Welcome Email', code: 'WELCOME', subject: 'Welcome to {{companyName}}', category: 'Onboarding', isActive: true },
  { id: 'ETPL002', name: 'Booking Confirmation', code: 'BOOKING_CONFIRM', subject: 'Your booking is confirmed - {{bookingNumber}}', category: 'Booking', isActive: true },
  { id: 'ETPL003', name: 'Payment Receipt', code: 'PAYMENT_RECEIPT', subject: 'Payment Receipt - {{receiptNumber}}', category: 'Payment', isActive: true },
  { id: 'ETPL004', name: 'Site Visit Reminder', code: 'SITE_VISIT_REMINDER', subject: 'Reminder: Site visit scheduled for {{date}}', category: 'Follow-up', isActive: true },
  { id: 'ETPL005', name: 'Agreement Document', code: 'AGREEMENT_DOC', subject: 'Your Agreement Document - {{agreementNumber}}', category: 'Legal', isActive: true },
];

const mockSMSTemplates: SMSTemplate[] = [
  { id: 'STPL001', name: 'OTP Verification', code: 'OTP', type: 'OTP', isActive: true },
  { id: 'STPL002', name: 'Booking Confirmation', code: 'BOOKING_SMS', type: 'TRANSACTIONAL', isActive: true },
  { id: 'STPL003', name: 'Payment Reminder', code: 'PAYMENT_REMINDER', type: 'TRANSACTIONAL', isActive: true },
  { id: 'STPL004', name: 'Site Visit Reminder', code: 'VISIT_REMINDER', type: 'TRANSACTIONAL', isActive: true },
  { id: 'STPL005', name: 'Promotional Offer', code: 'PROMO_OFFER', type: 'PROMOTIONAL', isActive: true },
];

const mockEmailCampaigns: EmailCampaign[] = [
  { id: 'ECMP001', name: 'New Year Offer 2024', subject: 'Exclusive New Year Offer!', status: 'COMPLETED', totalRecipients: 5000, sentCount: 4850, deliveredCount: 4700, openedCount: 1850, clickedCount: 450, sentAt: '2024-01-01T10:00:00' },
  { id: 'ECMP002', name: 'Project Launch Notification', subject: 'New Project Launch - {{projectName}}', status: 'COMPLETED', totalRecipients: 3200, sentCount: 3100, deliveredCount: 3000, openedCount: 1200, clickedCount: 320, sentAt: '2024-01-15T09:00:00' },
  { id: 'ECMP003', name: 'Quarterly Newsletter', subject: 'Q1 2024 Newsletter', status: 'SCHEDULED', totalRecipients: 8500, sentCount: 0, deliveredCount: 0, openedCount: 0, clickedCount: 0 },
];

const mockStats: CommunicationStats = {
  emails: {
    total: 25000,
    sent: 24500,
    delivered: 23800,
    opened: 9500,
    clicked: 2800,
    bounced: 700,
    deliveryRate: 97.1,
    openRate: 40.0,
  },
  sms: {
    total: 45000,
    sent: 44500,
    delivered: 43200,
    failed: 1300,
    deliveryRate: 97.1,
  },
};

// ============================================
// MAIN COMPONENT
// ============================================

export function CommunicationManagement() {
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stats, setStats] = useState<CommunicationStats>(mockStats);
  const [emailTemplates] = useState<EmailTemplate[]>(mockEmailTemplates);
  const [smsTemplates] = useState<SMSTemplate[]>(mockSMSTemplates);
  const [localCampaigns, setLocalCampaigns] = useState<EmailCampaign[]>([]);
  const [useRealData, setUseRealData] = useState(false);
  const { toast } = useToast();

  // Fetch campaigns from API
  const { data: campaignsData, isLoading } = useMarketingCampaigns({
    type: activeTab === 'campaigns' ? 'EMAIL' : undefined,
    limit: 50,
  });

  // Update campaigns when API loads
  useEffect(() => {
    if (campaignsData?.campaigns) {
      const mappedCampaigns: EmailCampaign[] = campaignsData.campaigns.map((c: any) => ({
        id: c.id,
        name: c.name,
        subject: c.subject,
        status: c.status,
        totalRecipients: c.totalRecipients || 0,
        sentCount: c.sentCount || 0,
        deliveredCount: c.deliveredCount || 0,
        openedCount: c.openCount || 0,
        clickedCount: c.clickCount || 0,
        sentAt: c.sentAt,
      }));
      setLocalCampaigns(mappedCampaigns);
      setUseRealData(true);
    }
  }, [campaignsData]);

  // Use real data or fallback to mock
  const campaigns = useRealData ? localCampaigns : mockEmailCampaigns;

  // ============================================
  // COMPUTED VALUES
  // ============================================

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter(campaign => {
      const matchesSearch = campaign.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           campaign.subject.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || campaign.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [campaigns, searchQuery, statusFilter]);

  // ============================================
  // HANDLERS
  // ============================================

  const handleRefreshStats = useCallback(async () => {
    toast({
      title: 'Statistics Refreshed',
      description: 'Communication statistics have been updated',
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
          <h2 className="text-2xl font-bold tracking-tight">Communication Center</h2>
          <p className="text-muted-foreground">Manage emails, SMS, templates, and campaigns</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleRefreshStats}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Campaign
          </Button>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="overview">
            <BarChart3 className="mr-2 h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="email">
            <Mail className="mr-2 h-4 w-4" />
            Email
          </TabsTrigger>
          <TabsTrigger value="sms">
            <MessageSquare className="mr-2 h-4 w-4" />
            SMS
          </TabsTrigger>
          <TabsTrigger value="templates">
            <FileText className="mr-2 h-4 w-4" />
            Templates
          </TabsTrigger>
          <TabsTrigger value="campaigns">
            <Users className="mr-2 h-4 w-4" />
            Campaigns
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings className="mr-2 h-4 w-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Emails Sent</CardTitle>
                <Mail className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.emails.sent.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">
                  <span className="text-green-600">{stats.emails.deliveryRate}%</span> delivery rate
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">SMS Sent</CardTitle>
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.sms.sent.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">
                  <span className="text-green-600">{stats.sms.deliveryRate}%</span> delivery rate
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Email Open Rate</CardTitle>
                <Eye className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.emails.openRate}%</div>
                <p className="text-xs text-muted-foreground">
                  {stats.emails.opened.toLocaleString()} emails opened
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Campaigns</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{campaigns.filter(c => c.status !== 'COMPLETED' && c.status !== 'CANCELLED').length}</div>
                <p className="text-xs text-muted-foreground">
                  {campaigns.filter(c => c.status === 'COMPLETED').length} completed
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Email & SMS Charts */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Email Performance</CardTitle>
                <CardDescription>Last 30 days email delivery metrics</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Delivered</span>
                    <span className="font-medium">{stats.emails.delivered.toLocaleString()}</span>
                  </div>
                  <Progress value={(stats.emails.delivered / stats.emails.sent) * 100} className="h-2" />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Opened</span>
                    <span className="font-medium">{stats.emails.opened.toLocaleString()}</span>
                  </div>
                  <Progress value={(stats.emails.opened / stats.emails.delivered) * 100} className="h-2" />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Clicked</span>
                    <span className="font-medium">{stats.emails.clicked.toLocaleString()}</span>
                  </div>
                  <Progress value={(stats.emails.clicked / stats.emails.opened) * 100} className="h-2" />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Bounced</span>
                    <span className="font-medium">{stats.emails.bounced.toLocaleString()}</span>
                  </div>
                  <Progress value={(stats.emails.bounced / stats.emails.sent) * 100} className="h-2 bg-red-100" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>SMS Performance</CardTitle>
                <CardDescription>Last 30 days SMS delivery metrics</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Sent</span>
                    <span className="font-medium">{stats.sms.sent.toLocaleString()}</span>
                  </div>
                  <Progress value={100} className="h-2" />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Delivered</span>
                    <span className="font-medium">{stats.sms.delivered.toLocaleString()}</span>
                  </div>
                  <Progress value={(stats.sms.delivered / stats.sms.sent) * 100} className="h-2" />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Failed</span>
                    <span className="font-medium">{stats.sms.failed.toLocaleString()}</span>
                  </div>
                  <Progress value={(stats.sms.failed / stats.sms.sent) * 100} className="h-2 bg-red-100" />
                </div>
                <Separator className="my-4" />
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <p className="text-2xl font-bold">{stats.sms.deliveryRate}%</p>
                    <p className="text-xs text-muted-foreground">Delivery Rate</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold">₹{(stats.sms.sent * 0.02).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Est. Cost</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Email Tab */}
        <TabsContent value="email" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Send Email Form */}
            <Card>
              <CardHeader>
                <CardTitle>Send Email</CardTitle>
                <CardDescription>Send a single email or use a template</CardDescription>
              </CardHeader>
              <CardContent>
                <form className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email-to">To</Label>
                    <Input id="email-to" type="email" placeholder="recipient@example.com" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email-template">Template</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a template" />
                      </SelectTrigger>
                      <SelectContent>
                        {emailTemplates.map(template => (
                          <SelectItem key={template.id} value={template.id}>
                            {template.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email-subject">Subject</Label>
                    <Input id="email-subject" placeholder="Email subject" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email-body">Message</Label>
                    <Textarea id="email-body" placeholder="Email content..." rows={6} />
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center space-x-2">
                      <Switch id="track-opens" />
                      <Label htmlFor="track-opens">Track Opens</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch id="track-clicks" defaultChecked />
                      <Label htmlFor="track-clicks">Track Clicks</Label>
                    </div>
                  </div>
                  <Button type="submit" className="w-full">
                    <Send className="mr-2 h-4 w-4" />
                    Send Email
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Recent Emails */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Emails</CardTitle>
                <CardDescription>Last 10 emails sent</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px]">
                  <div className="space-y-4">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} className="flex items-start gap-3 p-3 rounded-lg border">
                        <div className="rounded-full p-2 bg-blue-100">
                          <Mail className="h-4 w-4 text-blue-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">Booking Confirmation #{1000 + i}</p>
                          <p className="text-xs text-muted-foreground">customer{i}@example.com</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              {i % 2 === 0 ? 'Delivered' : 'Opened'}
                            </Badge>
                            <span className="text-xs text-muted-foreground">{i}h ago</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* SMS Tab */}
        <TabsContent value="sms" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Send SMS Form */}
            <Card>
              <CardHeader>
                <CardTitle>Send SMS</CardTitle>
                <CardDescription>Send SMS messages to customers</CardDescription>
              </CardHeader>
              <CardContent>
                <form className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="sms-to">Phone Number</Label>
                    <Input id="sms-to" placeholder="+91 9876543210" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sms-type">Type</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select SMS type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="TRANSACTIONAL">Transactional</SelectItem>
                        <SelectItem value="PROMOTIONAL">Promotional</SelectItem>
                        <SelectItem value="OTP">OTP</SelectItem>
                        <SelectItem value="ALERT">Alert</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sms-template">Template</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a template" />
                      </SelectTrigger>
                      <SelectContent>
                        {smsTemplates.map(template => (
                          <SelectItem key={template.id} value={template.id}>
                            {template.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sms-message">Message</Label>
                    <Textarea 
                      id="sms-message" 
                      placeholder="Your message..." 
                      rows={4} 
                      maxLength={160}
                      className="resize-none"
                    />
                    <p className="text-xs text-muted-foreground text-right">0/160 characters</p>
                  </div>
                  <Button type="submit" className="w-full">
                    <Send className="mr-2 h-4 w-4" />
                    Send SMS
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Recent SMS */}
            <Card>
              <CardHeader>
                <CardTitle>Recent SMS</CardTitle>
                <CardDescription>Last 10 SMS sent</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px]">
                  <div className="space-y-4">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} className="flex items-start gap-3 p-3 rounded-lg border">
                        <div className="rounded-full p-2 bg-green-100">
                          <MessageSquare className="h-4 w-4 text-green-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">+91 98765432{10 + i}</p>
                          <p className="text-xs text-muted-foreground truncate">OTP: 123456 is your verification code</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              {i % 3 === 0 ? 'Sent' : 'Delivered'}
                            </Badge>
                            <span className="text-xs text-muted-foreground">{i * 30}m ago</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates" className="space-y-4">
          <Tabs defaultValue="email-templates">
            <TabsList>
              <TabsTrigger value="email-templates">Email Templates</TabsTrigger>
              <TabsTrigger value="sms-templates">SMS Templates</TabsTrigger>
            </TabsList>

            <TabsContent value="email-templates" className="mt-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Email Templates</CardTitle>
                    <CardDescription>Manage your email templates</CardDescription>
                  </div>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="mr-2 h-4 w-4" />
                        New Template
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create Email Template</DialogTitle>
                        <DialogDescription>Create a new email template</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label>Template Name</Label>
                          <Input placeholder="e.g., Welcome Email" />
                        </div>
                        <div className="space-y-2">
                          <Label>Template Code</Label>
                          <Input placeholder="e.g., WELCOME" />
                        </div>
                        <div className="space-y-2">
                          <Label>Subject</Label>
                          <Input placeholder="Welcome to {{companyName}}" />
                        </div>
                        <div className="space-y-2">
                          <Label>Category</Label>
                          <Select>
                            <SelectTrigger>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Onboarding">Onboarding</SelectItem>
                              <SelectItem value="Booking">Booking</SelectItem>
                              <SelectItem value="Payment">Payment</SelectItem>
                              <SelectItem value="Follow-up">Follow-up</SelectItem>
                              <SelectItem value="Legal">Legal</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>Email Body</Label>
                          <Textarea placeholder="Email content with {{variables}}" rows={6} />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button>Create Template</Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Code</TableHead>
                        <TableHead>Subject</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {emailTemplates.map(template => (
                        <TableRow key={template.id}>
                          <TableCell className="font-medium">{template.name}</TableCell>
                          <TableCell><code className="text-xs bg-muted px-1 py-0.5 rounded">{template.code}</code></TableCell>
                          <TableCell className="max-w-xs truncate">{template.subject}</TableCell>
                          <TableCell><Badge variant="outline">{template.category}</Badge></TableCell>
                          <TableCell>
                            <Badge variant={template.isActive ? 'default' : 'secondary'}>
                              {template.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="sms-templates" className="mt-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>SMS Templates</CardTitle>
                    <CardDescription>Manage your SMS templates</CardDescription>
                  </div>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    New Template
                  </Button>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Code</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {smsTemplates.map(template => (
                        <TableRow key={template.id}>
                          <TableCell className="font-medium">{template.name}</TableCell>
                          <TableCell><code className="text-xs bg-muted px-1 py-0.5 rounded">{template.code}</code></TableCell>
                          <TableCell><Badge variant="outline">{template.type}</Badge></TableCell>
                          <TableCell>
                            <Badge variant={template.isActive ? 'default' : 'secondary'}>
                              {template.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* Campaigns Tab */}
        <TabsContent value="campaigns" className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search campaigns..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                <SelectItem value="SENDING">Sending</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Campaign
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredCampaigns.map(campaign => (
              <Card key={campaign.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{campaign.name}</CardTitle>
                    <Badge variant={
                      campaign.status === 'COMPLETED' ? 'default' :
                      campaign.status === 'SCHEDULED' ? 'secondary' :
                      campaign.status === 'SENDING' ? 'default' :
                      'outline'
                    }>
                      {campaign.status}
                    </Badge>
                  </div>
                  <CardDescription>{campaign.subject}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {campaign.status === 'COMPLETED' && (
                    <>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <p className="text-muted-foreground">Recipients</p>
                          <p className="font-medium">{campaign.totalRecipients.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Sent</p>
                          <p className="font-medium">{campaign.sentCount.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Delivered</p>
                          <p className="font-medium">{campaign.deliveredCount.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Opened</p>
                          <p className="font-medium">{campaign.openedCount.toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span>Delivery Rate</span>
                          <span className="font-medium">
                            {((campaign.deliveredCount / campaign.sentCount) * 100).toFixed(1)}%
                          </span>
                        </div>
                        <Progress value={(campaign.deliveredCount / campaign.sentCount) * 100} className="h-2" />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span>Open Rate</span>
                          <span className="font-medium">
                            {((campaign.openedCount / campaign.deliveredCount) * 100).toFixed(1)}%
                          </span>
                        </div>
                        <Progress value={(campaign.openedCount / campaign.deliveredCount) * 100} className="h-2" />
                      </div>
                    </>
                  )}
                  {campaign.status === 'SCHEDULED' && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      Scheduled for future
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Button variant="outline" className="flex-1">
                      <Eye className="mr-2 h-4 w-4" />
                      View
                    </Button>
                    {campaign.status === 'DRAFT' && (
                      <Button className="flex-1">
                        <Send className="mr-2 h-4 w-4" />
                        Send
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Email Provider Settings */}
            <Card>
              <CardHeader>
                <CardTitle>Email Provider</CardTitle>
                <CardDescription>Configure email provider settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Provider</Label>
                  <Select defaultValue="SENDGRID">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SENDGRID">SendGrid</SelectItem>
                      <SelectItem value="SES">AWS SES</SelectItem>
                      <SelectItem value="SMTP">SMTP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>From Email</Label>
                  <Input placeholder="noreply@realestate.com" />
                </div>
                <div className="space-y-2">
                  <Label>From Name</Label>
                  <Input placeholder="Real Estate ERP" />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch id="email-sandbox" />
                  <Label htmlFor="email-sandbox">Sandbox Mode</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch id="email-tracking" defaultChecked />
                  <Label htmlFor="email-tracking">Enable Tracking</Label>
                </div>
              </CardContent>
            </Card>

            {/* SMS Provider Settings */}
            <Card>
              <CardHeader>
                <CardTitle>SMS Provider</CardTitle>
                <CardDescription>Configure SMS provider settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Provider</Label>
                  <Select defaultValue="MSG91">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TWILIO">Twilio</SelectItem>
                      <SelectItem value="MSG91">MSG91</SelectItem>
                      <SelectItem value="GUPSHUP">Gupshup</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Sender ID</Label>
                  <Input placeholder="REERP" maxLength={6} />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch id="dlt-enabled" />
                  <Label htmlFor="dlt-enabled">DLT Enabled (India)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch id="sms-sandbox" />
                  <Label htmlFor="sms-sandbox">Sandbox Mode</Label>
                </div>
              </CardContent>
            </Card>

            {/* Webhook Settings */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Webhook Configuration</CardTitle>
                <CardDescription>Configure webhooks for delivery status updates</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Email Webhook URL</Label>
                    <div className="flex items-center gap-2">
                      <Input value="https://erp.example.com/api/webhooks/email" readOnly className="font-mono text-xs" />
                      <Button variant="outline" size="icon">📋</Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>SMS Webhook URL</Label>
                    <div className="flex items-center gap-2">
                      <Input value="https://erp.example.com/api/webhooks/sms" readOnly className="font-mono text-xs" />
                      <Button variant="outline" size="icon">📋</Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default CommunicationManagement;
