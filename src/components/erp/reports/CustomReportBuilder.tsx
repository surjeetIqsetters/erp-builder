'use client';

/**
 * ============================================
 * CUSTOM REPORT BUILDER COMPONENT
 * ============================================
 * 
 * Purpose: Drag-and-drop report builder with customizable visualizations
 * 
 * Features:
 * - Drag-and-drop report builder
 * - Multiple data sources
 * - Various chart types
 * - Custom filters and parameters
 * - Export functionality (PDF, Excel, CSV)
 * - Scheduled reports
 * - Report templates
 */

import React, { useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Plus, 
  Search, 
  Download, 
  Play,
  Save,
  Copy,
  Trash2,
  Settings,
  BarChart3,
  LineChart,
  PieChart,
  TrendingUp,
  Calendar,
  Clock,
  FileText,
  Grid,
  Layers,
  Database,
  Filter,
  RefreshCw,
  Eye,
  Edit,
  MoreVertical
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// ============================================
// TYPES
// ============================================

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  dataSource: string;
  lastRun?: string;
  isScheduled: boolean;
  createdBy: string;
}

interface ReportWidget {
  id: string;
  type: 'BAR' | 'LINE' | 'PIE' | 'TABLE' | 'KPI' | 'MAP';
  title: string;
  dataSource: string;
  metrics: string[];
  filters: Record<string, unknown>;
  position: { x: number; y: number; w: number; h: number };
}

interface DataSource {
  id: string;
  name: string;
  type: 'BOOKINGS' | 'PAYMENTS' | 'LEADS' | 'CUSTOMERS' | 'PROPERTIES' | 'COMMISSIONS';
  fields: string[];
}

interface ReportSchedule {
  id: string;
  reportId: string;
  frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  recipients: string[];
  nextRun: string;
  isActive: boolean;
}

// ============================================
// MOCK DATA
// ============================================

const mockTemplates: ReportTemplate[] = [
  { id: 'RPT001', name: 'Monthly Sales Report', description: 'Comprehensive sales analysis for the month', category: 'Sales', dataSource: 'bookings', lastRun: '2024-01-22', isScheduled: true, createdBy: 'Admin' },
  { id: 'RPT002', name: 'Lead Conversion Funnel', description: 'Lead to booking conversion analysis', category: 'Leads', dataSource: 'leads', lastRun: '2024-01-21', isScheduled: true, createdBy: 'Admin' },
  { id: 'RPT003', name: 'Payment Collection Report', description: 'Payment collection and overdue analysis', category: 'Finance', dataSource: 'payments', lastRun: '2024-01-20', isScheduled: false, createdBy: 'Finance User' },
  { id: 'RPT004', name: 'Property Inventory Status', description: 'Available and booked units summary', category: 'Inventory', dataSource: 'properties', lastRun: '2024-01-19', isScheduled: true, createdBy: 'Admin' },
  { id: 'RPT005', name: 'Channel Partner Performance', description: 'Partner wise bookings and commissions', category: 'Partners', dataSource: 'commissions', lastRun: '2024-01-18', isScheduled: false, createdBy: 'Admin' },
];

const mockDataSources: DataSource[] = [
  { id: 'DS001', name: 'Bookings', type: 'BOOKINGS', fields: ['booking_date', 'customer_name', 'project', 'unit', 'amount', 'status'] },
  { id: 'DS002', name: 'Payments', type: 'PAYMENTS', fields: ['payment_date', 'booking_id', 'amount', 'method', 'status'] },
  { id: 'DS003', name: 'Leads', type: 'LEADS', fields: ['created_at', 'name', 'source', 'status', 'assigned_to', 'project'] },
  { id: 'DS004', name: 'Customers', type: 'CUSTOMERS', fields: ['name', 'email', 'phone', 'kyc_status', 'bookings'] },
  { id: 'DS005', name: 'Properties', type: 'PROPERTIES', fields: ['unit_number', 'project', 'configuration', 'floor', 'status', 'price'] },
  { id: 'DS006', name: 'Commissions', type: 'COMMISSIONS', fields: ['partner', 'booking', 'amount', 'status', 'paid_date'] },
];

const mockWidgets: ReportWidget[] = [
  { id: 'W001', type: 'KPI', title: 'Total Bookings', dataSource: 'bookings', metrics: ['count'], filters: {}, position: { x: 0, y: 0, w: 3, h: 1 } },
  { id: 'W002', type: 'KPI', title: 'Total Revenue', dataSource: 'bookings', metrics: ['sum(amount)'], filters: {}, position: { x: 3, y: 0, w: 3, h: 1 } },
  { id: 'W003', type: 'BAR', title: 'Monthly Bookings', dataSource: 'bookings', metrics: ['count'], filters: { groupBy: 'month' }, position: { x: 0, y: 1, w: 6, h: 2 } },
  { id: 'W004', type: 'PIE', title: 'Status Distribution', dataSource: 'bookings', metrics: ['count'], filters: { groupBy: 'status' }, position: { x: 6, y: 1, w: 3, h: 2 } },
  { id: 'W005', type: 'LINE', title: 'Revenue Trend', dataSource: 'payments', metrics: ['sum(amount)'], filters: { groupBy: 'month' }, position: { x: 0, y: 3, w: 9, h: 2 } },
];

