# ADR-001: Authentication Strategy

## Status

**Accepted** - Implemented

## Context

The Real Estate ERP system requires secure authentication for multiple user types accessing the platform from different roles:

- **Internal Users**: Sales executives, managers, finance team, legal team, site engineers
- **External Users**: Customers, channel partners, vendors
- **Administrators**: Tenant admins, super admins

### Requirements

1. Support for 15+ distinct user roles
2. Multi-tenant data isolation
3. Session management across devices
4. Role-based access control (RBAC)
5. Secure API authentication
6. Password reset and account recovery
7. Account lockout after failed attempts

## Decision

We will implement **JWT-based authentication with refresh tokens** using a custom authentication system built on NextAuth.js v4.

### Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    AUTHENTICATION FLOW                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. Login                                                       │
│     POST /api/v1/auth/login                                     │
│     └── Validate credentials                                    │
│     └── Check account status (locked, active)                   │
│     └── Generate Access Token (15 min expiry)                   │
│     └── Generate Refresh Token (7 days expiry)                  │
│     └── Store refresh token in database                         │
│                                                                 │
│  2. API Access                                                  │
│     Authorization: Bearer <access_token>                        │
│     └── Validate JWT signature                                  │
│     └── Check token expiry                                      │
│     └── Extract user context (id, role, tenant)                 │
│     └── Check permissions                                       │
│                                                                 │
│  3. Token Refresh                                               │
│     POST /api/v1/auth/refresh                                   │
│     └── Validate refresh token                                  │
│     └── Check if token is revoked                               │
│     └── Issue new access token                                  │
│                                                                 │
│  4. Logout                                                      │
│     POST /api/v1/auth/logout                                    │
│     └── Revoke refresh token                                    │
│     └── Clear session                                           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Token Structure

**Access Token (JWT)**
```json
{
  "sub": "user_123",
  "email": "user@example.com",
  "role": "sales_executive",
  "tenantId": "tenant_456",
  "permissions": ["leads.view_own", "leads.create", "bookings.view_own"],
  "iat": 1234567890,
  "exp": 1234568790
}
```

**Refresh Token**
- Stored in `RefreshToken` table
- Hashed for security
- Includes device info and IP address
- Can be revoked individually or all sessions

### Database Schema

```prisma
model User {
  id            String   @id @default(cuid())
  email         String   @unique
  passwordHash  String
  isActive      Boolean  @default(true)
  lockedUntil   DateTime?
  failedAttempts Int    @default(0)
  // ... other fields
  sessions      Session[]
  refreshTokens RefreshToken[]
}

model Session {
  id           String   @id @default(cuid())
  userId       String
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  token        String   @unique
  expiresAt    DateTime
  userAgent    String?
  ipAddress    String?
  createdAt    DateTime @default(now())
}

model RefreshToken {
  id           String   @id @default(cuid())
  userId       String
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  tokenHash    String   @unique
  expiresAt    DateTime
  revoked      Boolean  @default(false)
  revokedAt    DateTime?
  deviceInfo   String?
  ipAddress    String?
  createdAt    DateTime @default(now())
}
```

### Security Measures

1. **Password Security**
   - Bcrypt hashing with salt rounds of 12
   - Password strength requirements (8+ chars, mixed case, numbers, special)
   - Password history to prevent reuse

2. **Account Protection**
   - Account lockout after 5 failed attempts
   - 30-minute lockout duration
   - Email notification on lockout

3. **Token Security**
   - Short-lived access tokens (15 minutes)
   - HTTP-only, Secure cookies for token storage
   - Refresh token rotation on each use
   - Token revocation on password change

4. **Session Management**
   - One active session per device
   - Session listing for user awareness
   - Remote session termination

## Alternatives Considered

### 1. Session-based Authentication (Cookies Only)

**Pros:**
- Simpler to implement
- Automatic token handling by browser

**Cons:**
- Requires sticky sessions for scaling
- CSRF vulnerability concerns
- Limited mobile app support

**Decision:** Rejected - Doesn't support API-first approach needed for future mobile apps

### 2. OAuth 2.0 / Third-Party Auth (Firebase, Auth0)

**Pros:**
- Managed service, less maintenance
- Built-in security features
- Social login support

**Cons:**
- External dependency
- Cost at scale
- Limited customization for RBAC
- Tenant isolation complexity

**Decision:** Rejected - Need fine-grained control over permissions and multi-tenant isolation

### 3. API Key Authentication

**Pros:**
- Simple for server-to-server
- No session management

**Cons:**
- No user context
- Not suitable for web applications
- No fine-grained permissions

**Decision:** Rejected - Not suitable for user-facing applications

## Consequences

### Positive

1. **Stateless Backend**: Access tokens contain all necessary context, enabling horizontal scaling
2. **Mobile Ready**: JWT tokens work seamlessly with mobile applications
3. **Fine-grained Permissions**: Token includes user permissions for quick authorization
4. **Multi-tenancy Support**: Tenant ID in token enables data isolation
5. **Session Management**: Users can view and revoke sessions

### Negative

1. **Token Revocation Complexity**: Revoking JWT requires refresh token invalidation
2. **Token Size**: Including permissions increases token size
3. **Clock Synchronization**: JWT validation requires synchronized server clocks

### Mitigations

1. **Token Revocation**: Implement token blacklist in Redis for immediate revocation
2. **Token Size**: Use permission IDs instead of full permission names
3. **Clock Sync**: Use NTP synchronization across all servers

## Implementation Details

### Authentication Middleware

```typescript
// lib/auth/middleware.ts
export async function withAuth<T>(
  request: NextRequest,
  handler: (req: AuthenticatedRequest) => Promise<T>
): Promise<T> {
  const token = extractBearerToken(request);
  
  if (!token) {
    throw new UnauthorizedError('No token provided');
  }
  
  const decoded = verifyAccessToken(token);
  
  if (decoded.exp < Date.now() / 1000) {
    throw new TokenExpiredError();
  }
  
  const user = await userRepository.findById(decoded.sub);
  
  if (!user || !user.isActive) {
    throw new UnauthorizedError('User not found or inactive');
  }
  
  const authenticatedRequest = request as AuthenticatedRequest;
  authenticatedRequest.user = {
    id: user.id,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
    permissions: decoded.permissions,
  };
  
  return handler(authenticatedRequest);
}
```

### Permission Middleware

```typescript
// lib/auth/permissions.ts
export function withPermission(required: PermissionCheck) {
  return async (
    req: AuthenticatedRequest,
    handler: () => Promise<NextResponse>
  ) => {
    const hasPermission = checkPermissions(req.user.permissions, required);
    
    if (!hasPermission) {
      throw new InsufficientPermissionsError(required);
    }
    
    return handler();
  };
}
```

## References

- [JWT.io - JSON Web Tokens](https://jwt.io/)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [NextAuth.js Documentation](https://next-auth.js.org/)

---

*Last Updated: 2024*
*Authors: Architecture Team*
