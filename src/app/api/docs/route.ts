// ============================================
// API DOCUMENTATION ENDPOINT
// Real Estate ERP - Comprehensive API Docs
// ============================================

import { NextResponse } from 'next/server';

interface APIEndpoint {
  method: string;
  path: string;
  description: string;
  parameters?: { name: string; type: string; required: boolean; description: string }[];
  body?: Record<string, unknown>;
  response: Record<string, unknown>;
  examples?: { request: string; response: string }[];
}

interface APIModule {
  name: string;
  description: string;
  endpoints: APIEndpoint[];
}

const apiDocumentation: APIModule[] = [
  // Authentication Module
  {
    name: 'Authentication',
    description: 'User authentication and session management',
    endpoints: [
      {
        method: 'POST',
        path: '/api/v1/auth/login',
        description: 'Authenticate user and get access token',
        body: {
          email: { type: 'string', required: true, description: 'User email address' },
          password: { type: 'string', required: true, description: 'User password' },
        },
        response: {
          success: true,
          data: {
            accessToken: 'string',
            refreshToken: 'string',
            user: { id: 'string', email: 'string', name: 'string', roles: 'array' },
          },
        },
        examples: [{
          request: `POST /api/v1/auth/login\n{\n  "email": "admin@realestateserp.com",\n  "password": "Admin@123456"\n}`,
          response: `{\n  "success": true,\n  "data": {\n    "accessToken": "eyJhbGciOiJIUzI1NiIs...",\n    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",\n    "user": { "id": "clx...", "email": "admin@...", "name": "Admin" }\n  }\n}`,
        }],
      },
      {
        method: 'POST',
        path: '/api/v1/auth/logout',
        description: 'Invalidate current session',
        response: { success: true, message: 'Logged out successfully' },
      },
      {
        method: 'POST',
        path: '/api/v1/auth/refresh',
        description: 'Refresh access token using refresh token',
        body: {
          refreshToken: { type: 'string', required: true, description: 'Valid refresh token' },
        },
        response: {
          success: true,
          data: { accessToken: 'string', refreshToken: 'string' },
        },
      },
      {
        method: 'POST',
        path: '/api/v1/auth/select-role',
        description: 'Select active role for multi-role users',
        body: {
          roleId: { type: 'string', required: true, description: 'Role ID to activate' },
        },
        response: {
          success: true,
          data: { currentRole: { id: 'string', name: 'string', code: 'string' } },
        },
      },
    ],
  },

  // Dashboard Module
  {
    name: 'Dashboard',
    description: 'Dashboard statistics and analytics',
    endpoints: [
      {
        method: 'GET',
        path: '/api/erp?module=dashboard',
        description: 'Get dashboard statistics',
        response: {
          success: true,
          data: {
            leads: { total: 'number', new: 'number', byStatus: 'array' },
            properties: { total: 'number', available: 'number', booked: 'number' },
            bookings: { total: 'number', revenue: 'number' },
            payments: { pending: 'number' },
            projects: { active: 'number' },
            tasks: { pending: 'number' },
          },
        },
      },
    ],
  },

  // Projects Module
  {
    name: 'Projects',
    description: 'Real estate project management',
    endpoints: [
      {
        method: 'GET',
        path: '/api/erp?module=projects',
        description: 'List all projects',
        parameters: [
          { name: 'module', type: 'string', required: true, description: 'Must be "projects"' },
        ],
        response: {
          success: true,
          data: [{ id: 'string', name: 'string', code: 'string', status: 'string', city: 'string', totalUnits: 'number' }],
        },
      },
      {
        method: 'GET',
        path: '/api/erp?module=projects&id={projectId}',
        description: 'Get project by ID',
        parameters: [
          { name: 'module', type: 'string', required: true, description: 'Must be "projects"' },
          { name: 'id', type: 'string', required: true, description: 'Project ID' },
        ],
        response: {
          success: true,
          data: { id: 'string', name: 'string', towers: 'array', properties: 'array', constructions: 'array' },
        },
      },
      {
        method: 'POST',
        path: '/api/erp?module=projects',
        description: 'Create new project',
        body: {
          name: { type: 'string', required: true },
          code: { type: 'string', required: true },
          type: { type: 'string', required: true, description: 'Residential, Commercial, Mixed-use' },
          status: { type: 'string', default: 'PLANNING' },
          city: { type: 'string', required: true },
          location: { type: 'string', required: true },
          totalUnits: { type: 'number', required: true },
          totalFloors: { type: 'number', required: true },
          priceRangeMin: { type: 'number', required: true },
          priceRangeMax: { type: 'number', required: true },
          developerName: { type: 'string', required: true },
        },
        response: { success: true, data: { id: 'string', name: 'string' }, message: 'Project created successfully' },
      },
      {
        method: 'PUT',
        path: '/api/erp?module=projects&id={projectId}',
        description: 'Update project',
        parameters: [
          { name: 'id', type: 'string', required: true, description: 'Project ID' },
        ],
        body: {
          name: { type: 'string' },
          status: { type: 'string' },
          totalUnits: { type: 'number' },
        },
        response: { success: true, data: {}, message: 'Project updated successfully' },
      },
      {
        method: 'DELETE',
        path: '/api/erp?module=projects&id={projectId}',
        description: 'Delete project',
        parameters: [
          { name: 'id', type: 'string', required: true, description: 'Project ID' },
        ],
        response: { success: true, message: 'Project deleted successfully' },
      },
    ],
  },

  // Properties Module
  {
    name: 'Properties',
    description: 'Property/unit inventory management',
    endpoints: [
      {
        method: 'GET',
        path: '/api/erp?module=properties',
        description: 'List all properties with filters',
        parameters: [
          { name: 'module', type: 'string', required: true, description: 'Must be "properties"' },
          { name: 'status', type: 'string', required: false, description: 'AVAILABLE, BOOKED, BLOCKED, SOLD' },
          { name: 'projectId', type: 'string', required: false, description: 'Filter by project' },
          { name: 'configuration', type: 'string', required: false, description: '1BHK, 2BHK, 3BHK, 4BHK' },
        ],
        response: {
          success: true,
          data: [{ id: 'string', unitNumber: 'string', configuration: 'string', status: 'string', area: 'number', totalAmount: 'number' }],
        },
      },
      {
        method: 'PUT',
        path: '/api/erp?module=properties&id={propertyId}',
        description: 'Update property status or details',
        parameters: [
          { name: 'id', type: 'string', required: true, description: 'Property ID' },
        ],
        body: {
          status: { type: 'string', description: 'AVAILABLE, BOOKED, BLOCKED, SOLD' },
          currentPrice: { type: 'number' },
          premium: { type: 'number' },
        },
        response: { success: true, message: 'Property updated successfully' },
      },
    ],
  },

  // Leads Module
  {
    name: 'Leads',
    description: 'Sales lead management',
    endpoints: [
      {
        method: 'GET',
        path: '/api/erp?module=leads',
        description: 'List all leads with filters',
        parameters: [
          { name: 'module', type: 'string', required: true, description: 'Must be "leads"' },
          { name: 'status', type: 'string', required: false, description: 'NEW, CONTACTED, INTERESTED, SITE_VISIT, NEGOTIATION, BOOKED, LOST' },
          { name: 'stage', type: 'string', required: false, description: 'PROSPECT, QUALIFIED, HOT, WARM, COLD' },
          { name: 'priority', type: 'string', required: false, description: 'HIGH, MEDIUM, LOW' },
        ],
        response: {
          success: true,
          data: [{ id: 'string', name: 'string', phone: 'string', email: 'string', status: 'string', priority: 'string' }],
        },
      },
      {
        method: 'GET',
        path: '/api/erp?module=leads&id={leadId}',
        description: 'Get lead details with activities',
        response: {
          success: true,
          data: { id: 'string', name: 'string', activities: 'array', siteVisits: 'array' },
        },
      },
      {
        method: 'POST',
        path: '/api/erp?module=leads',
        description: 'Create new lead',
        body: {
          name: { type: 'string', required: true },
          phone: { type: 'string', required: true },
          email: { type: 'string' },
          source: { type: 'string', description: 'Website, Walk-in, Referral, Channel Partner' },
          propertyType: { type: 'string', description: '1BHK, 2BHK, 3BHK, Villa, Plot' },
          budgetMin: { type: 'number' },
          budgetMax: { type: 'number' },
          preferredLocation: { type: 'string' },
          projectId: { type: 'string' },
          notes: { type: 'string' },
          priority: { type: 'string', default: 'MEDIUM' },
        },
        response: { success: true, data: { id: 'string' }, message: 'Lead created successfully' },
      },
      {
        method: 'PUT',
        path: '/api/erp?module=leads&id={leadId}',
        description: 'Update lead',
        body: {
          status: { type: 'string' },
          stage: { type: 'string' },
          priority: { type: 'string' },
          notes: { type: 'string' },
          nextFollowUp: { type: 'datetime' },
        },
        response: { success: true, message: 'Lead updated successfully' },
      },
      {
        method: 'DELETE',
        path: '/api/erp?module=leads&id={leadId}',
        description: 'Delete lead',
        response: { success: true, message: 'Lead deleted successfully' },
      },
    ],
  },

  // Bookings Module
  {
    name: 'Bookings',
    description: 'Property booking management',
    endpoints: [
      {
        method: 'GET',
        path: '/api/erp?module=bookings',
        description: 'List all bookings',
        response: {
          success: true,
          data: [{ id: 'string', bookingNumber: 'string', status: 'string', totalAmount: 'number', property: 'object' }],
        },
      },
      {
        method: 'POST',
        path: '/api/erp?module=bookings',
        description: 'Create new booking',
        body: {
          propertyId: { type: 'string', required: true },
          customerId: { type: 'string', required: true },
          salesPersonId: { type: 'string' },
          channelPartnerId: { type: 'string' },
          baseAmount: { type: 'number', required: true },
          plcAmount: { type: 'number', default: 0 },
          gstAmount: { type: 'number', required: true },
          totalAmount: { type: 'number', required: true },
          bookingAmount: { type: 'number', required: true },
          paymentPlanType: { type: 'string', description: 'FULL, CONSTRUCTION_LINKED, TIME_LINKED, CUSTOM' },
        },
        response: { success: true, data: { id: 'string', bookingNumber: 'string' }, message: 'Booking created successfully' },
      },
      {
        method: 'PUT',
        path: '/api/erp?module=bookings&id={bookingId}',
        description: 'Update booking status',
        body: {
          status: { type: 'string', description: 'PENDING, CONFIRMED, CANCELLED' },
          statusReason: { type: 'string' },
          agreementNumber: { type: 'string' },
          agreementDate: { type: 'datetime' },
        },
        response: { success: true, message: 'Booking updated successfully' },
      },
    ],
  },

  // Payments Module
  {
    name: 'Payments',
    description: 'Payment schedule and tracking',
    endpoints: [
      {
        method: 'GET',
        path: '/api/erp?module=payments',
        description: 'List all payments',
        parameters: [
          { name: 'status', type: 'string', required: false, description: 'PENDING, PARTIAL, PAID, OVERDUE' },
        ],
        response: {
          success: true,
          data: [{ id: 'string', paymentNumber: 'string', dueAmount: 'number', paidAmount: 'number', status: 'string' }],
        },
      },
      {
        method: 'POST',
        path: '/api/erp?module=payments',
        description: 'Create payment record',
        body: {
          bookingId: { type: 'string', required: true },
          paymentType: { type: 'string', description: 'BOOKING_AMOUNT, INSTALLMENT, MAINTENANCE' },
          installmentNumber: { type: 'number' },
          dueAmount: { type: 'number', required: true },
          dueDate: { type: 'datetime', required: true },
        },
        response: { success: true, message: 'Payment record created' },
      },
      {
        method: 'PUT',
        path: '/api/erp?module=payments&id={paymentId}',
        description: 'Update payment (record payment)',
        body: {
          paidAmount: { type: 'number' },
          paymentMethod: { type: 'string', description: 'CASH, CHEQUE, NEFT, RTGS, UPI, CARD' },
          transactionReference: { type: 'string' },
          paidDate: { type: 'datetime' },
          status: { type: 'string' },
        },
        response: { success: true, message: 'Payment updated successfully' },
      },
    ],
  },

  // Tasks Module
  {
    name: 'Tasks',
    description: 'Task and activity management',
    endpoints: [
      {
        method: 'GET',
        path: '/api/erp?module=tasks',
        description: 'List all tasks',
        parameters: [
          { name: 'status', type: 'string', required: false, description: 'PENDING, IN_PROGRESS, COMPLETED' },
        ],
        response: {
          success: true,
          data: [{ id: 'string', title: 'string', type: 'string', priority: 'string', status: 'string', dueDate: 'datetime' }],
        },
      },
      {
        method: 'POST',
        path: '/api/erp?module=tasks',
        description: 'Create new task',
        body: {
          title: { type: 'string', required: true },
          description: { type: 'string' },
          type: { type: 'string', description: 'FOLLOW_UP, SITE_VISIT, CALL, MEETING, DOCUMENTATION, OTHER' },
          priority: { type: 'string', default: 'MEDIUM', description: 'HIGH, MEDIUM, LOW' },
          assignedToId: { type: 'string' },
          dueDate: { type: 'datetime', required: true },
        },
        response: { success: true, message: 'Task created successfully' },
      },
      {
        method: 'PUT',
        path: '/api/erp?module=tasks&id={taskId}',
        description: 'Update task',
        body: {
          status: { type: 'string', description: 'PENDING, IN_PROGRESS, COMPLETED' },
          completedAt: { type: 'datetime', description: 'Auto-set when status is COMPLETED' },
        },
        response: { success: true, message: 'Task updated successfully' },
      },
      {
        method: 'DELETE',
        path: '/api/erp?module=tasks&id={taskId}',
        description: 'Delete task',
        response: { success: true, message: 'Task deleted successfully' },
      },
    ],
  },

  // Construction Module
  {
    name: 'Construction',
    description: 'Construction phase and progress tracking',
    endpoints: [
      {
        method: 'GET',
        path: '/api/erp?module=construction',
        description: 'List construction phases',
        parameters: [
          { name: 'projectId', type: 'string', required: false, description: 'Filter by project' },
        ],
        response: {
          success: true,
          data: [{ id: 'string', name: 'string', phaseNumber: 'number', progress: 'number', status: 'string', updates: 'array' }],
        },
      },
      {
        method: 'PUT',
        path: '/api/erp?module=construction&id={phaseId}',
        description: 'Update construction progress',
        body: {
          progress: { type: 'number', description: '0-100 percentage' },
          status: { type: 'string', description: 'NOT_STARTED, IN_PROGRESS, COMPLETED, ON_HOLD' },
          actualStartDate: { type: 'datetime' },
          actualEndDate: { type: 'datetime' },
        },
        response: { success: true, message: 'Construction phase updated' },
      },
    ],
  },

  // Notifications Module
  {
    name: 'Notifications',
    description: 'User notifications management',
    endpoints: [
      {
        method: 'GET',
        path: '/api/erp?module=notifications',
        description: 'List user notifications',
        response: {
          success: true,
          data: [{ id: 'string', title: 'string', message: 'string', type: 'string', read: 'boolean' }],
        },
      },
      {
        method: 'PUT',
        path: '/api/erp?module=notifications&id={notificationId}',
        description: 'Mark notification as read',
        body: {
          read: { type: 'boolean' },
        },
        response: { success: true, message: 'Notification updated' },
      },
    ],
  },

  // Users Module
  {
    name: 'Users',
    description: 'User management (Admin only)',
    endpoints: [
      {
        method: 'GET',
        path: '/api/erp?module=users',
        description: 'List all users',
        response: {
          success: true,
          data: [{ id: 'string', email: 'string', name: 'string', roles: 'array', isActive: 'boolean' }],
        },
      },
    ],
  },

  // Roles Module
  {
    name: 'Roles',
    description: 'Role and permission management',
    endpoints: [
      {
        method: 'GET',
        path: '/api/erp?module=roles',
        description: 'List all roles',
        response: {
          success: true,
          data: [{ id: 'string', code: 'string', name: 'string', type: 'string', level: 'number', _count: { userRoles: 'number', rolePermissions: 'number' } }],
        },
      },
    ],
  },

  // Commissions Module
  {
    name: 'Commissions',
    description: 'Channel partner commission management',
    endpoints: [
      {
        method: 'GET',
        path: '/api/commissions',
        description: 'List all commissions',
        response: {
          success: true,
          data: [{ id: 'string', bookingId: 'string', partnerId: 'string', grossCommission: 'number', netCommission: 'number', status: 'string' }],
        },
      },
    ],
  },

  // KYC Module
  {
    name: 'KYC',
    description: 'Know Your Customer verification',
    endpoints: [
      {
        method: 'GET',
        path: '/api/kyc',
        description: 'List KYC records',
        response: {
          success: true,
          data: [{ id: 'string', customerId: 'string', status: 'string', documents: 'array' }],
        },
      },
    ],
  },

  // Support Tickets Module
  {
    name: 'Support Tickets',
    description: 'Customer support ticket management',
    endpoints: [
      {
        method: 'GET',
        path: '/api/support-tickets',
        description: 'List support tickets',
        response: {
          success: true,
          data: [{ id: 'string', subject: 'string', status: 'string', priority: 'string', customerId: 'string' }],
        },
      },
    ],
  },

  // Warranties Module
  {
    name: 'Warranties',
    description: 'Property warranty management',
    endpoints: [
      {
        method: 'GET',
        path: '/api/warranties',
        description: 'List warranties',
        response: {
          success: true,
          data: [{ id: 'string', propertyId: 'string', type: 'string', startDate: 'datetime', endDate: 'datetime', status: 'string' }],
        },
      },
    ],
  },

  // Cancellations Module
  {
    name: 'Cancellations',
    description: 'Booking cancellation management',
    endpoints: [
      {
        method: 'GET',
        path: '/api/cancellations',
        description: 'List cancellations',
        response: {
          success: true,
          data: [{ id: 'string', bookingId: 'string', reason: 'string', refundAmount: 'number', status: 'string' }],
        },
      },
    ],
  },
];

