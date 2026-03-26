'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Users, Plus, Search, Phone, Mail, Calendar, Building2, Target,
  TrendingUp, MessageSquare, Eye, Edit, Clock, CheckCircle2,
  XCircle, AlertCircle, UserPlus, Send, MoreHorizontal, Loader2
} from 'lucide-react';
import { useLeads, useDashboardStats } from '@/hooks/use-erp-api';

interface Lead {
  id: string;
  name: string;
  email?: string;
  phone: string;
  status: 'NEW' | 'CONTACTED' | 'INTERESTED' | 'SITE_VISIT' | 'NEGOTIATION' | 'BOOKED' | 'LOST' | 'JUNK';
  stage: 'PROSPECT' | 'QUALIFIED' | 'HOT' | 'WARM' | 'COLD';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  source: string;
  project?: string;
  budgetMin?: number;
  budgetMax?: number;
  preferredSize?: string;
  notes?: string;
  nextFollowUp?: string;
  lastContactedAt?: string;
  createdAt: string;
}

const MOCK_LEADS: Lead[] = [
  {
    id: '1',
    name: 'Rajesh Kumar',
    email: 'rajesh.kumar@email.com',
    phone: '+91-98765-43210',
    status: 'SITE_VISIT',
    stage: 'HOT',
    priority: 'HIGH',
    source: 'Website',
    project: 'Green Valley',
    budgetMin: 8000000,
    budgetMax: 12000000,
    preferredSize: '3BHK',
    notes: 'Looking for ready-to-move property. Interested in Tower A.',
    nextFollowUp: '2024-03-15',
    createdAt: '2024-03-01',
  },
  {
    id: '2',
    name: 'Priya Sharma',
    email: 'priya.sharma@email.com',
    phone: '+91-87654-32109',
    status: 'INTERESTED',
    stage: 'WARM',
    priority: 'MEDIUM',
    source: 'Referral',
    project: 'Sunrise Heights',
    budgetMin: 5000000,
    budgetMax: 8000000,
    preferredSize: '2BHK',
    notes: 'First-time buyer, needs home loan assistance.',
    nextFollowUp: '2024-03-16',
    createdAt: '2024-03-02',
  },
  {
    id: '3',
    name: 'Amit Patel',
    email: 'amit.patel@email.com',
    phone: '+91-76543-21098',
    status: 'NEW',
    stage: 'PROSPECT',
    priority: 'MEDIUM',
    source: 'Walk-in',
    project: 'Urban Oasis',
    budgetMin: 10000000,
    budgetMax: 15000000,
    preferredSize: '3BHK',
    createdAt: '2024-03-10',
  },
  {
    id: '4',
    name: 'Sunita Reddy',
    email: 'sunita.reddy@email.com',
    phone: '+91-65432-10987',
    status: 'NEGOTIATION',
    stage: 'HOT',
    priority: 'HIGH',
    source: 'Channel Partner',
    project: 'Green Valley',
    budgetMin: 12000000,
    budgetMax: 15000000,
    preferredSize: '4BHK',
    notes: 'NRI client, looking for premium unit. Price negotiation ongoing.',
    nextFollowUp: '2024-03-14',
    createdAt: '2024-02-20',
  },
  {
    id: '5',
    name: 'Vikram Singh',
    email: 'vikram.singh@email.com',
    phone: '+91-54321-09876',
    status: 'LOST',
    stage: 'COLD',
    priority: 'LOW',
    source: 'Website',
    project: 'Sunrise Heights',
    notes: 'Purchased from competitor. Budget constraints.',
    createdAt: '2024-02-15',
  },
];

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  NEW: { label: 'New', color: 'bg-blue-500' },
  CONTACTED: { label: 'Contacted', color: 'bg-cyan-500' },
  INTERESTED: { label: 'Interested', color: 'bg-purple-500' },
  SITE_VISIT: { label: 'Site Visit', color: 'bg-orange-500' },
  NEGOTIATION: { label: 'Negotiation', color: 'bg-yellow-500' },
  BOOKED: { label: 'Booked', color: 'bg-green-500' },
  LOST: { label: 'Lost', color: 'bg-red-500' },
  JUNK: { label: 'Junk', color: 'bg-gray-500' },
};

const STAGE_CONFIG: Record<string, { label: string; color: string }> = {
  PROSPECT: { label: 'Prospect', color: 'bg-gray-500' },
  QUALIFIED: { label: 'Qualified', color: 'bg-blue-500' },
  HOT: { label: 'Hot', color: 'bg-red-500' },
  WARM: { label: 'Warm', color: 'bg-orange-500' },
  COLD: { label: 'Cold', color: 'bg-blue-300' },
};

