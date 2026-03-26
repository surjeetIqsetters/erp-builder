import { useState, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import {
  Users, Plus, Search, Phone, Mail, Calendar, Building2, Target,
  TrendingUp, MessageSquare, Eye, Edit, CheckCircle2,
  MoreHorizontal, MapPin, DollarSign, ArrowRight, BarChart3, Kanban, List,
  PhoneCall, FileText, Zap
} from 'lucide-react';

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
  interestedIn?: 'Purchase' | 'Investment' | 'Rental';
  propertyType?: string;
  budgetMin?: number;
  budgetMax?: number;
  preferredLocation?: string;
  preferredSize?: string;
  status: LeadStatus;
  stage: LeadStage;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  score: number;
  assignedTo?: { id: string; name: string; email: string };
  projectId?: string;
  projectName?: string;
  channelPartner?: { id: string; name: string };
  notes?: string;
  tags?: string[];
  nextFollowUp?: string;
  lastContactedAt?: string;
  createdAt: string;
  updatedAt: string;
  activities?: LeadActivity[];
  siteVisits?: SiteVisit[];
}

type LeadSource = 'WEBSITE' | 'REFERRAL' | 'WALKIN' | 'AD' | 'CALL' | 'EMAIL' | 'CHANNEL_PARTNER' | 'EVENT' | 'OTHER';
type LeadStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'SITE_VISIT' | 'NEGOTIATION' | 'BOOKED' | 'WON' | 'LOST' | 'JUNK';
type LeadStage = 'PROSPECT' | 'COLD' | 'WARM' | 'HOT';

interface LeadActivity {
  id: string;
  type: 'CALL' | 'EMAIL' | 'WHATSAPP' | 'MEETING' | 'SITE_VISIT' | 'FOLLOW_UP' | 'NOTE';
  subject: string;
  description?: string;
  outcome?: string;
  nextAction?: string;
  nextActionDate?: string;
  performedBy: string;
  createdAt: string;
}

interface SiteVisit {
  id: string;
  projectId: string;
  projectName: string;
  scheduledDate: string;
  scheduledTime: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  feedback?: string;
  rating?: number;
}

// Constants
const LEAD_SOURCES: { value: LeadSource; label: string }[] = [
  { value: 'WEBSITE', label: 'Website' },
  { value: 'REFERRAL', label: 'Referral' },
  { value: 'WALKIN', label: 'Walk-in' },
  { value: 'AD', label: 'Advertisement' },
  { value: 'CALL', label: 'Call' },
  { value: 'EMAIL', label: 'Email' },
  { value: 'CHANNEL_PARTNER', label: 'Channel Partner' },
  { value: 'EVENT', label: 'Event' },
  { value: 'OTHER', label: 'Other' },
];

const LEAD_STATUSES: { value: LeadStatus; label: string; color: string }[] = [
  { value: 'NEW', label: 'New', color: 'bg-blue-100 text-blue-700' },
  { value: 'CONTACTED', label: 'Contacted', color: 'bg-cyan-100 text-cyan-700' },
  { value: 'QUALIFIED', label: 'Qualified', color: 'bg-purple-100 text-purple-700' },
  { value: 'SITE_VISIT', label: 'Site Visit', color: 'bg-amber-100 text-amber-700' },
  { value: 'NEGOTIATION', label: 'Negotiation', color: 'bg-orange-100 text-orange-700' },
  { value: 'BOOKED', label: 'Booked', color: 'bg-green-100 text-green-700' },
  { value: 'WON', label: 'Won', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'LOST', label: 'Lost', color: 'bg-red-100 text-red-700' },
  { value: 'JUNK', label: 'Junk', color: 'bg-gray-100 text-gray-700' },
];

const LEAD_STAGES: { value: LeadStage; label: string; color: string }[] = [
  { value: 'COLD', label: 'Cold', color: 'bg-blue-500' },
  { value: 'WARM', label: 'Warm', color: 'bg-amber-500' },
  { value: 'HOT', label: 'Hot', color: 'bg-red-500' },
];

const PROJECTS = [
  { id: '1', name: 'Green Valley Heights', location: 'Whitefield' },
  { id: '2', name: 'Sunrise Residency', location: 'Sarjapur' },
  { id: '3', name: 'Prestige Lakeside', location: 'Hebbal' },
  { id: '4', name: 'Brigade Millennium', location: 'JP Nagar' },
];

const TEAM_MEMBERS = [
  { id: '1', name: 'Ravi Kumar', email: 'ravi@company.com' },
  { id: '2', name: 'Anita Singh', email: 'anita@company.com' },
  { id: '3', name: 'Vikram Patel', email: 'vikram@company.com' },
  { id: '4', name: 'Neha Gupta', email: 'neha@company.com' },
];

