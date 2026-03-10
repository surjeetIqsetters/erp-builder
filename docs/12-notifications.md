# Notification System

## 📋 Overview

The Notification System provides multi-channel notification capabilities including in-app notifications, email, and SMS.

### Features
- Multi-channel notifications (In-app, Email, SMS)
- Real-time notifications via WebSocket
- Notification preferences
- Notification templates
- Bulk notifications
- Notification history

---

## 🗄️ Database Schema

### Prisma Model: `Notification`

```prisma
model Notification {
  id                    String    @id @default(cuid())
  
  // Recipient
  userId                String    @map("user_id")
  
  // Content
  title                 String
  message               String
  type                  String    // INFO, WARNING, SUCCESS, ERROR, REMINDER
  category              String    // LEAD, BOOKING, PAYMENT, SYSTEM, TASK
  
  // Reference
  referenceType         String?   @map("reference_type")  // LEAD, BOOKING, PAYMENT, etc.
  referenceId           String?   @map("reference_id")
  
  // Action
  actionUrl             String?   @map("action_url")
  actionText            String?   @map("action_text")
  
  // Status
  isRead                Boolean   @default(false) @map("is_read")
  readAt                DateTime? @map("read_at")
  
  // Delivery
  channels              String    // JSON array: ["IN_APP", "EMAIL", "SMS"]
  emailSent             Boolean   @default(false) @map("email_sent")
  emailSentAt           DateTime? @map("email_sent_at")
  smsSent               Boolean   @default(false) @map("sms_sent")
  smsSentAt             DateTime? @map("sms_sent_at")
  
  // Priority
  priority              String    @default("NORMAL") // LOW, NORMAL, HIGH, URGENT
  
  // Expiry
  expiresAt             DateTime? @map("expires_at")
  
  createdAt             DateTime  @default(now()) @map("created_at")
  
  // Relations
  user                  User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
  @@index([isRead])
  @@index([category])
  @@map("notifications")
}
```

### Prisma Model: `NotificationPreference`

```prisma
model NotificationPreference {
  id                    String    @id @default(cuid())
  userId                String    @map("user_id")
  
  // Category Preferences
  category              String
  
  // Channel Preferences
  inAppEnabled          Boolean   @default(true) @map("in_app_enabled")
  emailEnabled          Boolean   @default(true) @map("email_enabled")
  smsEnabled            Boolean   @default(false) @map("sms_enabled")
  
  // Timing
  quietHoursStart       String?   @map("quiet_hours_start")  // "22:00"
  quietHoursEnd         String?   @map("quiet_hours_end")    // "08:00"
  
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  @@unique([userId, category])
  @@map("notification_preferences")
}
```

### Prisma Model: `NotificationTemplate`

```prisma
model NotificationTemplate {
  id                    String    @id @default(cuid())
  code                  String    @unique    // e.g., LEAD_ASSIGNED, PAYMENT_DUE
  
  // Content
  title                 String
  message               String    // Supports {{variable}} placeholders
  type                  String
  
  // Channel Templates
  emailSubject          String?   @map("email_subject")
  emailBody             String?   @map("email_body")
  smsTemplate           String?   @map("sms_template")
  
  // Variables
  variables             String?   // JSON array of variable names
  
  isActive              Boolean   @default(true) @map("is_active")
  
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  
  @@map("notification_templates")
}
```

---

## 📦 Service Layer

### File: `src/services/notification.service.ts`

