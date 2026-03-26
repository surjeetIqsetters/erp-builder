/**
 * ============================================
 * SHARED API TYPES
 * ============================================
 * 
 * Common types used across all API endpoints
 */

// ============================================
// API RESPONSE TYPES
// ============================================

/**
 * Standard API response wrapper
 */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: {
    pagination?: PaginationMeta;
    filters?: Record<string, unknown>;
    generatedAt?: string;
  };
}

/**
 * Standard API error response
 */
export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
  request_id?: string;
}

/**
 * Pagination metadata
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/**
 * Paginated response wrapper
 */
export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: PaginationMeta;
}

// ============================================
// AGING REPORT TYPES
// ============================================

export interface AgingReportQuery {
  asOfDate?: string;
  projectId?: string;
  customerId?: string;
  includeDetails?: boolean;
}

export interface AgingCustomer {
  customerId: string;
  customerName: string;
  phone: string;
  email: string;
  totalDue: number;
  oldestDueDate: string;
  paymentCount: number;
}

export interface AgingDetail {
  customerId: string;
  paymentId: string;
  paymentType: string;
  amount: number;
  dueDate: string;
  daysOverdue: number;
  status: 'pending' | 'overdue' | 'partial';
  bookingId: string;
  propertyName: string;
}

export interface AgingBucket {
  count: number;
  amount: number;
  customers?: AgingCustomer[];
}

export interface AgingReport {
  summary: {
    totalOutstanding: number;
    totalCollected: number;
    collectionRate: number;
  };
  buckets: {
    current: AgingBucket;
    days1to30: AgingBucket;
    days31to60: AgingBucket;
    days61to90: AgingBucket;
    days91to120: AgingBucket;
    days120plus: AgingBucket;
  };
  details?: AgingDetail[];
}

export interface CollectionSummaryQuery {
  period: 'daily' | 'weekly' | 'monthly' | 'quarterly';
  dateFrom: string;
  dateTo: string;
  projectId?: string;
}

export interface CollectionSummary {
  period: string;
  totalDue: number;
  totalCollected: number;
  collectionRate: number;
  byPaymentType: {
    paymentType: string;
    due: number;
    collected: number;
  }[];
  trend: {
    date: string;
    due: number;
    collected: number;
  }[];
}

// ============================================
// TICKET COMMENT TYPES
// ============================================

export interface TicketCommentAuthor {
  id: string;
  name: string;
  avatar?: string;
  role: string;
}

export interface TicketComment {
  id: string;
  ticketId: string;
  author: TicketCommentAuthor;
  content: string;
  isInternal: boolean;
  attachments: {
    id: string;
    filename: string;
    url: string;
    size: number;
    mimeType: string;
  }[];
  createdAt: string;
  editedAt?: string;
}

export interface AddCommentRequest {
  content: string;
  isInternal?: boolean;
}

export interface GetCommentsQuery {
  page?: number;
  limit?: number;
  includeInternal?: boolean;
}

// ============================================
// PAYMENT GATEWAY TYPES
// ============================================

export interface PaymentInitiateRequest {
  bookingId: string;
  amount: number;
  currency?: string;
  gateway?: 'razorpay' | 'paytm' | 'phonepe';
  customerEmail: string;
  customerPhone: string;
  customerName?: string;
  metadata?: {
    paymentType?: 'token' | 'registration' | 'installment' | 'final';
    installmentNumber?: number;
  };
}

export interface PaymentInitiateResponse {
  paymentId: string;
  gatewayOrderId: string;
  gatewaySession: {
    id: string;
    checkoutUrl: string;
    expiresAt: string;
    // Gateway-specific config
    key?: string;
    amount?: number;
    currency?: string;
    name?: string;
    description?: string;
    prefill?: {
      name?: string;
      email?: string;
      contact?: string;
    };
    theme?: {
      color?: string;
    };
  };
}

