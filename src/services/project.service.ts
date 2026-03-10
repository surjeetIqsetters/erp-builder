/**
 * ============================================
 * PROJECT SERVICE
 * ============================================
 * 
 * Purpose: Business logic layer for Project operations
 * 
 * Features:
 * - Project lifecycle management
 * - Availability tracking
 * - Tower and unit management
 * - Statistics
 * 
 * @module services/project.service
 */

import { Project } from '@prisma/client';
import { 
  projectRepository, 
  ProjectRepository, 
  ProjectWithRelations, 
  CreateProjectDTO, 
  UpdateProjectDTO, 
  ProjectFilterDTO,
  ProjectStatistics 
} from '@/repositories/project.repository';
import { eventBus } from '@/lib/core/events';
import { logger } from '@/lib/core/logger';
import { cache } from '@/lib/core/cache';
import { NotFoundError, ValidationError, BusinessRuleError, DuplicateEntryError, assertExists } from '@/lib/core/errors';

// ============================================
// TYPES
// ============================================

export interface CreateProjectInput {
  name: string;
  code: string;
  description?: string | null;
  type: string;
  status?: string;
  reraNumber?: string | null;
  totalArea: number;
  totalUnits: number;
  totalFloors: number;
  location: string;
  city: string;
  state: string;
  pincode?: string | null;
  developerName: string;
  priceRangeMin: number;
  priceRangeMax: number;
  amenities?: string[];
  startDate?: Date | null;
  expectedCompletion?: Date | null;
}

export interface UpdateProjectInput {
  name?: string;
  description?: string | null;
  status?: string;
  totalArea?: number;
  totalUnits?: number;
  totalFloors?: number;
  amenities?: string[];
  priceRangeMin?: number;
  priceRangeMax?: number;
  expectedCompletion?: Date | null;
  actualCompletion?: Date | null;
}

export interface ProjectQueryInput {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  type?: string | string[];
  status?: string | string[];
  city?: string;
  state?: string;
  priceMin?: number;
  priceMax?: number;
  search?: string;
}

