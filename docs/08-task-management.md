# Task Management

## 📋 Overview

The Task Management module provides a comprehensive system for creating, assigning, and tracking tasks across the organization.

### Features
- Task creation and assignment
- Priority and status tracking
- Due date management
- Task comments and attachments
- Task templates
- Recurring tasks
- Task analytics

---

## 🗄️ Database Schema

### Prisma Model: `Task`

```prisma
model Task {
  id                    String    @id @default(cuid())
  
  // Task Details
  title                 String
  description           String?
  type                  String    // FOLLOW_UP, DOCUMENTATION, PAYMENT, INSPECTION, OTHER
  
  // Assignment
  assignedToId          String?   @map("assigned_to_id")
  assignedById          String?   @map("assigned_by_id")
  
  // Related Entities
  leadId                String?   @map("lead_id")
  bookingId             String?   @map("booking_id")
  customerId            String?   @map("customer_id")
  propertyId            String?   @map("property_id")
  
  // Scheduling
  dueDate               DateTime? @map("due_date")
  reminderAt            DateTime? @map("reminder_at")
  completedAt           DateTime? @map("completed_at")
  
  // Status
  status                String    @default("PENDING") // PENDING, IN_PROGRESS, COMPLETED, CANCELLED
  priority              String    @default("MEDIUM")  // LOW, MEDIUM, HIGH, URGENT
  
  // Progress
  progress              Int       @default(0)         // 0-100 percentage
  
  // Recurrence
  isRecurring           Boolean   @default(false) @map("is_recurring")
  recurrencePattern     String?   @map("recurrence_pattern") // DAILY, WEEKLY, MONTHLY
  recurrenceEnd         DateTime? @map("recurrence_end")
  
  // Metadata
  tags                  String?   // JSON array
  estimatedHours        Float?    @map("estimated_hours")
  actualHours           Float?    @map("actual_hours")
  
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  // Relations
  assignedTo            User?     @relation("AssignedTasks", fields: [assignedToId], references: [id])
  assignedBy            User?     @relation("CreatedTasks", fields: [assignedById], references: [id])
  lead                  Lead?     @relation(fields: [leadId], references: [id])
  booking               Booking?  @relation(fields: [bookingId], references: [id])
  customer              Customer? @relation(fields: [customerId], references: [id])
  property              Property? @relation(fields: [propertyId], references: [id])
  comments              TaskComment[]
  attachments           TaskAttachment[]
  
  @@index([assignedToId])
  @@index([status])
  @@index([dueDate])
  @@map("tasks")
}
```

### Prisma Model: `TaskComment`

```prisma
model TaskComment {
  id                    String    @id @default(cuid())
  taskId                String    @map("task_id")
  userId                String    @map("user_id")
  comment               String
  
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  // Relations
  task                  Task      @relation(fields: [taskId], references: [id], onDelete: Cascade)
  user                  User      @relation(fields: [userId], references: [id])
  
  @@map("task_comments")
}
```

### Prisma Model: `TaskTemplate`

```prisma
model TaskTemplate {
  id                    String    @id @default(cuid())
  name                  String
  description           String?
  
  // Template Details
  title                 String
  templateDescription   String?   @map("template_description")
  type                  String
  priority              String     @default("MEDIUM")
  estimatedHours        Float?    @map("estimated_hours")
  
  // Auto Assignment
  autoAssign            Boolean   @default(false) @map("auto_assign")
  assignToRoleId        String?   @map("assign_to_role_id")
  
  // Default Due
  dueInDays             Int?      @map("due_in_days")
  
  isActive              Boolean   @default(true) @map("is_active")
  
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  @@map("task_templates")
}
```

---

## 📦 Service Layer

### File: `src/services/task.service.ts`

