'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, MapPin, MoreVertical, Eye, Edit, Trash2,
  Building2, Home, Calendar, DollarSign, Filter
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// Types
interface Tower {
  id: string;
  name: string;
  code: string;
  totalUnits: number;
  status: string;
}

interface ConstructionPhase {
  id: string;
  name: string;
  progress: number;
  status: string;
}

interface Project {
  id: string;
  name: string;
  code: string;
  description?: string;
  type: string;
  status: string;
  reraNumber?: string;
  reraWebsite?: string;
  totalArea: number;
  totalUnits: number;
  totalFloors: number;
  startDate?: string;
  expectedCompletion?: string;
  location: string;
  city: string;
  state: string;
  pincode?: string;
  developerName: string;
  priceRangeMin: number;
  priceRangeMax: number;
  amenities?: string;
  createdAt: string;
  towers?: Tower[];
  constructions?: ConstructionPhase[];
  availableUnits?: number;
  bookedUnits?: number;
  soldUnits?: number;
  blockedUnits?: number;
  overallProgress?: number;
}

interface ProjectFormData {
  name: string;
  code: string;
  description: string;
  type: string;
  status: string;
  reraNumber: string;
  reraWebsite: string;
  totalArea: string;
  totalUnits: string;
  totalFloors: string;
  startDate: string;
  expectedCompletion: string;
  location: string;
  city: string;
  state: string;
  pincode: string;
  developerName: string;
  priceRangeMin: string;
  priceRangeMax: string;
  amenities: string[];
  // Legal & Compliance
  gstNumber: string;
  panNumber: string;
  cinNumber: string;
  // Location Details
  latitude: string;
  longitude: string;
  landmark: string;
  // Project Specifications
  specifications: string;
  totalLandArea: string;
  openSpace: string;
  parkingType: string;
  totalParking: string;
  // Pricing & Charges
  basePricePerSqFt: string;
  maintenanceCharges: string;
  maintenanceType: string;
  gstPercentage: string;
  stampDutyCharges: string;
  registrationCharges: string;
  // Timeline
  launchDate: string;
  possessionDate: string;
  gracePeriod: string;
  // Visibility Settings
  isVisible: boolean;
  isFeatured: boolean;
  allowPreLaunchBooking: boolean;
}

// Utility functions
const formatCurrency = (amount: number) => {
  if (!amount && amount !== 0) return '-';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatCurrencyCrores = (amount: number) => {
  if (!amount && amount !== 0) return '₹0 Cr';
  const crores = amount / 10000000;
  return `₹${crores.toFixed(2)} Cr`;
};

const formatDate = (date: string | Date | undefined) => {
  if (!date) return '-';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

// Status configuration
const STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  PLANNING: { label: 'Planning', color: 'text-gray-700', bgColor: 'bg-gray-100' },
  PRE_LAUNCH: { label: 'Pre-Launch', color: 'text-purple-700', bgColor: 'bg-purple-100' },
  LAUNCHED: { label: 'Launched', color: 'text-blue-700', bgColor: 'bg-blue-100' },
  UNDER_CONSTRUCTION: { label: 'In Progress', color: 'text-orange-700', bgColor: 'bg-orange-100' },
  READY_TO_MOVE: { label: 'Near Completion', color: 'text-teal-700', bgColor: 'bg-teal-100' },
  COMPLETED: { label: 'Completed', color: 'text-emerald-700', bgColor: 'bg-emerald-100' },
};

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Status' },
  { value: 'PLANNING', label: 'Planning' },
  { value: 'UNDER_CONSTRUCTION', label: 'In Progress' },
  { value: 'READY_TO_MOVE', label: 'Near Completion' },
  { value: 'COMPLETED', label: 'Completed' },
];

const PROJECT_TYPES = [
  'Residential',
  'Commercial',
  'Mixed-use',
  'Industrial',
  'Retail',
];

