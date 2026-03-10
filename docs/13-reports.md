# Reports & Analytics

## 📋 Overview

The Reports & Analytics module provides comprehensive reporting capabilities with customizable reports, dashboards, and data visualization.

### Features
- Pre-built report templates
- Custom report builder
- Scheduled reports
- Export to PDF/Excel
- Real-time dashboards
- Analytics tracking

---

## 🗄️ Database Schema

### Prisma Model: `Report`

```prisma
model Report {
  id                    String    @id @default(cuid())
  
  // Report Details
  name                  String
  description           String?
  type                  String    // STANDARD, CUSTOM, SCHEDULED
  category              String    // SALES, FINANCE, INVENTORY, LEAD, COLLECTION
  
  // Configuration
  config                String    // JSON: filters, columns, groupBy, etc.
  
  // Schedule
  isScheduled           Boolean   @default(false) @map("is_scheduled")
  scheduleFrequency     String?   @map("schedule_frequency") // DAILY, WEEKLY, MONTHLY
  scheduleTime          String?   @map("schedule_time")
  scheduleRecipients    String?   @map("schedule_recipients") // JSON array of emails
  
  // Access
  createdBy             String    @map("created_by_id")
  isPublic              Boolean   @default(false) @map("is_public")
  
  // Last Run
  lastRunAt             DateTime? @map("last_run_at")
  lastRunStatus         String?   @map("last_run_status")
  
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  @@map("reports")
}
```

### Prisma Model: `ReportExecution`

```prisma
model ReportExecution {
  id                    String    @id @default(cuid())
  reportId              String    @map("report_id")
  
  // Execution Details
  executedAt            DateTime  @map("executed_at") @default(now())
  executedBy            String?   @map("executed_by_id")
  
  // Parameters
  parameters            String?   // JSON
  
  // Result
  status                String    // RUNNING, COMPLETED, FAILED
  rowCount              Int?      @map("row_count")
  executionTime         Int?      // in milliseconds
  error                 String?
  
  // Output
  outputFormat          String?   @map("output_format") // JSON, CSV, PDF
  outputUrl             String?   @map("output_url")
  
  @@index([reportId])
  @@map("report_executions")
}
```

### Prisma Model: `AnalyticsMetric`

```prisma
model AnalyticsMetric {
  id                    String    @id @default(cuid())
  
  // Metric Details
  name                  String
  category              String    // SALES, LEAD, PAYMENT, VISIT
  
  // Dimensions
  date                  DateTime
  projectId             String?   @map("project_id")
  userId                String?   @map("user_id")
  
  // Values
  value                 Float
  count                 Int       @default(0)
  
  // Metadata
  metadata              String?   // JSON
  
  @@unique([name, date, projectId, userId])
  @@index([date])
  @@index([category])
  @@map("analytics_metrics")
}
```

---

## 📦 Service Layer

### File: `src/services/report.service.ts`

