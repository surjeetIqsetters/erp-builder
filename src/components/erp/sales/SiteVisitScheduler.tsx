
'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { 
  CalendarDays, Plus, Clock, CheckCircle, XCircle, AlertTriangle, Car, User, Building,
  ChevronLeft, ChevronRight, MapPin, Phone, Mail, MessageSquare, Send, Ban,
  Eye, Edit, MoreVertical, Filter, Search, ArrowRight, Star, TrendingUp,
  CalendarClock, Users, BarChart3, FileText, CheckSquare, X, ChevronUp, ChevronDown,
  RefreshCw, Bell, BellOff, Loader2
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isTomorrow, 
  addDays, subDays, startOfWeek, endOfWeek, isThisWeek, isPast, parseISO, isValid } from 'date-fns';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

// ============================================
// TYPES
// ============================================

interface SiteVisit {
  id: string;
  leadId: string;
  lead?: {
    id: string;
    name: string;
    email?: string;
    phone: string;
    alternatePhone?: string;
    budgetMin?: number;
    budgetMax?: number;
    propertyType?: string;
    preferredLocation?: string;
  };
  projectId: string;
  project?: {
    id: string;
    name: string;
    location: string;
    city: string;
  };
  scheduledDate: Date | string;
  actualDate?: Date | string | null;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW' | 'RESCHEDULED';
  salesPersonId?: string | null;
  salesPerson?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
  } | null;
  accompanyingPersonId?: string | null;
  accompanyingPerson?: {
    id: string;
    name: string;
  } | null;
  pickupRequired: boolean;
  pickupLocation?: string | null;
  feedback?: string | null;
  interested?: boolean | null;
  interestLevel?: 'HIGH' | 'MEDIUM' | 'LOW' | null;
  notes?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  // Extended feedback fields
  interestedUnits?: string | null;
  budgetConfirmed?: boolean | null;
  objections?: string | null;
  nextAction?: string | null;
  followUpDate?: Date | string | null;
}

interface Lead {
  id: string;
  name: string;
  email?: string;
  phone: string;
  status: string;
  project?: { name: string } | null;
}

interface Project {
  id: string;
  name: string;
  location: string;
  status: string;
}

interface SalesPerson {
  id: string;
  name: string;
  email?: string;
  phone?: string;
}

interface VisitStatistics {
  totalVisits: number;
  completedVisits: number;
  cancelledVisits: number;
  noShowVisits: number;
  scheduledVisits: number;
  conversionRate: number;
  averageInterestLevel: { high: number; medium: number; low: number };
  visitsBySalesPerson: { id: string; name: string; count: number }[];
}

// ============================================
// STATUS CONFIG
// ============================================

const STATUS_CONFIG = {
  SCHEDULED: { 
    label: 'Scheduled', 
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    dotColor: 'bg-blue-500',
    icon: Clock 
  },
  COMPLETED: { 
    label: 'Completed', 
    color: 'bg-green-100 text-green-800 border-green-200',
    dotColor: 'bg-green-500',
    icon: CheckCircle 
  },
  CANCELLED: { 
    label: 'Cancelled', 
    color: 'bg-gray-100 text-gray-800 border-gray-200',
    dotColor: 'bg-gray-500',
    icon: XCircle 
  },
  NO_SHOW: { 
    label: 'No Show', 
    color: 'bg-red-100 text-red-800 border-red-200',
    dotColor: 'bg-red-500',
    icon: AlertTriangle 
  },
  RESCHEDULED: { 
    label: 'Rescheduled', 
    color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    dotColor: 'bg-yellow-500',
    icon: RefreshCw 
  },
} as const;

const INTEREST_LEVEL_CONFIG = {
  HIGH: { label: 'High', color: 'text-green-600', icon: TrendingUp },
  MEDIUM: { label: 'Medium', color: 'text-yellow-600', icon: Star },
  LOW: { label: 'Low', color: 'text-gray-600', icon: ArrowRight },
} as const;

// ============================================
// MAIN COMPONENT
// ============================================