const AMENITIES_LIST = [
  'Swimming Pool', 'Gym', 'Club House', 'Children Play Area', 'Jogging Track',
  'Tennis Court', 'Badminton Court', 'Basketball Court', 'Yoga Deck', 'Spa',
  'Sauna', 'Library', 'Business Center', 'Multipurpose Hall', 'Indoor Games',
  'Amphitheater', 'Landscaped Gardens', '24/7 Security', 'CCTV Surveillance',
  'Intercom', 'Power Backup', 'Rainwater Harvesting', 'Sewage Treatment Plant',
  'Solar Panels', 'Car Parking', 'EV Charging', 'Rooftop Garden', 'Pet Park',
  'Cricket Pitch', 'Football Ground', 'Skating Rink', 'Senior Citizen Area',
];

const emptyFormData: ProjectFormData = {
  name: '',
  code: '',
  description: '',
  type: 'Residential',
  status: 'PLANNING',
  reraNumber: '',
  reraWebsite: '',
  totalArea: '',
  totalUnits: '',
  totalFloors: '',
  startDate: '',
  expectedCompletion: '',
  location: '',
  city: '',
  state: '',
  pincode: '',
  developerName: '',
  priceRangeMin: '',
  priceRangeMax: '',
  amenities: [],
  gstNumber: '',
  panNumber: '',
  cinNumber: '',
  latitude: '',
  longitude: '',
  landmark: '',
  specifications: '',
  totalLandArea: '',
  openSpace: '',
  parkingType: 'Open',
  totalParking: '',
  basePricePerSqFt: '',
  maintenanceCharges: '',
  maintenanceType: 'Monthly',
  gstPercentage: '5',
  stampDutyCharges: '',
  registrationCharges: '',
  launchDate: '',
  possessionDate: '',
  gracePeriod: '6',
  isVisible: true,
  isFeatured: false,
  allowPreLaunchBooking: false,
};

