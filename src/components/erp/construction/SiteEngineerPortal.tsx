'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  HardHat,
  ClipboardCheck,
  Camera,
  Package,
  AlertTriangle,
  CheckCircle,
  Clock,
  Bell,
  Calendar,
  FileText,
  Send,
  Plus,
  Eye,
  Wrench,
  Building2,
  TrendingUp,
  ListTodo,
  BarChart3,
  BoxIcon,
  Upload,
  MessageSquare,
  User,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { useConstructionProjects, useConstructionMaterials, useConstructionMilestones } from '@/hooks/use-erp-api';

// Utility for class merging
const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

// Format date
const formatDate = (date: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

// Mock engineer data
const mockEngineer = {
  id: 'SE-ENG-001',
  name: 'Ramesh Kumar',
  email: 'ramesh.kumar@realestateserp.com',
  phone: '+91 98765 43210',
  assignedProject: 'Prestige Lakeside',
  role: 'Site Engineer',
  reportingTo: 'Vikram Singh (Construction Manager)',
};

// Mock notifications from Construction Manager
const mockNotifications = [
  { id: 'NOT-001', type: 'TASK_ASSIGNMENT', title: 'New Task Assigned', message: 'Complete foundation inspection for Block A by tomorrow', time: '2 hours ago', read: false },
  { id: 'NOT-002', type: 'INSPECTION', title: 'Inspection Scheduled', message: 'Quality inspection for Block B scheduled for Mar 18, 2024', time: '4 hours ago', read: false },
  { id: 'NOT-003', type: 'TASK_ASSIGNMENT', title: 'Task Update Required', message: 'Submit progress report for excavation work', time: '1 day ago', read: true },
  { id: 'NOT-004', type: 'MATERIAL', title: 'Material Request Approved', message: 'Your request for 500 bags of cement has been approved', time: '2 days ago', read: true },
];

// Mock tasks from Construction Manager
const mockTasks = [
  { id: 'TSK-001', title: 'Foundation Inspection - Block A', priority: 'HIGH', dueDate: '2024-03-17', status: 'PENDING', assignedBy: 'Vikram Singh', category: 'INSPECTION' },
  { id: 'TSK-002', title: 'Supervise Concrete Pouring', priority: 'HIGH', dueDate: '2024-03-17', status: 'IN_PROGRESS', assignedBy: 'Vikram Singh', category: 'SUPERVISION' },
  { id: 'TSK-003', title: 'Update Progress Report', priority: 'MEDIUM', dueDate: '2024-03-18', status: 'PENDING', assignedBy: 'Vikram Singh', category: 'REPORTING' },
  { id: 'TSK-004', title: 'Material Quality Check', priority: 'MEDIUM', dueDate: '2024-03-18', status: 'PENDING', assignedBy: 'Vikram Singh', category: 'QUALITY' },
  { id: 'TSK-005', title: 'Coordinate with Subcontractors', priority: 'LOW', dueDate: '2024-03-19', status: 'PENDING', assignedBy: 'Vikram Singh', category: 'COORDINATION' },
  { id: 'TSK-006', title: 'Safety Equipment Check', priority: 'HIGH', dueDate: '2024-03-16', status: 'COMPLETED', assignedBy: 'Vikram Singh', category: 'SAFETY' },
];

// Mock progress updates
const mockProgressUpdates = [
  { id: 'PRG-001', task: 'Foundation Work - Block A', progress: 75, date: '2024-03-16', status: 'ON_TRACK', notes: 'Concrete pouring 75% complete', photos: 3 },
  { id: 'PRG-002', task: 'Excavation - Block B', progress: 100, date: '2024-03-15', status: 'COMPLETED', notes: 'Excavation completed ahead of schedule', photos: 5 },
  { id: 'PRG-003', task: 'Steel Reinforcement', progress: 45, date: '2024-03-16', status: 'ON_TRACK', notes: 'Reinforcement work in progress', photos: 2 },
  { id: 'PRG-004', task: 'Plumbing Rough-in', progress: 30, date: '2024-03-16', status: 'DELAYED', notes: 'Waiting for material delivery', photos: 1 },
];

// Mock quality checks
const mockQualityChecks = [
  { id: 'QC-001', check: 'Concrete Strength Test', block: 'Block A', floor: 'Ground Floor', status: 'PASS', date: '2024-03-16', inspector: 'Ramesh Kumar', remarks: 'M30 grade achieved' },
  { id: 'QC-002', check: 'Steel Reinforcement Check', block: 'Block A', floor: 'Ground Floor', status: 'PASS', date: '2024-03-15', inspector: 'Ramesh Kumar', remarks: 'All bars as per drawing' },
  { id: 'QC-003', check: 'Waterproofing Test', block: 'Block B', floor: 'Basement', status: 'FAIL', date: '2024-03-16', inspector: 'Ramesh Kumar', remarks: 'Leakage detected in section C' },
  { id: 'QC-004', check: 'Plumbing Pressure Test', block: 'Block A', floor: 'First Floor', status: 'PENDING', date: '2024-03-17', inspector: 'Ramesh Kumar', remarks: 'Scheduled for tomorrow' },
  { id: 'QC-005', check: 'Electrical Conduit Check', block: 'Block A', floor: 'Ground Floor', status: 'PASS', date: '2024-03-14', inspector: 'Ramesh Kumar', remarks: 'All conduits properly laid' },
];

// Mock material requests
const mockMaterialRequests = [
  { id: 'MAT-001', material: 'Cement (53 Grade)', quantity: 500, unit: 'Bags', status: 'APPROVED', requestDate: '2024-03-14', requiredDate: '2024-03-18', approvedBy: 'Vikram Singh' },
  { id: 'MAT-002', material: 'Steel Bars (12mm)', quantity: 10, unit: 'Tonnes', status: 'PENDING', requestDate: '2024-03-16', requiredDate: '2024-03-20', approvedBy: null },
  { id: 'MAT-003', material: 'Sand (River)', quantity: 100, unit: 'Units', status: 'APPROVED', requestDate: '2024-03-12', requiredDate: '2024-03-15', approvedBy: 'Vikram Singh' },
  { id: 'MAT-004', material: 'Bricks (Standard)', quantity: 10000, unit: 'Pieces', status: 'REJECTED', requestDate: '2024-03-10', requiredDate: '2024-03-14', approvedBy: 'Vikram Singh', rejectionReason: 'Stock already available at site' },
];

// Mock daily reports
const mockDailyReports = [
  { id: 'DR-001', date: '2024-03-16', status: 'SUBMITTED', workForce: 45, tasksCompleted: 8, issues: 2, weather: 'Sunny' },
  { id: 'DR-002', date: '2024-03-15', status: 'APPROVED', workForce: 42, tasksCompleted: 10, issues: 1, weather: 'Cloudy' },
  { id: 'DR-003', date: '2024-03-14', status: 'APPROVED', workForce: 48, tasksCompleted: 12, issues: 0, weather: 'Sunny' },
];

export function SiteEngineerPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [progressUpdateOpen, setProgressUpdateOpen] = useState(false);
  const [qualityCheckOpen, setQualityCheckOpen] = useState(false);
  const [materialRequestOpen, setMaterialRequestOpen] = useState(false);
  const [dailyReportOpen, setDailyReportOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from APIs
  const { data: projectsData, isLoading: projectsLoading } = useConstructionProjects();
  const { data: materialsData, isLoading: materialsLoading } = useConstructionMaterials('current');
  const { data: milestonesData, isLoading: milestonesLoading } = useConstructionMilestones('current');

  const isLoading = projectsLoading || materialsLoading || milestonesLoading;

  // Enable real data when APIs have loaded
  React.useEffect(() => {
    if (projectsData || materialsData || milestonesData) {
      setUseRealData(true);
    }
  }, [projectsData, materialsData, milestonesData]);

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  const unreadNotifications = mockNotifications.filter(n => !n.read).length;

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'bg-red-100 text-red-700 border-red-200';
      case 'MEDIUM': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'LOW': return 'bg-green-100 text-green-700 border-green-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'COMPLETED': return 'bg-green-100 text-green-700 border-green-200';
      case 'APPROVED': return 'bg-green-100 text-green-700 border-green-200';
      case 'REJECTED': return 'bg-red-100 text-red-700 border-red-200';
      case 'PASS': return 'bg-green-100 text-green-700 border-green-200';
      case 'FAIL': return 'bg-red-100 text-red-700 border-red-200';
      case 'ON_TRACK': return 'bg-green-100 text-green-700 border-green-200';
      case 'DELAYED': return 'bg-red-100 text-red-700 border-red-200';
      case 'SUBMITTED': return 'bg-blue-100 text-blue-700 border-blue-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'TASK_ASSIGNMENT': return <ListTodo className="h-4 w-4 text-blue-600" />;
      case 'INSPECTION': return <ClipboardCheck className="h-4 w-4 text-purple-600" />;
      case 'MATERIAL': return <Package className="h-4 w-4 text-green-600" />;
      default: return <Bell className="h-4 w-4 text-gray-600" />;
    }
  };

  // Calculate stats
  const tasksToday = mockTasks.filter(t => t.status === 'PENDING' || t.status === 'IN_PROGRESS').length;
  const progressToday = mockProgressUpdates.reduce((acc, p) => acc + p.progress, 0) / mockProgressUpdates.length;
  const qualityChecksToday = mockQualityChecks.filter(q => q.date === '2024-03-16').length;
  const materialRequestsPending = mockMaterialRequests.filter(m => m.status === 'PENDING').length;

  return (
    <div className="space-y-6">
      {/* Engineer Header */}
      <Card className="bg-gradient-to-r from-teal-600 to-teal-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  {mockEngineer.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{mockEngineer.name}</h2>
                <div className="flex items-center gap-2 text-teal-100 text-sm">
                  <HardHat className="h-4 w-4" />
                  <span>{mockEngineer.role}</span>
                  <span>•</span>
                  <span>{mockEngineer.email}</span>
                </div>
                <div className="flex items-center gap-2 text-teal-100 text-sm mt-1">
                  <Building2 className="h-4 w-4" />
                  <span>Project: {mockEngineer.assignedProject}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button 
                variant="secondary" 
                size="sm" 
                className="relative bg-white/20 hover:bg-white/30 text-white border-white/30"
                onClick={() => setNotificationOpen(true)}
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
                    {unreadNotifications}
                  </span>
                )}
              </Button>
              <div className="text-right">
                <p className="text-sm text-teal-100">Reporting To</p>
                <p className="text-sm font-medium">{mockEngineer.reportingTo}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Tasks Today</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{tasksToday}</p>
              </div>
              <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                <ListTodo className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Progress Today</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{progressToday.toFixed(0)}%</p>
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
            </div>
            <Progress value={progressToday} className="mt-2 h-2" />
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Quality Checks</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{qualityChecksToday}</p>
              </div>
              <div className="p-3 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                <ClipboardCheck className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Material Requests</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{materialRequestsPending}</p>
                <p className="text-xs text-gray-500">Pending approval</p>
              </div>
              <div className="p-3 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
                <Package className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Workflow Notifications Banner */}
      {unreadNotifications > 0 && (
        <Card className="border-l-4 border-l-blue-500 bg-blue-50 dark:bg-blue-900/20">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <Bell className="h-5 w-5 text-blue-600" />
              <div className="flex-1">
                <p className="font-medium text-gray-900 dark:text-white">
                  You have {unreadNotifications} new notification{unreadNotifications > 1 ? 's' : ''} from Construction Manager
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {mockNotifications.find(n => !n.read)?.title}: {mockNotifications.find(n => !n.read)?.message}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setNotificationOpen(true)}>
                View All
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="tasks">My Tasks</TabsTrigger>
          <TabsTrigger value="progress">Progress Updates</TabsTrigger>
          <TabsTrigger value="quality">Quality</TabsTrigger>
          <TabsTrigger value="materials">Materials</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Today's Tasks */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Today's Tasks</CardTitle>
                  <CardDescription>Tasks assigned by Construction Manager</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('tasks')}>
                  View All <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {mockTasks.filter(t => t.status !== 'COMPLETED').slice(0, 5).map((task) => (
                    <div key={task.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className={cn(
                        "p-2 rounded-lg",
                        task.category === 'INSPECTION' && "bg-purple-100 dark:bg-purple-900/20",
                        task.category === 'SUPERVISION' && "bg-blue-100 dark:bg-blue-900/20",
                        task.category === 'REPORTING' && "bg-green-100 dark:bg-green-900/20",
                        task.category === 'QUALITY' && "bg-amber-100 dark:bg-amber-900/20",
                        task.category === 'COORDINATION' && "bg-teal-100 dark:bg-teal-900/20",
                        task.category === 'SAFETY' && "bg-red-100 dark:bg-red-900/20"
                      )}>
                        {task.category === 'INSPECTION' && <ClipboardCheck className="h-4 w-4 text-purple-600" />}
                        {task.category === 'SUPERVISION' && <HardHat className="h-4 w-4 text-blue-600" />}
                        {task.category === 'REPORTING' && <FileText className="h-4 w-4 text-green-600" />}
                        {task.category === 'QUALITY' && <CheckCircle className="h-4 w-4 text-amber-600" />}
                        {task.category === 'COORDINATION' && <User className="h-4 w-4 text-teal-600" />}
                        {task.category === 'SAFETY' && <AlertTriangle className="h-4 w-4 text-red-600" />}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 dark:text-white text-sm">{task.title}</p>
                        <p className="text-xs text-gray-500">Due: {formatDate(task.dueDate)}</p>
                      </div>
                      <Badge className={getPriorityColor(task.priority)}>{task.priority}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Progress */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Recent Progress Updates</CardTitle>
                  <CardDescription>Track work completion</CardDescription>
                </div>
                <Button size="sm" onClick={() => setProgressUpdateOpen(true)}>
                  <Plus className="h-4 w-4 mr-1" /> Update
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {mockProgressUpdates.map((progress) => (
                    <div key={progress.id} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium text-gray-900 dark:text-white text-sm">{progress.task}</p>
                        <Badge className={getStatusColor(progress.status)}>{progress.status.replace('_', ' ')}</Badge>
                      </div>
                      <Progress value={progress.progress} className="h-2 mb-2" />
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>{progress.progress}% complete</span>
                        <span className="flex items-center gap-1">
                          <Camera className="h-3 w-3" /> {progress.photos} photos
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quality Status */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Quality Check Status</CardTitle>
                  <CardDescription>Recent inspections</CardDescription>
                </div>
                <Button size="sm" onClick={() => setQualityCheckOpen(true)}>
                  <Plus className="h-4 w-4 mr-1" /> New Check
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {mockQualityChecks.slice(0, 4).map((check) => (
                    <div key={check.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className={cn(
                        "p-2 rounded-lg",
                        check.status === 'PASS' && "bg-green-100 dark:bg-green-900/20",
                        check.status === 'FAIL' && "bg-red-100 dark:bg-red-900/20",
                        check.status === 'PENDING' && "bg-amber-100 dark:bg-amber-900/20"
                      )}>
                        {check.status === 'PASS' && <CheckCircle className="h-4 w-4 text-green-600" />}
                        {check.status === 'FAIL' && <AlertTriangle className="h-4 w-4 text-red-600" />}
                        {check.status === 'PENDING' && <Clock className="h-4 w-4 text-amber-600" />}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 dark:text-white text-sm">{check.check}</p>
                        <p className="text-xs text-gray-500">{check.block} - {check.floor}</p>
                      </div>
                      <Badge className={getStatusColor(check.status)}>{check.status}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
                <CardDescription>Common operations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  <Button className="h-auto py-4 flex-col" onClick={() => setProgressUpdateOpen(true)}>
                    <BarChart3 className="h-5 w-5 mb-1" />
                    <span className="text-sm">Update Progress</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col" onClick={() => setQualityCheckOpen(true)}>
                    <ClipboardCheck className="h-5 w-5 mb-1" />
                    <span className="text-sm">Quality Check</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col" onClick={() => setMaterialRequestOpen(true)}>
                    <Package className="h-5 w-5 mb-1" />
                    <span className="text-sm">Request Material</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-4 flex-col" onClick={() => setDailyReportOpen(true)}>
                    <FileText className="h-5 w-5 mb-1" />
                    <span className="text-sm">Daily Report</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Daily Report Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Daily Reports</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Date</TableHead>
                    <TableHead>Workforce</TableHead>
                    <TableHead>Tasks Completed</TableHead>
                    <TableHead>Issues</TableHead>
                    <TableHead>Weather</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockDailyReports.map((report) => (
                    <TableRow key={report.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{formatDate(report.date)}</TableCell>
                      <TableCell>{report.workForce}</TableCell>
                      <TableCell>{report.tasksCompleted}</TableCell>
                      <TableCell>
                        {report.issues > 0 ? (
                          <Badge variant="outline" className="text-amber-600 border-amber-200">{report.issues} issue{report.issues > 1 ? 's' : ''}</Badge>
                        ) : (
                          <Badge variant="outline" className="text-green-600 border-green-200">No issues</Badge>
                        )}
                      </TableCell>
                      <TableCell>{report.weather}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(report.status)}>{report.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* My Tasks Tab */}
        <TabsContent value="tasks" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>My Tasks</CardTitle>
              <CardDescription>Tasks assigned by Construction Manager</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Task</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Assigned By</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockTasks.map((task) => (
                    <TableRow key={task.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell>
                        <p className="font-medium text-gray-900 dark:text-white">{task.title}</p>
                        <p className="text-xs text-gray-500">{task.id}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{task.category}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getPriorityColor(task.priority)}>{task.priority}</Badge>
                      </TableCell>
                      <TableCell>{formatDate(task.dueDate)}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(task.status)}>{task.status.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell className="text-gray-600">{task.assignedBy}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {task.status !== 'COMPLETED' && (
                            <Button size="sm" variant="outline">
                              <CheckCircle className="h-4 w-4 mr-1" /> Complete
                            </Button>
                          )}
                          <Button size="sm" variant="ghost">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Progress Updates Tab */}
        <TabsContent value="progress" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Progress Updates</CardTitle>
                <CardDescription>Track and submit daily progress</CardDescription>
              </div>
              <Button onClick={() => setProgressUpdateOpen(true)}>
                <Plus className="h-4 w-4 mr-2" /> New Progress Update
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Task</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Photos</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockProgressUpdates.map((progress) => (
                    <TableRow key={progress.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{progress.task}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={progress.progress} className="w-20 h-2" />
                          <span className="text-sm">{progress.progress}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(progress.status)}>{progress.status.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>{formatDate(progress.date)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Camera className="h-4 w-4 text-gray-400" />
                          <span>{progress.photos}</span>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-gray-600">{progress.notes}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Quality Tab */}
        <TabsContent value="quality" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Quality Check Log</CardTitle>
                <CardDescription>Record and track quality inspections</CardDescription>
              </div>
              <Button onClick={() => setQualityCheckOpen(true)}>
                <Plus className="h-4 w-4 mr-2" /> New Quality Check
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Check Type</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Inspector</TableHead>
                    <TableHead>Remarks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockQualityChecks.map((check) => (
                    <TableRow key={check.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{check.check}</TableCell>
                      <TableCell>
                        <div>
                          <p className="text-gray-900 dark:text-white">{check.block}</p>
                          <p className="text-xs text-gray-500">{check.floor}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(check.status)}>{check.status}</Badge>
                      </TableCell>
                      <TableCell>{formatDate(check.date)}</TableCell>
                      <TableCell>{check.inspector}</TableCell>
                      <TableCell className="max-w-xs truncate text-gray-600">{check.remarks}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Materials Tab */}
        <TabsContent value="materials" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Material Requests</CardTitle>
                <CardDescription>Request materials from Construction Manager</CardDescription>
              </div>
              <Button onClick={() => setMaterialRequestOpen(true)}>
                <Plus className="h-4 w-4 mr-2" /> Request Material
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Material</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Required By</TableHead>
                    <TableHead>Request Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Approved By</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockMaterialRequests.map((request) => (
                    <TableRow key={request.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell className="font-medium">{request.material}</TableCell>
                      <TableCell>{request.quantity} {request.unit}</TableCell>
                      <TableCell>{formatDate(request.requiredDate)}</TableCell>
                      <TableCell>{formatDate(request.requestDate)}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(request.status)}>{request.status}</Badge>
                      </TableCell>
                      <TableCell>
                        {request.approvedBy || (request.status === 'PENDING' ? 'Awaiting approval' : '-')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Progress Update Dialog */}
      <Dialog open={progressUpdateOpen} onOpenChange={setProgressUpdateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Submit Progress Update</DialogTitle>
            <DialogDescription>Update the progress of your assigned tasks</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select Task</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select a task" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="foundation">Foundation Work - Block A</SelectItem>
                  <SelectItem value="excavation">Excavation - Block B</SelectItem>
                  <SelectItem value="steel">Steel Reinforcement</SelectItem>
                  <SelectItem value="plumbing">Plumbing Rough-in</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Progress Percentage</Label>
              <Input type="number" placeholder="Enter percentage (0-100)" min="0" max="100" />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ON_TRACK">On Track</SelectItem>
                  <SelectItem value="DELAYED">Delayed</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea placeholder="Describe the progress made..." rows={3} />
            </div>
            <div className="space-y-2">
              <Label>Photo Upload</Label>
              <div className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg p-6 text-center">
                <Camera className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-500 mb-2">Upload site photos</p>
                <Button variant="outline" size="sm">
                  <Upload className="h-4 w-4 mr-2" /> Choose Files
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProgressUpdateOpen(false)}>Cancel</Button>
            <Button onClick={() => setProgressUpdateOpen(false)}>
              <Send className="h-4 w-4 mr-2" /> Submit Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Quality Check Dialog */}
      <Dialog open={qualityCheckOpen} onOpenChange={setQualityCheckOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New Quality Check</DialogTitle>
            <DialogDescription>Record a quality inspection result</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Check Type</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select check type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="concrete">Concrete Strength Test</SelectItem>
                  <SelectItem value="steel">Steel Reinforcement Check</SelectItem>
                  <SelectItem value="waterproof">Waterproofing Test</SelectItem>
                  <SelectItem value="plumbing">Plumbing Pressure Test</SelectItem>
                  <SelectItem value="electrical">Electrical Conduit Check</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Block</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select block" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="block-a">Block A</SelectItem>
                    <SelectItem value="block-b">Block B</SelectItem>
                    <SelectItem value="block-c">Block C</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Floor</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select floor" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="basement">Basement</SelectItem>
                    <SelectItem value="ground">Ground Floor</SelectItem>
                    <SelectItem value="first">First Floor</SelectItem>
                    <SelectItem value="second">Second Floor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Result</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select result" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PASS">Pass</SelectItem>
                  <SelectItem value="FAIL">Fail</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Remarks</Label>
              <Textarea placeholder="Enter inspection remarks..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQualityCheckOpen(false)}>Cancel</Button>
            <Button onClick={() => setQualityCheckOpen(false)}>
              <ClipboardCheck className="h-4 w-4 mr-2" /> Submit Check
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Material Request Dialog */}
      <Dialog open={materialRequestOpen} onOpenChange={setMaterialRequestOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Request Material</DialogTitle>
            <DialogDescription>Submit a material request to Construction Manager</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Material Name</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select material" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cement">Cement (53 Grade)</SelectItem>
                  <SelectItem value="steel">Steel Bars</SelectItem>
                  <SelectItem value="sand">Sand (River)</SelectItem>
                  <SelectItem value="bricks">Bricks (Standard)</SelectItem>
                  <SelectItem value="aggregate">Aggregate</SelectItem>
                  <SelectItem value="paint">Paint</SelectItem>
                  <SelectItem value="tiles">Tiles</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input type="number" placeholder="Enter quantity" />
              </div>
              <div className="space-y-2">
                <Label>Unit</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select unit" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bags">Bags</SelectItem>
                    <SelectItem value="tonnes">Tonnes</SelectItem>
                    <SelectItem value="units">Units</SelectItem>
                    <SelectItem value="pieces">Pieces</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Required By Date</Label>
              <Input type="date" />
            </div>
            <div className="space-y-2">
              <Label>Justification</Label>
              <Textarea placeholder="Explain why this material is needed..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMaterialRequestOpen(false)}>Cancel</Button>
            <Button onClick={() => setMaterialRequestOpen(false)}>
              <Send className="h-4 w-4 mr-2" /> Submit Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Daily Report Dialog */}
      <Dialog open={dailyReportOpen} onOpenChange={setDailyReportOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Submit Daily Report</DialogTitle>
            <DialogDescription>Submit your daily work summary to Construction Manager</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date</Label>
                <Input type="date" defaultValue={new Date().toISOString().split('T')[0]} />
              </div>
              <div className="space-y-2">
                <Label>Weather</Label>
                <Select>
                  <SelectTrigger><SelectValue placeholder="Select weather" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sunny">Sunny</SelectItem>
                    <SelectItem value="cloudy">Cloudy</SelectItem>
                    <SelectItem value="rainy">Rainy</SelectItem>
                    <SelectItem value="windy">Windy</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Total Workforce</Label>
                <Input type="number" placeholder="Number of workers" />
              </div>
              <div className="space-y-2">
                <Label>Tasks Completed</Label>
                <Input type="number" placeholder="Number of tasks" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Work Summary</Label>
              <Textarea placeholder="Describe the work done today..." rows={3} />
            </div>
            <div className="space-y-2">
              <Label>Issues / Challenges</Label>
              <Textarea placeholder="Report any issues or challenges faced..." rows={2} />
            </div>
            <div className="space-y-2">
              <Label>Next Day Plan</Label>
              <Textarea placeholder="Outline the plan for tomorrow..." rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDailyReportOpen(false)}>Cancel</Button>
            <Button onClick={() => setDailyReportOpen(false)}>
              <FileText className="h-4 w-4 mr-2" /> Submit Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Notifications Dialog */}
      <Dialog open={notificationOpen} onOpenChange={setNotificationOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Notifications</DialogTitle>
            <DialogDescription>Updates from Construction Manager</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {mockNotifications.map((notification) => (
              <div
                key={notification.id}
                className={cn(
                  "p-3 rounded-lg border",
                  notification.read ? "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700" : "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-white dark:bg-gray-700 rounded-lg">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900 dark:text-white text-sm">{notification.title}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{notification.message}</p>
                    <p className="text-xs text-gray-500 mt-1">{notification.time}</p>
                  </div>
                  {!notification.read && (
                    <div className="h-2 w-2 rounded-full bg-blue-600 mt-2" />
                  )}
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNotificationOpen(false)}>Close</Button>
            <Button onClick={() => setNotificationOpen(false)}>Mark All Read</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default SiteEngineerPortal;
