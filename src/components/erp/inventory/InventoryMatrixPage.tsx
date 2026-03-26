'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Download,
  Home,
  Grid3X3,
  Layers,
  IndianRupee,
  Bed,
  Compass,
  Maximize,
  Clock,
  AlertCircle,
  Loader2,
  Building,
  User,
  FileText,
  History,
  MapPin,
  Calendar,
  Phone,
  Mail,
  CreditCard,
  CheckCircle2,
  XCircle,
  Eye,
  Ban,
  Bookmark,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import FloorPlanViewerComponent from './FloorPlanViewer';
import { useInventory, useProjects } from '@/hooks/use-erp-api';

// Types
interface Project {
  id: string;
  name: string;
  code: string;
  totalUnits?: number;
}

interface Tower {
  id: string;
  name: string;
  code: string;
  totalFloors: number;
  unitsPerFloor: number;
  totalUnits: number;
}

interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
}

interface Booking {
  id: string;
  bookingNumber: string;
  customer: Customer;
  totalAmount: number;
  paidAmount: number;
  status: string;
}

interface Property {
  id: string;
  unitNumber: string;
  configuration: string;
  type: string;
  status: 'AVAILABLE' | 'ON_HOLD' | 'BOOKED' | 'SOLD';
  area: number;
  carpetArea?: number;
  superBuiltUpArea?: number;
  floorNumber: number;
  bedrooms?: number;
  bathrooms?: number;
  basePrice: number;
  currentPrice: number;
  totalAmount: number;
  pricePerSqFt: number;
  baseRate: number;
  facing?: string;
  projectId: string;
  towerId?: string;
  project?: Project;
  tower?: Tower;
  booking?: Booking;
  customer?: Customer;
  createdAt: string;
  updatedAt: string;
}

interface MatrixStats {
  total: number;
  available: number;
  onHold: number;
  booked: number;
  sold: number;
}

interface StatusHistory {
  id: string;
  status: string;
  previousStatus: string;
  changedBy: string;
  changedAt: string;
  reason?: string;
}

interface Document {
  id: string;
  name: string;
  type: string;
  uploadedAt: string;
  size?: number;
}

// Status Configuration - Updated as per requirements
const STATUS_CONFIG: Record<string, { 
  label: string; 
  bgColor: string; 
  textColor: string;
  borderColor: string;
  hoverBg: string;
}> = {
  'AVAILABLE': { 
    label: 'Available', 
    bgColor: 'bg-green-100', 
    textColor: 'text-green-700',
    borderColor: 'border-green-400',
    hoverBg: 'hover:bg-green-200',
  },
  'ON_HOLD': { 
    label: 'On Hold', 
    bgColor: 'bg-amber-100', 
    textColor: 'text-amber-700',
    borderColor: 'border-amber-400',
    hoverBg: 'hover:bg-amber-200',
  },
  'BOOKED': { 
    label: 'Booked', 
    bgColor: 'bg-red-100', 
    textColor: 'text-red-700',
    borderColor: 'border-red-400',
    hoverBg: 'hover:bg-red-200',
  },
  'SOLD': { 
    label: 'Sold', 
    bgColor: 'bg-blue-100', 
    textColor: 'text-blue-700',
    borderColor: 'border-blue-400',
    hoverBg: 'hover:bg-blue-200',
  },
};

const CONFIGURATIONS = [
  { value: 'all', label: 'All BHK Types' },
  { value: '2BHK', label: '2 BHK' },
  { value: '3BHK', label: '3 BHK' },
  { value: '4BHK', label: '4 BHK' },
];

const STATUS_FILTERS = [
  { value: 'all', label: 'All Status' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'ON_HOLD', label: 'On Hold' },
  { value: 'BOOKED', label: 'Booked' },
  { value: 'SOLD', label: 'Sold' },
];

