# Real Estate ERP - Security Model

## Overview

This document outlines the comprehensive security architecture for the Real Estate ERP platform.

---

## Security Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    SECURITY LAYERS                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Layer 1: Network Security                                      │
│  ├── HTTPS/TLS encryption                                      │
│  ├── DDoS protection (CloudFlare)                              │
│  ├── WAF (Web Application Firewall)                            │
│  └── Geographic restrictions                                   │
│                                                                 │
│  Layer 2: Application Security                                  │
│  ├── Input validation                                          │
│  ├── Output encoding                                           │
│  ├── CSRF protection                                           │
│  └── Security headers                                          │
│                                                                 │
│  Layer 3: Authentication                                        │
│  ├── JWT tokens                                                │
│  ├── Session management                                        │
│  ├── Multi-factor authentication (optional)                    │
│  └── Password policies                                         │
│                                                                 │
│  Layer 4: Authorization                                         │
│  ├── Role-based access control (RBAC)                          │
│  ├── Permission-based access                                   │
│  ├── Resource-level permissions                                │
│  └── Tenant isolation                                          │
│                                                                 │
│  Layer 5: Data Security                                         │
│  ├── Encryption at rest                                        │
│  ├── Encryption in transit                                     │
│  ├── PII protection                                            │
│  └── Data masking                                              │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Authentication

### Password Security

| Requirement | Implementation |
|-------------|----------------|
| Minimum Length | 8 characters |
| Complexity | Mix of upper, lower, numbers, special |
| Hashing Algorithm | bcrypt (12 rounds) |
| Password History | Last 5 passwords blocked |
| Expiry | 90 days (configurable) |
| Reset Token Expiry | 1 hour |

```typescript
// Password hashing
const hashedPassword = await bcrypt.hash(password, 12);

// Password validation
const isValid = await bcrypt.compare(password, user.passwordHash);
```

### Account Protection

| Protection | Threshold | Duration |
|------------|-----------|----------|
| Account Lockout | 5 failed attempts | 30 minutes |
| Progressive Delay | After 3 failures | 1-5 seconds |
| IP Block | 20 failed attempts | 1 hour |
| CAPTCHA Trigger | 3 failed attempts | Per session |

### JWT Token Security

```typescript
// Token configuration
const tokenConfig = {
  algorithm: 'HS256',
  accessTokenExpiry: '15m',
  refreshTokenExpiry: '7d',
  issuer: 'realestate-erp',
  audience: 'realestate-erp-users',
};

// Token generation
const accessToken = jwt.sign(
  { sub: userId, role, tenantId, permissions },
  process.env.JWT_SECRET,
  { expiresIn: tokenConfig.accessTokenExpiry }
);
```

### Session Management

```typescript
interface SessionSecurity {
  // Session limits
  maxSessionsPerUser: 5;
  
  // Session timeout
  absoluteTimeout: 8 * 60 * 60; // 8 hours
  idleTimeout: 30 * 60;          // 30 minutes
  
  // Session binding
  bindToIP: false;               // Mobile users
  bindToUserAgent: true;
  
  // Token storage
  cookieConfig: {
    httpOnly: true;
    secure: true;
    sameSite: 'strict';
    path: '/';
  };
}
```

---

## Authorization

### Role Hierarchy

```
Super Admin
    │
    ├── Platform Admin
    │       └── Tenant Management
    │
    └── Tenant Admin
            │
            ├── Sales Manager
            │       ├── Team Leader
            │       │       ├── Sales Executive
            │       │       └── Telecaller
            │       └── Channel Partner
            │
            ├── Finance Manager
            │       ├── Accountant
            │       └── Collections Executive
            │
            ├── Legal Manager
            │       ├── Legal Executive
            │       └── Compliance Officer
            │
            ├── Construction Manager
            │       └── Site Engineer
            │
            └── Customer
                    └── Vendor
```

### Permission Structure

```typescript
interface Permission {
  module: string;      // e.g., 'leads', 'bookings', 'payments'
  action: string;      // e.g., 'view', 'create', 'update', 'delete', 'export'
  resource: string;    // e.g., 'own', 'team', 'all'
}

// Examples
{ module: 'leads', action: 'view', resource: 'own' }
{ module: 'leads', action: 'view', resource: 'all' }
{ module: 'bookings', action: 'create', resource: 'all' }
{ module: 'payments', action: 'delete', resource: 'none' }
```

