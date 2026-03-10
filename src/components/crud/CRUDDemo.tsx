/**
 * ============================================
 * ADVANCED CRUD SYSTEM - DEMO PAGE
 * ============================================
 * 
 * Demonstrates all features of the CRUD system
 */

'use client';

import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { AdvancedCRUDPage, CRUDSchema } from './index';
import { Plus, FileText, Table, LayoutGrid, Settings } from 'lucide-react';

// ============================================
// SAMPLE SCHEMA - LEAD MANAGEMENT
// ============================================

const leadSchema: CRUDSchema = {
  entityName: 'Lead',
  entityLabel: 'Lead',
  entityLabelPlural: 'Leads',
  apiEndpoint: '/api/leads',

  fields: [
    // Personal Info
    {
      name: 'firstName',
      label: 'First Name',
      type: 'text',
      layout: 'half',
      validation: [{ type: 'required', message: 'First name is required' }],
      placeholder: 'Enter first name',
    },
    {
      name: 'lastName',
      label: 'Last Name',
      type: 'text',
      layout: 'half',
      validation: [{ type: 'required', message: 'Last name is required' }],
      placeholder: 'Enter last name',
    },
    {
      name: 'email',
      label: 'Email Address',
      type: 'email',
      layout: 'half',
      validation: [
        { type: 'required', message: 'Email is required' },
        { type: 'email', message: 'Please enter a valid email' },
      ],
      placeholder: 'email@example.com',
    },
    {
      name: 'phone',
      label: 'Phone Number',
      type: 'tel',
      layout: 'half',
      validation: [{ type: 'required', message: 'Phone is required' }],
      placeholder: '+91 9876543210',
    },
    {
      name: 'alternatePhone',
      label: 'Alternate Phone',
      type: 'tel',
      layout: 'half',
      placeholder: '+91 9876543210',
    },
    {
      name: 'dateOfBirth',
      label: 'Date of Birth',
      type: 'date',
      layout: 'half',
    },

    // Address
    {
      name: 'address',
      label: 'Address',
      type: 'textarea',
      layout: 'full',
      rows: 2,
      placeholder: 'Enter full address',
    },
    {
      name: 'city',
      label: 'City',
      type: 'text',
      layout: 'third',
    },
    {
      name: 'state',
      label: 'State',
      type: 'select',
      layout: 'third',
      options: [
        { value: 'MH', label: 'Maharashtra' },
        { value: 'DL', label: 'Delhi' },
        { value: 'KA', label: 'Karnataka' },
        { value: 'TN', label: 'Tamil Nadu' },
        { value: 'GJ', label: 'Gujarat' },
      ],
    },
    {
      name: 'pincode',
      label: 'Pincode',
      type: 'text',
      layout: 'third',
      pattern: '^[0-9]{6}$',
    },

    // Lead Details
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      layout: 'half',
      options: [
        { value: 'NEW', label: 'New', color: '#3b82f6' },
        { value: 'CONTACTED', label: 'Contacted', color: '#8b5cf6' },
        { value: 'QUALIFIED', label: 'Qualified', color: '#10b981' },
        { value: 'NEGOTIATION', label: 'Negotiation', color: '#f59e0b' },
        { value: 'WON', label: 'Won', color: '#22c55e' },
        { value: 'LOST', label: 'Lost', color: '#ef4444' },
      ],
      defaultValue: 'NEW',
    },
    {
      name: 'priority',
      label: 'Priority',
      type: 'select',
      layout: 'half',
      options: [
        { value: 'HIGH', label: 'High' },
        { value: 'MEDIUM', label: 'Medium' },
        { value: 'LOW', label: 'Low' },
      ],
      defaultValue: 'MEDIUM',
    },
    {
      name: 'source',
      label: 'Lead Source',
      type: 'select',
      layout: 'half',
      options: [
        { value: 'WEBSITE', label: 'Website' },
        { value: 'REFERRAL', label: 'Referral' },
        { value: 'ADVERTISEMENT', label: 'Advertisement' },
        { value: 'SOCIAL_MEDIA', label: 'Social Media' },
        { value: 'EVENT', label: 'Event' },
        { value: 'OTHER', label: 'Other' },
      ],
    },
    {
      name: 'assignedTo',
      label: 'Assigned To',
      type: 'autocomplete',
      layout: 'half',
      asyncOptions: {
        endpoint: '/api/users',
        valueField: 'id',
        labelField: 'name',
        searchField: 'search',
      },
    },

    // Requirements
    {
      name: 'budgetMin',
      label: 'Budget (Min)',
      type: 'currency',
      layout: 'half',
      format: { currency: 'INR', locale: 'en-IN' },
    },
    {
      name: 'budgetMax',
      label: 'Budget (Max)',
      type: 'currency',
      layout: 'half',
      format: { currency: 'INR', locale: 'en-IN' },
    },
    {
      name: 'propertyType',
      label: 'Property Type',
      type: 'multiselect',
      layout: 'half',
      options: [
        { value: 'APARTMENT', label: 'Apartment' },
        { value: 'VILLA', label: 'Villa' },
        { value: 'PLOT', label: 'Plot' },
        { value: 'COMMERCIAL', label: 'Commercial' },
      ],
    },
    {
      name: 'preferredLocations',
      label: 'Preferred Locations',
      type: 'tags',
      layout: 'half',
      placeholder: 'Add location...',
    },

    // Additional Info
    {
      name: 'leadScore',
      label: 'Lead Score',
      type: 'rating',
      layout: 'half',
      max: 10,
    },
    {
      name: 'probability',
      label: 'Win Probability',
      type: 'percentage',
      layout: 'half',
    },
    {
      name: 'notes',
      label: 'Notes',
      type: 'textarea',
      layout: 'full',
      rows: 3,
      placeholder: 'Add any additional notes about this lead...',
    },
    {
      name: 'tags',
      label: 'Tags',
      type: 'tags',
      layout: 'full',
      placeholder: 'Add tags...',
    },
    {
      name: 'followUpDate',
      label: 'Follow-up Date',
      type: 'datetime',
      layout: 'half',
    },
    {
      name: 'isVIP',
      label: 'VIP Lead',
      type: 'switch',
      layout: 'half',
    },
    {
      name: 'marketingConsent',
      label: 'Marketing Consent',
      type: 'checkbox',
      layout: 'full',
    },
  ],

  // Field Groups (for accordion/tabs layout)
  groups: [
    {
      name: 'personal',
      label: 'Personal Information',
      description: 'Basic contact details',
      collapsible: true,
      fields: [
        { name: 'firstName', label: 'First Name', type: 'text', layout: 'half', validation: [{ type: 'required' }] },
        { name: 'lastName', label: 'Last Name', type: 'text', layout: 'half', validation: [{ type: 'required' }] },
        { name: 'email', label: 'Email', type: 'email', layout: 'half', validation: [{ type: 'required' }] },
        { name: 'phone', label: 'Phone', type: 'tel', layout: 'half', validation: [{ type: 'required' }] },
        { name: 'alternatePhone', label: 'Alt Phone', type: 'tel', layout: 'half' },
        { name: 'dateOfBirth', label: 'DOB', type: 'date', layout: 'half' },
      ],
    },
    {
      name: 'address',
      label: 'Address Details',
      description: 'Location information',
      collapsible: true,
      defaultCollapsed: true,
      fields: [
        { name: 'address', label: 'Address', type: 'textarea', layout: 'full', rows: 2 },
        { name: 'city', label: 'City', type: 'text', layout: 'third' },
        { name: 'state', label: 'State', type: 'select', layout: 'third', options: [] },
        { name: 'pincode', label: 'Pincode', type: 'text', layout: 'third' },
      ],
    },
    {
      name: 'requirements',
      label: 'Requirements',
      description: 'Property preferences',
      collapsible: true,
      defaultCollapsed: true,
      fields: [
        { name: 'budgetMin', label: 'Min Budget', type: 'currency', layout: 'half' },
        { name: 'budgetMax', label: 'Max Budget', type: 'currency', layout: 'half' },
        { name: 'propertyType', label: 'Property Type', type: 'multiselect', layout: 'half', options: [] },
        { name: 'preferredLocations', label: 'Locations', type: 'tags', layout: 'half' },
      ],
    },
    {
      name: 'additional',
      label: 'Additional Information',
      description: 'Notes and preferences',
      collapsible: true,
      defaultCollapsed: true,
      fields: [
        { name: 'leadScore', label: 'Lead Score', type: 'rating', layout: 'half' },
        { name: 'probability', label: 'Probability', type: 'percentage', layout: 'half' },
        { name: 'notes', label: 'Notes', type: 'textarea', layout: 'full', rows: 3 },
        { name: 'tags', label: 'Tags', type: 'tags', layout: 'full' },
        { name: 'followUpDate', label: 'Follow-up', type: 'datetime', layout: 'half' },
        { name: 'isVIP', label: 'VIP', type: 'switch', layout: 'half' },
      ],
    },
  ],

  // Table configuration
  table: {
    columns: [
      {
        field: 'name',
        label: 'Name',
        sortable: true,
        type: 'avatar',
        width: '200px',
      },
      {
        field: 'email',
        label: 'Email',
        sortable: true,
      },
      {
        field: 'phone',
        label: 'Phone',
      },
      {
        field: 'status',
        label: 'Status',
        sortable: true,
        type: 'status',
        statusConfig: {
          NEW: { label: 'New', color: '#3b82f6' },
          CONTACTED: { label: 'Contacted', color: '#8b5cf6' },
          QUALIFIED: { label: 'Qualified', color: '#10b981' },
          NEGOTIATION: { label: 'Negotiation', color: '#f59e0b' },
          WON: { label: 'Won', color: '#22c55e' },
          LOST: { label: 'Lost', color: '#ef4444' },
        },
      },
      {
        field: 'priority',
        label: 'Priority',
        type: 'badge',
        badgeConfig: {
          HIGH: { label: 'High', variant: 'destructive' },
          MEDIUM: { label: 'Medium', variant: 'secondary' },
          LOW: { label: 'Low', variant: 'outline' },
        },
      },
      {
        field: 'budgetMax',
        label: 'Budget',
        type: 'currency',
        align: 'right',
      },
      {
        field: 'leadScore',
        label: 'Score',
        type: 'progress',
      },
      {
        field: 'createdAt',
        label: 'Created',
        type: 'date',
        sortable: true,
      },
    ],
    defaultSort: { field: 'createdAt', direction: 'desc' },
    selectableRows: true,
    pageSize: 10,
    pageSizeOptions: [10, 20, 50, 100],
  },

  // Search configuration
  search: {
    fields: ['firstName', 'lastName', 'email', 'phone'],
    placeholder: 'Search leads by name, email, or phone...',
    debounceMs: 300,
  },

  // Filters
  filters: [
    {
      field: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'NEW', label: 'New' },
        { value: 'CONTACTED', label: 'Contacted' },
        { value: 'QUALIFIED', label: 'Qualified' },
        { value: 'NEGOTIATION', label: 'Negotiation' },
        { value: 'WON', label: 'Won' },
        { value: 'LOST', label: 'Lost' },
      ],
    },
    {
      field: 'priority',
      label: 'Priority',
      type: 'select',
      options: [
        { value: 'HIGH', label: 'High' },
        { value: 'MEDIUM', label: 'Medium' },
        { value: 'LOW', label: 'Low' },
      ],
    },
    {
      field: 'source',
      label: 'Source',
      type: 'select',
      options: [
        { value: 'WEBSITE', label: 'Website' },
        { value: 'REFERRAL', label: 'Referral' },
        { value: 'SOCIAL_MEDIA', label: 'Social Media' },
      ],
    },
    {
      field: 'createdAt',
      label: 'Created Date',
      type: 'daterange',
    },
    {
      field: 'isVIP',
      label: 'VIP Only',
      type: 'boolean',
    },
  ],

  // Form configuration
  form: {
    layout: 'tabs',
    columns: 2,
    stickyFooter: true,
    submitLabel: 'Save Lead',
    cancelLabel: 'Cancel',
  },
};

