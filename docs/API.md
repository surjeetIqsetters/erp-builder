/**
 * ============================================
 * API DOCUMENTATION
 * ============================================
 * 
 * Complete API reference for Real Estate ERP System
 * 
 * Base URL: /api
 * Authentication: JWT Bearer Token
 * Content-Type: application/json
 */

// ============================================
// AUTHENTICATION ENDPOINTS
// ============================================

/**
 * POST /api/v1/auth/login
 * User login with email and password
 * 
 * Request Body:
 * {
 *   "email": "user@example.com",
 *   "password": "password123"
 * }
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "accessToken": "eyJhbGciOiJIUzI1NiIs...",
 *     "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
 *     "user": {
 *       "id": "USER-001",
 *       "email": "user@example.com",
 *       "name": "John Doe",
 *       "role": { "id": "ROLE-001", "name": "Sales Executive" }
 *     }
 *   }
 * }
 */

/**
 * POST /api/v1/auth/refresh
 * Refresh access token
 * 
 * Request Body:
 * {
 *   "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
 * }
 */

/**
 * POST /api/v1/auth/logout
 * Logout user and invalidate tokens
 */

/**
 * POST /api/v1/auth/select-role
 * Select active role for multi-role users
 * 
 * Request Body:
 * {
 *   "roleId": "ROLE-001"
 * }
 */

// ============================================
// LEADS ENDPOINTS
// ============================================

/**
 * GET /api/leads
 * Get all leads with filtering and pagination
 * 
 * Query Parameters:
 * - page: number (default: 1)
 * - limit: number (default: 20)
 * - status: string | string[]
 * - stage: string | string[]
 * - priority: string | string[]
 * - source: string | string[]
 * - projectId: string | string[]
 * - assignedToId: string
 * - search: string
 * - dateFrom: ISO date string
 * - dateTo: ISO date string
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": [...],
 *   "pagination": {
 *     "page": 1,
 *     "limit": 20,
 *     "total": 100,
 *     "totalPages": 5
 *   }
 * }
 */

/**
 * GET /api/leads/:id
 * Get lead by ID with relations
 */

/**
 * POST /api/leads
 * Create new lead
 * 
 * Request Body:
 * {
 *   "name": "John Doe",
 *   "email": "john@example.com",
 *   "phone": "+919876543210",
 *   "source": "WEBSITE",
 *   "projectId": "PROJ-001",
 *   "propertyType": "APARTMENT",
 *   "budgetMin": 5000000,
 *   "budgetMax": 8000000
 * }
 */

/**
 * PUT /api/leads/:id
 * Update lead
 */

/**
 * PUT /api/leads/:id/status
 * Update lead status
 * 
 * Request Body:
 * {
 *   "status": "CONTACTED",
 *   "stage": "FOLLOW_UP"
 * }
 */

/**
 * POST /api/leads/:id/assign
 * Assign lead to user
 * 
 * Request Body:
 * {
 *   "assignedToId": "USER-002"
 * }
 */

/**
 * POST /api/leads/:id/convert
 * Convert lead to customer
 * 
 * Request Body:
 * {
 *   "customerId": "CUST-001"
 * }
 */

/**
 * POST /api/leads/:id/activities
 * Add activity to lead
 * 
 * Request Body:
 * {
 *   "type": "CALL",
 *   "description": "Discussed property options",
 *   "outcome": "POSITIVE",
 *   "nextAction": "Schedule site visit"
 * }
 */

/**
 * GET /api/leads/:id/activities
 * Get lead activities
 */

/**
 * GET /api/leads/statistics
 * Get lead statistics
 */

/**
 * POST /api/leads/bulk-assign
 * Bulk assign leads
 * 
 * Request Body:
 * {
 *   "leadIds": ["LEAD-001", "LEAD-002"],
 *   "assignedToId": "USER-003"
 * }
 */

// ============================================
// CUSTOMERS ENDPOINTS
// ============================================

/**
 * GET /api/customers
 * Get all customers with filtering
 * 
 * Query Parameters:
 * - page, limit, status, projectId, search, kycStatus
 */

/**
 * GET /api/customers/:id
 * Get customer with relations (bookings, KYC, co-applicants)
 */

