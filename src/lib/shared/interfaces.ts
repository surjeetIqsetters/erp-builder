/**
 * ============================================
 * SHARED MODULE INTERFACES
 * ============================================
 * 
 * Rule: Modules never import each other directly.
 * Only through these interfaces.
 */

// ============================================
// Core Types
// ============================================

export interface Result<T, E = AppError> {
  success: boolean;
  data?: T;
  error?: E;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface RequestContext {
  userId?: string;
  userRole?: string;
  sessionId?: string;
  ipAddress?: string;
  userAgent?: string;
}

// ============================================
// Auth Module Interface
// ============================================

export interface IAuthService {
  login(email: string, password: string): Promise<Result<AuthTokens>>;
  refresh(refreshToken: string): Promise<Result<AuthTokens>>;
  logout(sessionId: string): Promise<Result<void>>;
  validateToken(token: string): Promise<Result<TokenPayload>>;
  selectRole(userId: string, roleId: string): Promise<Result<AuthTokens>>;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: UserInfo;
}

export interface TokenPayload {
  userId: string;
  email: string;
  name: string;
  roleId: string;
  roleCode: string;
  roleType: string;
  permissions: string[];
  sessionId: string;
}

export interface UserInfo {
  id: string;
  email: string;
  name: string;
  currentRole?: RoleInfo;
}

export interface RoleInfo {
  id: string;
  code: string;
  name: string;
  type: string;
}

// ============================================
// Search Module Interface
// ============================================

export interface ISearchService {
  search(query: SearchQuery, ctx: RequestContext): Promise<Result<SearchResults>>;
  getSuggestions(query: string, ctx: RequestContext): Promise<Result<string[]>>;
}

export interface SearchQuery {
  term: string;
  types?: SearchableEntity[];
  filters?: Record<string, unknown>;
  page?: number;
  limit?: number;
}

export type SearchableEntity = 'leads' | 'customers' | 'properties' | 'bookings' | 'projects';

export interface SearchResults {
  results: SearchResultItem[];
  total: number;
  page: number;
  limit: number;
  queryHash: string;
}

export interface SearchResultItem {
  id: string;
  type: SearchableEntity;
  title: string;
  subtitle?: string;
  data: Record<string, unknown>;
}

// ============================================
// Leads Module Interface
// ============================================

export interface ILeadService {
  create(data: CreateLeadDTO, ctx: RequestContext): Promise<Result<Lead>>;
  findById(id: string, ctx: RequestContext): Promise<Result<Lead>>;
  list(params: ListParams, ctx: RequestContext): Promise<Result<PaginatedResult<Lead>>>;
  update(id: string, data: UpdateLeadDTO, ctx: RequestContext): Promise<Result<Lead>>;
  delete(id: string, ctx: RequestContext): Promise<Result<void>>;
}

export interface CreateLeadDTO {
  name: string;
  email?: string;
  phone: string;
  source: string;
  priority?: string;
  budgetMin?: number;
  budgetMax?: number;
  notes?: string;
  projectId?: string;
  propertyId?: string;
}

export interface UpdateLeadDTO {
  name?: string;
  email?: string;
  phone?: string;
  status?: string;
  stage?: string;
  priority?: string;
  notes?: string;
}

export interface Lead {
  id: string;
  name: string;
  email?: string;
  phone: string;
  source: string;
  status: string;
  stage: string;
  priority: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListParams {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  filters?: Record<string, unknown>;
}

// ============================================
// Analytics Module Interface
// ============================================

export interface IAnalyticsService {
  track(event: AnalyticsEvent, ctx: RequestContext): Promise<void>;
  query(params: AnalyticsQuery, ctx: RequestContext): Promise<Result<AnalyticsData>>;
}

export interface AnalyticsEvent {
  type: string;
  entity?: string;
  entityId?: string;
  data?: Record<string, unknown>;
  timestamp?: Date;
}

export interface AnalyticsQuery {
  metrics: string[];
  dimensions?: string[];
  filters?: Record<string, unknown>;
  startDate: Date;
  endDate: Date;
}

export interface AnalyticsData {
  metrics: Record<string, number>;
  dimensions?: Record<string, unknown>[];
  trend?: { date: string; value: number }[];
}

// ============================================
// Users Module Interface
// ============================================

export interface IUserService {
  findById(id: string): Promise<Result<User>>;
  findByEmail(email: string): Promise<Result<User>>;
  create(data: CreateUserDTO): Promise<Result<User>>;
  update(id: string, data: UpdateUserDTO): Promise<Result<User>>;
  delete(id: string): Promise<Result<void>>;
}

export interface CreateUserDTO {
  email: string;
  password: string;
  name: string;
  phone?: string;
  roleId?: string;
}

export interface UpdateUserDTO {
  name?: string;
  phone?: string;
  avatar?: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  avatar?: string;
  isActive: boolean;
  createdAt: Date;
}

// ============================================
// Error Interface
// ============================================

export interface AppError {
  code: string;
  message: string;
  statusCode: number;
  details?: Record<string, unknown>;
  retryAfter?: number;
}

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    retryAfter?: number;
  };
}
