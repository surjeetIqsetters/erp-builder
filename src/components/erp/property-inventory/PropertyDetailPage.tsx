'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Building, Home, Bed, Bath, Maximize, Compass, Calendar, IndianRupee,
  FileText, Download, Share2, MessageCircle, Clock, CheckCircle, AlertCircle,
  Phone, Mail, User, Loader2, ArrowLeft, MapPin, Layers, Info, ChevronRight,
  FileSpreadsheet, ExternalLink, Image as ImageIcon, Users, Wallet, CreditCard, Send
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Types
interface Project {
  id: string;
  name: string;
  code: string;
  type: string;
  status: string;
  location: string;
  city: string;
  state: string;
  pincode: string | null;
  reraNumber: string | null;
  developerName: string;
  expectedCompletion: string | null;
}

interface Tower {
  id: string;
  name: string;
  code: string;
  totalFloors: number;
  unitsPerFloor: number;
  status: string;
}

interface PricingBreakdown {
  basePrice: number;
  currentPrice: number;
  premium: number;
  plcCharges: number;
  gstPercentage: number;
  gstAmount: number;
  maintenanceCharges: number;
  totalAmount: number;
  pricePerSqFt: number;
}

interface ActiveBooking {
  id: string;
  bookingNumber: string;
  status: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  paymentProgress: number;
}

interface Booking {
  id: string;
  bookingNumber: string;
  status: string;
  bookingDate: string;
  totalAmount: number;
  bookingAmount: number;
  paymentPlanType: string;
}

interface Property {
  id: string;
  unitNumber: string;
  configuration: string;
  type: string;
  status: string;
  area: number;
  areaUnit: string;
  carpetArea: number | null;
  builtUpArea: number | null;
  superBuiltUpArea: number | null;
  facing: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  balconies: number | null;
  parkingSlots: number;
  floorNumber: number;
  basePrice: number;
  currentPrice: number;
  premium: number;
  pricePerSqFt: number;
  totalAmount: number;
  plcCharges: number;
  gstPercentage: number;
  maintenanceCharges: number;
  expectedDelivery: string | null;
  images: string | null;
  virtualTourUrl: string | null;
  createdAt: string;
  project: Project;
  tower: Tower | null;
  bookings: Booking[];
  pricingBreakdown: PricingBreakdown;
  activeBooking: ActiveBooking | null;
}

interface Payment {
  id: string;
  paymentNumber: string;
  paymentType: string;
  installmentNumber: number | null;
  dueAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  dueDate: string;
  paidDate: string | null;
  status: string;
  paymentMethod: string | null;
  receiptNumber: string | null;
}

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
}

interface BookingWithCustomer {
  id: string;
  bookingNumber: string;
  status: string;
  bookingDate: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  paymentProgress: number;
  customer: Customer;
}

// Status configuration
const STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  'AVAILABLE': { label: 'Available', color: 'text-green-700', bgColor: 'bg-green-100 border-green-200' },
  'BLOCKED': { label: 'Blocked', color: 'text-yellow-700', bgColor: 'bg-yellow-100 border-yellow-200' },
  'BOOKED': { label: 'Booked', color: 'text-blue-700', bgColor: 'bg-blue-100 border-blue-200' },
  'SOLD': { label: 'Sold', color: 'text-purple-700', bgColor: 'bg-purple-100 border-purple-200' },
  'RESERVED': { label: 'Reserved', color: 'text-orange-700', bgColor: 'bg-orange-100 border-orange-200' },
};

const PAYMENT_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  'PENDING': { label: 'Pending', color: 'bg-yellow-100 text-yellow-700' },
  'PAID': { label: 'Paid', color: 'bg-green-100 text-green-700' },
  'PARTIAL': { label: 'Partial', color: 'bg-orange-100 text-orange-700' },
  'OVERDUE': { label: 'Overdue', color: 'bg-red-100 text-red-700' },
  'CANCELLED': { label: 'Cancelled', color: 'bg-gray-100 text-gray-700' },
};