/**
 * POST /api/customers
 * Create new customer
 * 
 * Request Body:
 * {
 *   "name": "Jane Doe",
 *   "email": "jane@example.com",
 *   "phone": "+919876543211",
 *   "panNumber": "ABCDE1234F",
 *   "aadhaarNumber": "123456789012",
 *   "address": "123 Main St, Mumbai",
 *   "leadId": "LEAD-001" // Optional - for conversion
 * }
 */

/**
 * PUT /api/customers/:id
 * Update customer
 */

/**
 * POST /api/customers/:id/kyc
 * Add KYC document
 * 
 * Request Body:
 * {
 *   "type": "PAN_CARD",
 *   "documentNumber": "ABCDE1234F",
 *   "documentName": "PAN Card",
 *   "documentUrl": "https://..."
 * }
 */

/**
 * PUT /api/customers/:id/kyc/:documentId/verify
 * Verify KYC document
 */

/**
 * POST /api/customers/:id/co-applicants
 * Add co-applicant
 * 
 * Request Body:
 * {
 *   "name": "John Doe",
 *   "phone": "+919876543212",
 *   "relationship": "Spouse",
 *   "panNumber": "FGHIJ5678K"
 * }
 */

/**
 * POST /api/customers/:id/nominees
 * Add nominee
 */

// ============================================
// PROPERTIES ENDPOINTS
// ============================================

/**
 * GET /api/properties
 * Get all properties with filtering
 * 
 * Query Parameters:
 * - status: AVAILABLE | BLOCKED | BOOKED | SOLD
 * - propertyType: APARTMENT | VILLA | PLOT | COMMERCIAL
 * - projectId, towerId, configuration
 * - minPrice, maxPrice
 * - minArea, maxArea
 * - facing, floor
 */

/**
 * GET /api/properties/:id
 * Get property details
 */

/**
 * GET /api/properties/available
 * Get available properties
 */

/**
 * POST /api/properties
 * Create new property
 */

/**
 * PUT /api/properties/:id
 * Update property
 */

/**
 * POST /api/properties/:id/block
 * Block property
 * 
 * Request Body:
 * {
 *   "blockedFor": "CUST-001",
 *   "blockedBy": "USER-001",
 *   "reason": "Awaiting payment",
 *   "validUntil": "2024-03-01T00:00:00Z"
 * }
 */

/**
 * POST /api/properties/:id/release
 * Release blocked property
 */

/**
 * POST /api/properties/:id/book
 * Mark property as booked
 */

/**
 * GET /api/properties/:id/price
 * Get price calculation
 * 
 * Query Parameters:
 * - schemeId: string
 */

// ============================================
// BOOKINGS ENDPOINTS
// ============================================

/**
 * GET /api/bookings
 * Get all bookings
 */

/**
 * GET /api/bookings/:id
 * Get booking details
 */

/**
 * POST /api/bookings
 * Create new booking
 * 
 * Request Body:
 * {
 *   "customerId": "CUST-001",
 *   "propertyId": "PROP-001",
 *   "salesPersonId": "USER-001",
 *   "channelPartnerId": "CP-001",
 *   "paymentPlan": "CLP",
 *   "bookingAmount": 500000,
 *   "agreementValue": 5500000
 * }
 */

/**
 * PUT /api/bookings/:id
 * Update booking
 */

/**
 * POST /api/bookings/:id/cancel
 * Cancel booking
 * 
 * Request Body:
 * {
 *   "reason": "Customer request",
 *   "refundAmount": 490000
 * }
 */

/**
 * GET /api/bookings/:id/payment-schedule
 * Get payment schedule
 */

/**
 * POST /api/bookings/:id/generate-agreement
 * Generate sale agreement
 */

// ============================================
// PAYMENTS ENDPOINTS
// ============================================

/**
 * GET /api/payments
 * Get all payments
 */

/**
 * POST /api/payments
 * Record payment
 * 
 * Request Body:
 * {
 *   "bookingId": "BOOK-001",
 *   "amount": 500000,
 *   "paymentMode": "NEFT",
 *   "transactionReference": "TXN123456",
 *   "bankName": "HDFC Bank"
 * }
 */

/**
 * PUT /api/payments/:id/approve
 * Approve payment
 */

/**
 * GET /api/payments/overdue
 * Get overdue payments
 */

