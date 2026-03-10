/**
 * ============================================
 * USER REPOSITORY
 * ============================================
 * 
 * Purpose: Data access layer for User operations
 * 
 * @module repositories/user.repository
 */

import { User, UserStatus, Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { BaseRepository, PaginatedResult, PaginationParams, SortParams, TransactionClient } from './base.repository';

// ============================================
// TYPES
// ============================================

export interface UserWithRelations extends User {
  role?: {
    id: string;
    name: string;
    code: string;
  };
  department?: {
    id: string;
    name: string;
  } | null;
  manager?: {
    id: string;
    name: string;
  } | null;
  teamMembers?: Array<{
    id: string;
    name: string;
    role: string;
  }>;
  _count?: {
    leads: number;
    bookings: number;
    commissions: number;
  };
}

export interface CreateUserDTO {
  id: string;
  email: string;
  password: string;
  name: string;
  phone: string;
  roleId: string;
  departmentId?: string;
  managerId?: string;
  status?: UserStatus;
  employeeId?: string;
  designation?: string;
}

export interface UpdateUserDTO {
  name?: string;
  phone?: string;
  email?: string;
  roleId?: string;
  departmentId?: string;
  managerId?: string;
  status?: UserStatus;
  designation?: string;
  panNumber?: string;
  aadhaarNumber?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  bankName?: string;
}

export interface UserFilterDTO {
  status?: UserStatus | UserStatus[];
  roleId?: string | string[];
  departmentId?: string;
  managerId?: string;
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

export interface UserStatistics {
  total: number;
  active: number;
  inactive: number;
  byRole: Array<{ roleId: string; roleName: string; count: number }>;
  byDepartment: Array<{ departmentId: string; departmentName: string; count: number }>;
  newThisMonth: number;
}

// ============================================
// USER REPOSITORY CLASS
// ============================================

export class UserRepository extends BaseRepository<User, CreateUserDTO, UpdateUserDTO> {
  constructor() {
    super('user');
  }

  // ============================================
  // OVERRIDDEN METHODS
  // ============================================

  async create(data: CreateUserDTO, tx?: TransactionClient): Promise<User> {
    const client = tx || db;
    return client.user.create({ data });
  }

  async findById(id: string, tx?: TransactionClient): Promise<User | null> {
    const client = tx || db;
    return client.user.findUnique({ where: { id } });
  }

  async findByIdWithRelations(id: string): Promise<UserWithRelations | null> {
    return db.user.findUnique({
      where: { id },
      include: {
        role: {
          select: { id: true, name: true, code: true },
        },
        department: {
          select: { id: true, name: true },
        },
        manager: {
          select: { id: true, name: true },
        },
        teamMembers: {
          select: { id: true, name: true, role: true },
        },
        _count: {
          select: {
            leads: true,
            bookings: true,
            commissions: true,
          },
        },
      },
    });
  }

  async update(id: string, data: UpdateUserDTO, tx?: TransactionClient): Promise<User> {
    const client = tx || db;
    return client.user.update({ where: { id }, data });
  }

  async delete(id: string, tx?: TransactionClient): Promise<void> {
    const client = tx || db;
    await client.user.delete({ where: { id } });
  }

  async findMany(filter?: UserFilterDTO): Promise<User[]> {
    const where = this.buildWhereClause(filter);
    return db.user.findMany({ where });
  }

  async findWithFilter(
    filter: UserFilterDTO,
    page: PaginationParams['page'] = 1,
    limit: PaginationParams['limit'] = 20,
    sortBy: SortParams['sortBy'] = 'createdAt',
    sortOrder: SortParams['sortOrder'] = 'desc'
  ): Promise<PaginatedResult<UserWithRelations>> {
    const where = this.buildWhereClause(filter);
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      db.user.findMany({
        where,
        include: {
          role: { select: { id: true, name: true, code: true } },
          department: { select: { id: true, name: true } },
          manager: { select: { id: true, name: true } },
          _count: {
            select: { leads: true, bookings: true },
          },
        },
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      db.user.count({ where }),
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }

  // ============================================
  // CUSTOM QUERIES
  // ============================================

  /**
   * Find by email
   */
  async findByEmail(email: string): Promise<User | null> {
    return db.user.findUnique({ where: { email: email.toLowerCase() } });
  }

  /**
   * Find by phone
   */
  async findByPhone(phone: string): Promise<User | null> {
    return db.user.findFirst({ where: { phone } });
  }

  /**
   * Find by employee ID
   */
  async findByEmployeeId(employeeId: string): Promise<User | null> {
    return db.user.findFirst({ where: { employeeId } });
  }

  /**
   * Get users by role
   */
  async findByRole(roleId: string): Promise<User[]> {
    return db.user.findMany({
      where: { roleId, status: 'ACTIVE' },
      include: {
        role: { select: { name: true } },
      },
    });
  }

  /**
   * Get team members under a manager
   */
  async getTeamMembers(managerId: string): Promise<User[]> {
    return db.user.findMany({
      where: { managerId, status: 'ACTIVE' },
      include: {
        role: { select: { name: true } },
      },
    });
  }

  /**
   * Get users by department
   */
  async findByDepartment(departmentId: string): Promise<User[]> {
    return db.user.findMany({
      where: { departmentId, status: 'ACTIVE' },
      include: {
        role: { select: { name: true } },
      },
    });
  }

  /**
   * Update password
   */
  async updatePassword(id: string, hashedPassword: string): Promise<User> {
    return db.user.update({
      where: { id },
      data: {
        password: hashedPassword,
        passwordChangedAt: new Date(),
      },
    });
  }

  /**
   * Update last login
   */
  async updateLastLogin(id: string): Promise<User> {
    return db.user.update({
      where: { id },
      data: { lastLoginAt: new Date() },
    });
  }

  /**
   * Update login attempts
   */
  async updateLoginAttempts(id: string, attempts: number, lockedUntil?: Date): Promise<User> {
    return db.user.update({
      where: { id },
      data: {
        loginAttempts: attempts,
        ...(lockedUntil && { lockedUntil }),
      },
    });
  }

  /**
   * Get user with permissions
   */
  async getUserWithPermissions(id: string): Promise<{
    user: User;
    permissions: Array<{ code: string; name: string }>;
  } | null> {
    const user = await db.user.findUnique({
      where: { id },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    if (!user || !user.role) return null;

    const permissions = user.role.permissions.map(rp => ({
      code: rp.permission.code,
      name: rp.permission.name,
    }));

    return {
      user,
      permissions,
    };
  }

  /**
   * Get user statistics
   */
  async getStatistics(): Promise<UserStatistics> {
    const [total, active, inactive, newThisMonth] = await Promise.all([
      db.user.count(),
      db.user.count({ where: { status: 'ACTIVE' } }),
      db.user.count({ where: { status: 'INACTIVE' } }),
      db.user.count({
        where: {
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      }),
    ]);

    // By role
    const byRoleData = await db.user.groupBy({
      by: ['roleId'],
      _count: true,
    });

    const roles = await db.role.findMany({
      where: { id: { in: byRoleData.map(r => r.roleId) } },
      select: { id: true, name: true },
    });

    const byRole = byRoleData.map(item => {
      const role = roles.find(r => r.id === item.roleId);
      return {
        roleId: item.roleId,
        roleName: role?.name || 'Unknown',
        count: item._count,
      };
    });

    // By department
    const byDeptData = await db.user.groupBy({
      by: ['departmentId'],
      _count: true,
    });

    const departments = await db.department.findMany({
      where: { id: { in: byDeptData.filter(d => d.departmentId).map(d => d.departmentId!) } },
      select: { id: true, name: true },
    });

    const byDepartment = byDeptData
      .filter(item => item.departmentId)
      .map(item => {
        const dept = departments.find(d => d.id === item.departmentId);
        return {
          departmentId: item.departmentId!,
          departmentName: dept?.name || 'Unknown',
          count: item._count,
        };
      });

    return {
      total,
      active,
      inactive,
      byRole,
      byDepartment,
      newThisMonth,
    };
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  private buildWhereClause(filter?: UserFilterDTO): Prisma.UserWhereInput {
    const where: Prisma.UserWhereInput = {};

    if (filter?.status) {
      where.status = Array.isArray(filter.status)
        ? { in: filter.status }
        : filter.status;
    }

    if (filter?.roleId) {
      where.roleId = Array.isArray(filter.roleId)
        ? { in: filter.roleId }
        : filter.roleId;
    }

    if (filter?.departmentId) {
      where.departmentId = filter.departmentId;
    }

    if (filter?.managerId) {
      where.managerId = filter.managerId;
    }

    if (filter?.dateFrom || filter?.dateTo) {
      where.createdAt = {
        ...(filter.dateFrom && { gte: filter.dateFrom }),
        ...(filter.dateTo && { lte: filter.dateTo }),
      };
    }

    if (filter?.search) {
      where.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { email: { contains: filter.search, mode: 'insensitive' } },
        { phone: { contains: filter.search } },
        { employeeId: { contains: filter.search } },
      ];
    }

    return where;
  }
}

// ============================================
// EXPORT SINGLETON
// ============================================

export const userRepository = new UserRepository();