// Project Card Component
interface ProjectCardProps {
  project: Project;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function ProjectCard({ project, onView, onEdit, onDelete }: ProjectCardProps) {
  const statusConfig = STATUS_CONFIG[project.status] || STATUS_CONFIG.PLANNING;
  const totalUnits = project.totalUnits || 0;
  const soldUnits = project.soldUnits || 0;
  const bookedUnits = project.bookedUnits || 0;
  const availableUnits = project.availableUnits || 0;
  const blockedUnits = project.blockedUnits || 0;
  
  // Calculate total value (approximate)
  const totalValue = ((project.priceRangeMin + project.priceRangeMax) / 2) * totalUnits;
  
  // Progress bar segments
  const soldPercent = totalUnits > 0 ? (soldUnits / totalUnits) * 100 : 0;
  const bookedPercent = totalUnits > 0 ? (bookedUnits / totalUnits) * 100 : 0;
  const availablePercent = totalUnits > 0 ? (availableUnits / totalUnits) * 100 : 0;
  
  return (
    <Card className="group overflow-hidden hover:shadow-lg transition-all duration-200 hover:-translate-y-1">
      {/* Section 1: Header with gradient overlay */}
      <div className="relative h-40 bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-20">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id={`grid-${project.id}`} width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#grid-${project.id})`} />
          </svg>
        </div>
        
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        
        {/* Content */}
        <div className="absolute inset-0 p-4 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold text-white truncate">{project.name}</h3>
              <div className="flex items-center gap-1 text-white/80 text-sm mt-1">
                <MapPin className="h-3.5 w-3.5" />
                <span className="truncate">{project.location}, {project.city}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Status Badge */}
              <Badge className={`${statusConfig.bgColor} ${statusConfig.color} border-0`}>
                {statusConfig.label}
              </Badge>
              
              {/* Three-dot Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-white hover:bg-white/20">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={onView}>
                    <Eye className="h-4 w-4 mr-2" />
                    View
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onEdit}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onDelete} className="text-red-600">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          
          {/* Project Code */}
          <div className="self-start">
            <Badge variant="outline" className="text-white/80 border-white/30 text-xs">
              {project.code}
            </Badge>
          </div>
        </div>
      </div>
      
      <CardContent className="p-4 space-y-4">
        {/* Section 2: Stats (2x2 grid) */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <div className="p-1.5 rounded-md bg-blue-100 dark:bg-blue-900/30">
              <Building2 className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Towers</p>
              <p className="text-sm font-semibold">{project.towers?.length || 0}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <div className="p-1.5 rounded-md bg-green-100 dark:bg-green-900/30">
              <Home className="h-4 w-4 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Units</p>
              <p className="text-sm font-semibold">{totalUnits}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <div className="p-1.5 rounded-md bg-orange-100 dark:bg-orange-900/30">
              <Calendar className="h-4 w-4 text-orange-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Completion</p>
              <p className="text-sm font-semibold">{formatDate(project.expectedCompletion)}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <div className="p-1.5 rounded-md bg-blue-100 dark:bg-blue-900/30">
              <DollarSign className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Value</p>
              <p className="text-sm font-semibold text-blue-600">{formatCurrencyCrores(totalValue)}</p>
            </div>
          </div>
        </div>
        
        {/* Section 3: Unit Distribution */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Unit Distribution</p>
          
          {/* Progress Bar with Segments */}
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
            {soldPercent > 0 && (
              <div 
                className="bg-purple-500 transition-all duration-300" 
                style={{ width: `${soldPercent}%` }} 
              />
            )}
            {bookedPercent > 0 && (
              <div 
                className="bg-blue-500 transition-all duration-300" 
                style={{ width: `${bookedPercent}%` }} 
              />
            )}
            {availablePercent > 0 && (
              <div 
                className="bg-green-500 transition-all duration-300" 
                style={{ width: `${availablePercent}%` }} 
              />
            )}
          </div>
          
          {/* Legend */}
          <div className="flex flex-wrap gap-3 text-xs">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-purple-500" />
              <span className="text-muted-foreground">Sold: {soldUnits}</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-blue-500" />
              <span className="text-muted-foreground">Booked: {bookedUnits}</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-muted-foreground">Available: {availableUnits}</span>
            </div>
          </div>
        </div>
        
        {/* Section 4: Action Buttons */}
        <div className="flex gap-2 pt-2 border-t">
          <Button variant="outline" size="sm" className="flex-1" onClick={onView}>
            <Eye className="h-4 w-4 mr-1 text-blue-500" />
            View
          </Button>
          <Button variant="outline" size="sm" className="flex-1" onClick={onEdit}>
            <Edit className="h-4 w-4 mr-1 text-gray-500" />
            Edit
          </Button>
          <Button variant="outline" size="sm" className="flex-1 hover:bg-red-50 hover:border-red-200" onClick={onDelete}>
            <Trash2 className="h-4 w-4 mr-1 text-red-500" />
            Delete
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Add/Edit Project Form Modal
interface ProjectFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: ProjectFormData) => void;
  initialData?: Project | null;
  loading: boolean;
}

function ProjectFormModal({ open, onOpenChange, onSubmit, initialData, loading }: ProjectFormModalProps) {
  // Compute initial form data based on initialData
  const getInitialFormData = useCallback((data: Project | null): ProjectFormData => {
    if (!data) return emptyFormData;
    return {
      name: data.name || '',
      code: data.code || '',
      description: data.description || '',
      type: data.type || 'Residential',
      status: data.status || 'PLANNING',
      reraNumber: data.reraNumber || '',
      reraWebsite: data.reraWebsite || '',
      totalArea: data.totalArea?.toString() || '',
      totalUnits: data.totalUnits?.toString() || '',
      totalFloors: data.totalFloors?.toString() || '',
      startDate: data.startDate ? new Date(data.startDate).toISOString().split('T')[0] : '',
      expectedCompletion: data.expectedCompletion ? new Date(data.expectedCompletion).toISOString().split('T')[0] : '',
      location: data.location || '',
      city: data.city || '',
      state: data.state || '',
      pincode: data.pincode || '',
      developerName: data.developerName || '',
      priceRangeMin: data.priceRangeMin?.toString() || '',
      priceRangeMax: data.priceRangeMax?.toString() || '',
      amenities: data.amenities ? JSON.parse(data.amenities) : [],
      gstNumber: '',
      panNumber: '',
      cinNumber: '',
      latitude: '',
      longitude: '',
      landmark: '',
      specifications: '',
      totalLandArea: '',
      openSpace: '',
      parkingType: 'Open',
      totalParking: '',
      basePricePerSqFt: '',
      maintenanceCharges: '',
      maintenanceType: 'Monthly',
      gstPercentage: '5',
      stampDutyCharges: '',
      registrationCharges: '',
      launchDate: '',
      possessionDate: data.expectedCompletion ? new Date(data.expectedCompletion).toISOString().split('T')[0] : '',
      gracePeriod: '6',
      isVisible: true,
      isFeatured: false,
      allowPreLaunchBooking: false,
    };
  }, []);
  
  const [formData, setFormData] = useState<ProjectFormData>(() => getInitialFormData(initialData || null));
  const [activeTab, setActiveTab] = useState('basic');
  const [prevOpen, setPrevOpen] = useState(open);
  const [prevInitialData, setPrevInitialData] = useState(initialData);
  
  // Reset form when modal opens/closes or initialData changes
  if (open !== prevOpen || initialData !== prevInitialData) {
    if (open && initialData) {
      setFormData(getInitialFormData(initialData));
    } else if (!open) {
      setFormData(emptyFormData);
      setActiveTab('basic');
    }
    setPrevOpen(open);
    setPrevInitialData(initialData);
  }
  
  const handleAmenityToggle = (amenity: string) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter(a => a !== amenity)
        : [...prev.amenities, amenity]
    }));
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] p-0">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle>{initialData ? 'Edit Project' : 'Add New Project'}</DialogTitle>
          <DialogDescription>
            {initialData ? 'Update project details' : 'Fill in the details to create a new project'}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit}>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="px-6 pt-4">
              <TabsList className="w-full h-auto flex-wrap gap-1 bg-transparent p-0">
                <TabsTrigger value="basic" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Basic Info</TabsTrigger>
                <TabsTrigger value="legal" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Legal</TabsTrigger>
                <TabsTrigger value="location" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Location</TabsTrigger>
                <TabsTrigger value="specs" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Specifications</TabsTrigger>
                <TabsTrigger value="pricing" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Pricing</TabsTrigger>
                <TabsTrigger value="timeline" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Timeline</TabsTrigger>
                <TabsTrigger value="visibility" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Visibility</TabsTrigger>
                <TabsTrigger value="amenities" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Amenities</TabsTrigger>
              </TabsList>
            </div>
            
            <ScrollArea className="h-[50vh] px-6 py-4">
              {/* Basic Information */}
              <TabsContent value="basic" className="space-y-4 mt-0">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Project Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Enter project name"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="code">Project Code *</Label>
                    <Input
                      id="code"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      placeholder="e.g., PRJ001"
                      required
                      disabled={!!initialData}
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Enter project description"
                    rows={3}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="type">Project Type *</Label>
                    <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {PROJECT_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>{type}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="status">Status *</Label>
                    <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                          <SelectItem key={key} value={key}>{config.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="developerName">Developer Name *</Label>
                  <Input
                    id="developerName"
                    value={formData.developerName}
                    onChange={(e) => setFormData({ ...formData, developerName: e.target.value })}
                    placeholder="Enter developer/builder name"
                    required
                  />
                </div>
                
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="totalArea">Total Area (sq.ft)</Label>
                    <Input
                      id="totalArea"
                      type="number"
                      value={formData.totalArea}
                      onChange={(e) => setFormData({ ...formData, totalArea: e.target.value })}
                      placeholder="Total area"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="totalUnits">Total Units</Label>
                    <Input
                      id="totalUnits"
                      type="number"
                      value={formData.totalUnits}
                      onChange={(e) => setFormData({ ...formData, totalUnits: e.target.value })}
                      placeholder="Total units"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="totalFloors">Total Floors</Label>
                    <Input
                      id="totalFloors"
                      type="number"
                      value={formData.totalFloors}
                      onChange={(e) => setFormData({ ...formData, totalFloors: e.target.value })}
                      placeholder="Total floors"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="priceRangeMin">Min Price</Label>
                    <Input
                      id="priceRangeMin"
                      type="number"
                      value={formData.priceRangeMin}
                      onChange={(e) => setFormData({ ...formData, priceRangeMin: e.target.value })}
                      placeholder="Minimum price"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="priceRangeMax">Max Price</Label>
                    <Input
                      id="priceRangeMax"
                      type="number"
                      value={formData.priceRangeMax}
                      onChange={(e) => setFormData({ ...formData, priceRangeMax: e.target.value })}
                      placeholder="Maximum price"
                    />
                  </div>
                </div>
              </TabsContent>
              
              {/* Legal & Compliance */}
              <TabsContent value="legal" className="space-y-4 mt-0">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="reraNumber">RERA Number</Label>
                    <Input
                      id="reraNumber"
                      value={formData.reraNumber}
                      onChange={(e) => setFormData({ ...formData, reraNumber: e.target.value })}
                      placeholder="Enter RERA registration number"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reraWebsite">RERA Website</Label>
                    <Input
                      id="reraWebsite"
                      type="url"
                      value={formData.reraWebsite}
                      onChange={(e) => setFormData({ ...formData, reraWebsite: e.target.value })}
                      placeholder="https://rera.example.com"
                    />
                  </div>
                </div>
                
                <Separator className="my-4" />
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="gstNumber">GST Number</Label>
                    <Input
                      id="gstNumber"
                      value={formData.gstNumber}
                      onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                      placeholder="Enter GST number"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="panNumber">PAN Number</Label>
                    <Input
                      id="panNumber"
                      value={formData.panNumber}
                      onChange={(e) => setFormData({ ...formData, panNumber: e.target.value })}
                      placeholder="Enter PAN number"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="cinNumber">CIN Number</Label>
                  <Input
                    id="cinNumber"
                    value={formData.cinNumber}
                    onChange={(e) => setFormData({ ...formData, cinNumber: e.target.value })}
                    placeholder="Enter CIN number (for companies)"
                  />
                </div>
              </TabsContent>
              
              {/* Location Details */}
              <TabsContent value="location" className="space-y-4 mt-0">
                <div className="space-y-2">
                  <Label htmlFor="location">Location/Address *</Label>
                  <Textarea
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="Enter complete address"
                    rows={2}
                    required
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="Enter city"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="state">State *</Label>
                    <Input
                      id="state"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      placeholder="Enter state"
                      required
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="pincode">Pincode</Label>
                    <Input
                      id="pincode"
                      value={formData.pincode}
                      onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                      placeholder="Enter pincode"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="landmark">Landmark</Label>
                    <Input
                      id="landmark"
                      value={formData.landmark}
                      onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
                      placeholder="Nearby landmark"
                    />
                  </div>
                </div>
                
                <Separator className="my-4" />
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="latitude">Latitude</Label>
                    <Input
                      id="latitude"
                      type="number"
                      step="any"
                      value={formData.latitude}
                      onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                      placeholder="e.g., 28.6139"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="longitude">Longitude</Label>
                    <Input
                      id="longitude"
                      type="number"
                      step="any"
                      value={formData.longitude}
                      onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                      placeholder="e.g., 77.2090"
                    />
                  </div>
                </div>
              </TabsContent>
              
              {/* Project Specifications */}
              <TabsContent value="specs" className="space-y-4 mt-0">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="totalLandArea">Total Land Area (sq.ft)</Label>
                    <Input
                      id="totalLandArea"
                      type="number"
                      value={formData.totalLandArea}
                      onChange={(e) => setFormData({ ...formData, totalLandArea: e.target.value })}
                      placeholder="Total land area"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="openSpace">Open Space (%)</Label>
                    <Input
                      id="openSpace"
                      type="number"
                      value={formData.openSpace}
                      onChange={(e) => setFormData({ ...formData, openSpace: e.target.value })}
                      placeholder="% of open space"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="parkingType">Parking Type</Label>
                    <Select value={formData.parkingType} onValueChange={(v) => setFormData({ ...formData, parkingType: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select parking type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Open">Open</SelectItem>
                        <SelectItem value="Covered">Covered</SelectItem>
                        <SelectItem value="Basement">Basement</SelectItem>
                        <SelectItem value="Multi-level">Multi-level</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="totalParking">Total Parking Slots</Label>
                    <Input
                      id="totalParking"
                      type="number"
                      value={formData.totalParking}
                      onChange={(e) => setFormData({ ...formData, totalParking: e.target.value })}
                      placeholder="Number of parking slots"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="specifications">Additional Specifications</Label>
                  <Textarea
                    id="specifications"
                    value={formData.specifications}
                    onChange={(e) => setFormData({ ...formData, specifications: e.target.value })}
                    placeholder="Enter any additional specifications..."
                    rows={4}
                  />
                </div>
              </TabsContent>
              
              {/* Pricing & Charges */}
              <TabsContent value="pricing" className="space-y-4 mt-0">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="basePricePerSqFt">Base Price/sq.ft</Label>
                    <Input
                      id="basePricePerSqFt"
                      type="number"
                      value={formData.basePricePerSqFt}
                      onChange={(e) => setFormData({ ...formData, basePricePerSqFt: e.target.value })}
                      placeholder="Price per sq.ft"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="gstPercentage">GST (%)</Label>
                    <Input
                      id="gstPercentage"
                      type="number"
                      value={formData.gstPercentage}
                      onChange={(e) => setFormData({ ...formData, gstPercentage: e.target.value })}
                      placeholder="GST percentage"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="maintenanceCharges">Maintenance Charges</Label>
                    <Input
                      id="maintenanceCharges"
                      type="number"
                      value={formData.maintenanceCharges}
                      onChange={(e) => setFormData({ ...formData, maintenanceCharges: e.target.value })}
                      placeholder="Maintenance amount"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="maintenanceType">Maintenance Type</Label>
                    <Select value={formData.maintenanceType} onValueChange={(v) => setFormData({ ...formData, maintenanceType: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Monthly">Monthly</SelectItem>
                        <SelectItem value="Quarterly">Quarterly</SelectItem>
                        <SelectItem value="Yearly">Yearly</SelectItem>
                        <SelectItem value="One-time">One-time</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <Separator className="my-4" />
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="stampDutyCharges">Stamp Duty Charges</Label>
                    <Input
                      id="stampDutyCharges"
                      type="number"
                      value={formData.stampDutyCharges}
                      onChange={(e) => setFormData({ ...formData, stampDutyCharges: e.target.value })}
                      placeholder="Stamp duty amount"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="registrationCharges">Registration Charges</Label>
                    <Input
                      id="registrationCharges"
                      type="number"
                      value={formData.registrationCharges}
                      onChange={(e) => setFormData({ ...formData, registrationCharges: e.target.value })}
                      placeholder="Registration amount"
                    />
                  </div>
                </div>
              </TabsContent>
              
              {/* Timeline */}
              <TabsContent value="timeline" className="space-y-4 mt-0">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="launchDate">Launch Date</Label>
                    <Input
                      id="launchDate"
                      type="date"
                      value={formData.launchDate}
                      onChange={(e) => setFormData({ ...formData, launchDate: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={formData.startDate}
                      onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="possessionDate">Possession Date</Label>
                    <Input
                      id="possessionDate"
                      type="date"
                      value={formData.possessionDate}
                      onChange={(e) => setFormData({ ...formData, possessionDate: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="expectedCompletion">Expected Completion</Label>
                    <Input
                      id="expectedCompletion"
                      type="date"
                      value={formData.expectedCompletion}
                      onChange={(e) => setFormData({ ...formData, expectedCompletion: e.target.value })}
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="gracePeriod">Grace Period (months)</Label>
                  <Input
                    id="gracePeriod"
                    type="number"
                    value={formData.gracePeriod}
                    onChange={(e) => setFormData({ ...formData, gracePeriod: e.target.value })}
                    placeholder="Grace period in months"
                  />
                </div>
              </TabsContent>
              
              {/* Visibility Settings */}
              <TabsContent value="visibility" className="space-y-4 mt-0">
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="isVisible"
                      checked={formData.isVisible}
                      onCheckedChange={(checked) => setFormData({ ...formData, isVisible: !!checked })}
                    />
                    <div className="grid gap-1.5 leading-none">
                      <Label htmlFor="isVisible" className="font-medium">Visible on Portal</Label>
                      <p className="text-xs text-muted-foreground">Make this project visible on customer portal</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="isFeatured"
                      checked={formData.isFeatured}
                      onCheckedChange={(checked) => setFormData({ ...formData, isFeatured: !!checked })}
                    />
                    <div className="grid gap-1.5 leading-none">
                      <Label htmlFor="isFeatured" className="font-medium">Featured Project</Label>
                      <p className="text-xs text-muted-foreground">Display as a featured project on homepage</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="allowPreLaunchBooking"
                      checked={formData.allowPreLaunchBooking}
                      onCheckedChange={(checked) => setFormData({ ...formData, allowPreLaunchBooking: !!checked })}
                    />
                    <div className="grid gap-1.5 leading-none">
                      <Label htmlFor="allowPreLaunchBooking" className="font-medium">Allow Pre-Launch Booking</Label>
                      <p className="text-xs text-muted-foreground">Allow bookings before official launch</p>
                    </div>
                  </div>
                </div>
              </TabsContent>
              
              {/* Amenities */}
              <TabsContent value="amenities" className="mt-0">
                <div className="space-y-2">
                  <Label>Select Amenities</Label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {AMENITIES_LIST.map((amenity) => (
                      <label
                        key={amenity}
                        className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                          formData.amenities.includes(amenity)
                            ? 'bg-primary/10 border-primary'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        <Checkbox
                          checked={formData.amenities.includes(amenity)}
                          onCheckedChange={() => handleAmenityToggle(amenity)}
                        />
                        <span className="text-sm">{amenity}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </TabsContent>
            </ScrollArea>
          </Tabs>
          
          <DialogFooter className="p-6 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : initialData ? 'Update Project' : 'Create Project'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Delete Confirmation Modal
interface DeleteConfirmationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  projectName: string;
  loading: boolean;
}

function DeleteConfirmationModal({ open, onOpenChange, onConfirm, projectName, loading }: DeleteConfirmationModalProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Project</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete <strong>&quot;{projectName}&quot;</strong>? This action cannot be undone.
            All towers, properties, and associated data will be permanently removed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={loading}
            className="bg-red-600 hover:bg-red-700"
          >
            {loading ? 'Deleting...' : 'Delete Project'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// Main ProjectsPage Component
export function ProjectsPage() {
  // State
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  
  // Modal states
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  
  // Selected project for edit/delete
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  
  // Fetch projects
  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (statusFilter !== 'all') params.append('status', statusFilter);
      params.append('limit', '50');
      
      const response = await fetch(`/api/projects?${params.toString()}`);
      const data = await response.json();
      
      if (data.success) {
        setProjects(data.data);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter]);
  
  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);
  
  // Handle create project
  const handleCreate = async (formData: ProjectFormData) => {
    setFormLoading(true);
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setAddModalOpen(false);
        fetchProjects();
      } else {
        alert(data.error || 'Failed to create project');
      }
    } catch (error) {
      console.error('Error creating project:', error);
      alert('Failed to create project');
    } finally {
      setFormLoading(false);
    }
  };
  
  // Handle update project
  const handleUpdate = async (formData: ProjectFormData) => {
    if (!selectedProject) return;
    
    setFormLoading(true);
    try {
      const response = await fetch(`/api/projects/${selectedProject.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setEditModalOpen(false);
        setSelectedProject(null);
        fetchProjects();
      } else {
        alert(data.error || 'Failed to update project');
      }
    } catch (error) {
      console.error('Error updating project:', error);
      alert('Failed to update project');
    } finally {
      setFormLoading(false);
    }
  };
  
  // Handle delete project
  const handleDelete = async () => {
    if (!selectedProject) return;
    
    setFormLoading(true);
    try {
      const response = await fetch(`/api/projects/${selectedProject.id}`, {
        method: 'DELETE',
      });
      
      const data = await response.json();
      
      if (data.success) {
        setDeleteModalOpen(false);
        setSelectedProject(null);
        fetchProjects();
      } else {
        alert(data.error || 'Failed to delete project');
      }
    } catch (error) {
      console.error('Error deleting project:', error);
      alert('Failed to delete project');
    } finally {
      setFormLoading(false);
    }
  };
  
  // Open edit modal
  const openEditModal = (project: Project) => {
    setSelectedProject(project);
    setEditModalOpen(true);
  };
  
  // Open delete modal
  const openDeleteModal = (project: Project) => {
    setSelectedProject(project);
    setDeleteModalOpen(true);
  };
  
  // Filtered projects (client-side additional filtering)
  const filteredProjects = projects.filter(project => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      if (
        !project.name.toLowerCase().includes(query) &&
        !project.location.toLowerCase().includes(query) &&
        !project.city.toLowerCase().includes(query)
      ) {
        return false;
      }
    }
    if (statusFilter !== 'all' && project.status !== statusFilter) {
      return false;
    }
    return true;
  });
  
  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-muted-foreground">Manage all your real estate projects</p>
        </div>
        <Button onClick={() => setAddModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add New Project
        </Button>
      </div>
      
      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by project name or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      
      {/* Projects Grid */}
      {loading ? (
        <div className="grid gap-6" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))' }}>
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="overflow-hidden">
              <div className="h-40 bg-slate-200 dark:bg-slate-800 animate-pulse" />
              <CardContent className="p-4 space-y-4">
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse w-2/3" />
                <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Projects Found</h3>
            <p className="text-muted-foreground mb-4">
              {searchQuery || statusFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'Get started by creating your first project'}
            </p>
            <Button onClick={() => setAddModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add New Project
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))' }}>
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onView={() => {
                // Navigate to project detail - using window.location for simplicity
                window.location.href = `#project-${project.id}`;
              }}
              onEdit={() => openEditModal(project)}
              onDelete={() => openDeleteModal(project)}
            />
          ))}
        </div>
      )}
      
      {/* Add Project Modal */}
      <ProjectFormModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        onSubmit={handleCreate}
        loading={formLoading}
      />
      
      {/* Edit Project Modal */}
      <ProjectFormModal
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        onSubmit={handleUpdate}
        initialData={selectedProject}
        loading={formLoading}
      />
      
      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        onConfirm={handleDelete}
        projectName={selectedProject?.name || ''}
        loading={formLoading}
      />
    </div>
  );
}

export default ProjectsPage;
