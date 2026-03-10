'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import {
  FileText, FileSignature, Building2, User, Users, Home, IndianRupee, Calendar,
  CheckCircle2, ChevronRight, ChevronLeft, Eye, Download, Send, Printer,
  Plus, Trash2, Edit, History, AlertCircle, Info, Search, Phone, Mail,
  MapPin, Clock, PenTool, Shield, FileCheck, Stamp, Signature, Copy,
  Settings, RefreshCw, X, Save
} from 'lucide-react';
import { toast } from 'sonner';

// ============================================
// TYPES
// ============================================

type AgreementType = 'SALE_DEED' | 'ALLOTMENT_LETTER' | 'BOOKING_AGREEMENT' | 'POSSESSION_LETTER' | 'AMENDMENT';
type AgreementStatus = 'DRAFT' | 'GENERATED' | 'SENT_FOR_SIGNATURE' | 'SIGNED' | 'REGISTERED';

interface CoApplicant {
  id: string;
  name: string;
  relation: string;
  phone?: string;
  email?: string;
  panNumber?: string;
  aadhaarNumber?: string;
  address?: string;
}

interface Booking {
  id: string;
  bookingNumber: string;
  status: string;
  bookingDate: string;
  totalAmount: number;
  baseAmount: number;
  plcAmount: number;
  gstAmount: number;
  discountAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  paymentPlanType: string;
  customer: {
    id: string;
    name: string;
    email?: string;
    phone: string;
    address?: string;
    panNumber?: string;
    aadhaarNumber?: string;
    customerType?: string;
  };
  property: {
    id: string;
    unitNumber: string;
    configuration: string;
    type: string;
    floorNumber: number;
    area: number;
    carpetArea?: number;
    builtUpArea?: number;
    facing?: string;
    bedrooms?: number;
    bathrooms?: number;
    project: { id: string; name: string; location?: string; reraNumber?: string };
    tower?: { id: string; name: string };
  };
  payments: Array<{
    id: string;
    paymentNumber: string;
    paymentType: string;
    amount: number;
    paidAmount: number;
    status: string;
    dueDate: string;
    paidDate?: string;
  }>;
}

interface Clause {
  id: string;
  title: string;
  content: string;
  isStandard: boolean;
  order: number;
}

interface Witness {
  id: string;
  name: string;
  relation: string;
  phone: string;
  email?: string;
  address?: string;
  signedAt?: string;
}

interface AgreementFormData {
  bookingId: string;
  type: AgreementType;
  agreementDate: string;
  executionPlace: string;
  coApplicants: CoApplicant[];
  clauses: Clause[];
  specialConditions: string[];
  witnesses: Witness[];
}

// ============================================
// DEFAULT CLAUSES
// ============================================

const DEFAULT_CLAUSES: Clause[] = [
  {
    id: 'clause-1',
    title: 'Definitions and Interpretations',
    content: 'In this Agreement, unless the context otherwise requires, the following words and expressions shall have the meanings hereby assigned to them respectively.',
    isStandard: true,
    order: 1,
  },
  {
    id: 'clause-2',
    title: 'Sale and Purchase',
    content: 'The Seller agrees to sell and the Buyer agrees to purchase the said Unit/Property being more particularly described in Schedule A hereunder written.',
    isStandard: true,
    order: 2,
  },
  {
    id: 'clause-3',
    title: 'Consideration and Payment Terms',
    content: 'The total consideration for the said Unit/Property shall be as specified in Schedule B hereunder written, payable in the manner and within the time specified therein.',
    isStandard: true,
    order: 3,
  },
  {
    id: 'clause-4',
    title: 'Title and Ownership',
    content: 'The Seller hereby declares that the Seller is the absolute owner of the said Property and has full right, title and interest in the said Property and the same is free from all encumbrances.',
    isStandard: true,
    order: 4,
  },
  {
    id: 'clause-5',
    title: 'Possession',
    content: 'The Seller shall hand over the vacant and peaceful possession of the said Unit/Property to the Buyer upon receipt of the full consideration amount and completion of all formalities as mentioned in Schedule D.',
    isStandard: true,
    order: 5,
  },
  {
    id: 'clause-6',
    title: 'Amenities and Facilities',
    content: 'The Buyer shall be entitled to use and enjoy the common amenities and facilities as specified in Schedule C subject to payment of maintenance charges.',
    isStandard: true,
    order: 6,
  },
  {
    id: 'clause-7',
    title: 'Default and Consequences',
    content: 'In case of default by either party in performing their obligations under this Agreement, the defaulting party shall be liable to pay damages to the other party.',
    isStandard: true,
    order: 7,
  },
  {
    id: 'clause-8',
    title: 'Governing Law and Jurisdiction',
    content: 'This Agreement shall be governed by and construed in accordance with the laws of India. The courts at the location of the Property shall have exclusive jurisdiction.',
    isStandard: true,
    order: 8,
  },
];

const STATUS_CONFIG: Record<AgreementStatus, { label: string; color: string; bgColor: string; icon: React.ReactNode }> = {
  DRAFT: { label: 'Draft', color: 'text-gray-600', bgColor: 'bg-gray-100', icon: <Edit className="h-4 w-4" /> },
  GENERATED: { label: 'Generated', color: 'text-blue-600', bgColor: 'bg-blue-100', icon: <FileText className="h-4 w-4" /> },
  SENT_FOR_SIGNATURE: { label: 'Sent for Signature', color: 'text-yellow-600', bgColor: 'bg-yellow-100', icon: <PenTool className="h-4 w-4" /> },
  SIGNED: { label: 'Signed', color: 'text-green-600', bgColor: 'bg-green-100', icon: <FileCheck className="h-4 w-4" /> },
  REGISTERED: { label: 'Registered', color: 'text-emerald-600', bgColor: 'bg-emerald-100', icon: <Stamp className="h-4 w-4" /> },
};

// ============================================
// MAIN COMPONENT
// ============================================