### Permission Matrix

| Role | Leads | Bookings | Payments | Reports |
|------|-------|----------|----------|---------|
| Super Admin | all | all | all | all |
| Sales Manager | team | team | view | team |
| Sales Executive | own | own | none | own |
| Finance Manager | view | all | all | all |
| Accountant | none | view | team | team |
| Customer | own | own | own | own |

### Row-Level Security

```typescript
// Lead access based on role
async function getLeadAccessFilter(user: User): Promise<WhereClause> {
  switch (user.role) {
    case 'SALES_EXECUTIVE':
      return { assignedToId: user.id };
    case 'TEAM_LEADER':
      const teamIds = await getTeamMemberIds(user.id);
      return { assignedToId: { in: teamIds } };
    case 'SALES_MANAGER':
      return { tenantId: user.tenantId };
    default:
      return { tenantId: user.tenantId };
  }
}
```

---

## Multi-Tenant Isolation

### Data Isolation

```typescript
// Every query includes tenant filter
async function findMany<T>(model: Model, where: WhereClause, user: User) {
  const tenantWhere = {
    ...where,
    tenantId: user.tenantId,  // Force tenant filter
  };
  
  return db[model].findMany({ where: tenantWhere });
}

// Prevent cross-tenant access
async function findById<T>(model: Model, id: string, user: User) {
  const record = await db[model].findFirst({
    where: { id, tenantId: user.tenantId }
  });
  
  if (!record) {
    throw new NotFoundError('Resource not found');
  }
  
  return record;
}
```

### Tenant Context Middleware

```typescript
function tenantContextMiddleware(req: Request, res: Response, next: NextFunction) {
  const tenantId = req.user?.tenantId;
  
  if (!tenantId) {
    return res.status(401).json({ error: 'No tenant context' });
  }
  
  // Set tenant context for database queries
  req.tenantContext = {
    tenantId,
    schema: `tenant_${tenantId}`,  // For schema-based isolation
  };
  
  next();
}
```

---

## Input Validation

### Request Validation

```typescript
import { z } from 'zod';

// Define schema
const createLeadSchema = z.object({
  name: z.string().min(2).max(100).trim(),
  phone: z.string().regex(/^\+91-[0-9]{5}-[0-9]{5}$/),
  email: z.string().email().optional(),
  budget: z.object({
    min: z.number().positive().max(10000000000),
    max: z.number().positive().max(10000000000),
  }).optional(),
});

// Validate middleware
function validate(schema: z.Schema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      res.status(400).json({ error: error.errors });
    }
  };
}
```

### Indian Format Validation

```typescript
// PAN validation
const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

// Aadhaar validation
const aadhaarRegex = /^[0-9]{4}[0-9]{4}[0-9]{4}$/;

// GST validation
const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

// IFSC validation
const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;

// Phone validation
const phoneRegex = /^\+91-[0-9]{5}-[0-9]{5}$/;
```

### SQL Injection Prevention

```typescript
// Always use parameterized queries via Prisma
const leads = await db.lead.findMany({
  where: { name: userInput }  // Safe - Prisma parameterizes
});

// Never use string interpolation
// ❌ const query = `SELECT * FROM leads WHERE name = '${userInput}'`;
```

### XSS Prevention

```typescript
import DOMPurify from 'dompurify';

// Sanitize HTML input
function sanitizeHtml(input: string): string {
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p', 'br'],
    ALLOWED_ATTR: [],
  });
}
```

---

## Security Headers

### Helmet Configuration

```typescript
import helmet from 'helmet';

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https://api.example.com'],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: true,
  crossOriginOpenerPolicy: true,
  crossOriginResourcePolicy: { policy: "same-origin" },
  dnsPrefetchControl: { allow: false },
  frameguard: { action: 'deny' },
  hidePoweredBy: true,
  hsts: { maxAge: 31536000, includeSubDomains: true },
  ieNoOpen: true,
  noSniff: true,
  originAgentCluster: true,
  permittedCrossDomainPolicies: { permittedPolicies: "none" },
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  xssFilter: true,
}));
```

### CORS Configuration

```typescript
import cors from 'cors';

app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = [
      'https://app.example.com',
      'https://admin.example.com',
    ];
    
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Tenant-ID'],
  exposedHeaders: ['X-Total-Count', 'X-Page'],
  maxAge: 86400,
}));
```