const FACING_CONFIG: Record<string, string> = {
  'NORTH': 'North',
  'SOUTH': 'South',
  'EAST': 'East',
  'WEST': 'West',
  'NORTH_EAST': 'North-East',
  'NORTH_WEST': 'North-West',
  'SOUTH_EAST': 'South-East',
  'SOUTH_WEST': 'South-West',
  'NOT_SPECIFIED': 'Not Specified',
};

// Format currency
const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
};

// Format date
const formatDate = (dateString: string | null) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

interface PropertyDetailPageProps {
  propertyId: string;
  onBack?: () => void;
  onBookUnit?: (propertyId: string) => void;
  onViewBooking?: (bookingId: string) => void;
}

export function PropertyDetailPage({
  propertyId,
  onBack,
  onBookUnit,
  onViewBooking,
}: PropertyDetailPageProps) {
  // State
  const [property, setProperty] = useState<Property | null>(null);
  const [booking, setBooking] = useState<BookingWithCustomer | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dialog states
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [quotationDialogOpen, setQuotationDialogOpen] = useState(false);
  const [visitDialogOpen, setVisitDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form states
  const [blockReason, setBlockReason] = useState('');
  const [sharePhone, setSharePhone] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [visitTime, setVisitTime] = useState('');
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');

  // Fetch property data
  const fetchPropertyData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/properties/${propertyId}`);
      const data = await response.json();

      if (data.success) {
        setProperty(data.data);

        // Fetch booking details if property is booked
        if (data.data.activeBooking) {
          await fetchBookingData(data.data.activeBooking.id);
        }
      } else {
        setError(data.error || 'Failed to fetch property');
      }
    } catch (err) {
      console.error('Error fetching property:', err);
      setError('Failed to fetch property details');
    } finally {
      setLoading(false);
    }
  }, [propertyId]);

  // Fetch booking data
  const fetchBookingData = async (bookingId: string) => {
    try {
      const response = await fetch(`/api/bookings/${bookingId}`);
      const data = await response.json();

      if (data.success) {
        setBooking(data.data);

        // Fetch payments for this booking
        await fetchPayments(bookingId);
      }
    } catch (err) {
      console.error('Error fetching booking:', err);
    }
  };

  // Fetch payments
  const fetchPayments = async (bookingId: string) => {
    try {
      const response = await fetch(`/api/payments?bookingId=${bookingId}`);
      const data = await response.json();

      if (data.success) {
        setPayments(data.data);
      }
    } catch (err) {
      console.error('Error fetching payments:', err);
    }
  };

  useEffect(() => {
    fetchPropertyData();
  }, [fetchPropertyData]);

  // Handle block unit
  const handleBlockUnit = async () => {
    if (!property || !blockReason.trim()) return;

    setSaving(true);
    try {
      const response = await fetch(`/api/properties/${propertyId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'BLOCKED',
          notes: blockReason,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setProperty(prev => prev ? { ...prev, status: 'BLOCKED' } : null);
        setBlockDialogOpen(false);
        setBlockReason('');
      }
    } catch (err) {
      console.error('Error blocking unit:', err);
    } finally {
      setSaving(false);
    }
  };

  // Handle share details
  const handleShareDetails = async () => {
    if (!property || !sharePhone.trim()) return;

    setSaving(true);
    try {
      // In a real implementation, this would send via WhatsApp/SMS
      const message = `Property Details: ${property.unitNumber} at ${property.project.name}. ${property.configuration}, ${property.area} sq.ft. Price: ${formatCurrency(property.totalAmount)}`;
      const whatsappUrl = `https://wa.me/${sharePhone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank');
      setShareDialogOpen(false);
      setSharePhone('');
    } catch (err) {
      console.error('Error sharing details:', err);
    } finally {
      setSaving(false);
    }
  };

  // Handle schedule visit
  const handleScheduleVisit = async () => {
    if (!property || !visitDate || !visitorName || !visitorPhone) return;

    setSaving(true);
    try {
      // Create a lead and site visit
      const response = await fetch('/api/site-visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: property.projectId,
          scheduledDate: `${visitDate}T${visitTime || '10:00'}`,
          visitorName,
          visitorPhone,
          propertyId: property.id,
        }),
      });

      if (response.ok) {
        setVisitDialogOpen(false);
        setVisitDate('');
        setVisitTime('');
        setVisitorName('');
        setVisitorPhone('');
      }
    } catch (err) {
      console.error('Error scheduling visit:', err);
    } finally {
      setSaving(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" disabled>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="h-8 w-48 bg-gray-200 animate-pulse rounded" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardContent className="p-6">
                <div className="h-64 bg-gray-100 animate-pulse rounded" />
              </CardContent>
            </Card>
          </div>
          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <div className="h-48 bg-gray-100 animate-pulse rounded" />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !property) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-semibold">Property Not Found</h1>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error || 'Property not found'}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const statusConfig = STATUS_CONFIG[property.status] || STATUS_CONFIG['AVAILABLE'];

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {onBack && (
            <Button variant="ghost" size="icon" onClick={onBack}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Home className="h-7 w-7" />
                {property.unitNumber}
              </h1>
              <Badge className={cn('border', statusConfig.bgColor, statusConfig.color)}>
                {statusConfig.label}
              </Badge>
            </div>
            <p className="text-gray-500 mt-1 flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              {property.project.name}
              {property.tower && (
                <>
                  <ChevronRight className="h-4 w-4" />
                  {property.tower.name}
                </>
              )}
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {property.status === 'AVAILABLE' && (
            <>
              <Button onClick={() => onBookUnit?.(propertyId)}>
                <IndianRupee className="h-4 w-4 mr-2" />
                Book Now
              </Button>
              <Button variant="outline" onClick={() => setBlockDialogOpen(true)}>
                <AlertCircle className="h-4 w-4 mr-2" />
                Block Unit
              </Button>
            </>
          )}
          <Button variant="outline" onClick={() => setShareDialogOpen(true)}>
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="pricing">Pricing</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Main Details */}
            <div className="lg:col-span-2 space-y-6">
              {/* Property Specifications */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Info className="h-5 w-5" />
                    Property Specifications
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    <div className="space-y-1">
                      <p className="text-sm text-gray-500">Configuration</p>
                      <p className="font-semibold text-lg">{property.configuration}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-gray-500">Property Type</p>
                      <p className="font-semibold">{property.type}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-gray-500">Floor</p>
                      <p className="font-semibold flex items-center gap-1">
                        <Layers className="h-4 w-4" />
                        {property.floorNumber === 0 ? 'Ground' : property.floorNumber}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-gray-500">Facing</p>
                      <p className="font-semibold flex items-center gap-1">
                        <Compass className="h-4 w-4" />
                        {FACING_CONFIG[property.facing || 'NOT_SPECIFIED'] || 'N/A'}
                      </p>
                    </div>
                  </div>

                  <Separator className="my-6" />

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    <div className="space-y-1">
                      <p className="text-sm text-gray-500 flex items-center gap-1">
                        <Maximize className="h-4 w-4" />
                        Total Area
                      </p>
                      <p className="font-semibold">{property.area.toLocaleString()} sq.ft</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-gray-500">Carpet Area</p>
                      <p className="font-semibold">
                        {property.carpetArea ? `${property.carpetArea.toLocaleString()} sq.ft` : 'N/A'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-gray-500 flex items-center gap-1">
                        <Bed className="h-4 w-4" />
                        Bedrooms
                      </p>
                      <p className="font-semibold">{property.bedrooms || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-gray-500 flex items-center gap-1">
                        <Bath className="h-4 w-4" />
                        Bathrooms
                      </p>
                      <p className="font-semibold">{property.bathrooms || 'N/A'}</p>
                    </div>
                  </div>

                  {(property.balconies || property.parkingSlots) && (
                    <>
                      <Separator className="my-6" />
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        {property.balconies && (
                          <div className="space-y-1">
                            <p className="text-sm text-gray-500">Balconies</p>
                            <p className="font-semibold">{property.balconies}</p>
                          </div>
                        )}
                        {property.parkingSlots > 0 && (
                          <div className="space-y-1">
                            <p className="text-sm text-gray-500">Parking Slots</p>
                            <p className="font-semibold">{property.parkingSlots}</p>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Floor Plan */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="h-5 w-5" />
                    Floor Plan & Layout
                  </CardTitle>
                  <CardDescription>Unit layout and dimensions</CardDescription>
                </CardHeader>
                <CardContent>
                  {property.images ? (
                    <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                      <img
                        src={JSON.parse(property.images)[0]}
                        alt="Floor Plan"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                      <div className="text-center text-gray-500">
                        <ImageIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>No floor plan available</p>
                      </div>
                    </div>
                  )}

                  {/* Room Dimensions Placeholder */}
                  <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-gray-50 rounded-lg text-center">
                      <p className="text-sm text-gray-500">Living Room</p>
                      <p className="font-medium">14&apos; x 12&apos;</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg text-center">
                      <p className="text-sm text-gray-500">Master Bedroom</p>
                      <p className="font-medium">14&apos; x 11&apos;</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg text-center">
                      <p className="text-sm text-gray-500">Bedroom 2</p>
                      <p className="font-medium">12&apos; x 10&apos;</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg text-center">
                      <p className="text-sm text-gray-500">Kitchen</p>
                      <p className="font-medium">10&apos; x 8&apos;</p>
                    </div>
                  </div>

                  {property.virtualTourUrl && (
                    <Button variant="outline" className="w-full mt-4" asChild>
                      <a href={property.virtualTourUrl} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-4 w-4 mr-2" />
                        View Virtual Tour
                      </a>
                    </Button>
                  )}
                </CardContent>
              </Card>

              {/* Booking Information */}
              {booking && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      Booking Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                        <div>
                          <p className="text-sm text-gray-500">Booking Number</p>
                          <p className="font-semibold text-lg">{booking.bookingNumber}</p>
                        </div>
                        <Badge className="bg-blue-100 text-blue-700">{booking.status}</Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <p className="text-sm text-gray-500">Customer</p>
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            <p className="font-medium">{booking.customer.name}</p>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm text-gray-500">Contact</p>
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4" />
                            <p className="font-medium">{booking.customer.phone}</p>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm text-gray-500">Booking Date</p>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            <p className="font-medium">{formatDate(booking.bookingDate)}</p>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm text-gray-500">Email</p>
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4" />
                            <p className="font-medium text-sm">{booking.customer.email || 'N/A'}</p>
                          </div>
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Payment Progress</span>
                          <span className="font-medium">{booking.paymentProgress.toFixed(1)}%</span>
                        </div>
                        <Progress value={booking.paymentProgress} className="h-2" />
                        <div className="flex justify-between text-sm">
                          <span className="text-green-600">Paid: {formatCurrency(booking.paidAmount)}</span>
                          <span className="text-orange-600">Pending: {formatCurrency(booking.pendingAmount)}</span>
                        </div>
                      </div>

                      <Button
                        className="w-full"
                        onClick={() => onViewBooking?.(booking.id)}
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        View Booking Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Column - Sidebar */}
            <div className="space-y-6">
              {/* Quick Price Card */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Price Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-4">
                    <p className="text-sm text-gray-500">Total Amount</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {formatCurrency(property.totalAmount)}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      @ {formatCurrency(property.pricePerSqFt)}/sq.ft
                    </p>
                  </div>

                  <Separator className="my-4" />

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Base Price</span>
                      <span>{formatCurrency(property.basePrice)}</span>
                    </div>
                    {property.plcCharges > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">PLC Charges</span>
                        <span>{formatCurrency(property.plcCharges)}</span>
                      </div>
                    )}
                    {property.premium > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Premium</span>
                        <span>{formatCurrency(property.premium)}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Construction Status */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Building className="h-5 w-5" />
                    Construction Status
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Current Phase</span>
                      <Badge>Structure</Badge>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Progress</span>
                        <span className="font-medium">65%</span>
                      </div>
                      <Progress value={65} className="h-2" />
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Expected Completion</span>
                      <span className="font-medium">
                        {property.expectedDelivery
                          ? formatDate(property.expectedDelivery)
                          : property.project.expectedCompletion
                          ? formatDate(property.project.expectedCompletion)
                          : 'TBD'}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Project Info */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Project Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-3">
                    <Building className="h-5 w-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="font-medium">{property.project.name}</p>
                      <p className="text-sm text-gray-500">{property.project.location}</p>
                    </div>
                  </div>
                  {property.tower && (
                    <div className="flex items-start gap-3">
                      <Layers className="h-5 w-5 text-gray-400 mt-0.5" />
                      <div>
                        <p className="font-medium">{property.tower.name}</p>
                        <p className="text-sm text-gray-500">
                          {property.tower.totalFloors} Floors, {property.tower.unitsPerFloor} units/floor
                        </p>
                      </div>
                    </div>
                  )}
                  {property.project.reraNumber && (
                    <div className="flex items-start gap-3">
                      <FileText className="h-5 w-5 text-gray-400 mt-0.5" />
                      <div>
                        <p className="text-sm text-gray-500">RERA Number</p>
                        <p className="font-medium">{property.project.reraNumber}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <a href="#" onClick={(e) => e.preventDefault()}>
                      <Download className="h-4 w-4 mr-2" />
                      Download Brochure
                    </a>
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => setQuotationDialogOpen(true)}
                  >
                    <FileSpreadsheet className="h-4 w-4 mr-2" />
                    Generate Quotation
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => setVisitDialogOpen(true)}
                  >
                    <Calendar className="h-4 w-4 mr-2" />
                    Schedule Visit
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => setShareDialogOpen(true)}
                  >
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Share on WhatsApp
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Pricing Tab */}
        <TabsContent value="pricing" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pricing Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IndianRupee className="h-5 w-5" />
                  Pricing Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-500">Base Price/sq.ft</p>
                      <p className="text-xl font-semibold">
                        {formatCurrency(property.pricingBreakdown.basePrice / property.area)}
                      </p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-500">Current Price/sq.ft</p>
                      <p className="text-xl font-semibold">
                        {formatCurrency(property.pricingBreakdown.pricePerSqFt)}
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Base Amount</span>
                      <span className="font-medium">{formatCurrency(property.pricingBreakdown.basePrice)}</span>
                    </div>
                    {property.pricingBreakdown.premium > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Premium</span>
                        <span className="font-medium">{formatCurrency(property.pricingBreakdown.premium)}</span>
                      </div>
                    )}
                    {property.pricingBreakdown.plcCharges > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">PLC Charges</span>
                        <span className="font-medium">{formatCurrency(property.pricingBreakdown.plcCharges)}</span>
                      </div>
                    )}
                    {property.pricingBreakdown.maintenanceCharges > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Maintenance</span>
                        <span className="font-medium">{formatCurrency(property.pricingBreakdown.maintenanceCharges)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-gray-600">GST ({property.pricingBreakdown.gstPercentage}%)</span>
                      <span className="font-medium">{formatCurrency(property.pricingBreakdown.gstAmount)}</span>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex justify-between items-center p-4 bg-primary/5 rounded-lg">
                    <span className="font-semibold text-lg">Total Amount</span>
                    <span className="text-2xl font-bold text-primary">
                      {formatCurrency(property.pricingBreakdown.totalAmount)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Price Analysis */}
            <Card>
              <CardHeader>
                <CardTitle>Price Analysis</CardTitle>
                <CardDescription>Price trends and comparisons</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="p-4 bg-green-50 rounded-lg">
                    <div className="flex items-center gap-2 text-green-700 mb-2">
                      <CheckCircle className="h-5 w-5" />
                      <span className="font-medium">Competitive Pricing</span>
                    </div>
                    <p className="text-sm text-gray-600">
                      This unit is priced competitively compared to similar units in the area.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Price vs. Project Average</span>
                      <Badge className="bg-green-100 text-green-700">-2.5%</Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Price vs. Area Average</span>
                      <Badge className="bg-green-100 text-green-700">-5.2%</Badge>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <p className="text-sm font-medium text-gray-700">Similar Units</p>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <span className="text-sm">A-102 (Same Floor)</span>
                        <span className="font-medium">{formatCurrency(property.totalAmount * 1.02)}</span>
                      </div>
                      <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <span className="text-sm">A-103 (Same Floor)</span>
                        <span className="font-medium">{formatCurrency(property.totalAmount * 0.98)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Discount Section */}
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertTitle>Available Discounts</AlertTitle>
                    <AlertDescription>
                      Early bird discount of 2% available for bookings before month end.
                    </AlertDescription>
                  </Alert>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Payment Schedule (if booked) */}
          {booking && payments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wallet className="h-5 w-5" />
                  Payment History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Installment</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Type</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Due Date</th>
                        <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">Amount</th>
                        <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">Paid</th>
                        <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {payments.map((payment) => (
                        <tr key={payment.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm font-medium">
                            #{payment.installmentNumber || '1'}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            {payment.paymentType.replace(/_/g, ' ')}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            {formatDate(payment.dueDate)}
                          </td>
                          <td className="px-4 py-3 text-sm text-right font-medium">
                            {formatCurrency(payment.dueAmount)}
                          </td>
                          <td className="px-4 py-3 text-sm text-right text-green-600">
                            {formatCurrency(payment.paidAmount)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Badge className={PAYMENT_STATUS_CONFIG[payment.status]?.color || 'bg-gray-100'}>
                              {PAYMENT_STATUS_CONFIG[payment.status]?.label || payment.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-4">
                  <div className="p-4 bg-gray-50 rounded-lg text-center">
                    <p className="text-sm text-gray-500">Total Due</p>
                    <p className="text-lg font-semibold">
                      {formatCurrency(payments.reduce((sum, p) => sum + p.dueAmount, 0))}
                    </p>
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg text-center">
                    <p className="text-sm text-gray-500">Total Paid</p>
                    <p className="text-lg font-semibold text-green-700">
                      {formatCurrency(payments.reduce((sum, p) => sum + p.paidAmount, 0))}
                    </p>
                  </div>
                  <div className="p-4 bg-orange-50 rounded-lg text-center">
                    <p className="text-sm text-gray-500">Outstanding</p>
                    <p className="text-lg font-semibold text-orange-700">
                      {formatCurrency(payments.reduce((sum, p) => sum + p.outstandingAmount, 0))}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Property Documents
              </CardTitle>
              <CardDescription>Brochures, floor plans, and legal documents</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { name: 'Floor Plan', icon: Image, available: !!property.images },
                  { name: 'Brochure', icon: FileText, available: true },
                  { name: 'Price List', icon: FileSpreadsheet, available: true },
                  { name: 'RERA Certificate', icon: FileText, available: !!property.project.reraNumber },
                  { name: 'Legal Documents', icon: FileText, available: true },
                  { name: 'Virtual Tour', icon: ExternalLink, available: !!property.virtualTourUrl },
                ].map((doc, index) => (
                  <Card key={index} className={cn('cursor-pointer hover:shadow-md transition-shadow', !doc.available && 'opacity-50')}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center">
                          <doc.icon className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{doc.name}</p>
                          <p className="text-sm text-gray-500">
                            {doc.available ? 'Available' : 'Not Available'}
                          </p>
                        </div>
                        {doc.available && (
                          <Button variant="ghost" size="icon">
                            <Download className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Property History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Timeline */}
                <div className="relative">
                  <div className="absolute left-4 top-0 bottom-0 w-px bg-gray-200" />
                  
                  {/* Creation */}
                  <div className="relative flex gap-4 pb-6">
                    <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center z-10">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">Property Created</p>
                      <p className="text-sm text-gray-500">{formatDate(property.createdAt)}</p>
                      <p className="text-sm text-gray-600 mt-1">Unit added to inventory</p>
                    </div>
                  </div>

                  {/* Booking History */}
                  {property.bookings.map((booking, index) => (
                    <div key={booking.id} className="relative flex gap-4 pb-6">
                      <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center z-10">
                        <FileText className="h-4 w-4 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">Booking {booking.bookingNumber}</p>
                        <p className="text-sm text-gray-500">{formatDate(booking.bookingDate)}</p>
                        <p className="text-sm text-gray-600 mt-1">
                          Status: {booking.status} | Amount: {formatCurrency(booking.totalAmount)}
                        </p>
                      </div>
                    </div>
                  ))}

                  {/* Current Status */}
                  <div className="relative flex gap-4">
                    <div className={cn(
                      'h-8 w-8 rounded-full flex items-center justify-center z-10',
                      statusConfig.bgColor
                    )}>
                      <Home className={cn('h-4 w-4', statusConfig.color)} />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">Current Status: {statusConfig.label}</p>
                      <p className="text-sm text-gray-500">Today</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* All Bookings */}
          {property.bookings.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>All Bookings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Booking #</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Date</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Amount</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Plan</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {property.bookings.map((booking) => (
                        <tr key={booking.id} className="hover:bg-gray-50 cursor-pointer"
                          onClick={() => onViewBooking?.(booking.id)}
                        >
                          <td className="px-4 py-3 text-sm font-medium">{booking.bookingNumber}</td>
                          <td className="px-4 py-3 text-sm">{formatDate(booking.bookingDate)}</td>
                          <td className="px-4 py-3 text-sm">{formatCurrency(booking.totalAmount)}</td>
                          <td className="px-4 py-3 text-sm">{booking.paymentPlanType.replace(/_/g, ' ')}</td>
                          <td className="px-4 py-3">
                            <Badge className={cn(
                              booking.status === 'CONFIRMED' && 'bg-green-100 text-green-700',
                              booking.status === 'PENDING' && 'bg-yellow-100 text-yellow-700',
                              booking.status === 'CANCELLED' && 'bg-red-100 text-red-700'
                            )}>
                              {booking.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Block Unit Dialog */}
      <Dialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Block Unit</DialogTitle>
            <DialogDescription>
              Block this unit temporarily. It will not be available for booking.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="blockReason">Reason for Blocking</Label>
              <Textarea
                id="blockReason"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="Enter reason for blocking this unit..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBlockDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleBlockUnit} disabled={saving || !blockReason.trim()}>
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Block Unit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Share Dialog */}
      <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share Property Details</DialogTitle>
            <DialogDescription>
              Share property details via WhatsApp
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="sharePhone">Phone Number</Label>
              <Input
                id="sharePhone"
                value={sharePhone}
                onChange={(e) => setSharePhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600">
                Property: {property.unitNumber} - {property.configuration}<br />
                Project: {property.project.name}<br />
                Area: {property.area} sq.ft<br />
                Price: {formatCurrency(property.totalAmount)}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShareDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleShareDetails} disabled={saving || !sharePhone.trim()}>
              <MessageCircle className="h-4 w-4 mr-2" />
              Share on WhatsApp
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Schedule Visit Dialog */}
      <Dialog open={visitDialogOpen} onOpenChange={setVisitDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Site Visit</DialogTitle>
            <DialogDescription>
              Schedule a site visit for this property
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="visitDate">Date</Label>
                <Input
                  id="visitDate"
                  type="date"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="visitTime">Time</Label>
                <Input
                  id="visitTime"
                  type="time"
                  value={visitTime}
                  onChange={(e) => setVisitTime(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="visitorName">Visitor Name</Label>
              <Input
                id="visitorName"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                placeholder="Enter visitor name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="visitorPhone">Visitor Phone</Label>
              <Input
                id="visitorPhone"
                value={visitorPhone}
                onChange={(e) => setVisitorPhone(e.target.value)}
                placeholder="Enter phone number"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVisitDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleScheduleVisit}
              disabled={saving || !visitDate || !visitorName || !visitorPhone}
            >
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Schedule Visit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Generate Quotation Dialog */}
      <Dialog open={quotationDialogOpen} onOpenChange={setQuotationDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate Quotation</DialogTitle>
            <DialogDescription>
              Generate a price quotation for this property
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-4 bg-gray-50 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Property</span>
                <span className="font-medium">{property.unitNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Configuration</span>
                <span className="font-medium">{property.configuration}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Area</span>
                <span className="font-medium">{property.area} sq.ft</span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-gray-600">Base Price</span>
                <span className="font-medium">{formatCurrency(property.basePrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">GST (5%)</span>
                <span className="font-medium">{formatCurrency(property.pricingBreakdown.gstAmount)}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-semibold">
                <span>Total</span>
                <span className="text-primary">{formatCurrency(property.totalAmount)}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQuotationDialogOpen(false)}>
              Close
            </Button>
            <Button>
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default PropertyDetailPage;