export interface PaymentStatusResponse {
  paymentId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';
  amount: number;
  currency: string;
  gateway: string;
  gatewayRef?: string;
  completedAt?: string;
  failedAt?: string;
  failureReason?: string;
  receiptUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface PaymentReceipt {
  receiptNumber: string;
  date: string;
  payment: {
    transactionId: string;
    gatewayPaymentId?: string;
    amount: number;
    currency: string;
    gateway: string;
    paymentMethod?: string;
  };
  customer?: {
    name: string;
    email?: string;
    phone?: string;
    address?: string;
  };
  booking?: {
    bookingNumber: string;
    property?: {
      projectName?: string;
      unitNumber?: string;
      configuration?: string;
    };
  };
  company: {
    name: string;
    address?: string;
    gstin?: string;
  };
}

// ============================================
// WHATSAPP TYPES
// ============================================

export interface WhatsAppConversation {
  id: string;
  conversationId: string;
  phone: string;
  name?: string;
  status: 'ACTIVE' | 'PENDING' | 'RESOLVED' | 'OPTED_OUT';
  leadId?: string;
  customerId?: string;
  assignedToId?: string;
  lastMessageAt?: string;
  lastMessagePreview?: string;
  unreadCount?: number;
  createdAt: string;
}

export interface WhatsAppMessage {
  id: string;
  messageId: string;
  conversationId: string;
  recipientPhone: string;
  recipientName?: string;
  direction: 'INBOUND' | 'OUTBOUND';
  messageType: 'TEXT' | 'TEMPLATE' | 'IMAGE' | 'DOCUMENT';
  content: string;
  status: 'QUEUED' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED' | 'RECEIVED';
  sentAt?: string;
  deliveredAt?: string;
  readAt?: string;
  receivedAt?: string;
  isAutomated?: boolean;
  templateId?: string;
  createdAt: string;
}

export interface SendMessageRequest {
  to: string;
  type: 'text' | 'template';
  message?: string;
  template?: {
    name: string;
    language?: string;
    params: Record<string, string>;
  };
  leadId?: string;
  customerId?: string;
  bookingId?: string;
}

export interface WhatsAppTemplate {
  id: string;
  templateId: string;
  name: string;
  category: 'MARKETING' | 'UTILITY' | 'TRANSACTIONAL' | 'AUTHENTICATION';
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  language: string;
  body: string;
  variables?: string;
  usageCount: number;
  createdAt: string;
}

export interface WhatsAppAutomation {
  id: string;
  name: string;
  description?: string;
  trigger: string;
  triggerConditions?: string;
  templateId: string;
  delayMinutes: number;
  delayUnit: 'minutes' | 'hours' | 'days';
  isActive: boolean;
  targetAudience?: string;
  template?: WhatsAppTemplate;
  stats?: {
    totalExecutions: number;
    lastExecuted?: string;
  };
  createdAt: string;
}

export interface WhatsAppAnalytics {
  period: string;
  stats: {
    activeConversations: number;
    messagesSent: number;
    messagesReceived: number;
    deliveryRate: number;
    readRate: number;
    responseRate: number;
  };
  dailyActivity: {
    date: string;
    sent: number;
    received: number;
  }[];
  templateUsage: {
    templateId: string;
    templateName: string;
    usageCount: number;
    deliveryRate: number;
  }[];
  conversationStatus: {
    status: string;
    count: number;
  }[];
}

// ============================================
// COMMON QUERY TYPES
// ============================================

export interface ListQuery {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface DateRangeQuery {
  startDate?: string;
  endDate?: string;
}

export interface StatusFilterQuery {
  status?: string;
}

// ============================================
// ERROR CODES
// ============================================

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  CONFLICT: 'CONFLICT',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  GATEWAY_ERROR: 'GATEWAY_ERROR',
  RATE_LIMITED: 'RATE_LIMITED',
} as const;

export type ErrorCode = keyof typeof ERROR_CODES;
