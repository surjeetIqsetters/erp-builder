'use client';

import { useState, useEffect, useCallback } from 'react';
import { format, differenceInDays, parseISO, isValid } from 'date-fns';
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
  Trash2,
  AlertTriangle,
  BarChart3,
  Filter,
  ChevronRight,
  Image as ImageIcon,
  Video,
  FileText,
  TrendingUp,
  X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

// Types
interface Project {
  id: string;
  name: string;
  code: string;
  status: string;
  city?: string;
  location?: string;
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
}

interface ConstructionPhase {
  id: string;
  projectId: string;
  name: string;
  description?: string | null;
  phaseNumber: number;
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
  updates: ConstructionUpdate[];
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

// Status configurations
const statusConfig: Record<string, { color: string; bgColor: string; label: string; icon: typeof Clock }> = {
  NOT_STARTED: { color: 'text-gray-600', bgColor: 'bg-gray-100', label: 'Not Started', icon: Clock },
  IN_PROGRESS: { color: 'text-blue-600', bgColor: 'bg-blue-100', label: 'In Progress', icon: Play },
  COMPLETED: { color: 'text-green-600', bgColor: 'bg-green-100', label: 'Completed', icon: CheckCircle2 },
  ON_HOLD: { color: 'text-amber-600', bgColor: 'bg-amber-100', label: 'On Hold', icon: Pause },
};

// Utility functions
const formatDate = (date: string | Date | null | undefined) => {
  if (!date) return '-';
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return '-';
  return format(d, 'dd MMM yyyy');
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
  return new Date(phase.endDate) < new Date();
};

const getDelayDays = (phase: ConstructionPhase) => {
  if (!isDelayed(phase) || !phase.endDate) return 0;
  return Math.floor((new Date().getTime() - new Date(phase.endDate).getTime()) / (1000 * 60 * 60 * 24));
};

export function ConstructionManagement() {
  // State
  const [loading, setLoading] = useState(true);
  const [phases, setPhases] = useState<ConstructionPhase[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [summary, setSummary] = useState<Summary>({
    totalPhases: 0,
    completedPhases: 0,
    inProgressPhases: 0,
    notStartedPhases: 0,
    onHoldPhases: 0,
    delayedPhases: 0,
    overallProgress: 0,
  });

  // Filters
  const [filterProject, setFilterProject] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Dialogs
  const [showPhaseDialog, setShowPhaseDialog] = useState(false);
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Selected phase for editing/viewing
  const [selectedPhase, setSelectedPhase] = useState<ConstructionPhase | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    phaseNumber: 1,
    projectId: '',
    startDate: '',
    endDate: '',
    status: 'NOT_STARTED',
    progress: 0,
    milestones: '',
  });

  const [updateFormData, setUpdateFormData] = useState({
    title: '',
    description: '',
    newProgress: 0,
    images: '',
  });

  const [saving, setSaving] = useState(false);

  // Fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterProject !== 'all') params.set('projectId', filterProject);
      if (filterStatus !== 'all') params.set('status', filterStatus);

      const response = await fetch(`/api/construction?${params.toString()}`);
      const result: ApiResponse = await response.json();

