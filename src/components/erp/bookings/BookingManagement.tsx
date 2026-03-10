'use client';

// ============================================
// BOOKING MANAGEMENT MODULE
// Complete booking lifecycle with payment plans
// ============================================

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Plus, Search, FileText, Calendar, DollarSign, User, Building,
  CheckCircle, XCircle, AlertTriangle, Clock, Edit, Trash2,
  Eye, Download, Send, Printer, MoreHorizontal, ChevronRight,
  CreditCard, Wallet, Building2, FileCheck, Signature, Lock,
  RefreshCw, Key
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

// Types
interface Booking {
  id: string;
  bookingNumber: string;
  
  // Property & Customer
  propertyId: string;
  property?: Property;
  customerId: string;
  customer?: Customer;
  
  // Sales details
  salesPersonId?: string;
  salesPerson?: { id: string; name: string };
  channelPartnerId?: string;
  channelPartner?: { id: string; name: string; code: string };
  
  // Pricing
  baseAmount: number;
  plcAmount: number;
  otherCharges: number;
  gstAmount: number;
  totalAmount: number;
  
  // Discount
  discountAmount: number;
  discountReason?: string;
  discountApprovedBy?: string;
  discountApprovedAt?: Date;
  
  // Booking amount
  bookingAmount: number;
  bookingDate: Date;
  
  // Payment plan
  paymentPlanType: PaymentPlanType;
  paymentPlanDetails?: PaymentPlanDetails;
  
  // Status
  status: BookingStatus;
  statusReason?: string;
  
  // Agreement
  agreementNumber?: string;
  agreementDate?: Date;
  agreementSentAt?: Date;
  agreementSignedAt?: Date;
  
  // Approval
  approvedById?: string;
  approvedAt?: Date;
  
  // Cancellation
  cancelledAt?: Date;
  cancelledById?: string;
  cancellationReason?: string;
  refundAmount?: number;
  refundStatus?: RefundStatus;
  
  // Possession
  expectedPossessionDate?: Date;
  actualPossessionDate?: Date;
  
  // Unit blocking
  blockedAt?: Date;
  blockingExpiry?: Date;
  
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  
  payments?: Payment[];
}

interface Property {
  id: string;
  unitNumber: string;
  configuration: string;
  area: number;
  totalAmount: number;
  floorNumber: number;
  status: string;
  project?: { id: string; name: string };
  tower?: { id: string; name: string };
}

interface Customer {
  id: string;
  name: string;
  email?: string;
  phone: string;
  address?: string;
}

interface Payment {
  id: string;
  paymentNumber: string;
  paymentType: 'BOOKING_AMOUNT' | 'INSTALLMENT' | 'MAINTENANCE' | 'OTHER';
  installmentNumber?: number;
  dueAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  dueDate: Date;
  paidDate?: Date;
  status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  paymentMethod?: 'CASH' | 'CHEQUE' | 'NEFT' | 'RTGS' | 'UPI' | 'CARD';
}

interface PaymentPlanDetails {
  milestones: PaymentMilestone[];
  totalAmount: number;
  gstPercentage: number;
}

interface PaymentMilestone {
  name: string;
  percentage: number;
  amount: number;
  trigger: string;
  dueDate?: Date;
  status: 'PENDING' | 'DUE' | 'PAID';
}

type PaymentPlanType = 
  | 'FULL' 
  | 'CONSTRUCTION_LINKED' 
  | 'POSSESSION_LINKED' 
  | 'TIME_LINKED' 
  | 'CUSTOM';

type BookingStatus = 
  | 'BLOCKED' 
  | 'PENDING' 
  | 'CONFIRMED' 
  | 'AGREEMENT_SENT' 
  | 'AGREEMENT_SIGNED' 
  | 'CANCELLED' 
  | 'REFUNDED';

type RefundStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED';

// Timeline Types
type TimelineEventType = 
  | 'BOOKING_CREATED'
  | 'STATUS_CHANGE'
  | 'PAYMENT_RECEIVED'
  | 'PAYMENT_OVERDUE'
  | 'AGREEMENT_SENT'
  | 'AGREEMENT_SIGNED'
  | 'POSSESSION_UPDATED'
  | 'DISCOUNT_APPROVED'
  | 'BOOKING_CANCELLED'
  | 'REFUND_PROCESSED';

