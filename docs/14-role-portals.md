# Role-Based Portals

## 📋 Overview

The ERP system provides 25+ role-based portals, each with specific functionality, dashboards, and workflows.

---

## 🏢 Role Hierarchy

```
┌─────────────────────────────────────────────────────────────┐
│                    INTERNAL ROLES                           │
├─────────────────────────────────────────────────────────────┘
                              │
          ┌───────────────────────────┴───────────────────────────┐
          │      MANAGEMENT LEVEL      │      EXECUTIVE LEVEL      │
          └───────────────────────────┴───────────────────────────┘
                              │
          ┌─────────────────────────────────────────────────────────┐
          │                 EXTERNAL ROLES                               │
          └─────────────────────────────────────────────────────────┘
                              │
          ┌──────────────────┬──────────────────┬──────────────────┐
          │    CUSTOMER     │ CHANNEL PARTNER │     VENDOR      │
          └──────────────────┴──────────────────┴──────────────────┘
```

---

## 📊 Roles Summary

| Department | Role | Theme Color | Primary Functions |
|------------|------|-------------|-------------------|
| **Admin** | Super Admin | Purple | Full system access, user management |
| **Admin** | Admin | Indigo | System configuration, reports |
| **Sales** | Sales Manager | Blue | Team management, approvals |
| **Sales** | Sales Executive | Blue | Lead management, bookings |
| **Sales** | Team Leader | Teal | Team supervision, lead distribution |
| **Sales** | Telecaller | Cyan | Cold calling, appointments |
| **Finance** | Finance Manager | Emerald | Payment approvals, reports |
| **Finance** | Accountant | Blue | Invoices, Tally sync |
| **Finance** | Collections Executive | Orange | Collections, follow-ups |
| **Legal** | Legal Manager | Red | Agreements, disputes |
| **Legal** | Legal Executive | Indigo | Document prep, KYC |
| **Legal** | Compliance Officer | Teal | RERA compliance, audits |
| **Construction** | Construction Manager | Orange | Projects, milestones |
| **Construction** | Site Engineer | Amber | Tasks, progress, materials |
| **Support** | Support Lead | Teal | Tickets, escalations |
| **Support** | Support Executive | Green | Customer support |
| **Marketing** | Marketing Manager | Pink | Campaigns, analytics |
| **External** | Customer | Green | Property tracking, payments |
| **External** | Channel Partner | Orange | Lead referrals, commissions |

---

## 🎨 Portal Components

### 1. Sales Executive Portal

**File:** `src/components/erp/sales/SalesExecutivePortal.tsx`

```tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Users, Phone, Calendar, TrendingUp, Clock, Target, CheckCircle
} from 'lucide-react';

export default function SalesExecutivePortal() {
  const [activeTab, setActiveTab] = useState('leads');

  return (
    <div className="space-y-6 p-6 bg-gradient-to-br from-blue-50 to-white min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Sales Dashboard</h1>
          <p className="text-gray-500">Manage leads and bookings</p>
        </div>
        <div className="flex gap-2">
          <Button className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            Add Lead
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Users className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-sm text-gray-500">My Leads</p>
                <p className="text-2xl font-bold">24</p>
              </div>
            </div>
          </CardContent>
        </Card>
        {/* More stat cards */}
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="leads">
        <TabsList>
          <TabsTrigger value="leads">Leads</TabsTrigger>
          <TabsTrigger value="followups">Follow-ups</TabsTrigger>
          <TabsTrigger value="bookings">Bookings</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
        </TabsList>

        <TabsContent value="leads">
          {/* Leads Table */}
        </TabsContent>

        <TabsContent value="followups">
          {/* Follow-ups List */}
        </TabsContent>

        <TabsContent value="bookings">
          {/* Bookings Table */}
        </TabsContent>

        <TabsContent value="tasks">
          {/* Tasks List */}
        </TabsContent>
      </Tabs>

      {/* Workflow Notifications */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activities</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Activity feed from other roles */}
        </CardContent>
      </Card>
    </div>
  );
}
```

---

### 2. Finance Manager Portal

**File:** `src/components/erp/finance/FinanceManagerPortal.tsx`

