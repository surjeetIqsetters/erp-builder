# ADR-003: Caching Strategy

## Status

**Accepted** - Partially Implemented

## Context

The Real Estate ERP system experiences various access patterns requiring different caching strategies:

### Access Patterns

| Pattern | Description | Example |
|---------|-------------|---------|
| **Read-Heavy** | Frequently read, rarely updated | Project configurations, user permissions |
| **Write-Through** | Read after write consistency | Booking status, payment records |
| **Session-Based** | Temporary user data | User sessions, filter preferences |
| **Computed** | Expensive calculations | Dashboard statistics, reports |
| **Rate-Limited** | API access tracking | Request counts per user |

### Performance Requirements

- Dashboard load time: < 2 seconds
- API response time: < 200ms (p95)
- Real-time updates: < 500ms latency
- Session lookups: < 10ms

## Decision

We will implement a **multi-layer caching strategy** using Redis as the primary cache store with in-memory fallback for development.

### Cache Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    CACHE LAYERS                                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Layer 1: Application Memory (In-Process)                      │
│  ├── Least frequently changing data                            │
│  ├── App configuration, feature flags                          │
│  └── TTL: 5-15 minutes                                         │
│                                                                 │
│  Layer 2: Distributed Cache (Redis)                            │
│  ├── Session data, user permissions                            │
│  ├── Query results, computed data                              │
│  └── TTL: 1-60 minutes                                         │
│                                                                 │
│  Layer 3: Database (PostgreSQL)                                │
│  └── Source of truth                                           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Cache Key Naming Convention

```
{namespace}:{entity}:{identifier}:{variant}

Examples:
- user:123:profile              # User profile cache
- user:123:permissions          # User permissions
- project:456:stats             # Project statistics
- lead:list:tenant:789:status:new  # Lead list by status
- session:abc123                # User session
- rate-limit:user:123:api       # Rate limit counter
```

## Implementation Details

### 1. Session Caching

```typescript
// Session stored in Redis
interface SessionData {
  userId: string;
  tenantId: string;
  role: string;
  permissions: string[];
  lastActivity: number;
}

// Key: session:{sessionId}
// TTL: 7 days (refreshed on activity)

async function getSession(sessionId: string): Promise<SessionData | null> {
  const cached = await redis.get(`session:${sessionId}`);
  if (cached) {
    // Refresh TTL on access
    await redis.expire(`session:${sessionId}`, 7 * 24 * 60 * 60);
    return JSON.parse(cached);
  }
  return null;
}
```

### 2. User Permissions Cache

```typescript
// Cache user permissions for quick authorization checks
// Key: user:{userId}:permissions
// TTL: 15 minutes (invalidate on role change)

async function getUserPermissions(userId: string): Promise<string[]> {
  const cacheKey = `user:${userId}:permissions`;
  
  // Try cache first
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }
  
  // Fetch from database
  const permissions = await permissionRepository.findByUserId(userId);
  
  // Store in cache
  await redis.setex(cacheKey, 900, JSON.stringify(permissions));
  
  return permissions;
}

// Invalidate on role change
async function invalidateUserPermissions(userId: string): Promise<void> {
  await redis.del(`user:${userId}:permissions`);
}
```

### 3. Query Result Caching

```typescript
// Cache expensive queries
// Key pattern: {entity}:list:{tenantId}:{filters_hash}
// TTL: 5 minutes

class CachedQueryService {
  async getLeads(tenantId: string, filters: LeadFilters): Promise<Lead[]> {
    const cacheKey = this.buildKey('lead', 'list', tenantId, filters);
    
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;
    
    const leads = await this.leadRepository.findWithFilters(tenantId, filters);
    
    await this.cache.setex(cacheKey, 300, leads);
    return leads;
  }
  
  private buildKey(entity: string, type: string, tenantId: string, filters: object): string {
    const hash = this.hashFilters(filters);
    return `${entity}:${type}:${tenantId}:${hash}`;
  }
}
```

