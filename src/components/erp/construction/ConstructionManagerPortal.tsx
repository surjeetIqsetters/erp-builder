'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Building2, HardHat, Calendar, CheckCircle, AlertTriangle, Users, BarChart3, Wrench,
  Bell, Clock, TrendingUp, TrendingDown, Eye, Edit, Plus, ArrowUpRight, Settings,
  FileText, Truck, UserCheck, Award, Target, Activity, MapPin, Phone, Mail, Send,
  ClipboardCheck, AlertCircle, WrenchIcon, Hammer, Shield, PieChart, Loader2
} from 'lucide-react';
import { useConstructionProjects, useConstructionMaterials, useConstructionMilestones } from '@/hooks/use-erp-api';

const cn = (...classes: (string | boolean | undefined)[]) => classes.filter(Boolean).join(' ');

const formatDate = (date: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

const formatDaysRemaining = (deadline: string) => {
  const days = Math.ceil((new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return days;
};

// Mock data for Construction Manager
const mockConstructionManager = {
  id: 'CM-001',
  name: 'Sanjay Patel',
  email: 'sanjay.patel@realestateserp.com',
  department: 'Construction',
  teamSize: 8,
  phone: '+91 98765 43210',
  location: 'Bangalore HQ',
};

// Workflow notifications from other roles
const mockWorkflowNotifications = [
  { id: 'WF-001', from: 'Site Engineer - Ravi Kumar', message: 'Tower A foundation work 90% complete, ready for inspection', type: 'PROGRESS', time: '15 min ago', priority: 'MEDIUM', project: 'Prestige Lakeside' },
  { id: 'WF-002', from: 'Sales Team', message: 'Customer visit scheduled for Tower B units - need status update', type: 'VISIT_REQUEST', time: '30 min ago', priority: 'HIGH', project: 'Brigade Gateway' },
  { id: 'WF-003', from: 'Finance Manager', message: 'Material payment of ₹25L pending for cement supplier', type: 'BUDGET_ALERT', time: '1 hour ago', priority: 'HIGH', project: 'Urban Heights' },
  { id: 'WF-004', from: 'Site Engineer - Priya Sharma', message: 'Quality issue detected in plumbing work Block C', type: 'QUALITY_ALERT', time: '2 hours ago', priority: 'HIGH', project: 'Prestige Lakeside' },
  { id: 'WF-005', from: 'Managing Director', message: 'Milestone approval request for Phase 2 completion', type: 'APPROVAL', time: '3 hours ago', priority: 'MEDIUM', project: 'Brigade Gateway' },
  { id: 'WF-006', from: 'Sales Team', message: 'Handover documentation needed for Unit A-401', type: 'HANDOVER', time: '4 hours ago', priority: 'MEDIUM', project: 'Urban Heights' },
];

// Projects data
const mockProjects = [
  { 
    id: 'PRJ-001', 
    name: 'Prestige Lakeside', 
    location: 'Whitefield, Bangalore',
    totalUnits: 250,
    soldUnits: 180,
    overallProgress: 65,
    currentPhase: 'Structure Work',
    startDate: '2023-01-15',
    expectedCompletion: '2025-06-30',
    budget: 85,
    budgetUsed: 52,
    status: 'ON_TRACK',
    siteEngineer: 'Ravi Kumar',
    laborStrength: 145,
  },
  { 
    id: 'PRJ-002', 
    name: 'Brigade Gateway', 
    location: 'Yelahanka, Bangalore',
    totalUnits: 180,
    soldUnits: 95,
    overallProgress: 45,
    currentPhase: 'Foundation',
    startDate: '2023-06-01',
    expectedCompletion: '2026-03-31',
    budget: 72,
    budgetUsed: 28,
    status: 'ON_TRACK',
    siteEngineer: 'Priya Sharma',
    laborStrength: 98,
  },
  { 
    id: 'PRJ-003', 
    name: 'Urban Heights', 
    location: 'Electronic City, Bangalore',
    totalUnits: 120,
    soldUnits: 110,
    overallProgress: 92,
    currentPhase: 'Finishing Work',
    startDate: '2022-03-01',
    expectedCompletion: '2024-04-30',
    budget: 45,
    budgetUsed: 42,
    status: 'DELAYED',
    siteEngineer: 'Amit Joshi',
    laborStrength: 62,
  },
  { 
    id: 'PRJ-004', 
    name: 'Green Valley Villas', 
    location: 'Sarjapur, Bangalore',
    totalUnits: 50,
    soldUnits: 35,
    overallProgress: 30,
    currentPhase: 'Foundation',
    startDate: '2023-09-15',
    expectedCompletion: '2025-12-31',
    budget: 55,
    budgetUsed: 15,
    status: 'ON_TRACK',
    siteEngineer: 'Suresh Babu',
    laborStrength: 78,
  },
];

// Milestones data
const mockMilestones = [
  { id: 'MS-001', project: 'Prestige Lakeside', milestone: 'Tower A Structure Complete', status: 'COMPLETED', deadline: '2024-01-15', assignedEngineer: 'Ravi Kumar', progress: 100, approvalStatus: 'APPROVED' },
  { id: 'MS-002', project: 'Prestige Lakeside', milestone: 'Tower B Foundation', status: 'IN_PROGRESS', deadline: '2024-02-28', assignedEngineer: 'Ravi Kumar', progress: 75, approvalStatus: 'PENDING' },
  { id: 'MS-003', project: 'Brigade Gateway', milestone: 'Phase 1 Excavation', status: 'COMPLETED', deadline: '2024-01-30', assignedEngineer: 'Priya Sharma', progress: 100, approvalStatus: 'APPROVED' },
  { id: 'MS-004', project: 'Brigade Gateway', milestone: 'Foundation Work - Block A', status: 'IN_PROGRESS', deadline: '2024-03-15', assignedEngineer: 'Priya Sharma', progress: 45, approvalStatus: 'NOT_SUBMITTED' },
  { id: 'MS-005', project: 'Urban Heights', milestone: 'Final Handover Preparation', status: 'IN_PROGRESS', deadline: '2024-04-15', assignedEngineer: 'Amit Joshi', progress: 85, approvalStatus: 'PENDING' },
  { id: 'MS-006', project: 'Urban Heights', milestone: 'Amenities Completion', status: 'COMPLETED', deadline: '2024-02-28', assignedEngineer: 'Amit Joshi', progress: 100, approvalStatus: 'APPROVED' },
  { id: 'MS-007', project: 'Green Valley Villas', milestone: 'Villa 1-10 Foundation', status: 'IN_PROGRESS', deadline: '2024-03-31', assignedEngineer: 'Suresh Babu', progress: 60, approvalStatus: 'NOT_SUBMITTED' },
  { id: 'MS-008', project: 'Prestige Lakeside', milestone: 'Club House Construction', status: 'NOT_STARTED', deadline: '2024-05-15', assignedEngineer: 'Ravi Kumar', progress: 0, approvalStatus: 'NOT_SUBMITTED' },
];

// Quality checks data
const mockQualityChecks = [
  { id: 'QC-001', project: 'Prestige Lakeside', area: 'Tower A - 5th Floor Slab', type: 'Concrete Strength Test', status: 'PASSED', date: '2024-02-20', inspectedBy: 'External Lab', score: 95 },
  { id: 'QC-002', project: 'Prestige Lakeside', area: 'Tower B - Foundation', type: 'Soil Testing', status: 'PASSED', date: '2024-02-18', inspectedBy: 'Geo Tech Lab', score: 88 },
  { id: 'QC-003', project: 'Brigade Gateway', area: 'Block A - Excavation', type: 'Foundation Depth Check', status: 'PASSED', date: '2024-02-15', inspectedBy: 'Internal QC', score: 92 },
  { id: 'QC-004', project: 'Urban Heights', area: 'Block C - Plumbing', type: 'Pressure Test', status: 'FAILED', date: '2024-02-22', inspectedBy: 'Internal QC', score: 45, issue: 'Water leakage detected in 3 joints' },
  { id: 'QC-005', project: 'Urban Heights', area: 'Block A - Electrical', type: 'Wiring Inspection', status: 'PASSED', date: '2024-02-19', inspectedBy: 'Electrical Inspector', score: 90 },
  { id: 'QC-006', project: 'Green Valley Villas', area: 'Villa 1-5 Foundation', type: 'Reinforcement Check', status: 'PENDING', date: '2024-02-25', inspectedBy: 'Internal QC', score: null },
];

// Quality alerts
const mockQualityAlerts = [
  { id: 'QA-001', project: 'Urban Heights', issue: 'Plumbing leakage in Block C', severity: 'HIGH', reportedBy: 'Amit Joshi', date: '2024-02-22', status: 'OPEN', action: 'Rectification in progress' },
  { id: 'QA-002', project: 'Prestige Lakeside', issue: 'Hairline cracks in Tower A wall', severity: 'MEDIUM', reportedBy: 'Ravi Kumar', date: '2024-02-21', status: 'IN_PROGRESS', action: 'Grouting work scheduled' },
  { id: 'QA-003', project: 'Brigade Gateway', issue: 'Concrete mix ratio deviation', severity: 'LOW', reportedBy: 'Priya Sharma', date: '2024-02-20', status: 'RESOLVED', action: 'Corrective action taken' },
];

// Scheduled inspections
const mockScheduledInspections = [
  { id: 'SI-001', project: 'Prestige Lakeside', type: 'Tower B Foundation Inspection', date: '2024-02-28', inspector: 'BBMP Official', status: 'SCHEDULED' },
  { id: 'SI-002', project: 'Urban Heights', type: 'Final Building Inspection', date: '2024-03-05', inspector: 'BDA Commissioner', status: 'SCHEDULED' },
  { id: 'SI-003', project: 'Brigade Gateway', type: 'Structural Safety Audit', date: '2024-03-10', inspector: 'Structural Engineer', status: 'PENDING_CONFIRMATION' },
  { id: 'SI-004', project: 'Green Valley Villas', type: 'Foundation Stage Inspection', date: '2024-03-15', inspector: 'Internal QC Team', status: 'SCHEDULED' },
];

// Resources - Materials
const mockMaterials = [
  { id: 'MAT-001', name: 'Cement', supplier: 'ACC Cements', currentStock: 850, unit: 'bags', reorderLevel: 500, status: 'ADEQUATE', lastOrdered: '2024-02-15', pricePerUnit: 380 },
  { id: 'MAT-002', name: 'Steel TMT Bars', supplier: 'TATA Steel', currentStock: 45, unit: 'tons', reorderLevel: 30, status: 'ADEQUATE', lastOrdered: '2024-02-10', pricePerUnit: 52000 },
  { id: 'MAT-003', name: 'Bricks', supplier: 'Local Supplier', currentStock: 25000, unit: 'pieces', reorderLevel: 20000, status: 'ADEQUATE', lastOrdered: '2024-02-18', pricePerUnit: 8 },
  { id: 'MAT-004', name: 'Sand', supplier: 'River Sand Co.', currentStock: 120, unit: 'cubic meters', reorderLevel: 100, status: 'LOW', lastOrdered: '2024-02-05', pricePerUnit: 1200 },
  { id: 'MAT-005', name: 'Aggregate', supplier: 'Quarry Direct', currentStock: 85, unit: 'cubic meters', reorderLevel: 80, status: 'LOW', lastOrdered: '2024-02-08', pricePerUnit: 950 },
  { id: 'MAT-006', name: 'Paint', supplier: 'Asian Paints', currentStock: 150, unit: 'liters', reorderLevel: 200, status: 'CRITICAL', lastOrdered: '2024-01-25', pricePerUnit: 350 },
  { id: 'MAT-007', name: 'Electrical Wires', supplier: 'Polycab', currentStock: 2500, unit: 'meters', reorderLevel: 2000, status: 'ADEQUATE', lastOrdered: '2024-02-12', pricePerUnit: 25 },
  { id: 'MAT-008', name: 'PVC Pipes', supplier: 'Finolex', currentStock: 180, unit: 'pieces', reorderLevel: 150, status: 'ADEQUATE', lastOrdered: '2024-02-20', pricePerUnit: 450 },
];

// Resources - Labor
const mockLaborData = [
  { project: 'Prestige Lakeside', total: 145, skilled: 85, unskilled: 60, present: 138, absenteeism: 4.8 },
  { project: 'Brigade Gateway', total: 98, skilled: 55, unskilled: 43, present: 92, absenteeism: 6.1 },
  { project: 'Urban Heights', total: 62, skilled: 40, unskilled: 22, present: 58, absenteeism: 6.5 },
  { project: 'Green Valley Villas', total: 78, skilled: 48, unskilled: 30, present: 75, absenteeism: 3.8 },
];

// Team members - Site Engineers
const mockTeamMembers = [
  { id: 'SE-001', name: 'Ravi Kumar', email: 'ravi.kumar@realestateserp.com', phone: '+91 98765 43211', assignedProject: 'Prestige Lakeside', experience: '8 years', tasksCompleted: 45, tasksInProgress: 12, performance: 92, status: 'ACTIVE' },
  { id: 'SE-002', name: 'Priya Sharma', email: 'priya.sharma@realestateserp.com', phone: '+91 98765 43212', assignedProject: 'Brigade Gateway', experience: '6 years', tasksCompleted: 38, tasksInProgress: 15, performance: 88, status: 'ACTIVE' },
  { id: 'SE-003', name: 'Amit Joshi', email: 'amit.joshi@realestateserp.com', phone: '+91 98765 43213', assignedProject: 'Urban Heights', experience: '5 years', tasksCompleted: 42, tasksInProgress: 8, performance: 85, status: 'ACTIVE' },
  { id: 'SE-004', name: 'Suresh Babu', email: 'suresh.babu@realestateserp.com', phone: '+91 98765 43214', assignedProject: 'Green Valley Villas', experience: '7 years', tasksCompleted: 35, tasksInProgress: 18, performance: 90, status: 'ACTIVE' },
  { id: 'SE-005', name: 'Kavitha Rao', email: 'kavitha.rao@realestateserp.com', phone: '+91 98765 43215', assignedProject: 'Multiple', experience: '4 years', tasksCompleted: 28, tasksInProgress: 10, performance: 82, status: 'ON_LEAVE' },
  { id: 'SE-006', name: 'Manjunath G', email: 'manjunath.g@realestateserp.com', phone: '+91 98765 43216', assignedProject: 'Multiple', experience: '3 years', tasksCompleted: 22, tasksInProgress: 8, performance: 78, status: 'ACTIVE' },
];

// Handovers due
const mockHandoversDue = [
  { id: 'HD-001', project: 'Urban Heights', unit: 'A-401', customer: 'Rajesh Mehta', scheduledDate: '2024-03-01', status: 'ON_TIME' },
  { id: 'HD-002', project: 'Urban Heights', unit: 'A-402', customer: 'Sneha Patel', scheduledDate: '2024-03-05', status: 'ON_TIME' },
  { id: 'HD-003', project: 'Urban Heights', unit: 'B-201', customer: 'Vikram Desai', scheduledDate: '2024-03-10', status: 'AT_RISK' },
  { id: 'HD-004', project: 'Urban Heights', unit: 'B-301', customer: 'Meena Kumari', scheduledDate: '2024-03-15', status: 'ON_TIME' },
];

export function ConstructionManagerPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [milestoneDialogOpen, setMilestoneDialogOpen] = useState(false);
  const [selectedMilestone, setSelectedMilestone] = useState<typeof mockMilestones[0] | null>(null);
  const [qualityDialogOpen, setQualityDialogOpen] = useState(false);
  const [selectedQualityIssue, setSelectedQualityIssue] = useState<typeof mockQualityAlerts[0] | null>(null);
  const [materialDialogOpen, setMaterialDialogOpen] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<typeof mockMaterials[0] | null>(null);
  const [teamDialogOpen, setTeamDialogOpen] = useState(false);
  const [selectedTeamMember, setSelectedTeamMember] = useState<typeof mockTeamMembers[0] | null>(null);
  const [scheduleInspectionOpen, setScheduleInspectionOpen] = useState(false);
  const [assignTaskOpen, setAssignTaskOpen] = useState(false);
  const [useRealData, setUseRealData] = useState(false);

  // Fetch real data from APIs
  const { data: projectsData, isLoading: projectsLoading } = useConstructionProjects();
  const { data: materialsData, isLoading: materialsLoading } = useConstructionMaterials('current');
  const { data: milestonesData, isLoading: milestonesLoading } = useConstructionMilestones('current');

  const isLoading = projectsLoading || materialsLoading || milestonesLoading;

  // Use real data when available
  const projects = useRealData && projectsData ? projectsData : mockProjects;
  const materials = useRealData && materialsData ? materialsData : mockMaterials;
  const milestones = useRealData && milestonesData ? milestonesData : mockMilestones;

  // Enable real data when APIs have loaded
  React.useEffect(() => {
    if (projectsData || materialsData || milestonesData) {
      setUseRealData(true);
    }
  }, [projectsData, materialsData, milestonesData]);

  // Calculate stats
  const overallProgress = Math.round(projects.reduce((sum: number, p: { overallProgress: number }) => sum + p.overallProgress, 0) / projects.length);
  const milestonesAchieved = milestones.filter((m: { status: string }) => m.status === 'COMPLETED').length;
  const avgQualityScore = Math.round(mockQualityChecks.filter(q => q.score).reduce((sum, q) => sum + (q.score || 0), 0) / mockQualityChecks.filter(q => q.score).length);
  const handoversDue = mockHandoversDue.length;
  const criticalAlerts = mockQualityAlerts.filter(a => a.severity === 'HIGH' && a.status === 'OPEN').length;
  const lowMaterials = materials.filter((m: { status: string }) => m.status === 'LOW' || m.status === 'CRITICAL').length;

  // Show loading only on initial load
  if (isLoading && !useRealData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
      case 'PASSED':
      case 'APPROVED':
      case 'RESOLVED':
      case 'ON_TRACK':
      case 'ON_TIME':
      case 'ADEQUATE':
      case 'ACTIVE':
      case 'SCHEDULED':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'IN_PROGRESS':
      case 'PENDING':
      case 'NOT_SUBMITTED':
      case 'PENDING_CONFIRMATION':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'DELAYED':
      case 'FAILED':
      case 'OPEN':
      case 'AT_RISK':
      case 'CRITICAL':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'NOT_STARTED':
      case 'LOW':
      case 'ON_LEAVE':
        return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'HIGH':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'MEDIUM':
        return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'LOW_SEVERITY':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'bg-red-100 text-red-700 border-red-200';
      case 'MEDIUM': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'LOW': return 'bg-blue-100 text-blue-700 border-blue-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'PROGRESS': return <BarChart3 className="h-4 w-4 text-blue-600" />;
      case 'VISIT_REQUEST': return <Calendar className="h-4 w-4 text-purple-600" />;
      case 'BUDGET_ALERT': return <AlertTriangle className="h-4 w-4 text-amber-600" />;
      case 'QUALITY_ALERT': return <AlertCircle className="h-4 w-4 text-red-600" />;
      case 'APPROVAL': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'HANDOVER': return <Building2 className="h-4 w-4 text-indigo-600" />;
      default: return <Bell className="h-4 w-4 text-gray-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Construction Manager Header */}
      <Card className="bg-gradient-to-r from-orange-600 to-orange-500 text-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-white/30">
                <AvatarFallback className="bg-white/20 text-white text-lg">
                  {mockConstructionManager.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{mockConstructionManager.name}</h2>
                <div className="flex items-center gap-2 text-orange-100 text-sm">
                  <span>Construction Manager</span>
                  <span>•</span>
                  <span>Team of {mockConstructionManager.teamSize}</span>
                  <span>•</span>
                  <span>{mockConstructionManager.location}</span>
                </div>
                <p className="text-xs text-orange-200 mt-1">{mockConstructionManager.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-sm text-orange-100">Active Projects</p>
                <p className="text-2xl font-bold">{mockProjects.length}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-orange-100">Overall Progress</p>
                <p className="text-2xl font-bold">{overallProgress}%</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-orange-100">Critical Alerts</p>
                <p className="text-2xl font-bold text-red-200">{criticalAlerts}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Workflow Notifications from Other Roles */}
      <Card className="border-amber-200 bg-amber-50 dark:bg-amber-900/10">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Bell className="h-5 w-5 text-amber-600" />
              Workflow Updates
            </CardTitle>
            <Badge variant="outline" className="bg-amber-100 text-amber-700">
              {mockWorkflowNotifications.length} pending
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {mockWorkflowNotifications.map((notification) => (
              <div key={notification.id} className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border border-amber-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gray-100 dark:bg-gray-700 rounded-lg">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{notification.message}</p>
                    <p className="text-xs text-gray-500">
                      From: {notification.from} • {notification.project} • {notification.time}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={getPriorityColor(notification.priority)}>{notification.priority}</Badge>
                  <Button size="sm" variant="outline">View</Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Overall Progress</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{overallProgress}%</p>
              </div>
              <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                <BarChart3 className="h-5 w-5 text-blue-600" />
              </div>
            </div>
            <Progress value={overallProgress} className="mt-2 h-1.5" />
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Milestones Achieved</p>
                <p className="text-2xl font-bold text-green-600">{milestonesAchieved}/{mockMilestones.length}</p>
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg">
                <Target className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Quality Score</p>
                <p className="text-2xl font-bold text-purple-600">{avgQualityScore}%</p>
              </div>
              <div className="p-3 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                <Award className="h-5 w-5 text-purple-600" />
              </div>
            </div>
            <Progress value={avgQualityScore} className="mt-2 h-1.5" />
          </CardContent>
        </Card>
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Handovers Due</p>
                <p className="text-2xl font-bold text-orange-600">{handoversDue}</p>
              </div>
              <div className="p-3 bg-orange-100 dark:bg-orange-900/20 rounded-lg">
                <Building2 className="h-5 w-5 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 dark:bg-gray-800 p-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="milestones">Milestones</TabsTrigger>
          <TabsTrigger value="quality">Quality</TabsTrigger>
          <TabsTrigger value="resources">Resources</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Projects Progress Overview */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Projects Progress</CardTitle>
                  <CardDescription>Current status of active projects</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('projects')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {mockProjects.map((project) => (
                  <div key={project.id} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-gray-500" />
                        <span className="font-medium text-gray-900 dark:text-white">{project.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold">{project.overallProgress}%</span>
                        <Badge className={getStatusColor(project.status)}>{project.status.replace('_', ' ')}</Badge>
                      </div>
                    </div>
                    <Progress value={project.overallProgress} className="h-2" />
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>{project.currentPhase}</span>
                      <span>Engineer: {project.siteEngineer}</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Upcoming Milestones */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Upcoming Milestones</CardTitle>
                  <CardDescription>Deadlines within next 30 days</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('milestones')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockMilestones.filter(m => m.status !== 'COMPLETED').slice(0, 4).map((milestone) => {
                  const daysRemaining = formatDaysRemaining(milestone.deadline);
                  return (
                    <div key={milestone.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{milestone.milestone}</p>
                        <p className="text-xs text-gray-500">{milestone.project} • {milestone.assignedEngineer}</p>
                      </div>
                      <div className="text-right">
                        <p className={cn("text-sm font-medium", daysRemaining < 7 ? "text-red-600" : daysRemaining < 14 ? "text-amber-600" : "text-gray-600")}>
                          {daysRemaining > 0 ? `${daysRemaining} days` : 'Overdue'}
                        </p>
                        <Progress value={milestone.progress} className="w-16 h-1.5 mt-1" />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Quality Alerts */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Quality Alerts</CardTitle>
                  <CardDescription>Issues requiring attention</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('quality')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockQualityAlerts.map((alert) => (
                  <div key={alert.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{alert.issue}</p>
                      <p className="text-xs text-gray-500">{alert.project} • Reported by {alert.reportedBy}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={cn(alert.severity === 'HIGH' && "bg-red-100 text-red-700", alert.severity === 'MEDIUM' && "bg-amber-100 text-amber-700", alert.severity === 'LOW' && "bg-blue-100 text-blue-700")}>
                        {alert.severity}
                      </Badge>
                      <Button size="sm" variant="outline" onClick={() => { setSelectedQualityIssue(alert); setQualityDialogOpen(true); }}>
                        View
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Handovers Due */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Handovers Due</CardTitle>
                  <CardDescription>Units scheduled for handover</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockHandoversDue.map((handover) => (
                  <div key={handover.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{handover.project} - {handover.unit}</p>
                      <p className="text-xs text-gray-500">Customer: {handover.customer}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{formatDate(handover.scheduledDate)}</p>
                      <Badge className={getStatusColor(handover.status)}>{handover.status.replace('_', ' ')}</Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Resource Status */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Resource Status</CardTitle>
                  <CardDescription>Materials and labor overview</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('resources')}>
                  Manage
                </Button>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Wrench className="h-5 w-5 text-blue-600" />
                      <span className="font-medium text-gray-900 dark:text-white">Materials</span>
                    </div>
                    <div className="mt-2 space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Adequate</span>
                        <span className="font-medium text-green-600">{mockMaterials.filter(m => m.status === 'ADEQUATE').length}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Low Stock</span>
                        <span className="font-medium text-amber-600">{lowMaterials}</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-green-600" />
                      <span className="font-medium text-gray-900 dark:text-white">Labor</span>
                    </div>
                    <div className="mt-2 space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Total Workers</span>
                        <span className="font-medium">{mockLaborData.reduce((sum, l) => sum + l.total, 0)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Present Today</span>
                        <span className="font-medium text-green-600">{mockLaborData.reduce((sum, l) => sum + l.present, 0)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Upcoming Inspections */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Upcoming Inspections</CardTitle>
                  <CardDescription>Scheduled site inspections</CardDescription>
                </div>
                <Button size="sm" variant="outline" onClick={() => setScheduleInspectionOpen(true)}>
                  <Plus className="h-4 w-4 mr-1" /> Schedule
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockScheduledInspections.slice(0, 3).map((inspection) => (
                  <div key={inspection.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{inspection.type}</p>
                      <p className="text-xs text-gray-500">{inspection.project} • {inspection.inspector}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{formatDate(inspection.date)}</p>
                      <Badge className={getStatusColor(inspection.status)}>{inspection.status.replace('_', ' ')}</Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Projects Tab */}
        <TabsContent value="projects" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {mockProjects.map((project) => (
              <Card key={project.id} className="card-hover">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Building2 className="h-5 w-5 text-orange-600" />
                        {project.name}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {project.location}
                      </CardDescription>
                    </div>
                    <Badge className={getStatusColor(project.status)}>{project.status.replace('_', ' ')}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <p className="text-xs text-gray-500">Total Units</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">{project.totalUnits}</p>
                    </div>
                    <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <p className="text-xs text-gray-500">Sold Units</p>
                      <p className="text-lg font-bold text-green-600">{project.soldUnits}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Overall Progress</span>
                      <span className="font-medium">{project.overallProgress}%</span>
                    </div>
                    <Progress value={project.overallProgress} className="h-2" />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Budget Utilization</span>
                      <span className="font-medium">{project.budgetUsed}Cr / {project.budget}Cr</span>
                    </div>
                    <Progress value={(project.budgetUsed / project.budget) * 100} className="h-2" />
                  </div>
                  
                  <div className="flex justify-between items-center pt-2 border-t">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="text-xs">{project.siteEngineer.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="text-sm text-gray-600">{project.siteEngineer}</span>
                    </div>
                    <div className="flex items-center gap-1 text-sm text-gray-500">
                      <Users className="h-4 w-4" />
                      {project.laborStrength} workers
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1">
                      <Eye className="h-4 w-4 mr-1" /> Details
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1">
                      <FileText className="h-4 w-4 mr-1" /> Reports
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Milestones Tab */}
        <TabsContent value="milestones" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Milestone Tracking</CardTitle>
                <CardDescription>Track project milestones and approvals</CardDescription>
              </div>
              <div className="flex gap-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Projects</SelectItem>
                    {mockProjects.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-1" /> Add Milestone
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Milestone</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Deadline</TableHead>
                    <TableHead>Engineer</TableHead>
                    <TableHead>Approval</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockMilestones.map((milestone) => {
                    const daysRemaining = formatDaysRemaining(milestone.deadline);
                    return (
                      <TableRow key={milestone.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell className="font-medium">{milestone.milestone}</TableCell>
                        <TableCell>{milestone.project}</TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(milestone.status)}>{milestone.status.replace('_', ' ')}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={milestone.progress} className="w-16 h-1.5" />
                            <span className="text-sm">{milestone.progress}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className={cn(daysRemaining < 7 && "text-red-600 font-medium")}>
                            {formatDate(milestone.deadline)}
                            <p className="text-xs text-gray-500">{daysRemaining > 0 ? `${daysRemaining} days left` : 'Overdue'}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{milestone.assignedEngineer}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(milestone.approvalStatus)}>{milestone.approvalStatus.replace('_', ' ')}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => { setSelectedMilestone(milestone); setMilestoneDialogOpen(true); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                            {milestone.status === 'COMPLETED' && milestone.approvalStatus === 'PENDING' && (
                              <Button size="sm" variant="outline">
                                Submit for Approval
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Quality Tab */}
        <TabsContent value="quality" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Quality Checks */}
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Quality Checks</CardTitle>
                  <CardDescription>Recent quality inspections and tests</CardDescription>
                </div>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-1" /> Schedule Check
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>ID</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Area</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockQualityChecks.map((check) => (
                      <TableRow key={check.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell className="font-medium">{check.id}</TableCell>
                        <TableCell>{check.project}</TableCell>
                        <TableCell>{check.area}</TableCell>
                        <TableCell>{check.type}</TableCell>
                        <TableCell>
                          {check.score ? (
                            <div className="flex items-center gap-2">
                              <Progress value={check.score} className="w-12 h-1.5" />
                              <span className={cn("font-medium", check.score >= 80 ? "text-green-600" : check.score >= 60 ? "text-amber-600" : "text-red-600")}>
                                {check.score}%
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400">Pending</span>
                          )}
                        </TableCell>
                        <TableCell>{formatDate(check.date)}</TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(check.status)}>{check.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Quality Alerts */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                  Quality Alerts
                </CardTitle>
                <CardDescription>Issues requiring immediate attention</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockQualityAlerts.map((alert) => (
                  <div key={alert.id} className="p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{alert.issue}</p>
                        <p className="text-xs text-gray-500">{alert.project} • {formatDate(alert.date)}</p>
                      </div>
                      <Badge className={cn(alert.severity === 'HIGH' && "bg-red-100 text-red-700", alert.severity === 'MEDIUM' && "bg-amber-100 text-amber-700", alert.severity === 'LOW' && "bg-blue-100 text-blue-700")}>
                        {alert.severity}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 mt-2">{alert.action}</p>
                    <div className="flex gap-2 mt-2">
                      <Button size="sm" variant="outline" onClick={() => { setSelectedQualityIssue(alert); setQualityDialogOpen(true); }}>
                        View Details
                      </Button>
                      <Button size="sm">Mark Resolved</Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Scheduled Inspections */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-blue-600" />
                    Scheduled Inspections
                  </CardTitle>
                  <CardDescription>Upcoming site inspections</CardDescription>
                </div>
                <Button size="sm" variant="outline" onClick={() => setScheduleInspectionOpen(true)}>
                  <Plus className="h-4 w-4 mr-1" /> Schedule
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {mockScheduledInspections.map((inspection) => (
                  <div key={inspection.id} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{inspection.type}</p>
                        <p className="text-xs text-gray-500">{inspection.project}</p>
                        <p className="text-xs text-gray-500">Inspector: {inspection.inspector}</p>
                      </div>
                      <Badge className={getStatusColor(inspection.status)}>{inspection.status.replace('_', ' ')}</Badge>
                    </div>
                    <div className="flex justify-between items-center mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                      <p className="text-sm font-medium">{formatDate(inspection.date)}</p>
                      <Button size="sm" variant="ghost">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Resources Tab */}
        <TabsContent value="resources" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="card-hover">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Total Materials</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{mockMaterials.length}</p>
                  </div>
                  <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                    <Wrench className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="card-hover">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Low Stock Items</p>
                    <p className="text-2xl font-bold text-amber-600">{lowMaterials}</p>
                  </div>
                  <div className="p-3 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="card-hover">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Total Labor</p>
                    <p className="text-2xl font-bold text-green-600">{mockLaborData.reduce((sum, l) => sum + l.present, 0)}</p>
                  </div>
                  <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg">
                    <Users className="h-5 w-5 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Materials Management */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Materials Inventory</CardTitle>
                  <CardDescription>Stock levels and reorder status</CardDescription>
                </div>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-1" /> Add Material
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 dark:border-gray-700">
                      <TableHead>Material</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockMaterials.map((material) => (
                      <TableRow key={material.id} className="border-b border-gray-100 dark:border-gray-800">
                        <TableCell>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{material.name}</p>
                            <p className="text-xs text-gray-500">{material.supplier}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress 
                              value={(material.currentStock / (material.reorderLevel * 2)) * 100} 
                              className="w-12 h-1.5" 
                            />
                            <span className="text-sm">{material.currentStock} {material.unit}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(material.status)}>{material.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => { setSelectedMaterial(material); setMaterialDialogOpen(true); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Truck className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Labor Strength */}
            <Card>
              <CardHeader>
                <CardTitle>Labor Strength</CardTitle>
                <CardDescription>Worker distribution by project</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {mockLaborData.map((labor, idx) => (
                  <div key={idx} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex justify-between items-center mb-3">
                      <p className="font-medium text-gray-900 dark:text-white">{labor.project}</p>
                      <Badge variant="outline">Absenteeism: {labor.absenteeism}%</Badge>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div className="p-2 bg-white dark:bg-gray-700 rounded">
                        <p className="text-lg font-bold text-gray-900 dark:text-white">{labor.total}</p>
                        <p className="text-xs text-gray-500">Total</p>
                      </div>
                      <div className="p-2 bg-white dark:bg-gray-700 rounded">
                        <p className="text-lg font-bold text-blue-600">{labor.skilled}</p>
                        <p className="text-xs text-gray-500">Skilled</p>
                      </div>
                      <div className="p-2 bg-white dark:bg-gray-700 rounded">
                        <p className="text-lg font-bold text-gray-600">{labor.unskilled}</p>
                        <p className="text-xs text-gray-500">Unskilled</p>
                      </div>
                      <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded">
                        <p className="text-lg font-bold text-green-600">{labor.present}</p>
                        <p className="text-xs text-gray-500">Present</p>
                      </div>
                    </div>
                    <div className="mt-3">
                      <Progress value={(labor.present / labor.total) * 100} className="h-1.5" />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Team Tab */}
        <TabsContent value="team" className="mt-6 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Site Engineers Team</CardTitle>
                <CardDescription>Team performance and task management</CardDescription>
              </div>
              <Button size="sm" onClick={() => setAssignTaskOpen(true)}>
                <Plus className="h-4 w-4 mr-1" /> Assign Task
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead>Engineer</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Experience</TableHead>
                    <TableHead>Tasks</TableHead>
                    <TableHead>Performance</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockTeamMembers.map((member) => (
                    <TableRow key={member.id} className="border-b border-gray-100 dark:border-gray-800">
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{member.name}</p>
                            <p className="text-xs text-gray-500">{member.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{member.assignedProject}</Badge>
                      </TableCell>
                      <TableCell className="text-gray-500">{member.experience}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge className="bg-green-100 text-green-700">{member.tasksCompleted}</Badge>
                          <Badge className="bg-blue-100 text-blue-700">{member.tasksInProgress} in progress</Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={member.performance} className="w-12 h-1.5" />
                          <span className={cn("font-medium", member.performance >= 90 ? "text-green-600" : member.performance >= 80 ? "text-amber-600" : "text-red-600")}>
                            {member.performance}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(member.status)}>{member.status.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => { setSelectedTeamMember(member); setTeamDialogOpen(true); }}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Phone className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Mail className="h-4 w-4" />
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
      </Tabs>

      {/* Milestone Details Dialog */}
      <Dialog open={milestoneDialogOpen} onOpenChange={setMilestoneDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Milestone Details</DialogTitle>
            <DialogDescription>{selectedMilestone?.id}</DialogDescription>
          </DialogHeader>
          {selectedMilestone && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Milestone</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedMilestone.milestone}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Project</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedMilestone.project}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Status</p>
                  <Badge className={getStatusColor(selectedMilestone.status)}>{selectedMilestone.status.replace('_', ' ')}</Badge>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Progress</p>
                  <div className="flex items-center gap-2">
                    <Progress value={selectedMilestone.progress} className="flex-1 h-2" />
                    <span className="font-medium">{selectedMilestone.progress}%</span>
                  </div>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Deadline</p>
                  <p className="font-medium text-gray-900 dark:text-white">{formatDate(selectedMilestone.deadline)}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Assigned Engineer</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedMilestone.assignedEngineer}</p>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Comments</Label>
                <Textarea placeholder="Add milestone comments..." rows={3} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMilestoneDialogOpen(false)}>Close</Button>
            {selectedMilestone?.status === 'COMPLETED' && selectedMilestone?.approvalStatus === 'NOT_SUBMITTED' && (
              <Button onClick={() => setMilestoneDialogOpen(false)}>
                <CheckCircle className="h-4 w-4 mr-2" /> Submit for Approval
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Quality Issue Dialog */}
      <Dialog open={qualityDialogOpen} onOpenChange={setQualityDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Quality Issue Details</DialogTitle>
            <DialogDescription>{selectedQualityIssue?.id}</DialogDescription>
          </DialogHeader>
          {selectedQualityIssue && (
            <div className="space-y-4">
              <div className="p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-100">
                <p className="font-medium text-red-700">{selectedQualityIssue.issue}</p>
                <p className="text-xs text-red-600 mt-1">Project: {selectedQualityIssue.project}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Severity</p>
                  <Badge className={cn(selectedQualityIssue.severity === 'HIGH' && "bg-red-100 text-red-700", selectedQualityIssue.severity === 'MEDIUM' && "bg-amber-100 text-amber-700", selectedQualityIssue.severity === 'LOW' && "bg-blue-100 text-blue-700")}>
                    {selectedQualityIssue.severity}
                  </Badge>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Status</p>
                  <Badge className={getStatusColor(selectedQualityIssue.status)}>{selectedQualityIssue.status}</Badge>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Reported By</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedQualityIssue.reportedBy}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Date</p>
                  <p className="font-medium text-gray-900 dark:text-white">{formatDate(selectedQualityIssue.date)}</p>
                </div>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <p className="text-xs text-gray-500">Current Action</p>
                <p className="font-medium text-gray-900 dark:text-white">{selectedQualityIssue.action}</p>
              </div>
              <div className="space-y-2">
                <Label>Update Action</Label>
                <Textarea placeholder="Update rectification action..." rows={2} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setQualityDialogOpen(false)}>Close</Button>
            <Button onClick={() => setQualityDialogOpen(false)}>
              <CheckCircle className="h-4 w-4 mr-2" /> Mark Resolved
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Material Details Dialog */}
      <Dialog open={materialDialogOpen} onOpenChange={setMaterialDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Material Details</DialogTitle>
            <DialogDescription>{selectedMaterial?.name}</DialogDescription>
          </DialogHeader>
          {selectedMaterial && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Current Stock</p>
                  <p className="font-bold text-lg text-gray-900 dark:text-white">{selectedMaterial.currentStock} {selectedMaterial.unit}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Reorder Level</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedMaterial.reorderLevel} {selectedMaterial.unit}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Supplier</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedMaterial.supplier}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Price/Unit</p>
                  <p className="font-medium text-gray-900 dark:text-white">₹{selectedMaterial.pricePerUnit}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Last Ordered</p>
                  <p className="font-medium text-gray-900 dark:text-white">{formatDate(selectedMaterial.lastOrdered)}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Status</p>
                  <Badge className={getStatusColor(selectedMaterial.status)}>{selectedMaterial.status}</Badge>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Order Quantity</Label>
                <Input type="number" placeholder="Enter quantity to order" />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMaterialDialogOpen(false)}>Close</Button>
            <Button onClick={() => setMaterialDialogOpen(false)}>
              <Truck className="h-4 w-4 mr-2" /> Place Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Team Member Details Dialog */}
      <Dialog open={teamDialogOpen} onOpenChange={setTeamDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Team Member Details</DialogTitle>
            <DialogDescription>{selectedTeamMember?.name}</DialogDescription>
          </DialogHeader>
          {selectedTeamMember && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="text-xl">{selectedTeamMember.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">{selectedTeamMember.name}</p>
                  <p className="text-sm text-gray-500">Site Engineer</p>
                  <Badge className={getStatusColor(selectedTeamMember.status)}>{selectedTeamMember.status}</Badge>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">{selectedTeamMember.email}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedTeamMember.phone}</p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Assigned Project</p>
                  <Badge variant="outline">{selectedTeamMember.assignedProject}</Badge>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500">Experience</p>
                  <p className="font-medium text-gray-900 dark:text-white">{selectedTeamMember.experience}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="text-center p-3 bg-green-50 dark:bg-green-900/10 rounded-lg">
                  <p className="text-xl font-bold text-green-600">{selectedTeamMember.tasksCompleted}</p>
                  <p className="text-xs text-gray-500">Completed</p>
                </div>
                <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/10 rounded-lg">
                  <p className="text-xl font-bold text-blue-600">{selectedTeamMember.tasksInProgress}</p>
                  <p className="text-xs text-gray-500">In Progress</p>
                </div>
                <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/10 rounded-lg">
                  <p className="text-xl font-bold text-purple-600">{selectedTeamMember.performance}%</p>
                  <p className="text-xs text-gray-500">Performance</p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setTeamDialogOpen(false)}>Close</Button>
            <Button variant="outline">
              <Phone className="h-4 w-4 mr-2" /> Call
            </Button>
            <Button>
              <Send className="h-4 w-4 mr-2" /> Message
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Schedule Inspection Dialog */}
      <Dialog open={scheduleInspectionOpen} onOpenChange={setScheduleInspectionOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule Inspection</DialogTitle>
            <DialogDescription>Create a new inspection schedule</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Project</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                <SelectContent>
                  {mockProjects.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Inspection Type</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="foundation">Foundation Inspection</SelectItem>
                  <SelectItem value="structural">Structural Safety Audit</SelectItem>
                  <SelectItem value="plumbing">Plumbing Inspection</SelectItem>
                  <SelectItem value="electrical">Electrical Inspection</SelectItem>
                  <SelectItem value="final">Final Building Inspection</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Scheduled Date</Label>
              <Input type="date" />
            </div>
            <div className="space-y-2">
              <Label>Inspector</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select inspector" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="bbmp">BBMP Official</SelectItem>
                  <SelectItem value="bda">BDA Commissioner</SelectItem>
                  <SelectItem value="structural">Structural Engineer</SelectItem>
                  <SelectItem value="internal">Internal QC Team</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea placeholder="Add inspection notes..." rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleInspectionOpen(false)}>Cancel</Button>
            <Button onClick={() => setScheduleInspectionOpen(false)}>
              <Calendar className="h-4 w-4 mr-2" /> Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Task Dialog */}
      <Dialog open={assignTaskOpen} onOpenChange={setAssignTaskOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Task</DialogTitle>
            <DialogDescription>Assign a new task to a Site Engineer</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Assign To</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select engineer" /></SelectTrigger>
                <SelectContent>
                  {mockTeamMembers.filter(m => m.status === 'ACTIVE').map(m => (
                    <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Project</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                <SelectContent>
                  {mockProjects.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Task Title</Label>
              <Input placeholder="Enter task title" />
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Select priority" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Due Date</Label>
              <Input type="date" />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea placeholder="Task description..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignTaskOpen(false)}>Cancel</Button>
            <Button onClick={() => setAssignTaskOpen(false)}>
              <CheckCircle className="h-4 w-4 mr-2" /> Assign Task
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ConstructionManagerPortal;