```typescript
import { Report, ReportExecution } from '@prisma/client';
import { db } from '@/lib/db';

export interface ReportConfig {
  filters?: Record<string, unknown>;
  columns?: string[];
  groupBy?: string[];
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  dateRange?: {
    from: Date;
    to: Date;
  };
}

export class ReportService {
  /**
   * Generate sales report
   */
  async generateSalesReport(config: ReportConfig) {
    const { dateRange, projectId } = config.filters || {};
    
    const where: Record<string, unknown> = {};
    
    if (dateRange) {
      where.createdAt = {
        gte: new Date(dateRange.from as string),
        lte: new Date(dateRange.to as string)
      };
    }
    
    if (projectId) where.projectId = projectId;

    const [bookings, payments, leads] = await Promise.all([
      // Bookings
      db.booking.findMany({
        where,
        include: {
          property: { select: { unitNumber: true, project: { select: { name: true } } } },
          customer: { select: { name: true, phone: true } }
        }
      }),
      // Payments
      db.payment.aggregate({
        where: { ...where, status: 'COMPLETED' },
        _sum: { paidAmount: true },
        _count: true
      }),
      // Leads
      db.lead.groupBy({
        by: ['status'],
        where,
        _count: true
      })
    ]);

    return {
      summary: {
        totalBookings: bookings.length,
        totalRevenue: payments._sum.paidAmount || 0,
        totalPayments: payments._count,
        leadsByStatus: leads
      },
      bookings,
      generatedAt: new Date()
    };
  }

  /**
   * Generate collection report
   */
  async generateCollectionReport(config: ReportConfig) {
    const { dateRange, projectId } = config.filters || {};
    
    const where: Record<string, unknown> = { status: 'COMPLETED' };
    
    if (dateRange) {
      where.paidDate = {
        gte: new Date(dateRange.from as string),
        lte: new Date(dateRange.to as string)
      };
    }
    
    if (projectId) {
      where.booking = { property: { projectId } };
    }

    const [payments, overdue, byMethod] = await Promise.all([
      // Collected payments
      db.payment.aggregate({
        where,
        _sum: { paidAmount: true },
        _count: true
      }),
      // Overdue payments
      db.payment.aggregate({
        where: {
          status: 'PENDING',
          dueDate: { lt: new Date() }
        },
        _sum: { dueAmount: true },
        _count: true
      }),
      // By payment method
      db.payment.groupBy({
        by: ['paymentMethod'],
        where,
        _sum: { paidAmount: true },
        _count: true
      })
    ]);

    return {
      summary: {
        totalCollected: payments._sum.paidAmount || 0,
        totalPayments: payments._count,
        totalOverdue: overdue._sum.dueAmount || 0,
        overdueCount: overdue._count
      },
      byMethod,
      generatedAt: new Date()
    };
  }

  /**
   * Generate inventory report
   */
  async generateInventoryReport(config: ReportConfig) {
    const { projectId } = config.filters || {};
    
    const where: Record<string, unknown> = {};
    if (projectId) where.projectId = projectId;

    const [byStatus, byConfiguration, byTower] = await Promise.all([
      db.property.groupBy({
        by: ['status'],
        where,
        _count: true,
        _sum: { totalPrice: true }
      }),
      db.property.groupBy({
        by: ['configuration'],
        where,
        _count: true,
        _avg: { totalPrice: true }
      }),
      projectId ? db.property.groupBy({
        by: ['towerId'],
        where,
        _count: true
      }) : Promise.resolve([])
    ]);

    return {
      byStatus,
      byConfiguration,
      byTower,
      generatedAt: new Date()
    };
  }

  /**
   * Generate lead conversion report
   */
  async generateLeadConversionReport(config: ReportConfig) {
    const { dateRange, projectId } = config.filters || {};
    
    const where: Record<string, unknown> = {};
    
    if (dateRange) {
      where.createdAt = {
        gte: new Date(dateRange.from as string),
        lte: new Date(dateRange.to as string)
      };
    }
    
    if (projectId) where.projectId = projectId;

    const [total, converted, bySource, byStage] = await Promise.all([
      db.lead.count({ where }),
      db.lead.count({ where: { ...where, status: 'BOOKED' } }),
      db.lead.groupBy({
        by: ['source'],
        where,
        _count: true
      }),
      db.lead.groupBy({
        by: ['stage'],
        where,
        _count: true
      })
    ]);

    return {
      summary: {
        totalLeads: total,
        convertedLeads: converted,
        conversionRate: total > 0 ? (converted / total) * 100 : 0
      },
      bySource,
      byStage,
      generatedAt: new Date()
    };
  }

  /**
   * Generate custom report
   */
  async generateCustomReport(reportId: string, parameters?: Record<string, unknown>) {
    const report = await db.report.findUnique({ where: { id: reportId } });
    
    if (!report) {
      throw new Error('Report not found');
    }

    const config = JSON.parse(report.config);
    const mergedConfig = { ...config, filters: { ...config.filters, ...parameters } };

    switch (report.category) {
      case 'SALES':
        return this.generateSalesReport(mergedConfig);
      case 'FINANCE':
        return this.generateCollectionReport(mergedConfig);
      case 'INVENTORY':
        return this.generateInventoryReport(mergedConfig);
      case 'LEAD':
        return this.generateLeadConversionReport(mergedConfig);
      default:
        throw new Error(`Unknown report category: ${report.category}`);
    }
  }

  /**
   * Save report execution
   */
  async saveExecution(
    reportId: string,
    status: string,
    options?: { rowCount?: number; executionTime?: number; error?: string }
  ): Promise<ReportExecution> {
    return db.reportExecution.create({
      data: {
        reportId,
        status,
        rowCount: options?.rowCount,
        executionTime: options?.executionTime,
        error: options?.error
      }
    });
  }

  /**
   * Get dashboard metrics
   */
  async getDashboardMetrics(projectId?: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const thisMonth = new Date();
    thisMonth.setDate(1);
    thisMonth.setHours(0, 0, 0, 0);

    const propertyWhere = projectId ? { projectId } : {};

    const [
      availableUnits,
      bookedUnits,
      soldUnits,
      totalRevenue,
      monthlyBookings,
      monthlyRevenue,
      pendingPayments,
      overduePayments,
      activeLeads,
      todaySiteVisits
    ] = await Promise.all([
      db.property.count({ where: { ...propertyWhere, status: 'AVAILABLE' } }),
      db.property.count({ where: { ...propertyWhere, status: 'BOOKED' } }),
      db.property.count({ where: { ...propertyWhere, status: 'SOLD' } }),
      db.payment.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { paidAmount: true }
      }),
      db.booking.count({
        where: {
          ...propertyWhere,
          createdAt: { gte: thisMonth }
        }
      }),
      db.payment.aggregate({
        where: {
          status: 'COMPLETED',
          paidDate: { gte: thisMonth }
        },
        _sum: { paidAmount: true }
      }),
      db.payment.aggregate({
        where: { status: 'PENDING' },
        _sum: { dueAmount: true }
      }),
      db.payment.aggregate({
        where: {
          status: 'PENDING',
          dueDate: { lt: new Date() }
        },
        _sum: { dueAmount: true }
      }),
      db.lead.count({
        where: { status: { notIn: ['BOOKED', 'LOST'] } }
      }),
      db.siteVisit.count({
        where: {
          scheduledDate: { gte: today, lt: new Date(today.getTime() + 86400000) },
          status: { in: ['SCHEDULED', 'CONFIRMED'] }
        }
      })
    ]);

    return {
      inventory: {
        available: availableUnits,
        booked: bookedUnits,
        sold: soldUnits
      },
      financial: {
        totalRevenue: totalRevenue._sum.paidAmount || 0,
        monthlyRevenue: monthlyRevenue._sum.paidAmount || 0,
        pendingPayments: pendingPayments._sum.dueAmount || 0,
        overduePayments: overduePayments._sum.dueAmount || 0
      },
      sales: {
        monthlyBookings,
        activeLeads,
        todaySiteVisits
      }
    };
  }

  /**
   * Export report to CSV
   */
  async exportToCSV(data: Record<string, unknown>[], filename: string): Promise<string> {
    if (data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const rows = data.map(row => 
      headers.map(h => {
        const val = row[h];
        if (typeof val === 'string' && val.includes(',')) {
          return `"${val}"`;
        }
        return val ?? '';
      }).join(',')
    );
    
    return [headers.join(','), ...rows].join('\n');
  }
}

export const reportService = new ReportService();
```

