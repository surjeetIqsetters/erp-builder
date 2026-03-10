'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  FileText, Calculator, CheckCircle2, Clock, Download, Eye, Mail,
  Phone, Building2, MapPin, User, Plus, Trash2, Send, MessageCircle,
  ChevronRight, ChevronLeft, IndianRupee, Calendar, Copy, Edit,
  Printer, Share2, History, AlertCircle, Info, Home, Percent, Expand
} from 'lucide-react';
import { toast } from 'sonner';

// Types
interface Lead {
  id: string;
  name: string;
  email?: string;
  phone: string;
  alternatePhone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  status: string;
  stage: string;
  budgetMin?: number;
  budgetMax?: number;
  preferredConfiguration?: string;
  projectId?: string;
  project?: { id: string; name: string };
}

interface Property {
  id: string;
  unitNumber: string;
  configuration: string;
  type: string;
  floorNumber: number;
  area: number;
  carpetArea?: number;
  facing?: string;
  bedrooms?: number;
  bathrooms?: number;
  basePrice: number;
  currentPrice: number;
  totalAmount: number;
  plcCharges: number;
  status: string;
  project: { id: string; name: string };
  tower?: { id: string; name: string };
}

interface QuotationItem {
  id: string;
  description: string;
  amount: number;
  type: 'BASE' | 'PLC' | 'OTHER' | 'DISCOUNT';
}

interface PaymentMilestone {
  id: string;
  name: string;
  percentage: number;
  amount: number;
  dueDate?: string;
  description?: string;
}

interface Quotation {
  id: string;
  quotationNumber: string;
  leadId: string;
  propertyId: string;
  baseAmount: number;
  plcAmount: number;
  otherCharges: number;
  discountAmount: number;
  gstAmount: number;
  gstPercentage: number;
  totalAmount: number;
  paymentPlanType: string;
  paymentMilestones: PaymentMilestone[];
  terms: string[];
  specialNotes?: string;
  validityDate: string;
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
  createdAt: string;
  lead?: Lead;
  property?: Property;
}

interface QuotationFormData {
  leadId: string;
  propertyId: string;
  baseAmount: number;
  plcAmount: number;
  otherCharges: number;
  otherChargesDescription: string;
  discountAmount: number;
  discountReason: string;
  gstPercentage: number;
  paymentPlanType: 'FULL' | 'CLP' | 'PLP' | 'TLP' | 'CUSTOM';
  customMilestones: PaymentMilestone[];
  terms: string[];
  specialNotes: string;
  validityDays: number;
}

// Default terms
const DEFAULT_TERMS = [
  'This quotation is valid for 15 days from the date of issue.',
  'Booking amount of 10% is required to confirm the unit.',
  'The prices are subject to revision without prior notice.',
  'GST @ 5% will be applicable on the total consideration.',
  'Possession will be handed over after full payment and completion of all formalities.',
  'The builder reserves the right to modify the layout/specifications without prior notice.',
  'All legal disputes subject to jurisdiction of local courts only.',
  'Maintenance charges as per actuals will be applicable from the date of possession.',
];

// Payment plan templates
const PAYMENT_PLAN_TEMPLATES = {
  FULL: [
    { name: 'Booking Amount', percentage: 10, description: 'Payable at the time of booking' },
    { name: 'Balance Payment', percentage: 90, description: 'Payable within 30 days' },
  ],
  CLP: [
    { name: 'Booking Amount', percentage: 10, description: 'Payable at the time of booking' },
    { name: 'On Excavation', percentage: 10, description: 'Upon completion of excavation' },
    { name: 'On Plinth', percentage: 10, description: 'Upon plinth completion' },
    { name: 'First Floor Slab', percentage: 10, description: 'Upon first floor slab casting' },
    { name: 'Third Floor Slab', percentage: 10, description: 'Upon third floor slab casting' },
    { name: 'Fifth Floor Slab', percentage: 10, description: 'Upon fifth floor slab casting' },
    { name: 'Structure Complete', percentage: 10, description: 'Upon structural completion' },
    { name: 'Plaster & Flooring', percentage: 10, description: 'Upon plaster and flooring' },
    { name: 'Finishing & Fixtures', percentage: 10, description: 'Upon finishing work' },
    { name: 'On Possession', percentage: 10, description: 'At the time of possession' },
  ],
  PLP: [
    { name: 'Booking Amount', percentage: 20, description: 'Payable at the time of booking' },
    { name: 'Within 60 Days', percentage: 20, description: 'Payable within 60 days of booking' },
    { name: 'Within 120 Days', percentage: 20, description: 'Payable within 120 days of booking' },
    { name: 'Within 180 Days', percentage: 20, description: 'Payable within 180 days of booking' },
    { name: 'On Possession', percentage: 20, description: 'At the time of possession' },
  ],
  TLP: [
    { name: 'Booking Amount', percentage: 10, description: 'Payable at the time of booking' },
    { name: '3 Months', percentage: 15, description: 'Payable after 3 months' },
    { name: '6 Months', percentage: 15, description: 'Payable after 6 months' },
    { name: '9 Months', percentage: 15, description: 'Payable after 9 months' },
    { name: '12 Months', percentage: 15, description: 'Payable after 12 months' },
    { name: '15 Months', percentage: 15, description: 'Payable after 15 months' },
    { name: '18 Months', percentage: 15, description: 'Payable after 18 months' },
  ],
  CUSTOM: [],
};