---

## Rate Limiting

### API Rate Limits

```typescript
import rateLimit from 'express-rate-limit';

// General API limit
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,                  // 100 requests per window
  message: { error: 'Too many requests' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Strict limit for auth endpoints
const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,  // 1 hour
  max: 5,                     // 5 attempts per hour
  skipSuccessfulRequests: true,
});

// Apply limits
app.use('/api/', apiLimiter);
app.use('/api/auth/login', authLimiter);
```

### DDoS Protection

```typescript
// CloudFlare DDoS protection rules
const ddosRules = {
  // Rate limit by IP
  ipRateLimit: {
    requests: 1000,
    period: '1m',
    action: 'challenge',
  },
  
  // Rate limit by path
  pathRateLimit: {
    '/api/auth/login': { requests: 10, period: '1m' },
    '/api/search': { requests: 30, period: '1m' },
  },
  
  // Geographic blocking
  geoBlock: ['CN', 'RU'],  // Example countries
};
```

---

## Data Protection

### Encryption at Rest

```typescript
// Sensitive fields encryption
import { encrypt, decrypt } from '@/lib/crypto';

// Before storing
const encryptedPan = encrypt(customer.panNumber);

// After retrieving
const panNumber = decrypt(customer.panNumber);

// Database field level encryption
model Customer {
  panNumber    String?  // Encrypted
  aadhaarNumber String? // Encrypted
  bankAccount  String?  // Encrypted
}
```

### Encryption in Transit

- TLS 1.3 minimum
- HSTS enabled
- Certificate pinning for mobile apps

### PII Handling

```typescript
// PII fields identification
const PII_FIELDS = [
  'panNumber',
  'aadhaarNumber',
  'bankAccount',
  'phone',
  'email',
  'address',
];

// Audit logging for PII access
function logPIIAccess(userId: string, field: string, action: string) {
  auditLog.create({
    userId,
    action: `PII_${action}`,
    resource: field,
    timestamp: new Date(),
  });
}

// PII masking for logs
function maskPII(data: object): object {
  const masked = { ...data };
  PII_FIELDS.forEach(field => {
    if (masked[field]) {
      masked[field] = '***MASKED***';
    }
  });
  return masked;
}
```

---

## Audit Logging

### Audit Events

```typescript
interface AuditEvent {
  id: string;
  tenantId: string;
  userId: string;
  action: string;        // CREATE, UPDATE, DELETE, VIEW, EXPORT
  entity: string;        // lead, booking, payment
  entityId: string;
  oldValues?: object;
  newValues?: object;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
}
```

### Sensitive Actions

| Action | Log Level | Retention |
|--------|-----------|-----------|
| Login/Logout | INFO | 90 days |
| Password Change | WARNING | 1 year |
| Permission Change | WARNING | 1 year |
| Data Export | WARNING | 1 year |
| PII Access | WARNING | 1 year |
| Failed Auth | WARNING | 90 days |
| Admin Actions | CRITICAL | 2 years |

---

## Security Checklist

### Development

- [ ] Input validation on all endpoints
- [ ] Authentication on protected routes
- [ ] Authorization checks for resources
- [ ] Parameterized queries only
- [ ] Output encoding for user data
- [ ] Error messages without sensitive info
- [ ] Secrets in environment variables

### Deployment

- [ ] HTTPS enabled
- [ ] Security headers configured
- [ ] Rate limiting active
- [ ] CORS properly configured
- [ ] WAF rules in place
- [ ] DDoS protection enabled
- [ ] Log monitoring active

### Compliance

- [ ] GDPR consent management
- [ ] Data retention policies
- [ ] Right to erasure
- [ ] Data portability
- [ ] Privacy policy
- [ ] Terms of service

---

## Incident Response

### Severity Levels

| Level | Description | Response Time |
|-------|-------------|---------------|
| P1 | Data breach, system compromise | 15 minutes |
| P2 | Auth bypass, privilege escalation | 1 hour |
| P3 | Vulnerability discovered | 4 hours |
| P4 | Security improvement | 24 hours |

### Response Procedure

1. **Identify**: Detect and confirm incident
2. **Contain**: Isolate affected systems
3. **Eradicate**: Remove threat
4. **Recover**: Restore services
5. **Review**: Post-incident analysis

---

*Document Version: 1.0*
*Last Updated: 2024*
*Authors: Security Team*