```tsx
'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  DollarSign, TrendingUp, AlertCircle, CheckCircle, Clock
} from 'lucide-react';

export default function FinanceManagerPortal() {
  return (
    <div className="space-y-6 p-6 bg-gradient-to-br from-emerald-50 to-white min-h-screen">
      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
            <DollarSign className="h-8 w-8 text-emerald-500" />
            <div>
              <p className="text-sm text-gray-500">Total Collections</p>
              <p className="text-2xl font-bold">₹2.4 Cr</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
            <Clock className="h-8 w-8 text-orange-500" />
            <div>
              <p className="text-sm text-gray-500">Pending Approvals</p>
              <p className="text-2xl font-bold">12</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <div>
              <p className="text-sm text-gray-500">Overdue Payments</p>
              <p className="text-2xl font-bold">8</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
            <TrendingUp className="h-8 w-8 text-blue-500" />
            <div>
              <p className="text-sm text-gray-500">Collection Rate</p>
              <p className="text-2xl font-bold">87%</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Collection Progress */}
      <Card>
        <CardContent>
          <h3 className="font-semibold mb-4">Monthly Collection Target</h3>
          <Progress value={72} className="h-4" />
          <div className="flex justify-between mt-2">
            <span className="text-sm text-gray-500">₹1.8 Cr collected</span>
            <span className="text-sm text-gray-500">Target: ₹2.5 Cr</span>
          </div>
        </CardContent>
      </Card>

      {/* Pending Approvals from Sales */}
      <Card>
        <CardContent>
          <h3 className="font-semibold mb-4">Pending Discount Approvals</h3>
          {/* Discount approval requests from Sales Manager */}
        </CardContent>
      </Card>
    </div>
  );
}
```

---

### 3. Support Executive Portal

**File:** `src/components/erp/support/SupportExecutivePortal.tsx`

```tsx
'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Headphones, MessageSquare, Clock, CheckCircle, AlertTriangle
} from 'lucide-react';

const priorityColors = {
  CRITICAL: 'bg-red-500',
  HIGH: 'bg-orange-500',
  MEDIUM: 'bg-yellow-500',
  LOW: 'bg-green-500',
};

export default function SupportExecutivePortal() {
  const [tickets, setTickets] = useState([]);

  return (
    <div className="space-y-6 p-6 bg-gradient-to-br from-teal-50 to-white min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Support Dashboard</h1>
          <p className="text-gray-500">Handle customer tickets and queries</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <Headphones className="h-8 w-8 text-teal-500 mb-2" />
            <p className="text-sm text-gray-500">My Tickets</p>
            <p className="text-2xl font-bold">8</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <MessageSquare className="h-8 w-8 text-blue-500 mb-2" />
            <p className="text-sm text-gray-500">Open</p>
            <p className="text-2xl font-bold">5</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <Clock className="h-8 w-8 text-yellow-500 mb-2" />
            <p className="text-sm text-gray-500">Pending</p>
            <p className="text-2xl font-bold">2</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <CheckCircle className="h-8 w-8 text-green-500 mb-2" />
            <p className="text-sm text-gray-500">Resolved Today</p>
            <p className="text-2xl font-bold">3</p>
          </CardContent>
        </Card>
      </div>

      {/* Tickets List */}
      <Card>
        <CardContent>
          <div className="space-y-4">
            {tickets.map((ticket) => (
              <div key={ticket.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <Badge className={priorityColors[ticket.priority]}>
                      {ticket.priority}
                    </Badge>
                    <h4 className="font-medium mt-2">{ticket.subject}</h4>
                    <p className="text-sm text-gray-500">
                      {ticket.customer?.name} • {ticket.category}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline">View</Button>
                    <Button size="sm">Resolve</Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

---

### 4. Customer Portal

**File:** `src/components/erp/portals/CustomerPortal.tsx`

```tsx
'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Home, CreditCard, FileText, Bell, Calendar, Wrench
} from 'lucide-react';