```typescript
import { Task } from '@prisma/client';
import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { cache } from '@/lib/core/cache';
import { NotFoundError, ValidationError, assertExists } from '@/lib/core/errors';

// ============================================
// TYPES
// ============================================

export interface CreateTaskInput {
  title: string;
  description?: string;
  type: string;
  assignedToId?: string;
  leadId?: string;
  bookingId?: string;
  customerId?: string;
  propertyId?: string;
  dueDate?: Date;
  reminderAt?: Date;
  priority?: string;
  estimatedHours?: number;
  tags?: string[];
}

export interface UpdateTaskInput extends Partial<CreateTaskInput> {
  status?: string;
  progress?: number;
  actualHours?: number;
}

export interface TaskFilter {
  status?: string | string[];
  priority?: string | string[];
  assignedToId?: string | string[];
  type?: string | string[];
  leadId?: string;
  bookingId?: string;
  dueFrom?: Date;
  dueTo?: Date;
  search?: string;
}

// ============================================
// TASK SERVICE CLASS
// ============================================

export class TaskService {
  private cachePrefix = 'task';
  private cacheTTL = 300;

  /**
   * Create a new task
   */
  async createTask(input: CreateTaskInput, userId: string): Promise<Task> {
    const task = await db.task.create({
      data: {
        id: generateId('TASK'),
        title: input.title,
        description: input.description,
        type: input.type,
        assignedToId: input.assignedToId,
        assignedById: userId,
        leadId: input.leadId,
        bookingId: input.bookingId,
        customerId: input.customerId,
        propertyId: input.propertyId,
        dueDate: input.dueDate,
        reminderAt: input.reminderAt,
        priority: input.priority || 'MEDIUM',
        estimatedHours: input.estimatedHours,
        tags: input.tags ? JSON.stringify(input.tags) : null,
        status: 'PENDING'
      }
    });

    // Emit event
    await eventBus.emit('task.created', {
      taskId: task.id,
      assignedTo: input.assignedToId,
      dueDate: input.dueDate
    });

    return task;
  }

  /**
   * Create task from template
   */
  async createFromTemplate(
    templateId: string, 
    overrides: Partial<CreateTaskInput>,
    userId: string
  ): Promise<Task> {
    const template = await db.taskTemplate.findUnique({
      where: { id: templateId }
    });

    if (!template || !template.isActive) {
      throw new NotFoundError('Task template', templateId);
    }

    // Calculate due date from template
    let dueDate = overrides.dueDate;
    if (!dueDate && template.dueInDays) {
      dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + template.dueInDays);
    }

    return this.createTask({
      title: overrides.title || template.title,
      description: overrides.description || template.templateDescription || undefined,
      type: template.type,
      priority: template.priority,
      estimatedHours: template.estimatedHours || undefined,
      assignedToId: overrides.assignedToId,
      dueDate,
      ...overrides
    }, userId);
  }

  /**
   * Get task by ID
   */
  async getTaskById(id: string): Promise<Task & { comments: TaskComment[] }> {
    const task = await db.task.findUnique({
      where: { id },
      include: {
        comments: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' }
        },
        attachments: true,
        assignedTo: { select: { id: true, name: true, email: true } }
      }
    });

    assertExists(task, 'Task', id);
    return task;
  }

  /**
   * Get tasks with filtering
   */
  async getTasks(
    filter: TaskFilter,
    page: number = 1,
    limit: number = 20
  ): Promise<{ data: Task[]; total: number }> {
    const where: Record<string, unknown> = {};

    if (filter.status) {
      where.status = Array.isArray(filter.status) 
        ? { in: filter.status } 
        : filter.status;
    }

    if (filter.priority) {
      where.priority = Array.isArray(filter.priority) 
        ? { in: filter.priority } 
        : filter.priority;
    }

    if (filter.assignedToId) {
      where.assignedToId = Array.isArray(filter.assignedToId) 
        ? { in: filter.assignedToId } 
        : filter.assignedToId;
    }

    if (filter.type) {
      where.type = Array.isArray(filter.type) 
        ? { in: filter.type } 
        : filter.type;
    }

    if (filter.leadId) where.leadId = filter.leadId;
    if (filter.bookingId) where.bookingId = filter.bookingId;

    if (filter.dueFrom || filter.dueTo) {
      where.dueDate = {
        ...(filter.dueFrom && { gte: filter.dueFrom }),
        ...(filter.dueTo && { lte: filter.dueTo })
      };
    }

    if (filter.search) {
      where.OR = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } }
      ];
    }

    const [data, total] = await Promise.all([
      db.task.findMany({
        where,
        include: {
          assignedTo: { select: { id: true, name: true } }
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [
          { priority: 'desc' },
          { dueDate: 'asc' }
        ]
      }),
      db.task.count({ where })
    ]);

    return { data, total };
  }

  /**
   * Update task
   */
  async updateTask(id: string, input: UpdateTaskInput, userId: string): Promise<Task> {
    const existingTask = await db.task.findUnique({ where: { id } });
    assertExists(existingTask, 'Task', id);

    const updateData: Record<string, unknown> = { ...input };

    // Handle status changes
    if (input.status === 'COMPLETED' && existingTask.status !== 'COMPLETED') {
      updateData.completedAt = new Date();
      updateData.progress = 100;
    }

    const task = await db.task.update({
      where: { id },
      data: updateData
    });

    // Emit event
    await eventBus.emit('task.updated', {
      taskId: id,
      changes: input,
      previousStatus: existingTask.status
    });

    return task;
  }

  /**
   * Add comment to task
   */
  async addComment(taskId: string, userId: string, comment: string): Promise<TaskComment> {
    const task = await db.task.findUnique({ where: { id: taskId } });
    assertExists(task, 'Task', taskId);

    return db.taskComment.create({
      data: {
        taskId,
        userId,
        comment
      }
    });
  }

  /**
   * Get tasks due today
   */
  async getTasksDueToday(userId?: string): Promise<Task[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return db.task.findMany({
      where: {
        status: { not: 'COMPLETED' },
        dueDate: { gte: today, lt: tomorrow },
        ...(userId && { assignedToId: userId })
      },
      orderBy: { priority: 'desc' }
    });
  }

  /**
   * Get overdue tasks
   */
  async getOverdueTasks(userId?: string): Promise<Task[]> {
    return db.task.findMany({
      where: {
        status: { notIn: ['COMPLETED', 'CANCELLED'] },
        dueDate: { lt: new Date() },
        ...(userId && { assignedToId: userId })
      },
      orderBy: [
        { dueDate: 'asc' },
        { priority: 'desc' }
      ]
    });
  }

  /**
   * Get task statistics
   */
  async getStatistics(userId?: string): Promise<TaskStatistics> {
    const where = userId ? { assignedToId: userId } : {};

    const [total, pending, inProgress, completed, overdue] = await Promise.all([
      db.task.count({ where }),
      db.task.count({ where: { ...where, status: 'PENDING' } }),
      db.task.count({ where: { ...where, status: 'IN_PROGRESS' } }),
      db.task.count({ where: { ...where, status: 'COMPLETED' } }),
      db.task.count({
        where: {
          ...where,
          status: { notIn: ['COMPLETED', 'CANCELLED'] },
          dueDate: { lt: new Date() }
        }
      })
    ]);

    return { total, pending, inProgress, completed, overdue };
  }

  /**
   * Create recurring task instances
   */
  async createRecurringTasks(): Promise<{ created: number }> {
    const recurringTasks = await db.task.findMany({
      where: {
        isRecurring: true,
        status: 'COMPLETED',
        recurrenceEnd: { gte: new Date() }
      }
    });

    let created = 0;
    for (const task of recurringTasks) {
      const nextDueDate = this.calculateNextDueDate(
        task.dueDate!,
        task.recurrencePattern!
      );

      if (nextDueDate && (!task.recurrenceEnd || nextDueDate <= task.recurrenceEnd)) {
        await db.task.create({
          data: {
            title: task.title,
            description: task.description,
            type: task.type,
            assignedToId: task.assignedToId,
            priority: task.priority,
            dueDate: nextDueDate,
            isRecurring: true,
            recurrencePattern: task.recurrencePattern,
            recurrenceEnd: task.recurrenceEnd
          }
        });
        created++;
      }
    }

    return { created };
  }

  private calculateNextDueDate(currentDue: Date, pattern: string): Date | null {
    const next = new Date(currentDue);
    
    switch (pattern) {
      case 'DAILY':
        next.setDate(next.getDate() + 1);
        break;
      case 'WEEKLY':
        next.setDate(next.getDate() + 7);
        break;
      case 'MONTHLY':
        next.setMonth(next.getMonth() + 1);
        break;
      default:
        return null;
    }
    
    return next;
  }
}

export const taskService = new TaskService();
```