---

## 🌐 API Routes

```typescript
// GET /api/reports/[type]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ type: string }> }
) {
  const user = await requireAuth(request);
  const { type } = await params;
  
  const searchParams = request.nextUrl.searchParams;
  const config = {
    filters: {
      dateRange: searchParams.get('dateFrom') ? {
        from: searchParams.get('dateFrom'),
        to: searchParams.get('dateTo')
      } : undefined,
      projectId: searchParams.get('projectId')
    }
  };
  
  let result;
  switch (type) {
    case 'sales':
      result = await reportService.generateSalesReport(config);
      break;
    case 'collection':
      result = await reportService.generateCollectionReport(config);
      break;
    case 'inventory':
      result = await reportService.generateInventoryReport(config);
      break;
    case 'lead-conversion':
      result = await reportService.generateLeadConversionReport(config);
      break;
    case 'dashboard':
      result = await reportService.getDashboardMetrics(config.filters.projectId);
      break;
    default:
      return NextResponse.json({ error: 'Unknown report type' }, { status: 400 });
  }
  
  return NextResponse.json(result);
}

// GET /api/reports/[type]/export
export async function GET(request: NextRequest) {
  const user = await requireAuth(request);
  
  const data = await reportService.generateSalesReport(config);
  const csv = await reportService.exportToCSV(data.bookings, 'sales-report');
  
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': 'attachment; filename="sales-report.csv"'
    }
  });
}
```

