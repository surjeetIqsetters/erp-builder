'use client';

// ============================================
// LEAD MANAGEMENT MODULE
// Comprehensive lead lifecycle management
// ============================================

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Plus, Search, Filter, Users, Phone, Mail, MapPin, Calendar, 
  Building, DollarSign, Clock, CheckCircle, XCircle, AlertTriangle,
  Edit, Trash2, Eye, RefreshCw, ChevronRight, ArrowRight, User,
  Target, TrendingUp, Activity, PhoneCall, Video, MessageSquare,
  FileText, Send, MoreHorizontal, UserPlus, Building2, MessageCircle,
  Loader2
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { useLeads, useProjects, useCustomers, useSalesReport, useDashboardStats } from '@/hooks/use-erp-api';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

// Types
interface Lead {
  id: string;
  name: string;
  email?: string;
  phone: string;
  alternatePhone?: string;
  source: LeadSource;
  subSource?: string;
  campaign?: string;
  
  // Requirements
  interestedIn?: 'Purchase' | 'Investment' | 'Rental';
  propertyType?: string;
  budgetMin?: number;
  budgetMax?: number;
  preferredLocation?: string;
  preferredSize?: string;
  preferredProjects?: string[];
  
  // Status
  status: LeadStatus;
  stage: LeadStage;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  score: number;
  
  // Assignment
  assignedToId?: string;
  assignedTo?: { id: string; name: string; email: string };
  assignedById?: string;
  assignedAt?: Date;
  
  // Project Interest
  projectId?: string;
  project?: { id: string; name: string };
  propertyId?: string;
  
  // Channel Partner
  channelPartnerId?: string;
  channelPartner?: { id: string; name: string; code: string };
  
  // Attribution
  attribution?: LeadAttribution;
  
  // Notes & Tags
  notes?: string;
  tags?: string[];
  
  // Follow-up
  nextFollowUp?: Date;
  lastContactedAt?: Date;
  
  // Conversion
  convertedToCustomerId?: string;
  convertedAt?: Date;
  
  createdAt: Date;
  updatedAt: Date;
  
  // Related
  activities?: LeadActivity[];
  siteVisits?: SiteVisit[];
}

interface LeadAttribution {
  primarySource: string;
  secondarySources?: string[];
  firstTouch?: string;
  lastTouch?: string;
  campaign?: string;
  keyword?: string;
  landingPage?: string;
  referrer?: string;
}

interface LeadActivity {
  id: string;
  leadId: string;
  type: 'CALL' | 'EMAIL' | 'SMS' | 'WHATSAPP' | 'MEETING' | 'SITE_VISIT' | 'NOTE';
  subject: string;
  description?: string;
  outcome?: string;
  nextAction?: string;
  nextActionDate?: Date;
  performedById?: string;
  duration?: number;
  createdAt: Date;
}

interface SiteVisit {
  id: string;
  leadId: string;
  projectId: string;
  project?: { name: string };
  scheduledDate: Date;
  actualDate?: Date;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  accompanyingPersonId?: string;
  salesPersonId?: string;
  feedback?: string;
  interested?: boolean;
  interestLevel?: 'HIGH' | 'MEDIUM' | 'LOW';
  pickupRequired: boolean;
  pickupLocation?: string;
  createdAt: Date;
  updatedAt: Date;
}

type LeadSource = 
  | 'WEBSITE' 
  | 'WALK_IN' 
  | 'CHANNEL_PARTNER' 
  | 'REFERRAL' 
  | 'EVENT' 
  | 'COLD_CALL' 
  | 'SOCIAL_MEDIA'
  | 'PROPERTY_PORTAL'
  | 'NEWSPAPER'
  | 'HOARDING'
  | 'SMS_CAMPAIGN'
  | 'EMAIL_CAMPAIGN'
  | 'OTHER';

type LeadStatus = 
  | 'NEW' 
  | 'CONTACTED' 
  | 'INTERESTED' 
  | 'SITE_VISIT' 
  | 'NEGOTIATION' 
  | 'BOOKED' 
  | 'LOST' 
  | 'JUNK';

type LeadStage = 
  | 'PROSPECT' 
  | 'QUALIFIED' 
  | 'HOT' 
  | 'WARM' 
  | 'COLD';

// Lead Distribution Methods
type DistributionMethod = 
  | 'ROUND_ROBIN' 
  | 'PERFORMANCE_BASED' 
  | 'GEOGRAPHY_BASED' 
  | 'MANUAL';

// Constants
const LEAD_SOURCES: { value: LeadSource; label: string }[] = [
  { value: 'WEBSITE', label: 'Website' },
  { value: 'WALK_IN', label: 'Walk-in' },
  { value: 'CHANNEL_PARTNER', label: 'Channel Partner' },
  { value: 'REFERRAL', label: 'Referral' },
  { value: 'EVENT', label: 'Event/Exhibition' },
  { value: 'COLD_CALL', label: 'Cold Call' },
  { value: 'SOCIAL_MEDIA', label: 'Social Media' },
  { value: 'PROPERTY_PORTAL', label: 'Property Portal' },
  { value: 'NEWSPAPER', label: 'Newspaper Ad' },
  { value: 'HOARDING', label: 'Hoarding/Banner' },
  { value: 'SMS_CAMPAIGN', label: 'SMS Campaign' },
  { value: 'EMAIL_CAMPAIGN', label: 'Email Campaign' },
  { value: 'OTHER', label: 'Other' },
];

const LEAD_STATUSES: { value: LeadStatus; label: string; color: string }[] = [
  { value: 'NEW', label: 'New', color: 'bg-blue-500' },
  { value: 'CONTACTED', label: 'Contacted', color: 'bg-yellow-500' },
  { value: 'INTERESTED', label: 'Interested', color: 'bg-green-500' },
  { value: 'SITE_VISIT', label: 'Site Visit', color: 'bg-purple-500' },
  { value: 'NEGOTIATION', label: 'Negotiation', color: 'bg-orange-500' },
  { value: 'BOOKED', label: 'Booked', color: 'bg-emerald-500' },
  { value: 'LOST', label: 'Lost', color: 'bg-red-500' },
  { value: 'JUNK', label: 'Junk', color: 'bg-gray-500' },
];