// Initial mock data
const INITIAL_LEADS: Lead[] = [
  {
    id: 'L001',
    name: 'Rajesh Kumar',
    email: 'rajesh.kumar@email.com',
    phone: '+91-9876543210',
    source: 'WEBSITE',
    interestedIn: 'Purchase',
    propertyType: 'Apartment',
    budgetMin: 8000000,
    budgetMax: 12000000,
    preferredLocation: 'Whitefield',
    preferredSize: '3BHK',
    status: 'SITE_VISIT',
    stage: 'HOT',
    priority: 'HIGH',
    score: 85,
    assignedTo: TEAM_MEMBERS[0],
    projectName: 'Green Valley Heights',
    notes: 'Looking for ready-to-move property. Interested in Tower A, floor 15+',
    nextFollowUp: '2024-03-20',
    lastContactedAt: '2024-03-15T10:30:00',
    createdAt: '2024-03-01T09:00:00',
    updatedAt: '2024-03-15T10:30:00',
    activities: [
      { id: 'A001', type: 'CALL', subject: 'Initial call', description: 'Discussed requirements', outcome: 'Interested', performedBy: 'Ravi Kumar', createdAt: '2024-03-01T09:00:00' },
      { id: 'A002', type: 'EMAIL', subject: 'Sent project brochure', description: 'Sent details of Green Valley Heights', performedBy: 'Ravi Kumar', createdAt: '2024-03-02T14:00:00' },
      { id: 'A003', type: 'SITE_VISIT', subject: 'Site visit scheduled', description: 'Visit scheduled for March 18', outcome: 'Scheduled', performedBy: 'Ravi Kumar', createdAt: '2024-03-10T11:00:00' },
    ],
    siteVisits: [
      { id: 'SV001', projectId: '1', projectName: 'Green Valley Heights', scheduledDate: '2024-03-18', scheduledTime: '10:00', status: 'SCHEDULED' },
    ],
  },
  {
    id: 'L002',
    name: 'Priya Sharma',
    email: 'priya.sharma@email.com',
    phone: '+91-8765432109',
    source: 'REFERRAL',
    interestedIn: 'Purchase',
    propertyType: 'Apartment',
    budgetMin: 5000000,
    budgetMax: 8000000,
    preferredLocation: 'Sarjapur',
    preferredSize: '2BHK',
    status: 'QUALIFIED',
    stage: 'WARM',
    priority: 'MEDIUM',
    score: 65,
    assignedTo: TEAM_MEMBERS[1],
    projectName: 'Sunrise Residency',
    notes: 'First-time buyer. Needs home loan assistance.',
    nextFollowUp: '2024-03-22',
    createdAt: '2024-03-05T15:00:00',
    updatedAt: '2024-03-12T16:00:00',
    activities: [
      { id: 'A004', type: 'CALL', subject: 'Qualification call', description: 'Verified budget and requirements', outcome: 'Qualified', performedBy: 'Anita Singh', createdAt: '2024-03-06T10:00:00' },
    ],
  },
  {
    id: 'L003',
    name: 'Suresh Reddy',
    email: 'suresh.reddy@email.com',
    phone: '+91-7654321098',
    source: 'CHANNEL_PARTNER',
    interestedIn: 'Investment',
    propertyType: 'Villa',
    budgetMin: 15000000,
    budgetMax: 25000000,
    preferredLocation: 'Sarjapur',
    preferredSize: '4BHK',
    status: 'NEGOTIATION',
    stage: 'HOT',
    priority: 'HIGH',
    score: 90,
    assignedTo: TEAM_MEMBERS[2],
    projectName: 'Prestige Lakeside',
    channelPartner: { id: 'CP001', name: 'Property World' },
    notes: 'Looking for investment property. Interested in multiple units.',
    nextFollowUp: '2024-03-19',
    createdAt: '2024-02-20T11:00:00',
    updatedAt: '2024-03-14T09:00:00',
    activities: [
      { id: 'A005', type: 'MEETING', subject: 'Negotiation meeting', description: 'Discussed pricing and payment terms', outcome: 'In progress', performedBy: 'Vikram Patel', createdAt: '2024-03-14T09:00:00' },
    ],
  },
  {
    id: 'L004',
    name: 'Meera Patel',
    phone: '+91-6543210987',
    source: 'WALKIN',
    interestedIn: 'Purchase',
    propertyType: 'Apartment',
    budgetMin: 6000000,
    budgetMax: 9000000,
    preferredLocation: 'JP Nagar',
    preferredSize: '2BHK',
    status: 'NEW',
    stage: 'PROSPECT',
    priority: 'MEDIUM',
    score: 45,
    projectName: 'Brigade Millennium',
    notes: 'Walk-in inquiry. Needs follow-up.',
    createdAt: '2024-03-15T14:00:00',
    updatedAt: '2024-03-15T14:00:00',
    activities: [],
  },
  {
    id: 'L005',
    name: 'Amit Verma',
    email: 'amit.verma@email.com',
    phone: '+91-5432109876',
    source: 'AD',
    interestedIn: 'Purchase',
    propertyType: 'Apartment',
    budgetMin: 4000000,
    budgetMax: 6000000,
    preferredSize: '1BHK',
    status: 'CONTACTED',
    stage: 'COLD',
    priority: 'LOW',
    score: 30,
    notes: 'Initial contact made. Low budget.',
    lastContactedAt: '2024-03-10T16:00:00',
    createdAt: '2024-03-08T09:00:00',
    updatedAt: '2024-03-10T16:00:00',
    activities: [
      { id: 'A006', type: 'CALL', subject: 'Initial call', description: 'Budget too low for current projects', outcome: 'Not qualified yet', performedBy: 'Neha Gupta', createdAt: '2024-03-10T16:00:00' },
    ],
  },
  {
    id: 'L006',
    name: 'Kavitha Nair',
    email: 'kavitha@email.com',
    phone: '+91-4321098765',
    source: 'REFERRAL',
    interestedIn: 'Purchase',
    propertyType: 'Apartment',
    budgetMin: 10000000,
    budgetMax: 15000000,
    preferredLocation: 'Hebbal',
    preferredSize: '3BHK',
    status: 'BOOKED',
    stage: 'HOT',
    priority: 'HIGH',
    score: 95,
    assignedTo: TEAM_MEMBERS[0],
    projectName: 'Prestige Lakeside',
    notes: 'Booking confirmed. Unit B-1205.',
    createdAt: '2024-02-01T10:00:00',
    updatedAt: '2024-03-12T18:00:00',
    activities: [
      { id: 'A007', type: 'NOTE', subject: 'Booking completed', description: 'Unit B-1205 booked. Token amount received.', performedBy: 'Ravi Kumar', createdAt: '2024-03-12T18:00:00' },
    ],
  },
  {
    id: 'L007',
    name: 'Deepak Joshi',
    phone: '+91-3210987654',
    source: 'CALL',
    status: 'LOST',
    stage: 'COLD',
    priority: 'LOW',
    score: 10,
    notes: 'Decided to go with competitor. Price was higher.',
    createdAt: '2024-02-15T11:00:00',
    updatedAt: '2024-03-05T14:00:00',
    activities: [],
  },
];