interface TimelineEvent {
  id: string;
  type: TimelineEventType;
  title: string;
  description: string;
  timestamp: Date | string;
  amount?: number;
  metadata?: Record<string, unknown>;
  icon?: string;
  color?: string;
}

interface PaymentMilestone {
  id: string;
  name: string;
  dueAmount: number;
  paidAmount: number;
  dueDate: Date | string | null;
  paidDate: Date | string | null;
  status: string;
  installmentNumber?: number;
}

interface TimelineData {
  events: TimelineEvent[];
  paymentMilestones: PaymentMilestone[];
  paymentSummary: {
    totalDue: number;
    totalPaid: number;
    totalOutstanding: number;
    paymentProgress: number;
    overduePayments: number;
    totalMilestones: number;
    paidMilestones: number;
  };
  bookingInfo: {
    id: string;
    bookingNumber: string;
    status: string;
    totalAmount: number;
    paymentPlanType: string;
  };
}

// Constants
const BOOKING_STATUSES: { value: BookingStatus; label: string; color: string }[] = [
  { value: 'BLOCKED', label: 'Blocked', color: 'bg-yellow-500' },
  { value: 'PENDING', label: 'Pending', color: 'bg-orange-500' },
  { value: 'CONFIRMED', label: 'Confirmed', color: 'bg-green-500' },
  { value: 'AGREEMENT_SENT', label: 'Agreement Sent', color: 'bg-blue-500' },
  { value: 'AGREEMENT_SIGNED', label: 'Signed', color: 'bg-emerald-500' },
  { value: 'CANCELLED', label: 'Cancelled', color: 'bg-red-500' },
  { value: 'REFUNDED', label: 'Refunded', color: 'bg-gray-500' },
];

const PAYMENT_PLANS: { value: PaymentPlanType; label: string; description: string }[] = [
  { value: 'FULL', label: 'Full Payment', description: '100% payment at booking with special discount' },
  { value: 'CONSTRUCTION_LINKED', label: 'Construction Linked (CLP)', description: 'Payments linked to construction milestones' },
  { value: 'POSSESSION_LINKED', label: 'Possession Linked (PLP)', description: '20% at booking, 80% at possession' },
  { value: 'TIME_LINKED', label: 'Time Linked', description: 'Fixed payment schedule regardless of construction' },
  { value: 'CUSTOM', label: 'Custom Plan', description: 'Customized payment schedule' },
];

// Default payment plan templates
const CLP_MILESTONES = [
  { name: 'Booking Amount', percentage: 10, trigger: 'On Booking' },
  { name: 'Agreement Signing', percentage: 15, trigger: 'Within 30 days' },
  { name: 'Foundation', percentage: 10, trigger: 'Foundation Complete' },
  { name: 'Ground Floor Slab', percentage: 10, trigger: 'Ground Floor Slab Cast' },
  { name: '1st Floor Slab', percentage: 10, trigger: '1st Floor Slab Cast' },
  { name: 'Structure Complete', percentage: 15, trigger: 'RCC Structure Ready' },
  { name: 'Brickwork & Plastering', percentage: 10, trigger: 'Brickwork Complete' },
  { name: 'Flooring & Finishing', percentage: 10, trigger: 'Flooring Started' },
  { name: 'Possession', percentage: 10, trigger: 'Ready for Possession' },
];

const PLP_MILESTONES = [
  { name: 'Booking Amount', percentage: 20, trigger: 'On Booking' },
  { name: 'Possession', percentage: 80, trigger: 'Ready for Possession' },
];