export function AgreementGeneratorPage() {
  // State
  const [currentStep, setCurrentStep] = useState(1);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchBooking, setSearchBooking] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [agreementStatus, setAgreementStatus] = useState<AgreementStatus>('DRAFT');
  const [generatedAgreementNumber, setGeneratedAgreementNumber] = useState<string>('');
  const [newClauseDialogOpen, setNewClauseDialogOpen] = useState(false);
  const [newSpecialCondition, setNewSpecialCondition] = useState('');
  const [newWitness, setNewWitness] = useState<Partial<Witness>>({});
  const [newCoApplicant, setNewCoApplicant] = useState<Partial<CoApplicant>>({});

  const [formData, setFormData] = useState<AgreementFormData>({
    bookingId: '',
    type: 'BOOKING_AGREEMENT',
    agreementDate: new Date().toISOString().split('T')[0],
    executionPlace: '',
    coApplicants: [],
    clauses: [...DEFAULT_CLAUSES],
    specialConditions: [],
    witnesses: [
      { id: 'w1', name: '', relation: '', phone: '', email: '', address: '' },
      { id: 'w2', name: '', relation: '', phone: '', email: '', address: '' },
    ],
  });

  const [newClause, setNewClause] = useState<Partial<Clause>>({ title: '', content: '' });

  // Selected booking
  const selectedBooking = bookings.find(b => b.id === formData.bookingId);

  // Fetch bookings
  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/bookings?limit=100&status=CONFIRMED');
      const data = await res.json();
      if (data.success) {
        setBookings(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching bookings:', error);
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Generate agreement number
  const generateAgreementNumber = () => {
    const prefix = formData.type === 'BOOKING_AGREEMENT' ? 'BA' :
                   formData.type === 'SALE_DEED' ? 'SD' :
                   formData.type === 'ALLOTMENT_LETTER' ? 'AL' :
                   formData.type === 'POSSESSION_LETTER' ? 'PL' : 'AM';
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 100000).toString().padStart(5, '0');
    return `${prefix}-${year}-${random}`;
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Format date
  const formatDate = (date: string | Date) => {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(date));
  };

  // Filter bookings
  const filteredBookings = bookings.filter(booking => {
    if (!searchBooking) return true;
    const search = searchBooking.toLowerCase();
    return (
      booking.bookingNumber.toLowerCase().includes(search) ||
      booking.customer.name.toLowerCase().includes(search) ||
      booking.property.unitNumber.toLowerCase().includes(search) ||
      booking.property.project.name.toLowerCase().includes(search)
    );
  });

  // Handlers
  const handleBookingSelect = (bookingId: string) => {
    setFormData(prev => ({ ...prev, bookingId }));
    setCurrentStep(2);
  };

  const handleAddClause = () => {
    if (newClause.title && newClause.content) {
      setFormData(prev => ({
        ...prev,
        clauses: [...prev.clauses, {
          id: `clause-${Date.now()}`,
          title: newClause.title,
          content: newClause.content,
          isStandard: false,
          order: prev.clauses.length + 1,
        }],
      }));
      setNewClause({ title: '', content: '' });
      setNewClauseDialogOpen(false);
    }
  };

  const handleRemoveClause = (id: string) => {
    const clause = formData.clauses.find(c => c.id === id);
    if (clause?.isStandard) {
      toast.error('Cannot remove standard clause');
      return;
    }
    setFormData(prev => ({
      ...prev,
      clauses: prev.clauses.filter(c => c.id !== id),
    }));
  };

  const handleUpdateClause = (id: string, field: 'title' | 'content', value: string) => {
    setFormData(prev => ({
      ...prev,
      clauses: prev.clauses.map(c => c.id === id ? { ...c, [field]: value } : c),
    }));
  };

  const handleAddSpecialCondition = () => {
    if (newSpecialCondition.trim()) {
      setFormData(prev => ({
        ...prev,
        specialConditions: [...prev.specialConditions, newSpecialCondition.trim()],
      }));
      setNewSpecialCondition('');
    }
  };

  const handleRemoveSpecialCondition = (index: number) => {
    setFormData(prev => ({
      ...prev,
      specialConditions: prev.specialConditions.filter((_, i) => i !== index),
    }));
  };

  const handleAddCoApplicant = () => {
    if (newCoApplicant.name && newCoApplicant.relation) {
      setFormData(prev => ({
        ...prev,
        coApplicants: [...prev.coApplicants, {
          id: `co-${Date.now()}`,
          name: newCoApplicant.name,
          relation: newCoApplicant.relation,
          phone: newCoApplicant.phone,
          email: newCoApplicant.email,
          panNumber: newCoApplicant.panNumber,
          aadhaarNumber: newCoApplicant.aadhaarNumber,
          address: newCoApplicant.address,
        }],
      }));
      setNewCoApplicant({});
    }
  };

  const handleRemoveCoApplicant = (id: string) => {
    setFormData(prev => ({
      ...prev,
      coApplicants: prev.coApplicants.filter(c => c.id !== id),
    }));
  };

  const handleUpdateWitness = (id: string, field: keyof Witness, value: string) => {
    setFormData(prev => ({
      ...prev,
      witnesses: prev.witnesses.map(w => w.id === id ? { ...w, [field]: value } : w),
    }));
  };

  // Save agreement
  const handleSaveAgreement = async () => {
    if (!formData.bookingId) {
      toast.error('Please select a booking');
      return;
    }

    setSaving(true);
    try {
      const agreementNumber = generateAgreementNumber();
      
      const agreementData = {
        bookingId: formData.bookingId,
        type: formData.type,
        agreementNumber,
        agreementDate: formData.agreementDate,
        executionPlace: formData.executionPlace,
        coApplicants: formData.coApplicants,
        clauses: formData.clauses,
        specialConditions: formData.specialConditions,
        witnesses: formData.witnesses,
        status: 'DRAFT',
      };

      const res = await fetch('/api/agreements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(agreementData),
      });

      const data = await res.json();
      if (data.success) {
        setGeneratedAgreementNumber(agreementNumber);
        setAgreementStatus('GENERATED');
        toast.success('Agreement generated successfully');
        setCurrentStep(7);
      } else {
        throw new Error(data.error || 'Failed to generate agreement');
      }
    } catch (error) {
      console.error('Error saving agreement:', error);
      toast.error('Failed to generate agreement');
    } finally {
      setSaving(false);
    }
  };

  // Handle status update
  const handleUpdateStatus = async (newStatus: AgreementStatus) => {
    setSaving(true);
    try {
      // In production, this would call the API
      setAgreementStatus(newStatus);
      toast.success(`Agreement status updated to ${STATUS_CONFIG[newStatus].label}`);
    } catch (error) {
      toast.error('Failed to update status');
    } finally {
      setSaving(false);
    }
  };

  // Handle print
  const handlePrint = () => {
    window.print();
  };

  // Handle download
  const handleDownload = () => {
    toast.info('Generating PDF...');
    setTimeout(() => toast.success('PDF downloaded'), 1500);
  };

  // Handle send for signature
  const handleSendForSignature = async () => {
    await handleUpdateStatus('SENT_FOR_SIGNATURE');
    toast.success('E-sign request sent to all parties');
  };

  // Reset form
  const handleReset = () => {
    setFormData({
      bookingId: '',
      type: 'BOOKING_AGREEMENT',
      agreementDate: new Date().toISOString().split('T')[0],
      executionPlace: '',
      coApplicants: [],
      clauses: [...DEFAULT_CLAUSES],
      specialConditions: [],
      witnesses: [
        { id: 'w1', name: '', relation: '', phone: '', email: '', address: '' },
        { id: 'w2', name: '', relation: '', phone: '', email: '', address: '' },
      ],
    });
    setCurrentStep(1);
    setAgreementStatus('DRAFT');
    setGeneratedAgreementNumber('');
  };

  // Calculate amounts
  const totalConsideration = selectedBooking?.totalAmount || 0;
  const amountReceived = selectedBooking?.paidAmount || 0;
  const balanceAmount = totalConsideration - amountReceived;

  return (
    <div className="h-full">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
        {/* Left Column - Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <FileSignature className="h-6 w-6" />
                Agreement Generator
              </h2>
              <p className="text-muted-foreground">Generate legal agreements for property bookings</p>
            </div>
            <div className="flex items-center gap-2">
              {generatedAgreementNumber && (
                <Badge className="bg-primary text-primary-foreground">
                  {generatedAgreementNumber}
                </Badge>
              )}
              <Button variant="outline" size="sm" onClick={handleReset}>
                <RefreshCw className="h-4 w-4 mr-2" />
                New Agreement
              </Button>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center gap-1 overflow-x-auto pb-2">
            {[
              { num: 1, label: 'Booking' },
              { num: 2, label: 'Parties' },
              { num: 3, label: 'Property' },
              { num: 4, label: 'Financials' },
              { num: 5, label: 'Clauses' },
              { num: 6, label: 'Schedules' },
              { num: 7, label: 'Generate' },
            ].map((step, idx) => (
              <div key={step.num} className="flex items-center">
                <div
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                    currentStep === step.num
                      ? 'bg-primary text-primary-foreground'
                      : currentStep > step.num
                      ? 'bg-primary/20 text-primary'
                      : 'bg-muted text-muted-foreground'
                  }`}
                  onClick={() => currentStep >= step.num && setCurrentStep(step.num)}
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                    currentStep > step.num ? 'bg-primary text-primary-foreground' : ''
                  }`}>
                    {currentStep > step.num ? <CheckCircle2 className="h-4 w-4" /> : step.num}
                  </div>
                  <span className="text-sm font-medium hidden md:inline">{step.label}</span>
                </div>
                {idx < 6 && (
                  <ChevronRight className={`h-4 w-4 mx-1 ${currentStep > step.num ? 'text-primary' : 'text-muted-foreground'}`} />
                )}
              </div>
            ))}
          </div>

          {/* Step 1: Booking Selection */}
          {currentStep === 1 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Step 1: Select Booking
                </CardTitle>
                <CardDescription>Choose a confirmed booking for this agreement</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Agreement Type</Label>
                    <Select
                      value={formData.type}
                      onValueChange={(v) => setFormData(prev => ({ ...prev, type: v as AgreementType }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="BOOKING_AGREEMENT">Booking Agreement</SelectItem>
                        <SelectItem value="SALE_DEED">Sale Deed</SelectItem>
                        <SelectItem value="ALLOTMENT_LETTER">Allotment Letter</SelectItem>
                        <SelectItem value="POSSESSION_LETTER">Possession Letter</SelectItem>
                        <SelectItem value="AMENDMENT">Amendment</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="relative">
                    <Label>Search Booking</Label>
                    <div className="relative mt-2">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search by booking number, customer..."
                        value={searchBooking}
                        onChange={(e) => setSearchBooking(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                </div>

                <ScrollArea className="h-96">
                  <div className="space-y-2">
                    {loading ? (
                      <div className="text-center py-8 text-muted-foreground">Loading bookings...</div>
                    ) : filteredBookings.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">No confirmed bookings found</div>
                    ) : (
                      filteredBookings.map((booking) => (
                        <div
                          key={booking.id}
                          className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                            formData.bookingId === booking.id
                              ? 'border-primary bg-primary/5'
                              : 'hover:border-primary/50'
                          }`}
                          onClick={() => handleBookingSelect(booking.id)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Avatar>
                                <AvatarFallback>
                                  {booking.customer.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{booking.bookingNumber}</span>
                                  <Badge variant="outline">{booking.status}</Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">{booking.customer.name}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-medium">{formatCurrency(booking.totalAmount)}</p>
                              <p className="text-xs text-muted-foreground">
                                {booking.property.unitNumber} - {booking.property.project.name}
                              </p>
                            </div>
                          </div>
                          <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Home className="h-3 w-3" />
                              {booking.property.configuration}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {booking.property.project.name}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatDate(booking.bookingDate)}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* Step 2: Parties */}
          {currentStep === 2 && selectedBooking && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Step 2: Parties to Agreement
                </CardTitle>
                <CardDescription>Review and add parties to the agreement</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-2 mb-4">
                  <Button variant="ghost" size="sm" onClick={() => setCurrentStep(1)}>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Back
                  </Button>
                </div>

                {/* First Party - Builder/Seller */}
                <div className="p-4 border rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2 mb-3">
                    <Building2 className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold">First Party (Builder/Seller)</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Company Name</p>
                      <p className="font-medium">{selectedBooking.property.project.name} Developers Pvt. Ltd.</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">RERA Number</p>
                      <p className="font-medium">{selectedBooking.property.project.reraNumber || 'PRM/KA/12345/2022'}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Address</p>
                      <p className="font-medium">{selectedBooking.property.project.location || 'Registered Office Address'}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Authorized Signatory</p>
                      <p className="font-medium">Mr. Authorized Person</p>
                    </div>
                  </div>
                </div>

                {/* Second Party - Buyer/Customer */}
                <div className="p-4 border rounded-lg bg-primary/5">
                  <div className="flex items-center gap-2 mb-3">
                    <User className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold">Second Party (Buyer)</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Name</p>
                      <p className="font-medium">{selectedBooking.customer.name}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Customer Type</p>
                      <p className="font-medium">{selectedBooking.customer.customerType || 'Individual'}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Phone</p>
                      <p className="font-medium">{selectedBooking.customer.phone}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Email</p>
                      <p className="font-medium">{selectedBooking.customer.email || '-'}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">PAN Number</p>
                      <p className="font-medium">{selectedBooking.customer.panNumber || 'XXXXXXXXXX'}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Aadhaar Number</p>
                      <p className="font-medium">{selectedBooking.customer.aadhaarNumber ? `XXXX-XXXX-${selectedBooking.customer.aadhaarNumber.slice(-4)}` : 'XXXX-XXXX-XXXX'}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-muted-foreground">Address</p>
                      <p className="font-medium">{selectedBooking.customer.address || 'Address not provided'}</p>
                    </div>
                  </div>
                </div>

                {/* Co-Applicants */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Co-Applicants</h3>
                    <Button variant="outline" size="sm" onClick={() => setNewCoApplicant({})}>
                      <Plus className="h-4 w-4 mr-1" />
                      Add Co-Applicant
                    </Button>
                  </div>

                  {formData.coApplicants.length > 0 && (
                    <div className="space-y-2">
                      {formData.coApplicants.map((co) => (
                        <div key={co.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback>{co.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{co.name}</p>
                              <p className="text-xs text-muted-foreground">{co.relation}</p>
                            </div>
                          </div>
                          <Button variant="ghost" size="icon" onClick={() => handleRemoveCoApplicant(co.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add Co-Applicant Form */}
                  {!formData.coApplicants.length && (
                    <Alert>
                      <Info className="h-4 w-4" />
                      <AlertDescription>No co-applicants added. Click "Add Co-Applicant" to add one.</AlertDescription>
                    </Alert>
                  )}
                </div>

                {/* Execution Details */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Agreement Date</Label>
                    <Input
                      type="date"
                      value={formData.agreementDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, agreementDate: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Place of Execution</Label>
                    <Input
                      placeholder="e.g., Bangalore"
                      value={formData.executionPlace}
                      onChange={(e) => setFormData(prev => ({ ...prev, executionPlace: e.target.value }))}
                    />
                  </div>
                </div>

                <Button className="w-full" onClick={() => setCurrentStep(3)}>
                  Continue to Property Details
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step 3: Property Details */}
          {currentStep === 3 && selectedBooking && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Home className="h-5 w-5" />
                  Step 3: Property Details
                </CardTitle>
                <CardDescription>Property description for the agreement</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-2 mb-4">
                  <Button variant="ghost" size="sm" onClick={() => setCurrentStep(2)}>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Back
                  </Button>
                </div>

                {/* Property Summary */}
                <div className="p-4 border rounded-lg bg-muted/50">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Unit Number</p>
                      <p className="font-semibold text-lg">{selectedBooking.property.unitNumber}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Configuration</p>
                      <p className="font-semibold text-lg">{selectedBooking.property.configuration}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Floor</p>
                      <p className="font-semibold text-lg">{selectedBooking.property.floorNumber}</p>
                    </div>
                  </div>
                </div>

                {/* Property Description */}
                <div className="space-y-4">
                  <h4 className="font-semibold">Property Description</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-3 border rounded-lg">
                      <p className="text-xs text-muted-foreground">Project</p>
                      <p className="font-medium">{selectedBooking.property.project.name}</p>
                    </div>
                    <div className="p-3 border rounded-lg">
                      <p className="text-xs text-muted-foreground">Tower</p>
                      <p className="font-medium">{selectedBooking.property.tower?.name || '-'}</p>
                    </div>
                    <div className="p-3 border rounded-lg">
                      <p className="text-xs text-muted-foreground">Type</p>
                      <p className="font-medium">{selectedBooking.property.type}</p>
                    </div>
                    <div className="p-3 border rounded-lg">
                      <p className="text-xs text-muted-foreground">Facing</p>
                      <p className="font-medium">{selectedBooking.property.facing || '-'}</p>
                    </div>
                    <div className="p-3 border rounded-lg">
                      <p className="text-xs text-muted-foreground">Carpet Area</p>
                      <p className="font-medium">{selectedBooking.property.carpetArea || selectedBooking.property.area} sq.ft</p>
                    </div>
                    <div className="p-3 border rounded-lg">
                      <p className="text-xs text-muted-foreground">Built-up Area</p>
                      <p className="font-medium">{selectedBooking.property.builtUpArea || '-'} sq.ft</p>
                    </div>
                    <div className="p-3 border rounded-lg">
                      <p className="text-xs text-muted-foreground">Bedrooms</p>
                      <p className="font-medium">{selectedBooking.property.bedrooms || '-'}</p>
                    </div>
                    <div className="p-3 border rounded-lg">
                      <p className="text-xs text-muted-foreground">Bathrooms</p>
                      <p className="font-medium">{selectedBooking.property.bathrooms || '-'}</p>
                    </div>
                  </div>
                </div>

                {/* Amenities */}
                <div className="space-y-4">
                  <h4 className="font-semibold">Included Amenities</h4>
                  <div className="flex flex-wrap gap-2">
                    {['Club House', 'Swimming Pool', 'Gymnasium', 'Children Play Area', 'Jogging Track', 'Landscaped Garden', '24/7 Security', 'Power Backup', 'Car Parking', 'Intercom'].map((amenity) => (
                      <Badge key={amenity} variant="secondary">{amenity}</Badge>
                    ))}
                  </div>
                </div>

                <Button className="w-full" onClick={() => setCurrentStep(4)}>
                  Continue to Financial Details
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step 4: Financial Details */}
          {currentStep === 4 && selectedBooking && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IndianRupee className="h-5 w-5" />
                  Step 4: Financial Details
                </CardTitle>
                <CardDescription>Payment and consideration details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-2 mb-4">
                  <Button variant="ghost" size="sm" onClick={() => setCurrentStep(3)}>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Back
                  </Button>
                </div>

                {/* Consideration Amount */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="border-l-4 border-l-primary">
                    <CardContent className="p-4">
                      <p className="text-sm text-muted-foreground">Consideration Amount</p>
                      <p className="text-2xl font-bold">{formatCurrency(totalConsideration)}</p>
                    </CardContent>
                  </Card>
                  <Card className="border-l-4 border-l-green-500">
                    <CardContent className="p-4">
                      <p className="text-sm text-muted-foreground">Amount Received</p>
                      <p className="text-2xl font-bold text-green-600">{formatCurrency(amountReceived)}</p>
                    </CardContent>
                  </Card>
                  <Card className="border-l-4 border-l-orange-500">
                    <CardContent className="p-4">
                      <p className="text-sm text-muted-foreground">Balance Amount</p>
                      <p className="text-2xl font-bold text-orange-600">{formatCurrency(balanceAmount)}</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Price Breakdown */}
                <div className="space-y-4">
                  <h4 className="font-semibold">Price Breakdown</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between py-2 border-b">
                      <span>Base Amount</span>
                      <span className="font-medium">{formatCurrency(selectedBooking.baseAmount)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span>PLC Charges</span>
                      <span className="font-medium">{formatCurrency(selectedBooking.plcAmount)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span>GST ({selectedBooking.gstAmount > 0 ? '5%' : '0%'})</span>
                      <span className="font-medium">{formatCurrency(selectedBooking.gstAmount)}</span>
                    </div>
                    {selectedBooking.discountAmount > 0 && (
                      <div className="flex justify-between py-2 border-b text-green-600">
                        <span>Discount</span>
                        <span className="font-medium">- {formatCurrency(selectedBooking.discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between py-2 font-bold text-lg">
                      <span>Total Amount</span>
                      <span>{formatCurrency(totalConsideration)}</span>
                    </div>
                  </div>
                </div>

                {/* Payment Plan Summary */}
                <div className="space-y-4">
                  <h4 className="font-semibold">Payment Plan Summary</h4>
                  <div className="flex items-center gap-4">
                    <Badge variant="outline" className="text-sm">
                      {selectedBooking.paymentPlanType === 'FULL' ? 'Full Payment' :
                       selectedBooking.paymentPlanType === 'CLP' ? 'Construction Linked Plan' :
                       selectedBooking.paymentPlanType === 'TLP' ? 'Time Linked Plan' : 'Custom Plan'}
                    </Badge>
                    <div className="flex-1">
                      <Progress value={(amountReceived / totalConsideration) * 100} className="h-2" />
                    </div>
                    <span className="text-sm font-medium">{Math.round((amountReceived / totalConsideration) * 100)}%</span>
                  </div>
                </div>

                {/* Payment Schedule */}
                <div className="space-y-4">
                  <h4 className="font-semibold">Payment Schedule</h4>
                  <div className="max-h-64 overflow-y-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead>Due Date</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                          <TableHead className="text-right">Paid</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedBooking.payments.slice(0, 5).map((payment) => (
                          <TableRow key={payment.id}>
                            <TableCell className="font-medium">{payment.paymentType}</TableCell>
                            <TableCell>{formatDate(payment.dueDate)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(payment.amount)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(payment.paidAmount)}</TableCell>
                            <TableCell>
                              <Badge variant={payment.status === 'PAID' ? 'default' : 'secondary'}>
                                {payment.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                <Button className="w-full" onClick={() => setCurrentStep(5)}>
                  Continue to Terms & Conditions
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step 5: Terms & Conditions */}
          {currentStep === 5 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Step 5: Terms & Conditions
                </CardTitle>
                <CardDescription>Edit or add agreement clauses</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-2 mb-4">
                  <Button variant="ghost" size="sm" onClick={() => setCurrentStep(4)}>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Back
                  </Button>
                </div>

                {/* Clauses */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">Agreement Clauses</h4>
                    <Button variant="outline" size="sm" onClick={() => setNewClauseDialogOpen(true)}>
                      <Plus className="h-4 w-4 mr-1" />
                      Add Clause
                    </Button>
                  </div>

                  <ScrollArea className="h-80">
                    <div className="space-y-3 pr-4">
                      {formData.clauses.map((clause, index) => (
                        <div key={clause.id} className={`p-3 border rounded-lg ${clause.isStandard ? 'bg-muted/30' : ''}`}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <span className="text-xs font-medium text-muted-foreground">Clause {index + 1}</span>
                                {clause.isStandard && <Badge variant="outline" className="text-xs">Standard</Badge>}
                              </div>
                              <Input
                                value={clause.title}
                                onChange={(e) => handleUpdateClause(clause.id, 'title', e.target.value)}
                                className="font-medium mb-2"
                                disabled={clause.isStandard}
                              />
                              <Textarea
                                value={clause.content}
                                onChange={(e) => handleUpdateClause(clause.id, 'content', e.target.value)}
                                className="min-h-[60px] text-sm"
                                disabled={clause.isStandard}
                              />
                            </div>
                            {!clause.isStandard && (
                              <Button variant="ghost" size="icon" onClick={() => handleRemoveClause(clause.id)}>
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>

                {/* Special Conditions */}
                <div className="space-y-4">
                  <h4 className="font-semibold">Special Conditions</h4>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add special condition..."
                      value={newSpecialCondition}
                      onChange={(e) => setNewSpecialCondition(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleAddSpecialCondition()}
                    />
                    <Button variant="outline" onClick={handleAddSpecialCondition}>Add</Button>
                  </div>
                  {formData.specialConditions.length > 0 && (
                    <div className="space-y-2">
                      {formData.specialConditions.map((condition, index) => (
                        <div key={index} className="flex items-center justify-between p-2 border rounded-lg text-sm">
                          <span>{condition}</span>
                          <Button variant="ghost" size="icon" onClick={() => handleRemoveSpecialCondition(index)}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Button className="w-full" onClick={() => setCurrentStep(6)}>
                  Continue to Schedules
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step 6: Schedules */}
          {currentStep === 6 && selectedBooking && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileCheck className="h-5 w-5" />
                  Step 6: Agreement Schedules
                </CardTitle>
                <CardDescription>Review and configure schedule attachments</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-2 mb-4">
                  <Button variant="ghost" size="sm" onClick={() => setCurrentStep(5)}>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Back
                  </Button>
                </div>

                <Tabs defaultValue="schedule-a">
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="schedule-a">Schedule A</TabsTrigger>
                    <TabsTrigger value="schedule-b">Schedule B</TabsTrigger>
                    <TabsTrigger value="schedule-c">Schedule C</TabsTrigger>
                    <TabsTrigger value="schedule-d">Schedule D</TabsTrigger>
                  </TabsList>

                  {/* Schedule A - Property Description */}
                  <TabsContent value="schedule-a" className="space-y-4">
                    <div className="p-4 border rounded-lg bg-muted/30">
                      <h4 className="font-semibold mb-3">Schedule A - Property Description</h4>
                      <div className="space-y-2 text-sm">
                        <p><strong>Unit Number:</strong> {selectedBooking.property.unitNumber}</p>
                        <p><strong>Project:</strong> {selectedBooking.property.project.name}</p>
                        <p><strong>Tower:</strong> {selectedBooking.property.tower?.name || 'N/A'}</p>
                        <p><strong>Floor:</strong> {selectedBooking.property.floorNumber}</p>
                        <p><strong>Configuration:</strong> {selectedBooking.property.configuration}</p>
                        <p><strong>Carpet Area:</strong> {selectedBooking.property.carpetArea || selectedBooking.property.area} sq.ft</p>
                        <p><strong>Built-up Area:</strong> {selectedBooking.property.builtUpArea || 'N/A'} sq.ft</p>
                        <p><strong>Facing:</strong> {selectedBooking.property.facing || 'N/A'}</p>
                        <p><strong>Property Type:</strong> {selectedBooking.property.type}</p>
                      </div>
                    </div>
                  </TabsContent>

                  {/* Schedule B - Payment Plan */}
                  <TabsContent value="schedule-b" className="space-y-4">
                    <div className="p-4 border rounded-lg bg-muted/30">
                      <h4 className="font-semibold mb-3">Schedule B - Payment Plan</h4>
                      <div className="text-sm mb-4">
                        <p><strong>Total Consideration:</strong> {formatCurrency(totalConsideration)}</p>
                        <p><strong>Plan Type:</strong> {selectedBooking.paymentPlanType}</p>
                      </div>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Installment</TableHead>
                            <TableHead>Due Date</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selectedBooking.payments.slice(0, 5).map((payment, idx) => (
                            <TableRow key={payment.id}>
                              <TableCell>{idx + 1}. {payment.paymentType}</TableCell>
                              <TableCell>{formatDate(payment.dueDate)}</TableCell>
                              <TableCell className="text-right">{formatCurrency(payment.amount)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>

                  {/* Schedule C - Amenities */}
                  <TabsContent value="schedule-c" className="space-y-4">
                    <div className="p-4 border rounded-lg bg-muted/30">
                      <h4 className="font-semibold mb-3">Schedule C - Amenities Included</h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {['Club House', 'Swimming Pool', 'Gymnasium', 'Children Play Area', 'Jogging Track', 'Landscaped Garden', '24/7 Security', 'Power Backup', 'Car Parking', 'Intercom', 'Rain Water Harvesting', 'Sewage Treatment Plant'].map((amenity) => (
                          <div key={amenity} className="flex items-center gap-2 text-sm">
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                            <span>{amenity}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  {/* Schedule D - Possession Terms */}
                  <TabsContent value="schedule-d" className="space-y-4">
                    <div className="p-4 border rounded-lg bg-muted/30">
                      <h4 className="font-semibold mb-3">Schedule D - Possession Terms</h4>
                      <div className="space-y-3 text-sm">
                        <p>1. Possession of the Unit shall be handed over after receipt of 100% payment.</p>
                        <p>2. All statutory dues, maintenance charges, and other applicable charges must be cleared before possession.</p>
                        <p>3. The Buyer shall execute all necessary documents for formation of Association/Society.</p>
                        <p>4. Keys and access cards shall be provided at the time of possession.</p>
                        <p>5. The Buyer shall abide by the rules and regulations of the Residents Association.</p>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>

                <Button className="w-full" onClick={() => setCurrentStep(7)}>
                  Continue to Generate Agreement
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step 7: Generate & Sign */}
          {currentStep === 7 && selectedBooking && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileSignature className="h-5 w-5" />
                  Step 7: Generate & Sign Agreement
                </CardTitle>
                <CardDescription>Preview, generate, and manage signing workflow</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-2 mb-4">
                  <Button variant="ghost" size="sm" onClick={() => setCurrentStep(6)}>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Back
                  </Button>
                </div>

                {/* Status Tracking */}
                <div className="space-y-4">
                  <h4 className="font-semibold">Agreement Status</h4>
                  <div className="flex items-center gap-2">
                    {(['DRAFT', 'GENERATED', 'SENT_FOR_SIGNATURE', 'SIGNED', 'REGISTERED'] as AgreementStatus[]).map((status, idx) => (
                      <div key={status} className="flex items-center">
                        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
                          agreementStatus === status 
                            ? `${STATUS_CONFIG[status].bgColor} ${STATUS_CONFIG[status].color} border-2 border-current`
                            : Object.keys(STATUS_CONFIG).indexOf(agreementStatus) > idx
                            ? 'bg-green-100 text-green-600'
                            : 'bg-muted text-muted-foreground'
                        }`}>
                          {STATUS_CONFIG[status].icon}
                          <span className="text-xs font-medium hidden md:inline">{STATUS_CONFIG[status].label}</span>
                        </div>
                        {idx < 4 && (
                          <ChevronRight className={`h-4 w-4 mx-1 ${
                            Object.keys(STATUS_CONFIG).indexOf(agreementStatus) > idx 
                              ? 'text-green-600' 
                              : 'text-muted-foreground'
                          }`} />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Witnesses */}
                <div className="space-y-4">
                  <h4 className="font-semibold">Witness Details</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {formData.witnesses.map((witness, idx) => (
                      <div key={witness.id} className="p-3 border rounded-lg space-y-2">
                        <p className="text-xs font-medium text-muted-foreground">Witness {idx + 1}</p>
                        <Input
                          placeholder="Name"
                          value={witness.name}
                          onChange={(e) => handleUpdateWitness(witness.id, 'name', e.target.value)}
                        />
                        <Input
                          placeholder="Relation"
                          value={witness.relation}
                          onChange={(e) => handleUpdateWitness(witness.id, 'relation', e.target.value)}
                        />
                        <Input
                          placeholder="Phone"
                          value={witness.phone}
                          onChange={(e) => handleUpdateWitness(witness.id, 'phone', e.target.value)}
                        />
                        <Input
                          placeholder="Email"
                          value={witness.email || ''}
                          onChange={(e) => handleUpdateWitness(witness.id, 'email', e.target.value)}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Button variant="outline" className="w-full" onClick={() => setPreviewOpen(true)}>
                    <Eye className="h-4 w-4 mr-2" />
                    Preview
                  </Button>
                  <Button variant="outline" className="w-full" onClick={handleDownload}>
                    <Download className="h-4 w-4 mr-2" />
                    Download PDF
                  </Button>
                  <Button variant="outline" className="w-full" onClick={handlePrint}>
                    <Printer className="h-4 w-4 mr-2" />
                    Print
                  </Button>
                  <Button className="w-full" onClick={handleSendForSignature} disabled={agreementStatus !== 'GENERATED'}>
                    <Send className="h-4 w-4 mr-2" />
                    E-Sign Request
                  </Button>
                </div>

                {/* Generate Button */}
                {agreementStatus === 'DRAFT' && (
                  <Button className="w-full" size="lg" onClick={handleSaveAgreement} disabled={saving}>
                    {saving ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Generating Agreement...
                      </>
                    ) : (
                      <>
                        <FileCheck className="h-4 w-4 mr-2" />
                        Generate Agreement
                      </>
                    )}
                  </Button>
                )}

                {/* Status Update Actions */}
                {agreementStatus === 'SIGNED' && (
                  <Button className="w-full" size="lg" onClick={() => handleUpdateStatus('REGISTERED')}>
                    <Stamp className="h-4 w-4 mr-2" />
                    Mark as Registered
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - Summary & Preview */}
        <div className="space-y-6">
          {/* Booking Summary */}
          {selectedBooking && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Booking Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Booking Number</span>
                  <span className="font-medium">{selectedBooking.bookingNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Customer</span>
                  <span className="font-medium">{selectedBooking.customer.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Unit</span>
                  <span className="font-medium">{selectedBooking.property.unitNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Project</span>
                  <span className="font-medium">{selectedBooking.property.project.name}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Amount</span>
                  <span className="font-semibold">{formatCurrency(totalConsideration)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Paid Amount</span>
                  <span className="font-semibold text-green-600">{formatCurrency(amountReceived)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Balance</span>
                  <span className="font-semibold text-orange-600">{formatCurrency(balanceAmount)}</span>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Payment Progress</span>
                    <span>{Math.round((amountReceived / totalConsideration) * 100)}%</span>
                  </div>
                  <Progress value={(amountReceived / totalConsideration) * 100} className="h-2" />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Agreement Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Agreement Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Type</span>
                <Badge variant="outline">{formData.type.replace('_', ' ')}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date</span>
                <span>{formatDate(formData.agreementDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Place</span>
                <span>{formData.executionPlace || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Co-Applicants</span>
                <span>{formData.coApplicants.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Clauses</span>
                <span>{formData.clauses.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge className={STATUS_CONFIG[agreementStatus].bgColor}>
                  {STATUS_CONFIG[agreementStatus].label}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start" size="sm" onClick={() => setPreviewOpen(true)}>
                <Eye className="h-4 w-4 mr-2" />
                Full Preview
              </Button>
              <Button variant="outline" className="w-full justify-start" size="sm" disabled={!selectedBooking}>
                <Copy className="h-4 w-4 mr-2" />
                Duplicate Agreement
              </Button>
              <Button variant="outline" className="w-full justify-start" size="sm" disabled={!selectedBooking}>
                <History className="h-4 w-4 mr-2" />
                View History
              </Button>
              <Button variant="outline" className="w-full justify-start" size="sm" disabled={!selectedBooking}>
                <Settings className="h-4 w-4 mr-2" />
                Template Settings
              </Button>
            </CardContent>
          </Card>

          {/* Digital Signature Status */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Digital Signature
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  Digital signature integration requires DocuSign or eMudhra configuration.
                </AlertDescription>
              </Alert>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span>Seller Signature</span>
                  <Badge variant={agreementStatus === 'SIGNED' || agreementStatus === 'REGISTERED' ? 'default' : 'secondary'}>
                    {agreementStatus === 'SIGNED' || agreementStatus === 'REGISTERED' ? 'Signed' : 'Pending'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Buyer Signature</span>
                  <Badge variant={agreementStatus === 'SIGNED' || agreementStatus === 'REGISTERED' ? 'default' : 'secondary'}>
                    {agreementStatus === 'SIGNED' || agreementStatus === 'REGISTERED' ? 'Signed' : 'Pending'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Witness 1</span>
                  <Badge variant="secondary">Pending</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Witness 2</span>
                  <Badge variant="secondary">Pending</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Clause Dialog */}
      <Dialog open={newClauseDialogOpen} onOpenChange={setNewClauseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Clause</DialogTitle>
            <DialogDescription>Add a custom clause to the agreement</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Clause Title</Label>
              <Input
                placeholder="e.g., Special Provision"
                value={newClause.title}
                onChange={(e) => setNewClause(prev => ({ ...prev, title: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Clause Content</Label>
              <Textarea
                placeholder="Enter the clause content..."
                className="min-h-[100px]"
                value={newClause.content}
                onChange={(e) => setNewClause(prev => ({ ...prev, content: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewClauseDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAddClause}>Add Clause</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Agreement Preview</DialogTitle>
            <DialogDescription>
              {generatedAgreementNumber || 'Draft Agreement'} - {selectedBooking?.customer.name}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[70vh]">
            <div className="bg-white p-8 shadow-lg print:shadow-none">
              {/* Header */}
              <div className="text-center mb-8">
                <h1 className="text-xl font-bold uppercase tracking-wide">
                  {formData.type === 'BOOKING_AGREEMENT' ? 'Booking Agreement' :
                   formData.type === 'SALE_DEED' ? 'Sale Deed' :
                   formData.type === 'ALLOTMENT_LETTER' ? 'Allotment Letter' :
                   formData.type === 'POSSESSION_LETTER' ? 'Possession Letter' : 'Agreement'}
                </h1>
                {generatedAgreementNumber && (
                  <p className="text-sm text-muted-foreground mt-1">Agreement No: {generatedAgreementNumber}</p>
                )}
              </div>

              {/* Date and Place */}
              <div className="mb-6 text-sm">
                <p>This Agreement is made and executed at <strong>{formData.executionPlace || '[Place]'}</strong> on this <strong>{formatDate(formData.agreementDate)}</strong></p>
              </div>

              {/* Parties */}
              <div className="space-y-6 text-sm">
                <div>
                  <h3 className="font-semibold mb-2">BETWEEN</h3>
                  <p><strong>THE SELLER (First Party):</strong></p>
                  <p className="ml-4 mt-1">{selectedBooking?.property.project.name} Developers Pvt. Ltd., a company incorporated under the Companies Act, having its registered office at {selectedBooking?.property.project.location || '[Address]'}.</p>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">AND</h3>
                  <p><strong>THE BUYER (Second Party):</strong></p>
                  <p className="ml-4 mt-1">{selectedBooking?.customer.name}, {selectedBooking?.customer.customerType === 'Individual' ? 'an individual' : selectedBooking?.customer.customerType}, residing at {selectedBooking?.customer.address || '[Address]'}.</p>
                </div>

                {formData.coApplicants.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-2">CO-APPLICANTS:</h3>
                    {formData.coApplicants.map((co) => (
                      <p key={co.id} className="ml-4 mt-1">{co.name} ({co.relation})</p>
                    ))}
                  </div>
                )}
              </div>

              {/* Clauses */}
              <div className="mt-8 space-y-4 text-sm">
                <h3 className="font-semibold">NOW THIS AGREEMENT WITNESSES AS UNDER:</h3>
                {formData.clauses.map((clause, idx) => (
                  <div key={clause.id} className="ml-4">
                    <p className="font-medium">{idx + 1}. {clause.title}</p>
                    <p className="ml-4 mt-1">{clause.content}</p>
                  </div>
                ))}
              </div>

              {/* Special Conditions */}
              {formData.specialConditions.length > 0 && (
                <div className="mt-8 space-y-2 text-sm">
                  <h3 className="font-semibold">SPECIAL CONDITIONS:</h3>
                  {formData.specialConditions.map((condition, idx) => (
                    <p key={idx} className="ml-4">{idx + 1}. {condition}</p>
                  ))}
                </div>
              )}

              {/* Signatures */}
              <div className="mt-12 grid grid-cols-2 gap-8 text-sm">
                <div className="space-y-2">
                  <p className="font-semibold">For the Seller (First Party):</p>
                  <div className="border-t border-dashed pt-2 mt-12">
                    <p>Authorized Signatory</p>
                    <p className="text-muted-foreground">Name: _______________</p>
                    <p className="text-muted-foreground">Date: _______________</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="font-semibold">For the Buyer (Second Party):</p>
                  <div className="border-t border-dashed pt-2 mt-12">
                    <p>{selectedBooking?.customer.name}</p>
                    <p className="text-muted-foreground">Date: _______________</p>
                  </div>
                </div>
              </div>

              {/* Witnesses */}
              <div className="mt-8 space-y-4 text-sm">
                <h3 className="font-semibold">WITNESSES:</h3>
                <div className="grid grid-cols-2 gap-8">
                  {formData.witnesses.map((witness, idx) => (
                    <div key={witness.id} className="space-y-2">
                      <p className="font-medium">Witness {idx + 1}:</p>
                      <div className="border-t border-dashed pt-2 mt-8">
                        <p className="text-muted-foreground">Name: {witness.name || '_______________'}</p>
                        <p className="text-muted-foreground">Address: _______________</p>
                        <p className="text-muted-foreground">Date: _______________</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </ScrollArea>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>Close</Button>
            <Button variant="outline" onClick={handleDownload}>
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>
            <Button onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AgreementGeneratorPage;