export function SiteVisitScheduler() {
  // State
  const [visits, setVisits] = useState<SiteVisit[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [salesPersons, setSalesPersons] = useState<SalesPerson[]>([]);
  const [statistics, setStatistics] = useState<VisitStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedVisit, setSelectedVisit] = useState<SiteVisit | null>(null);
  const [isDetailSheetOpen, setIsDetailSheetOpen] = useState(false);
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
  const [isFeedbackDialogOpen, setIsFeedbackDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [visitsRes, leadsRes, projectsRes, usersRes] = await Promise.all([
        fetch('/api/site-visits?limit=100'),
        fetch('/api/erp?module=leads'),
        fetch('/api/projects'),
        fetch('/api/users?role=SALES_EXECUTIVE'),
      ]);

      const visitsData = await visitsRes.json();
      const leadsData = await leadsRes.json();
      const projectsData = await projectsRes.json();
      const usersData = await usersRes.json();

      setVisits(Array.isArray(visitsData.data) ? visitsData.data : Array.isArray(visitsData) ? visitsData : []);
      setLeads(Array.isArray(leadsData.data) ? leadsData.data : Array.isArray(leadsData) ? leadsData : []);
      setProjects(Array.isArray(projectsData) ? projectsData : projectsData.data || []);
      setSalesPersons(Array.isArray(usersData) ? usersData : usersData.users || []);

      // Calculate statistics
      calculateStatistics(Array.isArray(visitsData.data) ? visitsData.data : Array.isArray(visitsData) ? visitsData : []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Calculate statistics
  const calculateStatistics = (visitData: SiteVisit[]) => {
    const total = visitData.length;
    const completed = visitData.filter(v => v.status === 'COMPLETED').length;
    const cancelled = visitData.filter(v => v.status === 'CANCELLED').length;
    const noShow = visitData.filter(v => v.status === 'NO_SHOW').length;
    const scheduled = visitData.filter(v => v.status === 'SCHEDULED').length;

    // Calculate conversion rate (completed visits that led to interest)
    const interestedVisits = visitData.filter(v => v.status === 'COMPLETED' && v.interested === true).length;
    const conversionRate = completed > 0 ? (interestedVisits / completed) * 100 : 0;

    // Interest level distribution
    const highInterest = visitData.filter(v => v.interestLevel === 'HIGH').length;
    const mediumInterest = visitData.filter(v => v.interestLevel === 'MEDIUM').length;
    const lowInterest = visitData.filter(v => v.interestLevel === 'LOW').length;

    // Visits by sales person
    const salesPersonVisits: Record<string, { name: string; count: number }> = {};
    visitData.forEach(v => {
      if (v.salesPerson?.id) {
        if (!salesPersonVisits[v.salesPerson.id]) {
          salesPersonVisits[v.salesPerson.id] = { name: v.salesPerson.name, count: 0 };
        }
        salesPersonVisits[v.salesPerson.id].count++;
      }
    });

    setStatistics({
      totalVisits: total,
      completedVisits: completed,
      cancelledVisits: cancelled,
      noShowVisits: noShow,
      scheduledVisits: scheduled,
      conversionRate,
      averageInterestLevel: { high: highInterest, medium: mediumInterest, low: lowInterest },
      visitsBySalesPerson: Object.entries(salesPersonVisits).map(([id, data]) => ({ id, ...data })),
    });
  };

  // Filter visits
  const filteredVisits = useMemo(() => {
    return visits.filter(visit => {
      const matchesSearch = !searchTerm || 
        visit.lead?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        visit.lead?.phone?.includes(searchTerm) ||
        visit.project?.name?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || visit.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [visits, searchTerm, statusFilter]);

  // Get visits for selected date
  const selectedDateVisits = useMemo(() => {
    if (!selectedDate) return [];
    return filteredVisits.filter(visit => {
      const visitDate = new Date(visit.scheduledDate);
      return isSameDay(visitDate, selectedDate);
    });
  }, [filteredVisits, selectedDate]);

  // Categorized visits
  const categorizedVisits = useMemo(() => {
    const today = new Date();
    const todayVisits = filteredVisits.filter(v => isToday(new Date(v.scheduledDate)) && v.status === 'SCHEDULED');
    const tomorrowVisits = filteredVisits.filter(v => isTomorrow(new Date(v.scheduledDate)) && v.status === 'SCHEDULED');
    const thisWeekVisits = filteredVisits.filter(v => 
      isThisWeek(new Date(v.scheduledDate), { weekStartsOn: 1 }) && 
      !isToday(new Date(v.scheduledDate)) && 
      !isTomorrow(new Date(v.scheduledDate)) &&
      v.status === 'SCHEDULED'
    );
    const overdueVisits = filteredVisits.filter(v => 
      isPast(new Date(v.scheduledDate)) && 
      !isToday(new Date(v.scheduledDate)) &&
      v.status === 'SCHEDULED'
    );

    return { todayVisits, tomorrowVisits, thisWeekVisits, overdueVisits };
  }, [filteredVisits]);

  // Get calendar days with visits
  const getVisitsForDay = useCallback((date: Date) => {
    return filteredVisits.filter(visit => {
      const visitDate = new Date(visit.scheduledDate);
      return isSameDay(visitDate, date);
    });
  }, [filteredVisits]);

  // Navigate month
  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => direction === 'prev' ? subDays(startOfMonth(prev), 1) : addDays(endOfMonth(prev), 1));
  };

  // Handle visit selection
  const handleVisitSelect = (visit: SiteVisit) => {
    setSelectedVisit(visit);
    setIsDetailSheetOpen(true);
  };

  // Handle status update
  const handleStatusUpdate = async (visitId: string, action: string, data?: Record<string, unknown>) => {
    try {
      const response = await fetch(`/api/site-visits/${visitId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, data }),
      });

      if (!response.ok) throw new Error('Failed to update visit');
      
      toast.success('Visit updated successfully');
      fetchData();
      setIsDetailSheetOpen(false);
    } catch (error) {
      console.error('Error updating visit:', error);
      toast.error('Failed to update visit');
    }
  };

  // Calendar rendering
  const renderCalendar = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start: startDate, end: endDate });

    return (
      <div className="space-y-4">
        {/* Month Navigation */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">{format(currentMonth, 'MMMM yyyy')}</h3>
          <div className="flex gap-1">
            <Button variant="outline" size="icon" onClick={() => navigateMonth('prev')}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={() => navigateMonth('next')}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1">
          {/* Weekday headers */}
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
            <div key={day} className="text-center text-sm font-medium text-muted-foreground py-2">
              {day}
            </div>
          ))}
          
          {/* Calendar days */}
          {days.map((day, idx) => {
            const dayVisits = getVisitsForDay(day);
            const isCurrentMonth = day >= monthStart && day <= monthEnd;
            const isSelected = selectedDate && isSameDay(day, selectedDate);
            const isTodayDate = isToday(day);

            return (
              <button
                key={idx}
                onClick={() => setSelectedDate(day)}
                className={cn(
                  "relative min-h-[80px] p-2 rounded-lg border text-left transition-all",
                  isCurrentMonth ? "bg-background" : "bg-muted/30",
                  isSelected && "ring-2 ring-primary border-primary",
                  isTodayDate && "border-primary",
                  "hover:bg-accent"
                )}
              >
                <span className={cn(
                  "text-sm font-medium",
                  isTodayDate && "text-primary",
                  !isCurrentMonth && "text-muted-foreground"
                )}>
                  {format(day, 'd')}
                </span>
                
                {/* Visit indicators */}
                {dayVisits.length > 0 && (
                  <div className="mt-1 space-y-0.5">
                    {dayVisits.slice(0, 3).map((visit, i) => (
                      <div
                        key={i}
                        className={cn(
                          "h-1.5 rounded-full",
                          STATUS_CONFIG[visit.status as keyof typeof STATUS_CONFIG]?.dotColor || 'bg-gray-300'
                        )}
                      />
                    ))}
                    {dayVisits.length > 3 && (
                      <span className="text-xs text-muted-foreground">+{dayVisits.length - 3}</span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // Render visit list
  const renderVisitList = (visitList: SiteVisit[], title: string, highlight: boolean = false) => {
    if (visitList.length === 0) return null;

    return (
      <div className="space-y-2">
        <h4 className={cn("text-sm font-semibold flex items-center gap-2", highlight && "text-primary")}>
          {title}
          <Badge variant="secondary" className="text-xs">{visitList.length}</Badge>
        </h4>
        <div className="space-y-2">
          {visitList.map(visit => (
            <Card 
              key={visit.id} 
              className={cn(
                "cursor-pointer transition-all hover:shadow-md",
                highlight && "border-primary/50 bg-primary/5"
              )}
              onClick={() => handleVisitSelect(visit)}
            >
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>{visit.lead?.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-medium truncate">{visit.lead?.name}</p>
                        <p className="text-xs text-muted-foreground">{visit.lead?.phone}</p>
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <Badge className={cn("text-xs", STATUS_CONFIG[visit.status as keyof typeof STATUS_CONFIG]?.color)}>
                      {STATUS_CONFIG[visit.status as keyof typeof STATUS_CONFIG]?.label}
                    </Badge>
                    <p className="text-sm font-medium mt-1">
                      {format(new Date(visit.scheduledDate), 'h:mm a')}
                    </p>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Building className="h-3 w-3" />
                    {visit.project?.name}
                  </span>
                  {visit.pickupRequired && (
                    <span className="flex items-center gap-1 text-blue-600">
                      <Car className="h-3 w-3" />
                      Pickup
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Site Visit Scheduler</h1>
          <p className="text-muted-foreground">Manage and schedule property site visits</p>
        </div>
        <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Schedule Visit
            </Button>
          </DialogTrigger>
          <ScheduleVisitDialog
            leads={leads}
            projects={projects}
            salesPersons={salesPersons}
            onSuccess={() => {
              setIsScheduleDialogOpen(false);
              fetchData();
            }}
          />
        </Dialog>
      </div>

      {/* Statistics */}
      {statistics && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Visits</p>
                  <p className="text-2xl font-bold">{statistics.totalVisits}</p>
                </div>
                <CalendarDays className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Scheduled</p>
                  <p className="text-2xl font-bold text-blue-600">{statistics.scheduledVisits}</p>
                </div>
                <Clock className="h-8 w-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold text-green-600">{statistics.completedVisits}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-400" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">No Shows</p>
                  <p className="text-2xl font-bold text-red-600">{statistics.noShowVisits}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-400" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Conversion</p>
                  <p className="text-2xl font-bold text-purple-600">{statistics.conversionRate.toFixed(1)}%</p>
                </div>
                <TrendingUp className="h-8 w-8 text-purple-400" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">High Interest</p>
                  <p className="text-2xl font-bold text-emerald-600">{statistics.averageInterestLevel.high}</p>
                </div>
                <Star className="h-8 w-8 text-emerald-400" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Section */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5" />
              Calendar View
            </CardTitle>
            <CardDescription>Click on a day to see visits</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              renderCalendar()
            )}
          </CardContent>
        </Card>

        {/* Upcoming Visits Section */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Upcoming Visits
            </CardTitle>
            <CardDescription>Scheduled visits requiring attention</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[500px] pr-4">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="space-y-6">
                  {categorizedVisits.overdueVisits.length > 0 && (
                    <Alert variant="destructive" className="mb-4">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle>Overdue Visits</AlertTitle>
                      <AlertDescription>
                        {categorizedVisits.overdueVisits.length} scheduled visit(s) have passed
                      </AlertDescription>
                    </Alert>
                  )}
                  
                  {renderVisitList(categorizedVisits.todayVisits, "Today's Visits", true)}
                  {renderVisitList(categorizedVisits.tomorrowVisits, "Tomorrow's Visits")}
                  {renderVisitList(categorizedVisits.thisWeekVisits, "This Week")}
                  {renderVisitList(categorizedVisits.overdueVisits, "Overdue", false)}

                  {selectedDateVisits.length > 0 && selectedDate && !isToday(selectedDate) && (
                    renderVisitList(selectedDateVisits, format(selectedDate, 'EEEE, MMM d'))
                  )}

                  {filteredVisits.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <CalendarDays className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No upcoming visits</p>
                    </div>
                  )}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Legend */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-6">
            <span className="text-sm font-medium">Status Legend:</span>
            {Object.entries(STATUS_CONFIG).map(([key, config]) => (
              <div key={key} className="flex items-center gap-2">
                <div className={cn("h-3 w-3 rounded-full", config.dotColor)} />
                <span className="text-sm">{config.label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Analytics Section */}
      {statistics && statistics.visitsBySalesPerson.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Visits by Sales Person
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {statistics.visitsBySalesPerson.slice(0, 8).map((sp, idx) => (
                <Card key={sp.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{sp.name.split(' ').map(n => n[0]).join('').slice(0, 2)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{sp.name}</p>
                        <p className="text-sm text-muted-foreground">{sp.count} visits</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Visit Detail Sheet */}
      <Sheet open={isDetailSheetOpen} onOpenChange={setIsDetailSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Visit Details</SheetTitle>
            <SheetDescription>View and manage this site visit</SheetDescription>
          </SheetHeader>
          {selectedVisit && (
            <VisitDetailPanel
              visit={selectedVisit}
              onStatusUpdate={handleStatusUpdate}
              onOpenFeedback={() => {
                setIsDetailSheetOpen(false);
                setIsFeedbackDialogOpen(true);
              }}
            />
          )}
        </SheetContent>
      </Sheet>

      {/* Feedback Dialog */}
      <Dialog open={isFeedbackDialogOpen} onOpenChange={setIsFeedbackDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Visit Feedback</DialogTitle>
            <DialogDescription>Record feedback for this site visit</DialogDescription>
          </DialogHeader>
          {selectedVisit && (
            <FeedbackForm
              visit={selectedVisit}
              onSuccess={() => {
                setIsFeedbackDialogOpen(false);
                fetchData();
              }}
              onCancel={() => setIsFeedbackDialogOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================
// SCHEDULE VISIT DIALOG
// ============================================

interface ScheduleVisitDialogProps {
  leads: Lead[];
  projects: Project[];
  salesPersons: SalesPerson[];
  onSuccess: () => void;
}

function ScheduleVisitDialog({ leads, projects, salesPersons, onSuccess }: ScheduleVisitDialogProps) {
  const [formData, setFormData] = useState({
    leadId: '',
    projectId: '',
    scheduledDate: '',
    scheduledTime: '10:00',
    duration: '60',
    pickupRequired: false,
    pickupLocation: '',
    salesPersonId: '',
    notes: '',
    sendSms: true,
    sendEmail: true,
  });
  const [loading, setLoading] = useState(false);
  const [leadSearchOpen, setLeadSearchOpen] = useState(false);
  const [leadSearchTerm, setLeadSearchTerm] = useState('');

  const filteredLeads = leads.filter(lead => 
    lead.name.toLowerCase().includes(leadSearchTerm.toLowerCase()) ||
    lead.phone.includes(leadSearchTerm)
  );

  const selectedLead = leads.find(l => l.id === formData.leadId);
  const selectedProject = projects.find(p => p.id === formData.projectId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.leadId || !formData.projectId || !formData.scheduledDate) {
      toast.error('Please fill all required fields');
      return;
    }

    setLoading(true);
    try {
      const scheduledDateTime = new Date(`${formData.scheduledDate}T${formData.scheduledTime}:00`);
      
      const response = await fetch('/api/site-visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: formData.leadId,
          projectId: formData.projectId,
          scheduledDate: scheduledDateTime.toISOString(),
          salesPersonId: formData.salesPersonId || null,
          pickupRequired: formData.pickupRequired,
          pickupLocation: formData.pickupLocation || null,
          notes: formData.notes || null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to schedule visit');
      }

      toast.success('Site visit scheduled successfully');
      
      // Reset form
      setFormData({
        leadId: '',
        projectId: '',
        scheduledDate: '',
        scheduledTime: '10:00',
        duration: '60',
        pickupRequired: false,
        pickupLocation: '',
        salesPersonId: '',
        notes: '',
        sendSms: true,
        sendEmail: true,
      });

      onSuccess();
    } catch (error) {
      console.error('Error scheduling visit:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to schedule visit');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Schedule New Site Visit</DialogTitle>
        <DialogDescription>Create a new site visit for a lead</DialogDescription>
      </DialogHeader>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Lead Selection */}
        <div className="space-y-2">
          <Label>Lead *</Label>
          <Popover open={leadSearchOpen} onOpenChange={setLeadSearchOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-full justify-between">
                {selectedLead ? (
                  <div className="flex items-center gap-2">
                    <span>{selectedLead.name}</span>
                    <span className="text-muted-foreground">({selectedLead.phone})</span>
                  </div>
                ) : (
                  <span className="text-muted-foreground">Select lead...</span>
                )}
                <ChevronDown className="h-4 w-4 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0" align="start">
              <Command>
                <CommandInput 
                  placeholder="Search leads..." 
                  value={leadSearchTerm}
                  onValueChange={setLeadSearchTerm}
                />
                <CommandList>
                  <CommandEmpty>No leads found</CommandEmpty>
                  <CommandGroup>
                    {filteredLeads.slice(0, 20).map(lead => (
                      <CommandItem
                        key={lead.id}
                        value={lead.id}
                        onSelect={() => {
                          setFormData(prev => ({ ...prev, leadId: lead.id }));
                          setLeadSearchOpen(false);
                          setLeadSearchTerm('');
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarFallback>{lead.name.split(' ').map(n => n[0]).join('').slice(0, 2)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{lead.name}</p>
                            <p className="text-xs text-muted-foreground">{lead.phone}</p>
                          </div>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        {/* Project Selection */}
        <div className="space-y-2">
          <Label htmlFor="projectId">Project *</Label>
          <Select
            value={formData.projectId}
            onValueChange={(value) => setFormData(prev => ({ ...prev, projectId: value }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select project to visit" />
            </SelectTrigger>
            <SelectContent>
              {projects.map(project => (
                <SelectItem key={project.id} value={project.id}>
                  <div className="flex items-center gap-2">
                    <Building className="h-4 w-4" />
                    {project.name}
                    <span className="text-muted-foreground">- {project.location}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Date and Time */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="scheduledDate">Date *</Label>
            <Input
              id="scheduledDate"
              type="date"
              value={formData.scheduledDate}
              onChange={(e) => setFormData(prev => ({ ...prev, scheduledDate: e.target.value }))}
              min={format(new Date(), 'yyyy-MM-dd')}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="scheduledTime">Time</Label>
            <Input
              id="scheduledTime"
              type="time"
              value={formData.scheduledTime}
              onChange={(e) => setFormData(prev => ({ ...prev, scheduledTime: e.target.value }))}
            />
          </div>
        </div>

        {/* Duration */}
        <div className="space-y-2">
          <Label htmlFor="duration">Estimated Duration (minutes)</Label>
          <Select
            value={formData.duration}
            onValueChange={(value) => setFormData(prev => ({ ...prev, duration: value }))}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {['30', '45', '60', '90', '120', '180'].map(d => (
                <SelectItem key={d} value={d}>{d} minutes</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Pickup Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="pickupRequired">Pickup Required</Label>
            <Switch
              id="pickupRequired"
              checked={formData.pickupRequired}
              onCheckedChange={(checked) => setFormData(prev => ({ ...prev, pickupRequired: checked }))}
            />
          </div>
          {formData.pickupRequired && (
            <div className="space-y-2">
              <Label htmlFor="pickupLocation">Pickup Location</Label>
              <Input
                id="pickupLocation"
                value={formData.pickupLocation}
                onChange={(e) => setFormData(prev => ({ ...prev, pickupLocation: e.target.value }))}
                placeholder="Enter pickup address"
              />
            </div>
          )}
        </div>

        {/* Sales Person */}
        <div className="space-y-2">
          <Label htmlFor="salesPersonId">Assigned Sales Person</Label>
          <Select
            value={formData.salesPersonId}
            onValueChange={(value) => setFormData(prev => ({ ...prev, salesPersonId: value }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Auto-assign or select manually" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Auto-assign">Auto-assign</SelectItem>
              {salesPersons.map(sp => (
                <SelectItem key={sp.id} value={sp.id}>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    {sp.name}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Notes */}
        <div className="space-y-2">
          <Label htmlFor="notes">Notes / Special Instructions</Label>
          <Textarea
            id="notes"
            value={formData.notes}
            onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
            placeholder="Any special requirements or instructions..."
            rows={3}
          />
        </div>

        {/* Notifications */}
        <div className="space-y-4">
          <Label>Send Confirmation</Label>
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <Switch
                id="sendSms"
                checked={formData.sendSms}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, sendSms: checked }))}
              />
              <Label htmlFor="sendSms" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                SMS
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="sendEmail"
                checked={formData.sendEmail}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, sendEmail: checked }))}
              />
              <Label htmlFor="sendEmail" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email
              </Label>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onSuccess()}>Cancel</Button>
          <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Schedule Visit
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

// ============================================
// VISIT DETAIL PANEL
// ============================================

interface VisitDetailPanelProps {
  visit: SiteVisit;
  onStatusUpdate: (visitId: string, action: string, data?: Record<string, unknown>) => void;
  onOpenFeedback: () => void;
}

function VisitDetailPanel({ visit, onStatusUpdate, onOpenFeedback }: VisitDetailPanelProps) {
  const StatusIcon = STATUS_CONFIG[visit.status as keyof typeof STATUS_CONFIG]?.icon || Clock;
  
  return (
    <div className="space-y-6 mt-6">
      {/* Lead Info */}
      <div className="flex items-center gap-4">
        <Avatar className="h-16 w-16">
          <AvatarFallback className="text-lg">
            {visit.lead?.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <h3 className="text-lg font-semibold">{visit.lead?.name}</h3>
          <div className="flex flex-wrap gap-3 mt-1">
            {visit.lead?.phone && (
              <a href={`tel:${visit.lead.phone}`} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
                <Phone className="h-4 w-4" />
                {visit.lead.phone}
              </a>
            )}
            {visit.lead?.email && (
              <a href={`mailto:${visit.lead.email}`} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
                <Mail className="h-4 w-4" />
                {visit.lead.email}
              </a>
            )}
          </div>
        </div>
        <Badge className={cn("text-sm", STATUS_CONFIG[visit.status as keyof typeof STATUS_CONFIG]?.color)}>
          <StatusIcon className="h-4 w-4 mr-1" />
          {STATUS_CONFIG[visit.status as keyof typeof STATUS_CONFIG]?.label}
        </Badge>
      </div>

      <Separator />

      {/* Visit Details */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Project</p>
          <p className="font-medium flex items-center gap-2">
            <Building className="h-4 w-4" />
            {visit.project?.name}
          </p>
          <p className="text-sm text-muted-foreground">{visit.project?.location}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Date & Time</p>
          <p className="font-medium">{format(new Date(visit.scheduledDate), 'dd MMM yyyy')}</p>
          <p className="text-sm text-muted-foreground">{format(new Date(visit.scheduledDate), 'h:mm a')}</p>
        </div>
        {visit.salesPerson && (
          <div>
            <p className="text-sm text-muted-foreground">Assigned To</p>
            <div className="flex items-center gap-2">
              <Avatar className="h-6 w-6">
                <AvatarFallback className="text-xs">
                  {visit.salesPerson.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </AvatarFallback>
              </Avatar>
              <span className="font-medium">{visit.salesPerson.name}</span>
            </div>
          </div>
        )}
        {visit.pickupRequired && (
          <div>
            <p className="text-sm text-muted-foreground">Pickup Location</p>
            <p className="font-medium flex items-center gap-1">
              <Car className="h-4 w-4 text-blue-600" />
              {visit.pickupLocation || 'Required'}
            </p>
          </div>
        )}
      </div>

      {/* Notes */}
      {visit.notes && (
        <div>
          <p className="text-sm text-muted-foreground mb-1">Notes</p>
          <p className="text-sm bg-muted p-3 rounded-lg">{visit.notes}</p>
        </div>
      )}

      {/* Feedback (if completed) */}
      {visit.status === 'COMPLETED' && visit.feedback && (
        <>
          <Separator />
          <div>
            <h4 className="font-medium mb-2">Visit Feedback</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Interest Level</span>
                <Badge className={cn(
                  visit.interestLevel && INTEREST_LEVEL_CONFIG[visit.interestLevel as keyof typeof INTEREST_LEVEL_CONFIG]?.color
                )}>
                  {visit.interestLevel || 'Not specified'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Interested</span>
                <Badge variant={visit.interested ? 'default' : 'secondary'}>
                  {visit.interested ? 'Yes' : 'No'}
                </Badge>
              </div>
              {visit.feedback && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Feedback</p>
                  <p className="text-sm bg-muted p-3 rounded-lg">{visit.feedback}</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <Separator />

      {/* Actions */}
      {visit.status === 'SCHEDULED' && (
        <div className="space-y-3">
          <Button className="w-full" onClick={onOpenFeedback}>
            <CheckCircle className="h-4 w-4 mr-2" />
            Complete Visit
          </Button>
          <div className="grid grid-cols-2 gap-3">
            <Button 
              variant="outline" 
              onClick={() => onStatusUpdate(visit.id, 'noShow')}
            >
              <AlertTriangle className="h-4 w-4 mr-2" />
              No Show
            </Button>
            <Button 
              variant="destructive"
              onClick={() => onStatusUpdate(visit.id, 'cancel', { reason: 'Cancelled by user' })}
            >
              <Ban className="h-4 w-4 mr-2" />
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Contact Actions */}
      <div className="flex gap-2">
        {visit.lead?.phone && (
          <Button variant="outline" className="flex-1" asChild>
            <a href={`tel:${visit.lead.phone}`}>
              <Phone className="h-4 w-4 mr-2" />
              Call
            </a>
          </Button>
        )}
        {visit.lead?.phone && (
          <Button variant="outline" className="flex-1" asChild>
            <a href={`https://wa.me/${visit.lead.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">
              <MessageSquare className="h-4 w-4 mr-2" />
              WhatsApp
            </a>
          </Button>
        )}
      </div>
    </div>
  );
}

// ============================================
// FEEDBACK FORM
// ============================================

interface FeedbackFormProps {
  visit: SiteVisit;
  onSuccess: () => void;
  onCancel: () => void;
}

function FeedbackForm({ visit, onSuccess, onCancel }: FeedbackFormProps) {
  const [formData, setFormData] = useState({
    interestLevel: visit.interestLevel || 'MEDIUM',
    interested: visit.interested ?? true,
    feedback: visit.feedback || '',
    interestedUnits: visit.interestedUnits || '',
    budgetConfirmed: visit.budgetConfirmed ?? true,
    objections: visit.objections || '',
    nextAction: visit.nextAction || '',
    followUpDate: visit.followUpDate ? format(new Date(visit.followUpDate), 'yyyy-MM-dd') : '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`/api/site-visits/${visit.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'complete',
          data: {
            feedback: formData.feedback,
            interested: formData.interested,
            interestLevel: formData.interestLevel,
            interestedUnits: formData.interestedUnits,
            budgetConfirmed: formData.budgetConfirmed,
            objections: formData.objections,
            nextAction: formData.nextAction,
            followUpDate: formData.followUpDate ? new Date(formData.followUpDate).toISOString() : null,
          },
        }),
      });

      if (!response.ok) throw new Error('Failed to submit feedback');

      toast.success('Feedback submitted successfully');
      onSuccess();
    } catch (error) {
      console.error('Error submitting feedback:', error);
      toast.error('Failed to submit feedback');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Interest Level */}
      <div className="space-y-3">
        <Label>Interest Level</Label>
        <RadioGroup
          value={formData.interestLevel}
          onValueChange={(value) => setFormData(prev => ({ ...prev, interestLevel: value as 'HIGH' | 'MEDIUM' | 'LOW' }))}
          className="flex gap-4"
        >
          {Object.entries(INTEREST_LEVEL_CONFIG).map(([key, config]) => {
            const Icon = config.icon;
            return (
              <div key={key} className="flex items-center space-x-2">
                <RadioGroupItem value={key} id={`interest-${key}`} />
                <Label htmlFor={`interest-${key}`} className="flex items-center gap-1 cursor-pointer">
                  <Icon className={cn("h-4 w-4", config.color)} />
                  {config.label}
                </Label>
              </div>
            );
          })}
        </RadioGroup>
      </div>

      {/* Overall Interest */}
      <div className="flex items-center justify-between">
        <Label htmlFor="interested">Interested in Purchase</Label>
        <Switch
          id="interested"
          checked={formData.interested}
          onCheckedChange={(checked) => setFormData(prev => ({ ...prev, interested: checked }))}
        />
      </div>

      {/* Interested Units */}
      <div className="space-y-2">
        <Label htmlFor="interestedUnits">Specific Units Interested In</Label>
        <Input
          id="interestedUnits"
          value={formData.interestedUnits}
          onChange={(e) => setFormData(prev => ({ ...prev, interestedUnits: e.target.value }))}
          placeholder="e.g., A-101, B-205 (comma separated)"
        />
      </div>

      {/* Budget Confirmation */}
      <div className="flex items-center justify-between">
        <Label htmlFor="budgetConfirmed">Budget Confirmed</Label>
        <Switch
          id="budgetConfirmed"
          checked={formData.budgetConfirmed}
          onCheckedChange={(checked) => setFormData(prev => ({ ...prev, budgetConfirmed: checked }))}
        />
      </div>

      {/* Objections */}
      <div className="space-y-2">
        <Label htmlFor="objections">Objections / Concerns</Label>
        <Textarea
          id="objections"
          value={formData.objections}
          onChange={(e) => setFormData(prev => ({ ...prev, objections: e.target.value }))}
          placeholder="Any concerns or objections raised by the lead..."
          rows={2}
        />
      </div>

      {/* Feedback */}
      <div className="space-y-2">
        <Label htmlFor="feedback">Detailed Feedback *</Label>
        <Textarea
          id="feedback"
          value={formData.feedback}
          onChange={(e) => setFormData(prev => ({ ...prev, feedback: e.target.value }))}
          placeholder="Overall feedback about the visit..."
          rows={3}
          required
        />
      </div>

      {/* Next Action */}
      <div className="space-y-2">
        <Label htmlFor="nextAction">Next Action Required</Label>
        <Select
          value={formData.nextAction}
          onValueChange={(value) => setFormData(prev => ({ ...prev, nextAction: value }))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select next action" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="FOLLOW_UP">Schedule Follow-up Call</SelectItem>
            <SelectItem value="SEND_QUOTE">Send Price Quote</SelectItem>
            <SelectItem value="BOOKING">Proceed to Booking</SelectItem>
            <SelectItem value="SITE_VISIT">Schedule Another Visit</SelectItem>
            <SelectItem value="NEGOTIATION">Price Negotiation</SelectItem>
            <SelectItem value="WAIT">Wait for Customer Response</SelectItem>
            <SelectItem value="CLOSE_LOST">Close as Lost</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Follow-up Date */}
      <div className="space-y-2">
        <Label htmlFor="followUpDate">Follow-up Date</Label>
        <Input
          id="followUpDate"
          type="date"
          value={formData.followUpDate}
          onChange={(e) => setFormData(prev => ({ ...prev, followUpDate: e.target.value }))}
          min={format(new Date(), 'yyyy-MM-dd')}
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Submit Feedback
        </Button>
      </DialogFooter>
    </form>
  );
}

export default SiteVisitScheduler;