export default function CustomerPortal() {
  return (
    <div className="space-y-6 p-6 bg-gradient-to-br from-green-50 to-white min-h-screen">
      {/* Welcome Banner */}
      <Card className="bg-gradient-to-r from-green-500 to-emerald-600 text-white">
        <CardContent className="pt-6">
          <h1 className="text-2xl font-bold">Welcome, John Doe!</h1>
          <p className="text-green-100">Your property journey with us</p>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <Home className="h-8 w-8 text-green-500 mb-2" />
            <p className="text-sm text-gray-500">Booked Unit</p>
            <p className="text-xl font-bold">A-301, Tower B</p>
            <Badge className="bg-blue-500 mt-2">Under Construction</Badge>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <CreditCard className="h-8 w-8 text-emerald-500 mb-2" />
            <p className="text-sm text-gray-500">Payment Progress</p>
            <p className="text-xl font-bold">45%</p>
            <Progress value={45} className="h-2 mt-2" />
            <p className="text-xs text-gray-500 mt-1">₹22.5L of ₹50L paid</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <Calendar className="h-8 w-8 text-orange-500 mb-2" />
            <p className="text-sm text-gray-500">Next Payment</p>
            <p className="text-xl font-bold">Dec 15, 2025</p>
            <p className="text-xs text-gray-500">₹5,00,000 due</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardContent>
          <h3 className="font-semibold mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" className="h-20 flex flex-col">
              <CreditCard className="h-6 w-6 mb-2" />
              Pay Installment
            </Button>
            <Button variant="outline" className="h-20 flex flex-col">
              <FileText className="h-6 w-6 mb-2" />
              Documents
            </Button>
            <Button variant="outline" className="h-20 flex flex-col">
              <Wrench className="h-6 w-6 mb-2" />
              Service Request
            </Button>
            <Button variant="outline" className="h-20 flex flex-col">
              <Bell className="h-6 w-6 mb-2" />
              Notifications
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Construction Updates */}
      <Card>
        <CardContent>
          <h3 className="font-semibold mb-4">Construction Progress</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-1">
                <span>Foundation</span>
                <Badge className="bg-green-500">Completed</Badge>
              </div>
              <Progress value={100} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span>Structure</span>
                <Badge className="bg-blue-500">In Progress</Badge>
              </div>
              <Progress value={65} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span>Finishing</span>
                <Badge className="bg-gray-400">Pending</Badge>
              </div>
              <Progress value={0} className="h-2" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

---

## 🔄 Workflow Integration

### Cross-Role Notifications

```typescript
// Sales Executive creates booking
await eventBus.emit('booking.created', { bookingId, propertyId });

// Finance Manager receives notification
await eventBus.emit('workflow.finance', {
  type: 'PAYMENT_APPROVAL_NEEDED',
  bookingId,
  requestedBy: salesExecutiveId,
});

// Legal Manager receives after agreement payment
await eventBus.emit('workflow.legal', {
  type: 'AGREEMENT_GENERATION_NEEDED',
  bookingId,
});

// Construction Manager receives after agreement signed
await eventBus.emit('workflow.construction', {
  type: 'UNIT_UPDATE_NEEDED',
  propertyId,
  status: 'SOLD',
});
```

---

## 📁 Portal File Structure

```
src/components/erp/
├── sales/
│   ├── SalesManagerPortal.tsx      (Blue theme)
│   ├── SalesExecutivePortal.tsx   (Blue theme)
│   ├── TeamLeaderPortal.tsx       (Teal theme)
│   ├── TelecallerPortal.tsx       (Cyan theme)
│   └── index.ts
│
├── finance/
│   ├── FinanceManagerPortal.tsx      (Emerald theme)
│   ├── AccountantPortal.tsx          (Blue theme)
│   ├── CollectionsExecutivePortal.tsx (Orange theme)
│   └── index.ts
│
├── legal/
│   ├── LegalManagerPortal.tsx    (Red theme)
│   ├── LegalExecutivePortal.tsx   (Indigo theme)
│   ├── ComplianceOfficerPortal.tsx (Teal theme)
│   └── index.ts
│
├── construction/
│   ├── ConstructionManagerPortal.tsx (Orange theme)
│   ├── SiteEngineerPortal.tsx     (Amber theme)
│   └── index.ts
│
├── support/
│   ├── SupportLeadPortal.tsx      (Teal theme)
│   ├── SupportExecutivePortal.tsx  (Green theme)
│   └── index.ts
│
├── marketing/
│   ├── MarketingManagerPortal.tsx (Pink theme)
│   └── index.ts
│
└── portals/
    ├── CustomerPortal.tsx        (Green theme)
    ├── ChannelPartnerPortal.tsx  (Orange theme)
    └── index.ts
```
