/**
 * ============================================
 * ERP API HOOKS
 * ============================================
 * 
 * Custom hooks for fetching data from ERP APIs
 * Replaces mock data with real API calls
 */

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

// ============================================
// API CLIENT
// ============================================

const API_BASE = '/api';

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
}

async function apiClient(endpoint: string, options: ApiOptions = {}): Promise {
  const { method = 'GET', body, params } = options;

  let url = `${API_BASE}${endpoint}`;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }

  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'An error occurred' }));
    throw new Error(error.message || `API error: ${response.status}`);
  }

  return response.json();
}

// ============================================
// GENERIC DATA FETCHING HOOK
// ============================================

interface UseDataFetchOptions<T> {
  endpoint: string;
  params?: Record<string, string | number | boolean | undefined>;
  enabled?: boolean;
  initialData?: T;
}

interface UseDataFetchResult<T> {
  data: T | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useDataFetch<T>({
  endpoint,
  params,
  enabled = true,
  initialData,
}: UseDataFetchOptions<T>): UseDataFetchResult<T> {
  const [data, setData] = useState<T | undefined>(initialData);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState<Error | null>(null);
  const [refetchIndex, setRefetchIndex] = useState(0);

  const refetch = useCallback(() => {
    setRefetchIndex((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchData() {
      setIsLoading(true);
      setError(null);

      try {
        const result = await apiClient<{ success: boolean; data: T }>(endpoint, { params });
        if (!cancelled) {
          setData(result.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error('Unknown error'));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [endpoint, JSON.stringify(params), enabled, refetchIndex]);

  return { data, isLoading, error, refetch };
}

// ============================================
// MUTATION HOOK
// ============================================

interface UseMutationOptions<TData, TVariables> {
  endpoint: string | ((variables: TVariables) => string);
  method?: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  onSuccess?: (data: TData) => void;
  onError?: (error: Error) => void;
}

interface UseMutationResult<TData, TVariables> {
  mutate: (variables: TVariables) => Promise<TData | undefined>;
  isLoading: boolean;
  error: Error | null;
  data: TData | undefined;
}

export function useMutation<TData = unknown, TVariables = unknown>({
  endpoint,
  method = 'POST',
  onSuccess,
  onError,
}: UseMutationOptions<TData, TVariables>): UseMutationResult<TData, TVariables> {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [data, setData] = useState<TData | undefined>(undefined);

  // Use refs for callbacks to prevent `mutate` from being recreated
  // and to ensure the latest callbacks are always used without extra dependencies.
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  }, [onSuccess, onError]);

  const mutate = useCallback(
    async (variables: TVariables): Promise<TData | undefined> => {
      setIsLoading(true);
      setError(null);

      try {
        const url = typeof endpoint === 'function' ? endpoint(variables) : endpoint;
        const result = await apiClient<{ success: boolean; data: TData }>(url, {
          method,
          body: variables,
        });

        setData(result.data);
        onSuccessRef.current?.(result.data);
        return result.data;
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown error');
        setError(error);
        onErrorRef.current?.(error);
        return undefined;
      } finally {
        setIsLoading(false);
      }
    },
    [endpoint, method] // Dependencies stabilized
  );

  return { mutate, isLoading, error, data };
}

// ============================================
// CUSTOMER MODULE HOOKS
// ============================================

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: string;
  createdAt: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  address?: string;
  city?: string;
  state?: string;
  panNumber?: string;
  aadhaarNumber?: string;
}

export interface Document {
  id: string;
  name: string;
  type: string;
  status: string;
  url?: string;
  createdAt: string;
}

export interface Booking {
  id: string;
  bookingNumber: string;
  status: string;
  propertyId: string;
  customerId: string;
  totalAmount: number;
  paidAmount: number;
  createdAt: string;
  property?: {
    unitNumber: string;
    configuration: string;
    project: { name: string };
  };
}

export function useCustomers(params?: { page?: number; limit?: number; search?: string }) {
  return useDataFetch<{ customers: Customer[]; pagination: unknown }>({
    endpoint: '/customers',
    params,
  });
}

export function useCustomer(id: string) {
  return useDataFetch<CustomerProfile>({
    endpoint: `/customers/${id}`,
    enabled: !!id,
  });
}

export function useCustomerPayments(customerId: string) {
  return useDataFetch<Payment[]>({
    endpoint: `/customers/${customerId}/payments`,
    enabled: !!customerId,
  });
}

export function useCustomerDocuments(customerId: string) {
  return useDataFetch<Document[]>({
    endpoint: `/customers/${customerId}/documents`,
    enabled: !!customerId,
  });
}

export function useCustomerBookings(customerId: string) {
  return useDataFetch<Booking[]>({
    endpoint: `/customers/${customerId}/bookings`,
    enabled: !!customerId,
  });
}

// ============================================
// PAYMENT MODULE HOOKS
// ============================================

export interface Payment {
  id: string;
  paymentNumber: string;
  bookingId: string;
  customerId: string;
  amount: number;
  dueAmount: number;
  paidAmount: number;
  status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';
  paymentType: string;
  dueDate: string;
  paidDate?: string;
  paymentMethod?: string;
  createdAt: string;
}

export function usePayments(params?: {
  page?: number;
  limit?: number;
  status?: string;
  bookingId?: string;
}) {
  return useDataFetch<{ payments: Payment[]; stats: unknown; pagination: unknown }>({
    endpoint: '/payments',
    params,
  });
}

export function usePayment(id: string) {
  return useDataFetch<Payment>({
    endpoint: `/payments/${id}`,
    enabled: !!id,
  });
}

export function useCreatePayment() {
  return useMutation<Payment, Partial<Payment>>({
    endpoint: '/payments',
    method: 'POST',
  });
}

// ============================================
// VENDOR MODULE HOOKS
// ============================================

export interface VendorProfile {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  category: string;
  status: string;
  gstin?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  vendorId: string;
  amount: number;
  status: 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE';
  dueDate: string;
  createdAt: string;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  vendorId: string;
  status: 'DRAFT' | 'APPROVED' | 'DELIVERED' | 'CANCELLED';
  totalAmount: number;
  items: unknown[];
  createdAt: string;
}

export function useVendorProfile() {
  return useDataFetch<VendorProfile>({
    endpoint: '/vendor/profile',
  });
}

export function useVendorInvoices(params?: { page?: number; limit?: number; status?: string }) {
  return useDataFetch<{ invoices: Invoice[]; pagination: unknown }>({
    endpoint: '/vendor/invoices',
    params,
  });
}

export function useVendorPurchaseOrders(params?: { page?: number; limit?: number; status?: string }) {
  return useDataFetch<{ orders: PurchaseOrder[]; pagination: unknown }>({
    endpoint: '/vendor/purchase-orders',
    params,
  });
}

// ============================================
// SUPPORT TICKET HOOKS
// ============================================

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  category: string;
  customerId?: string;
  customer?: { name: string; phone: string; email: string };
  assignedTo?: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
}

export interface TicketComment {
  id: string;
  ticketId: string;
  content: string;
  isInternal: boolean;
  author: { id: string; name: string; role: string };
  createdAt: string;
}

export function useSupportTickets(params?: {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  category?: string;
}) {
  return useDataFetch<{ tickets: SupportTicket[]; pagination: unknown }>({
    endpoint: '/support-tickets',
    params,
  });
}

export function useSupportTicket(id: string) {
  return useDataFetch<SupportTicket>({
    endpoint: `/support-tickets/${id}`,
    enabled: !!id,
  });
}

export function useTicketComments(ticketId: string, params?: { page?: number; limit?: number }) {
  return useDataFetch<{ comments: TicketComment[]; pagination: unknown }>({
    endpoint: `/support-tickets/${ticketId}/comments`,
    params,
    enabled: !!ticketId,
  });
}

export function useCreateTicketComment(ticketId: string) {
  return useMutation<TicketComment, { content: string; isInternal?: boolean }>({
    endpoint: `/support-tickets/${ticketId}/comments`,
    method: 'POST',
  });
}

export function useCreateSupportTicket() {
  return useMutation<SupportTicket, Partial<SupportTicket>>({
    endpoint: '/support-tickets',
    method: 'POST',
  });
}

export function useUpdateSupportTicket(id: string) {
  return useMutation<SupportTicket, Partial<SupportTicket>>({
    endpoint: `/support-tickets/${id}`,
    method: 'PUT',
  });
}

// ============================================
// ANALYTICS HOOKS
// ============================================

export interface DashboardStats {
  leads: { total: number; new: number; hot: number; today: number };
  bookings: { total: number; thisMonth: number; value: number; avgValue: number };
  revenue: { collected: number; pending: number; overdue: number };
  inventory: { total: number; available: number; booked: number; sold: number };
  activities: { today: number; pending: number; overdue: number };
  alerts: Array<{ type: string; message: string; count: number; severity: string }>;
}

export interface SalesReport {
  totalLeads: number;
  bookings: number;
  conversions: number;
  leadToBooking: number;
  totalBookingValue: number;
  bySource: Array<{ source: string; leads: number; bookings: number; conversionRate: number }>;
  funnel: Array<{ stage: string; count: number; percentage: number }>;
}

export interface RevenueReport {
  totalRevenue: number;
  realizedRevenue: number;
  pendingRevenue: number;
  collectionRate: number;
  byProject: Array<{ projectName: string; bookingValue: number; collected: number }>;
}

export function useDashboardStats(projectId?: string) {
  return useDataFetch<DashboardStats>({
    endpoint: '/dashboard',
    params: { projectId },
  });
}

export function useSalesReport(params?: { startDate?: string; endDate?: string; projectId?: string }) {
  return useDataFetch<SalesReport>({
    endpoint: '/reports/sales',
    params,
  });
}

export function useRevenueReport(params?: { startDate?: string; endDate?: string; projectId?: string }) {
  return useDataFetch<RevenueReport>({
    endpoint: '/reports/revenue',
    params,
  });
}

export function useAgingReport(params?: {
  asOfDate?: string;
  projectId?: string;
  customerId?: string;
  includeDetails?: boolean;
}) {
  return useDataFetch<{
    summary: { totalOutstanding: number; totalCollected: number; collectionRate: number };
    buckets: Record<string, { count: number; amount: number }>;
  }>({
    endpoint: '/finance/overdue',
    params,
  });
}

// ============================================
// NOTIFICATION HOOKS
// ============================================

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
  actionUrl?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  action?: string;
}

export function useNotifications(params?: { page?: number; limit?: number; unreadOnly?: boolean }) {
  return useDataFetch<{ notifications: Notification[]; pagination: unknown }>({
    endpoint: '/notifications',
    params,
  });
}

export function useMarkNotificationRead() {
  return useMutation<Notification, { id: string }>({
    endpoint: (vars) => `/notifications/${vars.id}/read`,
    method: 'PATCH',
  });
}

// ============================================
// FINANCE MODULE HOOKS
// ============================================

export interface FinanceStats {
  totalCollected: number;
  totalPending: number;
  totalOverdue: number;
  collectionRate: number;
  pendingCount: number;
  overdueCount: number;
}

export interface OverdueAccount {
  id: string;
  customerId: string;
  customerName: string;
  phone: string;
  email: string;
  amount: number;
  dueDate: string;
  daysOverdue: number;
  paymentType: string;
  bookingId: string;
}

export function useFinanceStats(projectId?: string) {
  return useDataFetch<FinanceStats>({
    endpoint: '/finance/stats',
    params: { projectId },
  });
}

export function useOverdueAccounts(params?: { page?: number; limit?: number; projectId?: string }) {
  return useDataFetch<{ accounts: OverdueAccount[]; pagination: unknown }>({
    endpoint: '/finance/overdue',
    params,
  });
}

export function useCollectionSummary(params?: { period?: string; projectId?: string }) {
  return useDataFetch<{ summary: unknown; trend: unknown[] }>({
    endpoint: '/finance/stats',
    params,
  });
}

// ============================================
// LEGAL MODULE HOOKS
// ============================================

export interface Agreement {
  id: string;
  agreementNumber: string;
  customerId: string;
  customerName: string;
  propertyId: string;
  status: 'DRAFT' | 'PENDING' | 'SIGNED' | 'EXECUTED';
  type: string;
  createdAt: string;
  signedAt?: string;
}

export interface KYCTask {
  id: string;
  customerId: string;
  customerName: string;
  documentType: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  submittedAt?: string;
  verifiedAt?: string;
}

export function useAgreements(params?: { page?: number; limit?: number; status?: string }) {
  return useDataFetch<{ agreements: Agreement[]; pagination: unknown }>({
    endpoint: '/agreements',
    params,
  });
}

export function useKYCTasks(params?: { page?: number; limit?: number; status?: string }) {
  return useDataFetch<{ tasks: KYCTask[]; pagination: unknown }>({
    endpoint: '/kyc',
    params,
  });
}

// ============================================
// COMPLIANCE MODULE HOOKS
// ============================================

export interface ComplianceItem {
  id: string;
  type: string;
  title: string;
  description: string;
  status: 'COMPLIANT' | 'DUE_SOON' | 'OVERDUE' | 'PENDING_APPROVAL';
  dueDate: string;
  completedDate?: string;
  projectId?: string;
  projectName?: string;
  assignedTo: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export function useCompliance(params?: { page?: number; limit?: number; type?: string; status?: string }) {
  return useDataFetch<{
    items: ComplianceItem[];
    pagination: unknown;
    summary: { total: number; compliant: number; dueSoon: number; overdue: number; pending: number };
  }>({
    endpoint: '/compliance',
    params,
  });
}

// ============================================
// DIGITAL SIGNATURE MODULE HOOKS
// ============================================

export interface SignatureRequest {
  id: string;
  requestNumber: string;
  documentType: string;
  documentName: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'EXPIRED' | 'FAILED';
  createdAt: string;
  expiresAt: string;
  priority: string;
  customerName?: string;
  signers: SignatureSigner[];
}

export interface SignatureSigner {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'PENDING' | 'SIGNED' | 'DECLINED' | 'EXPIRED';
  signedAt?: string;
}

export function useSignatures(params?: { page?: number; limit?: number; status?: string; documentType?: string }) {
  return useDataFetch<{
    data: SignatureRequest[];
    total: number;
    stats: { total: number; pending: number; inProgress: number; completed: number; expired: number; failed: number };
    pagination: unknown;
  }>({
    endpoint: '/signatures',
    params,
  });
}

export function useSignature(id: string) {
  return useDataFetch<SignatureRequest>({
    endpoint: `/signatures/${id}`,
    enabled: !!id,
  });
}

export function useCreateSignature() {
  return useMutation<SignatureRequest, Partial<SignatureRequest>>({
    endpoint: '/signatures',
    method: 'POST',
  });
}

// ============================================
// CONSTRUCTION MODULE HOOKS
// ============================================

export interface ConstructionProject {
  id: string;
  name: string;
  status: string;
  progress: number;
  startDate: string;
  expectedCompletion: string;
  totalUnits: number;
  soldUnits: number;
}

export interface ConstructionMaterial {
  id: string;
  name: string;
  category: string;
  currentStock: number;
  reorderLevel: number;
  unit: string;
  unitCost: number;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
}

export interface ConstructionMilestone {
  id: string;
  projectId: string;
  name: string;
  status: string;
  dueDate: string;
  completedDate?: string;
  progress: number;
}

export function useConstructionProjects() {
  return useDataFetch<{ projects: ConstructionProject[] }>({
    endpoint: '/construction/projects',
  });
}

export function useConstructionMaterials(projectId: string) {
  return useDataFetch<{ materials: ConstructionMaterial[]; alerts: unknown[] }>({
    endpoint: `/construction/projects/${projectId}/materials`,
    enabled: !!projectId,
  });
}

export function useConstructionMilestones(projectId: string) {
  return useDataFetch<{ milestones: ConstructionMilestone[] }>({
    endpoint: `/construction/projects/${projectId}/milestones`,
    enabled: !!projectId,
  });
}

// ============================================
// LEAD MODULE HOOKS
// ============================================

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  source: string;
  status: string;
  priority: string;
  projectId?: string;
  assignedTo?: { id: string; name: string };
  createdAt: string;
  lastFollowUp?: string;
}

export function useLeads(params?: {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  projectId?: string;
  assignedTo?: string;
}) {
  return useDataFetch<{ leads: Lead[]; pagination: unknown }>({
    endpoint: '/leads',
    params,
  });
}

export function useLead(id: string) {
  return useDataFetch<Lead>({
    endpoint: `/leads/${id}`,
    enabled: !!id,
  });
}

export function useCreateLead() {
  return useMutation<Lead, Partial<Lead>>({
    endpoint: '/leads',
    method: 'POST',
  });
}

export function useUpdateLead(id: string) {
  return useMutation<Lead, Partial<Lead>>({
    endpoint: `/leads/${id}`,
    method: 'PUT',
  });
}

// ============================================
// BOOKING MODULE HOOKS
// ============================================

export interface BookingDetail {
  id: string;
  bookingNumber: string;
  status: string;
  property: {
    unitNumber: string;
    configuration: string;
    superArea: number;
    project: { name: string };
  };
  customer: {
    name: string;
    phone: string;
    email: string;
  };
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  agreementValue: number;
  createdAt: string;
}

export function useBookings(params?: {
  page?: number;
  limit?: number;
  status?: string;
  projectId?: string;
}) {
  return useDataFetch<{ bookings: BookingDetail[]; pagination: unknown }>({
    endpoint: '/bookings',
    params,
  });
}

export function useBooking(id: string) {
  return useDataFetch<BookingDetail>({
    endpoint: `/bookings/${id}`,
    enabled: !!id,
  });
}

// ============================================
// WEBSOCKET HOOK FOR REAL-TIME UPDATES
// ============================================

interface WebSocketMessage {
  type: string;
  payload: unknown;
  timestamp: string;
}

interface UseWebSocketOptions {
  onMessage?: (message: WebSocketMessage) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  reconnect?: boolean;
  reconnectInterval?: number;
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const {
    onMessage,
    onConnect,
    onDisconnect,
    reconnect = true,
    reconnectInterval = 3000,
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // FIX: Track intentional disconnection to prevent reconnect loops
  const intentionalCloseRef = useRef(false);

  const connect = useCallback(() => {
    if (typeof window === 'undefined') return;
    
    // Clear any pending reconnect attempts
    if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
    }
    
    intentionalCloseRef.current = false;

    const wsUrl = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`;
    
    try {
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        setIsConnected(true);
        onConnect?.();
      };

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          setLastMessage(message);
          onMessage?.(message);
        } catch (e) {
          console.error('Failed to parse WebSocket message:', e);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        onDisconnect?.();
        
        // FIX: Only attempt reconnect if enabled AND we didn't close intentionally
        if (reconnect && !intentionalCloseRef.current) {
          reconnectTimeoutRef.current = setTimeout(connect, reconnectInterval);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      wsRef.current = ws;
    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
    }
  }, [onMessage, onConnect, onDisconnect, reconnect, reconnectInterval]);

  const disconnect = useCallback(() => {
    // FIX: Flag this as an intentional close
    intentionalCloseRef.current = true;
    
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    wsRef.current?.close();
    wsRef.current = null;
  }, []);

  const send = useCallback((data: unknown) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data));
    }
  }, []);

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return { isConnected, lastMessage, send, disconnect };
}

// ============================================
// COMPREHENSIVE DASHBOARD HOOK
// ============================================

export interface DashboardData {
  stats: {
    leads: { total: number; new: number; hot: number };
    bookings: { total: number; thisMonth: number; value: number };
    revenue: { collected: number; pending: number; overdue: number };
    inventory: { available: number; booked: number; sold: number };
  };
  recentActivity: Array<{
    id: string;
    type: string;
    description: string;
    timestamp: string;
  }>;
  alerts: Array<{
    type: string;
    message: string;
    severity: 'low' | 'medium' | 'high';
  }>;
}

export function useDashboard(projectId?: string) {
  return useDataFetch<DashboardData>({
    endpoint: '/dashboard',
    params: { projectId },
  });
}

// ============================================
// PROJECT LIST HOOK
// ============================================

export interface Project {
  id: string;
  name: string;
  code: string;
  status: string;
  city: string;
  totalUnits: number;
  totalFloors: number;
}

export function useProjects() {
  return useDataFetch<{ projects: Project[] }>({
    endpoint: '/projects',
  });
}

// ============================================
// USERS MODULE HOOKS
// ============================================

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  isActive: boolean;
  department?: string;
  joiningDate?: string;
  lastLoginAt?: string;
}

export function useUsers(params?: {
  page?: number;
  limit?: number;
  role?: string;
  status?: string;
  department?: string;
}) {
  return useDataFetch<{
    users: User[];
    pagination: unknown;
  }>({
    endpoint: '/users',
    params,
  });
}

export function useUser(id: string) {
  return useDataFetch<User>({
    endpoint: `/users/${id}`,
    enabled: !!id,
  });
}

// ============================================
// SUPER ADMIN HOOKS
// ============================================

export interface BillingInvoice {
  id: string;
  invoiceNumber: string;
  tenantName: string;
  amount: number;
  status: 'PAID' | 'PENDING' | 'OVERDUE' | 'CANCELLED';
  dueDate: string;
  paidAt?: string;
  items: Array<{ description: string; amount: number }>;
}

export interface AdminPayment {
  id: string;
  invoiceId: string;
  tenantName: string;
  amount: number;
  method: 'CARD' | 'UPI' | 'BANK_TRANSFER' | 'CASH';
  status: 'SUCCESS' | 'PENDING' | 'FAILED' | 'REFUNDED';
  transactionId: string;
  createdAt: string;
}

export interface BillingStats {
  totalRevenue: number;
  monthlyRevenue: number;
  invoicesPaid: number;
  invoicesPending: number;
  invoicesOverdue: number;
}

export function useBillingInvoices(params?: { page?: number; limit?: number; status?: string }) {
  return useDataFetch<{
    invoices: BillingInvoice[];
    stats: BillingStats;
    pagination: unknown;
  }>({
    endpoint: '/admin/billing/invoices',
    params,
  });
}

export function useBillingPayments(params?: { page?: number; limit?: number; status?: string }) {
  return useDataFetch<{
    payments: AdminPayment[];
    pagination: unknown;
  }>({
    endpoint: '/admin/billing/payments',
    params,
  });
}

export function useSubscriptions(params?: { page?: number; limit?: number; status?: string }) {
  return useDataFetch<{
    subscriptions: Array<{
      id: string;
      tenantName: string;
      plan: string;
      status: 'ACTIVE' | 'CANCELLED' | 'PAST_DUE';
      startDate: string;
      endDate?: string;
      amount: number;
    }>;
    pagination: unknown;
  }>({
    endpoint: '/admin/subscriptions',
    params,
  });
}

export function useUsageStats(params?: { period?: string }) {
  return useDataFetch<{
    stats: {
      totalUsers: number;
      activeUsers: number;
      apiCalls: number;
      storageUsed: number;
      bandwidthUsed: number;
    };
    usage: Array<{ date: string; users: number; apiCalls: number }>;
  }>({
    endpoint: '/admin/usage',
    params,
  });
}

// ============================================
// PLATFORM / SUPER ADMIN MODULE HOOKS
// ============================================

export interface PlatformStats {
  totalTenants: number;
  activeTenants: number;
  totalRevenue: number;
  monthlyRevenue: number;
  totalUsers: number;
  activeUsers: number;
  storageUsed: number;
  apiCalls: number;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: 'TRIAL' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
  plan: string;
  createdAt: string;
  usersCount: number;
  storageUsed: number;
}

export function usePlatformStats() {
  return useDataFetch<PlatformStats>({
    endpoint: '/platform/stats',
  });
}

export function usePlatformTenants(params?: { page?: number; limit?: number; status?: string }) {
  return useDataFetch<{ tenants: Tenant[]; pagination: unknown }>({
    endpoint: '/platform/tenants',
    params,
  });
}

export function usePlatformAnalytics(params?: { period?: string }) {
  return useDataFetch<{
    revenue: { month: string; amount: number }[];
    tenants: { status: string; count: number }[];
    usage: { metric: string; value: number }[];
  }>({
    endpoint: '/platform/analytics',
    params,
  });
}

// ============================================
// INVENTORY MODULE HOOKS
// ============================================

export interface PropertyUnit {
  id: string;
  unitNumber: string;
  projectName: string;
  projectId: string;
  tower: string;
  floor: number;
  type: string;
  bedrooms: number;
  bathrooms: number;
  superBuiltUpArea: number;
  carpetArea: number;
  facing: string;
  status: 'AVAILABLE' | 'BOOKED' | 'SOLD' | 'BLOCKED';
  price: number;
  pricePerSqft: number;
  amenities: string[];
  possessionDate: string;
}

export function useInventory(params?: { 
  projectId?: string; 
  status?: string; 
  type?: string;
  page?: number; 
  limit?: number 
}) {
  return useDataFetch<{
    properties: PropertyUnit[];
    stats: {
      totalUnits: number;
      available: number;
      booked: number;
      sold: number;
      blocked: number;
      avgPrice: number;
      totalValue: number;
    };
    pagination: unknown;
  }>({
    endpoint: '/inventory',
    params,
  });
}

export function useCreateProperty() {
  return useMutation<PropertyUnit, Partial<PropertyUnit>>({
    endpoint: '/inventory',
    method: 'POST',
  });
}

// ============================================
// TASKS MODULE HOOKS
// ============================================

export interface Task {
  id: string;
  title: string;
  description: string;
  type: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  assignedTo: string;
  assignedToId: string;
  dueDate: string;
  relatedTo: string;
  relatedId: string;
  relatedName: string;
  createdAt: string;
  completedAt?: string;
}

export function useTasks(params?: { 
  status?: string; 
  priority?: string;
  assignedTo?: string;
  page?: number; 
  limit?: number 
}) {
  return useDataFetch<{
    tasks: Task[];
    stats: {
      total: number;
      pending: number;
      inProgress: number;
      completed: number;
      highPriority: number;
      overdue: number;
    };
    pagination: unknown;
  }>({
    endpoint: '/tasks',
    params,
  });
}

export function useCreateTask() {
  return useMutation<Task, Partial<Task>>({
    endpoint: '/tasks',
    method: 'POST',
  });
}

export function useUpdateTask(id: string) {
  return useMutation<Task, Partial<Task>>({
    endpoint: `/tasks/${id}`,
    method: 'PUT',
  });
}

// ============================================
// WARRANTIES MODULE HOOKS
// ============================================

export interface Warranty {
  id: string;
  unit: string;
  customer: string;
  project: string;
  handoverDate: string;
  warrantyType: 'STRUCTURAL' | 'COMPREHENSIVE' | 'ELECTRICAL' | 'PLUMBING';
  expiryDate: string;
  status: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED';
  claims: number;
}

export function useWarranties(params?: { 
  status?: string; 
  page?: number; 
  limit?: number 
}) {
  return useDataFetch<{
    warranties: Warranty[];
    pagination: unknown;
  }>({
    endpoint: '/warranties',
    params,
  });
}

// ============================================
// CANCELLATIONS MODULE HOOKS
// ============================================

export interface Cancellation {
  id: string;
  bookingId: string;
  bookingNumber: string;
  customerName: string;
  projectName: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
  refundAmount: number;
  refundStatus: 'PENDING' | 'PROCESSED';
  requestedAt: string;
  processedAt?: string;
}

export function useCancellations(params?: { 
  status?: string; 
  page?: number; 
  limit?: number 
}) {
  return useDataFetch<{
    cancellations: Cancellation[];
    stats: {
      total: number;
      pending: number;
      approved: number;
      completed: number;
      totalRefund: number;
    };
    pagination: unknown;
  }>({
    endpoint: '/cancellations',
    params,
  });
}

// ============================================
// HANDOVER MODULE HOOKS
// ============================================

export interface Handover {
  id: string;
  bookingId: string;
  customerId: string;
  propertyId: string;
  scheduledDate: string;
  status: 'SCHEDULED' | 'INSPECTION' | 'PENDING_DOCS' | 'PENDING_PAYMENTS' | 'READY' | 'COMPLETED';
  progress: number;
}

export function useHandovers(params?: { 
  status?: string; 
  page?: number; 
  limit?: number 
}) {
  return useDataFetch<{
    handovers: Handover[];
    pagination: unknown;
  }>({
    endpoint: '/handovers',
    params,
  });
}

// ============================================
// CHANNEL PARTNER MODULE HOOKS
// ============================================

export interface ChannelPartner {
  id: string;
  name: string;
  email: string;
  phone: string;
  agencyName?: string;
  partnerType: 'INDIVIDUAL' | 'FIRM' | 'COMPANY';
  partnerCode: string;
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED';
  reraRegistration?: string;
  gstNumber?: string;
  panNumber?: string;
  joinedAt: string;
  tier: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
  totalEarnings: number;
  totalLeads: number;
  convertedLeads: number;
}

export interface Commission {
  id: string;
  bookingId: string;
  customerName: string;
  projectName: string;
  unitNumber: string;
  bookingAmount: number;
  commissionRate: number;
  grossCommission: number;
  tdsAmount: number;
  netCommission: number;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'ON_HOLD';
  payableAmount: number;
  paidAmount: number;
  createdAt: string;
  paidAt?: string;
}

export function useChannelPartners(params?: { page?: number; limit?: number; status?: string }) {
  return useDataFetch<{
    partners: ChannelPartner[];
    pagination: unknown;
  }>({
    endpoint: '/channel-partners',
    params,
  });
}

export function useCommissions(params?: { page?: number; limit?: number; status?: string }) {
  return useDataFetch<{
    commissions: Commission[];
    stats: {
      totalEarnings: number;
      pendingAmount: number;
      paidAmount: number;
    };
    pagination: unknown;
  }>({
    endpoint: '/commissions',
    params,
  });
}

// ============================================
// FRAUD DETECTION MODULE HOOKS
// ============================================

export interface FraudAlert {
  id: string;
  type: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  status: 'NEW' | 'INVESTIGATING' | 'RESOLVED' | 'FALSE_ALARM';
  relatedId: string;
  relatedType: string;
  createdAt: string;
  resolvedAt?: string;
}

export function useFraudAlerts(params?: { 
  severity?: string;
  status?: string; 
  page?: number; 
  limit?: number 
}) {
  return useDataFetch<{
    alerts: FraudAlert[];
    stats: {
      total: number;
      new: number;
      investigating: number;
      resolved: number;
      critical: number;
    };
    pagination: unknown;
  }>({
    endpoint: '/fraud',
    params,
  });
}

// ============================================
// WHATSAPP MODULE HOOKS
// ============================================

export interface WhatsAppAnalytics {
  totalMessages: number;
  sent: number;
  delivered: number;
  read: number;
  failed: number;
  deliveryRate: number;
  readRate: number;
  responseRate: number;
  avgResponseTime: number;
  conversationsCount: number;
  activeConversations: number;
  templatesUsage: {
    templateId: string;
    templateName: string;
    usageCount: number;
    successRate: number;
  }[];
  dailyStats: {
    date: string;
    sent: number;
    delivered: number;
    read: number;
  }[];
}

export interface WhatsAppAutomation {
  id: string;
  name: string;
  description?: string;
  trigger: string;
  templateId: string;
  templateName: string;
  delay: number;
  delayUnit: 'MINUTES' | 'HOURS' | 'DAYS';
  isActive: boolean;
  conditions?: {
    field: string;
    operator: string;
    value: string;
  }[];
  createdAt: string;
  lastTriggeredAt?: string;
  triggerCount: number;
}

export function useWhatsAppAnalytics() {
  return useDataFetch<WhatsAppAnalytics>({
    endpoint: '/whatsapp/analytics',
  });
}

export function useWhatsAppAutomations() {
  return useDataFetch<{ automations: WhatsAppAutomation[] }>({
    endpoint: '/whatsapp/automations',
  });
}

// ============================================
// MARKETING MODULE HOOKS
// ============================================

export interface MarketingCampaign {
  id: string;
  name: string;
  subject: string;
  content: string;
  type: 'EMAIL' | 'SMS' | 'WHATSAPP';
  status: 'DRAFT' | 'SCHEDULED' | 'SENDING' | 'COMPLETED' | 'CANCELLED';
  targetAudience: string;
  totalRecipients: number;
  sentCount: number;
  openCount: number;
  clickCount: number;
  scheduledAt?: string;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export function useMarketingCampaigns(params?: { page?: number; limit?: number; type?: string; status?: string }) {
  return useDataFetch<{ campaigns: MarketingCampaign[]; pagination: unknown }>({
    endpoint: '/marketing/campaigns',
    params,
  });
}

// ============================================
// AUDIT MODULE HOOKS
// ============================================

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  module: string;
  entityType: string;
  entityId: string;
  description: string;
  oldValues: string | null;
  newValues: string | null;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export function useAuditLogs(params?: { 
  page?: number; 
  limit?: number; 
  module?: string; 
  action?: string;
  userId?: string;
  entityType?: string;
  startDate?: string;
  endDate?: string;
}) {
  return useDataFetch<{ logs: AuditLog[]; pagination: unknown }>({
    endpoint: '/audit/logs',
    params,
  });
}

// ============================================
// TASK MANAGEMENT HOOKS
// ============================================

export interface TaskStats {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
}

export function useTaskStats() {
  return useDataFetch<TaskStats>({
    endpoint: '/tasks/stats',
  });
}

// ============================================
// REPORTS HOOKS
// ============================================

export interface ReportData {
  type: string;
  data: any;
  generatedAt: string;
}

export function useReport(type: string, params?: { startDate?: string; endDate?: string; projectId?: string }) {
  return useDataFetch<ReportData>({
    endpoint: `/reports/${type}`,
    params,
  });
}