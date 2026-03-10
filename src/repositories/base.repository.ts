/**
 * ============================================
 * REPOSITORY INTERFACE & BASE IMPLEMENTATION
 * ============================================
 * 
 * Purpose: Define the contract and base implementation
 * for all data repositories in the application.
 * 
 * Features:
 * - Generic repository interface
 * - CRUD operations abstraction
 * - Pagination support
 * - Filtering and sorting
 * - Transaction support
 * 
 * Usage:
 * ```typescript
 * class LeadRepository extends BaseRepository<Lead> {
 *   constructor() {
 *     super('lead');
 *   }
 *   
 *   async findByEmail(email: string): Promise<Lead | null> {
 *     return this.findFirst({ email });
 *   }
 * }
 * ```
 */

import { PrismaClient } from '@prisma/client';
import { db } from '@/lib/db';
import { logger } from '@/lib/core/logger';

// ============================================
// TYPES
// ============================================

/**
 * Generic filter type for queries
 */
export type Filter<T> = Partial<T> & {
  [key: string]: unknown;
};

/**
 * Pagination parameters
 */
export interface PaginationParams {
  page?: number;
  limit?: number;
  skip?: number;
  cursor?: string;
}

/**
 * Sort parameters
 */
export interface SortParams {
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * Pagination result
 */
export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

/**
 * Repository options
 */
export interface RepositoryOptions {
  include?: Record<string, boolean | object>;
  select?: Record<string, boolean | object>;
  orderBy?: Record<string, 'asc' | 'desc'> | Array<Record<string, 'asc' | 'desc'>>;
}

/**
 * Transaction context
 */
export type TransactionClient = Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>;

// ============================================
// REPOSITORY INTERFACE
// ============================================

/**
 * Generic repository interface defining the contract
 * for all data access operations
 */
export interface IRepository<T, CreateDTO, UpdateDTO> {
  // Find operations
  findById(id: string, options?: RepositoryOptions): Promise<T | null>;
  findByIds(ids: string[], options?: RepositoryOptions): Promise<T[]>;
  findOne(filter: Filter<T>, options?: RepositoryOptions): Promise<T | null>;
  findMany(filter: Filter<T>, options?: RepositoryOptions): Promise<T[]>;
  findManyPaginated(
    filter: Filter<T>,
    pagination: PaginationParams,
    sort?: SortParams,
    options?: RepositoryOptions
  ): Promise<PaginatedResult<T>>;

  // Create operations
  create(data: CreateDTO, tx?: TransactionClient): Promise<T>;
  createMany(data: CreateDTO[], tx?: TransactionClient): Promise<T[]>;

  // Update operations
  update(id: string, data: UpdateDTO, tx?: TransactionClient): Promise<T>;
  updateMany(filter: Filter<T>, data: Partial<UpdateDTO>, tx?: TransactionClient): Promise<number>;

  // Delete operations
  delete(id: string, tx?: TransactionClient): Promise<void>;
  deleteMany(filter: Filter<T>, tx?: TransactionClient): Promise<number>;

  // Count operations
  count(filter?: Filter<T>): Promise<number>;
  exists(filter: Filter<T>): Promise<boolean>;

