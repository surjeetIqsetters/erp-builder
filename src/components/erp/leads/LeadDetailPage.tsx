'use client';

// ============================================
// LEAD DETAIL PAGE
// Comprehensive single lead view with all details
// ============================================

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Phone, Mail, MessageCircle, Calendar as CalendarIcon, MapPin, Building, DollarSign,
  Clock, CheckCircle, XCircle, AlertTriangle, ArrowLeft, Edit, Trash2, Eye,
  RefreshCw, User, Target, TrendingUp, Activity, PhoneCall, FileText, Send,
  MoreHorizontal, UserPlus, Building2, Plus, ChevronRight, Star, ExternalLink,
  WhatsApp, MessageSquare, Users, Car, Home, CalendarDays, Bell, Zap,
  FileCheck, ArrowRightLeft, Archive, AlertCircle, Info
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, formatDistanceToNow, isPast, isToday, isTomorrow, addDays } from 'date-fns';
import { useLead, useProjects, useCustomers } from '@/hooks/use-erp-api';
import { useToast } from '@/hooks/use-toast';

// Types
interface Lead {
  id: string;
  name: string;
  email?: string;
  phone: string;
  alternatePhone?: string;
  
  source: string;
  subSource?: string;
  campaign?: string;
  
  interestedIn?: string;
  propertyType?: string;
  budgetMin?: number;
  budgetMax?: number;
  preferredLocation?: string;
  preferredSize?: string;
  preferredProjects?: string;
  
  status: string;
  stage: string;
  priority: string;
  score: number;
  
  assignedToId?: string;
  assignedTo?: { id: string; name: string; email: string; phone?: string; avatar?: string } | null;
  assignedById?: string;
  assignedAt?: Date | string;
  
  projectId?: string;
  project?: { id: string; name: string; location?: string } | null;
  propertyId?: string;
  
  channelPartnerId?: string;
  channelPartner?: { id: string; name: string; code?: string } | null;
  
  notes?: string;
  tags?: string;
  
  nextFollowUp?: Date | string;
  lastContactedAt?: Date | string;
  
  convertedToCustomerId?: string;
  convertedAt?: Date | string;
  
  createdAt: Date | string;
  updatedAt: Date | string;
  
  activities?: LeadActivity[];
  siteVisits?: SiteVisit[];
  followUps?: FollowUp[];
  booking?: Booking | null;
}

interface LeadActivity {
  id: string;
  leadId: string;
  type: string;
  subject: string;
  description?: string;
  outcome?: string;
  nextAction?: string;
  nextActionDate?: Date | string;
  performedById?: string;
  performedBy?: { id: string; name: string; email: string } | null;
  duration?: number;
  createdAt: Date | string;
}

interface SiteVisit {
  id: string;
  leadId: string;
  projectId: string;
  project?: { id: string; name: string };
  scheduledDate: Date | string;
  actualDate?: Date | string;
  status: string;
  accompanyingPersonId?: string;
  salesPersonId?: string;
  feedback?: string;
  interested?: boolean;
  interestLevel?: string;
  pickupRequired: boolean;
  pickupLocation?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

interface FollowUp {
  id: string;
  scheduledAt: Date | string;
  notes?: string;
  completed: boolean;
}

interface Booking {
  id: string;
  bookingNumber: string;
  status: string;
  totalAmount: number;
  bookingDate: Date | string;
  property?: {
    unitNumber: string;
    configuration: string;
    project?: { name: string };
  };
}

// Constants
const LEAD_SOURCES: Record<string, string> = {
  WEBSITE: 'Website',
  WALK_IN: 'Walk-in',
  CHANNEL_PARTNER: 'Channel Partner',
  REFERRAL: 'Referral',
  EVENT: 'Event/Exhibition',
  COLD_CALL: 'Cold Call',
  SOCIAL_MEDIA: 'Social Media',
  PROPERTY_PORTAL: 'Property Portal',
  NEWSPAPER: 'Newspaper Ad',
  HOARDING: 'Hoarding/Banner',
  SMS_CAMPAIGN: 'SMS Campaign',
  EMAIL_CAMPAIGN: 'Email Campaign',
  OTHER: 'Other',
};

const STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  NEW: { label: 'New', color: 'text-blue-700', bgColor: 'bg-blue-100 border-blue-200' },
  CONTACTED: { label: 'Contacted', color: 'text-yellow-700', bgColor: 'bg-yellow-100 border-yellow-200' },
  INTERESTED: { label: 'Interested', color: 'text-green-700', bgColor: 'bg-green-100 border-green-200' },
  SITE_VISIT: { label: 'Site Visit', color: 'text-purple-700', bgColor: 'bg-purple-100 border-purple-200' },
  NEGOTIATION: { label: 'Negotiation', color: 'text-orange-700', bgColor: 'bg-orange-100 border-orange-200' },
  BOOKED: { label: 'Booked', color: 'text-emerald-700', bgColor: 'bg-emerald-100 border-emerald-200' },
  LOST: { label: 'Lost', color: 'text-red-700', bgColor: 'bg-red-100 border-red-200' },
  JUNK: { label: 'Junk', color: 'text-gray-700', bgColor: 'bg-gray-100 border-gray-200' },
};

