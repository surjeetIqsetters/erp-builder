# Authentication & Authorization

## 📋 Overview

The Real Estate ERP implements enterprise-grade authentication using **JWT tokens with HttpOnly cookies** and a comprehensive **Role-Based Access Control (RBAC)** system.

### Features
- Secure JWT-based authentication
- HttpOnly cookies (no localStorage for tokens)
- Access & Refresh token rotation
- Multi-role support with role selection
- 70+ granular permissions
- Session management
- Rate limiting on auth endpoints

---

## 🔐 Authentication Flow

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Login      │────▶│   Validate   │────▶│   Generate   │
│   Form       │     │   Password   │     │   JWT Token  │
└──────────────┘     └──────────────┘     └──────────────┘
                                                 │
                                                 ▼
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Dashboard  │◀────│   Set Cookie │◀────│   Get Roles  │
│   Access     │     │   HttpOnly   │     │   & Perms    │
└──────────────┘     └──────────────┘     └──────────────┘
```

### Token Types

| Token Type | Lifetime | Storage | Purpose |
|------------|----------|---------|---------|
| Access Token | 15 minutes | HttpOnly Cookie | API authentication |
| Refresh Token | 7 days | HttpOnly Cookie | Token renewal |

---

## 🗄️ Database Schema

### Prisma Model: `User`

```prisma
model User {
  id                  String    @id @default(cuid())
  email               String    @unique
  name                String
  phone               String?
  passwordHash        String    @map("password_hash")
  
  // Account Status
  isActive            Boolean   @default(true) @map("is_active")
  emailVerified       DateTime? @map("email_verified")
  phoneVerified       DateTime? @map("phone_verified")
  twoFactorEnabled    Boolean   @default(false) @map("two_factor_enabled")
  
  // Security
  failedLoginCount    Int       @default(0) @map("failed_login_count")
  lockedUntil         DateTime? @map("locked_until")
  lastLoginAt         DateTime? @map("last_login_at")
  
  createdAt           DateTime  @default(now()) @map("created_at")
  updatedAt           DateTime  @updatedAt @map("updated_at")
  
  // Relations
  userRoles           UserRole[]
  sessions            Session[]
  refreshTokens       RefreshToken[]
  auditLogs           AuditLog[]
  
  @@map("users")
}
```

### Prisma Model: `Session`

```prisma
model Session {
  id                  String    @id @default(cuid())
  userId              String    @map("user_id")
  tokenHash           String    @map("token_hash")
  
  // Session Info
  ipAddress           String?   @map("ip_address")
  userAgent           String?   @map("user_agent")
  deviceId            String?   @map("device_id")
  deviceName          String?   @map("device_name")
  
  // Current Role Context
  currentRoleId       String?   @map("current_role_id")
  currentRoleCode     String?   @map("current_role_code")
  
  // Timing
  expiresAt           DateTime  @map("expires_at")
  lastActivityAt      DateTime  @default(now()) @map("last_activity_at")
  createdAt           DateTime  @default(now()) @map("created_at")
  
  // Relations
  user                User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
  @@index([tokenHash])
  @@map("sessions")
}
```

### Prisma Model: `Role`

```prisma
model Role {
  id                  String    @id @default(cuid())
  code                String    @unique          // e.g., SALES_MANAGER
  name                String                       // e.g., Sales Manager
  type                String                       // INTERNAL, EXTERNAL_PARTNER, CUSTOMER
  level               Int       @default(10)      // 1 = highest authority
  description         String?
  
  isActive            Boolean   @default(true) @map("is_active")
  isSystem            Boolean   @default(false) @map("is_system")
  
  createdAt           DateTime  @default(now()) @map("created_at")
  updatedAt           DateTime  @updatedAt @map("updated_at")
  
  // Relations
  rolePermissions    RolePermission[]
  userRoles           UserRole[]
  
  @@map("roles")
}
```

### Prisma Model: `Permission`

```prisma
model Permission {
  id                  String    @id @default(cuid())
  code                String    @unique          // e.g., LEAD_CREATE
  name                String
  category            String                       // e.g., LEADS, BOOKINGS
  description         String?
  
  createdAt           DateTime  @default(now()) @map("created_at")
  
  // Relations
  rolePermissions    RolePermission[]
  
  @@map("permissions")
}
```

---

## 📦 JWT Token Structure

### File: `src/lib/auth/jwt.ts`

```typescript
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