// Error codes reference
const errorCodes = [
  { code: 'INVALID_MODULE', description: 'The requested module does not exist', httpStatus: 400 },
  { code: 'NOT_FOUND', description: 'The requested resource was not found', httpStatus: 404 },
  { code: 'MISSING_ID', description: 'ID parameter is required for this operation', httpStatus: 400 },
  { code: 'CREATE_ERROR', description: 'Failed to create the record', httpStatus: 500 },
  { code: 'UPDATE_ERROR', description: 'Failed to update the record', httpStatus: 500 },
  { code: 'DELETE_ERROR', description: 'Failed to delete the record', httpStatus: 500 },
  { code: 'SERVER_ERROR', description: 'Internal server error', httpStatus: 500 },
  { code: 'UNAUTHORIZED', description: 'Authentication required', httpStatus: 401 },
  { code: 'FORBIDDEN', description: 'Insufficient permissions', httpStatus: 403 },
  { code: 'VALIDATION_ERROR', description: 'Input validation failed', httpStatus: 400 },
];

export async function GET() {
  return NextResponse.json({
    success: true,
    data: {
      title: 'Real Estate ERP API Documentation',
      version: '1.0.0',
      baseUrl: '/api',
      authentication: {
        type: 'Bearer Token',
        header: 'Authorization: Bearer {accessToken}',
        description: 'Include the access token in the Authorization header for all authenticated requests.',
      },
      modules: apiDocumentation,
      errorCodes,
      responseFormat: {
        success: {
          success: true,
          message: 'Optional success message',
          data: 'Response data',
        },
        error: {
          success: false,
          error: {
            code: 'ERROR_CODE',
            message: 'Human-readable error message',
          },
        },
      },
    },
  });
}
