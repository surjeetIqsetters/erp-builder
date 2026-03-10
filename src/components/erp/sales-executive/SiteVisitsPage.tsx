'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  CalendarDays, Plus, Search, Filter, Eye, Edit, Phone, Mail, MapPin,
  Clock, CheckCircle, XCircle, AlertTriangle, Car, User, Building,
  ChevronLeft, ChevronRight, MoreHorizontal, Send, Ban, Video,
  Navigation, MessageSquare, FileText, Users, ArrowRight, Sparkles
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, isToday, startOfWeek, endOfWeek, addDays, setHours, setMinutes } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

// Types
interface SiteVisit {
  id: string;
  leadId: string;
  leadName: string;
  leadPhone: string;
  leadEmail?: string;
  projectId: string;
  projectName: string;
  scheduledDate: Date;
  scheduledTime: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW' | 'RESCHEDULED';
  salesPersonId?: string;
  salesPersonName?: string;
  accompanyingPersonId?: string;
  pickupRequired: boolean;
  pickupLocation?: string;
  feedback?: string;
  interested?: boolean;
  interestLevel?: 'HIGH' | 'MEDIUM' | 'LOW';
  notes?: string;
  visitType?: 'IN_PERSON' | 'VIRTUAL';
  createdAt: Date;
}

// Mock data with more visits for demo
const generateMockVisits = (): SiteVisit[] => {
  const visits: SiteVisit[] = [];
  const names = ['Rajesh Kumar', 'Priya Sharma', 'Amit Patel', 'Sneha Reddy', 'Vikram Singh', 'Anita Desai', 'Rahul Verma', 'Pooja Mehta'];
  const projects = ['Green Valley', 'Sunrise Heights', 'Urban Oasis', 'Palm Springs'];
  const times = ['9:00 AM', '10:00 AM', '11:00 AM', '2:00 PM', '3:00 PM', '4:00 PM'];
  const statuses: SiteVisit['status'][] = ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW', 'RESCHEDULED'];
  
  const today = new Date();
  
  for (let i = 0; i < 25; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + Math.floor(Math.random() * 30) - 5);
    
    visits.push({
      id: `V${String(i + 1).padStart(4, '0')}`,
      leadId: `L${String(i + 1).padStart(4, '0')}`,
      leadName: names[i % names.length],
      leadPhone: `+91-98765-${String(43210 + i).slice(-5)}`,
      leadEmail: `${names[i % names.length].toLowerCase().replace(' ', '.')}@email.com`,
      projectId: `P${String((i % 4) + 1).padStart(3, '0')}`,
      projectName: projects[i % 4],
      scheduledDate: date,
      scheduledTime: times[i % times.length],
      status: statuses[i % statuses.length],
      salesPersonName: 'Amit Sharma',
      pickupRequired: Math.random() > 0.5,
      pickupLocation: 'MG Road Metro Station',
      visitType: Math.random() > 0.3 ? 'IN_PERSON' : 'VIRTUAL',
      interested: Math.random() > 0.4,
      interestLevel: ['HIGH', 'MEDIUM', 'LOW'][Math.floor(Math.random() * 3)] as 'HIGH' | 'MEDIUM' | 'LOW',
      createdAt: new Date(date.getTime() - 86400000 * 2),
    });
  }
  
  return visits;
};

const projects = [
  { id: 'P001', name: 'Green Valley' },
  { id: 'P002', name: 'Sunrise Heights' },
  { id: 'P003', name: 'Urban Oasis' },
  { id: 'P004', name: 'Palm Springs' },
];

// Calendar Event Component
function CalendarEvent({ visit, onClick }: { visit: SiteVisit; onClick: () => void }) {
  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'SCHEDULED': return { bg: 'bg-blue-500', border: 'border-blue-600', text: 'text-white' };
      case 'COMPLETED': return { bg: 'bg-green-500', border: 'border-green-600', text: 'text-white' };
      case 'CANCELLED': return { bg: 'bg-gray-400', border: 'border-gray-500', text: 'text-white' };
      case 'NO_SHOW': return { bg: 'bg-red-500', border: 'border-red-600', text: 'text-white' };
      case 'RESCHEDULED': return { bg: 'bg-amber-500', border: 'border-amber-600', text: 'text-white' };
      default: return { bg: 'bg-gray-400', border: 'border-gray-500', text: 'text-white' };
    }
  };

  const config = getStatusConfig(visit.status);

  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02 }}
      onClick={onClick}
      className={cn(
        'w-full text-left p-2 rounded-md border-l-4 mb-1',
        config.bg,
        config.border,
        'hover:opacity-90 transition-opacity',
        'shadow-sm'
      )}
    >
      <div className="flex items-center gap-1 text-xs font-medium text-white">
        <span>{visit.scheduledTime}</span>
        {visit.visitType === 'VIRTUAL' && <Video className="h-3 w-3" />}
      </div>
      <p className="text-xs text-white/90 truncate font-medium">{visit.leadName}</p>
      <p className="text-xs text-white/70 truncate">{visit.projectName}</p>
    </motion.button>
  );
}