const STAGE_CONFIG: Record<string, { label: string; description: string; color: string }> = {
  PROSPECT: { label: 'Prospect', description: 'Initial inquiry', color: 'text-gray-600' },
  QUALIFIED: { label: 'Qualified', description: 'Meets criteria', color: 'text-blue-600' },
  HOT: { label: 'Hot', description: 'Ready to buy', color: 'text-red-600' },
  WARM: { label: 'Warm', description: 'Needs nurturing', color: 'text-orange-600' },
  COLD: { label: 'Cold', description: 'Long-term follow-up', color: 'text-blue-400' },
};

const PRIORITY_CONFIG: Record<string, { label: string; color: string; icon: typeof Star }> = {
  HIGH: { label: 'High', color: 'text-red-600 bg-red-100', icon: Star },
  MEDIUM: { label: 'Medium', color: 'text-orange-600 bg-orange-100', icon: Star },
  LOW: { label: 'Low', color: 'text-gray-600 bg-gray-100', icon: Star },
};

const ACTIVITY_TYPE_CONFIG: Record<string, { icon: typeof Phone; color: string; bgColor: string; label: string }> = {
  CALL: { icon: PhoneCall, color: 'text-blue-600', bgColor: 'bg-blue-100', label: 'Phone Call' },
  EMAIL: { icon: Mail, color: 'text-green-600', bgColor: 'bg-green-100', label: 'Email' },
  SMS: { icon: MessageSquare, color: 'text-yellow-600', bgColor: 'bg-yellow-100', label: 'SMS' },
  WHATSAPP: { icon: MessageCircle, color: 'text-green-600', bgColor: 'bg-green-100', label: 'WhatsApp' },
  MEETING: { icon: Users, color: 'text-purple-600', bgColor: 'bg-purple-100', label: 'Meeting' },
  SITE_VISIT: { icon: MapPin, color: 'text-orange-600', bgColor: 'bg-orange-100', label: 'Site Visit' },
  NOTE: { icon: FileText, color: 'text-gray-600', bgColor: 'bg-gray-100', label: 'Note' },
};