export interface PaginatedProjects {
  data: ProjectWithRelations[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface ProjectAvailability {
  total: number;
  available: number;
  booked: number;
  blocked: number;
  sold: number;
  reserved: number;
  byConfiguration: Array<{ configuration: string; total: number; available: number }>;
}

// ============================================
// PROJECT TYPES & STATUSES
// ============================================

export const PROJECT_TYPES = {
  RESIDENTIAL: 'Residential',
  COMMERCIAL: 'Commercial',
  MIXED_USE: 'Mixed Use',
  PLOTS: 'Plots',
  VILLAS: 'Villas',
} as const;

export const PROJECT_STATUSES = {
  PLANNING: 'Planning',
  PRE_LAUNCH: 'Pre-Launch',
  LAUNCHED: 'Launched',
  UNDER_CONSTRUCTION: 'Under Construction',
  READY_TO_MOVE: 'Ready to Move',
  COMPLETED: 'Completed',
} as const;

// ============================================
// PROJECT SERVICE CLASS
// ============================================

export class ProjectService {
  private repository: ProjectRepository;
  private cachePrefix = 'project';
  private cacheTTL = 600; // 10 minutes

  constructor(repository: ProjectRepository = projectRepository) {
    this.repository = repository;
  }

  // ============================================
  // CREATE OPERATIONS
  // ============================================

  /**
   * Create a new project
   */
  async createProject(input: CreateProjectInput): Promise<Project> {
    // Check for duplicate code
    const existing = await this.repository.findByCode(input.code);
    if (existing) {
      throw new DuplicateEntryError('code', input.code);
    }

    const project = await this.repository.create({
      ...input,
      status: input.status || 'PLANNING',
      amenities: input.amenities ? JSON.stringify(input.amenities) : null,
    });

    // Emit event
    await eventBus.emit('project.created', {
      projectId: project.id,
      name: project.name,
      code: project.code,
    });

    logger.info('Project created', { projectId: project.id, name: project.name });

    return project;
  }

  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get project by ID
   */
  async getProjectById(id: string): Promise<ProjectWithRelations> {
    const cacheKey = `${this.cachePrefix}:${id}`;
    const cached = await cache.get<ProjectWithRelations>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const project = await this.repository.findByIdWithDetails(id);
    assertExists(project, 'Project', id);

    await cache.set(cacheKey, project, this.cacheTTL);

    return project;
  }

  /**
   * Get project by code
   */
  async getProjectByCode(code: string): Promise<Project | null> {
    return this.repository.findByCode(code);
  }

  /**
   * Get projects with filtering and pagination
   */
  async getProjects(query: ProjectQueryInput): Promise<PaginatedProjects> {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = query;

    const filter: ProjectFilterDTO = {
      type: query.type,
      status: query.status,
      city: query.city,
      state: query.state,
      priceMin: query.priceMin,
      priceMax: query.priceMax,
      search: query.search,
    };

    // Remove undefined values
    Object.keys(filter).forEach(key => {
      if (filter[key as keyof ProjectFilterDTO] === undefined) {
        delete filter[key as keyof ProjectFilterDTO];
      }
    });

    return this.repository.findWithFilter(filter, page, limit, sortBy, sortOrder);
  }

  /**
   * Get active projects
   */
  async getActiveProjects(): Promise<Project[]> {
    return this.repository.findActive();
  }

  /**
   * Get projects by city
   */
  async getProjectsByCity(city: string): Promise<Project[]> {
    return this.repository.findByCity(city);
  }

  /**
   * Get project availability
   */
  async getProjectAvailability(id: string): Promise<ProjectAvailability> {
    const cacheKey = `${this.cachePrefix}:${id}:availability`;
    
    return cache.memoize(
      cacheKey,
      () => this.repository.getAvailability(id),
      300 // 5 minutes
    );
  }

  /**
   * Get statistics
   */
  async getStatistics(): Promise<ProjectStatistics> {
    const cacheKey = 'project:stats';
    
    return cache.memoize(
      cacheKey,
      () => this.repository.getStatistics(),
      300 // 5 minutes
    );
  }

  // ============================================
  // UPDATE OPERATIONS
  // ============================================

  /**
   * Update project
   */
  async updateProject(id: string, input: UpdateProjectInput): Promise<Project> {
    const project = await this.repository.findById(id);
    assertExists(project, 'Project', id);

    const updateData: UpdateProjectDTO = {
      ...input,
      amenities: input.amenities ? JSON.stringify(input.amenities) : undefined,
    };

    const updated = await this.repository.update(id, updateData);

    await cache.delete(`${this.cachePrefix}:${id}`);
    await cache.delete(`${this.cachePrefix}:${id}:availability`);

    await eventBus.emit('project.updated', {
      projectId: id,
      changes: input,
    });

    logger.info('Project updated', { projectId: id });

    return updated;
  }

  /**
   * Update project status
   */
  async updateStatus(id: string, status: string): Promise<Project> {
    const project = await this.repository.updateStatus(id, status);

    await cache.delete(`${this.cachePrefix}:${id}`);

    await eventBus.emit('project.status_changed', {
      projectId: id,
      status,
    });

    logger.info('Project status updated', { projectId: id, status });

    return project;
  }

  // ============================================
  // DELETE OPERATIONS
  // ============================================

  /**
   * Delete project (only if no bookings)
   */
  async deleteProject(id: string): Promise<void> {
    const project = await this.repository.findById(id);
    assertExists(project, 'Project', id);

    // Check for existing bookings
    const availability = await this.repository.getAvailability(id);
    if (availability.booked > 0 || availability.sold > 0) {
      throw new BusinessRuleError('Cannot delete project with existing bookings or sales', { projectId: id });
    }

    await this.repository.delete(id);

    await cache.delete(`${this.cachePrefix}:${id}`);
    await cache.delete(`${this.cachePrefix}:${id}:availability`);

    logger.info('Project deleted', { projectId: id });
  }

  // ============================================
  // BULK OPERATIONS
  // ============================================

  /**
   * Bulk update status
   */
  async bulkUpdateStatus(ids: string[], status: string): Promise<number> {
    const count = await this.repository.bulkUpdateStatus(ids, status);

    await Promise.all(
      ids.map(id => cache.delete(`${this.cachePrefix}:${id}`))
    );

    logger.info('Bulk status update completed', { count, status });

    return count;
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const projectService = new ProjectService();
export type { CreateProjectInput, UpdateProjectInput, ProjectQueryInput, PaginatedProjects };
