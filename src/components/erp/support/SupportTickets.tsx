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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useSupportTickets, useCreateSupportTicket, type SupportTicket } from '@/hooks/use-erp-api';
import {
  Headphones, Search, Plus, Filter, MoreHorizontal, Eye, Edit, Trash2,
  Phone, Mail, AlertTriangle, CheckCircle, Clock, MessageSquare, Send,
  TrendingUp, User, Calendar, ArrowUpDown, Building, RefreshCw, Paperclip,
  Star, MoreVertical, FileText, XCircle
} from 'lucide-react';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Format date
const formatDate = (date: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

// Mock support tickets data
const mockTickets = [
  { id: 'TKT001', subject: 'Payment not reflected in account', customer: 'Rajesh Kumar', category: 'PAYMENT', priority: 'HIGH', status: 'OPEN', assignedTo: 'Support Team A', createdAt: '2024-03-18T10:30:00', lastUpdate: '2024-03-18T14:45:00', messages: 5 },
  { id: 'TKT002', subject: 'Request for site visit reschedule', customer: 'Priya Patel', category: 'SITE_VISIT', priority: 'MEDIUM', status: 'IN_PROGRESS', assignedTo: 'Rahul Verma', createdAt: '2024-03-17T09:15:00', lastUpdate: '2024-03-18T11:20:00', messages: 3 },
  { id: 'TKT003', subject: 'Issue with agreement document', customer: 'Tech Innovations', category: 'DOCUMENTS', priority: 'HIGH', status: 'OPEN', assignedTo: 'Legal Team', createdAt: '2024-03-16T16:45:00', lastUpdate: '2024-03-17T10:00:00', messages: 8 },
  { id: 'TKT004', subject: 'Query about GST charges', customer: 'Suresh Reddy', category: 'BILLING', priority: 'LOW', status: 'RESOLVED', assignedTo: 'Accounts Team', createdAt: '2024-03-15T11:00:00', lastUpdate: '2024-03-16T15:30:00', messages: 4 },
  { id: 'TKT005', subject: 'Request for floor plan changes', customer: 'Meera Sharma', category: 'CUSTOMIZATION', priority: 'MEDIUM', status: 'PENDING', assignedTo: 'Technical Team', createdAt: '2024-03-14T14:20:00', lastUpdate: '2024-03-15T09:45:00', messages: 2 },
  { id: 'TKT006', subject: 'Complaint about construction noise', customer: 'Anil Mehta', category: 'COMPLAINT', priority: 'HIGH', status: 'ESCALATED', assignedTo: 'Senior Manager', createdAt: '2024-03-13T08:30:00', lastUpdate: '2024-03-14T16:00:00', messages: 12 },
  { id: 'TKT007', subject: 'Loan document verification', customer: 'Kavitha Nair', category: 'DOCUMENTS', priority: 'MEDIUM', status: 'IN_PROGRESS', assignedTo: 'Support Team B', createdAt: '2024-03-12T13:00:00', lastUpdate: '2024-03-13T11:30:00', messages: 6 },
];

// Stats data
const supportStats = [
  { label: 'Total Tickets', value: 156, icon: Headphones, color: 'blue' },
  { label: 'Open', value: 45, icon: MessageSquare, color: 'amber' },
  { label: 'In Progress', value: 38, icon: Clock, color: 'purple' },
  { label: 'Resolved Today', value: 23, icon: CheckCircle, color: 'green' },
];

// Category breakdown
const categoryBreakdown = [
  { category: 'Payment Issues', count: 35, color: 'bg-blue-500' },
  { category: 'Documents', count: 28, color: 'bg-purple-500' },
  { category: 'Site Visit', count: 22, color: 'bg-green-500' },
  { category: 'Billing', count: 18, color: 'bg-amber-500' },
  { category: 'Complaints', count: 15, color: 'bg-red-500' },
  { category: 'Others', count: 38, color: 'bg-gray-500' },
];

// Unified ticket type for display
interface UnifiedTicket {
  id: string;
  subject: string;
  customer: string;
  category: string;
  priority: string;
  status: string;
  assignedTo: string;
  createdAt: string;
  lastUpdate: string;
  messages: number;
}

export default function SupportTickets() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [selectedTicket, setSelectedTicket] = useState<UnifiedTicket | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [newTicketOpen, setNewTicketOpen] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');
  const [tickets, setTickets] = useState<UnifiedTicket[]>([]);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from API
  const { data: ticketsData, isLoading } = useSupportTickets({
    status: statusFilter !== 'all' ? statusFilter : undefined,
    limit: 50
  });

  // Update data when API loads
  useEffect(() => {
    if (ticketsData?.tickets) {
      const mappedTickets: UnifiedTicket[] = ticketsData.tickets.map((t: any) => ({
        id: t.ticketNumber || t.id,
        subject: t.subject,
        customer: t.customer?.name || 'Unknown',
        category: t.category,
        priority: t.priority,
        status: t.status,
        assignedTo: t.assignedTo?.name || 'Unassigned',
        createdAt: t.createdAt,
        lastUpdate: t.updatedAt || t.createdAt,
        messages: 0,
      }));
      setTickets(mappedTickets);
      setUseRealData(true);
    }
  }, [ticketsData]);

  // Map mock data to unified type
  const mockUnified: UnifiedTicket[] = mockTickets.map(t => ({
    id: t.id,
    subject: t.subject,
    customer: t.customer,
    category: t.category,
    priority: t.priority,
    status: t.status,
    assignedTo: t.assignedTo,
    createdAt: t.createdAt,
    lastUpdate: t.lastUpdate,
    messages: t.messages,
  }));

  // Filter tickets
  const sourceTickets = useRealData ? tickets : mockUnified;
  const filteredTickets = sourceTickets.filter(ticket => {
    const matchesSearch = ticket.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          ticket.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          ticket.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || ticket.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || ticket.priority === priorityFilter;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN': return 'status-new';
      case 'IN_PROGRESS': return 'status-in-progress';
      case 'PENDING': return 'status-pending';
      case 'RESOLVED': return 'status-completed';
      case 'ESCALATED': return 'status-negotiation';
      case 'CLOSED': return 'status-lost';
      default: return 'status-pending';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'LOW': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  // Loading skeleton
  if (isLoading && !useRealData) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {supportStats.map((stat, idx) => (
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
                  stat.color === 'amber' && "stat-gradient-amber",
                  stat.color === 'purple' && "stat-gradient-purple",
                  stat.color === 'green' && "stat-gradient-green"
                )}>
                  <stat.icon className={cn(
                    "h-5 w-5",
                    stat.color === 'blue' && "text-blue-600",
                    stat.color === 'amber' && "text-amber-600",
                    stat.color === 'purple' && "text-purple-600",
                    stat.color === 'green' && "text-green-600"
                  )} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Tickets List */}
        <div className="lg:col-span-3 space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search tickets..."
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="OPEN">Open</SelectItem>
                    <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="ESCALATED">Escalated</SelectItem>
                    <SelectItem value="RESOLVED">Resolved</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="LOW">Low</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={() => setNewTicketOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  New Ticket
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          <p className="text-sm text-gray-500">{filteredTickets.length} tickets found</p>

          {/* Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead className="text-gray-500 font-medium">Ticket</TableHead>
                    <TableHead className="text-gray-500 font-medium">Customer</TableHead>
                    <TableHead className="text-gray-500 font-medium">Category</TableHead>
                    <TableHead className="text-gray-500 font-medium">Priority</TableHead>
                    <TableHead className="text-gray-500 font-medium">Status</TableHead>
                    <TableHead className="text-gray-500 font-medium">Messages</TableHead>
                    <TableHead className="text-gray-500 font-medium">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTickets.map((ticket) => (
                    <TableRow 
                      key={ticket.id} 
                      className="table-row-hover border-b border-gray-100 dark:border-gray-800 cursor-pointer"
                      onClick={() => { setSelectedTicket(ticket); setDetailOpen(true); }}
                    >
                      <TableCell>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{ticket.id}</p>
                          <p className="text-xs text-gray-500 truncate max-w-[200px]">{ticket.subject}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-gray-200 dark:bg-gray-700">
                              {ticket.customer.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-gray-900 dark:text-white">{ticket.customer}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{ticket.category.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getPriorityColor(ticket.priority)}>{ticket.priority}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(ticket.status)}>{ticket.status.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <MessageSquare className="h-4 w-4 text-gray-400" />
                          {ticket.messages}
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => { setSelectedTicket(ticket); setDetailOpen(true); }}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Send className="h-4 w-4 mr-2" />
                              Reply
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <ArrowUpDown className="h-4 w-4 mr-2" />
                              Reassign
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-green-600">
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Mark Resolved
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-red-600">
                              <XCircle className="h-4 w-4 mr-2" />
                              Close Ticket
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        {/* Side Panel */}
        <div className="space-y-6">
          {/* Category Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>By Category</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {categoryBreakdown.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <div className={cn("w-3 h-3 rounded-full", item.color)} />
                  <span className="flex-1 text-sm text-gray-900 dark:text-white">{item.category}</span>
                  <Badge variant="secondary">{item.count}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Performance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-500">Avg Response Time</span>
                  <span className="font-medium text-gray-900 dark:text-white">2.5 hrs</span>
                </div>
                <Progress value={75} className="h-2" />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-500">Resolution Rate</span>
                  <span className="font-medium text-gray-900 dark:text-white">92%</span>
                </div>
                <Progress value={92} className="h-2" />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-500">Customer Satisfaction</span>
                  <span className="font-medium text-gray-900 dark:text-white">4.5/5</span>
                </div>
                <Progress value={90} className="h-2" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Ticket Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <Headphones className="h-5 w-5 text-blue-500" />
              {selectedTicket?.id} - {selectedTicket?.subject}
            </DialogTitle>
          </DialogHeader>
          {selectedTicket && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2">
                <Badge className={getStatusColor(selectedTicket.status)}>{selectedTicket.status.replace('_', ' ')}</Badge>
                <Badge className={getPriorityColor(selectedTicket.priority)}>{selectedTicket.priority} Priority</Badge>
                <Badge variant="outline">{selectedTicket.category.replace('_', ' ')}</Badge>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Customer</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedTicket.customer}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Assigned To</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedTicket.assignedTo}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Messages</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedTicket.messages}</p>
                </div>
              </div>

              {/* Message Thread */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                <div className="bg-gray-50 dark:bg-gray-800 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                  <h4 className="font-medium text-gray-900 dark:text-white">Conversation</h4>
                </div>
                <ScrollArea className="h-64 p-4">
                  <div className="space-y-4">
                    {[
                      { sender: selectedTicket.customer, message: 'I have made a payment of ₹5,00,000 but it is not reflected in my account. Please check.', time: '18 Mar, 10:30 AM', isCustomer: true },
                      { sender: 'Support Team', message: 'Thank you for reaching out. We are checking with our accounts team and will update you shortly.', time: '18 Mar, 11:45 AM', isCustomer: false },
                      { sender: selectedTicket.customer, message: 'Please check urgently as I need the receipt for my loan processing.', time: '18 Mar, 02:30 PM', isCustomer: true },
                      { sender: 'Support Team', message: 'We have verified with our payment gateway. The payment is received but there was a delay in reconciliation. Your account will be updated within 2 hours.', time: '18 Mar, 02:45 PM', isCustomer: false },
                    ].map((msg, idx) => (
                      <div key={idx} className={cn("flex", msg.isCustomer ? "justify-start" : "justify-end")}>
                        <div className={cn(
                          "max-w-[80%] p-3 rounded-xl",
                          msg.isCustomer 
                            ? "bg-gray-100 dark:bg-gray-700" 
                            : "bg-blue-100 dark:bg-blue-900/30"
                        )}>
                          <p className="text-sm text-gray-900 dark:text-white">{msg.message}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{msg.sender}</span>
                            <span className="text-xs text-gray-400">• {msg.time}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
                <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex gap-2">
                    <Textarea 
                      placeholder="Type your reply..." 
                      className="min-h-[60px]"
                      value={replyMessage}
                      onChange={(e) => setReplyMessage(e.target.value)}
                    />
                    <div className="flex flex-col gap-2">
                      <Button size="icon" variant="outline">
                        <Paperclip className="h-4 w-4" />
                      </Button>
                      <Button size="icon">
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailOpen(false)}>Close</Button>
            <Button variant="outline">
              <ArrowUpDown className="h-4 w-4 mr-2" />
              Reassign
            </Button>
            <Button>
              <CheckCircle className="h-4 w-4 mr-2" />
              Mark Resolved
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Ticket Dialog */}
      <Dialog open={newTicketOpen} onOpenChange={setNewTicketOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Create New Ticket</DialogTitle>
            <DialogDescription>Open a new support ticket</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Customer</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select customer" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rajesh">Rajesh Kumar</SelectItem>
                  <SelectItem value="priya">Priya Patel</SelectItem>
                  <SelectItem value="tech">Tech Innovations</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PAYMENT">Payment</SelectItem>
                  <SelectItem value="DOCUMENTS">Documents</SelectItem>
                  <SelectItem value="SITE_VISIT">Site Visit</SelectItem>
                  <SelectItem value="BILLING">Billing</SelectItem>
                  <SelectItem value="COMPLAINT">Complaint</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="LOW">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Assign To</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select team" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="support-a">Support Team A</SelectItem>
                    <SelectItem value="support-b">Support Team B</SelectItem>
                    <SelectItem value="accounts">Accounts Team</SelectItem>
                    <SelectItem value="legal">Legal Team</SelectItem>
                  </SelectContent>
                </Select>
              </div>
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
  );
}