// Utility functions
const formatCurrency = (amount: number) => {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
};

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatDateTime = (dateStr: string) => {
  const date = new Date(dateStr);
  return `${date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} ${date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
};

const getStatusColor = (status: LeadStatus) => {
  return LEAD_STATUSES.find(s => s.value === status)?.color || 'bg-gray-100 text-gray-700';
};

const getStageColor = (stage: LeadStage) => {
  return LEAD_STAGES.find(s => s.value === stage)?.color || 'bg-gray-500';
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'HIGH': return 'text-red-600 bg-red-50';
    case 'MEDIUM': return 'text-amber-600 bg-amber-50';
    case 'LOW': return 'text-green-600 bg-green-50';
    default: return 'text-gray-600 bg-gray-50';
  }
};

// Main App Component
export default function App() {
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [activeView, setActiveView] = useState<'dashboard' | 'list' | 'kanban' | 'detail'>('dashboard');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  // Dialogs
  const [createLeadOpen, setCreateLeadOpen] = useState(false);
  const [addActivityOpen, setAddActivityOpen] = useState(false);
  const [scheduleVisitOpen, setScheduleVisitOpen] = useState(false);
  
  // Forms
  const [newLead, setNewLead] = useState<Partial<Lead>>({
    source: 'WEBSITE',
    status: 'NEW',
    stage: 'PROSPECT',
    priority: 'MEDIUM',
    score: 0,
  });
  
  const [newActivity, setNewActivity] = useState({
    type: 'CALL' as LeadActivity['type'],
    subject: '',
    description: '',
    outcome: '',
    nextAction: '',
    nextActionDate: '',
  });
  
  const [newVisit, setNewVisit] = useState({
    projectId: '',
    scheduledDate: '',
    scheduledTime: '',
  });

  // Filter leads
  const filteredLeads = useMemo(() => {
    return leads.filter(lead => {
      const matchesSearch = search === '' || 
        lead.name.toLowerCase().includes(search.toLowerCase()) ||
        lead.phone.includes(search) ||
        lead.email?.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
      const matchesStage = stageFilter === 'all' || lead.stage === stageFilter;
      const matchesSource = sourceFilter === 'all' || lead.source === sourceFilter;
      return matchesSearch && matchesStatus && matchesStage && matchesSource;
    });
  }, [leads, search, statusFilter, stageFilter, sourceFilter]);

  // Statistics
  const stats = useMemo(() => ({
    total: leads.length,
    newCount: leads.filter(l => l.status === 'NEW').length,
    hotCount: leads.filter(l => l.stage === 'HOT').length,
    siteVisitCount: leads.filter(l => l.status === 'SITE_VISIT').length,
    bookedCount: leads.filter(l => l.status === 'BOOKED' || l.status === 'WON').length,
    conversionRate: leads.length > 0 ? Math.round((leads.filter(l => l.status === 'BOOKED' || l.status === 'WON').length / leads.length) * 100) : 0,
  }), [leads]);

  // Handlers
  const handleCreateLead = useCallback(() => {
    const lead: Lead = {
      id: `L${String(leads.length + 1).padStart(3, '0')}`,
      name: newLead.name || '',
      email: newLead.email,
      phone: newLead.phone || '',
      source: newLead.source as LeadSource || 'WEBSITE',
      status: 'NEW',
      stage: 'PROSPECT',
      priority: newLead.priority as 'HIGH' | 'MEDIUM' | 'LOW' || 'MEDIUM',
      score: 0,
      projectName: newLead.projectName,
      notes: newLead.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      activities: [],
    };
    setLeads([lead, ...leads]);
    setCreateLeadOpen(false);
    setNewLead({ source: 'WEBSITE', status: 'NEW', stage: 'PROSPECT', priority: 'MEDIUM', score: 0 });
  }, [leads, newLead]);

  const handleUpdateLeadStatus = useCallback((leadId: string, status: LeadStatus) => {
    setLeads(leads.map(l => l.id === leadId ? { ...l, status, updatedAt: new Date().toISOString() } : l));
    if (selectedLead?.id === leadId) {
      setSelectedLead({ ...selectedLead, status });
    }
  }, [leads, selectedLead]);

  const handleUpdateLeadStage = useCallback((leadId: string, stage: LeadStage) => {
    setLeads(leads.map(l => l.id === leadId ? { ...l, stage, updatedAt: new Date().toISOString() } : l));
    if (selectedLead?.id === leadId) {
      setSelectedLead({ ...selectedLead, stage });
    }
  }, [leads, selectedLead]);

  const handleAddActivity = useCallback(() => {
    if (!selectedLead || !newActivity.subject) return;
    const activity: LeadActivity = {
      id: `A${Date.now()}`,
      type: newActivity.type,
      subject: newActivity.subject,
      description: newActivity.description,
      outcome: newActivity.outcome,
      nextAction: newActivity.nextAction,
      nextActionDate: newActivity.nextActionDate,
      performedBy: 'Current User',
      createdAt: new Date().toISOString(),
    };
    setLeads(leads.map(l => l.id === selectedLead.id 
      ? { ...l, activities: [activity, ...(l.activities || [])], lastContactedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      : l
    ));
    setSelectedLead({ ...selectedLead, activities: [activity, ...(selectedLead.activities || [])] });
    setAddActivityOpen(false);
    setNewActivity({ type: 'CALL', subject: '', description: '', outcome: '', nextAction: '', nextActionDate: '' });
  }, [leads, selectedLead, newActivity]);

  const handleScheduleVisit = useCallback(() => {
    if (!selectedLead || !newVisit.projectId || !newVisit.scheduledDate) return;
    const project = PROJECTS.find(p => p.id === newVisit.projectId);
    const visit: SiteVisit = {
      id: `SV${Date.now()}`,
      projectId: newVisit.projectId,
      projectName: project?.name || '',
      scheduledDate: newVisit.scheduledDate,
      scheduledTime: newVisit.scheduledTime || '10:00',
      status: 'SCHEDULED',
    };
    setLeads(leads.map(l => l.id === selectedLead.id 
      ? { ...l, siteVisits: [visit, ...(l.siteVisits || [])], status: 'SITE_VISIT', updatedAt: new Date().toISOString() }
      : l
    ));
    setSelectedLead(prev => prev ? { ...prev, siteVisits: [visit, ...(prev.siteVisits || [])], status: 'SITE_VISIT' } : prev);
    setScheduleVisitOpen(false);
    setNewVisit({ projectId: '', scheduledDate: '', scheduledTime: '' });
  }, [leads, selectedLead, newVisit]);

  // Render Dashboard
  const renderDashboard = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <Card>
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
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">New</p>
                <p className="text-2xl font-bold text-blue-600">{stats.newCount}</p>
              </div>
              <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-blue-600 font-bold text-sm">N</span>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Hot Leads</p>
                <p className="text-2xl font-bold text-red-600">{stats.hotCount}</p>
              </div>
              <Zap className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Site Visits</p>
                <p className="text-2xl font-bold text-amber-600">{stats.siteVisitCount}</p>
              </div>
              <MapPin className="h-8 w-8 text-amber-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Booked</p>
                <p className="text-2xl font-bold text-green-600">{stats.bookedCount}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Conversion</p>
                <p className="text-2xl font-bold text-purple-600">{stats.conversionRate}%</p>
              </div>
              <TrendingUp className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pipeline & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pipeline Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Lead Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {LEAD_STAGES.map(stage => {
                const stageLeads = leads.filter(l => l.stage === stage.value);
                const percentage = stats.total > 0 ? (stageLeads.length / stats.total) * 100 : 0;
                return (
                  <div key={stage.value} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${stage.color}`} />
                        <span className="font-medium">{stage.label}</span>
                      </div>
                      <span className="text-muted-foreground">{stageLeads.length} leads</span>
                    </div>
                    <Progress value={percentage} className="h-2" />
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Hot Leads */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Hot Leads</CardTitle>
            <CardDescription>Leads requiring immediate attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {leads.filter(l => l.stage === 'HOT' && l.status !== 'BOOKED' && l.status !== 'WON').slice(0, 5).map(lead => (
                <div 
                  key={lead.id} 
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent cursor-pointer transition-colors"
                  onClick={() => { setSelectedLead(lead); setActiveView('detail'); }}
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-red-100 text-red-600">{lead.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-sm">{lead.name}</p>
                      <p className="text-xs text-muted-foreground">{lead.projectName || lead.source}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge className={getStatusColor(lead.status)}>{lead.status}</Badge>
                    {lead.budgetMax && (
                      <p className="text-xs text-muted-foreground mt-1">{formatCurrency(lead.budgetMax)}</p>
                    )}
                  </div>
                </div>
              ))}
              {leads.filter(l => l.stage === 'HOT' && l.status !== 'BOOKED' && l.status !== 'WON').length === 0 && (
                <p className="text-center text-muted-foreground py-4">No hot leads</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Source Distribution & Team Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Lead Sources</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {LEAD_SOURCES.map(source => {
                const count = leads.filter(l => l.source === source.value).length;
                const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;
                return (
                  <div key={source.value} className="flex items-center justify-between">
                    <span className="text-sm">{source.label}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-gray-100 rounded-full h-2">
                        <div className="bg-blue-500 h-2 rounded-full transition-all" style={{ width: `${percentage}%` }} />
                      </div>
                      <span className="text-sm font-medium w-8">{count}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Team Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {TEAM_MEMBERS.map(member => {
                const memberLeads = leads.filter(l => l.assignedTo?.id === member.id);
                const converted = memberLeads.filter(l => l.status === 'BOOKED' || l.status === 'WON').length;
                return (
                  <div key={member.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="text-xs">{member.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">{member.name}</p>
                        <p className="text-xs text-muted-foreground">{memberLeads.length} leads</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{converted} converted</p>
                      <p className="text-xs text-muted-foreground">{memberLeads.length > 0 ? Math.round((converted / memberLeads.length) * 100) : 0}% rate</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  // Render List View
  const renderListView = () => (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {LEAD_STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={stageFilter} onValueChange={setStageFilter}>
          <SelectTrigger className="w-32"><SelectValue placeholder="Stage" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Stage</SelectItem>
            {LEAD_STAGES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sourceFilter} onValueChange={setSourceFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Source" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sources</SelectItem>
            {LEAD_SOURCES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Leads Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Lead</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Project</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Budget</TableHead>
              <TableHead>Assigned To</TableHead>
              <TableHead>Follow Up</TableHead>
              <TableHead className="w-12"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLeads.map(lead => (
              <TableRow key={lead.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setSelectedLead(lead); setActiveView('detail'); }}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className={`text-xs ${getPriorityColor(lead.priority)}`}>{lead.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-sm">{lead.name}</p>
                      <p className="text-xs text-muted-foreground">{lead.phone}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell><Badge variant="outline">{lead.source}</Badge></TableCell>
                <TableCell className="text-sm">{lead.projectName || '-'}</TableCell>
                <TableCell><Badge className={getStatusColor(lead.status)}>{lead.status}</Badge></TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${getStageColor(lead.stage)}`} />
                    <span className="text-sm">{lead.stage}</span>
                  </div>
                </TableCell>
                <TableCell className="text-sm">{lead.budgetMax ? formatCurrency(lead.budgetMax) : '-'}</TableCell>
                <TableCell className="text-sm">{lead.assignedTo?.name || '-'}</TableCell>
                <TableCell className="text-sm">{lead.nextFollowUp ? formatDate(lead.nextFollowUp) : '-'}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" onClick={e => e.stopPropagation()}><MoreHorizontal className="h-4 w-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => { setSelectedLead(lead); setActiveView('detail'); }}><Eye className="h-4 w-4 mr-2" />View Details</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => { setSelectedLead(lead); }}><Eye className="h-4 w-4 mr-2" />View Lead</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => { setSelectedLead(lead); setAddActivityOpen(true); }}><PhoneCall className="h-4 w-4 mr-2" />Log Activity</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => { setSelectedLead(lead); setScheduleVisitOpen(true); }}><Calendar className="h-4 w-4 mr-2" />Schedule Visit</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );

  // Render Kanban View
  const renderKanbanView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {['PROSPECT', 'COLD', 'WARM', 'HOT'].map(stage => {
        const stageLeads = leads.filter(l => l.stage === stage);
        const stageInfo = LEAD_STAGES.find(s => s.value === stage);
        return (
          <div key={stage} className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${stageInfo?.color}`} />
                <h3 className="font-semibold text-sm">{stageInfo?.label}</h3>
                <Badge variant="secondary" className="text-xs">{stageLeads.length}</Badge>
              </div>
            </div>
            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {stageLeads.map(lead => (
                <Card 
                  key={lead.id} 
                  className="p-3 cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => { setSelectedLead(lead); setActiveView('detail'); }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium text-sm">{lead.name}</p>
                      <p className="text-xs text-muted-foreground">{lead.phone}</p>
                    </div>
                    <Badge className={getPriorityColor(lead.priority)} variant="outline">{lead.priority}</Badge>
                  </div>
                  {lead.projectName && (
                    <p className="text-xs text-muted-foreground mb-2"><Building2 className="h-3 w-3 inline mr-1" />{lead.projectName}</p>
                  )}
                  {lead.budgetMax && (
                    <p className="text-xs font-medium"><DollarSign className="h-3 w-3 inline mr-1" />{formatCurrency(lead.budgetMax)}</p>
                  )}
                  <div className="flex items-center justify-between mt-3 pt-2 border-t">
                    <Badge className={getStatusColor(lead.status)} variant="outline">{lead.status}</Badge>
                    {lead.nextFollowUp && (
                      <span className="text-xs text-muted-foreground"><Calendar className="h-3 w-3 inline mr-1" />{formatDate(lead.nextFollowUp)}</span>
                    )}
                  </div>
                </Card>
              ))}
              {stageLeads.length === 0 && (
                <div className="text-center py-8 text-muted-foreground text-sm border border-dashed rounded-lg">
                  No leads
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  // Render Detail View
  const renderDetailView = () => {
    if (!selectedLead) return null;
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setActiveView('list')}><ArrowRight className="h-4 w-4 rotate-180" /></Button>
            <Avatar className="h-12 w-12">
              <AvatarFallback className={getPriorityColor(selectedLead.priority)}>{selectedLead.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div>
              <h2 className="text-xl font-bold">{selectedLead.name}</h2>
              <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
                <Phone className="h-3 w-3" />{selectedLead.phone}
                {selectedLead.email && <><Mail className="h-3 w-3 ml-2" />{selectedLead.email}</>}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setAddActivityOpen(true)}><PhoneCall className="h-4 w-4 mr-2" />Log Activity</Button>
            <Button variant="outline" onClick={() => setScheduleVisitOpen(true)}><Calendar className="h-4 w-4 mr-2" />Schedule Visit</Button>
            <Button onClick={() => setActiveView('detail')}><Edit className="h-4 w-4 mr-2" />Edit</Button>
          </div>
        </div>

        {/* Status & Stage */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Status:</span>
            <Select value={selectedLead.status} onValueChange={v => handleUpdateLeadStatus(selectedLead.id, v as LeadStatus)}>
              <SelectTrigger className="w-40 h-8"><SelectValue /></SelectTrigger>
              <SelectContent>
                {LEAD_STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Stage:</span>
            <Select value={selectedLead.stage} onValueChange={v => handleUpdateLeadStage(selectedLead.id, v as LeadStage)}>
              <SelectTrigger className="w-32 h-8"><SelectValue /></SelectTrigger>
              <SelectContent>
                {LEAD_STAGES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Badge className={getPriorityColor(selectedLead.priority)}>{selectedLead.priority} Priority</Badge>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Score:</span>
            <Progress value={selectedLead.score} className="w-24 h-2" />
            <span className="text-sm font-medium">{selectedLead.score}</span>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="overview">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="activity">Activity ({selectedLead.activities?.length || 0})</TabsTrigger>
            <TabsTrigger value="visits">Site Visits ({selectedLead.siteVisits?.length || 0})</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader><CardTitle className="text-base">Lead Information</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between"><span className="text-sm text-muted-foreground">Source</span><Badge variant="outline">{selectedLead.source}</Badge></div>
                  <div className="flex justify-between"><span className="text-sm text-muted-foreground">Interested In</span><span className="text-sm">{selectedLead.interestedIn || '-'}</span></div>
                  <div className="flex justify-between"><span className="text-sm text-muted-foreground">Property Type</span><span className="text-sm">{selectedLead.propertyType || '-'}</span></div>
                  <div className="flex justify-between"><span className="text-sm text-muted-foreground">Budget</span><span className="text-sm font-medium">{selectedLead.budgetMin && selectedLead.budgetMax ? `${formatCurrency(selectedLead.budgetMin)} - ${formatCurrency(selectedLead.budgetMax)}` : '-'}</span></div>
                  <div className="flex justify-between"><span className="text-sm text-muted-foreground">Preferred Size</span><span className="text-sm">{selectedLead.preferredSize || '-'}</span></div>
                  <div className="flex justify-between"><span className="text-sm text-muted-foreground">Location</span><span className="text-sm">{selectedLead.preferredLocation || '-'}</span></div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">Assignment & Tracking</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between"><span className="text-sm text-muted-foreground">Assigned To</span><span className="text-sm">{selectedLead.assignedTo?.name || 'Unassigned'}</span></div>
                  <div className="flex justify-between"><span className="text-sm text-muted-foreground">Project</span><span className="text-sm">{selectedLead.projectName || '-'}</span></div>
                  <div className="flex justify-between"><span className="text-sm text-muted-foreground">Channel Partner</span><span className="text-sm">{selectedLead.channelPartner?.name || '-'}</span></div>
                  <div className="flex justify-between"><span className="text-sm text-muted-foreground">Next Follow-up</span><span className="text-sm">{selectedLead.nextFollowUp ? formatDate(selectedLead.nextFollowUp) : '-'}</span></div>
                  <div className="flex justify-between"><span className="text-sm text-muted-foreground">Last Contacted</span><span className="text-sm">{selectedLead.lastContactedAt ? formatDateTime(selectedLead.lastContactedAt) : '-'}</span></div>
                  <div className="flex justify-between"><span className="text-sm text-muted-foreground">Created</span><span className="text-sm">{formatDate(selectedLead.createdAt)}</span></div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="activity" className="space-y-4">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setAddActivityOpen(true)}><Plus className="h-4 w-4 mr-2" />Add Activity</Button>
            </div>
            <div className="space-y-4">
              {selectedLead.activities?.map(activity => (
                <Card key={activity.id}>
                  <CardContent className="pt-4">
                    <div className="flex items-start gap-4">
                      <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900">
                        {activity.type === 'CALL' && <PhoneCall className="h-4 w-4 text-blue-600" />}
                        {activity.type === 'EMAIL' && <Mail className="h-4 w-4 text-blue-600" />}
                        {activity.type === 'MEETING' && <Users className="h-4 w-4 text-blue-600" />}
                        {activity.type === 'SITE_VISIT' && <MapPin className="h-4 w-4 text-blue-600" />}
                        {activity.type === 'NOTE' && <FileText className="h-4 w-4 text-blue-600" />}
                        {activity.type === 'WHATSAPP' && <MessageSquare className="h-4 w-4 text-blue-600" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium">{activity.subject}</h4>
                          <span className="text-xs text-muted-foreground">{formatDateTime(activity.createdAt)}</span>
                        </div>
                        {activity.description && <p className="text-sm text-muted-foreground mt-1">{activity.description}</p>}
                        {activity.outcome && <p className="text-sm mt-1"><span className="font-medium">Outcome:</span> {activity.outcome}</p>}
                        <p className="text-xs text-muted-foreground mt-2">by {activity.performedBy}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {(!selectedLead.activities || selectedLead.activities.length === 0) && (
                <p className="text-center text-muted-foreground py-8">No activities recorded yet</p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="visits" className="space-y-4">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setScheduleVisitOpen(true)}><Plus className="h-4 w-4 mr-2" />Schedule Visit</Button>
            </div>
            <div className="space-y-4">
              {selectedLead.siteVisits?.map(visit => (
                <Card key={visit.id}>
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">{visit.projectName}</h4>
                        <p className="text-sm text-muted-foreground"><Calendar className="h-3 w-3 inline mr-1" />{formatDate(visit.scheduledDate)} at {visit.scheduledTime}</p>
                      </div>
                      <Badge variant={visit.status === 'COMPLETED' ? 'default' : 'outline'}>{visit.status}</Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {(!selectedLead.siteVisits || selectedLead.siteVisits.length === 0) && (
                <p className="text-center text-muted-foreground py-8">No site visits scheduled</p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="notes" className="space-y-4">
            <Card>
              <CardContent className="pt-4">
                <Textarea value={selectedLead.notes || ''} placeholder="Add notes about this lead..." rows={6} readOnly />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-white dark:bg-gray-950 sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-4">
              <h1 className="text-lg font-bold flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-600" />
                Lead Management
              </h1>
              <nav className="flex items-center gap-1">
                <Button variant={activeView === 'dashboard' ? 'default' : 'ghost'} size="sm" onClick={() => setActiveView('dashboard')}>
                  <BarChart3 className="h-4 w-4 mr-1" /> Dashboard
                </Button>
                <Button variant={activeView === 'list' ? 'default' : 'ghost'} size="sm" onClick={() => setActiveView('list')}>
                  <List className="h-4 w-4 mr-1" /> List
                </Button>
                <Button variant={activeView === 'kanban' ? 'default' : 'ghost'} size="sm" onClick={() => setActiveView('kanban')}>
                  <Kanban className="h-4 w-4 mr-1" /> Kanban
                </Button>
              </nav>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={() => setCreateLeadOpen(true)}>
                <Plus className="h-4 w-4 mr-1" /> Add Lead
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {activeView === 'dashboard' && renderDashboard()}
        {activeView === 'list' && renderListView()}
        {activeView === 'kanban' && renderKanbanView()}
        {activeView === 'detail' && renderDetailView()}
      </main>

      {/* Create Lead Dialog */}
      <Dialog open={createLeadOpen} onOpenChange={setCreateLeadOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create New Lead</DialogTitle>
            <DialogDescription>Enter the lead details below</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Name *</Label>
                <Input value={newLead.name || ''} onChange={e => setNewLead({ ...newLead, name: e.target.value })} placeholder="Full name" />
              </div>
              <div>
                <Label>Phone *</Label>
                <Input value={newLead.phone || ''} onChange={e => setNewLead({ ...newLead, phone: e.target.value })} placeholder="+91-XXXXXXXXXX" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Email</Label>
                <Input type="email" value={newLead.email || ''} onChange={e => setNewLead({ ...newLead, email: e.target.value })} placeholder="email@example.com" />
              </div>
              <div>
                <Label>Source *</Label>
                <Select value={newLead.source as string} onValueChange={v => setNewLead({ ...newLead, source: v as LeadSource })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {LEAD_SOURCES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Project</Label>
                <Select value={newLead.projectName || ''} onValueChange={v => setNewLead({ ...newLead, projectName: v })}>
                  <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                  <SelectContent>
                    {PROJECTS.map(p => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Priority</Label>
                <Select value={newLead.priority as string} onValueChange={v => setNewLead({ ...newLead, priority: v as 'HIGH' | 'MEDIUM' | 'LOW' })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="LOW">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea value={newLead.notes || ''} onChange={e => setNewLead({ ...newLead, notes: e.target.value })} placeholder="Additional notes..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateLeadOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateLead} disabled={!newLead.name || !newLead.phone}>Create Lead</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Activity Dialog */}
      <Dialog open={addActivityOpen} onOpenChange={setAddActivityOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Activity</DialogTitle>
            <DialogDescription>Record a call, meeting, or other activity</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label>Type</Label>
              <Select value={newActivity.type} onValueChange={v => setNewActivity({ ...newActivity, type: v as LeadActivity['type'] })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CALL">Call</SelectItem>
                  <SelectItem value="EMAIL">Email</SelectItem>
                  <SelectItem value="MEETING">Meeting</SelectItem>
                  <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
                  <SelectItem value="NOTE">Note</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Subject *</Label>
              <Input value={newActivity.subject} onChange={e => setNewActivity({ ...newActivity, subject: e.target.value })} placeholder="Activity subject" />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={newActivity.description} onChange={e => setNewActivity({ ...newActivity, description: e.target.value })} placeholder="Details..." rows={3} />
            </div>
            <div>
              <Label>Outcome</Label>
              <Input value={newActivity.outcome} onChange={e => setNewActivity({ ...newActivity, outcome: e.target.value })} placeholder="e.g., Interested, Not interested, Callback requested" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Next Action</Label>
                <Input value={newActivity.nextAction} onChange={e => setNewActivity({ ...newActivity, nextAction: e.target.value })} placeholder="e.g., Follow up call" />
              </div>
              <div>
                <Label>Next Action Date</Label>
                <Input type="date" value={newActivity.nextActionDate} onChange={e => setNewActivity({ ...newActivity, nextActionDate: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddActivityOpen(false)}>Cancel</Button>
            <Button onClick={handleAddActivity} disabled={!newActivity.subject}>Save Activity</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Schedule Site Visit Dialog */}
      <Dialog open={scheduleVisitOpen} onOpenChange={setScheduleVisitOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Site Visit</DialogTitle>
            <DialogDescription>Book a site visit for the lead</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label>Project *</Label>
              <Select value={newVisit.projectId} onValueChange={v => setNewVisit({ ...newVisit, projectId: v })}>
                <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                <SelectContent>
                  {PROJECTS.map(p => <SelectItem key={p.id} value={p.id}>{p.name} - {p.location}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Date *</Label>
                <Input type="date" value={newVisit.scheduledDate} onChange={e => setNewVisit({ ...newVisit, scheduledDate: e.target.value })} />
              </div>
              <div>
                <Label>Time</Label>
                <Input type="time" value={newVisit.scheduledTime} onChange={e => setNewVisit({ ...newVisit, scheduledTime: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleVisitOpen(false)}>Cancel</Button>
            <Button onClick={handleScheduleVisit} disabled={!newVisit.projectId || !newVisit.scheduledDate}>Schedule Visit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