```typescript
import { Notification } from '@prisma/client';
import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';

export interface SendNotificationInput {
  userId: string | string[];  // Single or multiple recipients
  title: string;
  message: string;
  type: 'INFO' | 'WARNING' | 'SUCCESS' | 'ERROR' | 'REMINDER';
  category: string;
  channels?: ('IN_APP' | 'EMAIL' | 'SMS')[];
  referenceType?: string;
  referenceId?: string;
  actionUrl?: string;
  actionText?: string;
  priority?: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  data?: Record<string, unknown>;
}

export class NotificationService {
  /**
   * Send notification
   */
  async send(input: SendNotificationInput): Promise<Notification | Notification[]> {
    const userIds = Array.isArray(input.userId) ? input.userId : [input.userId];
    const channels = input.channels || ['IN_APP'];

    const notifications = await Promise.all(
      userIds.map(async (userId) => {
        // Check user preferences
        const prefs = await this.getUserPreferences(userId, input.category);
        
        // Determine active channels based on preferences
        const activeChannels: string[] = [];
        if (prefs?.inAppEnabled !== false && channels.includes('IN_APP')) {
          activeChannels.push('IN_APP');
        }
        if (prefs?.emailEnabled !== false && channels.includes('EMAIL')) {
          activeChannels.push('EMAIL');
        }
        if (prefs?.smsEnabled === true && channels.includes('SMS')) {
          activeChannels.push('SMS');
        }

        const notification = await db.notification.create({
          data: {
            id: generateId('NOT'),
            userId,
            title: input.title,
            message: input.message,
            type: input.type,
            category: input.category,
            channels: JSON.stringify(activeChannels),
            referenceType: input.referenceType,
            referenceId: input.referenceId,
            actionUrl: input.actionUrl,
            actionText: input.actionText,
            priority: input.priority || 'NORMAL'
          }
        });

        // Deliver through each channel
        if (activeChannels.includes('EMAIL')) {
          await this.sendEmail(userId, input.title, input.message, input.data);
        }
        if (activeChannels.includes('SMS')) {
          await this.sendSMS(userId, input.message);
        }

        // Emit real-time event for in-app notifications
        if (activeChannels.includes('IN_APP')) {
          await eventBus.emit('notification.created', notification);
        }

        return notification;
      })
    );

    return Array.isArray(input.userId) ? notifications : notifications[0];
  }

  /**
   * Send notification from template
   */
  async sendFromTemplate(
    templateCode: string,
    userId: string | string[],
    variables: Record<string, string>
  ): Promise<Notification | Notification[]> {
    const template = await db.notificationTemplate.findUnique({
      where: { code: templateCode }
    });

    if (!template || !template.isActive) {
      throw new Error(`Template not found: ${templateCode}`);
    }

    // Replace variables in content
    const title = this.replaceVariables(template.title, variables);
    const message = this.replaceVariables(template.message, variables);

    return this.send({
      userId,
      title,
      message,
      type: template.type as any,
      category: template.code.split('_')[0],
      channels: ['IN_APP', 'EMAIL']
    });
  }

  /**
   * Get notifications for user
   */
  async getNotifications(
    userId: string,
    options?: {
      unreadOnly?: boolean;
      category?: string;
      limit?: number;
    }
  ): Promise<Notification[]> {
    return db.notification.findMany({
      where: {
        userId,
        ...(options?.unreadOnly && { isRead: false }),
        ...(options?.category && { category: options.category }),
        OR: [
          { expiresAt: null },
          { expiresAt: { gte: new Date() } }
        ]
      },
      orderBy: [
        { priority: 'desc' },
        { createdAt: 'desc' }
      ],
      take: options?.limit || 50
    });
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<Notification> {
    return db.notification.update({
      where: { id: notificationId },
      data: {
        isRead: true,
        readAt: new Date()
      }
    });
  }

  /**
   * Mark all as read for user
   */
  async markAllAsRead(userId: string): Promise<{ count: number }> {
    const result = await db.notification.updateMany({
      where: {
        userId,
        isRead: false
      },
      data: {
        isRead: true,
        readAt: new Date()
      }
    });

    return { count: result.count };
  }

  /**
   * Get unread count
   */
  async getUnreadCount(userId: string): Promise<number> {
    return db.notification.count({
      where: {
        userId,
        isRead: false,
        OR: [
          { expiresAt: null },
          { expiresAt: { gte: new Date() } }
        ]
      }
    });
  }

  /**
   * Get user preferences for category
   */
  private async getUserPreferences(userId: string, category: string) {
    return db.notificationPreference.findUnique({
      where: {
        userId_category: { userId, category }
      }
    });
  }

  /**
   * Replace variables in template
   */
  private replaceVariables(template: string, variables: Record<string, string>): string {
    return template.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] || '');
  }

  /**
   * Send email
   */
  private async sendEmail(userId: string, subject: string, body: string, data?: Record<string, unknown>) {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { email: true, name: true }
    });

    if (!user?.email) return;

    // Use email service
    await eventBus.emit('email.send', {
      to: user.email,
      subject,
      body,
      data: { name: user.name, ...data }
    });
  }

  /**
   * Send SMS
   */
  private async sendSMS(userId: string, message: string) {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { phone: true }
    });

    if (!user?.phone) return;

    await eventBus.emit('sms.send', {
      to: user.phone,
      message
    });
  }
}

export const notificationService = new NotificationService();
```

---

## 🌐 API Routes

```typescript
// GET /api/notifications
export async function GET(request: NextRequest) {
  const user = await requireAuth(request);
  
  const unreadOnly = searchParams.get('unread') === 'true';
  const category = searchParams.get('category');
  
  const notifications = await notificationService.getNotifications(user.id, {
    unreadOnly,
    category
  });
  
  return NextResponse.json(notifications);
}

// GET /api/notifications/count
export async function GET(request: NextRequest) {
  const user = await requireAuth(request);
  
  const count = await notificationService.getUnreadCount(user.id);
  
  return NextResponse.json({ count });
}

// POST /api/notifications/[id]/read
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth(request);
  const { id } = await params;
  
  const notification = await notificationService.markAsRead(id);
  return NextResponse.json(notification);
}

// POST /api/notifications/read-all
export async function POST(request: NextRequest) {
  const user = await requireAuth(request);
  
  const result = await notificationService.markAllAsRead(user.id);
  return NextResponse.json(result);
}
```