---

## 🌐 API Routes

### File: `src/app/api/tasks/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { taskService } from '@/services/task.service';
import { requireAuth } from '@/lib/auth/cookies';

// GET /api/tasks
export async function GET(request: NextRequest) {
  const user = await requireAuth(request);
  
  const searchParams = request.nextUrl.searchParams;
  
  const filter = {
    status: searchParams.get('status')?.split(','),
    priority: searchParams.get('priority')?.split(','),
    assignedToId: searchParams.get('assignedToId')?.split(','),
    type: searchParams.get('type')?.split(','),
    leadId: searchParams.get('leadId'),
    bookingId: searchParams.get('bookingId'),
    search: searchParams.get('search') || undefined
  };
  
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  
  const result = await taskService.getTasks(filter, page, limit);
  
  return NextResponse.json(result);
}

// POST /api/tasks
export async function POST(request: NextRequest) {
  const user = await requireAuth(request);
  const body = await request.json();
  
  const task = await taskService.createTask(body, user.id);
  
  return NextResponse.json(task, { status: 201 });
}
```

### File: `src/app/api/tasks/[id]/route.ts`

```typescript
// GET /api/tasks/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAuth(request);
  const { id } = await params;
  
  const task = await taskService.getTaskById(id);
  return NextResponse.json(task);
}

