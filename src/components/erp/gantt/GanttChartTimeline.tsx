'use client';

/**
 * Gantt Chart Project Timeline Component
 * 
 * Features:
 * - Interactive timeline visualization
 * - Task management with drag-and-drop
 * - Dependencies visualization
 * - Progress tracking
 * - Milestone markers
 * 
 * Architecture:
 * - Problem: Project managers need visual timeline of construction phases
 * - Users: Project Managers, Construction Managers
 * - API: /api/gantt/*
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
  Button, Badge, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Separator, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Alert, AlertDescription, AlertTitle,
  Progress, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
  ScrollArea,
} from '@/components/ui';
import {
  Calendar, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Plus,
  GripVertical, CheckCircle2, Circle, Clock, AlertTriangle,
  Play, Pause, RefreshCw, Download, Filter, Search, Settings,
  ArrowRight, Link, Users, DollarSign, Target, Milestone,
  BarChart3, TrendingUp, TrendingDown, Layers, Eye,
} from 'lucide-react';
import { format, differenceInDays, addDays, eachDayOfInterval, isWeekend, isSameDay } from 'date-fns';

// Types
interface GanttTask {
  id: string;
  projectId: string;
  towerId: string | null;
  name: string;
  description: string | null;
  type: string;
  parentId: string | null;
  order: number;
  indentLevel: number;
  plannedStartDate: Date;
  plannedEndDate: Date;
  actualStartDate: Date | null;
  actualEndDate: Date | null;
  progress: number;
  status: string;
  durationDays: number;
  durationType: string;
  assignedToId: string | null;
  budgetedCost: number | null;
  actualCost: number | null;
  delayDays: number;
  delayReason: string | null;
  constructionPhaseId: string | null;
  color: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface ProjectStats {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  notStartedTasks: number;
  onHoldTasks: number;
  overallProgress: number;
  totalDelayDays: number;
  totalBudgetedCost: number;
  totalActualCost: number;
}

// Status configurations
const statusConfig: Record<string, { color: string; bgColor: string; label: string }> = {
  NOT_STARTED: { color: 'text-gray-600', bgColor: 'bg-gray-100', label: 'Not Started' },
  IN_PROGRESS: { color: 'text-blue-600', bgColor: 'bg-blue-100', label: 'In Progress' },
  COMPLETED: { color: 'text-green-600', bgColor: 'bg-green-100', label: 'Completed' },
  ON_HOLD: { color: 'text-orange-600', bgColor: 'bg-orange-100', label: 'On Hold' },
  CANCELLED: { color: 'text-red-600', bgColor: 'bg-red-100', label: 'Cancelled' },
};

// Type colors
const typeColors: Record<string, string> = {
  PHASE: '#3b82f6',
  TASK: '#10b981',
  MILESTONE: '#f59e0b',
  GROUP: '#6366f1',
};

// Zoom levels
const zoomLevels = [
  { label: 'Day', daysPerPixel: 0.5 },
  { label: 'Week', daysPerPixel: 2 },
  { label: 'Month', daysPerPixel: 5 },
];

export function GanttChartTimeline() {
  // State
  const [tasks, setTasks] = useState<GanttTask[]>([]);
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // View state
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [viewStartDate, setViewStartDate] = useState(new Date());

  // Dialogs
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedTask, setSelectedTask] = useState<GanttTask | null>(null);
  const [saving, setSaving] = useState(false);

  // Calculate visible range
  const currentZoom = zoomLevels[zoomLevel];
  const visibleDays = Math.ceil(800 * currentZoom.daysPerPixel);
  const viewEndDate = addDays(viewStartDate, visibleDays);
  const visibleDates = eachDayOfInterval({ start: viewStartDate, end: viewEndDate });

  // Fetch data
  const fetchData = useCallback(async () => {
    if (!selectedProjectId) return;

    try {
      setLoading(true);
      const response = await fetch(`/api/gantt/tasks?projectId=${selectedProjectId}`, {
        credentials: 'include',
      });

      const data = await response.json();
      if (data.success) {
        setTasks(data.data.tasks.map((t: GanttTask) => ({
          ...t,
          plannedStartDate: new Date(t.plannedStartDate),
          plannedEndDate: new Date(t.plannedEndDate),
        })));
        setStats(data.data.stats);
      }
    } catch (err) {
      setError('Failed to fetch tasks');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Calculate task position
  const getTaskPosition = (task: GanttTask) => {
    const taskStart = new Date(task.plannedStartDate);
    const taskEnd = new Date(task.plannedEndDate);
    const startOffset = differenceInDays(taskStart, viewStartDate);
    const duration = differenceInDays(taskEnd, taskStart) + 1;

    const left = Math.max(0, startOffset / currentZoom.daysPerPixel);
    const width = duration / currentZoom.daysPerPixel;

    return { left: `${left}px`, width: `${Math.max(width, 20)}px` };
  };

  // Navigate timeline
  const navigateTimeline = (direction: 'prev' | 'next') => {
    const days = direction === 'next' ? visibleDays / 2 : -visibleDays / 2;
    setViewStartDate(addDays(viewStartDate, days));
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b bg-background p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Project Timeline</h2>
            <p className="text-muted-foreground">Visualize and manage project schedule</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowAddDialog(true)}>
              <Plus className="mr-2 h-4 w-4" />Add Task
            </Button>
            <Button variant="outline" size="sm" onClick={fetchData}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Bar */}
      {stats && (
        <div className="border-b bg-muted/30 px-4 py-3">
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-muted-foreground" />
              <span>{stats.totalTasks} Tasks</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <span>{stats.completedTasks} Completed</span>
            </div>
            <div className="flex items-center gap-2">
              <Play className="h-4 w-4 text-blue-500" />
              <span>{stats.inProgressTasks} In Progress</span>
            </div>
            <div className="flex items-center gap-2">
              <Progress value={stats.overallProgress} className="w-24 h-2" />
              <span>{stats.overallProgress}%</span>
            </div>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="border-b bg-background p-3">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Label className="text-sm">Project:</Label>
            <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Select project" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="project-1">Sunrise Heights</SelectItem>
                <SelectItem value="project-2">Green Valley Villas</SelectItem>
                <SelectItem value="project-3">Metro Commercial Hub</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator orientation="vertical" className="h-6" />

          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" onClick={() => setZoomLevel(Math.max(0, zoomLevel - 1))}>
              <ZoomIn className="h-4 w-4" />
            </Button>
            <span className="text-sm px-2">{currentZoom.label}</span>
            <Button variant="outline" size="icon" onClick={() => setZoomLevel(Math.min(zoomLevels.length - 1, zoomLevel + 1))}>
              <ZoomOut className="h-4 w-4" />
            </Button>
          </div>

          <Separator orientation="vertical" className="h-6" />

          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" onClick={() => navigateTimeline('prev')}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setViewStartDate(addDays(new Date(), -7))}>
              Today
            </Button>
            <Button variant="outline" size="icon" onClick={() => navigateTimeline('next')}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Gantt Chart Area */}
      <div className="flex-1 overflow-hidden">
        {!selectedProjectId ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">Select a Project</h3>
              <p className="text-muted-foreground">Choose a project to view its timeline</p>
            </div>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center h-full">
            <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="h-full flex">
            {/* Task List */}
            <div className="w-80 border-r flex-shrink-0 overflow-y-auto">
              <div className="sticky top-0 bg-muted/50 border-b p-2 font-medium text-sm">
                Task Name
              </div>
              {tasks.map((task) => {
                const status = statusConfig[task.status] || statusConfig.NOT_STARTED;
                return (
                  <div
                    key={task.id}
                    className="flex items-center gap-2 p-2 border-b hover:bg-muted/50 cursor-pointer"
                    style={{ paddingLeft: `${12 + task.indentLevel * 16}px` }}
                    onClick={() => {
                      setSelectedTask(task);
                      setShowEditDialog(true);
                    }}
                  >
                    <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: task.color || typeColors[task.type] }}
                        />
                        <span className="truncate font-medium text-sm">{task.name}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">{task.durationDays}d</Badge>
                        <Progress value={task.progress} className="flex-1 h-1.5" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Timeline Grid */}
            <div className="flex-1 overflow-auto">
              {/* Date Header */}
              <div className="sticky top-0 bg-muted/50 border-b z-10">
                <div className="flex" style={{ minWidth: `${visibleDates.length * 24}px` }}>
                  {visibleDates.map((date, index) => (
                    <div
                      key={index}
                      className={`flex-shrink-0 w-6 text-center text-xs py-1 border-r ${
                        isWeekend(date) ? 'bg-muted' : ''
                      } ${isSameDay(date, new Date()) ? 'bg-primary/10 font-bold' : ''}`}
                    >
                      {format(date, 'dd')}
                    </div>
                  ))}
                </div>
              </div>

              {/* Task Bars */}
              <div className="relative" style={{ minHeight: `${tasks.length * 44}px` }}>
                {/* Today Line */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-10"
                  style={{ left: `${differenceInDays(new Date(), viewStartDate) * 24}px` }}
                />

                {/* Task Bars */}
                {tasks.map((task, index) => {
                  const position = getTaskPosition(task);
                  const typeColor = task.color || typeColors[task.type];

                  return (
                    <TooltipProvider key={task.id}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div
                            className="absolute h-8 flex items-center cursor-pointer group"
                            style={{ top: `${index * 44 + 6}px`, ...position }}
                            onClick={() => {
                              setSelectedTask(task);
                              setShowEditDialog(true);
                            }}
                          >
                            <div
                              className="h-6 rounded border overflow-hidden relative group-hover:shadow-md transition-shadow"
                              style={{ width: '100%', borderLeft: `4px solid ${typeColor}` }}
                            >
                              <div
                                className="absolute inset-y-0 left-0"
                                style={{ width: `${task.progress}%`, backgroundColor: typeColor, opacity: 0.7 }}
                              />
                            </div>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-xs">
                          <div className="space-y-1">
                            <p className="font-medium">{task.name}</p>
                            <div className="text-xs text-muted-foreground">
                              {format(new Date(task.plannedStartDate), 'dd MMM')} - {format(new Date(task.plannedEndDate), 'dd MMM yyyy')}
                            </div>
                            <div className="flex items-center gap-2">
                              <Progress value={task.progress} className="flex-1 h-1" />
                              <span className="text-xs">{task.progress}%</span>
                            </div>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive" className="fixed bottom-4 right-4 max-w-md z-50">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

export default GanttChartTimeline;
