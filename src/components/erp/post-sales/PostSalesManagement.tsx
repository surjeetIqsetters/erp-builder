'use client';

// ============================================
// POST-SALES MANAGEMENT MODULE
// Customer support & warranty management
// ============================================

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Headphones, Search, Calendar, CheckCircle, Clock, FileText, Wrench,
  AlertTriangle, Eye, Download, MoreHorizontal, User, Building,
  MessageSquare, Phone, Mail, Plus, Send, XCircle, RefreshCw
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';

interface SupportTicket {
  id: string;
  ticketNumber: string;
  customerId: string;
  propertyId: string;
  
  category: 'MAINTENANCE' | 'WARRANTY' | 'COMPLAINT' | 'QUERY' | 'FEEDBACK' | 'OTHER';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'IN_PROGRESS' | 'PENDING_CUSTOMER' | 'RESOLVED' | 'CLOSED';
  
  subject: string;
  description: string;
  
  assignedToId?: string;
  assignedAt?: Date;
  
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
  closedAt?: Date;
  
  resolution?: string;
  customerRating?: number;
  customerFeedback?: string;
  
  customer?: {
    name: string;
    phone: string;
    email?: string;
  };
  property?: {
    unitNumber: string;
    project?: { name: string };
  };
}

interface Warranty {
  id: string;
  propertyId: string;
  customerId: string;
  
  warrantyType: 'STRUCTURAL' | 'PLUMBING' | 'ELECTRICAL' | 'PAINT' | 'FIXTURES' | 'APPLIANCES' | 'OTHER';
  
  startDate: Date;
  endDate: Date;
  durationMonths: number;
  
  status: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'CLAIMED';
  
  coverageDetails?: string;
  exclusions?: string;
  
  claimsCount: number;
  
  property?: {
    unitNumber: string;
    project?: { name: string };
  };
  customer?: {
    name: string;
    phone: string;
  };
}