const LEAD_STAGES: { value: LeadStage; label: string; description: string }[] = [
  { value: 'PROSPECT', label: 'Prospect', description: 'Initial inquiry, not yet qualified' },
  { value: 'QUALIFIED', label: 'Qualified', description: 'Meets basic criteria, valid contact' },
  { value: 'HOT', label: 'Hot', description: 'High interest, ready to buy' },
  { value: 'WARM', label: 'Warm', description: 'Moderate interest, needs nurturing' },
  { value: 'COLD', label: 'Cold', description: 'Low interest, long-term follow-up' },
];

const PROPERTY_TYPES = [
  '1BHK', '2BHK', '3BHK', '4BHK', '5BHK+',
  'Studio Apartment', 'Penthouse', 'Villa', 
  'Row House', 'Plot', 'Shop', 'Office', 'Showroom'
];

// Helper functions
const formatCurrency = (amount: number | undefined) => {
  if (!amount) return '-';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (date: Date | string | undefined) => {
  if (!date) return '-';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

const formatDateTime = (date: Date | string | undefined) => {
  if (!date) return '-';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

const getScoreColor = (score: number) => {
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-blue-600';
  if (score >= 40) return 'text-yellow-600';
  if (score >= 20) return 'text-orange-600';
  return 'text-red-600';
};

const getScoreLabel = (score: number) => {
  if (score >= 80) return 'Hot';
  if (score >= 60) return 'Warm';
  if (score >= 40) return 'Moderate';
  if (score >= 20) return 'Cool';
  return 'Cold';
};

// Get relative time string
const getRelativeTime = (date: Date | string): string => {
  const now = new Date();
  const past = new Date(date);
  const diffMs = now.getTime() - past.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  const diffWeeks = Math.floor(diffDays / 7);
  const diffMonths = Math.floor(diffDays / 30);

  if (diffSecs < 60) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  if (diffWeeks < 4) return `${diffWeeks} week${diffWeeks > 1 ? 's' : ''} ago`;
  if (diffMonths < 12) return `${diffMonths} month${diffMonths > 1 ? 's' : ''} ago`;
  return formatDate(date);
};

// Activity type configuration
const ACTIVITY_TYPES = {
  CALL: { icon: PhoneCall, color: 'bg-blue-100 text-blue-600 border-blue-200', label: 'Phone Call' },
  EMAIL: { icon: Mail, color: 'bg-green-100 text-green-600 border-green-200', label: 'Email' },
  SMS: { icon: MessageSquare, color: 'bg-yellow-100 text-yellow-600 border-yellow-200', label: 'SMS' },
  WHATSAPP: { icon: MessageCircle, color: 'bg-green-100 text-green-600 border-green-200', label: 'WhatsApp' },
  MEETING: { icon: Users, color: 'bg-purple-100 text-purple-600 border-purple-200', label: 'Meeting' },
  SITE_VISIT: { icon: MapPin, color: 'bg-orange-100 text-orange-600 border-orange-200', label: 'Site Visit' },
  NOTE: { icon: FileText, color: 'bg-gray-100 text-gray-600 border-gray-200', label: 'Note' },
};

// Outcome badge configuration
const OUTCOME_COLORS: Record<string, string> = {
  INTERESTED: 'bg-green-100 text-green-700 border-green-200',
  NOT_INTERESTED: 'bg-red-100 text-red-700 border-red-200',
  FOLLOW_UP: 'bg-blue-100 text-blue-700 border-blue-200',
  SITE_VISIT_SCHEDULED: 'bg-purple-100 text-purple-700 border-purple-200',
  BOOKED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  NO_RESPONSE: 'bg-gray-100 text-gray-700 border-gray-200',
};

// Main Component
export function LeadManagement() {
  // State
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [activeView, setActiveView] = useState<'list' | 'kanban' | 'detail'>('list');
  const [useRealData, setUseRealData] = useState(false);
  const { toast } = useToast();
  
  // Filters
  const [filters, setFilters] = useState({
    status: 'all',
    stage: 'all',
    source: 'all',
    priority: 'all',
    assignedTo: 'all',
    dateRange: 'all',
    search: '',
  });
  
  // Dialogs
  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [editLeadOpen, setEditLeadOpen] = useState(false);
  const [siteVisitOpen, setSiteVisitOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [distributeOpen, setDistributeOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  
  // New lead form
  const [newLead, setNewLead] = useState<Partial<Lead>>({
    source: 'WEBSITE',
    status: 'NEW',
    stage: 'PROSPECT',
    priority: 'MEDIUM',
    score: 0,
  });
  
  // Activity form
  const [newActivity, setNewActivity] = useState({
    type: 'CALL' as const,
    subject: '',
    description: '',
    outcome: '',
    nextAction: '',
    nextActionDate: '',
  });
  
  // Site visit form
  const [newSiteVisit, setNewSiteVisit] = useState({
    projectId: '',
    scheduledDate: '',
    scheduledTime: '',
    pickupRequired: false,
    pickupLocation: '',
  });
  
  // Timeline state
  const [timelineActivities, setTimelineActivities] = useState<(LeadActivity & { performedBy?: { id: string; name: string; email: string } | null })[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [quickActivityForm, setQuickActivityForm] = useState({
    type: 'CALL' as LeadActivity['type'],
    subject: '',
    description: '',
    outcome: '',
    nextAction: '',
    nextActionDate: '',
  });
  const [submittingActivity, setSubmittingActivity] = useState(false);

  // Fetch real data from API hooks
  const { data: leadsData, isLoading: leadsLoading, refetch: refetchLeads } = useLeads({
    status: filters.status !== 'all' ? filters.status : undefined,
    priority: filters.priority !== 'all' ? filters.priority : undefined,
    limit: 100,
  });
  const { data: projectsData } = useProjects();
  const { data: dashboardStats } = useDashboardStats();

  const loading = leadsLoading;

  // Update leads when API data loads
  useEffect(() => {
    if (leadsData?.leads) {
      setLeads(leadsData.leads as unknown as Lead[]);
      setUseRealData(true);
    }
  }, [leadsData]);

  // Fetch timeline activities
  const fetchTimelineActivities = useCallback(async (leadId: string) => {
    setTimelineLoading(true);
    try {
      const response = await fetch(`/api/leads/${leadId}/activities`);
      const data = await response.json();
      if (data.success) {
        setTimelineActivities(data.data);
      }
    } catch (error) {
      console.error('Error fetching timeline activities:', error);
    } finally {
      setTimelineLoading(false);
    }
  }, []);

  // Submit quick activity
  const submitQuickActivity = async () => {
    if (!selectedLead || !quickActivityForm.subject.trim()) return;
    
    setSubmittingActivity(true);
    try {
      const response = await fetch(`/api/leads/${selectedLead.id}/activities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: quickActivityForm.type,
          subject: quickActivityForm.subject,
          description: quickActivityForm.description || null,
          outcome: quickActivityForm.outcome || null,
          nextAction: quickActivityForm.nextAction || null,
          nextActionDate: quickActivityForm.nextActionDate ? new Date(quickActivityForm.nextActionDate) : null,
        }),
      });
      const data = await response.json();
      if (data.success) {
        // Refresh timeline
        fetchTimelineActivities(selectedLead.id);
        // Reset form
        setQuickActivityForm({
          type: 'CALL',
          subject: '',
          description: '',
          outcome: '',
          nextAction: '',
          nextActionDate: '',
        });
      }
    } catch (error) {
      console.error('Error submitting activity:', error);
    } finally {
      setSubmittingActivity(false);
    }
  };

  // Fetch timeline when selectedLead changes
  useEffect(() => {
    if (selectedLead?.id) {
      fetchTimelineActivities(selectedLead.id);
    }
  }, [selectedLead?.id, fetchTimelineActivities]);

  // Use refetchLeads from hook, fallback to direct fetch
  const fetchLeads = useCallback(async () => {
    if (useRealData) {
      refetchLeads();
    } else {
      try {
        const params = new URLSearchParams();
        if (filters.status !== 'all') params.append('status', filters.status);
        if (filters.stage !== 'all') params.append('stage', filters.stage);
        if (filters.source !== 'all') params.append('source', filters.source);
        if (filters.priority !== 'all') params.append('priority', filters.priority);
        
        const response = await fetch(`/api/erp?module=leads&${params.toString()}`);
        const data = await response.json();
        if (data.success) {
          setLeads(data.data);
        }
      } catch (error) {
        console.error('Error fetching leads:', error);
      }
    }
  }, [useRealData, refetchLeads, filters]);

  // Create lead
  const createLead = async () => {
    try {
      const response = await fetch('/api/erp?module=leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newLead,
          name: newLead.name,
          phone: newLead.phone,
        }),
      });
      const data = await response.json();
      if (data.success) {
        fetchLeads();
        setAddLeadOpen(false);
        setNewLead({
          source: 'WEBSITE',
          status: 'NEW',
          stage: 'PROSPECT',
          priority: 'MEDIUM',
          score: 0,
        });
      }
    } catch (error) {
      console.error('Error creating lead:', error);
    }
  };

  // Update lead
  const updateLead = async (id: string, updates: Partial<Lead>) => {
    try {
      const response = await fetch(`/api/erp?module=leads&id=${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const data = await response.json();
      if (data.success) {
        fetchLeads();
        if (selectedLead?.id === id) {
          setSelectedLead({ ...selectedLead, ...updates });
        }
      }
    } catch (error) {
      console.error('Error updating lead:', error);
    }
  };

  // Delete lead
  const deleteLead = async (id: string) => {
    if (!confirm('Are you sure you want to delete this lead?')) return;
    try {
      const response = await fetch(`/api/erp?module=leads&id=${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (data.success) {
        fetchLeads();
      }
    } catch (error) {
      console.error('Error deleting lead:', error);
    }
  };

  // Add activity
  const addActivity = async () => {
    if (!selectedLead) return;
    try {
      const response = await fetch('/api/erp?module=activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: selectedLead.id,
          ...newActivity,
          nextActionDate: newActivity.nextActionDate ? new Date(newActivity.nextActionDate) : undefined,
        }),
      });
      const data = await response.json();
      if (data.success) {
        setActivityOpen(false);
        setNewActivity({
          type: 'CALL',
          subject: '',
          description: '',
          outcome: '',
          nextAction: '',
          nextActionDate: '',
        });
        fetchLeads();
      }
    } catch (error) {
      console.error('Error adding activity:', error);
    }
  };

  // Filter leads
  const filteredLeads = leads.filter(lead => {
    if (filters.search) {
      const search = filters.search.toLowerCase();
      if (!lead.name.toLowerCase().includes(search) &&
          !lead.phone.includes(search) &&
          !lead.email?.toLowerCase().includes(search)) {
        return false;
      }
    }
    return true;
  });

  // Group leads by status for kanban
  const leadsByStatus = LEAD_STATUSES.reduce((acc, status) => {
    acc[status.value] = filteredLeads.filter(l => l.status === status.value);
    return acc;
  }, {} as Record<LeadStatus, Lead[]>);

  // Statistics
  const stats = {
    total: leads.length,
    new: leads.filter(l => l.status === 'NEW').length,
    hot: leads.filter(l => l.stage === 'HOT').length,
    siteVisitScheduled: leads.filter(l => l.status === 'SITE_VISIT').length,
    converted: leads.filter(l => l.status === 'BOOKED').length,
    lost: leads.filter(l => l.status === 'LOST').length,
  };

  // Loading skeleton
  if (loading && !useRealData) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Stats with API Data */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {useRealData && dashboardStats && (
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-blue-100">Total Leads</p>
                  <p className="text-2xl font-bold">{dashboardStats.leads?.total || stats.total}</p>
                </div>
                <Target className="h-8 w-8 text-blue-200" />
              </div>
            </CardContent>
          </Card>
        )}
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Leads</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">New</p>
                <p className="text-2xl font-bold text-blue-600">{stats.new}</p>
              </div>
              <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-blue-600 font-bold text-sm">N</span>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Hot Leads</p>
                <p className="text-2xl font-bold text-red-600">{stats.hot}</p>
              </div>
              <Target className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Site Visits</p>
                <p className="text-2xl font-bold text-purple-600">{stats.siteVisitScheduled}</p>
              </div>
              <Calendar className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Converted</p>
                <p className="text-2xl font-bold text-green-600">{stats.converted}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Lost</p>
                <p className="text-2xl font-bold text-gray-600">{stats.lost}</p>
              </div>
              <XCircle className="h-8 w-8 text-gray-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between">
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, phone, email..."
              className="pl-10 w-64"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
          <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {LEAD_STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filters.stage} onValueChange={(v) => setFilters({ ...filters, stage: v })}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Stages</SelectItem>
              {LEAD_STAGES.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filters.source} onValueChange={(v) => setFilters({ ...filters, source: v })}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Source" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sources</SelectItem>
              {LEAD_SOURCES.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filters.priority} onValueChange={(v) => setFilters({ ...filters, priority: v })}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              <SelectItem value="HIGH">High</SelectItem>
              <SelectItem value="MEDIUM">Medium</SelectItem>
              <SelectItem value="LOW">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <div className="flex border rounded-lg">
            <Button
              variant={activeView === 'list' ? 'default' : 'ghost'}
              size="sm"
              className="rounded-r-none"
              onClick={() => setActiveView('list')}
            >
              List
            </Button>
            <Button
              variant={activeView === 'kanban' ? 'default' : 'ghost'}
              size="sm"
              className="rounded-l-none rounded-r-none"
              onClick={() => setActiveView('kanban')}
            >
              Kanban
            </Button>
          </div>
          <Dialog open={addLeadOpen} onOpenChange={setAddLeadOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Lead
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Lead</DialogTitle>
                <DialogDescription>Capture all lead details for better conversion tracking</DialogDescription>
              </DialogHeader>
              
              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="basic">Basic Info</TabsTrigger>
                  <TabsTrigger value="requirements">Requirements</TabsTrigger>
                  <TabsTrigger value="attribution">Attribution</TabsTrigger>
                  <TabsTrigger value="assignment">Assignment</TabsTrigger>
                </TabsList>
                
                <TabsContent value="basic" className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name *</Label>
                      <Input
                        id="name"
                        value={newLead.name || ''}
                        onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                        placeholder="Enter full name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        value={newLead.phone || ''}
                        onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                        placeholder="+91-XXXXXXXXXX"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={newLead.email || ''}
                        onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                        placeholder="email@example.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="altPhone">Alternate Phone</Label>
                      <Input
                        id="altPhone"
                        value={newLead.alternatePhone || ''}
                        onChange={(e) => setNewLead({ ...newLead, alternatePhone: e.target.value })}
                        placeholder="+91-XXXXXXXXXX"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Source *</Label>
                      <Select
                        value={newLead.source}
                        onValueChange={(v) => setNewLead({ ...newLead, source: v as LeadSource })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {LEAD_SOURCES.map((s) => (
                            <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Campaign</Label>
                      <Input
                        value={newLead.campaign || ''}
                        onChange={(e) => setNewLead({ ...newLead, campaign: e.target.value })}
                        placeholder="e.g., Summer_Sale_2024"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Notes</Label>
                    <Textarea
                      value={newLead.notes || ''}
                      onChange={(e) => setNewLead({ ...newLead, notes: e.target.value })}
                      placeholder="Additional notes about the lead..."
                      rows={3}
                    />
                  </div>
                </TabsContent>
                
                <TabsContent value="requirements" className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Interest Type</Label>
                      <Select
                        value={newLead.interestedIn}
                        onValueChange={(v) => setNewLead({ ...newLead, interestedIn: v as 'Purchase' | 'Investment' | 'Rental' })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Purchase">Purchase</SelectItem>
                          <SelectItem value="Investment">Investment</SelectItem>
                          <SelectItem value="Rental">Rental</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Property Type</Label>
                      <Select
                        value={newLead.propertyType}
                        onValueChange={(v) => setNewLead({ ...newLead, propertyType: v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          {PROPERTY_TYPES.map((t) => (
                            <SelectItem key={t} value={t}>{t}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Budget Min</Label>
                      <Input
                        type="number"
                        value={newLead.budgetMin || ''}
                        onChange={(e) => setNewLead({ ...newLead, budgetMin: parseFloat(e.target.value) })}
                        placeholder="Min budget in ₹"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Budget Max</Label>
                      <Input
                        type="number"
                        value={newLead.budgetMax || ''}
                        onChange={(e) => setNewLead({ ...newLead, budgetMax: parseFloat(e.target.value) })}
                        placeholder="Max budget in ₹"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Preferred Location</Label>
                      <Input
                        value={newLead.preferredLocation || ''}
                        onChange={(e) => setNewLead({ ...newLead, preferredLocation: e.target.value })}
                        placeholder="e.g., Whitefield, Bangalore"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Preferred Size</Label>
                      <Input
                        value={newLead.preferredSize || ''}
                        onChange={(e) => setNewLead({ ...newLead, preferredSize: e.target.value })}
                        placeholder="e.g., 1000-1500 sq.ft"
                      />
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="attribution" className="space-y-4 mt-4">
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      Attribution data helps track lead source performance and commission calculations.
                    </AlertDescription>
                  </Alert>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Channel Partner</Label>
                      <Select
                        value={newLead.channelPartnerId}
                        onValueChange={(v) => setNewLead({ ...newLead, channelPartnerId: v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select partner" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          {/* Channel partners would be loaded from API */}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Referrer</Label>
                      <Input
                        placeholder="Referrer name or code"
                      />
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="assignment" className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Assign To</Label>
                      <Select
                        value={newLead.assignedToId}
                        onValueChange={(v) => setNewLead({ ...newLead, assignedToId: v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select sales person" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="auto">Auto Assign</SelectItem>
                          {/* Sales team would be loaded from API */}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Priority</Label>
                      <Select
                        value={newLead.priority}
                        onValueChange={(v) => setNewLead({ ...newLead, priority: v as 'HIGH' | 'MEDIUM' | 'LOW' })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="HIGH">High</SelectItem>
                          <SelectItem value="MEDIUM">Medium</SelectItem>
                          <SelectItem value="LOW">Low</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Initial Stage</Label>
                      <Select
                        value={newLead.stage}
                        onValueChange={(v) => setNewLead({ ...newLead, stage: v as LeadStage })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {LEAD_STAGES.map((s) => (
                            <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Lead Score</Label>
                      <div className="pt-2">
                        <Slider
                          value={[newLead.score || 0]}
                          onValueChange={(v) => setNewLead({ ...newLead, score: v[0] })}
                          max={100}
                          step={5}
                        />
                        <div className="flex justify-between text-xs text-muted-foreground mt-1">
                          <span>Cold</span>
                          <span className={getScoreColor(newLead.score || 0)}>
                            {newLead.score} - {getScoreLabel(newLead.score || 0)}
                          </span>
                          <span>Hot</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
              
              <DialogFooter className="mt-4">
                <Button variant="outline" onClick={() => setAddLeadOpen(false)}>Cancel</Button>
                <Button onClick={createLead} disabled={!newLead.name || !newLead.phone}>
                  Create Lead
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* List View */}
      {activeView === 'list' && (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox />
                    </TableHead>
                    <TableHead>Lead</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Requirements</TableHead>
                    <TableHead>Budget</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <TableHead>Next Follow-up</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={12} className="text-center py-8">
                        Loading leads...
                      </TableCell>
                    </TableRow>
                  ) : filteredLeads.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={12} className="text-center py-8 text-muted-foreground">
                        No leads found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredLeads.map((lead) => (
                      <TableRow key={lead.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                        <TableCell>
                          <Checkbox />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-10 w-10">
                              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                                {lead.name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{lead.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {lead.channelPartner && (
                                  <span className="text-blue-600">CP: {lead.channelPartner.name}</span>
                                )}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <p className="font-medium">{lead.phone}</p>
                            {lead.email && <p className="text-muted-foreground">{lead.email}</p>}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <p className="font-medium">{LEAD_SOURCES.find(s => s.value === lead.source)?.label}</p>
                            {lead.campaign && <p className="text-xs text-muted-foreground">{lead.campaign}</p>}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {lead.propertyType && <p className="font-medium">{lead.propertyType}</p>}
                            {lead.interestedIn && <p className="text-xs text-muted-foreground">{lead.interestedIn}</p>}
                          </div>
                        </TableCell>
                        <TableCell>
                          {lead.budgetMin || lead.budgetMax ? (
                            <span className="text-sm">
                              {formatCurrency(lead.budgetMin)} - {formatCurrency(lead.budgetMax)}
                            </span>
                          ) : '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className={`text-lg font-bold ${getScoreColor(lead.score)}`}>
                              {lead.score}
                            </div>
                            <Badge variant="outline" className={getScoreColor(lead.score)}>
                              {getScoreLabel(lead.score)}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={LEAD_STATUSES.find(s => s.value === lead.status)?.color}>
                            {LEAD_STATUSES.find(s => s.value === lead.status)?.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{lead.stage}</Badge>
                        </TableCell>
                        <TableCell>
                          {lead.assignedTo ? (
                            <div className="flex items-center gap-2">
                              <Avatar className="h-6 w-6">
                                <AvatarFallback className="text-xs">{lead.assignedTo.name.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <span className="text-sm">{lead.assignedTo.name}</span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-sm">Unassigned</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {lead.nextFollowUp ? (
                            <div className="text-sm">
                              <p>{formatDate(lead.nextFollowUp)}</p>
                            </div>
                          ) : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => { setSelectedLead(lead); setActiveView('detail'); }}>
                                <Eye className="h-4 w-4 mr-2" /> View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => { setSelectedLead(lead); setEditLeadOpen(true); }}>
                                <Edit className="h-4 w-4 mr-2" /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => { setSelectedLead(lead); setActivityOpen(true); }}>
                                <Activity className="h-4 w-4 mr-2" /> Log Activity
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => { setSelectedLead(lead); setSiteVisitOpen(true); }}>
                                <Calendar className="h-4 w-4 mr-2" /> Schedule Visit
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => { setSelectedLead(lead); setTransferOpen(true); }}>
                                <UserPlus className="h-4 w-4 mr-2" /> Transfer Lead
                              </DropdownMenuItem>
                              <DropdownMenuItem className="text-red-600" onClick={() => deleteLead(lead.id)}>
                                <Trash2 className="h-4 w-4 mr-2" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Kanban View */}
      {activeView === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 overflow-x-auto">
          {LEAD_STATUSES.slice(0, 4).map((status) => (
            <div key={status.value} className="min-w-[280px]">
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-3 h-3 rounded-full ${status.color}`} />
                <h3 className="font-semibold">{status.label}</h3>
                <Badge variant="secondary" className="ml-auto">
                  {leadsByStatus[status.value]?.length || 0}
                </Badge>
              </div>
              <ScrollArea className="h-[calc(100vh-400px)]">
                <div className="space-y-3 pr-4">
                  {leadsByStatus[status.value]?.map((lead) => (
                    <Card
                      key={lead.id}
                      className="cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => { setSelectedLead(lead); setActiveView('detail'); }}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="text-xs">{lead.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-sm">{lead.name}</p>
                              <p className="text-xs text-muted-foreground">{lead.phone}</p>
                            </div>
                          </div>
                          <div className={`text-sm font-bold ${getScoreColor(lead.score)}`}>
                            {lead.score}
                          </div>
                        </div>
                        <div className="space-y-1 text-xs">
                          {lead.propertyType && (
                            <p className="text-muted-foreground">Type: {lead.propertyType}</p>
                          )}
                          {lead.assignedTo && (
                            <p className="text-muted-foreground">Assigned: {lead.assignedTo.name}</p>
                          )}
                          {lead.nextFollowUp && (
                            <p className="flex items-center gap-1 text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {formatDate(lead.nextFollowUp)}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-1 mt-2">
                          {lead.priority === 'HIGH' && (
                            <Badge variant="destructive" className="text-xs">High</Badge>
                          )}
                          <Badge variant="outline" className="text-xs">{lead.stage}</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            </div>
          ))}
        </div>
      )}

      {/* Detail View */}
      {activeView === 'detail' && selectedLead && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => setActiveView('list')}>
              <ChevronRight className="h-4 w-4 mr-2 rotate-180" />
              Back to List
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setActivityOpen(true)}>
                <Activity className="h-4 w-4 mr-2" /> Log Activity
              </Button>
              <Button variant="outline" onClick={() => setSiteVisitOpen(true)}>
                <Calendar className="h-4 w-4 mr-2" /> Schedule Visit
              </Button>
              <Button onClick={() => updateLead(selectedLead.id, { status: 'BOOKED' })}>
                <CheckCircle className="h-4 w-4 mr-2" /> Convert to Booking
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Lead Info */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Avatar className="h-16 w-16">
                      <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                        {selectedLead.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-xl">{selectedLead.name}</CardTitle>
                      <CardDescription className="flex items-center gap-4 mt-1">
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {selectedLead.phone}
                        </span>
                        {selectedLead.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" /> {selectedLead.email}
                          </span>
                        )}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Badge className={LEAD_STATUSES.find(s => s.value === selectedLead.status)?.color}>
                      {selectedLead.status}
                    </Badge>
                    <Badge variant="outline">{selectedLead.stage}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="overview">
                  <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="activities">Activities</TabsTrigger>
                    <TabsTrigger value="visits">Site Visits</TabsTrigger>
                    <TabsTrigger value="timeline">Timeline</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="overview" className="space-y-6 mt-4">
                    {/* Lead Score */}
                    <div className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold">Lead Score</h4>
                        <span className={`text-2xl font-bold ${getScoreColor(selectedLead.score)}`}>
                          {selectedLead.score} - {getScoreLabel(selectedLead.score)}
                        </span>
                      </div>
                      <Progress value={selectedLead.score} className="h-3" />
                    </div>
                    
                    {/* Requirements */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 border rounded-lg space-y-3">
                        <h4 className="font-semibold">Requirements</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Interest Type</span>
                            <span>{selectedLead.interestedIn || '-'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Property Type</span>
                            <span>{selectedLead.propertyType || '-'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Budget</span>
                            <span>
                              {selectedLead.budgetMin || selectedLead.budgetMax ? (
                                `${formatCurrency(selectedLead.budgetMin)} - ${formatCurrency(selectedLead.budgetMax)}`
                              ) : '-'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Location</span>
                            <span>{selectedLead.preferredLocation || '-'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Size</span>
                            <span>{selectedLead.preferredSize || '-'}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="p-4 border rounded-lg space-y-3">
                        <h4 className="font-semibold">Attribution</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Source</span>
                            <span>{LEAD_SOURCES.find(s => s.value === selectedLead.source)?.label}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Campaign</span>
                            <span>{selectedLead.campaign || '-'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Channel Partner</span>
                            <span>{selectedLead.channelPartner?.name || '-'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Assigned To</span>
                            <span>{selectedLead.assignedTo?.name || 'Unassigned'}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Notes */}
                    {selectedLead.notes && (
                      <div className="p-4 border rounded-lg">
                        <h4 className="font-semibold mb-2">Notes</h4>
                        <p className="text-sm text-muted-foreground">{selectedLead.notes}</p>
                      </div>
                    )}
                  </TabsContent>
                  
                  <TabsContent value="activities" className="mt-4">
                    <div className="space-y-3">
                      {selectedLead.activities?.map((activity) => (
                        <div key={activity.id} className="flex gap-4 p-4 border rounded-lg">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            activity.type === 'CALL' ? 'bg-blue-100 text-blue-600' :
                            activity.type === 'EMAIL' ? 'bg-green-100 text-green-600' :
                            activity.type === 'MEETING' ? 'bg-purple-100 text-purple-600' :
                            'bg-gray-100 text-gray-600'
                          }`}>
                            {activity.type === 'CALL' ? <PhoneCall className="h-5 w-5" /> :
                             activity.type === 'EMAIL' ? <Mail className="h-5 w-5" /> :
                             activity.type === 'MEETING' ? <Users className="h-5 w-5" /> :
                             <MessageSquare className="h-5 w-5" />}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <p className="font-medium">{activity.subject}</p>
                              <span className="text-xs text-muted-foreground">
                                {formatDateTime(activity.createdAt)}
                              </span>
                            </div>
                            {activity.description && (
                              <p className="text-sm text-muted-foreground mt-1">{activity.description}</p>
                            )}
                            {activity.outcome && (
                              <p className="text-sm mt-1"><strong>Outcome:</strong> {activity.outcome}</p>
                            )}
                          </div>
                        </div>
                      ))}
                      {!selectedLead.activities?.length && (
                        <div className="text-center py-8 text-muted-foreground">
                          No activities recorded
                        </div>
                      )}
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="visits" className="mt-4">
                    <div className="space-y-3">
                      {selectedLead.siteVisits?.map((visit) => (
                        <div key={visit.id} className="p-4 border rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <p className="font-medium">{visit.project?.name}</p>
                            <Badge className={visit.status === 'COMPLETED' ? 'bg-green-500' : visit.status === 'CANCELLED' ? 'bg-red-500' : 'bg-blue-500'}>
                              {visit.status}
                            </Badge>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            <p>Scheduled: {formatDateTime(visit.scheduledDate)}</p>
                            {visit.feedback && <p className="mt-2">Feedback: {visit.feedback}</p>}
                          </div>
                        </div>
                      ))}
                      {!selectedLead.siteVisits?.length && (
                        <div className="text-center py-8 text-muted-foreground">
                          No site visits scheduled
                        </div>
                      )}
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="timeline" className="mt-4">
                    <div className="space-y-6">
                      {/* Quick Add Activity Form */}
                      <Card className="border-dashed">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Plus className="h-4 w-4" />
                            Quick Add Activity
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label className="text-xs">Activity Type</Label>
                              <Select 
                                value={quickActivityForm.type} 
                                onValueChange={(v) => setQuickActivityForm({ ...quickActivityForm, type: v as LeadActivity['type'] })}
                              >
                                <SelectTrigger className="h-9">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="CALL">📞 Phone Call</SelectItem>
                                  <SelectItem value="EMAIL">✉️ Email</SelectItem>
                                  <SelectItem value="SMS">💬 SMS</SelectItem>
                                  <SelectItem value="WHATSAPP">📱 WhatsApp</SelectItem>
                                  <SelectItem value="MEETING">👥 Meeting</SelectItem>
                                  <SelectItem value="SITE_VISIT">📍 Site Visit</SelectItem>
                                  <SelectItem value="NOTE">📝 Note</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label className="text-xs">Subject *</Label>
                              <Input
                                className="h-9"
                                placeholder="Brief subject..."
                                value={quickActivityForm.subject}
                                onChange={(e) => setQuickActivityForm({ ...quickActivityForm, subject: e.target.value })}
                              />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-xs">Description</Label>
                            <Textarea
                              className="min-h-[60px] resize-none"
                              placeholder="Add details..."
                              value={quickActivityForm.description}
                              onChange={(e) => setQuickActivityForm({ ...quickActivityForm, description: e.target.value })}
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2">
                              <Label className="text-xs">Outcome</Label>
                              <Select 
                                value={quickActivityForm.outcome} 
                                onValueChange={(v) => setQuickActivityForm({ ...quickActivityForm, outcome: v })}
                              >
                                <SelectTrigger className="h-9">
                                  <SelectValue placeholder="Select..." />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="INTERESTED">Interested</SelectItem>
                                  <SelectItem value="NOT_INTERESTED">Not Interested</SelectItem>
                                  <SelectItem value="FOLLOW_UP">Follow Up</SelectItem>
                                  <SelectItem value="SITE_VISIT_SCHEDULED">Site Visit Scheduled</SelectItem>
                                  <SelectItem value="BOOKED">Ready to Book</SelectItem>
                                  <SelectItem value="NO_RESPONSE">No Response</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label className="text-xs">Next Action</Label>
                              <Input
                                className="h-9"
                                placeholder="e.g., Send quote"
                                value={quickActivityForm.nextAction}
                                onChange={(e) => setQuickActivityForm({ ...quickActivityForm, nextAction: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label className="text-xs">Next Action Date</Label>
                              <Input
                                className="h-9"
                                type="date"
                                value={quickActivityForm.nextActionDate}
                                onChange={(e) => setQuickActivityForm({ ...quickActivityForm, nextActionDate: e.target.value })}
                              />
                            </div>
                          </div>
                          <div className="flex justify-end">
                            <Button 
                              size="sm" 
                              onClick={submitQuickActivity}
                              disabled={!quickActivityForm.subject.trim() || submittingActivity}
                            >
                              {submittingActivity ? (
                                <>
                                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                  Adding...
                                </>
                              ) : (
                                <>
                                  <Plus className="h-4 w-4 mr-2" />
                                  Add Activity
                                </>
                              )}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Timeline */}
                      {timelineLoading ? (
                        <div className="flex items-center justify-center py-12">
                          <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                      ) : timelineActivities.length === 0 ? (
                        <div className="text-center py-12">
                          <Clock className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                          <p className="text-muted-foreground">No activities recorded yet</p>
                          <p className="text-sm text-muted-foreground/70 mt-1">Add your first activity using the form above</p>
                        </div>
                      ) : (
                        <div className="relative">
                          {/* Timeline line */}
                          <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-border" />
                          
                          {/* Timeline entries */}
                          <div className="space-y-4">
                            {timelineActivities.map((activity, index) => {
                              const activityConfig = ACTIVITY_TYPES[activity.type as keyof typeof ACTIVITY_TYPES] || ACTIVITY_TYPES.NOTE;
                              const ActivityIcon = activityConfig.icon;
                              
                              return (
                                <div 
                                  key={activity.id} 
                                  className="relative pl-12 group"
                                >
                                  {/* Timeline dot */}
                                  <div className={`absolute left-0 w-10 h-10 rounded-full border-2 flex items-center justify-center ${activityConfig.color} transition-transform group-hover:scale-110`}>
                                    <ActivityIcon className="h-5 w-5" />
                                  </div>
                                  
                                  {/* Timeline content */}
                                  <Card className="transition-shadow group-hover:shadow-md">
                                    <CardContent className="p-4">
                                      <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-semibold">{activity.subject}</span>
                                            <Badge variant="outline" className="text-xs">
                                              {activityConfig.label}
                                            </Badge>
                                            {activity.duration && (
                                              <Badge variant="secondary" className="text-xs">
                                                {Math.floor(activity.duration / 60)}m {activity.duration % 60}s
                                              </Badge>
                                            )}
                                          </div>
                                          
                                          {activity.description && (
                                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                                              {activity.description}
                                            </p>
                                          )}
                                          
                                          {/* Outcome and Next Action */}
                                          <div className="flex items-center gap-3 mt-2 flex-wrap">
                                            {activity.outcome && (
                                              <Badge 
                                                variant="outline" 
                                                className={`text-xs ${OUTCOME_COLORS[activity.outcome] || 'bg-gray-100 text-gray-700'}`}
                                              >
                                                {activity.outcome.replace(/_/g, ' ')}
                                              </Badge>
                                            )}
                                            {activity.nextAction && (
                                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                                <ArrowRight className="h-3 w-3" />
                                                <span>Next: {activity.nextAction}</span>
                                                {activity.nextActionDate && (
                                                  <span className="text-blue-600 ml-1">
                                                    ({formatDate(activity.nextActionDate)})
                                                  </span>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                        
                                        {/* Metadata */}
                                        <div className="text-right shrink-0">
                                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <Clock className="h-3 w-3" />
                                            <span title={formatDateTime(activity.createdAt)}>
                                              {getRelativeTime(activity.createdAt)}
                                            </span>
                                          </div>
                                          {activity.performedBy && (
                                            <div className="flex items-center gap-1 mt-1 justify-end">
                                              <Avatar className="h-4 w-4">
                                                <AvatarFallback className="text-[8px]">
                                                  {activity.performedBy.name.charAt(0)}
                                                </AvatarFallback>
                                              </Avatar>
                                              <span className="text-xs text-muted-foreground">
                                                {activity.performedBy.name}
                                              </span>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </CardContent>
                                  </Card>
                                  
                                  {/* Connector to next item */}
                                  {index < timelineActivities.length - 1 && (
                                    <div className="absolute left-[18px] top-10 h-4 w-0.5 bg-border" />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {/* Sidebar */}
            <div className="space-y-4">
              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button className="w-full justify-start" variant="outline">
                    <Phone className="h-4 w-4 mr-2" /> Call Lead
                  </Button>
                  <Button className="w-full justify-start" variant="outline">
                    <Mail className="h-4 w-4 mr-2" /> Send Email
                  </Button>
                  <Button className="w-full justify-start" variant="outline">
                    <MessageSquare className="h-4 w-4 mr-2" /> WhatsApp
                  </Button>
                  <Button className="w-full justify-start" variant="outline" onClick={() => setSiteVisitOpen(true)}>
                    <Calendar className="h-4 w-4 mr-2" /> Schedule Visit
                  </Button>
                  <Separator />
                  <Button className="w-full justify-start" variant="outline" onClick={() => setTransferOpen(true)}>
                    <UserPlus className="h-4 w-4 mr-2" /> Transfer Lead
                  </Button>
                </CardContent>
              </Card>

              {/* Update Status */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Update Status</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select
                      value={selectedLead.status}
                      onValueChange={(v) => updateLead(selectedLead.id, { status: v as LeadStatus })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LEAD_STATUSES.map((s) => (
                          <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Stage</Label>
                    <Select
                      value={selectedLead.stage}
                      onValueChange={(v) => updateLead(selectedLead.id, { stage: v as LeadStage })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LEAD_STAGES.map((s) => (
                          <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Score</Label>
                    <Slider
                      value={[selectedLead.score]}
                      onValueChange={(v) => updateLead(selectedLead.id, { score: v[0] })}
                      max={100}
                      step={5}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Follow-up */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Next Follow-up</CardTitle>
                </CardHeader>
                <CardContent>
                  <Input
                    type="datetime-local"
                    value={selectedLead.nextFollowUp ? new Date(selectedLead.nextFollowUp).toISOString().slice(0, 16) : ''}
                    onChange={(e) => updateLead(selectedLead.id, { nextFollowUp: new Date(e.target.value) })}
                  />
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* Log Activity Dialog */}
      <Dialog open={activityOpen} onOpenChange={setActivityOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Activity</DialogTitle>
            <DialogDescription>Record your interaction with {selectedLead?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Activity Type</Label>
              <Select value={newActivity.type} onValueChange={(v) => setNewActivity({ ...newActivity, type: v as typeof newActivity.type })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CALL">Phone Call</SelectItem>
                  <SelectItem value="EMAIL">Email</SelectItem>
                  <SelectItem value="SMS">SMS</SelectItem>
                  <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
                  <SelectItem value="MEETING">Meeting</SelectItem>
                  <SelectItem value="NOTE">Note</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Subject</Label>
              <Input
                value={newActivity.subject}
                onChange={(e) => setNewActivity({ ...newActivity, subject: e.target.value })}
                placeholder="Brief description"
              />
            </div>
            <div className="space-y-2">
              <Label>Details</Label>
              <Textarea
                value={newActivity.description}
                onChange={(e) => setNewActivity({ ...newActivity, description: e.target.value })}
                placeholder="Detailed notes..."
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label>Outcome</Label>
              <Select value={newActivity.outcome} onValueChange={(v) => setNewActivity({ ...newActivity, outcome: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select outcome" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INTERESTED">Interested</SelectItem>
                  <SelectItem value="NOT_INTERESTED">Not Interested</SelectItem>
                  <SelectItem value="FOLLOW_UP">Follow-up Required</SelectItem>
                  <SelectItem value="SITE_VISIT">Site Visit Scheduled</SelectItem>
                  <SelectItem value="BOOKED">Ready to Book</SelectItem>
                  <SelectItem value="NO_RESPONSE">No Response</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Next Action</Label>
                <Input
                  value={newActivity.nextAction}
                  onChange={(e) => setNewActivity({ ...newActivity, nextAction: e.target.value })}
                  placeholder="e.g., Send quotation"
                />
              </div>
              <div className="space-y-2">
                <Label>Next Action Date</Label>
                <Input
                  type="date"
                  value={newActivity.nextActionDate}
                  onChange={(e) => setNewActivity({ ...newActivity, nextActionDate: e.target.value })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActivityOpen(false)}>Cancel</Button>
            <Button onClick={addActivity}>Save Activity</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Schedule Site Visit Dialog */}
      <Dialog open={siteVisitOpen} onOpenChange={setSiteVisitOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Site Visit</DialogTitle>
            <DialogDescription>Arrange a site visit for {selectedLead?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Project</Label>
              <Select value={newSiteVisit.projectId} onValueChange={(v) => setNewSiteVisit({ ...newSiteVisit, projectId: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select project" />
                </SelectTrigger>
                <SelectContent>
                  {/* Projects would be loaded from API */}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={newSiteVisit.scheduledDate}
                  onChange={(e) => setNewSiteVisit({ ...newSiteVisit, scheduledDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Time</Label>
                <Input
                  type="time"
                  value={newSiteVisit.scheduledTime}
                  onChange={(e) => setNewSiteVisit({ ...newSiteVisit, scheduledTime: e.target.value })}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="pickup"
                checked={newSiteVisit.pickupRequired}
                onCheckedChange={(checked) => setNewSiteVisit({ ...newSiteVisit, pickupRequired: !!checked })}
              />
              <Label htmlFor="pickup">Pickup Required</Label>
            </div>
            {newSiteVisit.pickupRequired && (
              <div className="space-y-2">
                <Label>Pickup Location</Label>
                <Input
                  value={newSiteVisit.pickupLocation}
                  onChange={(e) => setNewSiteVisit({ ...newSiteVisit, pickupLocation: e.target.value })}
                  placeholder="Enter pickup address"
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSiteVisitOpen(false)}>Cancel</Button>
            <Button>Schedule Visit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default LeadManagement;