// Format currency
const formatCurrency = (value: number) => {
  if (value >= 10000000) {
    return `₹${(value / 10000000).toFixed(2)}Cr`;
  } else if (value >= 100000) {
    return `₹${(value / 100000).toFixed(2)}L`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
};

// Format area
const formatArea = (value: number) => {
  return `${value.toLocaleString()} sq.ft`;
};

// Format date
const formatDate = (dateStr: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(dateStr));
};

export function InventoryMatrixPage() {
  // State
  const [projects, setProjects] = useState<Project[]>([]);
  const [towers, setTowers] = useState<Tower[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [useRealData, setUseRealData] = useState(false);
  
  // Selections
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [selectedTower, setSelectedTower] = useState<string>('');
  
  // Filters
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterConfig, setFilterConfig] = useState<string>('all');
  
  // Detail modal
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  // Mock data for status history and documents (static, no state needed)
  const statusHistory: StatusHistory[] = [
    { id: '1', status: 'BOOKED', previousStatus: 'AVAILABLE', changedBy: 'John Sales', changedAt: '2024-01-15', reason: 'Customer booking confirmed' },
    { id: '2', status: 'AVAILABLE', previousStatus: 'ON_HOLD', changedBy: 'Admin', changedAt: '2024-01-10', reason: 'Hold released' },
    { id: '3', status: 'ON_HOLD', previousStatus: 'AVAILABLE', changedBy: 'Jane Agent', changedAt: '2024-01-05', reason: 'Customer interested' },
  ];

  const documents: Document[] = [
    { id: '1', name: 'Floor Plan - Type A', type: 'floor_plan', uploadedAt: '2024-01-01', size: 2.5 },
    { id: '2', name: 'Agreement Draft', type: 'agreement', uploadedAt: '2024-01-15', size: 1.2 },
  ];

  // Real-time indicator
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  // Fetch real data from APIs
  const { data: projectsData, isLoading: projectsLoading } = useProjects();
  const { data: inventoryData, isLoading: inventoryLoading } = useInventory({
    projectId: selectedProject || undefined,
    status: filterStatus !== 'all' ? filterStatus : undefined,
    limit: 200
  });

  const loading = projectsLoading || inventoryLoading;

  // Update data when API loads
  useEffect(() => {
    if (projectsData?.projects) {
      setProjects(projectsData.projects);
      if (projectsData.projects.length > 0 && !selectedProject) {
        setSelectedProject(projectsData.projects[0].id);
      }
    }
    if (inventoryData?.properties) {
      setProperties(inventoryData.properties);
      setUseRealData(true);
    }
  }, [projectsData, inventoryData]);

  // Fetch projects on mount
  useEffect(() => {
    fetchProjects();
  }, []);

  // Show loading only on initial load
  if (loading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  // Fetch towers when project changes
  useEffect(() => {
    if (selectedProject) {
      fetchTowers(selectedProject);
    } else {
      setTowers([]);
      setSelectedTower('');
    }
  }, [selectedProject]);

  // Fetch properties when project/tower changes
  useEffect(() => {
    if (selectedProject) {
      fetchProperties();
    }
  }, [selectedProject, selectedTower]);

  // Fetch functions
  const fetchProjects = async () => {
    try {
      const response = await fetch('/api/v1/crud?module=projects');
      const data = await response.json();
      if (data.success) {
        setProjects(data.data || []);
        if (data.data?.length > 0 && !selectedProject) {
          setSelectedProject(data.data[0].id);
        }
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  };

  const fetchTowers = async (projectId: string) => {
    try {
      const response = await fetch(`/api/v1/projects/${projectId}/towers`);
      const data = await response.json();
      if (data.success) {
        setTowers(data.data || []);
        if (data.data?.length > 0) {
          setSelectedTower(data.data[0].id);
        }
      }
    } catch (error) {
      console.error('Error fetching towers:', error);
    }
  };

  const fetchProperties = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('projectId', selectedProject);
      if (selectedTower) {
        params.append('towerId', selectedTower);
      }
      params.append('limit', '500');

      const response = await fetch(`/api/properties?${params.toString()}`);
      const data = await response.json();
      if (data.success) {
        setProperties(data.data || []);
        setLastUpdated(new Date());
      }
    } catch (error) {
      console.error('Error fetching properties:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchProperties();
  };

  // Filter properties
  const filteredProperties = useMemo(() => {
    return properties.filter(prop => {
      // Map database status to display status
      const displayStatus = prop.status === 'BLOCKED' ? 'ON_HOLD' : 
                           prop.status === 'RESERVED' ? 'ON_HOLD' : prop.status;
      
      if (filterStatus !== 'all' && displayStatus !== filterStatus) return false;
      if (filterConfig !== 'all' && prop.configuration !== filterConfig) return false;
      return true;
    });
  }, [properties, filterStatus, filterConfig]);

  // Calculate stats with mapped status
  const stats: MatrixStats = useMemo(() => {
    const base = { total: 0, available: 0, onHold: 0, booked: 0, sold: 0 };
    return properties.reduce((acc, prop) => {
      acc.total++;
      // Map BLOCKED and RESERVED to ON_HOLD for display
      const displayStatus = prop.status === 'BLOCKED' || prop.status === 'RESERVED' ? 'onHold' : 
                           prop.status.toLowerCase() as keyof Omit<MatrixStats, 'total'>;
      if (displayStatus === 'on_hold' || displayStatus === 'onhold') {
        acc.onHold++;
      } else if (displayStatus in acc) {
        acc[displayStatus as keyof Omit<MatrixStats, 'total' | 'onHold'>]++;
      }
      return acc;
    }, base);
  }, [properties]);

  // Build matrix data - 15 floors, 4 units per floor
  const matrixData = useMemo(() => {
    const floors: { floorNumber: number; units: (Property | null)[] }[] = [];
    const totalFloors = 15;
    const unitsPerFloor = 4;

    // Group properties by floor
    const propertiesByFloor: Record<number, Property[]> = {};
    filteredProperties.forEach(prop => {
      const floor = prop.floorNumber;
      if (!propertiesByFloor[floor]) {
        propertiesByFloor[floor] = [];
      }
      propertiesByFloor[floor].push(prop);
    });

    // Sort units within each floor by unit number
    Object.keys(propertiesByFloor).forEach(floor => {
      propertiesByFloor[parseInt(floor)].sort((a, b) => 
        a.unitNumber.localeCompare(b.unitNumber, undefined, { numeric: true })
      );
    });

    // Build floor array from TOP to BOTTOM (Floor 15 → Floor 1)
    for (let floor = totalFloors; floor >= 1; floor--) {
      const floorUnits = propertiesByFloor[floor] || [];
      // Pad or trim to exactly 4 units per floor
      const units: (Property | null)[] = [...floorUnits];
      while (units.length < unitsPerFloor) {
        units.push(null);
      }
      floors.push({
        floorNumber: floor,
        units: units.slice(0, unitsPerFloor),
      });
    }

    return { floors, unitsPerFloor };
  }, [filteredProperties]);

  // Handle unit click
  const handleUnitClick = (property: Property) => {
    setSelectedProperty(property);
    setModalOpen(true);
    setActiveTab('overview');
  };

  // Export function
  const handleExport = () => {
    const csvData = filteredProperties.map(prop => ({
      'Unit Number': prop.unitNumber,
      'Project': prop.project?.name || '',
      'Tower': prop.tower?.name || '',
      'Floor': prop.floorNumber,
      'Configuration': prop.configuration,
      'Type': prop.type,
      'Status': prop.status,
      'Area (sq.ft)': prop.area,
      'Bedrooms': prop.bedrooms || '',
      'Bathrooms': prop.bathrooms || '',
      'Facing': prop.facing || '',
      'Total Price': prop.totalAmount,
      'Price/sq.ft': prop.pricePerSqFt,
    }));

    const headers = Object.keys(csvData[0] || {});
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => headers.map(h => row[h as keyof typeof row] ?? '').join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory-report-${selectedProject}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Get display status (map BLOCKED/RESERVED to ON_HOLD)
  const getDisplayStatus = (status: string): string => {
    if (status === 'BLOCKED' || status === 'RESERVED') return 'ON_HOLD';
    return status;
  };

  // Check if unit matches current filters
  const unitMatchesFilters = (property: Property): boolean => {
    const displayStatus = getDisplayStatus(property.status);
    if (filterStatus !== 'all' && displayStatus !== filterStatus) return false;
    if (filterConfig !== 'all' && property.configuration !== filterConfig) return false;
    return true;
  };

  // Update property status
  const handleUpdateStatus = async (propertyId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/properties/${propertyId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (response.ok) {
        fetchProperties();
        setModalOpen(false);
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  return (
    <TooltipProvider>
      <div className="space-y-6 p-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Grid3X3 className="h-7 w-7" />
              Unit Inventory Grid
            </h1>
            <p className="text-gray-500 mt-1">
              Visual floor-wise unit management
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Clock className="h-4 w-4" />
              <span>Last updated: {lastUpdated.toLocaleTimeString()}</span>
              <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" title="Live" />
            </div>
            <Button onClick={handleExport} disabled={filteredProperties.length === 0}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Stats Dashboard - 5 Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          <Card className="border-l-4 border-l-gray-400">
            <CardContent className="pt-4 pb-3">
              <p className="text-xs font-medium text-gray-500 uppercase">Total Units</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-green-500">
            <CardContent className="pt-4 pb-3">
              <p className="text-xs font-medium text-gray-500 uppercase">Available</p>
              <p className="text-2xl font-bold text-green-600">{stats.available}</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-amber-500">
            <CardContent className="pt-4 pb-3">
              <p className="text-xs font-medium text-gray-500 uppercase">On Hold</p>
              <p className="text-2xl font-bold text-amber-600">{stats.onHold}</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-red-500">
            <CardContent className="pt-4 pb-3">
              <p className="text-xs font-medium text-gray-500 uppercase">Booked</p>
              <p className="text-2xl font-bold text-red-600">{stats.booked}</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="pt-4 pb-3">
              <p className="text-xs font-medium text-gray-500 uppercase">Sold</p>
              <p className="text-2xl font-bold text-blue-600">{stats.sold}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filter Bar */}
        <Card>
          <CardContent className="py-4">
            <div className="flex flex-wrap gap-4 items-end">
              {/* Project Selector */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Project</Label>
                <Select value={selectedProject} onValueChange={setSelectedProject}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map(p => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Tower Selector */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Tower</Label>
                <Select value={selectedTower} onValueChange={setSelectedTower} disabled={!towers.length}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select tower" />
                  </SelectTrigger>
                  <SelectContent>
                    {towers.map(t => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Status Filter */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Status</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_FILTERS.map(s => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* BHK Type Filter */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">BHK Type</Label>
                <Select value={filterConfig} onValueChange={setFilterConfig}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    {CONFIGURATIONS.map(c => (
                      <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button variant="outline" onClick={handleRefresh} disabled={refreshing}>
                <Loader2 className={cn("h-4 w-4 mr-2", refreshing && "animate-spin")} />
                Refresh
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Legend */}
        <Card>
          <CardContent className="py-3">
            <div className="flex flex-wrap items-center gap-6">
              <span className="text-sm font-medium text-gray-500">Legend:</span>
              {Object.entries(STATUS_CONFIG).map(([status, config]) => (
                <div key={status} className="flex items-center gap-2">
                  <div className={cn(
                    'w-5 h-5 rounded border-2',
                    config.bgColor,
                    config.borderColor
                  )} />
                  <span className="text-sm font-medium">{config.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* The Grid - Main Feature */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Layers className="h-5 w-5" />
              Floor-wise Unit Matrix
            </CardTitle>
            <CardDescription>
              Click on any unit to view details. Floors shown from top to bottom.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
              </div>
            ) : !selectedProject ? (
              <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                <Building className="h-12 w-12 mb-2 opacity-50" />
                <p>Select a project to view inventory grid</p>
              </div>
            ) : (
              <ScrollArea className="w-full">
                <div className="min-w-[700px]">
                  {/* Column Headers */}
                  <div className="flex border-b-2 bg-gray-100 dark:bg-gray-800 sticky top-0 z-10">
                    <div className="w-16 p-3 font-bold text-center border-r bg-gray-200 dark:bg-gray-700">
                      Floor
                    </div>
                    {[1, 2, 3, 4].map(idx => (
                      <div 
                        key={idx} 
                        className="flex-1 p-3 text-center font-bold border-r last:border-r-0"
                      >
                        Unit {idx}
                      </div>
                    ))}
                  </div>

                  {/* Floor Rows - 15 floors from top to bottom */}
                  {matrixData.floors.map((floor) => (
                    <div key={floor.floorNumber} className="flex border-b">
                      {/* Floor Label */}
                      <div className="w-16 p-3 text-center font-bold border-r bg-gray-50 dark:bg-gray-800 flex items-center justify-center text-lg">
                        {floor.floorNumber}
                      </div>
                      
                      {/* Units */}
                      <div className="flex-1 flex">
                        {floor.units.map((unit, idx) => {
                          if (!unit) {
                            return (
                              <div 
                                key={`empty-${idx}`}
                                className="flex-1 p-2 border-r last:border-r-0"
                              >
                                <div className="h-24 rounded-md border-2 border-dashed border-gray-200 bg-gray-50 flex items-center justify-center text-gray-400 text-xs">
                                  No Unit
                                </div>
                              </div>
                            );
                          }

                          const displayStatus = getDisplayStatus(unit.status);
                          const statusConfig = STATUS_CONFIG[displayStatus];
                          const matchesFilters = unitMatchesFilters(unit);
                          const customerName = unit.booking?.customer?.name || unit.customer?.name;

                          return (
                            <div key={unit.id} className="flex-1 p-2 border-r last:border-r-0">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    onClick={() => handleUnitClick(unit)}
                                    className={cn(
                                      'w-full h-24 rounded-md border-2 text-left p-2 transition-all duration-200',
                                      'flex flex-col justify-between',
                                      statusConfig?.bgColor,
                                      statusConfig?.textColor,
                                      statusConfig?.borderColor,
                                      statusConfig?.hoverBg,
                                      'hover:scale-105 hover:shadow-lg',
                                      'cursor-pointer',
                                      !matchesFilters && 'opacity-40'
                                    )}
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-sm">{unit.unitNumber}</span>
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/50">
                                        {unit.configuration}
                                      </span>
                                    </div>
                                    <div className="space-y-0.5">
                                      <div className="text-xs font-semibold">
                                        {formatCurrency(unit.totalAmount)}
                                      </div>
                                      {customerName && (
                                        <div className="text-[10px] truncate flex items-center gap-1">
                                          <User className="h-3 w-3" />
                                          {customerName}
                                        </div>
                                      )}
                                    </div>
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="w-72 p-0">
                                  <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl border p-4">
                                    <div className="flex items-center justify-between mb-3">
                                      <span className="font-bold text-lg">{unit.unitNumber}</span>
                                      <Badge className={cn(statusConfig?.bgColor, statusConfig?.textColor)}>
                                        {statusConfig?.label}
                                      </Badge>
                                    </div>
                                    <Separator className="mb-3" />
                                    <div className="grid grid-cols-2 gap-2 text-sm">
                                      <div>
                                        <span className="text-gray-500">Type:</span>
                                        <span className="ml-1 font-medium">{unit.configuration}</span>
                                      </div>
                                      <div>
                                        <span className="text-gray-500">Floor:</span>
                                        <span className="ml-1 font-medium">{unit.floorNumber}</span>
                                      </div>
                                      <div>
                                        <span className="text-gray-500">Carpet:</span>
                                        <span className="ml-1 font-medium">{formatArea(unit.carpetArea || unit.area)}</span>
                                      </div>
                                      <div>
                                        <span className="text-gray-500">Super Built-Up:</span>
                                        <span className="ml-1 font-medium">{formatArea(unit.superBuiltUpArea || unit.area)}</span>
                                      </div>
                                      <div>
                                        <span className="text-gray-500">Facing:</span>
                                        <span className="ml-1 font-medium">{unit.facing || 'N/A'}</span>
                                      </div>
                                      <div>
                                        <span className="text-gray-500">Base Rate:</span>
                                        <span className="ml-1 font-medium">₹{unit.baseRate || unit.pricePerSqFt}/sq.ft</span>
                                      </div>
                                    </div>
                                    <Separator className="my-3" />
                                    <div className="flex justify-between items-center">
                                      <span className="text-gray-500 text-sm">Total Value:</span>
                                      <span className="font-bold text-green-600 text-lg">
                                        {formatCurrency(unit.totalAmount)}
                                      </span>
                                    </div>
                                    {customerName && (
                                      <div className="mt-2 pt-2 border-t">
                                        <span className="text-gray-500 text-sm">Customer:</span>
                                        <span className="ml-1 font-medium">{customerName}</span>
                                      </div>
                                    )}
                                  </div>
                                </TooltipContent>
                              </Tooltip>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* Unit Detail Modal */}
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl flex items-center gap-3">
                    {selectedProperty?.unitNumber}
                    {selectedProperty && (
                      <Badge className={cn(
                        STATUS_CONFIG[getDisplayStatus(selectedProperty.status)]?.bgColor,
                        STATUS_CONFIG[getDisplayStatus(selectedProperty.status)]?.textColor,
                        'text-sm px-3 py-1'
                      )}>
                        {STATUS_CONFIG[getDisplayStatus(selectedProperty.status)]?.label}
                      </Badge>
                    )}
                  </DialogTitle>
                  <DialogDescription className="mt-1">
                    {selectedProperty?.project?.name} • {selectedProperty?.tower?.name || 'Standalone'} • {selectedProperty?.configuration}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden flex flex-col">
              <TabsList className="grid grid-cols-5 w-full">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="pricing">Pricing</TabsTrigger>
                <TabsTrigger value="history">Status History</TabsTrigger>
                <TabsTrigger value="documents">Documents</TabsTrigger>
                <TabsTrigger value="floorplan">Floor Plan</TabsTrigger>
              </TabsList>

              <ScrollArea className="flex-1 mt-4">
                {/* Overview Tab */}
                <TabsContent value="overview" className="mt-0 space-y-4">
                  {selectedProperty && (
                    <>
                      {/* Quick Stats */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <Card>
                          <CardContent className="pt-4 pb-3 text-center">
                            <Bed className="h-5 w-5 mx-auto mb-1 text-gray-400" />
                            <p className="text-xs text-gray-500">Configuration</p>
                            <p className="font-bold">{selectedProperty.configuration}</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardContent className="pt-4 pb-3 text-center">
                            <Layers className="h-5 w-5 mx-auto mb-1 text-gray-400" />
                            <p className="text-xs text-gray-500">Floor</p>
                            <p className="font-bold">{selectedProperty.floorNumber}</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardContent className="pt-4 pb-3 text-center">
                            <Maximize className="h-5 w-5 mx-auto mb-1 text-gray-400" />
                            <p className="text-xs text-gray-500">Carpet Area</p>
                            <p className="font-bold">{formatArea(selectedProperty.carpetArea || selectedProperty.area)}</p>
                          </CardContent>
                        </Card>
                        <Card>
                          <CardContent className="pt-4 pb-3 text-center">
                            <Compass className="h-5 w-5 mx-auto mb-1 text-gray-400" />
                            <p className="text-xs text-gray-500">Facing</p>
                            <p className="font-bold">{selectedProperty.facing || 'N/A'}</p>
                          </CardContent>
                        </Card>
                      </div>

                      {/* Specifications */}
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base">Specifications</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div className="flex justify-between py-2 border-b">
                              <span className="text-gray-500">Property Type</span>
                              <span className="font-medium">{selectedProperty.type}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                              <span className="text-gray-500">Super Built-Up</span>
                              <span className="font-medium">{formatArea(selectedProperty.superBuiltUpArea || selectedProperty.area)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                              <span className="text-gray-500">Bedrooms</span>
                              <span className="font-medium">{selectedProperty.bedrooms || '-'}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                              <span className="text-gray-500">Bathrooms</span>
                              <span className="font-medium">{selectedProperty.bathrooms || '-'}</span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Features */}
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base">Features & Amenities</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="flex flex-wrap gap-2">
                            {['Modular Kitchen', 'Power Backup', 'Reserved Parking', 'Club House Access', 'Swimming Pool', 'Gym', 'Garden', 'Security'].map((feature, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                {feature}
                              </Badge>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      {/* Customer Info (if booked/sold) */}
                      {selectedProperty.booking?.customer && (
                        <Card className="border-blue-200 bg-blue-50">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-base flex items-center gap-2">
                              <User className="h-4 w-4" />
                              Customer Information
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="grid grid-cols-2 gap-3 text-sm">
                              <div className="flex items-center gap-2">
                                <User className="h-4 w-4 text-gray-400" />
                                <span className="font-medium">{selectedProperty.booking.customer.name}</span>
                              </div>
                              {selectedProperty.booking.customer.phone && (
                                <div className="flex items-center gap-2">
                                  <Phone className="h-4 w-4 text-gray-400" />
                                  <span>{selectedProperty.booking.customer.phone}</span>
                                </div>
                              )}
                              {selectedProperty.booking.customer.email && (
                                <div className="flex items-center gap-2 col-span-2">
                                  <Mail className="h-4 w-4 text-gray-400" />
                                  <span>{selectedProperty.booking.customer.email}</span>
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </>
                  )}
                </TabsContent>

                {/* Pricing Tab */}
                <TabsContent value="pricing" className="mt-0 space-y-4">
                  {selectedProperty && (
                    <>
                      {/* Price Breakdown */}
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex items-center gap-2">
                            <IndianRupee className="h-4 w-4" />
                            Price Breakdown
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            <div className="flex justify-between py-2 border-b">
                              <span className="text-gray-500">Base Price</span>
                              <span className="font-medium">{formatCurrency(selectedProperty.basePrice)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                              <span className="text-gray-500">Current Price</span>
                              <span className="font-medium">{formatCurrency(selectedProperty.currentPrice)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                              <span className="text-gray-500">Price per sq.ft</span>
                              <span className="font-medium">₹{selectedProperty.pricePerSqFt.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                              <span className="text-gray-500">GST (5%)</span>
                              <span className="font-medium">{formatCurrency(selectedProperty.totalAmount * 0.05)}</span>
                            </div>
                            <div className="flex justify-between py-3 bg-green-50 dark:bg-green-900/20 rounded-lg px-3 -mx-3">
                              <span className="font-bold text-green-700 dark:text-green-400">Total Amount</span>
                              <span className="font-bold text-green-700 dark:text-green-400 text-xl">
                                {formatCurrency(selectedProperty.totalAmount * 1.05)}
                              </span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Payment Schedule */}
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex items-center gap-2">
                            <CreditCard className="h-4 w-4" />
                            Payment Schedule
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            {[
                              { milestone: 'Booking Amount', percent: 10, status: 'paid' },
                              { milestone: 'Within 30 Days', percent: 20, status: 'pending' },
                              { milestone: 'Within 60 Days', percent: 20, status: 'pending' },
                              { milestone: 'Within 90 Days', percent: 20, status: 'pending' },
                              { milestone: 'On Possession', percent: 30, status: 'pending' },
                            ].map((payment, idx) => {
                              const amount = selectedProperty.totalAmount * (payment.percent / 100);
                              return (
                                <div key={idx} className="flex items-center justify-between py-2 border-b last:border-0">
                                  <div className="flex items-center gap-3">
                                    {payment.status === 'paid' ? (
                                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                                    ) : (
                                      <Clock className="h-4 w-4 text-gray-400" />
                                    )}
                                    <div>
                                      <span className="font-medium">{payment.milestone}</span>
                                      <span className="text-gray-500 text-sm ml-2">({payment.percent}%)</span>
                                    </div>
                                  </div>
                                  <span className="font-semibold">{formatCurrency(amount)}</span>
                                </div>
                              );
                            })}
                          </div>
                        </CardContent>
                      </Card>
                    </>
                  )}
                </TabsContent>

                {/* Status History Tab */}
                <TabsContent value="history" className="mt-0 space-y-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2">
                        <History className="h-4 w-4" />
                        Status Changes
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="relative">
                        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200" />
                        <div className="space-y-4">
                          {statusHistory.map((history, idx) => (
                            <div key={history.id} className="relative pl-10">
                              <div className="absolute left-2 w-4 h-4 rounded-full bg-blue-500 border-2 border-white" />
                              <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="font-medium">{history.status}</span>
                                  <span className="text-xs text-gray-500">{formatDate(history.changedAt)}</span>
                                </div>
                                <p className="text-sm text-gray-500">
                                  Changed from {history.previousStatus} by {history.changedBy}
                                </p>
                                {history.reason && (
                                  <p className="text-sm text-gray-600 mt-1 italic">
                                    "{history.reason}"
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Documents Tab */}
                <TabsContent value="documents" className="mt-0 space-y-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Unit Documents
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {documents.map((doc) => (
                          <div key={doc.id} className="flex items-center justify-between py-3 border-b last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800 rounded px-2 -mx-2">
                            <div className="flex items-center gap-3">
                              <FileText className="h-5 w-5 text-blue-500" />
                              <div>
                                <span className="font-medium">{doc.name}</span>
                                <p className="text-xs text-gray-500">
                                  {doc.size} MB • {formatDate(doc.uploadedAt)}
                                </p>
                              </div>
                            </div>
                            <Button variant="ghost" size="sm">
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Floor Plan Tab */}
                <TabsContent value="floorplan" className="mt-0 space-y-4">
                  <FloorPlanViewerComponent 
                    configuration={selectedProperty?.configuration?.replace(' ', '') || '3BHK'}
                    unitNumber={selectedProperty?.unitNumber || 'A-404'}
                    facing={selectedProperty?.facing || 'East'}
                  />
                </TabsContent>
              </ScrollArea>
            </Tabs>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4 border-t mt-4">
              <Button 
                className="flex-1"
                disabled={selectedProperty?.status !== 'AVAILABLE'}
                onClick={() => selectedProperty && handleUpdateStatus(selectedProperty.id, 'BOOKED')}
              >
                <Bookmark className="h-4 w-4 mr-2" />
                Book Unit
              </Button>
              <Button 
                variant="outline"
                className="flex-1"
                disabled={selectedProperty?.status !== 'AVAILABLE'}
                onClick={() => selectedProperty && handleUpdateStatus(selectedProperty.id, 'BLOCKED')}
              >
                <Ban className="h-4 w-4 mr-2" />
                Block Unit
              </Button>
              <Button 
                variant="secondary"
                className="flex-1"
              >
                <Eye className="h-4 w-4 mr-2" />
                Update Status
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}

export default InventoryMatrixPage;