// Helper functions
const formatCurrency = (amount: number | undefined) => {
  if (!amount && amount !== 0) return '-';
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

// Relative time helper
const getRelativeTime = (date: Date | string) => {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  return formatDate(date);
};

// Timeline event icon/color configuration
const TIMELINE_CONFIG: Record<TimelineEventType, { icon: React.ReactNode; color: string; bgColor: string }> = {
  BOOKING_CREATED: { icon: <CheckCircle className="h-4 w-4" />, color: 'text-blue-600', bgColor: 'bg-blue-100' },
  STATUS_CHANGE: { icon: <RefreshCw className="h-4 w-4" />, color: 'text-purple-600', bgColor: 'bg-purple-100' },
  PAYMENT_RECEIVED: { icon: <DollarSign className="h-4 w-4" />, color: 'text-green-600', bgColor: 'bg-green-100' },
  PAYMENT_OVERDUE: { icon: <AlertTriangle className="h-4 w-4" />, color: 'text-red-600', bgColor: 'bg-red-100' },
  AGREEMENT_SENT: { icon: <FileText className="h-4 w-4" />, color: 'text-orange-600', bgColor: 'bg-orange-100' },
  AGREEMENT_SIGNED: { icon: <FileText className="h-4 w-4" />, color: 'text-orange-600', bgColor: 'bg-orange-100' },
  POSSESSION_UPDATED: { icon: <Key className="h-4 w-4" />, color: 'text-cyan-600', bgColor: 'bg-cyan-100' },
  DISCOUNT_APPROVED: { icon: <CheckCircle className="h-4 w-4" />, color: 'text-green-600', bgColor: 'bg-green-100' },
  BOOKING_CANCELLED: { icon: <XCircle className="h-4 w-4" />, color: 'text-red-600', bgColor: 'bg-red-100' },
  REFUND_PROCESSED: { icon: <Wallet className="h-4 w-4" />, color: 'text-gray-600', bgColor: 'bg-gray-100' },
};

// Main Component
export function BookingManagement() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [activeView, setActiveView] = useState<'list' | 'detail'>('list');
  
  // Timeline state
  const [timelineData, setTimelineData] = useState<TimelineData | null>(null);
  const [timelineLoading, setTimelineLoading] = useState(false);
  
  // Filters
  const [filters, setFilters] = useState({
    status: 'all',
    paymentPlan: 'all',
    search: '',
  });
  
  // Dialogs
  const [newBookingOpen, setNewBookingOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [paymentPlanOpen, setPaymentPlanOpen] = useState(false);
  
  // New booking form
  const [newBooking, setNewBooking] = useState({
    propertyId: '',
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    paymentPlanType: 'CONSTRUCTION_LINKED' as PaymentPlanType,
    bookingAmount: 0,
  });

  // Fetch bookings
  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/erp?module=bookings');
      const data = await response.json();
      if (data.success) {
        setBookings(data.data);
      }
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Fetch timeline data when selectedBooking changes
  const fetchTimelineData = useCallback(async (bookingId: string) => {
    setTimelineLoading(true);
    try {
      const response = await fetch(`/api/bookings/${bookingId}/timeline`);
      const data = await response.json();
      if (data.success) {
        setTimelineData(data.data);
      }
    } catch (error) {
      console.error('Error fetching timeline:', error);
    } finally {
      setTimelineLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedBooking && activeView === 'detail') {
      fetchTimelineData(selectedBooking.id);
    }
  }, [selectedBooking, activeView, fetchTimelineData]);

  // Filter bookings
  const filteredBookings = bookings.filter((booking) => {
    if (filters.status !== 'all' && booking.status !== filters.status) return false;
    if (filters.paymentPlan !== 'all' && booking.paymentPlanType !== filters.paymentPlan) return false;
    if (filters.search) {
      const search = filters.search.toLowerCase();
      if (!booking.bookingNumber.toLowerCase().includes(search) &&
          !booking.property?.unitNumber.toLowerCase().includes(search) &&
          !booking.customer?.name.toLowerCase().includes(search)) {
        return false;
      }
    }
    return true;
  });

  // Statistics
  const stats = {
    total: bookings.length,
    blocked: bookings.filter(b => b.status === 'BLOCKED').length,
    pending: bookings.filter(b => b.status === 'PENDING').length,
    confirmed: bookings.filter(b => b.status === 'CONFIRMED' || b.status === 'AGREEMENT_SIGNED').length,
    cancelled: bookings.filter(b => b.status === 'CANCELLED').length,
    totalRevenue: bookings.reduce((sum, b) => sum + b.totalAmount, 0),
    pendingPayments: bookings.reduce((sum, b) => {
      const outstanding = b.payments?.reduce((s, p) => s + p.outstandingAmount, 0) || 0;
      return sum + outstanding;
    }, 0),
  };

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Total Bookings</p>
            <p className="text-2xl font-bold">{stats.total}</p>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Blocked</p>
            <p className="text-2xl font-bold text-yellow-600">{stats.blocked}</p>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Pending</p>
            <p className="text-2xl font-bold text-orange-600">{stats.pending}</p>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Confirmed</p>
            <p className="text-2xl font-bold text-green-600">{stats.confirmed}</p>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Cancelled</p>
            <p className="text-2xl font-bold text-red-600">{stats.cancelled}</p>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Total Revenue</p>
            <p className="text-xl font-bold">{formatCurrency(stats.totalRevenue)}</p>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Pending Collection</p>
            <p className="text-xl font-bold text-amber-600">{formatCurrency(stats.pendingPayments)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between">
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search bookings..."
              className="pl-10 w-64"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
          <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {BOOKING_STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filters.paymentPlan} onValueChange={(v) => setFilters({ ...filters, paymentPlan: v })}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Payment Plan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Plans</SelectItem>
              {PAYMENT_PLANS.map((p) => (
                <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Dialog open={newBookingOpen} onOpenChange={setNewBookingOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Booking
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create New Booking</DialogTitle>
                <DialogDescription>Fill in the booking details to block a unit</DialogDescription>
              </DialogHeader>
              
              <Tabs defaultValue="property" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="property">Property</TabsTrigger>
                  <TabsTrigger value="customer">Customer</TabsTrigger>
                  <TabsTrigger value="pricing">Pricing</TabsTrigger>
                  <TabsTrigger value="payment">Payment Plan</TabsTrigger>
                </TabsList>
                
                <TabsContent value="property" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label>Select Property</Label>
                    <Select value={newBooking.propertyId} onValueChange={(v) => setNewBooking({ ...newBooking, propertyId: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Search by project, tower, or unit" />
                      </SelectTrigger>
                      <SelectContent>
                        {/* Properties would be loaded from API */}
                      </SelectContent>
                    </Select>
                  </div>
                  <Alert>
                    <Lock className="h-4 w-4" />
                    <AlertDescription>
                      Unit will be blocked for 14 days upon booking creation. Blocking expires automatically if not confirmed.
                    </AlertDescription>
                  </Alert>
                </TabsContent>
                
                <TabsContent value="customer" className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Customer Name *</Label>
                      <Input
                        value={newBooking.customerName}
                        onChange={(e) => setNewBooking({ ...newBooking, customerName: e.target.value })}
                        placeholder="Full name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Phone *</Label>
                      <Input
                        value={newBooking.customerPhone}
                        onChange={(e) => setNewBooking({ ...newBooking, customerPhone: e.target.value })}
                        placeholder="+91-XXXXXXXXXX"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      value={newBooking.customerEmail}
                      onChange={(e) => setNewBooking({ ...newBooking, customerEmail: e.target.value })}
                      placeholder="email@example.com"
                    />
                  </div>
                </TabsContent>
                
                <TabsContent value="pricing" className="space-y-4 mt-4">
                  <div className="p-4 border rounded-lg bg-slate-50 dark:bg-slate-800">
                    <h4 className="font-semibold mb-3">Property Pricing</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Base Amount</span>
                        <span className="font-medium">{formatCurrency(0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>PLC Charges</span>
                        <span className="font-medium">{formatCurrency(0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Other Charges</span>
                        <span className="font-medium">{formatCurrency(0)}</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span className="font-medium">{formatCurrency(0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>GST (5%)</span>
                        <span className="font-medium">{formatCurrency(0)}</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between text-lg font-bold">
                        <span>Total Amount</span>
                        <span>{formatCurrency(0)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Discount Amount</Label>
                    <div className="flex gap-2">
                      <Input type="number" placeholder="0" />
                      <Button variant="outline" type="button">Request Approval</Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Discounts over 2% require manager approval
                    </p>
                  </div>
                </TabsContent>
                
                <TabsContent value="payment" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label>Payment Plan Type</Label>
                    <RadioGroup
                      value={newBooking.paymentPlanType}
                      onValueChange={(v) => setNewBooking({ ...newBooking, paymentPlanType: v as PaymentPlanType })}
                    >
                      {PAYMENT_PLANS.map((plan) => (
                        <div key={plan.value} className="flex items-start space-x-3 p-3 border rounded-lg">
                          <RadioGroupItem value={plan.value} id={plan.value} />
                          <div className="grid gap-1 leading-none">
                            <Label htmlFor={plan.value} className="font-medium">{plan.label}</Label>
                            <p className="text-xs text-muted-foreground">{plan.description}</p>
                          </div>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>
                  
                  {newBooking.paymentPlanType === 'CONSTRUCTION_LINKED' && (
                    <div className="p-4 border rounded-lg">
                      <h4 className="font-semibold mb-3">Construction-Linked Payment Schedule</h4>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Milestone</TableHead>
                            <TableHead>%</TableHead>
                            <TableHead>Trigger</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {CLP_MILESTONES.map((m) => (
                            <TableRow key={m.name}>
                              <TableCell>{m.name}</TableCell>
                              <TableCell>{m.percentage}%</TableCell>
                              <TableCell className="text-muted-foreground">{m.trigger}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <Label>Initial Booking Amount</Label>
                    <Input
                      type="number"
                      value={newBooking.bookingAmount}
                      onChange={(e) => setNewBooking({ ...newBooking, bookingAmount: parseFloat(e.target.value) })}
                    />
                  </div>
                </TabsContent>
              </Tabs>
              
              <DialogFooter className="mt-4">
                <Button variant="outline" onClick={() => setNewBookingOpen(false)}>Cancel</Button>
                <Button>Create Booking</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Bookings Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Booking #</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Total Amount</TableHead>
                  <TableHead>Payment Plan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Booking Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">Loading...</TableCell>
                  </TableRow>
                ) : filteredBookings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No bookings found</TableCell>
                  </TableRow>
                ) : (
                  filteredBookings.map((booking) => (
                    <TableRow key={booking.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                      <TableCell className="font-medium">{booking.bookingNumber}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{booking.property?.unitNumber}</p>
                          <p className="text-xs text-muted-foreground">
                            {booking.property?.project?.name} • {booking.property?.configuration}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{booking.customer?.name}</p>
                          <p className="text-xs text-muted-foreground">{booking.customer?.phone}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{formatCurrency(booking.totalAmount)}</p>
                          {booking.discountAmount > 0 && (
                            <p className="text-xs text-green-600">-{formatCurrency(booking.discountAmount)} discount</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {PAYMENT_PLANS.find(p => p.value === booking.paymentPlanType)?.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={BOOKING_STATUSES.find(s => s.value === booking.status)?.color}>
                          {BOOKING_STATUSES.find(s => s.value === booking.status)?.label}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(booking.bookingDate)}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => { setSelectedBooking(booking); setActiveView('detail'); }}>
                              <Eye className="h-4 w-4 mr-2" /> View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Edit className="h-4 w-4 mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem>
                              <FileText className="h-4 w-4 mr-2" /> Generate Agreement
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Download className="h-4 w-4 mr-2" /> Download Invoice
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Send className="h-4 w-4 mr-2" /> Send Reminder
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-red-600">
                              <XCircle className="h-4 w-4 mr-2" /> Cancel Booking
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

      {/* Detail View */}
      {activeView === 'detail' && selectedBooking && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => setActiveView('list')}>
              <ChevronRight className="h-4 w-4 mr-2 rotate-180" />
              Back to List
            </Button>
            <div className="flex gap-2">
              <Button variant="outline">
                <Printer className="h-4 w-4 mr-2" /> Print
              </Button>
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" /> Export PDF
              </Button>
              <Button>
                <FileCheck className="h-4 w-4 mr-2" /> Generate Agreement
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Booking Info */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Booking {selectedBooking.bookingNumber}</CardTitle>
                      <CardDescription>Created on {formatDate(selectedBooking.createdAt)}</CardDescription>
                    </div>
                    <Badge className={BOOKING_STATUSES.find(s => s.value === selectedBooking.status)?.color + ' text-white px-4 py-2'}>
                      {BOOKING_STATUSES.find(s => s.value === selectedBooking.status)?.label}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="overview">
                    <TabsList>
                      <TabsTrigger value="overview">Overview</TabsTrigger>
                      <TabsTrigger value="payments">Payments</TabsTrigger>
                      <TabsTrigger value="documents">Documents</TabsTrigger>
                      <TabsTrigger value="timeline">Timeline</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="overview" className="space-y-6 mt-4">
                      {/* Property & Customer Info */}
                      <div className="grid grid-cols-2 gap-6">
                        <div className="p-4 border rounded-lg">
                          <h4 className="font-semibold mb-3 flex items-center gap-2">
                            <Building className="h-4 w-4" /> Property Details
                          </h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Unit</span>
                              <span className="font-medium">{selectedBooking.property?.unitNumber}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Configuration</span>
                              <span>{selectedBooking.property?.configuration}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Area</span>
                              <span>{selectedBooking.property?.area} sq.ft</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Floor</span>
                              <span>{selectedBooking.property?.floorNumber}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Project</span>
                              <span>{selectedBooking.property?.project?.name}</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="p-4 border rounded-lg">
                          <h4 className="font-semibold mb-3 flex items-center gap-2">
                            <User className="h-4 w-4" /> Customer Details
                          </h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Name</span>
                              <span className="font-medium">{selectedBooking.customer?.name}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Phone</span>
                              <span>{selectedBooking.customer?.phone}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Email</span>
                              <span>{selectedBooking.customer?.email || '-'}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Pricing Breakdown */}
                      <div className="p-4 border rounded-lg">
                        <h4 className="font-semibold mb-3">Pricing Breakdown</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Base Amount</span>
                            <span>{formatCurrency(selectedBooking.baseAmount)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">PLC Charges</span>
                            <span>{formatCurrency(selectedBooking.plcAmount)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Other Charges</span>
                            <span>{formatCurrency(selectedBooking.otherCharges)}</span>
                          </div>
                          <Separator />
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Subtotal</span>
                            <span>{formatCurrency(selectedBooking.baseAmount + selectedBooking.plcAmount + selectedBooking.otherCharges)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">GST ({selectedBooking.gstAmount > 0 ? '5%' : '0%'})</span>
                            <span>{formatCurrency(selectedBooking.gstAmount)}</span>
                          </div>
                          {selectedBooking.discountAmount > 0 && (
                            <div className="flex justify-between text-green-600">
                              <span>Discount</span>
                              <span>-{formatCurrency(selectedBooking.discountAmount)}</span>
                            </div>
                          )}
                          <Separator />
                          <div className="flex justify-between text-lg font-bold">
                            <span>Total Amount</span>
                            <span>{formatCurrency(selectedBooking.totalAmount)}</span>
                          </div>
                        </div>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="payments" className="mt-4">
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <h4 className="font-semibold">Payment Schedule</h4>
                          <Button variant="outline" size="sm">
                            <Plus className="h-4 w-4 mr-2" /> Record Payment
                          </Button>
                        </div>
                        
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Milestone</TableHead>
                              <TableHead>Due Amount</TableHead>
                              <TableHead>Paid</TableHead>
                              <TableHead>Due Date</TableHead>
                              <TableHead>Status</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedBooking.payments?.map((payment) => (
                              <TableRow key={payment.id}>
                                <TableCell>
                                  <div>
                                    <p className="font-medium">{payment.paymentType}</p>
                                    {payment.installmentNumber && (
                                      <p className="text-xs text-muted-foreground">Installment #{payment.installmentNumber}</p>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell>{formatCurrency(payment.dueAmount)}</TableCell>
                                <TableCell className="text-green-600">{formatCurrency(payment.paidAmount)}</TableCell>
                                <TableCell>{formatDate(payment.dueDate)}</TableCell>
                                <TableCell>
                                  <Badge className={
                                    payment.status === 'PAID' ? 'bg-green-500' :
                                    payment.status === 'OVERDUE' ? 'bg-red-500' :
                                    payment.status === 'PARTIAL' ? 'bg-yellow-500' :
                                    'bg-gray-400'
                                  }>{payment.status}</Badge>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                        
                        {/* Payment Progress */}
                        <div className="p-4 border rounded-lg">
                          <div className="flex justify-between mb-2">
                            <span className="font-medium">Payment Progress</span>
                            <span className="font-bold">
                              {formatCurrency(selectedBooking.payments?.reduce((s, p) => s + p.paidAmount, 0) || 0)} / {formatCurrency(selectedBooking.totalAmount)}
                            </span>
                          </div>
                          <Progress 
                            value={
                              ((selectedBooking.payments?.reduce((s, p) => s + p.paidAmount, 0) || 0) / selectedBooking.totalAmount) * 100
                            } 
                            className="h-3"
                          />
                        </div>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="documents" className="mt-4">
                      <div className="text-center py-8 text-muted-foreground">
                        <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No documents uploaded yet</p>
                        <Button variant="outline" className="mt-4">
                          <Plus className="h-4 w-4 mr-2" /> Upload Document
                        </Button>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="timeline" className="mt-4">
                      {timelineLoading ? (
                        <div className="text-center py-8">
                          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                          <p className="text-muted-foreground">Loading timeline...</p>
                        </div>
                      ) : timelineData ? (
                        <div className="space-y-6">
                          {/* Payment Progress Summary */}
                          <div className="p-4 border rounded-lg bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900">
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="font-semibold">Payment Progress</h4>
                              <span className="text-2xl font-bold text-green-600">
                                {timelineData.paymentSummary.paymentProgress.toFixed(1)}%
                              </span>
                            </div>
                            <Progress 
                              value={timelineData.paymentSummary.paymentProgress} 
                              className="h-3 mb-3"
                            />
                            <div className="grid grid-cols-4 gap-4 text-sm">
                              <div>
                                <p className="text-muted-foreground">Total Due</p>
                                <p className="font-semibold">{formatCurrency(timelineData.paymentSummary.totalDue)}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Paid</p>
                                <p className="font-semibold text-green-600">{formatCurrency(timelineData.paymentSummary.totalPaid)}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Outstanding</p>
                                <p className="font-semibold text-amber-600">{formatCurrency(timelineData.paymentSummary.totalOutstanding)}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Overdue</p>
                                <p className="font-semibold text-red-600">{timelineData.paymentSummary.overduePayments}</p>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Timeline Events */}
                            <div>
                              <h4 className="font-semibold mb-4 flex items-center gap-2">
                                <Clock className="h-4 w-4" /> Booking Timeline
                              </h4>
                              <ScrollArea className="h-96 pr-4">
                                {timelineData.events.length === 0 ? (
                                  <div className="text-center py-8 text-muted-foreground">
                                    <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                                    <p>No timeline events yet</p>
                                  </div>
                                ) : (
                                  <div className="relative">
                                    {/* Timeline line */}
                                    <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border"></div>
                                    
                                    {/* Events */}
                                    <div className="space-y-4">
                                      {timelineData.events.map((event, index) => {
                                        const config = TIMELINE_CONFIG[event.type];
                                        return (
                                          <div key={event.id} className="relative flex gap-4 pl-10">
                                            {/* Dot */}
                                            <div className={`absolute left-2.5 top-1.5 w-3 h-3 rounded-full border-2 border-background ${
                                              event.color === 'text-blue-600' ? 'bg-blue-500' :
                                              event.color === 'text-purple-600' ? 'bg-purple-500' :
                                              event.color === 'text-green-600' ? 'bg-green-500' :
                                              event.color === 'text-red-600' ? 'bg-red-500' :
                                              event.color === 'text-orange-600' ? 'bg-orange-500' :
                                              event.color === 'text-cyan-600' ? 'bg-cyan-500' :
                                              'bg-gray-500'
                                            }`}></div>
                                            
                                            {/* Content */}
                                            <div className="flex-1 pb-4">
                                              <div className="flex items-start justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                  <div className={`p-1.5 rounded-full ${config.bgColor} ${config.color}`}>
                                                    {config.icon}
                                                  </div>
                                                  <span className="font-medium text-sm">{event.title}</span>
                                                </div>
                                                <span className="text-xs text-muted-foreground whitespace-nowrap">
                                                  {getRelativeTime(event.timestamp)}
                                                </span>
                                              </div>
                                              <p className="text-sm text-muted-foreground mt-1 ml-8">
                                                {event.description}
                                              </p>
                                              {event.amount !== undefined && event.amount > 0 && (
                                                <p className="text-sm font-medium text-green-600 mt-1 ml-8">
                                                  {formatCurrency(event.amount)}
                                                </p>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </ScrollArea>
                            </div>

                            {/* Payment Milestones */}
                            <div>
                              <h4 className="font-semibold mb-4 flex items-center gap-2">
                                <DollarSign className="h-4 w-4" /> Payment Milestones
                              </h4>
                              <ScrollArea className="h-96 pr-4">
                                {timelineData.paymentMilestones.length === 0 ? (
                                  <div className="text-center py-8 text-muted-foreground">
                                    <DollarSign className="h-8 w-8 mx-auto mb-2 opacity-50" />
                                    <p>No payment milestones</p>
                                  </div>
                                ) : (
                                  <div className="space-y-3">
                                    {timelineData.paymentMilestones.map((milestone) => (
                                      <div 
                                        key={milestone.id} 
                                        className={`p-3 border rounded-lg ${
                                          milestone.status === 'OVERDUE' ? 'border-red-300 bg-red-50 dark:bg-red-950/20' :
                                          milestone.status === 'PAID' ? 'border-green-300 bg-green-50 dark:bg-green-950/20' :
                                          milestone.status === 'PARTIAL' ? 'border-yellow-300 bg-yellow-50 dark:bg-yellow-950/20' :
                                          ''
                                        }`}
                                      >
                                        <div className="flex items-start justify-between gap-2">
                                          <div>
                                            <p className="font-medium text-sm">{milestone.name}</p>
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                              Due: {milestone.dueDate ? formatDate(milestone.dueDate) : 'TBD'}
                                            </p>
                                          </div>
                                          <Badge className={
                                            milestone.status === 'PAID' ? 'bg-green-500' :
                                            milestone.status === 'OVERDUE' ? 'bg-red-500' :
                                            milestone.status === 'PARTIAL' ? 'bg-yellow-500' :
                                            'bg-gray-400'
                                          }>
                                            {milestone.status}
                                          </Badge>
                                        </div>
                                        <div className="mt-2">
                                          <div className="flex justify-between text-xs mb-1">
                                            <span>{formatCurrency(milestone.paidAmount)} paid</span>
                                            <span>{formatCurrency(milestone.dueAmount)} due</span>
                                          </div>
                                          <Progress 
                                            value={(milestone.paidAmount / milestone.dueAmount) * 100} 
                                            className="h-2"
                                          />
                                        </div>
                                        {milestone.paidDate && (
                                          <p className="text-xs text-green-600 mt-2">
                                            Paid on {formatDate(milestone.paidDate)}
                                          </p>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </ScrollArea>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-muted-foreground">
                          <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                          <p>No timeline data available</p>
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>
            
            {/* Sidebar */}
            <div className="space-y-4">
              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button className="w-full justify-start" variant="outline">
                    <CreditCard className="h-4 w-4 mr-2" /> Record Payment
                  </Button>
                  <Button className="w-full justify-start" variant="outline">
                    <FileText className="h-4 w-4 mr-2" /> Generate Agreement
                  </Button>
                  <Button className="w-full justify-start" variant="outline">
                    <Signature className="h-4 w-4 mr-2" /> Send for Signature
                  </Button>
                  <Button className="w-full justify-start" variant="outline">
                    <Send className="h-4 w-4 mr-2" /> Send Demand Letter
                  </Button>
                  <Separator />
                  <Button className="w-full justify-start text-red-600" variant="outline">
                    <XCircle className="h-4 w-4 mr-2" /> Cancel Booking
                  </Button>
                </CardContent>
              </Card>
              
              {/* Sales Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Sales Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Sales Person</span>
                    <span>{selectedBooking.salesPerson?.name || '-'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Channel Partner</span>
                    <span>{selectedBooking.channelPartner?.name || '-'}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Payment Plan</span>
                    <Badge variant="outline">
                      {PAYMENT_PLANS.find(p => p.value === selectedBooking.paymentPlanType)?.label}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BookingManagement;