const chartTypes = [
  { type: 'BAR', name: 'Bar Chart', icon: BarChart3 },
  { type: 'LINE', name: 'Line Chart', icon: TrendingUp },
  { type: 'PIE', name: 'Pie Chart', icon: PieChart },
  { type: 'TABLE', name: 'Table', icon: Grid },
  { type: 'KPI', name: 'KPI Card', icon: Layers },
];

// ============================================
// MAIN COMPONENT
// ============================================

export function CustomReportBuilder() {
  const [activeTab, setActiveTab] = useState('templates');
  const [templates, setTemplates] = useState<ReportTemplate[]>(mockTemplates);
  const [selectedDataSource, setSelectedDataSource] = useState<string>('');
  const [widgets, setWidgets] = useState<ReportWidget[]>([]);
  const [reportName, setReportName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const { toast } = useToast();

  // ============================================
  // COMPUTED VALUES
  // ============================================

  const filteredTemplates = useMemo(() => {
    return templates.filter(template =>
      template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.category.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [templates, searchQuery]);

  // ============================================
  // HANDLERS
  // ============================================

  const handleRunReport = useCallback((templateId: string) => {
    toast({
      title: 'Report Running',
      description: 'The report is being generated...',
    });
  }, [toast]);

  const handleSaveReport = useCallback(() => {
    if (!reportName) {
      toast({
        title: 'Error',
        description: 'Please enter a report name',
        variant: 'destructive',
      });
      return;
    }

    const newTemplate: ReportTemplate = {
      id: `RPT${Date.now()}`,
      name: reportName,
      description: 'Custom report',
      category: 'Custom',
      dataSource: selectedDataSource,
      isScheduled: false,
      createdBy: 'Current User',
    };

    setTemplates(prev => [newTemplate, ...prev]);
    toast({
      title: 'Report Saved',
      description: `"${reportName}" has been saved`,
    });
    setWidgets([]);
    setReportName('');
  }, [reportName, selectedDataSource, toast]);

  const handleAddWidget = useCallback((type: ReportWidget['type']) => {
    const newWidget: ReportWidget = {
      id: `W${Date.now()}`,
      type,
      title: `New ${type} Chart`,
      dataSource: selectedDataSource,
      metrics: [],
      filters: {},
      position: { x: (widgets.length % 3) * 3, y: Math.floor(widgets.length / 3) * 2, w: 3, h: 2 },
    };
    setWidgets(prev => [...prev, newWidget]);
  }, [selectedDataSource, widgets.length]);

  const handleExport = useCallback((format: 'pdf' | 'excel' | 'csv') => {
    toast({
      title: 'Export Started',
      description: `Exporting report as ${format.toUpperCase()}`,
    });
  }, [toast]);

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Report Builder</h2>
          <p className="text-muted-foreground">Create custom reports with drag-and-drop widgets</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline">
            <Calendar className="mr-2 h-4 w-4" />
            Schedules
          </Button>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Report
          </Button>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="templates">
            <FileText className="mr-2 h-4 w-4" />
            Templates
          </TabsTrigger>
          <TabsTrigger value="builder">
            <Layers className="mr-2 h-4 w-4" />
            Builder
          </TabsTrigger>
          <TabsTrigger value="schedules">
            <Clock className="mr-2 h-4 w-4" />
            Schedules
          </TabsTrigger>
        </TabsList>

        {/* Templates Tab */}
        <TabsContent value="templates" className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search reports..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
            <Select defaultValue="all">
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="Sales">Sales</SelectItem>
                <SelectItem value="Leads">Leads</SelectItem>
                <SelectItem value="Finance">Finance</SelectItem>
                <SelectItem value="Inventory">Inventory</SelectItem>
                <SelectItem value="Partners">Partners</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredTemplates.map(template => (
              <Card key={template.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{template.name}</CardTitle>
                      <CardDescription>{template.description}</CardDescription>
                    </div>
                    <Badge variant="outline">{template.category}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Database className="h-3 w-3" />
                      {template.dataSource}
                    </div>
                    {template.isScheduled && (
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Scheduled
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Last run: {template.lastRun ? new Date(template.lastRun).toLocaleDateString() : 'Never'}
                  </div>
                  <Separator />
                  <div className="flex items-center gap-2">
                    <Button size="sm" className="flex-1" onClick={() => handleRunReport(template.id)}>
                      <Play className="mr-2 h-3 w-3" />
                      Run
                    </Button>
                    <Button size="sm" variant="outline" className="flex-1">
                      <Edit className="mr-2 h-3 w-3" />
                      Edit
                    </Button>
                    <Button size="sm" variant="ghost">
                      <Download className="h-3 w-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Builder Tab */}
        <TabsContent value="builder" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
            {/* Sidebar */}
            <Card className="h-fit">
              <CardHeader>
                <CardTitle className="text-base">Report Configuration</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Report Name</Label>
                  <Input
                    placeholder="Enter report name..."
                    value={reportName}
                    onChange={(e) => setReportName(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Data Source</Label>
                  <Select value={selectedDataSource} onValueChange={setSelectedDataSource}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select data source" />
                    </SelectTrigger>
                    <SelectContent>
                      {mockDataSources.map(ds => (
                        <SelectItem key={ds.id} value={ds.type}>{ds.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Layers className="h-4 w-4" />
                    Add Widget
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    {chartTypes.map(chart => (
                      <Button
                        key={chart.type}
                        variant="outline"
                        size="sm"
                        className="h-auto py-3 flex-col"
                        onClick={() => handleAddWidget(chart.type as ReportWidget['type'])}
                        disabled={!selectedDataSource}
                      >
                        <chart.icon className="h-5 w-5 mb-1" />
                        <span className="text-xs">{chart.name}</span>
                      </Button>
                    ))}
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Filter className="h-4 w-4" />
                    Filters
                  </Label>
                  <div className="space-y-2">
                    <Select>
                      <SelectTrigger size="sm">
                        <SelectValue placeholder="Date Range" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="today">Today</SelectItem>
                        <SelectItem value="week">This Week</SelectItem>
                        <SelectItem value="month">This Month</SelectItem>
                        <SelectItem value="quarter">This Quarter</SelectItem>
                        <SelectItem value="year">This Year</SelectItem>
                        <SelectItem value="custom">Custom Range</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select>
                      <SelectTrigger size="sm">
                        <SelectValue placeholder="Project" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Projects</SelectItem>
                        <SelectItem value="sunset">Sunset Heights</SelectItem>
                        <SelectItem value="green">Green Valley</SelectItem>
                        <SelectItem value="royal">Royal Enclave</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Separator />

                <div className="flex gap-2">
                  <Button className="flex-1" onClick={handleSaveReport}>
                    <Save className="mr-2 h-4 w-4" />
                    Save
                  </Button>
                  <Button variant="outline" className="flex-1">
                    <Play className="mr-2 h-4 w-4" />
                    Preview
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Canvas */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Report Canvas</CardTitle>
                  <CardDescription>Drag widgets to rearrange</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleExport('pdf')}>
                    <Download className="mr-2 h-3 w-3" />
                    PDF
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleExport('excel')}>
                    <Download className="mr-2 h-3 w-3" />
                    Excel
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {widgets.length === 0 ? (
                  <div className="h-[400px] border-2 border-dashed rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <Layers className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">Select a data source and add widgets to build your report</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-4">
                    {widgets.map(widget => (
                      <Card
                        key={widget.id}
                        className={`${widget.type === 'KPI' ? 'col-span-1' : 'col-span-1'} cursor-move`}
                      >
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm">{widget.title}</CardTitle>
                            <Button variant="ghost" size="icon" className="h-6 w-6">
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent>
                          {widget.type === 'KPI' && (
                            <div className="text-center py-4">
                              <p className="text-3xl font-bold">245</p>
                              <p className="text-xs text-muted-foreground">+12% from last period</p>
                            </div>
                          )}
                          {widget.type === 'BAR' && (
                            <div className="h-[120px] flex items-end justify-between gap-1 px-2">
                              {[40, 65, 45, 80, 55, 70].map((h, i) => (
                                <div
                                  key={i}
                                  className="flex-1 bg-primary rounded-t"
                                  style={{ height: `${h}%` }}
                                />
                              ))}
                            </div>
                          )}
                          {widget.type === 'LINE' && (
                            <div className="h-[120px] flex items-end">
                              <svg className="w-full h-full" viewBox="0 0 200 100">
                                <polyline
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  className="text-primary"
                                  points="0,80 30,60 60,70 90,40 120,50 150,30 180,45 200,20"
                                />
                              </svg>
                            </div>
                          )}
                          {widget.type === 'PIE' && (
                            <div className="h-[120px] flex items-center justify-center">
                              <div className="w-24 h-24 rounded-full border-8 border-primary border-l-secondary border-t-muted" />
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Schedules Tab */}
        <TabsContent value="schedules" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Scheduled Reports</CardTitle>
                  <CardDescription>Automated report delivery schedules</CardDescription>
                </div>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  New Schedule
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Report</TableHead>
                    <TableHead>Frequency</TableHead>
                    <TableHead>Recipients</TableHead>
                    <TableHead>Next Run</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {templates.filter(t => t.isScheduled).map(template => (
                    <TableRow key={template.id}>
                      <TableCell className="font-medium">{template.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">Weekly</Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">admin@example.com, sales@example.com</span>
                      </TableCell>
                      <TableCell>
                        {new Date(Date.now() + 86400000).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Badge>Active</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default CustomReportBuilder;