// JWT Configuration
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const JWT_EXPIRES_IN = '15m';
const JWT_REFRESH_EXPIRES_IN = '7d';

export interface JwtPayload {
  userId: string;
  email: string;
  name: string;
  roleId: string;
  roleCode: string;
  roleType: string;
  permissions: string[];
  sessionId: string;
  iat: number;
  exp: number;
}

/**
 * Generate access and refresh token pair
 */
export function generateTokenPair(
  user: User,
  role: Role,
  permissions: string[],
  sessionId: string
): TokenPair {
  const payload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    roleId: role.id,
    roleCode: role.code,
    roleType: role.type,
    permissions,
    sessionId,
  };

  const accessToken = jwt.sign(
    { ...payload, type: 'access' },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    { userId: user.id, sessionId, type: 'refresh' },
    JWT_REFRESH_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRES_IN }
  );

  return { accessToken, refreshToken };
}

/**
 * Verify and decode access token
 */
export function verifyAccessToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}
```

---

## 🔧 Cookie Management

### File: `src/lib/auth/cookies.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';

// Cookie Names
export const AUTH_COOKIES = {
  accessToken: 'erp_access_token',
  refreshToken: 'erp_refresh_token',
} as const;

// Cookie Configuration
const COOKIE_CONFIG = {
  accessToken: {
    name: AUTH_COOKIES.accessToken,
    maxAge: 15 * 60, // 15 minutes
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  },
  refreshToken: {
    name: AUTH_COOKIES.refreshToken,
    maxAge: 7 * 24 * 60 * 60, // 7 days
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  },
};

/**
 * Set auth cookies on response
 */
export function setAuthCookies(
  response: NextResponse,
  accessToken: string,
  refreshToken: string,
  rememberMe: boolean = false
): void {
  response.cookies.set({
    name: COOKIE_CONFIG.accessToken.name,
    value: accessToken,
    maxAge: rememberMe ? COOKIE_CONFIG.accessToken.maxAge * 4 : COOKIE_CONFIG.accessToken.maxAge,
    httpOnly: COOKIE_CONFIG.accessToken.httpOnly,
    secure: COOKIE_CONFIG.accessToken.secure,
    sameSite: COOKIE_CONFIG.accessToken.sameSite,
    path: COOKIE_CONFIG.accessToken.path,
  });
  
  response.cookies.set({
    name: COOKIE_CONFIG.refreshToken.name,
    value: refreshToken,
    maxAge: rememberMe ? COOKIE_CONFIG.refreshToken.maxAge * 4 : COOKIE_CONFIG.refreshToken.maxAge,
    httpOnly: COOKIE_CONFIG.refreshToken.httpOnly,
    secure: COOKIE_CONFIG.refreshToken.secure,
    sameSite: COOKIE_CONFIG.refreshToken.sameSite,
    path: COOKIE_CONFIG.refreshToken.path,
  });
}

/**
 * Clear auth cookies (logout)
 */
export function clearAuthCookies(response: NextResponse): void {
  response.cookies.delete(AUTH_COOKIES.accessToken);
  response.cookies.delete(AUTH_COOKIES.refreshToken);
}

/**
 * Get access token from request
 */