### 4. Dashboard Statistics Cache

```typescript
// Pre-computed dashboard stats
// Key: dashboard:{tenantId}:{userId}:{role}
// TTL: 5 minutes, refreshed in background

interface DashboardStats {
  leadsCount: number;
  bookingsCount: number;
  revenue: number;
  pendingPayments: number;
}

async function getDashboardStats(
  tenantId: string, 
  userId: string, 
  role: string
): Promise<DashboardStats> {
  const cacheKey = `dashboard:${tenantId}:${userId}:${role}`;
  
  // Try cache
  const cached = await redis.get(cacheKey);
  if (cached) {
    // Trigger background refresh if approaching expiry
    const ttl = await redis.ttl(cacheKey);
    if (ttl < 60) {
      // Refresh in background
      refreshDashboardStats(tenantId, userId, role);
    }
    return JSON.parse(cached);
  }
  
  // Compute fresh stats
  const stats = await computeDashboardStats(tenantId, userId, role);
  
  // Cache for 5 minutes
  await redis.setex(cacheKey, 300, JSON.stringify(stats));
  
  return stats;
}
```

### 5. Property Availability Cache

```typescript
// Real-time property availability
// Key: property:{propertyId}:availability
// TTL: 60 seconds (short TTL for accuracy)

async function getPropertyAvailability(propertyId: string): Promise<string> {
  const cacheKey = `property:${propertyId}:availability`;
  
  const cached = await redis.get(cacheKey);
  if (cached) return cached;
  
  const property = await propertyRepository.findById(propertyId);
  
  await redis.setex(cacheKey, 60, property.status);
  
  return property.status;
}

// Invalidate on booking/cancellation
async function onPropertyStatusChange(propertyId: string): Promise<void> {
  await redis.del(`property:${propertyId}:availability`);
  // Also invalidate related caches
  await redis.del(`project:${property.projectId}:stats`);
}
```

### 6. Rate Limiting Cache

```typescript
// API rate limiting
// Key: ratelimit:{type}:{identifier}
// Uses Redis INCR for atomic operations

async function checkRateLimit(
  type: 'api' | 'login',
  identifier: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; resetIn: number }> {
  const key = `ratelimit:${type}:${identifier}`;
  
  const current = await redis.incr(key);
  
  if (current === 1) {
    await redis.pexpire(key, windowMs);
  }
  
  const ttl = await redis.pttl(key);
  
  return {
    allowed: current <= limit,
    remaining: Math.max(0, limit - current),
    resetIn: ttl,
  };
}
```

## Cache Invalidation Strategy

### Explicit Invalidation

```typescript
// On data change, explicitly invalidate related caches

class LeadService {
  async updateLead(leadId: string, data: Partial<Lead>): Promise<Lead> {
    const lead = await this.repository.update(leadId, data);
    
    // Invalidate caches
    await this.invalidateCache(lead);
    
    return lead;
  }
  
  private async invalidateCache(lead: Lead): Promise<void> {
    const patterns = [
      `lead:${lead.id}:*`,
      `lead:list:${lead.tenantId}:*`,
      `dashboard:${lead.tenantId}:*`,
    ];
    
    for (const pattern of patterns) {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    }
  }
}
```

### Event-Driven Invalidation

```typescript
// Publish invalidation events for distributed cache sync

EventBus.subscribe('lead.updated', async (event) => {
  await CacheInvalidator.invalidateLead(event.leadId, event.tenantId);
});

EventBus.subscribe('booking.created', async (event) => {
  await CacheInvalidator.invalidateProperty(event.propertyId);
  await CacheInvalidator.invalidateDashboard(event.tenantId);
});
```

### Time-Based Expiration

| Data Type | TTL | Reason |
|-----------|-----|--------|
| User Session | 7 days | Balance security and UX |
| Permissions | 15 min | Allow quick permission changes |
| Dashboard Stats | 5 min | Acceptable staleness |
| Query Results | 5 min | Balance freshness and performance |
| Property Status | 1 min | Near real-time for availability |
| Rate Limits | 1 min | Standard API rate limit window |