const formatDate = (date: Date | string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

const getDaysRemaining = (endDate: Date) => {
  const end = new Date(endDate);
  const now = new Date();
  const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return diff;
};

// Warranty periods by type
const WARRANTY_PERIODS = [
  { type: 'STRUCTURAL', duration: '10 Years', description: 'Foundation, walls, roof structure' },
  { type: 'PLUMBING', duration: '2 Years', description: 'Pipes, fittings, water supply' },
  { type: 'ELECTRICAL', duration: '2 Years', description: 'Wiring, switches, panels' },
  { type: 'PAINT', duration: '1 Year', description: 'Internal and external paint' },
  { type: 'FIXTURES', duration: '1 Year', description: 'Sanitary fixtures, hardware' },
  { type: 'APPLIANCES', duration: '1-5 Years', description: 'As per manufacturer warranty' },
];

// Response time SLA by priority
const RESPONSE_SLA = [
  { priority: 'CRITICAL', responseTime: '2 hours', resolutionTime: '24 hours' },
  { priority: 'HIGH', responseTime: '4 hours', resolutionTime: '48 hours' },
  { priority: 'MEDIUM', responseTime: '24 hours', resolutionTime: '7 days' },
  { priority: 'LOW', responseTime: '48 hours', resolutionTime: '14 days' },
];

export function PostSalesManagement() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [warranties, setWarranties] = useState<Warranty[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('tickets');
  const [filters, setFilters] = useState({
    status: 'all',
    category: 'all',
    priority: 'all',
  });
  const [newTicketOpen, setNewTicketOpen] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // In production, this would fetch from API
      // const [ticketsRes, warrantiesRes] = await Promise.all([
      //   fetch('/api/support-tickets'),
      //   fetch('/api/warranties'),
      // ]);
      setTickets([]);
      setWarranties([]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const ticketStats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === 'OPEN').length,
    inProgress: tickets.filter(t => t.status === 'IN_PROGRESS').length,
    resolved: tickets.filter(t => t.status === 'RESOLVED').length,
    critical: tickets.filter(t => t.priority === 'CRITICAL' && t.status !== 'CLOSED').length,
    avgResolutionTime: '2.5 days',
  };

  const warrantyStats = {
    total: warranties.length,
    active: warranties.filter(w => w.status === 'ACTIVE').length,
    expiringSoon: warranties.filter(w => w.status === 'EXPIRING_SOON').length,
    expired: warranties.filter(w => w.status === 'EXPIRED').length,
    claims: warranties.reduce((s, w) => s + w.claimsCount, 0),
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      'LOW': 'bg-gray-500',
      'MEDIUM': 'bg-blue-500',
      'HIGH': 'bg-orange-500',
      'CRITICAL': 'bg-red-500',
    };
    return colors[priority] || 'bg-gray-500';
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      'OPEN': 'bg-red-500',
      'IN_PROGRESS': 'bg-blue-500',
      'PENDING_CUSTOMER': 'bg-yellow-500',
      'RESOLVED': 'bg-green-500',
      'CLOSED': 'bg-gray-500',
      'ACTIVE': 'bg-green-500',
      'EXPIRING_SOON': 'bg-yellow-500',
      'EXPIRED': 'bg-red-500',
    };
    return colors[status] || 'bg-gray-500';
  };

  return (
    <div className="space-y-6">
      {/* Quick Actions */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Post-Sales Support</h2>
        <Dialog open={newTicketOpen} onOpenChange={setNewTicketOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" /> New Support Ticket
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Support Ticket</DialogTitle>
              <DialogDescription>Log a new customer support request</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select defaultValue="MAINTENANCE">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                    <SelectItem value="WARRANTY">Warranty Claim</SelectItem>
                    <SelectItem value="COMPLAINT">Complaint</SelectItem>
                    <SelectItem value="QUERY">Query</SelectItem>
                    <SelectItem value="FEEDBACK">Feedback</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select defaultValue="MEDIUM">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="CRITICAL">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Subject</Label>
                <Input placeholder="Brief description of the issue" />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea placeholder="Detailed description of the issue..." rows={4} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setNewTicketOpen(false)}>Cancel</Button>
              <Button onClick={() => setNewTicketOpen(false)}>Create Ticket</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Open Tickets</p>
            <p className="text-2xl font-bold text-red-600">{ticketStats.open}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">In Progress</p>
            <p className="text-2xl font-bold text-blue-600">{ticketStats.inProgress}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Critical</p>
            <p className="text-2xl font-bold text-orange-600">{ticketStats.critical}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Resolved</p>
            <p className="text-2xl font-bold text-green-600">{ticketStats.resolved}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Active Warranties</p>
            <p className="text-2xl font-bold">{warrantyStats.active}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Expiring Soon</p>
            <p className="text-2xl font-bold text-yellow-600">{warrantyStats.expiringSoon}</p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="tickets">Support Tickets</TabsTrigger>
          <TabsTrigger value="warranties">Warranty Management</TabsTrigger>
          <TabsTrigger value="sla">SLA & Policies</TabsTrigger>
        </TabsList>

        {/* Support Tickets Tab */}
        <TabsContent value="tickets" className="space-y-4 mt-6">
          {/* Filters */}
          <div className="flex gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search tickets..." className="pl-10" />
            </div>
            <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="OPEN">Open</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="RESOLVED">Resolved</SelectItem>
                <SelectItem value="CLOSED">Closed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.priority} onValueChange={(v) => setFilters({ ...filters, priority: v })}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                <SelectItem value="CRITICAL">Critical</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Tickets Table */}
          <Card>
            <CardContent className="p-0">
              {loading ? (
                <div className="text-center py-12">
                  <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
                </div>
              ) : tickets.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Headphones className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No support tickets</p>
                  <p className="text-sm mt-1">Create a new ticket to get started</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ticket #</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tickets.map((ticket) => (
                      <TableRow key={ticket.id}>
                        <TableCell className="font-mono">{ticket.ticketNumber}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{ticket.customer?.name}</p>
                            <p className="text-xs text-muted-foreground">{ticket.property?.unitNumber}</p>
                          </div>
                        </TableCell>
                        <TableCell>{ticket.subject}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{ticket.category}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getPriorityColor(ticket.priority)}>
                            {ticket.priority}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(ticket.status)}>
                            {ticket.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatDate(ticket.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>
                                <Eye className="h-4 w-4 mr-2" /> View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <MessageSquare className="h-4 w-4 mr-2" /> Add Response
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <RefreshCw className="h-4 w-4 mr-2" /> Reassign
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem>
                                <CheckCircle className="h-4 w-4 mr-2" /> Mark Resolved
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <XCircle className="h-4 w-4 mr-2" /> Close Ticket
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Warranties Tab */}
        <TabsContent value="warranties" className="space-y-6 mt-6">
          {/* Warranty Periods Reference */}
          <Card>
            <CardHeader>
              <CardTitle>Warranty Periods</CardTitle>
              <CardDescription>Standard warranty coverage by category</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Warranty Type</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Coverage</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {WARRANTY_PERIODS.map((item) => (
                    <TableRow key={item.type}>
                      <TableCell className="font-medium">{item.type}</TableCell>
                      <TableCell><Badge variant="outline">{item.duration}</Badge></TableCell>
                      <TableCell className="text-muted-foreground">{item.description}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Active Warranties */}
          <Card>
            <CardHeader>
              <CardTitle>Active Warranties</CardTitle>
              <CardDescription>Property warranty tracking</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {warranties.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No warranties tracked</p>
                  <p className="text-sm mt-1">Warranties will appear after property handover</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Property</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead>End Date</TableHead>
                      <TableHead>Days Left</TableHead>
                      <TableHead>Claims</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {warranties.map((warranty) => {
                      const daysRemaining = getDaysRemaining(warranty.endDate);
                      return (
                        <TableRow key={warranty.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{warranty.property?.unitNumber}</p>
                              <p className="text-xs text-muted-foreground">{warranty.property?.project?.name}</p>
                            </div>
                          </TableCell>
                          <TableCell>{warranty.warrantyType}</TableCell>
                          <TableCell>{formatDate(warranty.startDate)}</TableCell>
                          <TableCell>{formatDate(warranty.endDate)}</TableCell>
                          <TableCell>
                            <Badge variant={daysRemaining < 30 ? 'destructive' : daysRemaining < 90 ? 'default' : 'secondary'}>
                              {daysRemaining > 0 ? `${daysRemaining} days` : 'Expired'}
                            </Badge>
                          </TableCell>
                          <TableCell>{warranty.claimsCount}</TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(warranty.status)}>
                              {warranty.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* SLA Tab */}
        <TabsContent value="sla" className="space-y-6 mt-6">
          {/* Response SLA */}
          <Card>
            <CardHeader>
              <CardTitle>Service Level Agreement</CardTitle>
              <CardDescription>Response and resolution time commitments</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Priority</TableHead>
                    <TableHead>Response Time</TableHead>
                    <TableHead>Resolution Time</TableHead>
                    <TableHead>Examples</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>
                      <Badge className="bg-red-500">CRITICAL</Badge>
                    </TableCell>
                    <TableCell className="font-medium">2 hours</TableCell>
                    <TableCell className="font-medium">24 hours</TableCell>
                    <TableCell className="text-muted-foreground">Water leakage, electrical hazard, security issue</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>
                      <Badge className="bg-orange-500">HIGH</Badge>
                    </TableCell>
                    <TableCell className="font-medium">4 hours</TableCell>
                    <TableCell className="font-medium">48 hours</TableCell>
                    <TableCell className="text-muted-foreground">Plumbing issues, AC not working, major repairs</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>
                      <Badge className="bg-blue-500">MEDIUM</Badge>
                    </TableCell>
                    <TableCell className="font-medium">24 hours</TableCell>
                    <TableCell className="font-medium">7 days</TableCell>
                    <TableCell className="text-muted-foreground">Minor repairs, paint touch-up, general queries</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>
                      <Badge className="bg-gray-500">LOW</Badge>
                    </TableCell>
                    <TableCell className="font-medium">48 hours</TableCell>
                    <TableCell className="font-medium">14 days</TableCell>
                    <TableCell className="text-muted-foreground">Feedback, suggestions, documentation requests</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Support Channels */}
          <Card>
            <CardHeader>
              <CardTitle>Support Channels</CardTitle>
              <CardDescription>Available customer support options</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-4 border rounded-lg text-center">
                  <Phone className="h-8 w-8 mx-auto mb-3 text-primary" />
                  <h3 className="font-semibold">Phone Support</h3>
                  <p className="text-sm text-muted-foreground mt-1">9 AM - 6 PM, Mon-Sat</p>
                  <p className="font-mono text-lg mt-2">1800-XXX-XXXX</p>
                </div>
                <div className="p-4 border rounded-lg text-center">
                  <Mail className="h-8 w-8 mx-auto mb-3 text-primary" />
                  <h3 className="font-semibold">Email Support</h3>
                  <p className="text-sm text-muted-foreground mt-1">24/7, Response within SLA</p>
                  <p className="text-sm mt-2">support@realestate.com</p>
                </div>
                <div className="p-4 border rounded-lg text-center">
                  <MessageSquare className="h-8 w-8 mx-auto mb-3 text-primary" />
                  <h3 className="font-semibold">Live Chat</h3>
                  <p className="text-sm text-muted-foreground mt-1">9 AM - 9 PM, All Days</p>
                  <Button variant="outline" className="mt-2">Start Chat</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default PostSalesManagement;
