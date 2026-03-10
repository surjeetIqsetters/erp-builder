'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Building2, MapPin, Calendar, Users, Home, TrendingUp, AlertCircle, CheckCircle,
  Clock, FileText, Layers, DollarSign, ChevronRight, ChevronDown, Plus, Edit,
  BarChart3, PieChart, ArrowUpRight, ArrowDownRight, FileBarChart, Eye,
  Ruler, Hash, Building, Phone, Mail, Target, Award, Timer, Briefcase,
  LayoutGrid, List, Download, ExternalLink, Share2, Printer, Settings
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

// Types
interface Tower {
  id: string;
  name: string;
  code: string;
  totalFloors: number;
  unitsPerFloor: number;
  totalUnits: number;
  status: string;
  startDate?: string;
  expectedCompletion?: string;
  _count?: { properties: number };
  properties?: Property[];
}

interface Property {
  id: string;
  unitNumber: string;
  configuration: string;
  type: string;
  status: string;
  area: number;
  floorNumber: number;
  currentPrice: number;
  basePrice: number;
  plcCharges?: number;
  bedrooms?: number;
  bathrooms?: number;
  facing?: string;
}

interface ConstructionPhase {
  id: string;
  name: string;
  description?: string;
  phaseNumber: number;
  progress: number;
  status: string;
  startDate?: string;
  endDate?: string;
  actualStartDate?: string;
  actualEndDate?: string;
}

interface ProjectStats {
  propertyStatusBreakdown: Array<{ status: string; _count: number }>;
  configurationBreakdown: Array<{ configuration: string; _count: number }>;
  typeBreakdown: Array<{ type: string; _count: number }>;
  bookingStats: { count: number; totalAmount: number };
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
  properties?: Property[];
  constructions?: ConstructionPhase[];
  leads?: Array<{
    id: string;
    name: string;
    phone: string;
    status: string;
    priority: string;
    createdAt: string;
  }>;
  _count?: {
    properties: number;
    leads: number;
  };
  overallProgress?: number;
  stats?: ProjectStats;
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

const formatNumber = (num: number) => {
  if (!num && num !== 0) return '-';
  return new Intl.NumberFormat('en-IN').format(num);
};

const formatDate = (date: string | Date | undefined) => {
  if (!date) return '-';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

const formatDateShort = (date: string | Date | undefined) => {
  if (!date) return '-';
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

// Status configuration
const STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  PLANNING: { label: 'Planning', color: 'text-gray-700', bgColor: 'bg-gray-100' },
  PRE_LAUNCH: { label: 'Pre-Launch', color: 'text-purple-700', bgColor: 'bg-purple-100' },
  LAUNCHED: { label: 'Launched', color: 'text-blue-700', bgColor: 'bg-blue-100' },
  UNDER_CONSTRUCTION: { label: 'Under Construction', color: 'text-orange-700', bgColor: 'bg-orange-100' },
  READY_TO_MOVE: { label: 'Ready to Move', color: 'text-green-700', bgColor: 'bg-green-100' },
  COMPLETED: { label: 'Completed', color: 'text-emerald-700', bgColor: 'bg-emerald-100' },
};

const PROPERTY_STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  AVAILABLE: { label: 'Available', color: 'text-green-700', bgColor: 'bg-green-100' },
  BLOCKED: { label: 'Blocked', color: 'text-yellow-700', bgColor: 'bg-yellow-100' },
  BOOKED: { label: 'Booked', color: 'text-orange-700', bgColor: 'bg-orange-100' },
  SOLD: { label: 'Sold', color: 'text-blue-700', bgColor: 'bg-blue-100' },
  RESERVED: { label: 'Reserved', color: 'text-purple-700', bgColor: 'bg-purple-100' },
};

const TOWER_STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  PLANNING: { label: 'Planning', color: 'text-gray-700', bgColor: 'bg-gray-100' },
  FOUNDATION: { label: 'Foundation', color: 'text-amber-700', bgColor: 'bg-amber-100' },
  STRUCTURE: { label: 'Structure', color: 'text-blue-700', bgColor: 'bg-blue-100' },
  FINISHING: { label: 'Finishing', color: 'text-purple-700', bgColor: 'bg-purple-100' },
  COMPLETED: { label: 'Completed', color: 'text-green-700', bgColor: 'bg-green-100' },
};

const CONSTRUCTION_STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  NOT_STARTED: { label: 'Not Started', color: 'text-gray-700', bgColor: 'bg-gray-100' },
  IN_PROGRESS: { label: 'In Progress', color: 'text-blue-700', bgColor: 'bg-blue-100' },
  COMPLETED: { label: 'Completed', color: 'text-green-700', bgColor: 'bg-green-100' },
  ON_HOLD: { label: 'On Hold', color: 'text-orange-700', bgColor: 'bg-orange-100' },
};

interface ProjectDetailPageProps {
  projectId: string;
  onNavigate?: (path: string) => void;
}

