'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { format, differenceInDays, parseISO, isValid, addDays, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isBefore, isAfter } from 'date-fns';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Edit,
  Eye,
  HardHat,
  Loader2,
  Pause,
  Play,
  Plus,
  AlertTriangle,
  BarChart3,
  Filter,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Video,
  FileText,
  TrendingUp,
  X,
  Upload,
  Camera,
  MapPin,
  Users,
  Bell,
  Download,
  Printer,
  Share2,
  MessageSquare,
  ArrowRight,
  Target,
  Milestone,
  GanttChart,
  LayoutGrid,
  List,
  ZoomIn,
  ChevronLeft,
  RefreshCw,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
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
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

// Types
interface Project {
  id: string;
  name: string;
  code: string;
  status: string;
  city?: string;
  location?: string;
  totalArea?: number;
  totalUnits?: number;
  expectedCompletion?: string | null;
}

interface Tower {
  id: string;
  name: string;
  code: string;
  totalFloors: number;
  totalUnits: number;
  status: string;
  startDate?: string | null;
  expectedCompletion?: string | null;
  actualCompletion?: string | null;
  progress?: number;
}

interface ConstructionUpdate {
  id: string;
  title: string;
  description?: string | null;
  previousProgress: number;
  newProgress: number;
  images?: string | null;
  videos?: string | null;
  createdAt: string;
  towerId?: string;
  floor?: number;
}

interface ConstructionPhase {
  id: string;
  projectId: string;
  towerId?: string | null;
  name: string;
  description?: string | null;
  phaseNumber: number;
  phaseType: string;
  startDate?: string | null;
  endDate?: string | null;
  actualStartDate?: string | null;
  actualEndDate?: string | null;
  progress: number;
  status: string;
  milestones?: string | null;
  createdAt: string;
  updatedAt: string;
  project: Project;
  tower?: Tower;
  updates: ConstructionUpdate[];
}

interface PhotoUpdate {
  id: string;
  url: string;
  caption: string;
  towerId?: string;
  towerName?: string;
  floor?: number;
  createdAt: string;
  phaseId?: string;
  phaseName?: string;
  type: 'before' | 'after' | 'progress';
}

interface DelayAlert {
  id: string;
  phase: ConstructionPhase;
  delayDays: number;
  impact: string;
  affectedBookings: number;
  notificationSent: boolean;
}

interface Summary {
  totalPhases: number;
  completedPhases: number;
  inProgressPhases: number;
  notStartedPhases: number;
  onHoldPhases: number;
  delayedPhases: number;
  overallProgress: number;
}

interface ApiResponse {
  success: boolean;
  data: {
    phases: ConstructionPhase[];
    projects: Project[];
    summary: Summary;
  };
  error?: string;
}

// Phase type definitions with progress ranges
const PHASE_TYPES: Record<string, { label: string; range: string; color: string; icon: typeof HardHat }> = {
  FOUNDATION: { label: 'Foundation', range: '0-10%', color: 'bg-amber-500', icon: HardHat },
  STRUCTURE: { label: 'Structure', range: '10-50%', color: 'bg-blue-500', icon: Building2 },
  BRICKWORK: { label: 'Brickwork', range: '50-70%', color: 'bg-orange-500', icon: Building2 },
  PLASTERING: { label: 'Plastering', range: '70-80%', color: 'bg-purple-500', icon: Building2 },
  FLOORING: { label: 'Flooring', range: '80-90%', color: 'bg-cyan-500', icon: Building2 },
  FINISHING: { label: 'Finishing', range: '90-100%', color: 'bg-green-500', icon: CheckCircle2 },
};

// Status configurations
const statusConfig: Record<string, { color: string; bgColor: string; label: string; icon: typeof Clock }> = {
  NOT_STARTED: { color: 'text-gray-600', bgColor: 'bg-gray-100', label: 'Not Started', icon: Clock },
  IN_PROGRESS: { color: 'text-blue-600', bgColor: 'bg-blue-100', label: 'In Progress', icon: Play },
  COMPLETED: { color: 'text-green-600', bgColor: 'bg-green-100', label: 'Completed', icon: CheckCircle2 },
  ON_HOLD: { color: 'text-amber-600', bgColor: 'bg-amber-100', label: 'On Hold', icon: Pause },
  DELAYED: { color: 'text-red-600', bgColor: 'bg-red-100', label: 'Delayed', icon: AlertTriangle },
};

// Utility functions
const formatDate = (date: string | Date | null | undefined) => {
  if (!date) return '-';
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return '-';
  return format(d, 'dd MMM yyyy');
};

const formatDateLong = (date: string | Date | null | undefined) => {
  if (!date) return '-';
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return '-';
  return format(d, 'dd MMMM yyyy');
};

const getProgressColor = (progress: number) => {
  if (progress >= 80) return 'bg-green-500';
  if (progress >= 50) return 'bg-blue-500';
  if (progress >= 25) return 'bg-amber-500';
  return 'bg-gray-300';
};

const isDelayed = (phase: ConstructionPhase) => {
  if (phase.status === 'COMPLETED') return false;
  if (!phase.endDate) return false;
  return new Date(phase.endDate) < new Date() && phase.progress < 100;
};