  // Transaction support
  transaction<R>(fn: (tx: TransactionClient) => Promise<R>): Promise<R>;
}

// ============================================
// BASE REPOSITORY IMPLEMENTATION
// ============================================

/**
 * Base repository implementation with common CRUD operations
 * All specific repositories should extend this class
 */
export abstract class BaseRepository<T, CreateDTO = Partial<T>, UpdateDTO = Partial<T>> 
  implements IRepository<T, CreateDTO, UpdateDTO> {
  
  protected db: PrismaClient;
  protected modelName: string;

  constructor(modelName: string) {
    this.db = db;
    this.modelName = modelName;
  }

  /**
   * Get the Prisma delegate for this model
   */
  protected get model(): any {
    return (this.db as Record<string, unknown>)[this.modelName];
  }

  /**
   * Find a single record by ID
   */
  async findById(id: string, options?: RepositoryOptions): Promise<T | null> {
    try {
      return await this.model.findUnique({
        where: { id },
        include: options?.include,
        select: options?.select,
      });
    } catch (error) {
      logger.error(`Error finding ${this.modelName} by ID`, error as Error, { id });
      throw error;
    }
  }

  /**
   * Find multiple records by IDs
   */
  async findByIds(ids: string[], options?: RepositoryOptions): Promise<T[]> {
    try {
      return await this.model.findMany({
        where: { id: { in: ids } },
        include: options?.include,
        select: options?.select,
      });
    } catch (error) {
      logger.error(`Error finding ${this.modelName} by IDs`, error as Error, { ids });
      throw error;
    }
  }

  /**
   * Find a single record matching filter
   */
  async findOne(filter: Filter<T>, options?: RepositoryOptions): Promise<T | null> {
    try {
      return await this.model.findFirst({
        where: filter,
        include: options?.include,
        select: options?.select,
        orderBy: options?.orderBy,
      });
    } catch (error) {
      logger.error(`Error finding ${this.modelName}`, error as Error, { filter });
      throw error;
    }
  }

  /**
   * Find all records matching filter
   */
  async findMany(filter: Filter<T>, options?: RepositoryOptions): Promise<T[]> {
    try {
      return await this.model.findMany({
        where: filter,
        include: options?.include,
        select: options?.select,
        orderBy: options?.orderBy,
      });
    } catch (error) {
      logger.error(`Error finding ${this.modelName} records`, error as Error, { filter });
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findManyPaginated(
    filter: Filter<T>,
    pagination: PaginationParams = {},
    sort: SortParams = {},
    options?: RepositoryOptions
  ): Promise<PaginatedResult<T>> {
    const { page = 1, limit = 20, skip } = pagination;
    const { sortBy = 'createdAt', sortOrder = 'desc' } = sort;

    const calculatedSkip = skip ?? (page - 1) * limit;

    try {
      const [data, total] = await Promise.all([
        this.model.findMany({
          where: filter,
          skip: calculatedSkip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
          include: options?.include,
          select: options?.select,
        }),
        this.model.count({ where: filter }),
      ]);

      const totalPages = Math.ceil(total / limit);

      return {
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
      };
    } catch (error) {
      logger.error(`Error finding paginated ${this.modelName}`, error as Error, { filter, pagination });
      throw error;
    }
  }

  /**
   * Create a new record
   */
  async create(data: CreateDTO, tx?: TransactionClient): Promise<T> {
    const client = tx || this.db;
    
    try {
      const result = await (client as Record<string, unknown>)[this.modelName].create({
        data,
      });
      
      logger.debug(`Created ${this.modelName}`, { id: (result as { id: string }).id });
      return result as T;
    } catch (error) {
      logger.error(`Error creating ${this.modelName}`, error as Error);
      throw error;
    }
  }

  /**
   * Create multiple records
   */
  async createMany(data: CreateDTO[], tx?: TransactionClient): Promise<T[]> {
    const client = tx || this.db;
    
    try {
      const result = await (client as Record<string, unknown>)[this.modelName].createMany({
        data,
        skipDuplicates: true,
      });
      
      logger.debug(`Created ${Array.isArray(result) ? result.length : 0} ${this.modelName} records`);
      return result as T[];
    } catch (error) {
      logger.error(`Error creating multiple ${this.modelName}`, error as Error);
      throw error;
    }
  }

  /**
   * Update a record by ID
   */
  async update(id: string, data: UpdateDTO, tx?: TransactionClient): Promise<T> {
    const client = tx || this.db;
    
    try {
      const result = await (client as Record<string, unknown>)[this.modelName].update({
        where: { id },
        data,
      });
      
      logger.debug(`Updated ${this.modelName}`, { id });
      return result as T;
    } catch (error) {
      logger.error(`Error updating ${this.modelName}`, error as Error, { id });
      throw error;
    }
  }

  /**
   * Update multiple records matching filter
   */
  async updateMany(filter: Filter<T>, data: Partial<UpdateDTO>, tx?: TransactionClient): Promise<number> {
    const client = tx || this.db;
    
    try {
      const result = await (client as Record<string, unknown>)[this.modelName].updateMany({
        where: filter,
        data,
      });
      
      logger.debug(`Updated ${result.count} ${this.modelName} records`);
      return result.count as number;
    } catch (error) {
      logger.error(`Error updating ${this.modelName} records`, error as Error, { filter });
      throw error;
    }
  }

  /**
   * Delete a record by ID
   */
  async delete(id: string, tx?: TransactionClient): Promise<void> {
    const client = tx || this.db;
    
    try {
      await (client as Record<string, unknown>)[this.modelName].delete({
        where: { id },
      });
      
      logger.debug(`Deleted ${this.modelName}`, { id });
    } catch (error) {
      logger.error(`Error deleting ${this.modelName}`, error as Error, { id });
      throw error;
    }
  }

  /**
   * Delete multiple records matching filter
   */
  async deleteMany(filter: Filter<T>, tx?: TransactionClient): Promise<number> {
    const client = tx || this.db;
    
    try {
      const result = await (client as Record<string, unknown>)[this.modelName].deleteMany({
        where: filter,
      });
      
      logger.debug(`Deleted ${result.count} ${this.modelName} records`);
      return result.count as number;
    } catch (error) {
      logger.error(`Error deleting ${this.modelName} records`, error as Error, { filter });
      throw error;
    }
  }

  /**
   * Count records matching filter
   */
  async count(filter?: Filter<T>): Promise<number> {
    try {
      return await this.model.count({
        where: filter,
      });
    } catch (error) {
      logger.error(`Error counting ${this.modelName}`, error as Error, { filter });
      throw error;
    }
  }

  /**
   * Check if any records exist matching filter
   */
  async exists(filter: Filter<T>): Promise<boolean> {
    try {
      const count = await this.model.count({
        where: filter,
        take: 1,
      });
      return count > 0;
    } catch (error) {
      logger.error(`Error checking ${this.modelName} existence`, error as Error, { filter });
      throw error;
    }
  }

  /**
   * Execute a transaction
   */
  async transaction<R>(fn: (tx: TransactionClient) => Promise<R>): Promise<R> {
    return this.db.$transaction(fn as unknown as (tx: Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>) => Promise<R>);
  }

  /**
   * Execute raw query (use sparingly)
   */
  protected async $queryRaw<T = unknown>(query: TemplateStringsArray, ...values: unknown[]): Promise<T[]> {
    try {
      return await this.db.$queryRaw<T[]>(query, ...values);
    } catch (error) {
      logger.error(`Error executing raw query on ${this.modelName}`, error as Error);
      throw error;
    }
  }

  /**
   * Execute raw command (use sparingly)
   */
  protected async $executeRaw(query: TemplateStringsArray, ...values: unknown[]): Promise<number> {
    try {
      return await this.db.$executeRaw(query, ...values);
    } catch (error) {
      logger.error(`Error executing raw command on ${this.modelName}`, error as Error);
      throw error;
    }
  }
}

// ============================================
// EXPORT TYPES
// ============================================

export type { Filter, PaginationParams, SortParams, PaginatedResult, RepositoryOptions, TransactionClient };
export type { IRepository };