export function ProjectDetailPage({ projectId, onNavigate }: ProjectDetailPageProps) {
  const { toast } = useToast();
  
  // State
  const [project, setProject] = useState<Project | null>(null);
  const [towers, setTowers] = useState<Tower[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [expandedTowers, setExpandedTowers] = useState<Set<string>>(new Set());
  
  // Dialog states
  const [addTowerDialogOpen, setAddTowerDialogOpen] = useState(false);
  const [updateProgressDialogOpen, setUpdateProgressDialogOpen] = useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [towerFormData, setTowerFormData] = useState({
    name: '',
    code: '',
    totalFloors: '',
    unitsPerFloor: '',
    status: 'PLANNING',
  });
  const [formLoading, setFormLoading] = useState(false);

  // Fetch project data
  const fetchProjectData = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch project details
      const projectRes = await fetch(`/api/projects/${projectId}`);
      const projectData = await projectRes.json();
      
      if (projectData.success) {
        setProject(projectData.data);
      }

      // Fetch towers
      const towersRes = await fetch(`/api/v1/projects/${projectId}/towers`);
      const towersData = await towersRes.json();
      
      if (towersData.success) {
        setTowers(towersData.data);
      }

      // Fetch properties
      const propertiesRes = await fetch(`/api/properties?projectId=${projectId}&limit=100`);
      const propertiesData = await propertiesRes.json();
      
      if (propertiesData.success) {
        setProperties(propertiesData.data || []);
      }
    } catch (error) {
      console.error('Error fetching project data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load project data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [projectId, toast]);

  useEffect(() => {
    fetchProjectData();
  }, [fetchProjectData]);

  // Toggle tower expansion
  const toggleTower = (towerId: string) => {
    const newExpanded = new Set(expandedTowers);
    if (newExpanded.has(towerId)) {
      newExpanded.delete(towerId);
    } else {
      newExpanded.add(towerId);
    }
    setExpandedTowers(newExpanded);
  };

  // Handle add tower
  const handleAddTower = async () => {
    if (!towerFormData.name || !towerFormData.code) {
      toast({
        title: 'Error',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    setFormLoading(true);
    try {
      const response = await fetch(`/api/v1/projects/${projectId}/towers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...towerFormData,
          totalFloors: parseInt(towerFormData.totalFloors) || 0,
          unitsPerFloor: parseInt(towerFormData.unitsPerFloor) || 0,
          totalUnits: (parseInt(towerFormData.totalFloors) || 0) * (parseInt(towerFormData.unitsPerFloor) || 0),
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        toast({
          title: 'Success',
          description: 'Tower added successfully',
        });
        setAddTowerDialogOpen(false);
        setTowerFormData({
          name: '',
          code: '',
          totalFloors: '',
          unitsPerFloor: '',
          status: 'PLANNING',
        });
        fetchProjectData();
      } else {
        throw new Error(data.error || 'Failed to add tower');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to add tower',
        variant: 'destructive',
      });
    } finally {
      setFormLoading(false);
    }
  };

  // Calculate stats
  const calculateStats = () => {
    const stats = {
      availableUnits: 0,
      bookedUnits: 0,
      soldUnits: 0,
      blockedUnits: 0,
      totalRevenue: 0,
      pendingInventory: 0,
    };

    properties.forEach((prop) => {
      switch (prop.status) {
        case 'AVAILABLE':
          stats.availableUnits++;
          stats.pendingInventory += prop.currentPrice;
          break;
        case 'BOOKED':
          stats.bookedUnits++;
          break;
        case 'SOLD':
          stats.soldUnits++;
          stats.totalRevenue += prop.currentPrice;
          break;
        case 'BLOCKED':
          stats.blockedUnits++;
          break;
      }
    });

    return stats;
  };

  // Get price by configuration
  const getPriceByConfig = () => {
    const configPrices: Record<string, { min: number; max: number; avg: number; count: number; available: number }> = {};
    
    properties.forEach((prop) => {
      const config = prop.configuration || 'Other';
      if (!configPrices[config]) {
        configPrices[config] = { min: Infinity, max: 0, avg: 0, count: 0, available: 0 };
      }
      configPrices[config].count++;
      if (prop.status === 'AVAILABLE') {
        configPrices[config].available++;
        configPrices[config].min = Math.min(configPrices[config].min, prop.currentPrice);
        configPrices[config].max = Math.max(configPrices[config].max, prop.currentPrice);
        configPrices[config].avg += prop.currentPrice;
      }
    });

    Object.keys(configPrices).forEach((config) => {
      if (configPrices[config].available > 0) {
        configPrices[config].avg = configPrices[config].avg / configPrices[config].available;
      }
    });

    return configPrices;
  };

  // Render loading state
  const renderLoading = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
      <Skeleton className="h-96" />
    </div>
  );

  // Render error state
  const renderError = () => (
    <Card className="border-red-200">
      <CardContent className="p-8 text-center">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-red-700 mb-2">Failed to Load Project</h3>
        <p className="text-muted-foreground mb-4">The project could not be found or loaded.</p>
        <Button onClick={fetchProjectData}>Retry</Button>
      </CardContent>
    </Card>
  );

  // Render overview tab
  const renderOverview = () => {
    if (!project) return null;
    
    const statusConfig = STATUS_CONFIG[project.status] || STATUS_CONFIG.PLANNING;
    const stats = calculateStats();

    return (
      <div className="space-y-6">
        {/* Project Header */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <CardTitle className="text-2xl flex items-center gap-3">
                  {project.name}
                  <Badge variant="outline" className="text-sm">{project.code}</Badge>
                </CardTitle>
                <CardDescription className="flex items-center gap-2 mt-2">
                  <MapPin className="h-4 w-4" />
                  {project.location}, {project.city}, {project.state} {project.pincode}
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge className={`${statusConfig.bgColor} ${statusConfig.color}`}>
                  {statusConfig.label}
                </Badge>
                <Badge variant="secondary">{project.type}</Badge>
                {project.reraNumber && (
                  <Badge variant="outline" className="text-xs">
                    RERA: {project.reraNumber}
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              <div className="text-center p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                <p className="text-2xl font-bold">{project.totalUnits}</p>
                <p className="text-xs text-muted-foreground">Total Units</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-green-50 dark:bg-green-950">
                <p className="text-2xl font-bold text-green-600">{stats.availableUnits}</p>
                <p className="text-xs text-muted-foreground">Available</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-orange-50 dark:bg-orange-950">
                <p className="text-2xl font-bold text-orange-600">{stats.bookedUnits}</p>
                <p className="text-xs text-muted-foreground">Booked</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-blue-50 dark:bg-blue-950">
                <p className="text-2xl font-bold text-blue-600">{stats.soldUnits}</p>
                <p className="text-xs text-muted-foreground">Sold</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                <p className="text-2xl font-bold">{towers.length}</p>
                <p className="text-xs text-muted-foreground">Towers</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                <p className="text-2xl font-bold">{project.totalFloors}</p>
                <p className="text-xs text-muted-foreground">Floors</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Progress Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Construction Progress */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Construction Progress
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">Overall Progress</span>
                  <span className="font-bold text-lg">{project.overallProgress || 0}%</span>
                </div>
                <Progress value={project.overallProgress || 0} className="h-4" />
              </div>
              
              {project.constructions && project.constructions.length > 0 && (
                <div className="space-y-3 pt-4">
                  <p className="text-sm font-medium text-muted-foreground">Phase Details</p>
                  {project.constructions.map((phase) => {
                    const phaseStatus = CONSTRUCTION_STATUS_CONFIG[phase.status] || CONSTRUCTION_STATUS_CONFIG.NOT_STARTED;
                    return (
                      <div key={phase.id} className="p-3 border rounded-lg">
                        <div className="flex justify-between items-center mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{phase.name}</span>
                            <Badge variant="outline" className={`text-xs ${phaseStatus.bgColor} ${phaseStatus.color}`}>
                              {phaseStatus.label}
                            </Badge>
                          </div>
                          <span className="text-sm font-medium">{phase.progress}%</span>
                        </div>
                        <Progress value={phase.progress} className="h-2" />
                        {phase.startDate && (
                          <p className="text-xs text-muted-foreground mt-2">
                            {formatDateShort(phase.startDate)} - {phase.endDate ? formatDateShort(phase.endDate) : 'Ongoing'}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Timeline & Milestones */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Key Milestones
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-gray-200" />
                <div className="space-y-6">
                  <div className="relative pl-8">
                    <div className="absolute left-0 w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center">
                      <FileText className="h-3 w-3 text-white" />
                    </div>
                    <div>
                      <p className="font-medium">Project Launch</p>
                      <p className="text-sm text-muted-foreground">{formatDate(project.startDate) || 'Not started'}</p>
                    </div>
                  </div>
                  
                  <div className="relative pl-8">
                    <div className={`absolute left-0 w-6 h-6 rounded-full ${(project.overallProgress || 0) >= 25 ? 'bg-green-500' : 'bg-gray-300'} flex items-center justify-center`}>
                      <Building2 className="h-3 w-3 text-white" />
                    </div>
                    <div>
                      <p className="font-medium">Foundation Complete</p>
                      <p className="text-sm text-muted-foreground">25% Progress</p>
                    </div>
                  </div>
                  
                  <div className="relative pl-8">
                    <div className={`absolute left-0 w-6 h-6 rounded-full ${(project.overallProgress || 0) >= 50 ? 'bg-green-500' : 'bg-gray-300'} flex items-center justify-center`}>
                      <Layers className="h-3 w-3 text-white" />
                    </div>
                    <div>
                      <p className="font-medium">Structure Complete</p>
                      <p className="text-sm text-muted-foreground">50% Progress</p>
                    </div>
                  </div>
                  
                  <div className="relative pl-8">
                    <div className={`absolute left-0 w-6 h-6 rounded-full ${(project.overallProgress || 0) >= 75 ? 'bg-green-500' : 'bg-gray-300'} flex items-center justify-center`}>
                      <Home className="h-3 w-3 text-white" />
                    </div>
                    <div>
                      <p className="font-medium">Finishing Stage</p>
                      <p className="text-sm text-muted-foreground">75% Progress</p>
                    </div>
                  </div>
                  
                  <div className="relative pl-8">
                    <div className={`absolute left-0 w-6 h-6 rounded-full ${(project.overallProgress || 0) >= 100 ? 'bg-green-500' : 'bg-gray-300'} flex items-center justify-center`}>
                      <CheckCircle className="h-3 w-3 text-white" />
                    </div>
                    <div>
                      <p className="font-medium">Project Completion</p>
                      <p className="text-sm text-muted-foreground">
                        Expected: {formatDate(project.expectedCompletion) || 'TBD'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Project Details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Project Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-3">
                <h4 className="font-semibold flex items-center gap-2 text-muted-foreground">
                  <Building2 className="h-4 w-4" />
                  Project Information
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Developer:</span>
                    <span className="font-medium">{project.developerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Area:</span>
                    <span className="font-medium">{formatNumber(project.totalArea)} sq.ft</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">RERA Number:</span>
                    <span className="font-medium">{project.reraNumber || '-'}</span>
                  </div>
                  {project.reraWebsite && (
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">RERA Website:</span>
                      <a href={project.reraWebsite} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                        View <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-semibold flex items-center gap-2 text-muted-foreground">
                  <DollarSign className="h-4 w-4" />
                  Price Range
                </h4>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-2xl font-bold">
                    {formatCurrency(project.priceRangeMin)}
                  </p>
                  <p className="text-muted-foreground">to</p>
                  <p className="text-2xl font-bold">
                    {formatCurrency(project.priceRangeMax)}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-semibold flex items-center gap-2 text-muted-foreground">
                  <Timer className="h-4 w-4" />
                  Timeline
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Start Date:</span>
                    <span className="font-medium">{formatDate(project.startDate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Expected Completion:</span>
                    <span className="font-medium">{formatDate(project.expectedCompletion)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Created:</span>
                    <span className="font-medium">{formatDate(project.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>

            {project.description && (
              <>
                <Separator className="my-4" />
                <div>
                  <h4 className="font-semibold mb-2">Description</h4>
                  <p className="text-sm text-muted-foreground">{project.description}</p>
                </div>
              </>
            )}

            {project.amenities && (
              <>
                <Separator className="my-4" />
                <div>
                  <h4 className="font-semibold mb-3">Amenities</h4>
                  <div className="flex flex-wrap gap-2">
                    {JSON.parse(project.amenities).map((amenity: string) => (
                      <Badge key={amenity} variant="secondary">{amenity}</Badge>
                    ))}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    );
  };

  // Render towers tab
  const renderTowers = () => {
    if (!project) return null;

    return (
      <div className="space-y-6">
        {/* Tower Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-100">
                  <Building className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{towers.length}</p>
                  <p className="text-xs text-muted-foreground">Total Towers</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-100">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{towers.filter(t => t.status === 'COMPLETED').length}</p>
                  <p className="text-xs text-muted-foreground">Completed</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-orange-100">
                  <Clock className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{towers.filter(t => ['FOUNDATION', 'STRUCTURE', 'FINISHING'].includes(t.status)).length}</p>
                  <p className="text-xs text-muted-foreground">Under Construction</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gray-100">
                  <Layers className="h-5 w-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{towers.reduce((sum, t) => sum + t.totalUnits, 0)}</p>
                  <p className="text-xs text-muted-foreground">Total Units</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tower List */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Towers & Buildings</CardTitle>
              <Button onClick={() => setAddTowerDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Tower
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {towers.length === 0 ? (
              <div className="text-center py-8">
                <Building className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No towers added yet</p>
                <Button className="mt-4" onClick={() => setAddTowerDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Tower
                </Button>
              </div>
            ) : (
              <ScrollArea className="max-h-[500px]">
                <div className="space-y-3 pr-4">
                  {towers.map((tower) => {
                    const towerStatus = TOWER_STATUS_CONFIG[tower.status] || TOWER_STATUS_CONFIG.PLANNING;
                    const towerProperties = properties.filter(p => p.towerId === tower.id);
                    const availableInTower = towerProperties.filter(p => p.status === 'AVAILABLE').length;
                    const isExpanded = expandedTowers.has(tower.id);

                    return (
                      <Collapsible
                        key={tower.id}
                        open={isExpanded}
                        onOpenChange={() => toggleTower(tower.id)}
                      >
                        <Card className="overflow-hidden">
                          <CollapsibleTrigger asChild>
                            <CardHeader className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors py-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className="p-2 rounded-lg bg-primary/10">
                                    <Building className="h-5 w-5 text-primary" />
                                  </div>
                                  <div>
                                    <CardTitle className="text-lg">{tower.name}</CardTitle>
                                    <CardDescription className="flex items-center gap-3 mt-1">
                                      <span className="flex items-center gap-1">
                                        <Hash className="h-3 w-3" />
                                        {tower.code}
                                      </span>
                                      <span className="flex items-center gap-1">
                                        <Layers className="h-3 w-3" />
                                        {tower.totalFloors} Floors
                                      </span>
                                      <span className="flex items-center gap-1">
                                        <Home className="h-3 w-3" />
                                        {tower.totalUnits} Units
                                      </span>
                                    </CardDescription>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                  <Badge className={`${towerStatus.bgColor} ${towerStatus.color}`}>
                                    {towerStatus.label}
                                  </Badge>
                                  <div className="flex items-center gap-2 text-sm">
                                    <span className="text-green-600 font-medium">{availableInTower}</span>
                                    <span className="text-muted-foreground">available</span>
                                  </div>
                                  <ChevronDown className={`h-5 w-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                </div>
                              </div>
                            </CardHeader>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <CardContent className="pt-0 border-t">
                              <div className="py-4 space-y-4">
                                {/* Tower Stats */}
                                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                                  {Object.entries(PROPERTY_STATUS_CONFIG).map(([status, config]) => {
                                    const count = towerProperties.filter(p => p.status === status).length;
                                    return (
                                      <div key={status} className="text-center p-2 rounded-lg bg-gray-50 dark:bg-gray-800">
                                        <p className={`text-lg font-bold ${config.color}`}>{count}</p>
                                        <p className="text-xs text-muted-foreground">{config.label}</p>
                                      </div>
                                    );
                                  })}
                                  <div className="text-center p-2 rounded-lg bg-gray-50 dark:bg-gray-800">
                                    <p className="text-lg font-bold">{tower.totalUnits}</p>
                                    <p className="text-xs text-muted-foreground">Total</p>
                                  </div>
                                </div>

                                {/* Tower Details */}
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                  <div>
                                    <span className="text-muted-foreground">Units/Floor:</span>
                                    <span className="ml-2 font-medium">{tower.unitsPerFloor}</span>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Start Date:</span>
                                    <span className="ml-2 font-medium">{formatDate(tower.startDate)}</span>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Completion:</span>
                                    <span className="ml-2 font-medium">{formatDate(tower.expectedCompletion)}</span>
                                  </div>
                                </div>

                                {/* Quick Actions */}
                                <div className="flex gap-2 pt-2">
                                  <Button variant="outline" size="sm">
                                    <Eye className="h-4 w-4 mr-1" />
                                    View Units
                                  </Button>
                                  <Button variant="outline" size="sm">
                                    <Edit className="h-4 w-4 mr-1" />
                                    Edit Tower
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </CollapsibleContent>
                        </Card>
                      </Collapsible>
                    );
                  })}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    );
  };

  // Render units tab
  const renderUnits = () => {
    if (!project) return null;
    
    const configPrices = getPriceByConfig();
    const stats = calculateStats();

    return (
      <div className="space-y-6">
        {/* Unit Summary */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {Object.entries(PROPERTY_STATUS_CONFIG).map(([status, config]) => {
            const count = properties.filter(p => p.status === status).length;
            return (
              <Card key={status}>
                <CardContent className="p-4">
                  <div className="text-center">
                    <p className={`text-3xl font-bold ${config.color}`}>{count}</p>
                    <p className="text-sm text-muted-foreground">{config.label}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Availability Matrix */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LayoutGrid className="h-5 w-5" />
              Availability Matrix by Configuration
            </CardTitle>
            <CardDescription>Unit availability breakdown by property configuration</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">Configuration</th>
                    <th className="text-center py-3 px-4 font-medium">Total</th>
                    <th className="text-center py-3 px-4 font-medium">Available</th>
                    <th className="text-center py-3 px-4 font-medium">Booked</th>
                    <th className="text-center py-3 px-4 font-medium">Sold</th>
                    <th className="text-right py-3 px-4 font-medium">Price Range</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(configPrices).map(([config, data]) => {
                    const booked = properties.filter(p => p.configuration === config && p.status === 'BOOKED').length;
                    const sold = properties.filter(p => p.configuration === config && p.status === 'SOLD').length;
                    return (
                      <tr key={config} className="border-b hover:bg-gray-50 dark:hover:bg-gray-800">
                        <td className="py-3 px-4">
                          <Badge variant="outline">{config}</Badge>
                        </td>
                        <td className="text-center py-3 px-4 font-medium">{data.count}</td>
                        <td className="text-center py-3 px-4">
                          <span className="text-green-600 font-medium">{data.available}</span>
                        </td>
                        <td className="text-center py-3 px-4">
                          <span className="text-orange-600 font-medium">{booked}</span>
                        </td>
                        <td className="text-center py-3 px-4">
                          <span className="text-blue-600 font-medium">{sold}</span>
                        </td>
                        <td className="text-right py-3 px-4">
                          {data.available > 0 ? (
                            <div className="text-sm">
                              <div>{formatCurrency(data.min)}</div>
                              <div className="text-muted-foreground">to {formatCurrency(data.max)}</div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Type Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">By Property Type</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {project.stats?.typeBreakdown.map((item) => (
                  <div key={item.type} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                    <span className="font-medium">{item.type}</span>
                    <Badge variant="secondary">{item._count} units</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Inventory Value</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950 border border-green-200">
                  <p className="text-sm text-green-700">Available Inventory Value</p>
                  <p className="text-2xl font-bold text-green-700">{formatCurrency(stats.pendingInventory)}</p>
                </div>
                <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950 border border-blue-200">
                  <p className="text-sm text-blue-700">Sold Units Value</p>
                  <p className="text-2xl font-bold text-blue-700">{formatCurrency(stats.totalRevenue)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* View All Units Button */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">View All Properties</p>
                <p className="text-sm text-muted-foreground">Browse all {properties.length} properties in this project</p>
              </div>
              <Button onClick={() => onNavigate?.(`/properties?projectId=${projectId}`)}>
                View All Units
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  // Render pricing tab
  const renderPricing = () => {
    if (!project) return null;

    const avgPricePerSqFt = properties.length > 0
      ? properties.reduce((sum, p) => sum + (p.currentPrice / p.area), 0) / properties.length
      : 0;
    
    const plcSummary = properties.reduce((sum, p) => sum + (p.plcCharges || 0), 0);

    return (
      <div className="space-y-6">
        {/* Price Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Project Price Range
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{formatCurrency(project.priceRangeMin)}</p>
              <p className="text-muted-foreground">to {formatCurrency(project.priceRangeMax)}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Ruler className="h-4 w-4" />
                Average Price per sq.ft
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{formatCurrency(avgPricePerSqFt)}</p>
              <p className="text-muted-foreground">per sq.ft</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Total PLC Amount
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{formatCurrency(plcSummary)}</p>
              <p className="text-muted-foreground">across all units</p>
            </CardContent>
          </Card>
        </div>

        {/* Price by Configuration */}
        <Card>
          <CardHeader>
            <CardTitle>Price Analysis by Configuration</CardTitle>
            <CardDescription>Detailed pricing breakdown for each configuration type</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(getPriceByConfig()).map(([config, data]) => {
                if (data.count === 0) return null;
                const avgArea = properties.filter(p => p.configuration === config).reduce((sum, p) => sum + p.area, 0) / data.count;
                return (
                  <Card key={config} className="overflow-hidden">
                    <div className="p-4 bg-gray-50 dark:bg-gray-800">
                      <div className="flex items-center justify-between mb-3">
                        <Badge variant="default" className="text-base px-3 py-1">{config}</Badge>
                        <span className="text-sm text-muted-foreground">{data.count} units</span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-xs text-muted-foreground">Min Price</p>
                          <p className="font-semibold">{data.available > 0 ? formatCurrency(data.min) : '-'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Max Price</p>
                          <p className="font-semibold">{data.available > 0 ? formatCurrency(data.max) : '-'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Avg Price</p>
                          <p className="font-semibold">{data.available > 0 ? formatCurrency(data.avg) : '-'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Avg Area</p>
                          <p className="font-semibold">{formatNumber(avgArea)} sq.ft</p>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* PLC Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5" />
              Preferential Location Charges (PLC)
            </CardTitle>
            <CardDescription>Additional charges for premium locations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg border">
                <p className="text-sm text-muted-foreground">Total PLC Collected</p>
                <p className="text-2xl font-bold">{formatCurrency(plcSummary)}</p>
              </div>
              <div className="p-4 rounded-lg border">
                <p className="text-sm text-muted-foreground">Avg PLC per Unit</p>
                <p className="text-2xl font-bold">
                  {formatCurrency(properties.length > 0 ? plcSummary / properties.length : 0)}
                </p>
              </div>
              <div className="p-4 rounded-lg border">
                <p className="text-sm text-muted-foreground">Units with PLC</p>
                <p className="text-2xl font-bold">
                  {properties.filter(p => (p.plcCharges || 0) > 0).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  // Render sales tab
  const renderSales = () => {
    if (!project) return null;

    const stats = calculateStats();
    const bookingStats = project.stats?.bookingStats || { count: 0, totalAmount: 0 };
    const conversionRate = properties.length > 0 
      ? ((stats.soldUnits + stats.bookedUnits) / properties.length * 100).toFixed(1)
      : 0;

    return (
      <div className="space-y-6">
        {/* Sales Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-100">
                  <Target className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{bookingStats.count}</p>
                  <p className="text-xs text-muted-foreground">Total Bookings</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-100">
                  <DollarSign className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{formatCurrency(bookingStats.totalAmount)}</p>
                  <p className="text-xs text-muted-foreground">Revenue Generated</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-orange-100">
                  <PieChart className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{conversionRate}%</p>
                  <p className="text-xs text-muted-foreground">Conversion Rate</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-purple-100">
                  <BarChart3 className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{formatCurrency(stats.pendingInventory)}</p>
                  <p className="text-xs text-muted-foreground">Pending Inventory</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sales Performance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Sales Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950 border border-green-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-green-700">Units Sold</p>
                      <p className="text-3xl font-bold text-green-700">{stats.soldUnits}</p>
                    </div>
                    <CheckCircle className="h-10 w-10 text-green-500" />
                  </div>
                  <p className="text-sm text-green-600 mt-2">
                    Value: {formatCurrency(stats.totalRevenue)}
                  </p>
                </div>
                
                <div className="p-4 rounded-lg bg-orange-50 dark:bg-orange-950 border border-orange-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-orange-700">Units Booked</p>
                      <p className="text-3xl font-bold text-orange-700">{stats.bookedUnits}</p>
                    </div>
                    <Clock className="h-10 w-10 text-orange-500" />
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950 border border-green-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-green-700">Available Units</p>
                      <p className="text-3xl font-bold text-green-700">{stats.availableUnits}</p>
                    </div>
                    <Home className="h-10 w-10 text-green-500" />
                  </div>
                  <p className="text-sm text-green-600 mt-2">
                    Potential Revenue: {formatCurrency(stats.pendingInventory)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Leads</CardTitle>
              <CardDescription>Latest leads for this project</CardDescription>
            </CardHeader>
            <CardContent>
              {project.leads && project.leads.length > 0 ? (
                <ScrollArea className="max-h-[300px]">
                  <div className="space-y-3 pr-4">
                    {project.leads.slice(0, 10).map((lead) => (
                      <div key={lead.id} className="flex items-center justify-between p-3 rounded-lg border">
                        <div>
                          <p className="font-medium">{lead.name}</p>
                          <p className="text-sm text-muted-foreground">{lead.phone}</p>
                        </div>
                        <div className="text-right">
                          <Badge variant="outline">{lead.status}</Badge>
                          <p className="text-xs text-muted-foreground mt-1">{formatDate(lead.createdAt)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="text-center py-8">
                  <Users className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                  <p className="text-muted-foreground">No leads yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Inventory Analysis */}
        <Card>
          <CardHeader>
            <CardTitle>Inventory Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-800">
                <p className="text-sm text-muted-foreground">Total Inventory</p>
                <p className="text-2xl font-bold">{properties.length} units</p>
              </div>
              <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950">
                <p className="text-sm text-green-700">Available for Sale</p>
                <p className="text-2xl font-bold text-green-700">{stats.availableUnits} units</p>
              </div>
              <div className="p-4 rounded-lg bg-orange-50 dark:bg-orange-950">
                <p className="text-sm text-orange-700">In Pipeline</p>
                <p className="text-2xl font-bold text-orange-700">{stats.bookedUnits} units</p>
              </div>
              <div className="p-4 rounded-lg bg-yellow-50 dark:bg-yellow-950">
                <p className="text-sm text-yellow-700">Blocked</p>
                <p className="text-2xl font-bold text-yellow-700">{stats.blockedUnits} units</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  // Render documents tab
  const renderDocuments = () => {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Project Documents
            </CardTitle>
            <CardDescription>View and manage project-related documents</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Card className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-100">
                      <FileBarChart className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium">Project Brochure</p>
                      <p className="text-xs text-muted-foreground">PDF Document</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-green-100">
                      <FileText className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium">Floor Plans</p>
                      <p className="text-xs text-muted-foreground">PDF Document</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-orange-100">
                      <FileText className="h-5 w-5 text-orange-600" />
                    </div>
                    <div>
                      <p className="font-medium">RERA Certificate</p>
                      <p className="text-xs text-muted-foreground">PDF Document</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-purple-100">
                      <FileText className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="font-medium">Legal Documents</p>
                      <p className="text-xs text-muted-foreground">PDF Document</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-red-100">
                      <FileBarChart className="h-5 w-5 text-red-600" />
                    </div>
                    <div>
                      <p className="font-medium">Price List</p>
                      <p className="text-xs text-muted-foreground">PDF Document</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-dashed">
                <CardContent className="p-4 flex items-center justify-center h-full">
                  <Button variant="ghost" className="w-full h-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Document
                  </Button>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  // Main render
  if (loading) {
    return renderLoading();
  }

  if (!project) {
    return renderError();
  }

  return (
    <div className="space-y-6">
      {/* Header with Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">{project.name}</h2>
          <p className="text-muted-foreground">
            {project.code} • {project.location}, {project.city}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setAddTowerDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Add Tower
          </Button>
          <Button variant="outline" size="sm" onClick={() => setUpdateProgressDialogOpen(true)}>
            <TrendingUp className="h-4 w-4 mr-1" />
            Update Progress
          </Button>
          <Button variant="outline" size="sm" onClick={() => setReportDialogOpen(true)}>
            <FileBarChart className="h-4 w-4 mr-1" />
            Generate Report
          </Button>
          <Button size="sm" onClick={() => onNavigate?.(`/properties?projectId=${projectId}`)}>
            <Home className="h-4 w-4 mr-1" />
            View All Units
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-6 w-full max-w-3xl">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="towers">Towers</TabsTrigger>
          <TabsTrigger value="units">Units</TabsTrigger>
          <TabsTrigger value="pricing">Pricing</TabsTrigger>
          <TabsTrigger value="sales">Sales</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6">
          {renderOverview()}
        </TabsContent>

        <TabsContent value="towers" className="mt-6">
          {renderTowers()}
        </TabsContent>

        <TabsContent value="units" className="mt-6">
          {renderUnits()}
        </TabsContent>

        <TabsContent value="pricing" className="mt-6">
          {renderPricing()}
        </TabsContent>

        <TabsContent value="sales" className="mt-6">
          {renderSales()}
        </TabsContent>

        <TabsContent value="documents" className="mt-6">
          {renderDocuments()}
        </TabsContent>
      </Tabs>

      {/* Add Tower Dialog */}
      <Dialog open={addTowerDialogOpen} onOpenChange={setAddTowerDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Tower</DialogTitle>
            <DialogDescription>
              Add a new tower or building to this project.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="towerName">Tower Name *</Label>
                <Input
                  id="towerName"
                  value={towerFormData.name}
                  onChange={(e) => setTowerFormData({ ...towerFormData, name: e.target.value })}
                  placeholder="e.g., Tower A"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="towerCode">Tower Code *</Label>
                <Input
                  id="towerCode"
                  value={towerFormData.code}
                  onChange={(e) => setTowerFormData({ ...towerFormData, code: e.target.value.toUpperCase() })}
                  placeholder="e.g., TA"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="totalFloors">Total Floors</Label>
                <Input
                  id="totalFloors"
                  type="number"
                  value={towerFormData.totalFloors}
                  onChange={(e) => setTowerFormData({ ...towerFormData, totalFloors: e.target.value })}
                  placeholder="e.g., 15"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unitsPerFloor">Units per Floor</Label>
                <Input
                  id="unitsPerFloor"
                  type="number"
                  value={towerFormData.unitsPerFloor}
                  onChange={(e) => setTowerFormData({ ...towerFormData, unitsPerFloor: e.target.value })}
                  placeholder="e.g., 4"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="towerStatus">Status</Label>
              <Select value={towerFormData.status} onValueChange={(v) => setTowerFormData({ ...towerFormData, status: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TOWER_STATUS_CONFIG).map(([key, config]) => (
                    <SelectItem key={key} value={key}>{config.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddTowerDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAddTower} disabled={formLoading}>
              {formLoading ? 'Adding...' : 'Add Tower'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Update Progress Dialog */}
      <Dialog open={updateProgressDialogOpen} onOpenChange={setUpdateProgressDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Update Construction Progress</DialogTitle>
            <DialogDescription>
              Update the overall progress of {project?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Current Progress</Label>
              <div className="flex items-center gap-4">
                <Progress value={project?.overallProgress || 0} className="flex-1" />
                <span className="text-lg font-bold">{project?.overallProgress || 0}%</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="newProgress">New Progress (%)</Label>
              <Input
                id="newProgress"
                type="number"
                min="0"
                max="100"
                placeholder="Enter new progress"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="progressNotes">Notes</Label>
              <Textarea
                id="progressNotes"
                placeholder="Add notes about this progress update..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUpdateProgressDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              toast({ title: 'Success', description: 'Progress updated successfully' });
              setUpdateProgressDialogOpen(false);
            }}>
              Update Progress
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Generate Report Dialog */}
      <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Generate Report</DialogTitle>
            <DialogDescription>
              Generate a detailed report for {project?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Report Type</Label>
              <Select defaultValue="summary">
                <SelectTrigger>
                  <SelectValue placeholder="Select report type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="summary">Project Summary</SelectItem>
                  <SelectItem value="inventory">Inventory Report</SelectItem>
                  <SelectItem value="sales">Sales Report</SelectItem>
                  <SelectItem value="construction">Construction Progress</SelectItem>
                  <SelectItem value="financial">Financial Report</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Format</Label>
              <Select defaultValue="pdf">
                <SelectTrigger>
                  <SelectValue placeholder="Select format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="excel">Excel</SelectItem>
                  <SelectItem value="csv">CSV</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="includeCharts" className="rounded" defaultChecked />
              <Label htmlFor="includeCharts" className="text-sm">Include charts and graphs</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReportDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              toast({ title: 'Success', description: 'Report generation started. You will be notified when ready.' });
              setReportDialogOpen(false);
            }}>
              <Download className="h-4 w-4 mr-2" />
              Generate Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ProjectDetailPage;