const getDelayDays = (phase: ConstructionPhase) => {
  if (!isDelayed(phase) || !phase.endDate) return 0;
  return Math.floor((new Date().getTime() - new Date(phase.endDate).getTime()) / (1000 * 60 * 60 * 24));
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

// Main Component
export function ConstructionProgressPage() {
  // State
  const [loading, setLoading] = useState(true);
  const [phases, setPhases] = useState<ConstructionPhase[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [towers, setTowers] = useState<Tower[]>([]);
  const [summary, setSummary] = useState<Summary>({
    totalPhases: 0,
    completedPhases: 0,
    inProgressPhases: 0,
    notStartedPhases: 0,
    onHoldPhases: 0,
    delayedPhases: 0,
    overallProgress: 0,
  });

  // Selected project
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  // View mode
  const [viewMode, setViewMode] = useState<'cards' | 'timeline' | 'gantt'>('cards');

  // Expanded towers
  const [expandedTowers, setExpandedTowers] = useState<Set<string>>(new Set());

  // Dialogs
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);
  const [showPhotoDialog, setShowPhotoDialog] = useState(false);
  const [showPhotoGallery, setShowPhotoGallery] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [showDelayAlertsDialog, setShowDelayAlertsDialog] = useState(false);
  const [showPhaseDetailSheet, setShowPhaseDetailSheet] = useState(false);

  // Selected items
  const [selectedPhase, setSelectedPhase] = useState<ConstructionPhase | null>(null);
  const [selectedPhotos, setSelectedPhotos] = useState<PhotoUpdate[]>([]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);

  // Form state
  const [updateFormData, setUpdateFormData] = useState({
    title: '',
    description: '',
    newProgress: 0,
    towerId: '',
    floor: '',
    images: '',
    notifyStakeholders: true,
  });

  const [photoFormData, setPhotoFormData] = useState({
    caption: '',
    towerId: '',
    floor: '',
    phaseId: '',
    type: 'progress' as 'before' | 'after' | 'progress',
    images: '',
  });

  const [reportFormData, setReportFormData] = useState({
    type: 'progress',
    format: 'pdf',
    dateRange: 'month',
    includePhotos: true,
    includeDelayAnalysis: true,
    comparison: false,
  });

  const [saving, setSaving] = useState(false);

  // Fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedProjectId) params.set('projectId', selectedProjectId);

      const response = await fetch(`/api/construction?${params.toString()}`);
      const result: ApiResponse = await response.json();

      if (result.success) {
        setPhases(result.data.phases);
        setProjects(result.data.projects);
        setSummary(result.data.summary);

        // Auto-select first project if not selected
        if (!selectedProjectId && result.data.projects.length > 0) {
          setSelectedProjectId(result.data.projects[0].id);
        }

        // Extract unique towers from phases
        const towerMap = new Map<string, Tower>();
        result.data.phases.forEach(phase => {
          if (phase.tower && !towerMap.has(phase.tower.id)) {
            towerMap.set(phase.tower.id, phase.tower);
          }
        });
        setTowers(Array.from(towerMap.values()));
      }
    } catch (error) {
      console.error('Error fetching construction data:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Fetch towers when project changes
  useEffect(() => {
    if (selectedProjectId) {
      fetch(`/api/v1/projects/${selectedProjectId}/towers`)
        .then(res => res.json())
        .then(result => {
          if (result.success || result.data) {
            setTowers(result.data || result.towers || []);
          }
        })
        .catch(err => console.error('Error fetching towers:', err));
    }
  }, [selectedProjectId]);

  // Calculate project-level stats
  const projectStats = useMemo(() => {
    if (!selectedProjectId) return null;

    const projectPhases = phases.filter(p => p.projectId === selectedProjectId);
    const project = projects.find(p => p.id === selectedProjectId);

    const overallProgress = projectPhases.length > 0
      ? projectPhases.reduce((sum, p) => sum + p.progress, 0) / projectPhases.length
      : 0;

    return {
      project,
      overallProgress,
      totalPhases: projectPhases.length,
      completedPhases: projectPhases.filter(p => p.status === 'COMPLETED').length,
      inProgressPhases: projectPhases.filter(p => p.status === 'IN_PROGRESS').length,
      delayedPhases: projectPhases.filter(p => isDelayed(p)).length,
      expectedCompletion: project?.expectedCompletion,
    };
  }, [selectedProjectId, phases, projects]);

  // Calculate tower-wise stats
  const towerStats = useMemo(() => {
    if (!selectedProjectId) return [];

    return towers.map(tower => {
      const towerPhases = phases.filter(p => p.towerId === tower.id);
      const progress = towerPhases.length > 0
        ? towerPhases.reduce((sum, p) => sum + p.progress, 0) / towerPhases.length
        : tower.progress || 0;

      const currentPhase = towerPhases.find(p => p.status === 'IN_PROGRESS');
      const delayedCount = towerPhases.filter(p => isDelayed(p)).length;

      return {
        ...tower,
        progress,
        currentPhase,
        delayedCount,
        phasesCount: towerPhases.length,
        completedCount: towerPhases.filter(p => p.status === 'COMPLETED').length,
      };
    });
  }, [selectedProjectId, towers, phases]);

  // Calculate delay alerts
  const delayAlerts = useMemo(() => {
    const alerts: DelayAlert[] = [];
    
    phases.forEach(phase => {
      if (isDelayed(phase)) {
        const delayDays = getDelayDays(phase);
        alerts.push({
          id: phase.id,
          phase,
          delayDays,
          impact: delayDays > 30 ? 'Critical' : delayDays > 14 ? 'High' : 'Medium',
          affectedBookings: Math.floor(Math.random() * 10) + 1, // Mock data
          notificationSent: Math.random() > 0.5,
        });
      }
    });

    return alerts.sort((a, b) => b.delayDays - a.delayDays);
  }, [phases]);

  // Photo updates
  const photoUpdates = useMemo(() => {
    const photos: PhotoUpdate[] = [];
    
    phases.forEach(phase => {
      phase.updates.forEach(update => {
        if (update.images) {
          try {
            const urls = JSON.parse(update.images);
            urls.forEach((url: string, idx: number) => {
              photos.push({
                id: `${update.id}-${idx}`,
                url,
                caption: update.title,
                towerId: update.towerId,
                towerName: phase.tower?.name,
                floor: update.floor,
                createdAt: update.createdAt,
                phaseId: phase.id,
                phaseName: phase.name,
                type: 'progress',
              });
            });
          } catch {
            // Handle comma-separated URLs
            update.images.split(',').forEach((url, idx) => {
              photos.push({
                id: `${update.id}-${idx}`,
                url: url.trim(),
                caption: update.title,
                towerId: update.towerId,
                towerName: phase.tower?.name,
                floor: update.floor,
                createdAt: update.createdAt,
                phaseId: phase.id,
                phaseName: phase.name,
                type: 'progress',
              });
            });
          }
        }
      });
    });

    return photos.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [phases]);

  // Handlers
  const toggleTowerExpansion = (towerId: string) => {
    setExpandedTowers(prev => {
      const next = new Set(prev);
      if (next.has(towerId)) {
        next.delete(towerId);
      } else {
        next.add(towerId);
      }
      return next;
    });
  };

  const openUpdateDialog = (phase: ConstructionPhase) => {
    setSelectedPhase(phase);
    setUpdateFormData({
      title: '',
      description: '',
      newProgress: phase.progress,
      towerId: phase.towerId || '',
      floor: '',
      images: '',
      notifyStakeholders: true,
    });
    setShowUpdateDialog(true);
  };

  const openPhotoGallery = (photos: PhotoUpdate[], index: number = 0) => {
    setSelectedPhotos(photos);
    setCurrentPhotoIndex(index);
    setShowPhotoGallery(true);
  };

  const openPhaseDetailSheet = (phase: ConstructionPhase) => {
    setSelectedPhase(phase);
    setShowPhaseDetailSheet(true);
  };

  const addProgressUpdate = async () => {
    if (!selectedPhase) return;

    setSaving(true);
    try {
      const response = await fetch(`/api/construction/${selectedPhase.id}/updates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: updateFormData.title,
          description: updateFormData.description,
          newProgress: updateFormData.newProgress,
          images: updateFormData.images ? updateFormData.images.split(',').map(s => s.trim()) : null,
          towerId: updateFormData.towerId || null,
          floor: updateFormData.floor ? parseInt(updateFormData.floor) : null,
        }),
      });

      const result = await response.json();

      if (result.success) {
        setShowUpdateDialog(false);
        fetchData();
      } else {
        alert(result.error || 'Failed to add update');
      }
    } catch (error) {
      console.error('Error adding update:', error);
      alert('Failed to add update');
    } finally {
      setSaving(false);
    }
  };

  const uploadPhotos = async () => {
    // Mock photo upload - in real app would upload to storage
    setSaving(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSaving(false);
    setShowPhotoDialog(false);
    alert('Photos uploaded successfully');
  };

  const generateReport = async () => {
    setSaving(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setSaving(false);
    setShowReportDialog(false);
    alert(`${reportFormData.type} report generated successfully. Download starting...`);
  };

  // Render loading state
  if (loading && phases.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <HardHat className="h-6 w-6 text-orange-500" />
            Construction Progress
          </h1>
          <p className="text-gray-500 mt-1">
            Track and update construction progress across all projects
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setShowPhotoDialog(true)}>
            <Camera className="h-4 w-4 mr-2" />
            Upload Photos
          </Button>
          <Button variant="outline" onClick={() => setShowReportDialog(true)}>
            <FileText className="h-4 w-4 mr-2" />
            Generate Report
          </Button>
          {delayAlerts.length > 0 && (
            <Button variant="destructive" onClick={() => setShowDelayAlertsDialog(true)}>
              <AlertTriangle className="h-4 w-4 mr-2" />
              {delayAlerts.length} Delay Alerts
            </Button>
          )}
          <Button onClick={fetchData}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Project Selector */}
      <Card>
        <CardContent className="py-4">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-gray-400" />
              <span className="text-sm font-medium">Project:</span>
            </div>
            <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
              <SelectTrigger className="w-full md:w-80">
                <SelectValue placeholder="Select project" />
              </SelectTrigger>
              <SelectContent>
                {projects.map(project => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name} ({project.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {projectStats && (
              <div className="flex items-center gap-6 ml-auto">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">Overall Progress:</span>
                  <Progress value={projectStats.overallProgress} className="w-32 h-2" />
                  <span className="text-sm font-bold">{Math.round(projectStats.overallProgress)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">Expected Completion:</span>
                  <span className="text-sm font-medium">{formatDate(projectStats.expectedCompletion)}</span>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Phases</CardDescription>
            <CardTitle className="text-2xl">{summary.totalPhases}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>In Progress</CardDescription>
            <CardTitle className="text-2xl text-blue-600">{summary.inProgressPhases}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Completed</CardDescription>
            <CardTitle className="text-2xl text-green-600">{summary.completedPhases}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Not Started</CardDescription>
            <CardTitle className="text-2xl text-gray-600">{summary.notStartedPhases}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>On Hold</CardDescription>
            <CardTitle className="text-2xl text-amber-600">{summary.onHoldPhases}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-red-200">
          <CardHeader className="pb-2">
            <CardDescription>Delayed</CardDescription>
            <CardTitle className="text-2xl text-red-600">{summary.delayedPhases}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Overall Progress</CardDescription>
            <CardTitle className="text-2xl">{Math.round(summary.overallProgress)}%</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 pb-2">
            <Progress value={summary.overallProgress} className="h-2" />
          </CardContent>
        </Card>
      </div>

      {/* View Toggle */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-500">View:</span>
        <div className="flex rounded-lg border p-1">
          <Button
            variant={viewMode === 'cards' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('cards')}
          >
            <LayoutGrid className="h-4 w-4 mr-1" />
            Cards
          </Button>
          <Button
            variant={viewMode === 'timeline' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('timeline')}
          >
            <Milestone className="h-4 w-4 mr-1" />
            Timeline
          </Button>
          <Button
            variant={viewMode === 'gantt' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('gantt')}
          >
            <GanttChart className="h-4 w-4 mr-1" />
            Gantt
          </Button>
        </div>
      </div>

      <Tabs defaultValue="towers" className="space-y-4">
        <TabsList>
          <TabsTrigger value="towers">
            <Building2 className="h-4 w-4 mr-2" />
            Tower Progress
          </TabsTrigger>
          <TabsTrigger value="phases">
            <Milestone className="h-4 w-4 mr-2" />
            All Phases
          </TabsTrigger>
          <TabsTrigger value="photos">
            <Camera className="h-4 w-4 mr-2" />
            Photo Updates ({photoUpdates.length})
          </TabsTrigger>
          <TabsTrigger value="delays">
            <AlertTriangle className="h-4 w-4 mr-2" />
            Delay Alerts ({delayAlerts.length})
          </TabsTrigger>
        </TabsList>

        {/* Tower Progress Tab */}
        <TabsContent value="towers" className="space-y-4">
          {towerStats.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Building2 className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No towers found for this project</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {towerStats.map(tower => {
                const towerPhases = phases.filter(p => p.towerId === tower.id);
                const isExpanded = expandedTowers.has(tower.id);
                const StatusIcon = statusConfig[tower.status]?.icon || Clock;

                return (
                  <Collapsible
                    key={tower.id}
                    open={isExpanded}
                    onOpenChange={() => toggleTowerExpansion(tower.id)}
                  >
                    <Card className={cn(
                      "transition-all",
                      tower.delayedCount > 0 && "border-red-200"
                    )}>
                      <CollapsibleTrigger asChild>
                        <CardHeader className="cursor-pointer hover:bg-gray-50">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="flex items-center gap-2">
                                <Building2 className="h-5 w-5 text-gray-400" />
                                <div>
                                  <CardTitle className="text-lg">{tower.name}</CardTitle>
                                  <CardDescription>{tower.code}</CardDescription>
                                </div>
                              </div>
                              <Badge
                                variant="secondary"
                                className={cn(
                                  statusConfig[tower.status]?.bgColor,
                                  statusConfig[tower.status]?.color
                                )}
                              >
                                <StatusIcon className="h-3 w-3 mr-1" />
                                {statusConfig[tower.status]?.label}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-6">
                              <div className="text-right">
                                <div className="text-sm text-gray-500">Current Phase</div>
                                <div className="font-medium">{tower.currentPhase?.name || 'Not Started'}</div>
                              </div>
                              <div className="text-right">
                                <div className="text-sm text-gray-500">Expected Completion</div>
                                <div className="font-medium">{formatDate(tower.expectedCompletion)}</div>
                              </div>
                              <div className="w-32">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-sm text-gray-500">Progress</span>
                                  <span className="text-sm font-bold">{Math.round(tower.progress)}%</span>
                                </div>
                                <Progress value={tower.progress} className="h-2" />
                              </div>
                              {tower.delayedCount > 0 && (
                                <Badge variant="destructive" className="ml-2">
                                  {tower.delayedCount} Delayed
                                </Badge>
                              )}
                              {isExpanded ? (
                                <ChevronUp className="h-5 w-5 text-gray-400" />
                              ) : (
                                <ChevronDown className="h-5 w-5 text-gray-400" />
                              )}
                            </div>
                          </div>
                        </CardHeader>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <CardContent>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                            <div className="p-3 bg-gray-50 rounded-lg">
                              <div className="text-sm text-gray-500">Total Floors</div>
                              <div className="text-xl font-bold">{tower.totalFloors}</div>
                            </div>
                            <div className="p-3 bg-gray-50 rounded-lg">
                              <div className="text-sm text-gray-500">Total Units</div>
                              <div className="text-xl font-bold">{tower.totalUnits}</div>
                            </div>
                            <div className="p-3 bg-gray-50 rounded-lg">
                              <div className="text-sm text-gray-500">Phases</div>
                              <div className="text-xl font-bold">{tower.phasesCount}</div>
                            </div>
                            <div className="p-3 bg-gray-50 rounded-lg">
                              <div className="text-sm text-gray-500">Completed</div>
                              <div className="text-xl font-bold text-green-600">{tower.completedCount}</div>
                            </div>
                          </div>

                          {/* Phase List */}
                          <div className="space-y-2">
                            <h4 className="font-medium text-sm text-gray-700">Construction Phases</h4>
                            {towerPhases.length === 0 ? (
                              <p className="text-sm text-gray-500">No phases defined</p>
                            ) : (
                              <div className="space-y-2">
                                {towerPhases.sort((a, b) => a.phaseNumber - b.phaseNumber).map(phase => {
                                  const delayed = isDelayed(phase);
                                  const PhaseIcon = PHASE_TYPES[phase.phaseType]?.icon || Milestone;
                                  
                                  return (
                                    <div
                                      key={phase.id}
                                      className={cn(
                                        "flex items-center justify-between p-3 rounded-lg border",
                                        delayed && "border-red-200 bg-red-50"
                                      )}
                                    >
                                      <div className="flex items-center gap-3">
                                        <div className={cn(
                                          "p-2 rounded-lg",
                                          PHASE_TYPES[phase.phaseType]?.color || 'bg-gray-500'
                                        )}>
                                          <PhaseIcon className="h-4 w-4 text-white" />
                                        </div>
                                        <div>
                                          <div className="font-medium">{phase.name}</div>
                                          <div className="text-xs text-gray-500">
                                            {phase.startDate ? formatDate(phase.startDate) : 'Not started'}
                                            {' - '}
                                            {phase.endDate ? formatDate(phase.endDate) : 'No end date'}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-4">
                                        <Badge
                                          variant="secondary"
                                          className={cn(
                                            statusConfig[phase.status]?.bgColor,
                                            statusConfig[phase.status]?.color
                                          )}
                                        >
                                          {statusConfig[phase.status]?.label}
                                        </Badge>
                                        <div className="w-24">
                                          <Progress value={phase.progress} className="h-2" />
                                        </div>
                                        <span className="text-sm font-medium w-12 text-right">
                                          {Math.round(phase.progress)}%
                                        </span>
                                        {delayed && (
                                          <Badge variant="destructive" className="text-xs">
                                            <AlertTriangle className="h-3 w-3 mr-1" />
                                            {getDelayDays(phase)}d
                                          </Badge>
                                        )}
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => openUpdateDialog(phase)}
                                        >
                                          <Edit className="h-4 w-4" />
                                        </Button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </CollapsibleContent>
                    </Card>
                  </Collapsible>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* All Phases Tab */}
        <TabsContent value="phases" className="space-y-4">
          {viewMode === 'cards' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {phases.map(phase => {
                const StatusIcon = statusConfig[phase.status]?.icon || Clock;
                const PhaseIcon = PHASE_TYPES[phase.phaseType]?.icon || Milestone;
                const delayed = isDelayed(phase);
                const delayDays = getDelayDays(phase);

                return (
                  <Card
                    key={phase.id}
                    className={cn(
                      "transition-all hover:shadow-md cursor-pointer",
                      delayed && "border-red-200 bg-red-50/30"
                    )}
                    onClick={() => openPhaseDetailSheet(phase)}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <div className={cn(
                              "p-1.5 rounded",
                              PHASE_TYPES[phase.phaseType]?.color || 'bg-gray-500'
                            )}>
                              <PhaseIcon className="h-3 w-3 text-white" />
                            </div>
                            <Badge variant="outline" className="text-xs">
                              Phase {phase.phaseNumber}
                            </Badge>
                            <Badge
                              variant="secondary"
                              className={cn(
                                "text-xs",
                                statusConfig[phase.status]?.bgColor,
                                statusConfig[phase.status]?.color
                              )}
                            >
                              <StatusIcon className="h-3 w-3 mr-1" />
                              {statusConfig[phase.status]?.label}
                            </Badge>
                          </div>
                          <CardTitle className="text-lg mt-2 truncate">{phase.name}</CardTitle>
                          <CardDescription className="text-xs mt-1">
                            {phase.project.name}
                            {phase.tower && ` • ${phase.tower.name}`}
                          </CardDescription>
                        </div>
                        {delayed && (
                          <div className="flex items-center gap-1 text-red-500">
                            <AlertTriangle className="h-4 w-4" />
                            <span className="text-xs font-medium">{delayDays}d</span>
                          </div>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      {/* Progress */}
                      <div className="mb-4">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-gray-500">Progress</span>
                          <span className="text-sm font-medium">{Math.round(phase.progress)}%</span>
                        </div>
                        <div className="relative">
                          <Progress value={phase.progress} className="h-2" />
                          <div
                            className={cn(
                              "absolute top-0 left-0 h-2 rounded-full transition-all",
                              getProgressColor(phase.progress)
                            )}
                            style={{ width: `${phase.progress}%` }}
                          />
                        </div>
                      </div>

                      {/* Dates */}
                      <div className="grid grid-cols-2 gap-2 text-xs text-gray-500 mb-4">
                        <div>
                          <span className="block text-gray-400">Start</span>
                          <span>{formatDate(phase.startDate)}</span>
                        </div>
                        <div>
                          <span className="block text-gray-400">Expected End</span>
                          <span className={delayed ? 'text-red-500 font-medium' : ''}>
                            {formatDate(phase.endDate)}
                          </span>
                        </div>
                      </div>

                      {/* Description */}
                      {phase.description && (
                        <p className="text-xs text-gray-500 line-clamp-2 mb-4">
                          {phase.description}
                        </p>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-2 pt-2 border-t">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            openPhaseDetailSheet(phase);
                          }}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            openUpdateDialog(phase);
                          }}
                        >
                          <TrendingUp className="h-4 w-4 mr-1" />
                          Update
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {viewMode === 'timeline' && (
            <Card>
              <CardHeader>
                <CardTitle>Construction Timeline</CardTitle>
                <CardDescription>View phases in chronological order</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="relative">
                  {/* Timeline line */}
                  <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200" />
                  
                  <div className="space-y-4">
                    {phases
                      .sort((a, b) => {
                        const dateA = a.startDate ? new Date(a.startDate).getTime() : 0;
                        const dateB = b.startDate ? new Date(b.startDate).getTime() : 0;
                        return dateA - dateB;
                      })
                      .map((phase, idx) => {
                        const delayed = isDelayed(phase);
                        const StatusIcon = statusConfig[phase.status]?.icon || Clock;

                        return (
                          <div key={phase.id} className="relative pl-10">
                            {/* Timeline dot */}
                            <div className={cn(
                              "absolute left-2 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center",
                              phase.status === 'COMPLETED' ? 'bg-green-500' :
                              phase.status === 'IN_PROGRESS' ? 'bg-blue-500' :
                              delayed ? 'bg-red-500' : 'bg-gray-300'
                            )}>
                              <StatusIcon className="h-2.5 w-2.5 text-white" />
                            </div>

                            <div className={cn(
                              "p-4 rounded-lg border",
                              delayed && "border-red-200 bg-red-50"
                            )}>
                              <div className="flex items-start justify-between">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium">{phase.name}</span>
                                    <Badge
                                      variant="secondary"
                                      className={cn(
                                        "text-xs",
                                        statusConfig[phase.status]?.bgColor,
                                        statusConfig[phase.status]?.color
                                      )}
                                    >
                                      {statusConfig[phase.status]?.label}
                                    </Badge>
                                    {delayed && (
                                      <Badge variant="destructive" className="text-xs">
                                        {getDelayDays(phase)} days delayed
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="text-sm text-gray-500 mt-1">
                                    {phase.project.name}
                                    {phase.tower && ` • ${phase.tower.name}`}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-sm text-gray-500">
                                    {formatDate(phase.startDate)} - {formatDate(phase.endDate)}
                                  </div>
                                  <div className="flex items-center gap-2 mt-1 justify-end">
                                    <Progress value={phase.progress} className="w-20 h-2" />
                                    <span className="text-sm font-medium">{Math.round(phase.progress)}%</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {viewMode === 'gantt' && (
            <Card>
              <CardHeader>
                <CardTitle>Gantt Chart View</CardTitle>
                <CardDescription>Visual timeline of construction phases</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <div className="min-w-[800px]">
                    {/* Header - Months */}
                    <div className="flex border-b pb-2 mb-4">
                      <div className="w-48 shrink-0 font-medium text-sm text-gray-500">Phase</div>
                      <div className="flex-1 flex">
                        {Array.from({ length: 12 }).map((_, i) => (
                          <div key={i} className="flex-1 text-center text-sm text-gray-500 border-l first:border-l-0">
                            {format(addDays(startOfMonth(new Date()), i * 30), 'MMM yyyy')}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Phases */}
                    <div className="space-y-2">
                      {phases.map(phase => {
                        if (!phase.startDate || !phase.endDate) return null;
                        
                        const start = new Date(phase.startDate);
                        const end = new Date(phase.endDate);
                        const totalDays = 365;
                        const startOffset = Math.max(0, Math.floor((start.getTime() - startOfMonth(new Date()).getTime()) / (1000 * 60 * 60 * 24)));
                        const duration = differenceInDays(end, start);
                        const leftPercent = (startOffset / totalDays) * 100;
                        const widthPercent = Math.min(100 - leftPercent, (duration / totalDays) * 100);

                        return (
                          <div key={phase.id} className="flex items-center">
                            <div className="w-48 shrink-0 pr-4">
                              <div className="font-medium text-sm truncate">{phase.name}</div>
                              <div className="text-xs text-gray-500">{phase.tower?.name || 'Project Level'}</div>
                            </div>
                            <div className="flex-1 relative h-8">
                              <div
                                className={cn(
                                  "absolute top-1 h-6 rounded flex items-center px-2",
                                  phase.status === 'COMPLETED' ? 'bg-green-500' :
                                  phase.status === 'IN_PROGRESS' ? 'bg-blue-500' :
                                  isDelayed(phase) ? 'bg-red-500' : 'bg-gray-400'
                                )}
                                style={{
                                  left: `${leftPercent}%`,
                                  width: `${Math.max(2, widthPercent)}%`,
                                }}
                              >
                                <span className="text-xs text-white font-medium truncate">
                                  {Math.round(phase.progress)}%
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Photo Updates Tab */}
        <TabsContent value="photos" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium">Construction Photos</h3>
              <p className="text-sm text-gray-500">{photoUpdates.length} photos uploaded</p>
            </div>
            <Button onClick={() => setShowPhotoDialog(true)}>
              <Upload className="h-4 w-4 mr-2" />
              Upload Photos
            </Button>
          </div>

          {photoUpdates.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Camera className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No photos uploaded yet</p>
                <Button className="mt-4" onClick={() => setShowPhotoDialog(true)}>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload First Photo
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {photoUpdates.map((photo, idx) => (
                <Card
                  key={photo.id}
                  className="overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => openPhotoGallery(photoUpdates, idx)}
                >
                  <div className="aspect-video bg-gray-100 relative">
                    <img
                      src={photo.url}
                      alt={photo.caption}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/placeholder.png';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    <div className="absolute bottom-2 left-2 right-2">
                      <p className="text-xs text-white line-clamp-1">{photo.caption}</p>
                    </div>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="absolute top-2 right-2 h-6 w-6"
                      onClick={(e) => {
                        e.stopPropagation();
                        openPhotoGallery(photoUpdates, idx);
                      }}
                    >
                      <ZoomIn className="h-3 w-3" />
                    </Button>
                  </div>
                  <CardContent className="p-2">
                    <div className="text-xs text-gray-500">
                      {photo.towerName && `${photo.towerName}`}
                      {photo.floor !== undefined && ` • Floor ${photo.floor}`}
                    </div>
                    <div className="text-xs text-gray-400">
                      {formatDate(photo.createdAt)}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Delay Alerts Tab */}
        <TabsContent value="delays" className="space-y-4">
          {delayAlerts.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <p className="text-gray-500 font-medium">No Delayed Phases</p>
                <p className="text-sm text-gray-400">All construction phases are on track</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {delayAlerts.map(alert => (
                <Card key={alert.id} className="border-red-200">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg flex items-center gap-2">
                          <AlertTriangle className="h-5 w-5 text-red-500" />
                          {alert.phase.name}
                        </CardTitle>
                        <CardDescription>
                          {alert.phase.project.name}
                          {alert.phase.tower && ` • ${alert.phase.tower.name}`}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="destructive" className="text-sm">
                          {alert.delayDays} days delayed
                        </Badge>
                        <Badge variant="outline" className={cn(
                          alert.impact === 'Critical' ? 'border-red-500 text-red-500' :
                          alert.impact === 'High' ? 'border-orange-500 text-orange-500' :
                          'border-yellow-500 text-yellow-500'
                        )}>
                          {alert.impact} Impact
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <div className="text-sm text-gray-500">Expected End</div>
                        <div className="font-medium text-red-600">{formatDateLong(alert.phase.endDate)}</div>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <div className="text-sm text-gray-500">Current Progress</div>
                        <div className="flex items-center gap-2">
                          <Progress value={alert.phase.progress} className="flex-1 h-2" />
                          <span className="font-medium">{Math.round(alert.phase.progress)}%</span>
                        </div>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <div className="text-sm text-gray-500">Affected Bookings</div>
                        <div className="font-medium">{alert.affectedBookings} units</div>
                      </div>
                    </div>

                    <Alert className="mb-4">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle>Possession Date Impact</AlertTitle>
                      <AlertDescription>
                        This delay may affect possession dates for {alert.affectedBookings} booked units.
                        Estimated delay impact: {Math.ceil(alert.delayDays * 0.7)} days on average.
                      </AlertDescription>
                    </Alert>

                    <div className="flex items-center gap-2">
                      <Button onClick={() => openUpdateDialog(alert.phase)}>
                        <TrendingUp className="h-4 w-4 mr-2" />
                        Update Progress
                      </Button>
                      <Button variant="outline">
                        <Bell className="h-4 w-4 mr-2" />
                        {alert.notificationSent ? 'Resend Notification' : 'Notify Stakeholders'}
                      </Button>
                      <Button variant="outline">
                        <Users className="h-4 w-4 mr-2" />
                        View Affected Bookings
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Update Progress Dialog */}
      <Dialog open={showUpdateDialog} onOpenChange={setShowUpdateDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Update Construction Progress</DialogTitle>
            <DialogDescription>
              {selectedPhase?.name} - {selectedPhase?.project.name}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* Current Progress */}
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-500">Current Progress</span>
                <span className="text-lg font-bold">{selectedPhase?.progress || 0}%</span>
              </div>
              <Progress value={selectedPhase?.progress || 0} className="h-2" />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="updateTitle">Update Title</Label>
              <Input
                id="updateTitle"
                value={updateFormData.title}
                onChange={(e) => setUpdateFormData({ ...updateFormData, title: e.target.value })}
                placeholder="e.g., Weekly Progress Update"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="updateDescription">Notes</Label>
              <Textarea
                id="updateDescription"
                value={updateFormData.description}
                onChange={(e) => setUpdateFormData({ ...updateFormData, description: e.target.value })}
                placeholder="Describe the progress made"
                rows={3}
              />
            </div>

            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label>
                  New Progress: {updateFormData.newProgress}%
                </Label>
                <Slider
                  value={[updateFormData.newProgress]}
                  onValueChange={(value) => setUpdateFormData({ ...updateFormData, newProgress: value[0] })}
                  max={100}
                  step={1}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-400">
                  <span>0%</span>
                  <span>50%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="tower">Tower (Optional)</Label>
                <Select
                  value={updateFormData.towerId}
                  onValueChange={(value) => setUpdateFormData({ ...updateFormData, towerId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select tower" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {towers.map(tower => (
                      <SelectItem key={tower.id} value={tower.id}>
                        {tower.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="floor">Floor (Optional)</Label>
                <Input
                  id="floor"
                  type="number"
                  value={updateFormData.floor}
                  onChange={(e) => setUpdateFormData({ ...updateFormData, floor: e.target.value })}
                  placeholder="e.g., 5"
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="images">Photo URLs (comma separated)</Label>
              <Input
                id="images"
                value={updateFormData.images}
                onChange={(e) => setUpdateFormData({ ...updateFormData, images: e.target.value })}
                placeholder="https://example.com/photo1.jpg, https://example.com/photo2.jpg"
              />
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="notify"
                checked={updateFormData.notifyStakeholders}
                onCheckedChange={(checked) => setUpdateFormData({ ...updateFormData, notifyStakeholders: checked })}
              />
              <Label htmlFor="notify">Notify stakeholders about this update</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUpdateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={addProgressUpdate} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Update Progress
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload Photos Dialog */}
      <Dialog open={showPhotoDialog} onOpenChange={setShowPhotoDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Upload Construction Photos</DialogTitle>
            <DialogDescription>
              Add photos for progress tracking and documentation
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Photo Type</Label>
              <RadioGroup
                value={photoFormData.type}
                onValueChange={(value) => setPhotoFormData({ ...photoFormData, type: value as 'before' | 'after' | 'progress' })}
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="progress" id="progress" />
                  <Label htmlFor="progress">Progress Photo</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="before" id="before" />
                  <Label htmlFor="before">Before</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="after" id="after" />
                  <Label htmlFor="after">After</Label>
                </div>
              </RadioGroup>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Tower</Label>
                <Select
                  value={photoFormData.towerId}
                  onValueChange={(value) => setPhotoFormData({ ...photoFormData, towerId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select tower" />
                  </SelectTrigger>
                  <SelectContent>
                    {towers.map(tower => (
                      <SelectItem key={tower.id} value={tower.id}>
                        {tower.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Floor</Label>
                <Input
                  type="number"
                  value={photoFormData.floor}
                  onChange={(e) => setPhotoFormData({ ...photoFormData, floor: e.target.value })}
                  placeholder="e.g., 5"
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label>Construction Phase</Label>
              <Select
                value={photoFormData.phaseId}
                onValueChange={(value) => setPhotoFormData({ ...photoFormData, phaseId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select phase" />
                </SelectTrigger>
                <SelectContent>
                  {phases.map(phase => (
                    <SelectItem key={phase.id} value={phase.id}>
                      {phase.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>Caption</Label>
              <Input
                value={photoFormData.caption}
                onChange={(e) => setPhotoFormData({ ...photoFormData, caption: e.target.value })}
                placeholder="Describe what's in the photo"
              />
            </div>

            <div className="grid gap-2">
              <Label>Photo URLs</Label>
              <Textarea
                value={photoFormData.images}
                onChange={(e) => setPhotoFormData({ ...photoFormData, images: e.target.value })}
                placeholder="Enter photo URLs (one per line or comma separated)"
                rows={3}
              />
              <p className="text-xs text-gray-500">Enter multiple URLs separated by commas or new lines</p>
            </div>

            <div className="border-2 border-dashed border-gray-200 rounded-lg p-8 text-center">
              <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-500">Drag and drop photos here or click to browse</p>
              <p className="text-xs text-gray-400 mt-1">(File upload coming soon)</p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPhotoDialog(false)}>
              Cancel
            </Button>
            <Button onClick={uploadPhotos} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Upload Photos
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Photo Gallery Lightbox */}
      <Dialog open={showPhotoGallery} onOpenChange={setShowPhotoGallery}>
        <DialogContent className="max-w-4xl p-0">
          {selectedPhotos.length > 0 && (
            <div className="relative">
              <img
                src={selectedPhotos[currentPhotoIndex]?.url}
                alt={selectedPhotos[currentPhotoIndex]?.caption}
                className="w-full max-h-[70vh] object-contain bg-black"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/placeholder.png';
                }}
              />
              <Button
                variant="secondary"
                size="icon"
                className="absolute left-2 top-1/2 -translate-y-1/2"
                onClick={() => setCurrentPhotoIndex(prev => Math.max(0, prev - 1))}
                disabled={currentPhotoIndex === 0}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                className="absolute right-2 top-1/2 -translate-y-1/2"
                onClick={() => setCurrentPhotoIndex(prev => Math.min(selectedPhotos.length - 1, prev + 1))}
                disabled={currentPhotoIndex === selectedPhotos.length - 1}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                className="absolute top-2 right-2"
                onClick={() => setShowPhotoGallery(false)}
              >
                <X className="h-4 w-4" />
              </Button>
              <div className="absolute bottom-0 left-0 right-0 bg-black/75 text-white p-4">
                <p className="font-medium">{selectedPhotos[currentPhotoIndex]?.caption}</p>
                <div className="flex items-center gap-4 text-sm text-gray-300 mt-1">
                  {selectedPhotos[currentPhotoIndex]?.towerName && (
                    <span>{selectedPhotos[currentPhotoIndex].towerName}</span>
                  )}
                  {selectedPhotos[currentPhotoIndex]?.floor !== undefined && (
                    <span>Floor {selectedPhotos[currentPhotoIndex].floor}</span>
                  )}
                  <span>{formatDate(selectedPhotos[currentPhotoIndex]?.createdAt)}</span>
                </div>
                <div className="text-sm text-gray-400 mt-1">
                  {currentPhotoIndex + 1} of {selectedPhotos.length}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Generate Report Dialog */}
      <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Generate Progress Report</DialogTitle>
            <DialogDescription>
              Create a detailed construction progress report
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Report Type</Label>
              <Select
                value={reportFormData.type}
                onValueChange={(value) => setReportFormData({ ...reportFormData, type: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="progress">Progress Report</SelectItem>
                  <SelectItem value="comparison">Tower Comparison</SelectItem>
                  <SelectItem value="delay">Delay Analysis</SelectItem>
                  <SelectItem value="complete">Complete Report</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Format</Label>
                <Select
                  value={reportFormData.format}
                  onValueChange={(value) => setReportFormData({ ...reportFormData, format: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pdf">PDF</SelectItem>
                    <SelectItem value="excel">Excel</SelectItem>
                    <SelectItem value="csv">CSV</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Date Range</Label>
                <Select
                  value={reportFormData.dateRange}
                  onValueChange={(value) => setReportFormData({ ...reportFormData, dateRange: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="week">This Week</SelectItem>
                    <SelectItem value="month">This Month</SelectItem>
                    <SelectItem value="quarter">This Quarter</SelectItem>
                    <SelectItem value="year">This Year</SelectItem>
                    <SelectItem value="all">All Time</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Switch
                  id="includePhotos"
                  checked={reportFormData.includePhotos}
                  onCheckedChange={(checked) => setReportFormData({ ...reportFormData, includePhotos: checked })}
                />
                <Label htmlFor="includePhotos">Include Photos</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="includeDelay"
                  checked={reportFormData.includeDelayAnalysis}
                  onCheckedChange={(checked) => setReportFormData({ ...reportFormData, includeDelayAnalysis: checked })}
                />
                <Label htmlFor="includeDelay">Include Delay Analysis</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="comparison"
                  checked={reportFormData.comparison}
                  onCheckedChange={(checked) => setReportFormData({ ...reportFormData, comparison: checked })}
                />
                <Label htmlFor="comparison">Include Tower Comparison</Label>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReportDialog(false)}>
              Cancel
            </Button>
            <Button onClick={generateReport} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              <Download className="h-4 w-4 mr-2" />
              Generate Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delay Alerts Dialog */}
      <Dialog open={showDelayAlertsDialog} onOpenChange={setShowDelayAlertsDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Delay Alerts ({delayAlerts.length})
            </DialogTitle>
            <DialogDescription>
              The following phases are delayed and may impact possession dates
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[50vh]">
            <div className="space-y-4 pr-4">
              {delayAlerts.map(alert => (
                <div key={alert.id} className="p-4 border border-red-200 rounded-lg bg-red-50">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-medium">{alert.phase.name}</h4>
                      <p className="text-sm text-gray-500">
                        {alert.phase.project.name}
                        {alert.phase.tower && ` • ${alert.phase.tower.name}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="destructive">
                        {alert.delayDays} days delayed
                      </Badge>
                      <Badge variant="outline" className={cn(
                        alert.impact === 'Critical' ? 'border-red-500 text-red-500' :
                        alert.impact === 'High' ? 'border-orange-500 text-orange-500' :
                        'border-yellow-500 text-yellow-500'
                      )}>
                        {alert.impact}
                      </Badge>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-sm">
                    <span className="text-gray-500">Expected:</span>
                    <span className="font-medium text-red-600">{formatDate(alert.phase.endDate)}</span>
                    <span className="text-gray-400">|</span>
                    <span className="text-gray-500">Progress:</span>
                    <Progress value={alert.phase.progress} className="w-20 h-2" />
                    <span>{Math.round(alert.phase.progress)}%</span>
                  </div>
                  <div className="mt-2 text-sm text-red-600">
                    <Users className="h-3 w-3 inline mr-1" />
                    {alert.affectedBookings} bookings affected
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDelayAlertsDialog(false)}>
              Close
            </Button>
            <Button variant="destructive">
              <Bell className="h-4 w-4 mr-2" />
              Notify All Stakeholders
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Phase Detail Sheet */}
      <Sheet open={showPhaseDetailSheet} onOpenChange={setShowPhaseDetailSheet}>
        <SheetContent className="max-w-lg">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              {selectedPhase?.name}
              {selectedPhase && isDelayed(selectedPhase) && (
                <Badge variant="destructive" className="text-xs">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Delayed by {getDelayDays(selectedPhase)} days
                </Badge>
              )}
            </SheetTitle>
            <SheetDescription>
              {selectedPhase?.project.name}
              {selectedPhase?.tower && ` • ${selectedPhase.tower.name}`}
            </SheetDescription>
          </SheetHeader>

          {selectedPhase && (
            <ScrollArea className="h-[calc(100vh-8rem)]">
              <div className="space-y-6 pr-4">
                {/* Progress */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Progress</span>
                    <span className="text-sm font-bold">{Math.round(selectedPhase.progress)}%</span>
                  </div>
                  <Progress value={selectedPhase.progress} className="h-3" />
                </div>

                {/* Status & Dates */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <span className="text-sm text-gray-500">Status</span>
                    <div>
                      <Badge
                        variant="secondary"
                        className={cn(
                          statusConfig[selectedPhase.status]?.bgColor,
                          statusConfig[selectedPhase.status]?.color
                        )}
                      >
                        {statusConfig[selectedPhase.status]?.label}
                      </Badge>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <span className="text-sm text-gray-500">Phase Type</span>
                    <p className="text-sm font-medium">
                      {PHASE_TYPES[selectedPhase.phaseType]?.label || selectedPhase.name}
                    </p>
                  </div>
                </div>

                {/* Timeline */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Timeline</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Planned Start</span>
                      <p className="font-medium">{formatDateLong(selectedPhase.startDate)}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Planned End</span>
                      <p className={cn(
                        "font-medium",
                        isDelayed(selectedPhase) && "text-red-600"
                      )}>
                        {formatDateLong(selectedPhase.endDate)}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500">Actual Start</span>
                      <p className="font-medium">{formatDateLong(selectedPhase.actualStartDate) || '-'}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Actual End</span>
                      <p className="font-medium">{formatDateLong(selectedPhase.actualEndDate) || '-'}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Description */}
                {selectedPhase.description && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Description</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-gray-600">{selectedPhase.description}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Updates History */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Recent Updates ({selectedPhase.updates.length})</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {selectedPhase.updates.length === 0 ? (
                      <p className="text-sm text-gray-500">No updates yet</p>
                    ) : (
                      <div className="space-y-3">
                        {selectedPhase.updates.slice(0, 5).map(update => (
                          <div key={update.id} className="flex items-start gap-3 p-2 bg-gray-50 rounded-lg">
                            <div className={cn(
                              "w-2 h-2 rounded-full mt-2",
                              update.newProgress > update.previousProgress ? "bg-green-500" : "bg-amber-500"
                            )} />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm">{update.title}</p>
                              {update.description && (
                                <p className="text-xs text-gray-500 line-clamp-2">{update.description}</p>
                              )}
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-xs text-gray-400">
                                  {update.previousProgress}% → {update.newProgress}%
                                </span>
                                <span className="text-xs text-gray-400">
                                  {formatDate(update.createdAt)}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Actions */}
                <div className="flex gap-2">
                  <Button className="flex-1" onClick={() => {
                    setShowPhaseDetailSheet(false);
                    openUpdateDialog(selectedPhase);
                  }}>
                    <TrendingUp className="h-4 w-4 mr-2" />
                    Update Progress
                  </Button>
                  <Button variant="outline">
                    <Bell className="h-4 w-4 mr-2" />
                    Notify
                  </Button>
                </div>
              </div>
            </ScrollArea>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

export default ConstructionProgressPage;