## Cache Warming

### On Application Start

```typescript
// Pre-warm frequently accessed data

async function warmupCache(): Promise<void> {
  // Warm permission caches for active users
  const activeUsers = await userRepository.findActive();
  await Promise.all(
    activeUsers.map(user => getUserPermissions(user.id))
  );
  
  // Warm project configurations
  const projects = await projectRepository.findAll();
  await Promise.all(
    projects.map(p => cacheProjectConfig(p.id, p.config))
  );
}
```

### Scheduled Warming

```typescript
// Pre-compute expensive reports

import { CronJob } from 'cron';

new CronJob('0 */5 * * * *', async () => {
  // Every 5 minutes, pre-compute dashboard stats
  const tenants = await getActiveTenants();
  await Promise.all(
    tenants.map(tenant => precomputeDashboardStats(tenant.id))
  );
});
```

## Cache Monitoring

### Metrics to Track

```typescript
interface CacheMetrics {
  hitRate: number;           // Target: > 80%
  averageLatency: number;    // Target: < 5ms
  memoryUsage: number;       // Monitor for memory leaks
  evictionRate: number;      // High rate = need more memory
  connectionCount: number;   // Monitor connection pool
}
```

### Health Checks

```typescript
async function checkCacheHealth(): Promise<HealthStatus> {
  try {
    const start = Date.now();
    await redis.ping();
    const latency = Date.now() - start;
    
    const info = await redis.info('memory');
    const memoryUsage = parseMemoryUsage(info);
    
    return {
      status: 'healthy',
      latency,
      memoryUsage,
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      error: error.message,
    };
  }
}
```

## Alternatives Considered

### 1. In-Memory Only (No Redis)

**Pros:**
- Simpler deployment
- No external dependency

**Cons:**
- Cache not shared between instances
- Lost on restart
- Memory pressure on application

**Decision:** Rejected - Need distributed cache for horizontal scaling

### 2. Memcached

**Pros:**
- Simpler than Redis
- Good for simple key-value

**Cons:**
- No advanced data structures
- No persistence
- No pub/sub

**Decision:** Rejected - Need Redis features (TTL, atomic ops, pub/sub)

### 3. Database Query Cache

**Pros:**
- No additional infrastructure
- Automatic invalidation

**Cons:**
- Less flexible
- Database performance impact
- Harder to control TTL

**Decision:** Rejected - Need application-level cache control

## Consequences

### Positive

1. **Reduced Database Load**: 70-80% of reads served from cache
2. **Lower Latency**: Sub-10ms for cached responses
3. **Cost Efficiency**: Smaller database instances sufficient
4. **Better UX**: Faster page loads

### Negative

1. **Cache Invalidation Complexity**: Must track what to invalidate
2. **Additional Infrastructure**: Redis cluster to manage
3. **Memory Costs**: Need sufficient RAM for cache
4. **Stale Data Risk**: Brief periods of inconsistency

### Mitigations

1. **Invalidation**: Event-driven invalidation with fallback TTL
2. **Infrastructure**: Managed Redis service (AWS ElastiCache, etc.)
3. **Memory**: Monitor usage, set eviction policies
4. **Staleness**: Acceptable TTLs based on data criticality

## Redis Configuration

```redis
# redis.conf
maxmemory 2gb
maxmemory-policy allkeys-lru
timeout 0
tcp-keepalive 60
save 900 1    # Persistence for session data
appendonly yes
```

## References

- [Redis Documentation](https://redis.io/documentation)
- [Caching Strategies](https://docs.microsoft.com/en-us/azure/architecture/patterns/cache-aside)
- [Cache Invalidation Patterns](https://martinfowler.com/bliki/TwoHardThings.html)

---

*Last Updated: 2024*
*Authors: Architecture Team*