// ============================================
// MOCK DATA
// ============================================

const mockLeads = [
  {
    id: '1',
    firstName: 'John',
    lastName: 'Doe',
    name: 'John Doe',
    email: 'john.doe@example.com',
    phone: '+91 9876543210',
    status: 'QUALIFIED',
    priority: 'HIGH',
    budgetMax: 5000000,
    leadScore: 8,
    source: 'WEBSITE',
    createdAt: '2024-01-15T10:00:00Z',
  },
  {
    id: '2',
    firstName: 'Jane',
    lastName: 'Smith',
    name: 'Jane Smith',
    email: 'jane.smith@example.com',
    phone: '+91 9876543211',
    status: 'NEW',
    priority: 'MEDIUM',
    budgetMax: 3000000,
    leadScore: 5,
    source: 'REFERRAL',
    createdAt: '2024-01-16T14:30:00Z',
  },
  {
    id: '3',
    firstName: 'Robert',
    lastName: 'Johnson',
    name: 'Robert Johnson',
    email: 'robert.j@example.com',
    phone: '+91 9876543212',
    status: 'NEGOTIATION',
    priority: 'HIGH',
    budgetMax: 7500000,
    leadScore: 9,
    source: 'EVENT',
    createdAt: '2024-01-17T09:15:00Z',
  },
  {
    id: '4',
    firstName: 'Emily',
    lastName: 'Brown',
    name: 'Emily Brown',
    email: 'emily.b@example.com',
    phone: '+91 9876543213',
    status: 'CONTACTED',
    priority: 'LOW',
    budgetMax: 2000000,
    leadScore: 3,
    source: 'SOCIAL_MEDIA',
    createdAt: '2024-01-18T11:45:00Z',
  },
  {
    id: '5',
    firstName: 'Michael',
    lastName: 'Wilson',
    name: 'Michael Wilson',
    email: 'michael.w@example.com',
    phone: '+91 9876543214',
    status: 'WON',
    priority: 'HIGH',
    budgetMax: 10000000,
    leadScore: 10,
    source: 'REFERRAL',
    createdAt: '2024-01-19T16:00:00Z',
  },
];