// Calendar View Component
function CalendarView({ 
  visits, 
  currentDate, 
  onDateChange, 
  onEventClick,
  onSlotClick 
}: { 
  visits: SiteVisit[]; 
  currentDate: Date; 
  onDateChange: (date: Date) => void;
  onEventClick: (visit: SiteVisit) => void;
  onSlotClick: (date: Date) => void;
}) {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  
  const days = eachDayOfInterval({ start: startDate, end: endDate });
  const weeks: Date[][] = [];
  
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  const getVisitsForDay = (date: Date) => {
    return visits.filter(visit => isSameDay(new Date(visit.scheduledDate), date));
  };

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="space-y-4">
      {/* Calendar Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => onDateChange(subMonths(currentDate, 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="text-xl font-bold">
            {format(currentDate, 'MMMM yyyy')}
          </h2>
          <Button variant="outline" size="icon" onClick={() => onDateChange(addMonths(currentDate, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <Button variant="outline" onClick={() => onDateChange(new Date())}>
          Today
        </Button>
      </div>

      {/* Calendar Grid */}
      <Card>
        <CardContent className="p-0">
          {/* Week Day Headers */}
          <div className="grid grid-cols-7 border-b">
            {weekDays.map((day) => (
              <div key={day} className="p-3 text-center font-semibold text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7">
            {weeks.map((week, weekIdx) => (
              week.map((day, dayIdx) => {
                const dayVisits = getVisitsForDay(day);
                const isCurrentMonth = isSameMonth(day, currentDate);
                const isTodayDate = isToday(day);
                
                return (
                  <motion.div
                    key={`${weekIdx}-${dayIdx}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: (weekIdx * 7 + dayIdx) * 0.01 }}
                    className={cn(
                      'min-h-[120px] border-r border-b p-1 transition-colors cursor-pointer',
                      'hover:bg-gray-50 dark:hover:bg-gray-800/50',
                      !isCurrentMonth && 'bg-gray-50/50 dark:bg-gray-900/50',
                      isTodayDate && 'bg-blue-50/50 dark:bg-blue-900/20'
                    )}
                    onClick={() => onSlotClick(day)}
                  >
                    <div className={cn(
                      'flex items-center justify-center w-7 h-7 rounded-full text-sm font-medium mb-1',
                      isTodayDate && 'bg-blue-600 text-white',
                      !isCurrentMonth && 'text-gray-400',
                      isCurrentMonth && !isTodayDate && 'text-gray-900 dark:text-gray-100'
                    )}>
                      {format(day, 'd')}
                    </div>
                    
                    <div className="space-y-0.5 max-h-[80px] overflow-y-auto">
                      {dayVisits.slice(0, 3).map((visit) => (
                        <CalendarEvent
                          key={visit.id}
                          visit={visit}
                          onClick={(e) => {
                            e.stopPropagation();
                            onEventClick(visit);
                          }}
                        />
                      ))}
                      {dayVisits.length > 3 && (
                        <div className="text-xs text-center text-gray-500 font-medium">
                          +{dayVisits.length - 3} more
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Quick Stats with Animation
function QuickStats({ visits }: { visits: SiteVisit[] }) {
  const stats = useMemo(() => ({
    total: visits.length,
    scheduled: visits.filter(v => v.status === 'SCHEDULED').length,
    completed: visits.filter(v => v.status === 'COMPLETED').length,
    noShow: visits.filter(v => v.status === 'NO_SHOW').length,
    today: visits.filter(v => isSameDay(new Date(v.scheduledDate), new Date())).length,
    thisWeek: visits.filter(v => {
      const visitDate = new Date(v.scheduledDate);
      const today = new Date();
      const weekStart = startOfWeek(today);
      const weekEnd = endOfWeek(today);
      return visitDate >= weekStart && visitDate <= weekEnd;
    }).length,
  }), [visits]);

  const statCards = [
    { label: 'Total Visits', value: stats.total, icon: CalendarDays, color: 'text-gray-600', bg: 'bg-gray-100' },
    { label: 'Today', value: stats.today, icon: Clock, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'This Week', value: stats.thisWeek, icon: Users, color: 'text-purple-600', bg: 'bg-purple-100' },
    { label: 'Scheduled', value: stats.scheduled, icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-100' },
    { label: 'Completed', value: stats.completed, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'No Show', value: stats.noShow, icon: XCircle, color: 'text-red-600', bg: 'bg-red-100' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {statCards.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
        >
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">{stat.label}</p>
                  <p className={cn('text-2xl font-bold mt-1', stat.color)}>{stat.value}</p>
                </div>
                <div className={cn('p-2 rounded-lg', stat.bg)}>
                  <stat.icon className={cn('h-5 w-5', stat.color)} />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

export default function SiteVisitsPage() {
  const [visits, setVisits] = useState<SiteVisit[]>(() => generateMockVisits());
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState<SiteVisit | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [currentCalendarDate, setCurrentCalendarDate] = useState(new Date());
  const [activeTab, setActiveTab] = useState('list');

  // Form state for new visit
  const [formData, setFormData] = useState({
    leadName: '',
    leadPhone: '',
    leadEmail: '',
    projectId: '',
    scheduledDate: '',
    scheduledTime: '',
    pickupRequired: false,
    pickupLocation: '',
    notes: '',
    visitType: 'IN_PERSON' as 'IN_PERSON' | 'VIRTUAL',
  });

  // Filter visits
  const filteredVisits = visits.filter(visit => {
    const matchesSearch = 
      visit.leadName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      visit.leadPhone.includes(searchTerm) ||
      visit.projectName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || visit.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SCHEDULED': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'COMPLETED': return 'bg-green-100 text-green-800 border-green-200';
      case 'CANCELLED': return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'NO_SHOW': return 'bg-red-100 text-red-800 border-red-200';
      case 'RESCHEDULED': return 'bg-amber-100 text-amber-800 border-amber-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const handleCreateVisit = () => {
    const newVisit: SiteVisit = {
      id: `V${String(visits.length + 1).padStart(4, '0')}`,
      leadId: `L${String(visits.length + 1).padStart(4, '0')}`,
      ...formData,
      projectName: projects.find(p => p.id === formData.projectId)?.name || '',
      status: 'SCHEDULED',
      createdAt: new Date(),
      scheduledDate: new Date(formData.scheduledDate),
    };
    setVisits([newVisit, ...visits]);
    setIsCreateOpen(false);
    setFormData({
      leadName: '',
      leadPhone: '',
      leadEmail: '',
      projectId: '',
      scheduledDate: '',
      scheduledTime: '',
      pickupRequired: false,
      pickupLocation: '',
      notes: '',
      visitType: 'IN_PERSON',
    });
  };

  const handleUpdateStatus = (visitId: string, newStatus: SiteVisit['status']) => {
    setVisits(visits.map(v => 
      v.id === visitId ? { ...v, status: newStatus } : v
    ));
  };

  const handleSlotClick = (date: Date) => {
    setSelectedDate(date);
    setFormData(prev => ({ ...prev, scheduledDate: date.toISOString() }));
    setIsCreateOpen(true);
  };

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <CalendarDays className="h-7 w-7 text-blue-600" />
              Site Visits
            </h1>
            <p className="text-gray-500 mt-1">Manage and schedule property site visits</p>
          </div>
          <div className="flex gap-2">
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  Schedule Visit
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-blue-600" />
                    Schedule New Site Visit
                  </DialogTitle>
                  <DialogDescription>
                    Create a new site visit for a lead
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="leadName">Lead Name *</Label>
                      <Input
                        id="leadName"
                        value={formData.leadName}
                        onChange={(e) => setFormData({ ...formData, leadName: e.target.value })}
                        placeholder="Enter lead name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="leadPhone">Phone Number *</Label>
                      <Input
                        id="leadPhone"
                        value={formData.leadPhone}
                        onChange={(e) => setFormData({ ...formData, leadPhone: e.target.value })}
                        placeholder="+91-XXXXXXXXXX"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="leadEmail">Email</Label>
                    <Input
                      id="leadEmail"
                      type="email"
                      value={formData.leadEmail}
                      onChange={(e) => setFormData({ ...formData, leadEmail: e.target.value })}
                      placeholder="email@example.com"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Project *</Label>
                      <Select
                        value={formData.projectId}
                        onValueChange={(value) => setFormData({ ...formData, projectId: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select project" />
                        </SelectTrigger>
                        <SelectContent>
                          {projects.map((project) => (
                            <SelectItem key={project.id} value={project.id}>
                              {project.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Visit Type</Label>
                      <Select
                        value={formData.visitType}
                        onValueChange={(value: 'IN_PERSON' | 'VIRTUAL') => setFormData({ ...formData, visitType: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="IN_PERSON">In Person</SelectItem>
                          <SelectItem value="VIRTUAL">Virtual Tour</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Date *</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full justify-start text-left font-normal">
                            <CalendarDays className="mr-2 h-4 w-4" />
                            {formData.scheduledDate ? format(new Date(formData.scheduledDate), 'PP') : 'Select date'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={(date) => {
                              setSelectedDate(date);
                              if (date) {
                                setFormData({ ...formData, scheduledDate: date.toISOString() });
                              }
                            }}
                            disabled={(date) => date < new Date()}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="time">Time *</Label>
                      <Select
                        value={formData.scheduledTime}
                        onValueChange={(value) => setFormData({ ...formData, scheduledTime: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select time" />
                        </SelectTrigger>
                        <SelectContent>
                          {['9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM'].map((time) => (
                            <SelectItem key={time} value={time}>{time}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  {formData.visitType === 'IN_PERSON' && (
                    <>
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="pickupRequired"
                          checked={formData.pickupRequired}
                          onChange={(e) => setFormData({ ...formData, pickupRequired: e.target.checked })}
                          className="rounded border-gray-300"
                        />
                        <Label htmlFor="pickupRequired" className="flex items-center gap-2">
                          <Car className="h-4 w-4" />
                          Pickup Required
                        </Label>
                      </div>
                      {formData.pickupRequired && (
                        <div className="space-y-2">
                          <Label htmlFor="pickupLocation">Pickup Location</Label>
                          <Input
                            id="pickupLocation"
                            value={formData.pickupLocation}
                            onChange={(e) => setFormData({ ...formData, pickupLocation: e.target.value })}
                            placeholder="Enter pickup location"
                          />
                        </div>
                      )}
                    </>
                  )}
                  
                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea
                      id="notes"
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Any additional notes..."
                      rows={2}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                  <Button onClick={handleCreateVisit}>Schedule Visit</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Stats Cards */}
        <QuickStats visits={visits} />

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by name, phone, or project..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                  <SelectItem value="NO_SHOW">No Show</SelectItem>
                  <SelectItem value="RESCHEDULED">Rescheduled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="list" className="gap-2">
              <FileText className="h-4 w-4" />
              List View
            </TabsTrigger>
            <TabsTrigger value="calendar" className="gap-2">
              <CalendarDays className="h-4 w-4" />
              Calendar View
            </TabsTrigger>
          </TabsList>

          <TabsContent value="list" className="mt-4">
            <Card>
              <CardContent className="p-0">
                <ScrollArea className="h-[500px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Lead Info</TableHead>
                        <TableHead>Project</TableHead>
                        <TableHead>Date & Time</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Pickup</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredVisits.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                            No site visits found
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredVisits.map((visit, index) => (
                          <motion.tr
                            key={visit.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.02 }}
                            className="group"
                          >
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <Avatar className="h-9 w-9">
                                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
                                    {visit.leadName.split(' ').map(n => n[0]).join('')}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="font-medium">{visit.leadName}</p>
                                  <p className="text-sm text-muted-foreground">{visit.leadPhone}</p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Building className="h-4 w-4 text-muted-foreground" />
                                {visit.projectName}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium">{format(new Date(visit.scheduledDate), 'dd MMM yyyy')}</p>
                                <p className="text-sm text-muted-foreground">{visit.scheduledTime}</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="gap-1">
                                {visit.visitType === 'VIRTUAL' ? <Video className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
                                {visit.visitType === 'VIRTUAL' ? 'Virtual' : 'In Person'}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge className={getStatusColor(visit.status)}>
                                {visit.status.replace('_', ' ')}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {visit.pickupRequired ? (
                                <div className="flex items-center gap-1 text-sm">
                                  <Car className="h-4 w-4 text-blue-600" />
                                  <span className="text-blue-600">Yes</span>
                                </div>
                              ) : (
                                <span className="text-muted-foreground">No</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        setSelectedVisit(visit);
                                        setIsDetailOpen(true);
                                      }}
                                    >
                                      <Eye className="h-4 w-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>View Details</TooltipContent>
                                </Tooltip>
                                {visit.status === 'SCHEDULED' && (
                                  <>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="text-green-600 hover:text-green-700"
                                          onClick={() => handleUpdateStatus(visit.id, 'COMPLETED')}
                                        >
                                          <CheckCircle className="h-4 w-4" />
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>Mark Complete</TooltipContent>
                                    </Tooltip>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="text-red-600 hover:text-red-700"
                                          onClick={() => handleUpdateStatus(visit.id, 'CANCELLED')}
                                        >
                                          <Ban className="h-4 w-4" />
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>Cancel</TooltipContent>
                                    </Tooltip>
                                  </>
                                )}
                              </div>
                            </TableCell>
                          </motion.tr>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="calendar" className="mt-4">
            <CalendarView
              visits={visits}
              currentDate={currentCalendarDate}
              onDateChange={setCurrentCalendarDate}
              onEventClick={(visit) => {
                setSelectedVisit(visit);
                setIsDetailOpen(true);
              }}
              onSlotClick={handleSlotClick}
            />
          </TabsContent>
        </Tabs>

        {/* Detail Dialog */}
        <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-blue-600" />
                Site Visit Details
              </DialogTitle>
            </DialogHeader>
            {selectedVisit && (
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg">
                  <Avatar className="h-14 w-14">
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-lg">
                      {selectedVisit.leadName.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-semibold text-lg">{selectedVisit.leadName}</p>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {selectedVisit.leadPhone}
                      </span>
                      {selectedVisit.leadEmail && (
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {selectedVisit.leadEmail}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase">Project</p>
                    <p className="font-medium flex items-center gap-2">
                      <Building className="h-4 w-4" />
                      {selectedVisit.projectName}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase">Status</p>
                    <Badge className={getStatusColor(selectedVisit.status)}>
                      {selectedVisit.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase">Date</p>
                    <p className="font-medium">{format(new Date(selectedVisit.scheduledDate), 'EEEE, dd MMM yyyy')}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase">Time</p>
                    <p className="font-medium">{selectedVisit.scheduledTime}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase">Type</p>
                    <Badge variant="outline" className="gap-1">
                      {selectedVisit.visitType === 'VIRTUAL' ? <Video className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
                      {selectedVisit.visitType === 'VIRTUAL' ? 'Virtual Tour' : 'In Person'}
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase">Sales Person</p>
                    <p className="font-medium">{selectedVisit.salesPersonName}</p>
                  </div>
                </div>

                {selectedVisit.pickupRequired && (
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <p className="text-xs text-muted-foreground uppercase mb-1">Pickup Location</p>
                    <div className="flex items-center gap-2">
                      <Navigation className="h-4 w-4 text-blue-600" />
                      <p className="font-medium">{selectedVisit.pickupLocation}</p>
                    </div>
                  </div>
                )}

                {selectedVisit.feedback && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase mb-1">Feedback</p>
                    <p className="text-sm bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">{selectedVisit.feedback}</p>
                  </div>
                )}

                {selectedVisit.notes && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase mb-1">Notes</p>
                    <p className="text-sm bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">{selectedVisit.notes}</p>
                  </div>
                )}

                {selectedVisit.status === 'SCHEDULED' && (
                  <div className="flex gap-2 pt-4 border-t">
                    <Button 
                      className="flex-1 gap-2" 
                      onClick={() => {
                        handleUpdateStatus(selectedVisit.id, 'COMPLETED');
                        setIsDetailOpen(false);
                      }}
                    >
                      <CheckCircle className="h-4 w-4" />
                      Mark Complete
                    </Button>
                    <Button 
                      variant="outline" 
                      className="flex-1 gap-2"
                      onClick={() => {
                        handleUpdateStatus(selectedVisit.id, 'CANCELLED');
                        setIsDetailOpen(false);
                      }}
                    >
                      <Ban className="h-4 w-4" />
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