export function MyLeadsPage() {
  const [localLeads, setLocalLeads] = useState<Lead[]>([]);
  const [useRealData, setUseRealData] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  // Fetch real data from API
  const { data: leadsData, isLoading } = useLeads({
    status: statusFilter !== 'all' ? statusFilter : undefined,
    limit: 50,
  });
  const { data: dashboardStats } = useDashboardStats();

  // Update leads when API data loads
  useEffect(() => {
    if (leadsData?.leads) {
      const mappedLeads: Lead[] = leadsData.leads.map((l: any) => ({
        id: l.id,
        name: l.name,
        email: l.email,
        phone: l.phone || '',
        status: l.status || 'NEW',
        stage: l.stage || 'PROSPECT',
        priority: l.priority || 'MEDIUM',
        source: l.source || 'Unknown',
        project: l.projectName || l.project?.name,
        budgetMin: l.budgetMin,
        budgetMax: l.budgetMax,
        preferredSize: l.preferredSize,
        notes: l.notes,
        nextFollowUp: l.nextFollowUp,
        lastContactedAt: l.lastContactedAt,
        createdAt: l.createdAt,
      }));
      setLocalLeads(mappedLeads);
      setUseRealData(true);
    }
  }, [leadsData]);

  // Use real data or fallback to mock
  const leads = useRealData ? localLeads : MOCK_LEADS;
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    source: '',
    project: '',
    budgetMin: '',
    budgetMax: '',
    preferredSize: '',
    notes: '',
  });

  const filteredLeads = leads.filter(lead => {
    const matchesSearch = lead.name.toLowerCase().includes(search.toLowerCase()) ||
      lead.phone.includes(search) ||
      lead.email?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleCreateLead = () => {
    const newLead: Lead = {
      id: String(Date.now()),
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      status: 'NEW',
      stage: 'PROSPECT',
      priority: 'MEDIUM',
      source: formData.source,
      project: formData.project,
      budgetMin: formData.budgetMin ? parseInt(formData.budgetMin) : undefined,
      budgetMax: formData.budgetMax ? parseInt(formData.budgetMax) : undefined,
      preferredSize: formData.preferredSize,
      notes: formData.notes,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setLocalLeads([newLead, ...leads]);
    setCreateDialogOpen(false);
    setFormData({ name: '', email: '', phone: '', source: '', project: '', budgetMin: '', budgetMax: '', preferredSize: '', notes: '' });
  };

  // Stats
  const stats = {
    total: leads.length,
    hot: leads.filter(l => l.stage === 'HOT').length,
    warm: leads.filter(l => l.stage === 'WARM').length,
    new: leads.filter(l => l.status === 'NEW').length,
    followUpToday: leads.filter(l => l.nextFollowUp === new Date().toISOString().split('T')[0]).length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">My Leads</h2>
          <p className="text-muted-foreground">Manage your sales leads and follow-ups</p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Lead
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create New Lead</DialogTitle>
              <DialogDescription>Add a new lead to your pipeline</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Name *</Label>
                  <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="Full name" />
                </div>
                <div className="space-y-2">
                  <Label>Phone *</Label>
                  <Input value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} placeholder="+91-98765-43210" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} placeholder="email@example.com" />
                </div>
                <div className="space-y-2">
                  <Label>Source</Label>
                  <Select value={formData.source} onValueChange={v => setFormData({ ...formData, source: v })}>
                    <SelectTrigger><SelectValue placeholder="Select source" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Website">Website</SelectItem>
                      <SelectItem value="Walk-in">Walk-in</SelectItem>
                      <SelectItem value="Referral">Referral</SelectItem>
                      <SelectItem value="Channel Partner">Channel Partner</SelectItem>
                      <SelectItem value="Social Media">Social Media</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Project</Label>
                <Select value={formData.project} onValueChange={v => setFormData({ ...formData, project: v })}>
                  <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Green Valley">Green Valley</SelectItem>
                    <SelectItem value="Sunrise Heights">Sunrise Heights</SelectItem>
                    <SelectItem value="Urban Oasis">Urban Oasis</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Budget Min</Label>
                  <Input type="number" value={formData.budgetMin} onChange={e => setFormData({ ...formData, budgetMin: e.target.value })} placeholder="5000000" />
                </div>
                <div className="space-y-2">
                  <Label>Budget Max</Label>
                  <Input type="number" value={formData.budgetMax} onChange={e => setFormData({ ...formData, budgetMax: e.target.value })} placeholder="10000000" />
                </div>
                <div className="space-y-2">
                  <Label>Preferred Size</Label>
                  <Select value={formData.preferredSize} onValueChange={v => setFormData({ ...formData, preferredSize: v })}>
                    <SelectTrigger><SelectValue placeholder="Size" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1BHK">1BHK</SelectItem>
                      <SelectItem value="2BHK">2BHK</SelectItem>
                      <SelectItem value="3BHK">3BHK</SelectItem>
                      <SelectItem value="4BHK">4BHK</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} placeholder="Additional notes..." rows={3} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleCreateLead}>Create Lead</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Users className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Leads</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Target className="h-8 w-8 text-red-600" />
              <div>
                <p className="text-sm text-muted-foreground">Hot Leads</p>
                <p className="text-2xl font-bold">{stats.hot}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-orange-600" />
              <div>
                <p className="text-sm text-muted-foreground">Warm Leads</p>
                <p className="text-2xl font-bold">{stats.warm}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-8 w-8 text-cyan-600" />
              <div>
                <p className="text-sm text-muted-foreground">New Leads</p>
                <p className="text-2xl font-bold">{stats.new}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-purple-600" />
              <div>
                <p className="text-sm text-muted-foreground">Follow-ups Today</p>
                <p className="text-2xl font-bold">{stats.followUpToday}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, phone, or email..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                  <SelectItem key={key} value={key}>{config.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-1 border rounded-lg p-1">
              <Button variant={viewMode === 'table' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('table')}>Table</Button>
              <Button variant={viewMode === 'kanban' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('kanban')}>Kanban</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Leads Table */}
      {viewMode === 'table' && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lead</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Budget</TableHead>
                  <TableHead>Follow-up</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLeads.map(lead => (
                  <TableRow key={lead.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setSelectedLead(lead); setDetailDialogOpen(true); }}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback className="bg-purple-100 text-purple-600">
                            {lead.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{lead.name}</p>
                          <p className="text-sm text-muted-foreground">{lead.phone}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={`${STATUS_CONFIG[lead.status].color} text-white`}>
                        {STATUS_CONFIG[lead.status].label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{STAGE_CONFIG[lead.stage].label}</Badge>
                    </TableCell>
                    <TableCell>{lead.project || '-'}</TableCell>
                    <TableCell>
                      {lead.budgetMin && lead.budgetMax ? (
                        <span className="text-sm">
                          {formatCurrency(lead.budgetMin)} - {formatCurrency(lead.budgetMax)}
                        </span>
                      ) : '-'}
                    </TableCell>
                    <TableCell>
                      {lead.nextFollowUp ? (
                        <span className="text-sm">{new Date(lead.nextFollowUp).toLocaleDateString()}</span>
                      ) : '-'}
                    </TableCell>
                    <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon"><Phone className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon"><Mail className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon"><Eye className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Kanban View */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {Object.entries(STAGE_CONFIG).map(([stage, config]) => (
            <div key={stage} className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">{config.label}</h3>
                <Badge variant="secondary">{leads.filter(l => l.stage === stage).length}</Badge>
              </div>
              <div className="space-y-2">
                {leads.filter(l => l.stage === stage).map(lead => (
                  <Card key={lead.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => { setSelectedLead(lead); setDetailDialogOpen(true); }}>
                    <CardContent className="p-3">
                      <div className="flex items-center gap-2 mb-2">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs">{lead.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                        </Avatar>
                        <span className="font-medium text-sm">{lead.name}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">{lead.project}</p>
                      <div className="flex items-center justify-between">
                        <Badge className={`${STATUS_CONFIG[lead.status].color} text-white text-xs`}>
                          {STATUS_CONFIG[lead.status].label}
                        </Badge>
                        <span className="text-xs text-muted-foreground">{lead.preferredSize}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lead Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Avatar>
                <AvatarFallback>{selectedLead?.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
              </Avatar>
              {selectedLead?.name}
            </DialogTitle>
            <DialogDescription>Lead details and activity</DialogDescription>
          </DialogHeader>
          {selectedLead && (
            <Tabs defaultValue="overview">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="activity">Activity</TabsTrigger>
                <TabsTrigger value="notes">Notes</TabsTrigger>
              </TabsList>
              <TabsContent value="overview" className="space-y-4 pt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Phone</p>
                    <p className="font-medium">{selectedLead.phone}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium">{selectedLead.email || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Source</p>
                    <p className="font-medium">{selectedLead.source}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Project</p>
                    <p className="font-medium">{selectedLead.project || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Budget</p>
                    <p className="font-medium">
                      {selectedLead.budgetMin && selectedLead.budgetMax
                        ? `${formatCurrency(selectedLead.budgetMin)} - ${formatCurrency(selectedLead.budgetMax)}`
                        : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Preferred Size</p>
                    <p className="font-medium">{selectedLead.preferredSize || 'N/A'}</p>
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="activity" className="pt-4">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">Call made</p>
                      <p className="text-xs text-muted-foreground">Yesterday at 3:45 PM</p>
                    </div>
                    <Badge variant="outline">Interested</Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">Email sent - Project brochure</p>
                      <p className="text-xs text-muted-foreground">2 days ago</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">Site visit scheduled</p>
                      <p className="text-xs text-muted-foreground">Mar 15, 2024 at 10:00 AM</p>
                    </div>
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="notes" className="pt-4">
                <Textarea placeholder="Add notes..." rows={4} defaultValue={selectedLead.notes} />
              </TabsContent>
            </Tabs>
          )}
          <DialogFooter className="flex gap-2">
            <Button variant="outline"><Phone className="h-4 w-4 mr-2" />Call</Button>
            <Button variant="outline"><Mail className="h-4 w-4 mr-2" />Email</Button>
            <Button variant="outline"><Calendar className="h-4 w-4 mr-2" />Schedule</Button>
            <Button><UserPlus className="h-4 w-4 mr-2" />Convert</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default MyLeadsPage;