export function getAccessToken(request: NextRequest): string | null {
  // Try cookie first (preferred)
  const cookieToken = request.cookies.get(AUTH_COOKIES.accessToken)?.value;
  if (cookieToken) return cookieToken;
  
  // Fallback to Authorization header for API clients
  const authHeader = request.headers.get('authorization');
  return extractBearerToken(authHeader);
}
```

---

## 🌐 API Routes

### Login Endpoint

**File:** `src/app/api/v1/auth/login/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyPassword } from '@/lib/auth/password';
import { generateTokenPair, hashToken } from '@/lib/auth/jwt';
import { setAuthCookies } from '@/lib/auth/cookies';

export async function POST(request: NextRequest) {
  const { email, password, deviceId, deviceName, rememberMe } = await request.json();
  
  // 1. Validate input
  if (!email || !password) {
    return NextResponse.json({ 
      error: 'Email and password are required' 
    }, { status: 400 });
  }
  
  // 2. Rate limiting (5 attempts per minute)
  // ... rate limit check
  
  // 3. Find user with roles
  const user = await db.user.findUnique({
    where: { email: email.toLowerCase() },
    include: {
      userRoles: {
        where: { isActive: true },
        include: {
          role: {
            include: {
              rolePermissions: {
                include: { permission: true }
              }
            }
          }
        }
      }
    }
  });
  
  // 4. Verify credentials
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json({ 
      error: 'Invalid credentials' 
    }, { status: 401 });
  }
  
  // 5. Check account lock
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return NextResponse.json({ 
      error: 'Account locked',
      retryAfter: Math.ceil((user.lockedUntil.getTime() - Date.now()) / 1000)
    }, { status: 423 });
  }
  
  // 6. Multi-role selection
  if (user.userRoles.length > 1) {
    return NextResponse.json({
      requiresRoleSelection: true,
      availableRoles: user.userRoles.map(ur => ({
        id: ur.role.id,
        code: ur.role.code,
        name: ur.role.name,
        type: ur.role.type
      }))
    });
  }
  
  // 7. Create session
  const session = await db.session.create({
    data: {
      userId: user.id,
      tokenHash: '',
      ipAddress: request.headers.get('x-forwarded-for'),
      userAgent: request.headers.get('user-agent'),
      deviceId,
      deviceName,
      currentRoleId: user.userRoles[0].roleId,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
    }
  });
  
  // 8. Generate tokens
  const tokens = generateTokenPair(user, role, permissions, session.id);
  
  // 9. Update session with token hash
  await db.session.update({
    where: { id: session.id },
    data: { tokenHash: hashToken(tokens.accessToken) }
  });
  
  // 10. Create response with HttpOnly cookies
  const response = NextResponse.json({ success: true, user });
  setAuthCookies(response, tokens.accessToken, tokens.refreshToken, rememberMe);
  
  return response;
}
```

### Refresh Token Endpoint

**File:** `src/app/api/v1/auth/refresh/route.ts`

```typescript
export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get('erp_refresh_token')?.value;
  
  if (!refreshToken) {
    return NextResponse.json({ error: 'No refresh token' }, { status: 401 });
  }
  
  // Verify refresh token
  const payload = verifyRefreshToken(refreshToken);
  if (!payload) {
    return NextResponse.json({ error: 'Invalid refresh token' }, { status: 401 });
  }
  
  // Get session and user
  const session = await db.session.findUnique({
    where: { id: payload.sessionId }
  });
  
  // Generate new tokens
  const tokens = generateTokenPair(user, role, permissions, session.id);
  
  const response = NextResponse.json({ success: true });
  setAuthCookies(response, tokens.accessToken, tokens.refreshToken);
  
  return response;
}
```

### Logout Endpoint

**File:** `src/app/api/v1/auth/logout/route.ts`

```typescript
export async function POST(request: NextRequest) {
  // Invalidate session
  const token = getAccessToken(request);
  if (token) {
    const payload = verifyAccessToken(token);
    if (payload) {
      await db.session.delete({ where: { id: payload.sessionId } });
    }
  }
  
  const response = NextResponse.json({ success: true });
  clearAuthCookies(response);
  
  return response;
}
```

---

## 🛡️ Permission Checking

### Backend Permission Middleware

```typescript
// src/lib/middleware/permission.ts

