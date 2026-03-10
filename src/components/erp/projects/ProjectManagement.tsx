'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Building2, Plus, Search, Filter, MoreVertical, Edit, Trash2, Eye,
  MapPin, Calendar, Users, Home, TrendingUp, AlertCircle, CheckCircle,
  Clock, FileText, Layers, DollarSign, ChevronRight, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';

// Types
interface Tower {
  id: string;
  name: string;
  code: string;
  totalUnits: number;
  status: string;
  _count?: { properties: number };
}

interface ConstructionPhase {
  id: string;
  name: string;
  phaseNumber: number;
  progress: number;
  status: string;
  startDate?: string;
  endDate?: string;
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
  _count?: {
    properties: number;
    leads: number;
  };
  availableUnits?: number;
  bookedUnits?: number;
  soldUnits?: number;
  blockedUnits?: number;
  overallProgress?: number;
  properties?: Array<{
    id: string;
    unitNumber: string;
    configuration: string;
    type: string;
    status: string;
    area: number;
    floorNumber: number;
    currentPrice: number;
  }>;
  stats?: {
    propertyStatusBreakdown: Array<{ status: string; _count: number }>;
    configurationBreakdown: Array<{ configuration: string; _count: number }>;
    typeBreakdown: Array<{ type: string; _count: number }>;
    bookingStats: { count: number; totalAmount: number };
  };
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
}

// Utility functions
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

const formatCurrency = (amount: number) => {
  if (!amount && amount !== 0) return '-';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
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
  UNDER_CONSTRUCTION: { label: 'Under Construction', color: 'text-orange-700', bgColor: 'bg-orange-100' },
  READY_TO_MOVE: { label: 'Ready to Move', color: 'text-green-700', bgColor: 'bg-green-100' },
  COMPLETED: { label: 'Completed', color: 'text-emerald-700', bgColor: 'bg-emerald-100' },
};

const PROJECT_TYPES = [
  'Residential',
  'Commercial',
  'Mixed-use',
  'Industrial',
  'Retail',
];

const AMENITIES_LIST = [
  'Swimming Pool',
  'Gym',
  'Club House',
  'Children Play Area',
  'Jogging Track',
  'Tennis Court',
  'Badminton Court',
  'Basketball Court',
  'Yoga Deck',
  'Spa',
  'Sauna',
  'Library',
  'Business Center',
  'Multipurpose Hall',
  'Indoor Games',
  'Amphitheater',
  'Landscaped Gardens',
  '24/7 Security',
  'CCTV Surveillance',
  'Intercom',
  'Power Backup',
  'Rainwater Harvesting',
  'Sewage Treatment Plant',
  'Solar Panels',
  'Car Parking',
  'EV Charging',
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
};