---

## 🖥️ Notification Center Component

```tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bell, Check, X } from 'lucide-react';

const TYPE_COLORS = {
  INFO: 'bg-blue-500',
  SUCCESS: 'bg-green-500',
  WARNING: 'bg-yellow-500',
  ERROR: 'bg-red-500',
  REMINDER: 'bg-purple-500'
};

const TYPE_ICONS = {
  INFO: 'ℹ️',
  SUCCESS: '✅',
  WARNING: '⚠️',
  ERROR: '❌',
  REMINDER: '🔔'
};

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    fetchNotifications();
    
    // Set up WebSocket for real-time notifications
    const ws = new WebSocket('ws://localhost:3003/?XTransformPort=3003');
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'notification') {
        fetchNotifications();
      }
    };

    return () => ws.close();
  }, []);

  const fetchNotifications = async () => {
    const response = await fetch('/api/notifications');
    const data = await response.json();
    setNotifications(data);
    
    const countRes = await fetch('/api/notifications/count');
    const countData = await countRes.json();
    setUnreadCount(countData.count);
  };

  const markAsRead = async (id: string) => {
    await fetch(`/api/notifications/${id}/read`, { method: 'POST' });
    fetchNotifications();
  };

  const markAllAsRead = async () => {
    await fetch('/api/notifications/read-all', { method: 'POST' });
    fetchNotifications();
  };

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(!isOpen)}
        className="relative"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Button>

      {isOpen && (
        <Card className="absolute right-0 top-12 w-96 z-50 shadow-lg">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg">Notifications</CardTitle>
              {unreadCount > 0 && (
                <Button variant="ghost" size="sm" onClick={markAllAsRead}>
                  Mark all read
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-96">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  No notifications
                </div>
              ) : (
                <div className="divide-y">
                  {notifications.map((notification: any) => (
                    <div
                      key={notification.id}
                      className={`p-4 hover:bg-gray-50 cursor-pointer ${
                        !notification.isRead ? 'bg-blue-50' : ''
                      }`}
                      onClick={() => markAsRead(notification.id)}
                    >
                      <div className="flex gap-3">
                        <span className="text-xl">
                          {TYPE_ICONS[notification.type]}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm">{notification.title}</p>
                          <p className="text-sm text-gray-600 truncate">
                            {notification.message}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            {formatRelativeTime(notification.createdAt)}
                          </p>
                        </div>
                        {!notification.isRead && (
                          <div className="w-2 h-2 bg-blue-500 rounded-full mt-2" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function formatRelativeTime(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}
```

---

## 📋 Notification Templates

| Code | Title | Description |
|------|-------|-------------|
| LEAD_ASSIGNED | New Lead Assigned | A lead has been assigned to you |
| LEAD_CONVERTED | Lead Converted! | Congratulations! Lead converted to booking |
| PAYMENT_DUE | Payment Due Reminder | Your payment is due soon |
| PAYMENT_RECEIVED | Payment Received | Thank you for your payment |
| SITE_VISIT_TOMORROW | Site Visit Tomorrow | Reminder for tomorrow's site visit |
| TASK_DUE | Task Due Today | Your task is due today |
| TICKET_UPDATED | Support Ticket Updated | Your ticket has been updated |

---

## 📝 Usage Examples

### Send Notification

```typescript
// Send notification to single user
await notificationService.send({
  userId: 'user_123',
  title: 'New Lead Assigned',
  message: 'Lead John Doe has been assigned to you',
  type: 'INFO',
  category: 'LEAD',
  channels: ['IN_APP', 'EMAIL'],
  referenceType: 'LEAD',
  referenceId: 'lead_456',
  actionUrl: '/leads/lead_456',
  priority: 'HIGH'
});
```

### Send from Template

```typescript
// Use template for consistent notifications
await notificationService.sendFromTemplate('LEAD_ASSIGNED', 'user_123', {
  leadName: 'John Doe',
  projectName: 'Sunset Heights',
  source: 'Website'
});
```

### Bulk Notification

```typescript
// Send to multiple users
await notificationService.send({
  userId: ['user_1', 'user_2', 'user_3'],
  title: 'System Maintenance',
  message: 'System will be down for maintenance tonight',
  type: 'WARNING',
  category: 'SYSTEM',
  channels: ['IN_APP', 'EMAIL']
});
```
