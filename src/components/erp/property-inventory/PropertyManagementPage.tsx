'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
import { UniversalTable, ColumnDef, TableAction } from '@/components/erp/common/UniversalTable';
import {
  Building, Plus, Eye, Edit, Trash2, RefreshCw, IndianRupee,
  Bed, Bath, Maximize, MapPin, Calendar, Layers,
  Loader2, Search, Home
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Types
interface Project {
  id: string;
  name: string;
  code: string;
}

interface Tower {
  id: string;
  name: string;
  code: string;
  projectId: string;
}

interface Property {
  id: string;
  unitNumber: string;
  configuration: string;
  type: string;
  status: string;
  area: number;
  carpetArea?: number;
  floorNumber: number;
  bedrooms?: number;
  bathrooms?: number;
  basePrice: number;
  currentPrice: number;
  totalAmount: number;
  pricePerSqFt: number;
  facing?: string;
  projectId: string;
  towerId?: string;
  project?: Project;
  tower?: Tower;
  createdAt: string;
}

// Status configuration
const STATUS_CONFIG: Record<string, { label: string; color: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  'AVAILABLE': { label: 'Available', color: 'bg-green-100 text-green-800 border-green-200', variant: 'outline' },
  'BLOCKED': { label: 'Blocked', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', variant: 'outline' },
  'BOOKED': { label: 'Booked', color: 'bg-blue-100 text-blue-800 border-blue-200', variant: 'outline' },
  'SOLD': { label: 'Sold', color: 'bg-purple-100 text-purple-800 border-purple-200', variant: 'secondary' },
  'RESERVED': { label: 'Reserved', color: 'bg-orange-100 text-orange-800 border-orange-200', variant: 'outline' },
};

const PROPERTY_TYPES = [
  { value: 'Apartment', label: 'Apartment' },
  { value: 'Villa', label: 'Villa' },
  { value: 'Plot', label: 'Plot' },
  { value: 'Shop', label: 'Shop' },
  { value: 'Office', label: 'Office' },
];

const CONFIGURATIONS = [
  { value: '1BHK', label: '1 BHK' },
  { value: '2BHK', label: '2 BHK' },
  { value: '3BHK', label: '3 BHK' },
  { value: '4BHK', label: '4 BHK' },
  { value: '5BHK', label: '5 BHK' },
  { value: 'Studio', label: 'Studio' },
  { value: 'Shop', label: 'Shop' },
  { value: 'Office', label: 'Office' },
];

// Column definitions
const getPropertyColumns = (): ColumnDef<Property>[] => [
  {
    id: 'unitNumber',
    header: 'Unit No.',
    accessor: 'unitNumber',
    type: 'text',
    sortable: true,
    filterable: true,
    width: 100,
    sticky: 'left',
  },
  {
    id: 'project',
    header: 'Project',
    accessor: (row) => row.project?.name || '-',
    type: 'text',
    sortable: true,
    width: 150,
  },
  {
    id: 'tower',
    header: 'Tower',
    accessor: (row) => row.tower?.name || '-',
    type: 'text',
    width: 120,
  },
  {
    id: 'configuration',
    header: 'Config',
    accessor: 'configuration',
    type: 'text',
    width: 100,
  },
  {
    id: 'type',
    header: 'Type',
    accessor: 'type',
    type: 'text',
    width: 100,
  },
  {
    id: 'floorNumber',
    header: 'Floor',
    accessor: 'floorNumber',
    type: 'number',
    width: 80,
    align: 'center',
  },
  {
    id: 'area',
    header: 'Area (sq.ft)',
    accessor: 'area',
    type: 'number',
    sortable: true,
    width: 110,
    align: 'right',
  },
  {
    id: 'bedrooms',
    header: 'Beds',
    accessor: (row) => row.bedrooms || '-',
    type: 'number',
    width: 70,
    align: 'center',
  },
  {
    id: 'totalAmount',
    header: 'Total Price',
    accessor: 'totalAmount',
    type: 'currency',
    sortable: true,
    width: 130,
    align: 'right',
  },
  {
    id: 'pricePerSqFt',
    header: 'Price/sq.ft',
    accessor: 'pricePerSqFt',
    type: 'currency',
    sortable: true,
    width: 110,
    align: 'right',
  },
  {
    id: 'status',
    header: 'Status',
    accessor: 'status',
    type: 'status',
    sortable: true,
    filterable: true,
    width: 100,
    statusConfig: STATUS_CONFIG,
    filterOptions: Object.entries(STATUS_CONFIG).map(([value, config]) => ({
      label: config.label,
      value,
    })),
  },
];

export function PropertyManagementPage() {
  // State
  const [properties, setProperties] = useState<Property[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [towers, setTowers] = useState<Tower[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    available: 0,
    booked: 0,
    sold: 0,
    totalValue: 0,
  });
  
  // Filters
  const [selectedProject, setSelectedProject] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedConfig, setSelectedConfig] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [propertyToDelete, setPropertyToDelete] = useState<Property | null>(null);
  const [saving, setSaving] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    unitNumber: '',
    configuration: '2BHK',
    type: 'Apartment',
    area: '',
    carpetArea: '',
    floorNumber: '0',
    bedrooms: '2',
    bathrooms: '2',
    basePrice: '',
    currentPrice: '',
    premium: '0',
    projectId: '',
    towerId: '',
    facing: '',
  });
  
  // Fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedProject && selectedProject !== 'all') {
        params.append('projectId', selectedProject);
      }
      if (selectedStatus && selectedStatus !== 'all') {
        params.append('status', selectedStatus);
      }
      if (selectedConfig && selectedConfig !== 'all') {
        params.append('configuration', selectedConfig);
      }
      if (searchQuery) {
        params.append('search', searchQuery);
      }
      
      const [propertiesRes, projectsRes] = await Promise.all([
        fetch(`/api/v1/properties?${params.toString()}`),
        fetch('/api/v1/crud?model=project'),
      ]);
      
      const propertiesData = await propertiesRes.json();
      const projectsData = await projectsRes.json();
      
      if (propertiesData.success) {
        setProperties(propertiesData.data.properties);
        setStats({
          total: propertiesData.data.stats.total,
          available: propertiesData.data.stats.available,
          booked: propertiesData.data.stats.booked,
          sold: propertiesData.data.stats.sold,
          totalValue: propertiesData.data.stats.totalValue,
        });
      }
      
      if (projectsData.success) {
        setProjects(projectsData.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedProject, selectedStatus, selectedConfig, searchQuery]);
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  // Fetch towers when project changes
  useEffect(() => {
    if (selectedProject && selectedProject !== 'all') {
      fetch(`/api/v1/projects/${selectedProject}/towers`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setTowers(data.data);
          }
        })
        .catch(console.error);
    } else {
      setTowers([]);
    }
  }, [selectedProject]);
  
  // Handle create property
  const handleCreate = () => {
    setSelectedProperty(null);
    setFormData({
      unitNumber: '',
      configuration: '2BHK',
      type: 'Apartment',
      area: '',
      carpetArea: '',
      floorNumber: '0',
      bedrooms: '2',
      bathrooms: '2',
      basePrice: '',
      currentPrice: '',
      premium: '0',
      projectId: selectedProject !== 'all' ? selectedProject : '',
      towerId: '',
      facing: '',
    });
    setFormMode('create');
    setFormOpen(true);
  };
  
  // Handle edit property
  const handleEdit = (property: Property) => {
    setSelectedProperty(property);
    setFormData({
      unitNumber: property.unitNumber,
      configuration: property.configuration,
      type: property.type,
      area: String(property.area),
      carpetArea: String(property.carpetArea || ''),
      floorNumber: String(property.floorNumber),
      bedrooms: String(property.bedrooms || ''),
      bathrooms: String(property.bathrooms || ''),
      basePrice: String(property.basePrice),
      currentPrice: String(property.currentPrice),
      premium: '0',
      projectId: property.projectId,
      towerId: property.towerId || '',
      facing: property.facing || '',
    });
    setFormMode('edit');
    setFormOpen(true);
  };
  
  // Handle view property
  const handleView = (property: Property) => {
    setSelectedProperty(property);
    setFormMode('view');
    setFormOpen(true);
  };
  
  // Handle delete property
  const handleDelete = (property: Property) => {
    setPropertyToDelete(property);
    setDeleteConfirmOpen(true);
  };
  
  // Confirm delete
  const confirmDelete = async () => {
    if (!propertyToDelete) return;
    
    try {
      const response = await fetch(`/api/v1/properties/${propertyToDelete.id}`, {
        method: 'DELETE',
      });
      
      const data = await response.json();
      
      if (data.success) {
        setProperties(prev => prev.filter(p => p.id !== propertyToDelete.id));
        setDeleteConfirmOpen(false);
        setPropertyToDelete(null);
      }
    } catch (error) {
      console.error('Error deleting property:', error);
    }
  };
  
  // Handle form submit
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const submitData = {
        ...formData,
        area: parseFloat(formData.area) || 0,
        carpetArea: parseFloat(formData.carpetArea) || null,
        floorNumber: parseInt(formData.floorNumber) || 0,
        bedrooms: parseInt(formData.bedrooms) || null,
        bathrooms: parseInt(formData.bathrooms) || null,
        basePrice: parseFloat(formData.basePrice) || 0,
        currentPrice: parseFloat(formData.currentPrice) || 0,
        premium: parseFloat(formData.premium) || 0,
      };
      
      const url = selectedProperty 
        ? `/api/v1/properties/${selectedProperty.id}`
        : '/api/v1/properties';
      
      const method = selectedProperty ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submitData),
      });
      
      const data = await response.json();
      
      if (data.success) {
        fetchData();
        setFormOpen(false);
        setSelectedProperty(null);
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      console.error('Error saving property:', error);
    } finally {
      setSaving(false);
    }
  };
  
  // Table actions
  const tableActions: TableAction<Property>[] = [
    {
      id: 'view',
      label: 'View Details',
      icon: <Eye className="h-4 w-4 mr-2" />,
      onClick: handleView,
    },
    {
      id: 'edit',
      label: 'Edit',
      icon: <Edit className="h-4 w-4 mr-2" />,
      onClick: handleEdit,
      show: (row) => row.status === 'AVAILABLE',
    },
    {
      id: 'delete',
      label: 'Delete',
      icon: <Trash2 className="h-4 w-4 mr-2" />,
      onClick: handleDelete,
      variant: 'destructive',
      show: (row) => row.status === 'AVAILABLE',
    },
  ];
  
  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(value);
  };
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Building className="h-7 w-7" />
            Property Management
          </h1>
          <p className="text-gray-500 mt-1">
            Manage properties, units, and inventory
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchData}>
            <RefreshCw className={cn("h-4 w-4 mr-2", loading && "animate-spin")} />
            Refresh
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Add Property
          </Button>
        </div>
      </div>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Units</p>
                <p className="text-2xl font-bold">{stats.total.toLocaleString()}</p>
              </div>
              <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Home className="h-6 w-6 text-blue-600" />
              </div>
            </div>
            <div className="mt-2 flex items-center gap-4 text-sm">
              <span className="text-green-600">{stats.available} Available</span>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Available</p>
                <p className="text-2xl font-bold text-green-600">{stats.available}</p>
              </div>
              <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
                <Building className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Booked / Sold</p>
                <p className="text-2xl font-bold text-blue-600">{stats.booked + stats.sold}</p>
              </div>
              <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Layers className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Value</p>
                <p className="text-2xl font-bold text-amber-600">
                  {formatCurrency(stats.totalValue)}
                </p>
              </div>
              <div className="h-12 w-12 bg-amber-100 rounded-full flex items-center justify-center">
                <IndianRupee className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Filters */}
      <Card>
        <CardContent className="py-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by unit number..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            
            <Select value={selectedProject} onValueChange={setSelectedProject}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Projects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Projects</SelectItem>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {Object.entries(STATUS_CONFIG).map(([value, config]) => (
                  <SelectItem key={value} value={value}>
                    {config.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={selectedConfig} onValueChange={setSelectedConfig}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="All Config" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Config</SelectItem>
                {CONFIGURATIONS.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
      
      {/* Data Table */}
      <Card>
        <CardContent className="pt-6">
          <UniversalTable
            data={properties}
            columns={getPropertyColumns()}
            actions={tableActions}
            loading={loading}
            config={{
              enableSearch: false,
              enableFilter: true,
              enableSort: true,
              enablePagination: true,
              enableSelection: true,
              enableColumnToggle: true,
              enableExport: true,
              enableRowActions: true,
              pageSize: 20,
              stickyHeader: true,
              emptyMessage: 'No properties found',
            }}
            onRowClick={handleView}
            onRowDoubleClick={handleEdit}
            searchPlaceholder="Search properties..."
            exportFilename="properties-export"
          />
        </CardContent>
      </Card>
      
      {/* Property Form Modal */}
      <Dialog open={formOpen} onOpenChange={(isOpen) => !isOpen && setFormOpen(false)}>
        <DialogContent className="max-w-2xl max-h-[95vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building className="h-5 w-5" />
              {formMode === 'create' ? 'Add New Property' : formMode === 'edit' ? 'Edit Property' : 'Property Details'}
            </DialogTitle>
            <DialogDescription>
              {formMode === 'create' 
                ? 'Fill in the details to add a new property' 
                : formMode === 'edit' 
                  ? 'Update the property details' 
                  : 'View property details'}
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleFormSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 dark:text-white">Basic Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="unitNumber">Unit Number *</Label>
                  <Input
                    id="unitNumber"
                    value={formData.unitNumber}
                    onChange={(e) => setFormData({ ...formData, unitNumber: e.target.value })}
                    placeholder="A-101"
                    disabled={formMode === 'view'}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="configuration">Configuration *</Label>
                  <Select
                    value={formData.configuration}
                    onValueChange={(v) => setFormData({ ...formData, configuration: v })}
                    disabled={formMode === 'view'}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select configuration" />
                    </SelectTrigger>
                    <SelectContent>
                      {CONFIGURATIONS.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="type">Property Type *</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(v) => setFormData({ ...formData, type: v })}
                    disabled={formMode === 'view'}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {PROPERTY_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="projectId">Project *</Label>
                  <Select
                    value={formData.projectId}
                    onValueChange={(v) => setFormData({ ...formData, projectId: v, towerId: '' })}
                    disabled={formMode === 'view'}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select project" />
                    </SelectTrigger>
                    <SelectContent>
                      {projects.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="towerId">Tower</Label>
                  <Select
                    value={formData.towerId}
                    onValueChange={(v) => setFormData({ ...formData, towerId: v })}
                    disabled={formMode === 'view' || !formData.projectId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select tower" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NO_TOWER">No Tower</SelectItem>
                      {towers.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="floorNumber">Floor Number *</Label>
                  <Input
                    id="floorNumber"
                    type="number"
                    value={formData.floorNumber}
                    onChange={(e) => setFormData({ ...formData, floorNumber: e.target.value })}
                    disabled={formMode === 'view'}
                    required
                  />
                </div>
              </div>
            </div>
            
            {/* Area Details */}
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 dark:text-white">Area & Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="area">Total Area (sq.ft) *</Label>
                  <Input
                    id="area"
                    type="number"
                    value={formData.area}
                    onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                    disabled={formMode === 'view'}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="carpetArea">Carpet Area (sq.ft)</Label>
                  <Input
                    id="carpetArea"
                    type="number"
                    value={formData.carpetArea}
                    onChange={(e) => setFormData({ ...formData, carpetArea: e.target.value })}
                    disabled={formMode === 'view'}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="facing">Facing</Label>
                  <Select
                    value={formData.facing}
                    onValueChange={(v) => setFormData({ ...formData, facing: v })}
                    disabled={formMode === 'view'}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select facing" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NOT_SPECIFIED">Not Specified</SelectItem>
                      <SelectItem value="NORTH">North</SelectItem>
                      <SelectItem value="SOUTH">South</SelectItem>
                      <SelectItem value="EAST">East</SelectItem>
                      <SelectItem value="WEST">West</SelectItem>
                      <SelectItem value="NORTH_EAST">North-East</SelectItem>
                      <SelectItem value="NORTH_WEST">North-West</SelectItem>
                      <SelectItem value="SOUTH_EAST">South-East</SelectItem>
                      <SelectItem value="SOUTH_WEST">South-West</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="bedrooms">Bedrooms</Label>
                  <Input
                    id="bedrooms"
                    type="number"
                    value={formData.bedrooms}
                    onChange={(e) => setFormData({ ...formData, bedrooms: e.target.value })}
                    disabled={formMode === 'view'}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="bathrooms">Bathrooms</Label>
                  <Input
                    id="bathrooms"
                    type="number"
                    value={formData.bathrooms}
                    onChange={(e) => setFormData({ ...formData, bathrooms: e.target.value })}
                    disabled={formMode === 'view'}
                  />
                </div>
              </div>
            </div>
            
            {/* Pricing */}
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 dark:text-white">Pricing</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="basePrice">Base Price *</Label>
                  <Input
                    id="basePrice"
                    type="number"
                    value={formData.basePrice}
                    onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
                    disabled={formMode === 'view'}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="currentPrice">Current Price *</Label>
                  <Input
                    id="currentPrice"
                    type="number"
                    value={formData.currentPrice}
                    onChange={(e) => setFormData({ ...formData, currentPrice: e.target.value })}
                    disabled={formMode === 'view'}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="premium">Premium</Label>
                  <Input
                    id="premium"
                    type="number"
                    value={formData.premium}
                    onChange={(e) => setFormData({ ...formData, premium: e.target.value })}
                    disabled={formMode === 'view'}
                  />
                </div>
              </div>
            </div>
            
            {formMode !== 'view' && (
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      {formMode === 'create' ? 'Create Property' : 'Save Changes'}
                    </>
                  )}
                </Button>
              </DialogFooter>
            )}
          </form>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Property</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{propertyToDelete?.unitNumber}</strong>?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default PropertyManagementPage;