const OUTCOME_CONFIG: Record<string, { label: string; color: string }> = {
  INTERESTED: { label: 'Interested', color: 'bg-green-100 text-green-700 border-green-200' },
  NOT_INTERESTED: { label: 'Not Interested', color: 'bg-red-100 text-red-700 border-red-200' },
  FOLLOW_UP: { label: 'Follow Up', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  SITE_VISIT_SCHEDULED: { label: 'Site Visit Scheduled', color: 'bg-purple-100 text-purple-700 border-purple-200' },
  BOOKED: { label: 'Booked', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  NO_RESPONSE: { label: 'No Response', color: 'bg-gray-100 text-gray-700 border-gray-200' },
};

const VISIT_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  SCHEDULED: { label: 'Scheduled', color: 'bg-blue-100 text-blue-700' },
  COMPLETED: { label: 'Completed', color: 'bg-green-100 text-green-700' },
  CANCELLED: { label: 'Cancelled', color: 'bg-red-100 text-red-700' },
  NO_SHOW: { label: 'No Show', color: 'bg-gray-100 text-gray-700' },
};

// Helper functions
const formatCurrency = (amount: number | undefined): string => {
  if (!amount) return '-';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (date: Date | string | undefined): string => {
  if (!date) return '-';
  try {
    return format(new Date(date), 'dd MMM yyyy');
  } catch {
    return '-';
  }
};

const formatDateTime = (date: Date | string | undefined): string => {
  if (!date) return '-';
  try {
    return format(new Date(date), 'dd MMM yyyy, hh:mm a');
  } catch {
    return '-';
  }
};

const getRelativeTime = (date: Date | string): string => {
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  } catch {
    return '-';
  }
};

const getScoreColor = (score: number): string => {
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-blue-600';
  if (score >= 40) return 'text-yellow-600';
  if (score >= 20) return 'text-orange-600';
  return 'text-red-600';
};

const getScoreBgColor = (score: number): string => {
  if (score >= 80) return 'bg-green-100';
  if (score >= 60) return 'bg-blue-100';
  if (score >= 40) return 'bg-yellow-100';
  if (score >= 20) return 'bg-orange-100';
  return 'bg-red-100';
};

const getScoreLabel = (score: number): string => {
  if (score >= 80) return 'Hot';
  if (score >= 60) return 'Warm';
  if (score >= 40) return 'Moderate';
  if (score >= 20) return 'Cool';
  return 'Cold';
};

const getInitials = (name: string): string => {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

// Props interface
interface LeadDetailPageProps {
  leadId: string;
  onBack?: () => void;
  onEdit?: (lead: Lead) => void;
  onConvert?: (lead: Lead) => void;
  onTransfer?: (lead: Lead) => void;
}

// Loading Skeleton Component
function LeadDetailSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="flex items-start gap-4">
        <Skeleton className="h-16 w-16 rounded-full" />
        <div className="space-y-2 flex-1">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column Skeleton */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
        
        {/* Right Column Skeleton */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
            </CardHeader>
            <CardContent className="space-y-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="flex justify-between">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// Main Component
export function LeadDetailPage({ leadId, onBack, onEdit, onConvert, onTransfer }: LeadDetailPageProps) {
  // State
  const [lead, setLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<LeadActivity[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [useRealData, setUseRealData] = useState(false);
  const { toast } = useToast();

  // Fetch lead data using hook
  const { data: leadData, isLoading: leadLoading, refetch: refetchLead } = useLead(leadId);
  
  // Dialog states
  const [addActivityOpen, setAddActivityOpen] = useState(false);
  const [scheduleVisitOpen, setScheduleVisitOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [markLostOpen, setMarkLostOpen] = useState(false);
  
  // Form states
  const [newActivity, setNewActivity] = useState({
    type: 'CALL',
    subject: '',
    description: '',
    outcome: '',
    nextAction: '',
    nextActionDate: '',
  });
  const [submittingActivity, setSubmittingActivity] = useState(false);
  
  const [newVisit, setNewVisit] = useState({
    projectId: '',
    scheduledDate: '',
    scheduledTime: '',
    pickupRequired: false,
    pickupLocation: '',
  });
  const [submittingVisit, setSubmittingVisit] = useState(false);
  
  const [lostReason, setLostReason] = useState('');
  const [submittingLost, setSubmittingLost] = useState(false);

  // Update lead when API data loads
  useEffect(() => {
    if (leadData) {
      setLead(leadData as unknown as Lead);
      setActivities((leadData as any).activities || []);
      setUseRealData(true);
    }
  }, [leadData]);

  // Fetch lead data (fallback for non-hook)
  const fetchLead = useCallback(async () => {
    if (useRealData) {
      refetchLead();
    } else {
      try {
        const response = await fetch(`/api/leads/${leadId}`);
        const data = await response.json();
        if (data.success) {
          setLead(data.data);
          setActivities(data.data.activities || []);
        }
      } catch (error) {
        console.error('Error fetching lead:', error);
      }
    }
  }, [leadId, useRealData, refetchLead]);

  // Fetch activities
  const fetchActivities = useCallback(async () => {
    setActivitiesLoading(true);
    try {
      const response = await fetch(`/api/leads/${leadId}/activities`);
      const data = await response.json();
      if (data.success) {
        setActivities(data.data);
      }
    } catch (error) {
      console.error('Error fetching activities:', error);
    } finally {
      setActivitiesLoading(false);
    }
  }, [leadId]);

  useEffect(() => {
    fetchLead();
  }, [fetchLead]);

  // Create activity
  const handleCreateActivity = async () => {
    if (!newActivity.subject.trim()) return;
    
    setSubmittingActivity(true);
    try {
      const response = await fetch(`/api/leads/${leadId}/activities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: newActivity.type,
          subject: newActivity.subject,
          description: newActivity.description || null,
          outcome: newActivity.outcome || null,
          nextAction: newActivity.nextAction || null,
          nextActionDate: newActivity.nextActionDate ? new Date(newActivity.nextActionDate) : null,
        }),
      });
      
      const data = await response.json();
      if (data.success) {
        await fetchActivities();
        await fetchLead();
        setAddActivityOpen(false);
        setNewActivity({
          type: 'CALL',
          subject: '',
          description: '',
          outcome: '',
          nextAction: '',
          nextActionDate: '',
        });
      }
    } catch (error) {
      console.error('Error creating activity:', error);
    } finally {
      setSubmittingActivity(false);
    }
  };

  // Schedule site visit
  const handleScheduleVisit = async () => {
    if (!newVisit.projectId || !newVisit.scheduledDate) return;
    
    setSubmittingVisit(true);
    try {
      const scheduledDateTime = new Date(`${newVisit.scheduledDate}T${newVisit.scheduledTime || '10:00'}`);
      
      const response = await fetch('/api/site-visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId,
          projectId: newVisit.projectId,
          scheduledDate: scheduledDateTime,
          pickupRequired: newVisit.pickupRequired,
          pickupLocation: newVisit.pickupLocation || null,
        }),
      });
      
      const data = await response.json();
      if (data.success) {
        await fetchLead();
        setScheduleVisitOpen(false);
        setNewVisit({
          projectId: '',
          scheduledDate: '',
          scheduledTime: '',
          pickupRequired: false,
          pickupLocation: '',
        });
      }
    } catch (error) {
      console.error('Error scheduling visit:', error);
    } finally {
      setSubmittingVisit(false);
    }
  };

  // Mark as lost
  const handleMarkLost = async () => {
    if (!lostReason.trim()) return;
    
    setSubmittingLost(true);
    try {
      const response = await fetch(`/api/leads/${leadId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'LOST',
          notes: lostReason,
        }),
      });
      
      const data = await response.json();
      if (data.success) {
        await fetchLead();
        setMarkLostOpen(false);
        setLostReason('');
      }
    } catch (error) {
      console.error('Error marking lead as lost:', error);
    } finally {
      setSubmittingLost(false);
    }
  };

  // Quick action handlers
  const handlePhoneCall = () => {
    if (lead?.phone) {
      window.open(`tel:${lead.phone}`, '_self');
    }
  };

  const handleEmail = () => {
    if (lead?.email) {
      window.open(`mailto:${lead.email}`, '_self');
    }
  };

  const handleWhatsApp = () => {
    if (lead?.phone) {
      const phone = lead.phone.replace(/[^0-9]/g, '');
      window.open(`https://wa.me/${phone}`, '_blank');
    }
  };

  // Loading state
  if (leadLoading) {
    return <LeadDetailSkeleton />;
  }

  // Not found state
  if (!lead) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <AlertCircle className="h-16 w-16 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">Lead Not Found</h3>
        <p className="text-muted-foreground mb-4">The lead you&apos;re looking for doesn&apos;t exist or has been deleted.</p>
        {onBack && (
          <Button onClick={onBack} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        )}
      </div>
    );
  }

  // Parse preferred projects if it's a JSON string
  const preferredProjectsList = lead.preferredProjects 
    ? (typeof lead.preferredProjects === 'string' 
        ? (() => { try { return JSON.parse(lead.preferredProjects); } catch { return [lead.preferredProjects]; } })() 
        : lead.preferredProjects)
    : [];

  // Parse tags if it's a JSON string
  const tagsList = lead.tags 
    ? (typeof lead.tags === 'string' 
        ? (() => { try { return JSON.parse(lead.tags); } catch { return [lead.tags]; } })() 
        : lead.tags)
    : [];

  // Get status/stage/priority config
  const statusConfig = STATUS_CONFIG[lead.status] || { label: lead.status, color: 'text-gray-700', bgColor: 'bg-gray-100' };
  const stageConfig = STAGE_CONFIG[lead.stage] || { label: lead.stage, description: '', color: 'text-gray-600' };
  const priorityConfig = PRIORITY_CONFIG[lead.priority] || PRIORITY_CONFIG.MEDIUM;

  // Calculate follow-up status
  const nextFollowUpDate = lead.nextFollowUp ? new Date(lead.nextFollowUp) : null;
  const isFollowUpOverdue = nextFollowUpDate && isPast(nextFollowUpDate) && lead.status !== 'BOOKED' && lead.status !== 'LOST';
  const isFollowUpToday = nextFollowUpDate && isToday(nextFollowUpDate);
  const isFollowUpTomorrow = nextFollowUpDate && isTomorrow(nextFollowUpDate);

  // Separate past and upcoming visits
  const now = new Date();
  const pastVisits = (lead.siteVisits || []).filter(v => new Date(v.scheduledDate) < now || v.status === 'COMPLETED');
  const upcomingVisits = (lead.siteVisits || []).filter(v => new Date(v.scheduledDate) >= now && v.status !== 'COMPLETED' && v.status !== 'CANCELLED');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div className="flex items-start gap-4">
          {onBack && (
            <Button variant="ghost" size="icon" onClick={onBack} className="mt-1">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <Avatar className="h-16 w-16 border-2">
            <AvatarImage src={lead.assignedTo?.avatar} />
            <AvatarFallback className={cn("text-lg", getScoreBgColor(lead.score))}>
              {getInitials(lead.name)}
            </AvatarFallback>
          </Avatar>
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold">{lead.name}</h1>
              <div className="flex items-center gap-1">
                <Badge variant="outline" className={cn("font-medium", statusConfig.bgColor, statusConfig.color)}>
                  {statusConfig.label}
                </Badge>
                <Badge variant="outline" className={cn("font-medium", stageConfig.color)}>
                  {stageConfig.label}
                </Badge>
                <Badge variant="outline" className={cn("font-medium", priorityConfig.color)}>
                  {priorityConfig.label} Priority
                </Badge>
              </div>
            </div>
            <div className="flex items-center gap-4 text-muted-foreground flex-wrap">
              <span className="flex items-center gap-1">
                <Phone className="h-4 w-4" />
                {lead.phone}
              </span>
              {lead.email && (
                <span className="flex items-center gap-1">
                  <Mail className="h-4 w-4" />
                  {lead.email}
                </span>
              )}
              {lead.alternatePhone && (
                <span className="flex items-center gap-1">
                  <Phone className="h-4 w-4" />
                  {lead.alternatePhone} (Alt)
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Target className="h-4 w-4" />
                Source: {LEAD_SOURCES[lead.source] || lead.source}
                {lead.campaign && <span className="ml-1">({lead.campaign})</span>}
              </span>
              {lead.channelPartner && (
                <span className="flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  Partner: {lead.channelPartner.name}
                </span>
              )}
            </div>
          </div>
        </div>
        
        {/* Quick Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button size="sm" variant="outline" onClick={handlePhoneCall}>
            <Phone className="h-4 w-4 mr-1" />
            Call
          </Button>
          <Button size="sm" variant="outline" onClick={handleEmail} disabled={!lead.email}>
            <Mail className="h-4 w-4 mr-1" />
            Email
          </Button>
          <Button size="sm" variant="outline" onClick={handleWhatsApp}>
            <MessageCircle className="h-4 w-4 mr-1" />
            WhatsApp
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onEdit?.(lead)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Lead
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onConvert?.(lead)} disabled={lead.status === 'BOOKED'}>
                <FileCheck className="h-4 w-4 mr-2" />
                Convert to Booking
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onTransfer?.(lead)}>
                <ArrowRightLeft className="h-4 w-4 mr-2" />
                Transfer Lead
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setMarkLostOpen(true)} className="text-red-600" disabled={lead.status === 'LOST' || lead.status === 'BOOKED'}>
                <XCircle className="h-4 w-4 mr-2" />
                Mark as Lost/Junk
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Alerts */}
      {isFollowUpOverdue && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Follow-up is overdue! Was scheduled for {formatDate(lead.nextFollowUp)}
          </AlertDescription>
        </Alert>
      )}
      {isFollowUpToday && !isFollowUpOverdue && (
        <Alert>
          <Bell className="h-4 w-4" />
          <AlertDescription>
            Follow-up scheduled for today!
          </AlertDescription>
        </Alert>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Activity Timeline */}
        <div className="lg:col-span-2 space-y-6">
          {/* Lead Score Card */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold">Lead Score</h3>
                  <p className="text-sm text-muted-foreground">Based on engagement and profile completeness</p>
                </div>
                <div className={cn("text-3xl font-bold", getScoreColor(lead.score))}>
                  {lead.score}
                </div>
              </div>
              <Progress value={lead.score} className="h-2" />
              <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                <span>Cold</span>
                <span className={getScoreColor(lead.score)}>{getScoreLabel(lead.score)}</span>
                <span>Hot</span>
              </div>
            </CardContent>
          </Card>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="activities">Activities</TabsTrigger>
              <TabsTrigger value="visits">Site Visits</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Requirements */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Home className="h-4 w-4" />
                      Requirements
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Interest Type</p>
                        <p className="font-medium">{lead.interestedIn || '-'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Property Type</p>
                        <p className="font-medium">{lead.propertyType || '-'}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Budget Range</p>
                        <p className="font-medium">
                          {lead.budgetMin || lead.budgetMax 
                            ? `${formatCurrency(lead.budgetMin)} - ${formatCurrency(lead.budgetMax)}`
                            : '-'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Preferred Size</p>
                        <p className="font-medium">{lead.preferredSize || '-'}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Preferred Location</p>
                      <p className="font-medium">{lead.preferredLocation || '-'}</p>
                    </div>
                    {preferredProjectsList.length > 0 && (
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Preferred Projects</p>
                        <div className="flex flex-wrap gap-1">
                          {preferredProjectsList.map((p: string, i: number) => (
                            <Badge key={i} variant="secondary">{p}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {lead.project && (
                      <div className="pt-2 border-t">
                        <p className="text-sm text-muted-foreground">Current Project Interest</p>
                        <p className="font-medium flex items-center gap-2">
                          <Building className="h-4 w-4" />
                          {lead.project.name}
                          {lead.project.location && <span className="text-muted-foreground">({lead.project.location})</span>}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Follow-up Info */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Follow-up & Timeline
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Next Follow-up</p>
                        <p className={cn(
                          "font-medium flex items-center gap-1",
                          isFollowUpOverdue && "text-red-600",
                          isFollowUpToday && "text-orange-600"
                        )}>
                          <CalendarIcon className="h-4 w-4" />
                          {formatDate(lead.nextFollowUp)}
                          {isFollowUpOverdue && <AlertTriangle className="h-4 w-4" />}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Last Contacted</p>
                        <p className="font-medium">
                          {lead.lastContactedAt ? getRelativeTime(lead.lastContactedAt) : 'Never'}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Created</p>
                        <p className="font-medium">{formatDate(lead.createdAt)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Last Updated</p>
                        <p className="font-medium">{getRelativeTime(lead.updatedAt)}</p>
                      </div>
                    </div>
                    {lead.assignedTo && (
                      <div className="pt-2 border-t">
                        <p className="text-sm text-muted-foreground mb-2">Assigned To</p>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={lead.assignedTo.avatar} />
                            <AvatarFallback className="text-xs">{getInitials(lead.assignedTo.name)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-sm">{lead.assignedTo.name}</p>
                            <p className="text-xs text-muted-foreground">{lead.assignedTo.email}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Notes */}
              {lead.notes && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Notes
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm whitespace-pre-wrap">{lead.notes}</p>
                  </CardContent>
                </Card>
              )}

              {/* Tags */}
              {tagsList.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Tags</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {tagsList.map((tag: string, i: number) => (
                        <Badge key={i} variant="outline">{tag}</Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Recent Activities Summary */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Activity className="h-4 w-4" />
                    Recent Activities
                  </CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => setActiveTab('activities')}>
                    View All <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </CardHeader>
                <CardContent>
                  {activities.length === 0 ? (
                    <div className="text-center py-6 text-muted-foreground">
                      <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No activities recorded yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {activities.slice(0, 3).map((activity) => {
                        const config = ACTIVITY_TYPE_CONFIG[activity.type] || ACTIVITY_TYPE_CONFIG.NOTE;
                        const Icon = config.icon;
                        return (
                          <div key={activity.id} className="flex items-start gap-3">
                            <div className={cn("p-2 rounded-full", config.bgColor)}>
                              <Icon className={cn("h-4 w-4", config.color)} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{activity.subject}</p>
                              <p className="text-xs text-muted-foreground">
                                {config.label} • {getRelativeTime(activity.createdAt)}
                              </p>
                            </div>
                            {activity.outcome && (
                              <Badge variant="outline" className={cn("text-xs", OUTCOME_CONFIG[activity.outcome]?.color)}>
                                {OUTCOME_CONFIG[activity.outcome]?.label || activity.outcome}
                              </Badge>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Activities Tab */}
            <TabsContent value="activities" className="space-y-4 mt-4">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold">Activity Timeline</h3>
                <Dialog open={addActivityOpen} onOpenChange={setAddActivityOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <Plus className="h-4 w-4 mr-1" />
                      Add Activity
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Log Activity</DialogTitle>
                      <DialogDescription>Record a new interaction with this lead</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label>Activity Type</Label>
                        <Select value={newActivity.type} onValueChange={(v) => setNewActivity({ ...newActivity, type: v })}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(ACTIVITY_TYPE_CONFIG).map(([key, config]) => (
                              <SelectItem key={key} value={key}>{config.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Subject *</Label>
                        <Input
                          placeholder="Brief description of the activity"
                          value={newActivity.subject}
                          onChange={(e) => setNewActivity({ ...newActivity, subject: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Details</Label>
                        <Textarea
                          placeholder="Additional details..."
                          value={newActivity.description}
                          onChange={(e) => setNewActivity({ ...newActivity, description: e.target.value })}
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
                            {Object.entries(OUTCOME_CONFIG).map(([key, config]) => (
                              <SelectItem key={key} value={key}>{config.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Next Action</Label>
                          <Input
                            placeholder="e.g., Schedule site visit"
                            value={newActivity.nextAction}
                            onChange={(e) => setNewActivity({ ...newActivity, nextAction: e.target.value })}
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
                      <Button variant="outline" onClick={() => setAddActivityOpen(false)}>Cancel</Button>
                      <Button onClick={handleCreateActivity} disabled={!newActivity.subject.trim() || submittingActivity}>
                        {submittingActivity ? 'Saving...' : 'Save Activity'}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>

              {activitiesLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex gap-3">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : activities.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center text-muted-foreground">
                    <Activity className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No activities recorded yet</p>
                    <p className="text-sm">Click &quot;Add Activity&quot; to log your first interaction</p>
                  </CardContent>
                </Card>
              ) : (
                <ScrollArea className="h-[500px] pr-4">
                  <div className="space-y-4">
                    {activities.map((activity, index) => {
                      const config = ACTIVITY_TYPE_CONFIG[activity.type] || ACTIVITY_TYPE_CONFIG.NOTE;
                      const Icon = config.icon;
                      return (
                        <div key={activity.id} className="relative">
                          {index !== activities.length - 1 && (
                            <div className="absolute left-5 top-10 bottom-0 w-px bg-border" />
                          )}
                          <div className="flex gap-4">
                            <div className={cn("p-2 rounded-full shrink-0", config.bgColor)}>
                              <Icon className={cn("h-4 w-4", config.color)} />
                            </div>
                            <div className="flex-1 space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="font-medium">{activity.subject}</p>
                                  <p className="text-sm text-muted-foreground">
                                    {config.label}
                                    {activity.performedBy && ` by ${activity.performedBy.name}`}
                                    {' • '}{formatDateTime(activity.createdAt)}
                                  </p>
                                </div>
                                {activity.outcome && (
                                  <Badge variant="outline" className={cn("shrink-0", OUTCOME_CONFIG[activity.outcome]?.color)}>
                                    {OUTCOME_CONFIG[activity.outcome]?.label || activity.outcome}
                                  </Badge>
                                )}
                              </div>
                              {activity.description && (
                                <p className="text-sm text-muted-foreground bg-muted/50 rounded-md p-2 mt-2">
                                  {activity.description}
                                </p>
                              )}
                              {activity.duration && (
                                <p className="text-xs text-muted-foreground">
                                  Duration: {Math.floor(activity.duration / 60)}m {activity.duration % 60}s
                                </p>
                              )}
                              {activity.nextAction && (
                                <div className="flex items-center gap-2 mt-2 p-2 bg-blue-50 dark:bg-blue-950/20 rounded-md">
                                  <Zap className="h-4 w-4 text-blue-600" />
                                  <span className="text-sm">
                                    Next: {activity.nextAction}
                                    {activity.nextActionDate && ` by ${formatDate(activity.nextActionDate)}`}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              )}
            </TabsContent>

            {/* Site Visits Tab */}
            <TabsContent value="visits" className="space-y-4 mt-4">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold">Site Visits</h3>
                <Dialog open={scheduleVisitOpen} onOpenChange={setScheduleVisitOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <Plus className="h-4 w-4 mr-1" />
                      Schedule Visit
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Schedule Site Visit</DialogTitle>
                      <DialogDescription>Arrange a property visit for this lead</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label>Project *</Label>
                        <Select value={newVisit.projectId} onValueChange={(v) => setNewVisit({ ...newVisit, projectId: v })}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select project" />
                          </SelectTrigger>
                          <SelectContent>
                            {lead.project && (
                              <SelectItem value={lead.project.id}>{lead.project.name}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Date *</Label>
                          <Input
                            type="date"
                            value={newVisit.scheduledDate}
                            onChange={(e) => setNewVisit({ ...newVisit, scheduledDate: e.target.value })}
                            min={new Date().toISOString().split('T')[0]}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Time</Label>
                          <Input
                            type="time"
                            value={newVisit.scheduledTime}
                            onChange={(e) => setNewVisit({ ...newVisit, scheduledTime: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="pickup"
                            checked={newVisit.pickupRequired}
                            onChange={(e) => setNewVisit({ ...newVisit, pickupRequired: e.target.checked })}
                            className="rounded border-gray-300"
                          />
                          <Label htmlFor="pickup" className="font-normal">Pickup required</Label>
                        </div>
                        {newVisit.pickupRequired && (
                          <Input
                            placeholder="Pickup location"
                            value={newVisit.pickupLocation}
                            onChange={(e) => setNewVisit({ ...newVisit, pickupLocation: e.target.value })}
                          />
                        )}
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setScheduleVisitOpen(false)}>Cancel</Button>
                      <Button onClick={handleScheduleVisit} disabled={!newVisit.projectId || !newVisit.scheduledDate || submittingVisit}>
                        {submittingVisit ? 'Scheduling...' : 'Schedule Visit'}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>

              {/* Upcoming Visits */}
              {upcomingVisits.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <CalendarDays className="h-4 w-4" />
                    Upcoming Visits ({upcomingVisits.length})
                  </h4>
                  {upcomingVisits.map((visit) => (
                    <Card key={visit.id}>
                      <CardContent className="pt-4">
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Building className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">{visit.project?.name || 'Unknown Project'}</span>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <CalendarIcon className="h-4 w-4" />
                                {formatDateTime(visit.scheduledDate)}
                              </span>
                              {visit.pickupRequired && (
                                <span className="flex items-center gap-1">
                                  <Car className="h-4 w-4" />
                                  Pickup: {visit.pickupLocation || 'Yes'}
                                </span>
                              )}
                            </div>
                          </div>
                          <Badge className={VISIT_STATUS_CONFIG[visit.status]?.color}>
                            {VISIT_STATUS_CONFIG[visit.status]?.label || visit.status}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {/* Past Visits */}
              {pastVisits.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Past Visits ({pastVisits.length})
                  </h4>
                  {pastVisits.map((visit) => (
                    <Card key={visit.id}>
                      <CardContent className="pt-4">
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Building className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">{visit.project?.name || 'Unknown Project'}</span>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <CalendarIcon className="h-4 w-4" />
                                {formatDate(visit.actualDate || visit.scheduledDate)}
                              </span>
                              {visit.interested !== null && (
                                <span className={cn(
                                  "flex items-center gap-1",
                                  visit.interested ? "text-green-600" : "text-red-600"
                                )}>
                                  {visit.interested ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                                  {visit.interested ? 'Interested' : 'Not Interested'}
                                </span>
                              )}
                            </div>
                            {visit.feedback && (
                              <p className="text-sm text-muted-foreground bg-muted/50 rounded p-2 mt-2">
                                {visit.feedback}
                              </p>
                            )}
                          </div>
                          <Badge className={VISIT_STATUS_CONFIG[visit.status]?.color}>
                            {VISIT_STATUS_CONFIG[visit.status]?.label || visit.status}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {upcomingVisits.length === 0 && pastVisits.length === 0 && (
                <Card>
                  <CardContent className="py-8 text-center text-muted-foreground">
                    <MapPin className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No site visits scheduled</p>
                    <p className="text-sm">Click &quot;Schedule Visit&quot; to arrange a property visit</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Documents Tab */}
            <TabsContent value="documents" className="mt-4">
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No documents attached</p>
                  <p className="text-sm">Documents related to this lead will appear here</p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Column - Quick Info */}
        <div className="space-y-6">
          {/* Lead Summary Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Lead Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Status</span>
                <Badge className={statusConfig.bgColor}>{statusConfig.label}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Stage</span>
                <Badge variant="outline" className={stageConfig.color}>{stageConfig.label}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Score</span>
                <span className={cn("font-medium", getScoreColor(lead.score))}>
                  {lead.score} - {getScoreLabel(lead.score)}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Source</span>
                <span className="text-sm font-medium">{LEAD_SOURCES[lead.source] || lead.source}</span>
              </div>
              {lead.campaign && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Campaign</span>
                  <span className="text-sm font-medium">{lead.campaign}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button className="w-full justify-start" variant="outline" onClick={() => setAddActivityOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Log Activity
              </Button>
              <Button className="w-full justify-start" variant="outline" onClick={() => setScheduleVisitOpen(true)}>
                <CalendarIcon className="h-4 w-4 mr-2" />
                Schedule Visit
              </Button>
              {lead.status !== 'BOOKED' && (
                <Button className="w-full justify-start" variant="outline" onClick={() => onConvert?.(lead)}>
                  <FileCheck className="h-4 w-4 mr-2" />
                  Convert to Booking
                </Button>
              )}
              <Button className="w-full justify-start" variant="outline" onClick={() => onTransfer?.(lead)}>
                <ArrowRightLeft className="h-4 w-4 mr-2" />
                Transfer Lead
              </Button>
            </CardContent>
          </Card>

          {/* Related Records */}
          {lead.booking && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <FileCheck className="h-4 w-4" />
                  Linked Booking
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{lead.booking.bookingNumber}</span>
                  <Badge className={lead.booking.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}>
                    {lead.booking.status}
                  </Badge>
                </div>
                {lead.booking.property && (
                  <div className="text-sm text-muted-foreground">
                    <p>{lead.booking.property.configuration} - {lead.booking.property.unitNumber}</p>
                    {lead.booking.property.project && <p>{lead.booking.property.project.name}</p>}
                  </div>
                )}
                <div className="text-sm">
                  <span className="text-muted-foreground">Amount: </span>
                  <span className="font-medium">{formatCurrency(lead.booking.totalAmount)}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Channel Partner */}
          {lead.channelPartner && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Channel Partner
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback>{getInitials(lead.channelPartner.name)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{lead.channelPartner.name}</p>
                    {lead.channelPartner.code && (
                      <p className="text-sm text-muted-foreground">Code: {lead.channelPartner.code}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Activity Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Activity Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Total Activities</span>
                <span className="font-medium">{activities.length}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Site Visits</span>
                <span className="font-medium">{lead.siteVisits?.length || 0}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Days Active</span>
                <span className="font-medium">
                  {Math.floor((Date.now() - new Date(lead.createdAt).getTime()) / (1000 * 60 * 60 * 24))}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Mark Lost Dialog */}
      <Dialog open={markLostOpen} onOpenChange={setMarkLostOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark Lead as Lost/Junk</DialogTitle>
            <DialogDescription>
              Please provide a reason for marking this lead as lost. This will help improve lead quality analysis.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Reason *</Label>
              <Textarea
                placeholder="e.g., Budget mismatch, Location preference, Bought from competitor..."
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMarkLostOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleMarkLost} disabled={!lostReason.trim() || submittingLost}>
              {submittingLost ? 'Processing...' : 'Mark as Lost'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default LeadDetailPage;