      if (result.success) {
        setPhases(result.data.phases);
        setProjects(result.data.projects);
        setSummary(result.data.summary);
      }
    } catch (error) {
      console.error('Error fetching construction data:', error);
    } finally {
      setLoading(false);
    }
  }, [filterProject, filterStatus]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Reset form
  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      phaseNumber: phases.length + 1,
      projectId: projects[0]?.id || '',
      startDate: '',
      endDate: '',
      status: 'NOT_STARTED',
      progress: 0,
      milestones: '',
    });
    setSelectedPhase(null);
  };

  // Open create dialog
  const openCreateDialog = () => {
    resetForm();
    setShowPhaseDialog(true);
  };

  // Open edit dialog
  const openEditDialog = (phase: ConstructionPhase) => {
    setSelectedPhase(phase);
    setFormData({
      name: phase.name,
      description: phase.description || '',
      phaseNumber: phase.phaseNumber,
      projectId: phase.projectId,
      startDate: phase.startDate ? phase.startDate.split('T')[0] : '',
      endDate: phase.endDate ? phase.endDate.split('T')[0] : '',
      status: phase.status,
      progress: phase.progress,
      milestones: phase.milestones || '',
    });
    setShowPhaseDialog(true);
  };

  // Open update dialog
  const openUpdateDialog = (phase: ConstructionPhase) => {
    setSelectedPhase(phase);
    setUpdateFormData({
      title: '',
      description: '',
      newProgress: phase.progress,
      images: '',
    });
    setShowUpdateDialog(true);
  };

  // Open detail dialog
  const openDetailDialog = (phase: ConstructionPhase) => {
    setSelectedPhase(phase);
    setShowDetailDialog(true);
  };

  // Open delete dialog
  const openDeleteDialog = (phase: ConstructionPhase) => {
    setSelectedPhase(phase);
    setShowDeleteDialog(true);
  };

  // Save phase (create/update)
  const savePhase = async () => {
    if (!formData.name || !formData.projectId) {
      alert('Please fill in all required fields');
      return;
    }

    setSaving(true);
    try {
      const url = selectedPhase ? `/api/construction/${selectedPhase.id}` : '/api/construction';
      const method = selectedPhase ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          startDate: formData.startDate || null,
          endDate: formData.endDate || null,
        }),
      });

      const result = await response.json();

      if (result.success) {
        setShowPhaseDialog(false);
        resetForm();
        fetchData();
      } else {
        alert(result.error || 'Failed to save phase');
      }
    } catch (error) {
      console.error('Error saving phase:', error);
      alert('Failed to save phase');
    } finally {
      setSaving(false);
    }
  };

  // Add progress update
  const addUpdate = async () => {
    if (!selectedPhase) return;

    setSaving(true);
    try {
      const response = await fetch(`/api/construction/${selectedPhase.id}/updates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: updateFormData.title,
          description: updateFormData.description,
          newProgress: parseFloat(String(updateFormData.newProgress)),
          images: updateFormData.images ? updateFormData.images.split(',').map(s => s.trim()) : null,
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

  // Delete phase
  const deletePhase = async () => {
    if (!selectedPhase) return;

    setSaving(true);
    try {
      const response = await fetch(`/api/construction/${selectedPhase.id}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (result.success) {
        setShowDeleteDialog(false);
        resetForm();
        fetchData();
      } else {
        alert(result.error || 'Failed to delete phase');
      }
    } catch (error) {
      console.error('Error deleting phase:', error);
      alert('Failed to delete phase');
    } finally {
      setSaving(false);
    }
  };

  // Get upcoming milestones
  const getUpcomingMilestones = () => {
    const milestones: Array<{
      phase: ConstructionPhase;
      milestone: string;
      date: string | null;
    }> = [];

    phases.forEach(phase => {
      if (phase.status !== 'COMPLETED' && phase.endDate) {
        milestones.push({
          phase,
          milestone: phase.name,
          date: phase.endDate,
        });
      }
    });

    return milestones
      .filter(m => m.date && new Date(m.date) >= new Date())
      .sort((a, b) => {
        if (!a.date || !b.date) return 0;
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      })
      .slice(0, 5);
  };

  // Get recent updates
  const getRecentUpdates = () => {
    const updates: Array<{
      update: ConstructionUpdate;
      phase: ConstructionPhase;
    }> = [];

    phases.forEach(phase => {
      phase.updates.forEach(update => {
        updates.push({ update, phase });
      });
    });

    return updates
      .sort((a, b) => new Date(b.update.createdAt).getTime() - new Date(a.update.createdAt).getTime())
      .slice(0, 5);
  };

  // Render loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  const upcomingMilestones = getUpcomingMilestones();
  const recentUpdates = getRecentUpdates();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <HardHat className="h-6 w-6 text-orange-500" />
            Construction Management
          </h1>
          <p className="text-gray-500 mt-1">
            Track and manage construction phases across all projects
          </p>
        </div>
        <Button onClick={openCreateDialog} className="w-full md:w-auto">
          <Plus className="h-4 w-4 mr-2" />
          Add Phase
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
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
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Delayed</CardDescription>
            <CardTitle className="text-2xl text-red-600">{summary.delayedPhases}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Overall Progress */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardDescription>Overall Progress Across All Projects</CardDescription>
            <span className="text-2xl font-bold">{Math.round(summary.overallProgress)}%</span>
          </div>
        </CardHeader>
        <CardContent>
          <Progress value={summary.overallProgress} className="h-3" />
        </CardContent>
      </Card>

      {/* Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Milestone Timeline */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-500" />
              Upcoming Milestones
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingMilestones.length === 0 ? (
              <p className="text-gray-500 text-sm">No upcoming milestones</p>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {upcomingMilestones.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50"
                  >
                    <div className="w-2 h-2 rounded-full bg-blue-500 mt-2" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{item.milestone}</p>
                      <p className="text-xs text-gray-500">{item.phase.project.name}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {formatDate(item.date)}
                        {item.date && (
                          <span className="ml-2">
                            ({differenceInDays(new Date(item.date), new Date())} days)
                          </span>
                        )}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {Math.round(item.phase.progress)}%
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Updates */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-500" />
              Recent Updates
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentUpdates.length === 0 ? (
              <p className="text-gray-500 text-sm">No recent updates</p>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {recentUpdates.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50"
                  >
                    <div className={cn(
                      "w-2 h-2 rounded-full mt-2",
                      item.update.newProgress > item.update.previousProgress ? "bg-green-500" : "bg-amber-500"
                    )} />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{item.update.title}</p>
                      <p className="text-xs text-gray-500">{item.phase.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-400">
                          {item.update.previousProgress}% → {item.update.newProgress}%
                        </span>
                        <span className="text-xs text-gray-400">
                          {formatDate(item.update.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Project Summary */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Building2 className="h-5 w-5 text-purple-500" />
              Projects Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <p className="text-gray-500 text-sm">No projects found</p>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {projects.slice(0, 5).map((project) => {
                  const projectPhases = phases.filter(p => p.projectId === project.id);
                  const progress = projectPhases.length > 0
                    ? projectPhases.reduce((sum, p) => sum + p.progress, 0) / projectPhases.length
                    : 0;

                  return (
                    <div
                      key={project.id}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{project.name}</p>
                        <p className="text-xs text-gray-500">{project.city || project.code}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-16">
                          <Progress value={progress} className="h-1.5" />
                        </div>
                        <span className="text-xs font-medium w-10 text-right">
                          {Math.round(progress)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="py-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <span className="text-sm font-medium">Filters:</span>
            </div>
            <div className="flex flex-1 flex-wrap gap-4">
              <Select value={filterProject} onValueChange={setFilterProject}>
                <SelectTrigger className="w-full md:w-64">
                  <SelectValue placeholder="Select project" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Projects</SelectItem>
                  {projects.map(project => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  {Object.entries(statusConfig).map(([key, config]) => (
                    <SelectItem key={key} value={key}>
                      {config.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFilterProject('all');
                  setFilterStatus('all');
                }}
              >
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Phase Cards */}
      {phases.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <HardHat className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">No construction phases found</p>
            <Button onClick={openCreateDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Add First Phase
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {phases.map((phase) => {
            const StatusIcon = statusConfig[phase.status]?.icon || Clock;
            const delayed = isDelayed(phase);
            const delayDays = getDelayDays(phase);

            return (
              <Card
                key={phase.id}
                className={cn(
                  "transition-all hover:shadow-md cursor-pointer",
                  delayed && "border-red-200 bg-red-50/30"
                )}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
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
                        openDetailDialog(phase);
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
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditDialog(phase);
                      }}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:text-red-600"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDeleteDialog(phase);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create/Edit Phase Dialog */}
      <Dialog open={showPhaseDialog} onOpenChange={setShowPhaseDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {selectedPhase ? 'Edit Construction Phase' : 'Add Construction Phase'}
            </DialogTitle>
            <DialogDescription>
              {selectedPhase
                ? 'Update the construction phase details'
                : 'Create a new construction phase for a project'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Phase Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Foundation Work"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="phaseNumber">Phase Number *</Label>
                <Input
                  id="phaseNumber"
                  type="number"
                  min="1"
                  value={formData.phaseNumber}
                  onChange={(e) => setFormData({ ...formData, phaseNumber: parseInt(e.target.value) || 1 })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="project">Project *</Label>
                <Select
                  value={formData.projectId}
                  onValueChange={(value) => setFormData({ ...formData, projectId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map(project => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the phase scope and deliverables"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="startDate">Start Date</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="endDate">Expected End Date</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                />
              </div>
            </div>

            {selectedPhase && (
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(statusConfig).map(([key, config]) => (
                        <SelectItem key={key} value={key}>
                          {config.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="progress">Progress (%)</Label>
                  <Input
                    id="progress"
                    type="number"
                    min="0"
                    max="100"
                    value={formData.progress}
                    onChange={(e) => setFormData({ ...formData, progress: parseFloat(e.target.value) || 0 })}
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPhaseDialog(false)}>
              Cancel
            </Button>
            <Button onClick={savePhase} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {selectedPhase ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Progress Update Dialog */}
      <Dialog open={showUpdateDialog} onOpenChange={setShowUpdateDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Progress Update</DialogTitle>
            <DialogDescription>
              Update progress for: {selectedPhase?.name}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="updateTitle">Title</Label>
              <Input
                id="updateTitle"
                value={updateFormData.title}
                onChange={(e) => setUpdateFormData({ ...updateFormData, title: e.target.value })}
                placeholder="e.g., Weekly Progress Update"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="updateDescription">Description</Label>
              <Textarea
                id="updateDescription"
                value={updateFormData.description}
                onChange={(e) => setUpdateFormData({ ...updateFormData, description: e.target.value })}
                placeholder="Describe the progress made"
                rows={3}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="newProgress">
                Progress: {selectedPhase?.progress || 0}% → {updateFormData.newProgress}%
              </Label>
              <Input
                id="newProgress"
                type="range"
                min="0"
                max="100"
                value={updateFormData.newProgress}
                onChange={(e) => setUpdateFormData({ ...updateFormData, newProgress: parseFloat(e.target.value) })}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-400">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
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
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUpdateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={addUpdate} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Phase Detail Dialog */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedPhase?.name}
              {selectedPhase && isDelayed(selectedPhase) && (
                <Badge variant="destructive" className="text-xs">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Delayed by {getDelayDays(selectedPhase)} days
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription>
              {selectedPhase?.project.name} • Phase {selectedPhase?.phaseNumber}
            </DialogDescription>
          </DialogHeader>

          {selectedPhase && (
            <ScrollArea className="max-h-[60vh]">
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
                    <span className="text-sm text-gray-500">Last Updated</span>
                    <p className="text-sm">{formatDate(selectedPhase.updatedAt)}</p>
                  </div>
                </div>

                {/* Timeline */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-sm text-gray-500">Planned Start</span>
                    <p className="text-sm font-medium">{formatDate(selectedPhase.startDate)}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-sm text-gray-500">Planned End</span>
                    <p className={cn(
                      "text-sm font-medium",
                      isDelayed(selectedPhase) && "text-red-500"
                    )}>
                      {formatDate(selectedPhase.endDate)}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-sm text-gray-500">Actual Start</span>
                    <p className="text-sm font-medium">{formatDate(selectedPhase.actualStartDate)}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-sm text-gray-500">Actual End</span>
                    <p className="text-sm font-medium">{formatDate(selectedPhase.actualEndDate)}</p>
                  </div>
                </div>

                {/* Description */}
                {selectedPhase.description && (
                  <div>
                    <span className="text-sm text-gray-500">Description</span>
                    <p className="text-sm mt-1">{selectedPhase.description}</p>
                  </div>
                )}

                {/* Milestones */}
                {selectedPhase.milestones && (
                  <div>
                    <span className="text-sm text-gray-500">Milestones</span>
                    <div className="mt-2 space-y-2">
                      {(() => {
                        try {
                          const parsed = JSON.parse(selectedPhase.milestones as string);
                          if (Array.isArray(parsed)) {
                            return parsed.map((m: { name?: string }, idx: number) => (
                              <div
                                key={idx}
                                className="flex items-center gap-2 text-sm p-2 bg-gray-50 rounded"
                              >
                                <CheckCircle2 className="h-4 w-4 text-gray-400" />
                                {m.name || `Milestone ${idx + 1}`}
                              </div>
                            ));
                          }
                        } catch {
                          // Invalid JSON
                        }
                        return null;
                      })()}
                    </div>
                  </div>
                )}

                <Separator />

                {/* Updates Timeline */}
                <div>
                  <h4 className="text-sm font-medium mb-3">Progress Updates</h4>
                  {selectedPhase.updates.length === 0 ? (
                    <p className="text-sm text-gray-500">No updates yet</p>
                  ) : (
                    <div className="space-y-3">
                      {selectedPhase.updates.map((update, idx) => (
                        <div
                          key={update.id}
                          className="border rounded-lg p-3"
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <p className="text-sm font-medium">{update.title}</p>
                              <p className="text-xs text-gray-500">
                                {formatDate(update.createdAt)}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm">
                                <span className="text-gray-400">{update.previousProgress}%</span>
                                <ChevronRight className="h-4 w-4 inline mx-1" />
                                <span className="font-medium">{update.newProgress}%</span>
                              </p>
                            </div>
                          </div>
                          {update.description && (
                            <p className="text-sm text-gray-600">{update.description}</p>
                          )}
                          {update.images && (
                            <div className="flex items-center gap-1 mt-2 text-xs text-gray-400">
                              <ImageIcon className="h-3 w-3" />
                              Photos attached
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </ScrollArea>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDetailDialog(false)}>
              Close
            </Button>
            <Button
              onClick={() => {
                setShowDetailDialog(false);
                if (selectedPhase) openUpdateDialog(selectedPhase);
              }}
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              Add Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Construction Phase</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedPhase?.name}"? This will also delete all
              associated progress updates. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={deletePhase}
              className="bg-red-500 hover:bg-red-600"
            >
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default ConstructionManagement;