const STATUS_CONFIG = {
  DRAFT: { label: 'Draft', color: 'bg-gray-500' },
  SENT: { label: 'Sent', color: 'bg-blue-500' },
  ACCEPTED: { label: 'Accepted', color: 'bg-green-500' },
  REJECTED: { label: 'Rejected', color: 'bg-red-500' },
  EXPIRED: { label: 'Expired', color: 'bg-orange-500' },
};

export function QuotationGenerator() {
  // State
  const [currentStep, setCurrentStep] = useState(1);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchLead, setSearchLead] = useState('');
  const [searchProperty, setSearchProperty] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState<QuotationFormData>({
    leadId: '',
    propertyId: '',
    baseAmount: 0,
    plcAmount: 0,
    otherCharges: 0,
    otherChargesDescription: '',
    discountAmount: 0,
    discountReason: '',
    gstPercentage: 5,
    paymentPlanType: 'CLP',
    customMilestones: [],
    terms: [...DEFAULT_TERMS],
    specialNotes: '',
    validityDays: 15,
  });

  const [newTerm, setNewTerm] = useState('');

  // Fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [leadsRes, propertiesRes] = await Promise.all([
        fetch('/api/leads?limit=100'),
        fetch('/api/properties?status=AVAILABLE&limit=100'),
      ]);
      
      const leadsData = await leadsRes.json();
      const propertiesData = await propertiesRes.json();
      
      if (leadsData.success) {
        setLeads(leadsData.data || []);
      }
      if (propertiesData.success) {
        setProperties(propertiesData.data || []);
      }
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

  // Fetch quotation history for lead
  const fetchQuotationHistory = async (leadId: string) => {
    try {
      const res = await fetch(`/api/quotations?leadId=${leadId}`);
      const data = await res.json();
      if (data.success) {
        setQuotations(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching quotations:', error);
    }
  };

  // Effects
  useEffect(() => {
    if (formData.leadId) {
      const lead = leads.find(l => l.id === formData.leadId);
      setSelectedLead(lead || null);
      fetchQuotationHistory(formData.leadId);
    } else {
      setSelectedLead(null);
      setQuotations([]);
    }
  }, [formData.leadId, leads]);

  useEffect(() => {
    if (formData.propertyId) {
      const property = properties.find(p => p.id === formData.propertyId);
      if (property) {
        setFormData(prev => ({
          ...prev,
          baseAmount: property.basePrice,
          plcAmount: property.plcCharges || 0,
        }));
      }
    }
  }, [formData.propertyId, properties]);

  // Calculations
  const subtotal = formData.baseAmount + formData.plcAmount + formData.otherCharges;
  const discountAmount = formData.discountAmount || 0;
  const taxableAmount = subtotal - discountAmount;
  const gstAmount = Math.round(taxableAmount * (formData.gstPercentage / 100));
  const totalAmount = taxableAmount + gstAmount;

  // Get payment milestones
  const getPaymentMilestones = (): PaymentMilestone[] => {
    if (formData.paymentPlanType === 'CUSTOM') {
      return formData.customMilestones;
    }
    const template = PAYMENT_PLAN_TEMPLATES[formData.paymentPlanType] || [];
    return template.map((t, idx) => ({
      id: `milestone-${idx}`,
      name: t.name,
      percentage: t.percentage,
      amount: Math.round(totalAmount * t.percentage / 100),
      description: t.description,
    }));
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

  // Filter leads
  const filteredLeads = leads.filter(lead => {
    if (!searchLead) return true;
    const search = searchLead.toLowerCase();
    return (
      lead.name.toLowerCase().includes(search) ||
      lead.phone.includes(search) ||
      lead.email?.toLowerCase().includes(search)
    );
  });

  // Filter properties
  const filteredProperties = properties.filter(property => {
    if (!searchProperty) return true;
    const search = searchProperty.toLowerCase();
    return (
      property.unitNumber.toLowerCase().includes(search) ||
      property.configuration.toLowerCase().includes(search) ||
      property.project.name.toLowerCase().includes(search) ||
      property.tower?.name.toLowerCase().includes(search)
    );
  });

  // Handle lead select
  const handleLeadSelect = (leadId: string) => {
    setFormData(prev => ({ ...prev, leadId }));
    setCurrentStep(2);
  };

  // Handle property select
  const handlePropertySelect = (propertyId: string) => {
    setFormData(prev => ({ ...prev, propertyId }));
    setCurrentStep(3);
  };

  // Handle add term
  const handleAddTerm = () => {
    if (newTerm.trim()) {
      setFormData(prev => ({
        ...prev,
        terms: [...prev.terms, newTerm.trim()],
      }));
      setNewTerm('');
    }
  };

  // Handle remove term
  const handleRemoveTerm = (index: number) => {
    setFormData(prev => ({
      ...prev,
      terms: prev.terms.filter((_, i) => i !== index),
    }));
  };

  // Handle add custom milestone
  const handleAddCustomMilestone = () => {
    const totalPercentage = formData.customMilestones.reduce((sum, m) => sum + m.percentage, 0);
    if (totalPercentage >= 100) {
      toast.error('Total percentage cannot exceed 100%');
      return;
    }
    setFormData(prev => ({
      ...prev,
      customMilestones: [
        ...prev.customMilestones,
        {
          id: `custom-${Date.now()}`,
          name: '',
          percentage: 0,
          amount: 0,
          description: '',
        },
      ],
    }));
  };

  // Handle update custom milestone
  const handleUpdateMilestone = (index: number, field: string, value: string | number) => {
    setFormData(prev => {
      const milestones = [...prev.customMilestones];
      milestones[index] = {
        ...milestones[index],
        [field]: value,
        amount: field === 'percentage' 
          ? Math.round(totalAmount * (value as number) / 100)
          : milestones[index].amount,
      };
      return { ...prev, customMilestones: milestones };
    });
  };

  // Handle remove custom milestone
  const handleRemoveMilestone = (index: number) => {
    setFormData(prev => ({
      ...prev,
      customMilestones: prev.customMilestones.filter((_, i) => i !== index),
    }));
  };

  // Handle save quotation
  const handleSaveQuotation = async () => {
    if (!formData.leadId || !formData.propertyId) {
      toast.error('Please select a lead and property');
      return;
    }

    setSaving(true);
    try {
      const validityDate = new Date();
      validityDate.setDate(validityDate.getDate() + formData.validityDays);

      const quotationData = {
        leadId: formData.leadId,
        propertyId: formData.propertyId,
        baseAmount: formData.baseAmount,
        plcAmount: formData.plcAmount,
        otherCharges: formData.otherCharges,
        discountAmount: formData.discountAmount,
        discountReason: formData.discountReason,
        gstPercentage: formData.gstPercentage,
        gstAmount,
        totalAmount,
        paymentPlanType: formData.paymentPlanType,
        paymentMilestones: getPaymentMilestones(),
        terms: formData.terms,
        specialNotes: formData.specialNotes,
        validityDate: validityDate.toISOString(),
        status: 'DRAFT',
      };

      const res = await fetch('/api/quotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(quotationData),
      });

      const data = await res.json();
      if (data.success) {
        toast.success('Quotation saved successfully');
        fetchQuotationHistory(formData.leadId);
      } else {
        throw new Error(data.error || 'Failed to save quotation');
      }
    } catch (error) {
      console.error('Error saving quotation:', error);
      toast.error('Failed to save quotation');
    } finally {
      setSaving(false);
    }
  };

  // Handle send email
  const handleSendEmail = async (quotationId: string) => {
    try {
      const res = await fetch(`/api/quotations/${quotationId}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel: 'EMAIL' }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Quotation sent via email');
      } else {
        throw new Error(data.error || 'Failed to send quotation');
      }
    } catch (error) {
      console.error('Error sending quotation:', error);
      toast.error('Failed to send quotation');
    }
  };

  // Handle download
  const handleDownload = () => {
    toast.info('Generating PDF...');
    // In production, this would generate and download a PDF
    setTimeout(() => {
      toast.success('PDF downloaded');
    }, 1500);
  };

  // Handle WhatsApp
  const handleWhatsApp = () => {
    if (selectedLead?.phone) {
      const message = encodeURIComponent(
        `Dear ${selectedLead.name},\n\nPlease find attached the quotation for your property interest.\n\nTotal Amount: ${formatCurrency(totalAmount)}\nValidity: ${formData.validityDays} days\n\nFor more details, please contact us.`
      );
      window.open(`https://wa.me/${selectedLead.phone.replace(/[^0-9]/g, '')}?text=${message}`, '_blank');
    }
  };

  // Reset form
  const handleReset = () => {
    setFormData({
      leadId: '',
      propertyId: '',
      baseAmount: 0,
      plcAmount: 0,
      otherCharges: 0,
      otherChargesDescription: '',
      discountAmount: 0,
      discountReason: '',
      gstPercentage: 5,
      paymentPlanType: 'CLP',
      customMilestones: [],
      terms: [...DEFAULT_TERMS],
      specialNotes: '',
      validityDays: 15,
    });
    setSelectedLead(null);
    setCurrentStep(1);
  };

  const selectedProperty = properties.find(p => p.id === formData.propertyId);
  const paymentMilestones = getPaymentMilestones();

  return (
    <div className="h-full">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
        {/* Left Column - Form */}
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Quotation Generator</h2>
              <p className="text-muted-foreground">Create professional quotations for leads</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setHistoryOpen(true)}>
                <History className="h-4 w-4 mr-2" />
                History
              </Button>
              <Button variant="outline" size="sm" onClick={handleReset}>
                Reset
              </Button>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((step) => (
              <div key={step} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    currentStep >= step
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {currentStep > step ? <CheckCircle2 className="h-4 w-4" /> : step}
                </div>
                {step < 5 && (
                  <div className={`w-12 h-1 ${currentStep > step ? 'bg-primary' : 'bg-muted'}`} />
                )}
              </div>
            ))}
          </div>

          {/* Step 1: Select Lead */}
          {currentStep === 1 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Step 1: Select Lead
                </CardTitle>
                <CardDescription>Choose a lead for this quotation</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Input
                    placeholder="Search by name, phone, or email..."
                    value={searchLead}
                    onChange={(e) => setSearchLead(e.target.value)}
                    className="mb-4"
                  />
                </div>
                <ScrollArea className="h-96">
                  <div className="space-y-2">
                    {loading ? (
                      <div className="text-center py-8 text-muted-foreground">Loading leads...</div>
                    ) : filteredLeads.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">No leads found</div>
                    ) : (
                      filteredLeads.map((lead) => (
                        <div
                          key={lead.id}
                          className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                            formData.leadId === lead.id
                              ? 'border-primary bg-primary/5'
                              : 'hover:border-primary/50'
                          }`}
                          onClick={() => handleLeadSelect(lead.id)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Avatar>
                                <AvatarFallback>
                                  {lead.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{lead.name}</p>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <Phone className="h-3 w-3" />
                                  {lead.phone}
                                  {lead.email && (
                                    <>
                                      <span>|</span>
                                      <Mail className="h-3 w-3" />
                                      {lead.email}
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <Badge variant={lead.stage === 'HOT' ? 'destructive' : 'secondary'}>
                                {lead.stage}
                              </Badge>
                              {lead.project && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  {lead.project.name}
                                </p>
                              )}
                            </div>
                          </div>
                          {lead.budgetMin && lead.budgetMax && (
                            <div className="mt-2 text-sm text-muted-foreground">
                              Budget: {formatCurrency(lead.budgetMin)} - {formatCurrency(lead.budgetMax)}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* Step 2: Select Property */}
          {currentStep === 2 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Step 2: Select Property
                </CardTitle>
                <CardDescription>Choose an available property</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setCurrentStep(1)}>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Back
                  </Button>
                </div>
                <Input
                  placeholder="Search by unit number, configuration, project..."
                  value={searchProperty}
                  onChange={(e) => setSearchProperty(e.target.value)}
                  className="mb-4"
                />
                <ScrollArea className="h-96">
                  <div className="space-y-2">
                    {loading ? (
                      <div className="text-center py-8 text-muted-foreground">Loading properties...</div>
                    ) : filteredProperties.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">No available properties found</div>
                    ) : (
                      filteredProperties.map((property) => (
                        <div
                          key={property.id}
                          className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                            formData.propertyId === property.id
                              ? 'border-primary bg-primary/5'
                              : 'hover:border-primary/50'
                          }`}
                          onClick={() => handlePropertySelect(property.id)}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="flex items-center gap-2">
                                <Home className="h-4 w-4 text-muted-foreground" />
                                <span className="font-medium">{property.unitNumber}</span>
                                <Badge variant="outline">{property.configuration}</Badge>
                              </div>
                              <div className="text-sm text-muted-foreground mt-1">
                                {property.project.name} {property.tower && `- ${property.tower.name}`}
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-medium">{formatCurrency(property.totalAmount)}</p>
                              <p className="text-xs text-muted-foreground">
                                {property.area} sq.ft | Floor {property.floorNumber}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            {property.facing && <span>Facing: {property.facing}</span>}
                            {property.bedrooms && <span>{property.bedrooms} Beds</span>}
                            {property.bathrooms && <span>{property.bathrooms} Baths</span>}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* Step 3: Pricing */}
          {currentStep === 3 && selectedProperty && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5" />
                  Step 3: Pricing Details
                </CardTitle>
                <CardDescription>Adjust pricing and calculate totals</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setCurrentStep(2)}>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Back
                  </Button>
                </div>

                {/* Selected Property Summary */}
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Selected Property:</strong> {selectedProperty.unitNumber} - {selectedProperty.configuration} ({selectedProperty.area} sq.ft) at {selectedProperty.project.name}
                  </AlertDescription>
                </Alert>

                {/* Base Price */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Base Price</Label>
                    <div className="relative">
                      <IndianRupee className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="number"
                        value={formData.baseAmount}
                        onChange={(e) => setFormData(prev => ({ ...prev, baseAmount: parseFloat(e.target.value) || 0 }))}
                        className="pl-10"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Rate: {formatCurrency(formData.baseAmount / selectedProperty.area)}/sq.ft
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label>PLC Charges</Label>
                    <div className="relative">
                      <IndianRupee className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="number"
                        value={formData.plcAmount}
                        onChange={(e) => setFormData(prev => ({ ...prev, plcAmount: parseFloat(e.target.value) || 0 }))}
                        className="pl-10"
                      />
                    </div>
                  </div>
                </div>

                {/* Other Charges */}
                <div className="space-y-2">
                  <Label>Other Charges</Label>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2 relative">
                      <IndianRupee className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="number"
                        value={formData.otherCharges}
                        onChange={(e) => setFormData(prev => ({ ...prev, otherCharges: parseFloat(e.target.value) || 0 }))}
                        className="pl-10"
                        placeholder="0"
                      />
                    </div>
                    <Input
                      value={formData.otherChargesDescription}
                      onChange={(e) => setFormData(prev => ({ ...prev, otherChargesDescription: e.target.value }))}
                      placeholder="Description"
                    />
                  </div>
                </div>

                {/* Discount */}
                <div className="space-y-2">
                  <Label>Discount Amount</Label>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-1 relative">
                      <IndianRupee className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="number"
                        value={formData.discountAmount}
                        onChange={(e) => setFormData(prev => ({ ...prev, discountAmount: parseFloat(e.target.value) || 0 }))}
                        className="pl-10"
                        placeholder="0"
                      />
                    </div>
                    <Input
                      className="col-span-2"
                      value={formData.discountReason}
                      onChange={(e) => setFormData(prev => ({ ...prev, discountReason: e.target.value }))}
                      placeholder="Discount reason (required if discount applied)"
                    />
                  </div>
                </div>

                {/* GST */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Percent className="h-4 w-4" />
                    GST Percentage (Under Construction)
                  </Label>
                  <Select
                    value={formData.gstPercentage.toString()}
                    onValueChange={(v) => setFormData(prev => ({ ...prev, gstPercentage: parseFloat(v) }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5% - Under Construction</SelectItem>
                      <SelectItem value="1">1% - Affordable Housing</SelectItem>
                      <SelectItem value="0">0% - Ready to Move</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                {/* Price Summary */}
                <div className="space-y-2">
                  <h4 className="font-medium">Price Summary</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span>Base Price</span>
                      <span>{formatCurrency(formData.baseAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>PLC Charges</span>
                      <span>{formatCurrency(formData.plcAmount)}</span>
                    </div>
                    {formData.otherCharges > 0 && (
                      <div className="flex justify-between">
                        <span>Other Charges</span>
                        <span>{formatCurrency(formData.otherCharges)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-medium">
                      <span>Subtotal</span>
                      <span>{formatCurrency(subtotal)}</span>
                    </div>
                    {formData.discountAmount > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>Discount</span>
                        <span>- {formatCurrency(formData.discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Taxable Amount</span>
                      <span>{formatCurrency(taxableAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>GST @ {formData.gstPercentage}%</span>
                      <span>{formatCurrency(gstAmount)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total Amount</span>
                      <span>{formatCurrency(totalAmount)}</span>
                    </div>
                  </div>
                </div>

                <Button className="w-full" onClick={() => setCurrentStep(4)}>
                  Continue to Payment Plan
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step 4: Payment Plan */}
          {currentStep === 4 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Step 4: Payment Plan
                </CardTitle>
                <CardDescription>Select or customize payment schedule</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setCurrentStep(3)}>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Back
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label>Payment Plan Type</Label>
                  <Select
                    value={formData.paymentPlanType}
                    onValueChange={(v) => setFormData(prev => ({ ...prev, paymentPlanType: v as QuotationFormData['paymentPlanType'] }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FULL">Full Payment</SelectItem>
                      <SelectItem value="CLP">Construction Linked Plan (CLP)</SelectItem>
                      <SelectItem value="PLP">Possession Linked Plan (PLP)</SelectItem>
                      <SelectItem value="TLP">Time Linked Plan (TLP)</SelectItem>
                      <SelectItem value="CUSTOM">Custom Plan</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Payment Milestones */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Payment Schedule</h4>
                    {formData.paymentPlanType === 'CUSTOM' && (
                      <Button variant="outline" size="sm" onClick={handleAddCustomMilestone}>
                        <Plus className="h-4 w-4 mr-1" />
                        Add Milestone
                      </Button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {paymentMilestones.map((milestone, idx) => (
                      <div key={milestone.id} className="p-3 border rounded-lg">
                        {formData.paymentPlanType === 'CUSTOM' ? (
                          <div className="grid grid-cols-12 gap-2 items-center">
                            <Input
                              className="col-span-4"
                              value={milestone.name}
                              onChange={(e) => handleUpdateMilestone(idx, 'name', e.target.value)}
                              placeholder="Milestone name"
                            />
                            <div className="col-span-2 flex items-center gap-1">
                              <Input
                                type="number"
                                value={milestone.percentage}
                                onChange={(e) => handleUpdateMilestone(idx, 'percentage', parseFloat(e.target.value) || 0)}
                              />
                              <span className="text-sm">%</span>
                            </div>
                            <div className="col-span-3 text-sm font-medium">
                              {formatCurrency(milestone.amount)}
                            </div>
                            <div className="col-span-2">
                              <Input
                                value={milestone.description || ''}
                                onChange={(e) => handleUpdateMilestone(idx, 'description', e.target.value)}
                                placeholder="Description"
                              />
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemoveMilestone(idx)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium">{milestone.name}</p>
                              <p className="text-xs text-muted-foreground">{milestone.description}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-medium">{formatCurrency(milestone.amount)}</p>
                              <Badge variant="outline">{milestone.percentage}%</Badge>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Total Percentage Validation */}
                  {formData.paymentPlanType === 'CUSTOM' && (
                    <div className="flex items-center justify-between text-sm">
                      <span>Total Percentage:</span>
                      <span className={paymentMilestones.reduce((s, m) => s + m.percentage, 0) === 100 ? 'text-green-600' : 'text-red-600'}>
                        {paymentMilestones.reduce((s, m) => s + m.percentage, 0)}%
                        {paymentMilestones.reduce((s, m) => s + m.percentage, 0) !== 100 && ' (Must equal 100%)'}
                      </span>
                    </div>
                  )}
                </div>

                <Button className="w-full" onClick={() => setCurrentStep(5)}>
                  Continue to Terms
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
                <CardDescription>Review and customize terms</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setCurrentStep(4)}>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Back
                  </Button>
                </div>

                {/* Validity */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Quotation Validity (Days)</Label>
                    <Input
                      type="number"
                      value={formData.validityDays}
                      onChange={(e) => setFormData(prev => ({ ...prev, validityDays: parseInt(e.target.value) || 15 }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Valid Until</Label>
                    <Input
                      disabled
                      value={formatDate(new Date(Date.now() + formData.validityDays * 24 * 60 * 60 * 1000))}
                    />
                  </div>
                </div>

                {/* Special Notes */}
                <div className="space-y-2">
                  <Label>Special Notes</Label>
                  <Textarea
                    value={formData.specialNotes}
                    onChange={(e) => setFormData(prev => ({ ...prev, specialNotes: e.target.value }))}
                    placeholder="Any special notes or conditions..."
                    rows={3}
                  />
                </div>

                {/* Terms */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Terms & Conditions</h4>
                  </div>
                  <ScrollArea className="h-64 border rounded-lg p-4">
                    <div className="space-y-3">
                      {formData.terms.map((term, idx) => (
                        <div key={idx} className="flex items-start gap-2 group">
                          <span className="text-sm text-muted-foreground">{idx + 1}.</span>
                          <div className="flex-1">
                            <Input
                              value={term}
                              onChange={(e) => {
                                const newTerms = [...formData.terms];
                                newTerms[idx] = e.target.value;
                                setFormData(prev => ({ ...prev, terms: newTerms }));
                              }}
                              className="border-none shadow-none p-0 h-auto text-sm"
                            />
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="opacity-0 group-hover:opacity-100 h-6 w-6"
                            onClick={() => handleRemoveTerm(idx)}
                          >
                            <Trash2 className="h-3 w-3 text-destructive" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>

                  {/* Add New Term */}
                  <div className="flex gap-2">
                    <Input
                      value={newTerm}
                      onChange={(e) => setNewTerm(e.target.value)}
                      placeholder="Add new term..."
                      onKeyDown={(e) => e.key === 'Enter' && handleAddTerm()}
                    />
                    <Button onClick={handleAddTerm}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setPreviewOpen(true)}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Preview
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={handleSaveQuotation}
                    disabled={saving}
                  >
                    {saving ? (
                      <>Saving...</>
                    ) : (
                      <>
                        <FileText className="h-4 w-4 mr-2" />
                        Save Quotation
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - Live Preview */}
        <div className="hidden lg:block">
          <Card className="h-full">
            <CardHeader className="border-b sticky top-0 bg-card z-10">
              <div className="flex items-center justify-between">
                <CardTitle>Quotation Preview</CardTitle>
                <Button variant="outline" size="sm" onClick={() => setPreviewOpen(true)}>
                  <Expand className="h-4 w-4 mr-1" />
                  Full Preview
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <ScrollArea className="h-[calc(100vh-300px)]">
                {/* Preview Content */}
                <div className="space-y-6">
                  {/* Header */}
                  <div className="text-center border-b pb-6">
                    <h1 className="text-2xl font-bold">QUOTATION</h1>
                    <p className="text-muted-foreground">Offer Letter for Property</p>
                  </div>

                  {/* Customer & Property Info */}
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <h4 className="font-medium text-muted-foreground">CUSTOMER DETAILS</h4>
                      {selectedLead ? (
                        <div className="text-sm space-y-1">
                          <p className="font-medium">{selectedLead.name}</p>
                          <p>{selectedLead.phone}</p>
                          {selectedLead.email && <p>{selectedLead.email}</p>}
                          {selectedLead.address && (
                            <p className="text-muted-foreground">
                              {selectedLead.address}, {selectedLead.city}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-muted-foreground text-sm">Select a lead</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <h4 className="font-medium text-muted-foreground">PROPERTY DETAILS</h4>
                      {selectedProperty ? (
                        <div className="text-sm space-y-1">
                          <p className="font-medium">{selectedProperty.unitNumber}</p>
                          <p>{selectedProperty.configuration} - {selectedProperty.area} sq.ft</p>
                          <p>{selectedProperty.project.name}</p>
                          {selectedProperty.tower && <p>Tower: {selectedProperty.tower.name}</p>}
                        </div>
                      ) : (
                        <p className="text-muted-foreground text-sm">Select a property</p>
                      )}
                    </div>
                  </div>

                  <Separator />

                  {/* Pricing Summary */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-muted-foreground">PRICING SUMMARY</h4>
                    <Table>
                      <TableBody>
                        <TableRow>
                          <TableCell>Base Price</TableCell>
                          <TableCell className="text-right">{formatCurrency(formData.baseAmount)}</TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>PLC Charges</TableCell>
                          <TableCell className="text-right">{formatCurrency(formData.plcAmount)}</TableCell>
                        </TableRow>
                        {formData.otherCharges > 0 && (
                          <TableRow>
                            <TableCell>Other Charges</TableCell>
                            <TableCell className="text-right">{formatCurrency(formData.otherCharges)}</TableCell>
                          </TableRow>
                        )}
                        {formData.discountAmount > 0 && (
                          <TableRow className="text-green-600">
                            <TableCell>Discount</TableCell>
                            <TableCell className="text-right">- {formatCurrency(formData.discountAmount)}</TableCell>
                          </TableRow>
                        )}
                        <TableRow>
                          <TableCell>GST @ {formData.gstPercentage}%</TableCell>
                          <TableCell className="text-right">{formatCurrency(gstAmount)}</TableCell>
                        </TableRow>
                        <TableRow className="font-bold text-lg">
                          <TableCell>Total Amount</TableCell>
                          <TableCell className="text-right">{formatCurrency(totalAmount)}</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>

                  <Separator />

                  {/* Payment Schedule */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-muted-foreground">
                      PAYMENT SCHEDULE ({formData.paymentPlanType})
                    </h4>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Milestone</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paymentMilestones.map((milestone) => (
                          <TableRow key={milestone.id}>
                            <TableCell>
                              <div>
                                <p>{milestone.name}</p>
                                {milestone.description && (
                                  <p className="text-xs text-muted-foreground">{milestone.description}</p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">{formatCurrency(milestone.amount)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  <Separator />

                  {/* Terms Preview */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-muted-foreground">TERMS & CONDITIONS</h4>
                    <ol className="text-sm space-y-1 list-decimal list-inside">
                      {formData.terms.slice(0, 5).map((term, idx) => (
                        <li key={idx} className="text-muted-foreground">{term}</li>
                      ))}
                      {formData.terms.length > 5 && (
                        <li className="text-muted-foreground">...and {formData.terms.length - 5} more</li>
                      )}
                    </ol>
                  </div>

                  {/* Validity */}
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-orange-500" />
                        <span className="font-medium">Valid Until</span>
                      </div>
                      <span className="font-medium">
                        {formatDate(new Date(Date.now() + formData.validityDays * 24 * 60 * 60 * 1000))}
                      </span>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Full Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle>Quotation Preview</DialogTitle>
            <DialogDescription>
              Review the complete quotation before generating
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[calc(90vh-200px)]">
            <div className="p-6 border rounded-lg">
              {/* Quotation Header */}
              <div className="text-center space-y-4 mb-8">
                <div className="flex items-center justify-center gap-4">
                  <Building2 className="h-12 w-12 text-primary" />
                  <div>
                    <h1 className="text-3xl font-bold">REAL ESTATE ERP</h1>
                    <p className="text-muted-foreground">Premium Properties</p>
                  </div>
                </div>
                <div className="pt-4 border-t">
                  <h2 className="text-2xl font-bold">QUOTATION / OFFER LETTER</h2>
                </div>
              </div>

              {/* Quotation Details */}
              <div className="grid grid-cols-2 gap-8 mb-8">
                <div>
                  <h4 className="font-semibold mb-3 border-b pb-2">QUOTATION TO:</h4>
                  {selectedLead && (
                    <div className="text-sm space-y-1">
                      <p className="font-medium text-lg">{selectedLead.name}</p>
                      <p>Phone: {selectedLead.phone}</p>
                      {selectedLead.email && <p>Email: {selectedLead.email}</p>}
                      {selectedLead.address && (
                        <p>Address: {selectedLead.address}, {selectedLead.city} {selectedLead.pincode}</p>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <h4 className="font-semibold mb-3 border-b pb-2">QUOTATION DETAILS:</h4>
                  <div className="text-sm space-y-1">
                    <p>Quotation No: QT-{Date.now().toString().slice(-8)}</p>
                    <p>Date: {formatDate(new Date())}</p>
                    <p>Valid Until: {formatDate(new Date(Date.now() + formData.validityDays * 24 * 60 * 60 * 1000))}</p>
                  </div>
                </div>
              </div>

              {/* Property Details */}
              {selectedProperty && (
                <div className="mb-8">
                  <h4 className="font-semibold mb-3 border-b pb-2">PROPERTY DETAILS:</h4>
                  <Table>
                    <TableBody>
                      <TableRow>
                        <TableCell className="font-medium">Unit Number</TableCell>
                        <TableCell>{selectedProperty.unitNumber}</TableCell>
                        <TableCell className="font-medium">Configuration</TableCell>
                        <TableCell>{selectedProperty.configuration}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">Project</TableCell>
                        <TableCell>{selectedProperty.project.name}</TableCell>
                        <TableCell className="font-medium">Tower</TableCell>
                        <TableCell>{selectedProperty.tower?.name || 'N/A'}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">Area</TableCell>
                        <TableCell>{selectedProperty.area} sq.ft</TableCell>
                        <TableCell className="font-medium">Floor</TableCell>
                        <TableCell>{selectedProperty.floorNumber}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">Facing</TableCell>
                        <TableCell>{selectedProperty.facing || 'N/A'}</TableCell>
                        <TableCell className="font-medium">Bedrooms/Bathrooms</TableCell>
                        <TableCell>{selectedProperty.bedrooms || 0} / {selectedProperty.bathrooms || 0}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              )}

              {/* Pricing Table */}
              <div className="mb-8">
                <h4 className="font-semibold mb-3 border-b pb-2">PRICING DETAILS:</h4>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted">
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Amount (INR)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell>Base Price ({selectedProperty?.area || 0} sq.ft)</TableCell>
                      <TableCell className="text-right">{formatCurrency(formData.baseAmount)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>PLC (Preferential Location Charges)</TableCell>
                      <TableCell className="text-right">{formatCurrency(formData.plcAmount)}</TableCell>
                    </TableRow>
                    {formData.otherCharges > 0 && (
                      <TableRow>
                        <TableCell>Other Charges {formData.otherChargesDescription && `(${formData.otherChargesDescription})`}</TableCell>
                        <TableCell className="text-right">{formatCurrency(formData.otherCharges)}</TableCell>
                      </TableRow>
                    )}
                    <TableRow className="font-medium">
                      <TableCell>Sub Total</TableCell>
                      <TableCell className="text-right">{formatCurrency(subtotal)}</TableCell>
                    </TableRow>
                    {formData.discountAmount > 0 && (
                      <TableRow className="text-green-600">
                        <TableCell>Discount {formData.discountReason && `(${formData.discountReason})`}</TableCell>
                        <TableCell className="text-right">(-) {formatCurrency(formData.discountAmount)}</TableCell>
                      </TableRow>
                    )}
                    <TableRow>
                      <TableCell>Taxable Amount</TableCell>
                      <TableCell className="text-right">{formatCurrency(taxableAmount)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>GST @ {formData.gstPercentage}%</TableCell>
                      <TableCell className="text-right">{formatCurrency(gstAmount)}</TableCell>
                    </TableRow>
                    <TableRow className="bg-primary text-primary-foreground font-bold text-lg">
                      <TableCell>TOTAL AMOUNT</TableCell>
                      <TableCell className="text-right">{formatCurrency(totalAmount)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>

              {/* Payment Schedule */}
              <div className="mb-8">
                <h4 className="font-semibold mb-3 border-b pb-2">
                  PAYMENT SCHEDULE ({formData.paymentPlanType}):
                </h4>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted">
                      <TableHead className="w-12">S.No</TableHead>
                      <TableHead>Milestone</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Percentage</TableHead>
                      <TableHead className="text-right">Amount (INR)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paymentMilestones.map((milestone, idx) => (
                      <TableRow key={milestone.id}>
                        <TableCell>{idx + 1}</TableCell>
                        <TableCell className="font-medium">{milestone.name}</TableCell>
                        <TableCell className="text-muted-foreground">{milestone.description || '-'}</TableCell>
                        <TableCell className="text-right">{milestone.percentage}%</TableCell>
                        <TableCell className="text-right">{formatCurrency(milestone.amount)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-bold">
                      <TableCell colSpan={3}>Total</TableCell>
                      <TableCell className="text-right">100%</TableCell>
                      <TableCell className="text-right">{formatCurrency(totalAmount)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>

              {/* Terms & Conditions */}
              <div className="mb-8">
                <h4 className="font-semibold mb-3 border-b pb-2">TERMS & CONDITIONS:</h4>
                <ol className="text-sm space-y-2 list-decimal list-inside">
                  {formData.terms.map((term, idx) => (
                    <li key={idx}>{term}</li>
                  ))}
                </ol>
              </div>

              {/* Special Notes */}
              {formData.specialNotes && (
                <div className="mb-8">
                  <h4 className="font-semibold mb-3 border-b pb-2">SPECIAL NOTES:</h4>
                  <p className="text-sm whitespace-pre-wrap">{formData.specialNotes}</p>
                </div>
              )}

              {/* Signature Section */}
              <div className="grid grid-cols-2 gap-8 mt-16">
                <div className="text-center">
                  <div className="border-t pt-2 inline-block px-8">
                    <p className="font-medium">Authorized Signatory</p>
                    <p className="text-sm text-muted-foreground">Real Estate ERP</p>
                  </div>
                </div>
                <div className="text-center">
                  <div className="border-t pt-2 inline-block px-8">
                    <p className="font-medium">Customer Acceptance</p>
                    <p className="text-sm text-muted-foreground">Date & Signature</p>
                  </div>
                </div>
              </div>
            </div>
          </ScrollArea>
          <DialogFooter className="flex gap-2 mt-4">
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>
              Close
            </Button>
            <Button variant="outline" onClick={handleDownload}>
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>
            <Button variant="outline" onClick={handleWhatsApp}>
              <MessageCircle className="h-4 w-4 mr-2" />
              WhatsApp
            </Button>
            <Button onClick={handleSaveQuotation} disabled={saving}>
              <Send className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save & Send'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Quotation History Dialog */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Quotation History</DialogTitle>
            <DialogDescription>
              {selectedLead ? `Previous quotations for ${selectedLead.name}` : 'Select a lead to view history'}
            </DialogDescription>
          </DialogHeader>
          {quotations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No previous quotations found
            </div>
          ) : (
            <ScrollArea className="h-96">
              <div className="space-y-4">
                {quotations.map((quotation) => (
                  <Card key={quotation.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="font-medium">{quotation.quotationNumber}</p>
                          <p className="text-sm text-muted-foreground">
                            Created: {formatDate(quotation.createdAt)}
                          </p>
                        </div>
                        <Badge className={`${STATUS_CONFIG[quotation.status].color} text-white`}>
                          {STATUS_CONFIG[quotation.status].label}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Property</p>
                          <p>{quotation.property?.unitNumber || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Total Amount</p>
                          <p className="font-medium">{formatCurrency(quotation.totalAmount)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-4">
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        {quotation.status === 'DRAFT' && (
                          <Button variant="outline" size="sm" onClick={() => handleSendEmail(quotation.id)}>
                            <Mail className="h-4 w-4 mr-1" />
                            Send Email
                          </Button>
                        )}
                        <Button variant="outline" size="sm">
                          <Copy className="h-4 w-4 mr-1" />
                          Duplicate
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setHistoryOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default QuotationGenerator;