// PUT /api/tasks/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth(request);
  const { id } = await params;
  const body = await request.json();
  
  const task = await taskService.updateTask(id, body, user.id);
  return NextResponse.json(task);
}
```

---

## 📊 Task Dashboard Component

```tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

const PRIORITY_COLORS = {
  LOW: 'bg-gray-100 text-gray-700',
  MEDIUM: 'bg-blue-100 text-blue-700',
  HIGH: 'bg-orange-100 text-orange-700',
  URGENT: 'bg-red-100 text-red-700'
};

const STATUS_COLORS = {
  PENDING: 'bg-yellow-500',
  IN_PROGRESS: 'bg-blue-500',
  COMPLETED: 'bg-green-500',
  CANCELLED: 'bg-gray-500'
};

export default function TaskDashboard() {
  const [tasks, setTasks] = useState([]);
  const [statistics, setStatistics] = useState(null);

  useEffect(() => {
    fetchTasks();
    fetchStatistics();
  }, []);

  const fetchTasks = async () => {
    const response = await fetch('/api/tasks?status=PENDING,IN_PROGRESS');
    const data = await response.json();
    setTasks(data.data || []);
  };

  const fetchStatistics = async () => {
    const response = await fetch('/api/tasks/statistics');
    const data = await response.json();
    setStatistics(data);
  };

  return (
    <div className="space-y-6 p-6">
      {/* Statistics */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Total Tasks</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{statistics?.total || 0}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Pending</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-yellow-600">{statistics?.pending || 0}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">In Progress</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-blue-600">{statistics?.inProgress || 0}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Overdue</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-red-600">{statistics?.overdue || 0}</div></CardContent>
        </Card>
      </div>

      {/* Task List */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>My Tasks</CardTitle>
            <Button>Create Task</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {tasks.map((task: any) => (
              <div key={task.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-medium">{task.title}</h3>
                  <div className="flex gap-2">
                    <Badge className={PRIORITY_COLORS[task.priority]}>{task.priority}</Badge>
                    <Badge className={STATUS_COLORS[task.status]}>{task.status}</Badge>
                  </div>
                </div>
                {task.description && (
                  <p className="text-sm text-gray-600 mb-2">{task.description}</p>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">
                    Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}
                  </span>
                  {task.progress > 0 && (
                    <div className="flex items-center gap-2">
                      <Progress value={task.progress} className="w-24" />
                      <span className="text-sm">{task.progress}%</span>
                    </div>
                  )}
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

## 📝 Usage Examples

### Create Task

```typescript
// Create follow-up task
const task = await taskService.createTask({
  title: 'Follow up with customer',
  description: 'Discuss payment schedule for booking',
  type: 'FOLLOW_UP',
  assignedToId: 'user_123',
  bookingId: 'booking_456',
  dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days
  priority: 'HIGH'
}, userId);
```

### Create from Template

```typescript
// Use template for document collection task
const task = await taskService.createFromTemplate(
  'template_doc_collection',
  { customerId: 'cust_123' },
  userId
);
```

### Update Task Progress

```typescript
// Update task progress
await taskService.updateTask('task_123', {
  status: 'IN_PROGRESS',
  progress: 50
}, userId);
```

### Get Overdue Tasks

```typescript
// Get all overdue tasks for a user
const overdueTasks = await taskService.getOverdueTasks('user_123');
```