export async function requirePermission(
  request: NextRequest,
  permission: string
): Promise<AuthenticatedUser> {
  const user = await requireAuth(request);
  
  if (!user.permissions.includes(permission)) {
    throw new ForbiddenError(`Missing permission: ${permission}`);
  }
  
  return user;
}

// Usage in API route
export async function POST(request: NextRequest) {
  const user = await requirePermission(request, 'LEAD_CREATE');
  // ... create lead
}
```

### Frontend Permission Hook

```typescript
// src/hooks/useRoleAccess.ts

export function usePermissions() {
  const { user } = useAuth();
  
  const hasPermission = (permission: string): boolean => {
    return user?.permissions?.includes(permission) ?? false;
  };
  
  const hasAnyPermission = (permissions: string[]): boolean => {
    return permissions.some(p => hasPermission(p));
  };
  
  const hasAllPermissions = (permissions: string[]): boolean => {
    return permissions.every(p => hasPermission(p));
  };
  
  return { hasPermission, hasAnyPermission, hasAllPermissions };
}
```

---

## 👥 Role Hierarchy

### Role Types

| Type | Description | Examples |
|------|-------------|----------|
| INTERNAL | Company employees | SUPER_ADMIN, SALES_MANAGER, ACCOUNTANT |
| EXTERNAL_PARTNER | External partners | CHANNEL_PARTNER, VENDOR |
| CUSTOMER | End customers | PROSPECTIVE_BUYER, BOOKED_CUSTOMER |

### Role Levels

| Level | Role | Description |
|-------|------|-------------|
| 1 | SUPER_ADMIN | Full system access |
| 2 | MANAGING_DIRECTOR | Executive oversight |
| 3 | SALES_DIRECTOR, FINANCE_MANAGER | Department heads |
| 4 | SALES_MANAGER, LEGAL_MANAGER | Team managers |
| 5 | TEAM_LEADER, SUPPORT_LEAD | Team leads |
| 6 | SALES_EXECUTIVE, ACCOUNTANT | Individual contributors |
| 7 | TELECALLER, SUPPORT_EXECUTIVE | Entry level |
| 10 | CUSTOMER, VENDOR | External users |

---

## 🔒 Security Features

### Account Lockout
- 5 failed login attempts triggers 15-minute lock
- Automatic unlock after lock period
- Admin can manually unlock

### Rate Limiting
- Auth endpoints: 5 requests per minute per IP
- Write endpoints: 30 requests per minute
- Read endpoints: 200 requests per minute

### Session Management
- One active session per device
- Session activity tracking
- Automatic session cleanup

### Password Requirements
- Minimum 8 characters
- Requires uppercase, lowercase, number
- Bcrypt hashing with salt

---

## 📝 Usage Examples

### Login Request

```typescript
// Frontend
const login = async (email: string, password: string) => {
  const response = await fetch('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, rememberMe: true })
  });
  
  // Tokens are automatically set in HttpOnly cookies
  const data = await response.json();
  return data;
};
```

### Authenticated API Request

```typescript
// Frontend - cookies are sent automatically
const fetchLeads = async () => {
  const response = await fetch('/api/leads', {
    credentials: 'include' // Include cookies
  });
  return response.json();
};
```

### Check Permission in Component

```tsx
import { usePermissions } from '@/hooks/useRoleAccess';

function LeadActions({ leadId }: { leadId: string }) {
  const { hasPermission } = usePermissions();
  
  return (
    <div>
      {hasPermission('LEAD_EDIT') && (
        <Button onClick={() => editLead(leadId)}>Edit</Button>
      )}
      {hasPermission('LEAD_DELETE') && (
        <Button variant="destructive" onClick={() => deleteLead(leadId)}>
          Delete
        </Button>
      )}
    </div>
  );
}
```