---

## 📊 Dashboard Component

```tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6'];

export default function AnalyticsDashboard() {
  const [metrics, setMetrics] = useState(null);
  const [projectFilter, setProjectFilter] = useState('all');

  useEffect(() => {
    fetchMetrics();
  }, [projectFilter]);

  const fetchMetrics = async () => {
    const params = projectFilter !== 'all' ? `?projectId=${projectFilter}` : '';
    const response = await fetch(`/api/reports/dashboard${params}`);
    const data = await response.json();
    setMetrics(data);
  };

  const inventoryData = metrics ? [
    { name: 'Available', value: metrics.inventory.available },
    { name: 'Booked', value: metrics.inventory.booked },
    { name: 'Sold', value: metrics.inventory.sold }
  ] : [];

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
        <Select value={projectFilter} onValueChange={setProjectFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Select Project" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Projects</SelectItem>
            {/* Projects would be loaded dynamically */}
          </SelectContent>
        </Select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Total Revenue</CardTitle></CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{metrics?.financial.totalRevenue?.toLocaleString() || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Monthly Revenue</CardTitle></CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">₹{metrics?.financial.monthlyRevenue?.toLocaleString() || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Monthly Bookings</CardTitle></CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{metrics?.sales.monthlyBookings || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Overdue Payments</CardTitle></CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">₹{metrics?.financial.overduePayments?.toLocaleString() || 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Inventory Status</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={inventoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {inventoryData.map((entry, index) => (
                    <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Active Leads & Visits</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 border rounded-lg">
                <div className="text-3xl font-bold text-purple-600">{metrics?.sales.activeLeads || 0}</div>
                <div className="text-sm text-gray-500">Active Leads</div>
              </div>
              <div className="text-center p-4 border rounded-lg">
                <div className="text-3xl font-bold text-orange-600">{metrics?.sales.todaySiteVisits || 0}</div>
                <div className="text-sm text-gray-500">Today's Visits</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
```

---

## 📋 Available Reports

| Report | Category | Description |
|--------|----------|-------------|
| Sales Report | SALES | Bookings, revenue, and sales metrics |
| Collection Report | FINANCE | Payment collections and overdue analysis |
| Inventory Report | INVENTORY | Unit availability and status |
| Lead Conversion | LEAD | Lead funnel and conversion rates |
| Executive Summary | ALL | High-level KPIs for management |
| Project Performance | PROJECT | Project-wise analysis |

---

## 📝 Usage Examples

### Generate Sales Report

```typescript
const report = await reportService.generateSalesReport({
  filters: {
    dateRange: {
      from: '2025-01-01',
      to: '2025-03-31'
    },
    projectId: 'proj_123'
  }
});

console.log(report.summary);
// { totalBookings: 45, totalRevenue: 125000000, ... }
```

### Export to CSV

```typescript
const csvData = await reportService.exportToCSV(
  report.bookings,
  'sales-report'
);

// Download or save to file
```

### Get Dashboard Metrics

```typescript
const metrics = await reportService.getDashboardMetrics('proj_123');

console.log(metrics);
// { inventory: {...}, financial: {...}, sales: {...} }
```