// ============================================
// DEMO COMPONENT
// ============================================

export function CRUDDemo() {
  const [leads, setLeads] = useState(mockLeads);

  // Mock fetch handler
  const handleFetch = useCallback(async (params: {
    page: number;
    pageSize: number;
    search: string;
    filters: Record<string, unknown>;
    sorting: { field: string; direction: 'asc' | 'desc' };
  }) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    let filtered = [...leads];

    // Apply search
    if (params.search) {
      const searchLower = params.search.toLowerCase();
      filtered = filtered.filter(lead =>
        lead.firstName.toLowerCase().includes(searchLower) ||
        lead.lastName.toLowerCase().includes(searchLower) ||
        lead.email.toLowerCase().includes(searchLower) ||
        lead.phone.includes(params.search)
      );
    }

    // Apply filters
    if (params.filters.status) {
      filtered = filtered.filter(lead => lead.status === params.filters.status);
    }
    if (params.filters.priority) {
      filtered = filtered.filter(lead => lead.priority === params.filters.priority);
    }

    // Apply sorting
    filtered.sort((a: Record<string, unknown>, b: Record<string, unknown>) => {
      const aVal = a[params.sorting.field];
      const bVal = b[params.sorting.field];
      if (aVal === undefined) return 1;
      if (bVal === undefined) return -1;
      if (aVal < bVal) return params.sorting.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return params.sorting.direction === 'asc' ? 1 : -1;
      return 0;
    });

    // Apply pagination
    const start = (params.page - 1) * params.pageSize;
    const paginated = filtered.slice(start, start + params.pageSize);

    return {
      success: true,
      data: paginated,
      meta: {
        page: params.page,
        pageSize: params.pageSize,
        total: filtered.length,
        totalPages: Math.ceil(filtered.length / params.pageSize),
      },
    };
  }, [leads]);

  // Mock create handler
  const handleCreate = useCallback(async (data: Record<string, unknown>) => {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newLead = {
      ...data,
      id: String(Date.now()),
      name: `${data.firstName} ${data.lastName}`,
      createdAt: new Date().toISOString(),
    };
    setLeads(prev => [newLead as typeof mockLeads[0], ...prev]);
    return { success: true, data: newLead };
  }, []);

  // Mock update handler
  const handleUpdate = useCallback(async (id: string, data: Record<string, unknown>) => {
    await new Promise(resolve => setTimeout(resolve, 500));
    setLeads(prev => prev.map(lead =>
      lead.id === id
        ? { ...lead, ...data, name: `${data.firstName} ${data.lastName}` }
        : lead
    ));
    return { success: true };
  }, []);

  // Mock delete handler
  const handleDelete = useCallback(async (id: string) => {
    await new Promise(resolve => setTimeout(resolve, 500));
    setLeads(prev => prev.filter(lead => lead.id !== id));
    return { success: true };
  }, []);

  // Mock read handler
  const handleRead = useCallback(async (id: string) => {
    await new Promise(resolve => setTimeout(resolve, 300));
    const lead = leads.find(l => l.id === id);
    if (lead) {
      return { success: true, data: lead };
    }
    return { success: false, error: { message: 'Lead not found' } };
  }, [leads]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Advanced CRUD System Demo</h1>
        <p className="text-muted-foreground mt-2">
          A comprehensive CRUD system with dynamic forms, advanced tables, and all the features you need.
        </p>
      </div>

      {/* Feature Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">20+</p>
                <p className="text-sm text-muted-foreground">Field Types</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-green-100 rounded-lg">
                <Table className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">4</p>
                <p className="text-sm text-muted-foreground">Form Layouts</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-purple-100 rounded-lg">
                <LayoutGrid className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">Full</p>
                <p className="text-sm text-muted-foreground">TypeScript Support</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Settings className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">100%</p>
                <p className="text-sm text-muted-foreground">Customizable</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Features List */}
      <Card>
        <CardHeader>
          <CardTitle>Features</CardTitle>
          <CardDescription>All features included in the CRUD system</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <h4 className="font-semibold">Form Features</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>✓ Dynamic field rendering</li>
                <li>✓ Built-in validation</li>
                <li>✓ Multiple layouts (single, tabs, wizard, accordion)</li>
                <li>✓ Conditional field display</li>
                <li>✓ Computed values</li>
                <li>✓ Async options loading</li>
                <li>✓ Field groups with collapse</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold">Field Types</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>✓ Text, Email, Password, Number</li>
                <li>✓ Select, MultiSelect, Autocomplete</li>
                <li>✓ Date, DateTime, Time</li>
                <li>✓ Checkbox, Switch, Radio</li>
                <li>✓ File, Image Upload</li>
                <li>✓ Rating, Slider, Color</li>
                <li>✓ Tags, JSON, Currency</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold">Table Features</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>✓ Sorting & Pagination</li>
                <li>✓ Search with debounce</li>
                <li>✓ Advanced filtering</li>
                <li>✓ Column visibility toggle</li>
                <li>✓ Row selection & bulk actions</li>
                <li>✓ Custom cell renderers</li>
                <li>✓ Inline editing support</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* CRUD Demo */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Badge variant="secondary">Live Demo</Badge>
          <h2 className="text-2xl font-bold">Lead Management</h2>
        </div>
        <AdvancedCRUDPage
          schema={leadSchema}
          onFetch={handleFetch}
          onCreate={handleCreate}
          onRead={handleRead}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          formMode="dialog"
          showViewButton
          showEditButton
          showDeleteButton
          confirmDelete
        />
      </div>
    </div>
  );
}

export default CRUDDemo;