export function ProjectManagement() {
  // State
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [cities, setCities] = useState<string[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  
  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  
  // Selected project
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [formData, setFormData] = useState<ProjectFormData>(emptyFormData);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  
  // Stats
  const [stats, setStats] = useState({
    totalProjects: 0,
    activeProjects: 0,
    completedProjects: 0,
    totalUnits: 0,
  });

  // Fetch projects
  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (typeFilter !== 'all') params.append('type', typeFilter);
      if (cityFilter !== 'all') params.append('city', cityFilter);
      params.append('page', pagination.page.toString());
      params.append('limit', pagination.limit.toString());
      
      const response = await fetch(`/api/projects?${params.toString()}`);
      const data = await response.json();
      
      if (data.success) {
        setProjects(data.data);
        setPagination(prev => ({ ...prev, total: data.pagination.total, pages: data.pagination.pages }));
        setCities(data.filters?.cities || []);
        
        // Calculate stats
        const total = data.pagination.total;
        const active = data.data.filter((p: Project) => 
          ['LAUNCHED', 'UNDER_CONSTRUCTION'].includes(p.status)
        ).length;
        const completed = data.data.filter((p: Project) => p.status === 'COMPLETED').length;
        const units = data.data.reduce((sum: number, p: Project) => sum + (p.totalUnits || 0), 0);
        
        setStats({ totalProjects: total, activeProjects: active, completedProjects: completed, totalUnits: units });
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter, typeFilter, cityFilter, pagination.page, pagination.limit]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // Fetch project details
  const fetchProjectDetails = async (id: string) => {
    try {
      const response = await fetch(`/api/projects/${id}`);
      const data = await response.json();
      
      if (data.success) {
        setSelectedProject(data.data);
        setDetailDialogOpen(true);
      }
    } catch (error) {
      console.error('Error fetching project details:', error);
    }
  };

  // Handle create
  const handleCreate = async () => {
    if (!formData.name || !formData.code || !formData.type || !formData.location || !formData.city || !formData.state || !formData.developerName) {
      setFormError('Please fill in all required fields');
      return;
    }
    
    setFormLoading(true);
    setFormError(null);
    
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setCreateDialogOpen(false);
        setFormData(emptyFormData);
        fetchProjects();
      } else {
        setFormError(data.error || 'Failed to create project');
      }
    } catch (error) {
      setFormError('Network error. Please try again.');
    } finally {
      setFormLoading(false);
    }
  };

  // Handle edit
  const handleEdit = async () => {
    if (!selectedProject) return;
    
    if (!formData.name || !formData.code || !formData.type || !formData.location || !formData.city || !formData.state || !formData.developerName) {
      setFormError('Please fill in all required fields');
      return;
    }
    
    setFormLoading(true);
    setFormError(null);
    
    try {
      const response = await fetch(`/api/projects/${selectedProject.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setEditDialogOpen(false);
        setFormData(emptyFormData);
        setSelectedProject(null);
        fetchProjects();
      } else {
        setFormError(data.error || 'Failed to update project');
      }
    } catch (error) {
      setFormError('Network error. Please try again.');
    } finally {
      setFormLoading(false);
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!selectedProject) return;
    
    setFormLoading(true);
    
    try {
      const response = await fetch(`/api/projects/${selectedProject.id}`, {
        method: 'DELETE',
      });
      
      const data = await response.json();
      
      if (data.success) {
        setDeleteDialogOpen(false);
        setSelectedProject(null);
        fetchProjects();
      } else {
        setFormError(data.error || 'Failed to delete project');
      }
    } catch (error) {
      setFormError('Network error. Please try again.');
    } finally {
      setFormLoading(false);
    }
  };

  // Open edit dialog
  const openEditDialog = (project: Project) => {
    setSelectedProject(project);
    setFormData({
      name: project.name,
      code: project.code,
      description: project.description || '',
      type: project.type,
      status: project.status,
      reraNumber: project.reraNumber || '',
      reraWebsite: project.reraWebsite || '',
      totalArea: project.totalArea?.toString() || '',
      totalUnits: project.totalUnits?.toString() || '',
      totalFloors: project.totalFloors?.toString() || '',
      startDate: project.startDate ? new Date(project.startDate).toISOString().split('T')[0] : '',
      expectedCompletion: project.expectedCompletion ? new Date(project.expectedCompletion).toISOString().split('T')[0] : '',
      location: project.location,
      city: project.city,
      state: project.state,
      pincode: project.pincode || '',
      developerName: project.developerName,
      priceRangeMin: project.priceRangeMin?.toString() || '',
      priceRangeMax: project.priceRangeMax?.toString() || '',
      amenities: project.amenities ? JSON.parse(project.amenities) : [],
    });
    setEditDialogOpen(true);
  };

  // Render stats cards
  const renderStatsCards = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card>
        <CardHeader className="pb-2">
          <CardDescription className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Total Projects
          </CardDescription>
          <CardTitle className="text-3xl">{stats.totalProjects}</CardTitle>
        </CardHeader>
        <CardContent>
          <Badge variant="secondary">All projects</Badge>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="pb-2">
          <CardDescription className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Active Projects
          </CardDescription>
          <CardTitle className="text-3xl">{stats.activeProjects}</CardTitle>
        </CardHeader>
        <CardContent>
          <Badge variant="default">Launched / Under Construction</Badge>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="pb-2">
          <CardDescription className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Completed
          </CardDescription>
          <CardTitle className="text-3xl">{stats.completedProjects}</CardTitle>
        </CardHeader>
        <CardContent>
          <Badge variant="outline" className="border-emerald-500 text-emerald-600">Fully completed</Badge>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="pb-2">
          <CardDescription className="flex items-center gap-2">
            <Home className="h-4 w-4" />
            Total Units
          </CardDescription>
          <CardTitle className="text-3xl">{stats.totalUnits.toLocaleString('en-IN')}</CardTitle>
        </CardHeader>
        <CardContent>
          <Badge variant="secondary">Across all projects</Badge>
        </CardContent>
      </Card>
    </div>
  );

  // Render project card
  const renderProjectCard = (project: Project) => {
    const statusConfig = STATUS_CONFIG[project.status] || STATUS_CONFIG.PLANNING;
    
    return (
      <Card key={project.id} className="group hover:shadow-lg transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <CardTitle className="text-lg flex items-center gap-2">
                {project.name}
                <Badge variant="outline" className="text-xs">{project.code}</Badge>
              </CardTitle>
              <CardDescription className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {project.location}, {project.city}
              </CardDescription>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => fetchProjectDetails(project.id)}>
                  <Eye className="h-4 w-4 mr-2" />
                  View Details
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => openEditDialog(project)}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  className="text-red-600"
                  onClick={() => {
                    setSelectedProject(project);
                    setDeleteDialogOpen(true);
                  }}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Status and Type */}
          <div className="flex flex-wrap gap-2">
            <Badge className={cn(statusConfig.bgColor, statusConfig.color)}>
              {statusConfig.label}
            </Badge>
            <Badge variant="secondary">{project.type}</Badge>
            {project.reraNumber && (
              <Badge variant="outline" className="text-xs">RERA: {project.reraNumber}</Badge>
            )}
          </div>
          
          {/* Progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Construction Progress</span>
              <span className="font-medium">{project.overallProgress || 0}%</span>
            </div>
            <Progress value={project.overallProgress || 0} className="h-2" />
          </div>
          
          {/* Unit Stats */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800">
              <p className="text-lg font-semibold text-green-600">{project.availableUnits || 0}</p>
              <p className="text-xs text-muted-foreground">Available</p>
            </div>
            <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800">
              <p className="text-lg font-semibold text-orange-600">{project.bookedUnits || 0}</p>
              <p className="text-xs text-muted-foreground">Booked</p>
            </div>
            <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800">
              <p className="text-lg font-semibold text-blue-600">{project.soldUnits || 0}</p>
              <p className="text-xs text-muted-foreground">Sold</p>
            </div>
          </div>
          
          {/* Price Range */}
          <div className="flex justify-between items-center pt-2 border-t">
            <div>
              <p className="text-xs text-muted-foreground">Price Range</p>
              <p className="font-semibold text-sm">
                {formatCurrency(project.priceRangeMin)} - {formatCurrency(project.priceRangeMax)}
              </p>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-primary"
              onClick={() => fetchProjectDetails(project.id)}
            >
              View <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  // Render project form
  const renderProjectForm = (isEdit: boolean) => (
    <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
      {formError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          {formError}
        </div>
      )}
      
      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="location">Location</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="amenities">Amenities</TabsTrigger>
        </TabsList>
        
        <TabsContent value="basic" className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Project Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter project name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="code">Project Code *</Label>
              <Input
                id="code"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="e.g., PRJ001"
                disabled={isEdit}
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
                value={formData.reraWebsite}
                onChange={(e) => setFormData({ ...formData, reraWebsite: e.target.value })}
                placeholder="https://rera.example.com"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="developerName">Developer Name *</Label>
            <Input
              id="developerName"
              value={formData.developerName}
              onChange={(e) => setFormData({ ...formData, developerName: e.target.value })}
              placeholder="Enter developer/builder name"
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
        
        <TabsContent value="location" className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="location">Location/Address *</Label>
            <Textarea
              id="location"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="Enter complete address"
              rows={2}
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
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="state">State *</Label>
              <Input
                id="state"
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                placeholder="Enter state"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="pincode">Pincode</Label>
            <Input
              id="pincode"
              value={formData.pincode}
              onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
              placeholder="Enter pincode"
            />
          </div>
        </TabsContent>
        
        <TabsContent value="timeline" className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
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
        </TabsContent>
        
        <TabsContent value="amenities" className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label>Select Amenities</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {AMENITIES_LIST.map((amenity) => (
                <label
                  key={amenity}
                  className={cn(
                    "flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors",
                    formData.amenities.includes(amenity)
                      ? "bg-primary/10 border-primary"
                      : "hover:bg-gray-50 dark:hover:bg-gray-800"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={formData.amenities.includes(amenity)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setFormData({ ...formData, amenities: [...formData.amenities, amenity] });
                      } else {
                        setFormData({ ...formData, amenities: formData.amenities.filter((a) => a !== amenity) });
                      }
                    }}
                    className="rounded"
                  />
                  <span className="text-sm">{amenity}</span>
                </label>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );

  // Render project details dialog
  const renderProjectDetails = () => {
    if (!selectedProject) return null;
    
    const statusConfig = STATUS_CONFIG[selectedProject.status] || STATUS_CONFIG.PLANNING;
    
    return (
      <div className="space-y-6">
        {/* Header Info */}
        <div className="flex flex-wrap gap-2">
          <Badge className={cn(statusConfig.bgColor, statusConfig.color)}>
            {statusConfig.label}
          </Badge>
          <Badge variant="secondary">{selectedProject.type}</Badge>
          {selectedProject.reraNumber && (
            <Badge variant="outline">RERA: {selectedProject.reraNumber}</Badge>
          )}
        </div>
        
        {/* Progress */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <span className="text-sm font-medium">Overall Progress</span>
            <span className="text-sm font-bold">{selectedProject.overallProgress || 0}%</span>
          </div>
          <Progress value={selectedProject.overallProgress || 0} className="h-3" />
        </div>
        
        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">{selectedProject.totalUnits}</p>
              <p className="text-xs text-muted-foreground">Total Units</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-green-600">{selectedProject.availableUnits || 0}</p>
              <p className="text-xs text-muted-foreground">Available</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-orange-600">{selectedProject.bookedUnits || 0}</p>
              <p className="text-xs text-muted-foreground">Booked</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-blue-600">{selectedProject.soldUnits || 0}</p>
              <p className="text-xs text-muted-foreground">Sold</p>
            </CardContent>
          </Card>
        </div>
        
        {/* Details Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Location Details
            </h4>
            <div className="space-y-2 text-sm">
              <p><span className="text-muted-foreground">Address:</span> {selectedProject.location}</p>
              <p><span className="text-muted-foreground">City:</span> {selectedProject.city}</p>
              <p><span className="text-muted-foreground">State:</span> {selectedProject.state}</p>
              {selectedProject.pincode && <p><span className="text-muted-foreground">Pincode:</span> {selectedProject.pincode}</p>}
            </div>
          </div>
          <div className="space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Timeline
            </h4>
            <div className="space-y-2 text-sm">
              <p><span className="text-muted-foreground">Start Date:</span> {formatDate(selectedProject.startDate)}</p>
              <p><span className="text-muted-foreground">Expected Completion:</span> {formatDate(selectedProject.expectedCompletion)}</p>
              <p><span className="text-muted-foreground">Developer:</span> {selectedProject.developerName}</p>
            </div>
          </div>
        </div>
        
        {/* Price Range */}
        <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="h-4 w-4" />
            <span className="font-semibold">Price Range</span>
          </div>
          <p className="text-xl font-bold">
            {formatCurrency(selectedProject.priceRangeMin)} - {formatCurrency(selectedProject.priceRangeMax)}
          </p>
        </div>
        
        {/* Towers */}
        {selectedProject.towers && selectedProject.towers.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <Layers className="h-4 w-4" />
              Towers ({selectedProject.towers.length})
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {selectedProject.towers.map((tower) => (
                <Card key={tower.id}>
                  <CardContent className="p-3">
                    <p className="font-medium">{tower.name}</p>
                    <p className="text-xs text-muted-foreground">{tower.totalUnits} units</p>
                    <Badge variant="outline" className="mt-1 text-xs">{tower.status}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
        
        {/* Construction Phases */}
        {selectedProject.constructions && selectedProject.constructions.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Construction Phases
            </h4>
            <div className="space-y-2">
              {selectedProject.constructions.map((phase) => (
                <div key={phase.id} className="p-3 border rounded-lg">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium">{phase.name}</span>
                    <Badge variant="outline">{phase.status}</Badge>
                  </div>
                  <Progress value={phase.progress} className="h-2" />
                  <p className="text-xs text-muted-foreground mt-1">{phase.progress}% Complete</p>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Property Stats */}
        {selectedProject.stats && (
          <div className="space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <Home className="h-4 w-4" />
              Property Inventory
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium mb-2">By Configuration</p>
                <div className="space-y-1">
                  {selectedProject.stats.configurationBreakdown.map((item) => (
                    <div key={item.configuration} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{item.configuration}</span>
                      <span className="font-medium">{item._count}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium mb-2">By Type</p>
                <div className="space-y-1">
                  {selectedProject.stats.typeBreakdown.map((item) => (
                    <div key={item.type} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{item.type}</span>
                      <span className="font-medium">{item._count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Description */}
        {selectedProject.description && (
          <div className="space-y-2">
            <h4 className="font-semibold">Description</h4>
            <p className="text-sm text-muted-foreground">{selectedProject.description}</p>
          </div>
        )}
        
        {/* Amenities */}
        {selectedProject.amenities && (
          <div className="space-y-2">
            <h4 className="font-semibold">Amenities</h4>
            <div className="flex flex-wrap gap-2">
              {JSON.parse(selectedProject.amenities).map((amenity: string) => (
                <Badge key={amenity} variant="secondary">{amenity}</Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Projects Management</h2>
          <p className="text-muted-foreground">Manage real estate projects, towers, and inventory</p>
        </div>
        <Button onClick={() => {
          setFormData(emptyFormData);
          setFormError(null);
          setCreateDialogOpen(true);
        }}>
          <Plus className="h-4 w-4 mr-2" />
          New Project
        </Button>
      </div>
      
      {/* Stats Cards */}
      {renderStatsCards()}
      
      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, code, or location..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                    <SelectItem key={key} value={key}>{config.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {PROJECT_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={cityFilter} onValueChange={setCityFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="City" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Cities</SelectItem>
                  {cities.map((city) => (
                    <SelectItem key={city} value={city}>{city}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Project Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : projects.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Projects Found</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchQuery || statusFilter !== 'all' || typeFilter !== 'all' || cityFilter !== 'all'
                ? 'No projects match your filters. Try adjusting your search criteria.'
                : 'Get started by creating your first project.'}
            </p>
            <Button onClick={() => setCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Project
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map(renderProjectCard)}
        </div>
      )}
      
      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            disabled={pagination.page === 1}
            onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
          >
            Previous
          </Button>
          <span className="flex items-center px-4">
            Page {pagination.page} of {pagination.pages}
          </span>
          <Button
            variant="outline"
            disabled={pagination.page === pagination.pages}
            onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
          >
            Next
          </Button>
        </div>
      )}
      
      {/* Create Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Create New Project</DialogTitle>
            <DialogDescription>
              Add a new real estate project to the system
            </DialogDescription>
          </DialogHeader>
          {renderProjectForm(false)}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={formLoading}>
              {formLoading ? 'Creating...' : 'Create Project'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
            <DialogDescription>
              Update project details
            </DialogDescription>
          </DialogHeader>
          {renderProjectForm(true)}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEdit} disabled={formLoading}>
              {formLoading ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedProject?.name}
              <Badge variant="outline">{selectedProject?.code}</Badge>
            </DialogTitle>
            <DialogDescription>
              {selectedProject?.location}, {selectedProject?.city}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh]">
            {renderProjectDetails()}
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailDialogOpen(false)}>
              Close
            </Button>
            {selectedProject && (
              <Button onClick={() => {
                setDetailDialogOpen(false);
                openEditDialog(selectedProject);
              }}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Project
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Project</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedProject?.name}"? This action cannot be undone.
              {selectedProject && selectedProject._count?.properties && selectedProject._count.properties > 0 && (
                <span className="block mt-2 text-orange-600">
                  Warning: This project has {selectedProject._count.properties} properties associated with it.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              {formLoading ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default ProjectManagement;