/**
 * POST /api/payments/demand-letter
 * Generate demand letter
 * 
 * Request Body:
 * {
 *   "bookingId": "BOOK-001",
 *   "milestone": "Foundation Complete"
 * }
 */

// ============================================
// COMMISSIONS ENDPOINTS
// ============================================

/**
 * GET /api/commissions
 * Get all commissions
 */

/**
 * POST /api/commissions/calculate
 * Calculate commission for booking
 * 
 * Request Body:
 * {
 *   "bookingId": "BOOK-001"
 * }
 */

/**
 * POST /api/commissions
 * Create commission
 */

/**
 * PUT /api/commissions/:id/approve
 * Approve commission
 */

/**
 * PUT /api/commissions/:id/process
 * Process payout
 * 
 * Request Body:
 * {
 *   "transactionRef": "TXN789012"
 * }
 */

/**
 * POST /api/commissions/clawback
 * Apply clawback
 * 
 * Request Body:
 * {
 *   "bookingId": "BOOK-001",
 *   "reason": "Cancellation",
 *   "percentage": 100
 * }
 */

// ============================================
// REPORTS ENDPOINTS
// ============================================

/**
 * GET /api/reports/sales
 * Get sales report
 * 
 * Query Parameters:
 * - projectId, startDate, endDate
 */

/**
 * GET /api/reports/revenue
 * Get revenue report
 */

/**
 * GET /api/reports/inventory
 * Get inventory report
 */

/**
 * GET /api/reports/team
 * Get team performance report
 */

/**
 * GET /api/reports/channel-partners
 * Get channel partner report
 */

/**
 * GET /api/reports/dashboard
 * Get dashboard statistics
 */

// ============================================
// WORKFLOWS ENDPOINTS
// ============================================

/**
 * GET /api/workflows
 * Get all workflows
 */

/**
 * POST /api/workflows
 * Create workflow
 * 
 * Request Body:
 * {
 *   "name": "Lead Follow-up Reminder",
 *   "code": "LEAD_FOLLOWUP_REMINDER",
 *   "module": "leads",
 *   "trigger": {
 *     "type": "SCHEDULE",
 *     "schedule": { "frequency": "DAILY", "time": "09:00" }
 *   },
 *   "actions": [
 *     { "type": "NOTIFY_USER", "config": { "template": "FOLLOW_UP_DUE" } }
 *   ]
 * }
 */

/**
 * PUT /api/workflows/:id
 * Update workflow
 */

/**
 * POST /api/workflows/:id/activate
 * Activate workflow
 */

/**
 * POST /api/workflows/execute
 * Execute workflow manually
 */

// ============================================
// NOTIFICATIONS ENDPOINTS
// ============================================

/**
 * GET /api/notifications
 * Get user notifications
 * 
 * Query Parameters:
 * - userId, page, limit, unreadOnly
 */

/**
 * POST /api/notifications
 * Send notification
 * 
 * Request Body:
 * {
 *   "userId": "USER-001",
 *   "channels": ["EMAIL", "SMS"],
 *   "templateId": "BOOKING_CONFIRMATION",
 *   "data": { "customerName": "John Doe" }
 * }
 */

/**
 * PUT /api/notifications/:id/read
 * Mark notification as read
 */

// ============================================
// HANDOVER ENDPOINTS
// ============================================

/**
 * GET /api/handovers
 * Get all handovers
 */

/**
 * POST /api/handovers
 * Create handover
 */

/**
 * GET /api/handovers/:id/checklist
 * Get inspection checklist
 */

/**
 * PUT /api/handovers/:id/checklist/:itemId
 * Update inspection item
 */

/**
 * POST /api/handovers/:id/keys
 * Record key handover
 */

/**
 * POST /api/handovers/:id/complete
 * Complete handover
 */

// ============================================
// ERROR RESPONSES
// ============================================

/**
 * Standard Error Response:
 * {
 *   "success": false,
 *   "error": {
 *     "code": "VALIDATION_ERROR",
 *     "message": "Validation failed",
 *     "details": { ... }
 *   }
 * }
 * 
 * Error Codes:
 * - VALIDATION_ERROR (400)
 * - UNAUTHORIZED (401)
 * - FORBIDDEN (403)
 * - NOT_FOUND (404)
 * - CONFLICT (409)
 * - BUSINESS_RULE_VIOLATION (422)
 * - INTERNAL_ERROR (500)
 */

export {};
