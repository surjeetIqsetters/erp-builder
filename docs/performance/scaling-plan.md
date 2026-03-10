# Real Estate ERP - Performance & Scaling Plan

## Overview

This document outlines the performance optimization strategies and scaling approach for the Real Estate ERP platform.

---

## Performance Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| API Response Time (p50) | < 100ms | Prometheus |
| API Response Time (p95) | < 300ms | Prometheus |
| API Response Time (p99) | < 1s | Prometheus |
| Page Load Time | < 2s | Lighthouse |
| Database Query Time | < 50ms | Custom metrics |
| Concurrent Users | 10,000 | Load testing |
| Throughput | 1,000 req/s | Load testing |
| Availability | 99.9% | Uptime monitoring |

---

## Architecture for Scale

### Current Architecture (Single Instance)

```
┌─────────────────────────────────────────────────────────────────┐
│                    SINGLE INSTANCE                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│     Users                                                       │
│       │                                                         │
│       ▼                                                         │
│  ┌─────────────┐                                               │
│  │   Next.js   │                                               │
│  │   Server    │                                               │
│  │   (1x)      │                                               │
│  └──────┬──────┘                                               │
│         │                                                       │
│         ▼                                                       │
│  ┌─────────────┐     ┌─────────────┐                           │
│  │  SQLite     │     │   Redis     │                           │
│  │  Database   │     │   Cache     │                           │
│  └─────────────┘     └─────────────┘                           │
│                                                                 │
│  Capacity: ~100 concurrent users                                │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Target Architecture (Distributed)

```
┌─────────────────────────────────────────────────────────────────┐
│                    DISTRIBUTED ARCHITECTURE                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│                        Users                                    │
│                          │                                      │
│                          ▼                                      │
│               ┌──────────────────┐                              │
│               │   CDN + WAF      │                              │
│               │   (CloudFlare)   │                              │
│               └────────┬─────────┘                              │
│                        │                                        │
│                        ▼                                        │
│               ┌──────────────────┐                              │
│               │   Load Balancer  │                              │
│               │   (Nginx/HAProxy)│                              │
│               └────────┬─────────┘                              │
│                        │                                        │
│         ┌──────────────┼──────────────┐                        │
│         │              │              │                         │
│         ▼              ▼              ▼                         │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐                  │
│  │  Next.js   │ │  Next.js   │ │  Next.js   │                  │
│  │  Instance  │ │  Instance  │ │  Instance  │                  │
│  │     #1     │ │     #2     │ │     #3     │                  │
│  └─────┬──────┘ └─────┬──────┘ └─────┬──────┘                  │
│        │              │              │                          │
│        └──────────────┼──────────────┘                          │
│                       │                                         │
│                       ▼                                         │
│        ┌──────────────────────────────┐                        │
│        │      PgBouncer               │                        │
│        │   (Connection Pooler)        │                        │
│        └──────────────┬───────────────┘                        │
│                       │                                         │
│         ┌─────────────┼─────────────┐                          │
│         │             │             │                           │
│         ▼             ▼             ▼                           │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐                  │
│  │ PostgreSQL │ │ PostgreSQL │ │ PostgreSQL │                  │
│  │  Primary   │ │   Replica  │ │   Replica  │                  │
│  └────────────┘ └────────────┘ └────────────┘                  │
│                                                                 │
│  ┌────────────────────────────────────────────────────────┐    │
│  │                    Redis Cluster                        │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐              │    │
│  │  │  Master  │  │  Master  │  │  Master  │              │    │
│  │  └────┬─────┘  └────┬─────┘  └────┬─────┘              │    │
│  │       │             │             │                      │    │
│  │  ┌────▼────┐  ┌────▼────┐  ┌────▼────┐              │    │
│  │  │  Slave  │  │  Slave  │  │  Slave  │              │    │
│  │  └─────────┘  └─────────┘  └─────────┘              │    │
│  └────────────────────────────────────────────────────────┘    │
│                                                                 │
│  Capacity: 10,000+ concurrent users                            │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Database Scaling

### Vertical Scaling (Scale Up)

```sql
-- Initial specs
-- CPU: 2 cores
-- RAM: 4GB
-- Storage: 100GB SSD

-- After vertical scaling
-- CPU: 8 cores
-- RAM: 32GB
-- Storage: 1TB NVMe SSD
```

### Horizontal Scaling (Read Replicas)

```
┌───────────────┐
│    Primary    │◄────── Writes
│   PostgreSQL  │
└───────┬───────┘
        │
        │ Streaming Replication
        │
   ┌────┴────┐
   │         │
   ▼         ▼
┌───────┐ ┌───────┐
│Replica│ │Replica│◄────── Reads
│  #1   │ │  #2   │
└───────┘ └───────┘
```

```typescript
// Read/Write splitting in Prisma
const prismaWrite = new PrismaClient({
  datasources: { db: { url: process.env.DATABASE_URL_PRIMARY } }
});

const prismaRead = new PrismaClient({
  datasources: { db: { url: process.env.DATABASE_URL_REPLICA } }
});

// Usage
async function getLeads() {
  return prismaRead.lead.findMany(); // Read from replica
}

async function createLead(data) {
  return prismaWrite.lead.create({ data }); // Write to primary
}
```

### Connection Pooling

```typescript
// PgBouncer configuration
// pgBouncer.ini
[databases]
realestate = host=postgres port=5432 dbname=realestate

[pgbouncer]
listen_addr = 0.0.0.0
listen_port = 6432
auth_type = scram-sha-256
auth_file = /etc/pgbouncer/userlist.txt
pool_mode = transaction
max_client_conn = 1000
default_pool_size = 25
min_pool_size = 5
reserve_pool_size = 5
reserve_pool_timeout = 3
max_db_connections = 50
```

### Database Optimization

```sql
-- Index optimization
CREATE INDEX CONCURRENTLY idx_leads_composite 
ON leads(tenant_id, status, created_at DESC);

-- Partial indexes for common queries
CREATE INDEX CONCURRENTLY idx_properties_available 
ON properties(project_id, status) 
WHERE status = 'AVAILABLE';

-- Covering indexes
CREATE INDEX CONCURRENTLY idx_bookings_dashboard 
ON bookings(tenant_id, status, booking_date) 
INCLUDE (customer_id, property_id, total_amount);

-- Table partitioning for large tables
CREATE TABLE audit_logs (
    id UUID,
    tenant_id UUID,
    created_at TIMESTAMP,
    -- other columns
) PARTITION BY RANGE (created_at);

CREATE TABLE audit_logs_2024_01 PARTITION OF audit_logs
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

---

## Caching Strategy

### Multi-Level Cache

```
┌─────────────────────────────────────────────────────────────────┐
│                    CACHE HIERARCHY                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Level 1: Browser Cache                                         │
│  ├── Static assets (CSS, JS, images)                           │
│  ├── Cache-Control: max-age=31536000                           │
│  └── Service Worker for offline support                        │
│                                                                 │
│  Level 2: CDN Cache                                             │
│  ├── Static pages                                               │
│  ├── API responses (public data)                               │
│  └── Edge caching rules                                        │
│                                                                 │
│  Level 3: Application Cache (Redis)                             │
│  ├── Session data                                               │
│  ├── User permissions                                           │
│  ├── Query results                                              │
│  └── Computed data                                              │
│                                                                 │
│  Level 4: Database Cache                                        │
│  ├── Query plan cache                                          │
│  └── Buffer pool                                                │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Cache Warming

```typescript
// Pre-warm cache on startup
async function warmCache() {
  // Warm frequently accessed data
  const activeTenants = await getActiveTenants();
  
  for (const tenant of activeTenants) {
    // Warm dashboard stats
    await cacheDashboardStats(tenant.id);
    
    // Warm user permissions
    const users = await getActiveUsers(tenant.id);
    for (const user of users) {
      await cacheUserPermissions(user.id);
    }
  }
}
```

### Cache Invalidation

```typescript
// Event-driven invalidation
EventBus.subscribe('lead.updated', async ({ leadId, tenantId }) => {
  // Invalidate related caches
  await redis.del(`lead:${leadId}`);
  await redis.del(`leads:list:${tenantId}:*`);
  await redis.del(`dashboard:${tenantId}:*`);
});

// TTL-based invalidation for gradual refresh
const cacheConfig = {
  permissions: 900,      // 15 minutes
  dashboard: 300,        // 5 minutes
  propertyList: 60,      // 1 minute
  projectConfig: 3600,   // 1 hour
};
```

---

## Application Scaling

### Horizontal Pod Autoscaler (Kubernetes)

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: erp-api-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: erp-api
  minReplicas: 3
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
    - type: Resource
      resource:
        name: memory
        target:
          type: Utilization
          averageUtilization: 80
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
        - type: Percent
          value: 10
          periodSeconds: 60
    scaleUp:
      stabilizationWindowSeconds: 60
      policies:
        - type: Percent
          value: 100
          periodSeconds: 15
```

### Stateless Design

```typescript
// State is stored externally, not in memory
// ❌ Bad: In-memory session
const sessions = new Map();

// ✅ Good: Redis session
const session = await redis.get(`session:${sessionId}`);

// ❌ Bad: In-memory cache
const cache = new Map();

// ✅ Good: Redis cache
const cached = await redis.get(`cache:${key}`);
```

---

## Background Job Processing

### Job Queue Architecture

```
┌───────────────┐     ┌───────────────┐     ┌───────────────┐
│   Producer    │────►│    Redis      │◄────│   Worker      │
│   (API)       │     │    Queue      │     │   (BullMQ)    │
└───────────────┘     └───────────────┘     └───────────────┘
                             │
                      ┌──────┴──────┐
                      │             │
                      ▼             ▼
               ┌───────────┐ ┌───────────┐
               │  Worker   │ │  Worker   │
               │    #2     │ │    #3     │
               └───────────┘ └───────────┘
```

### Job Types

```typescript
// Job definitions
const jobTypes = {
  // High priority, immediate processing
  SEND_NOTIFICATION: {
    queue: 'notifications',
    priority: 1,
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
  },
  
  // Medium priority
  GENERATE_REPORT: {
    queue: 'reports',
    priority: 5,
    attempts: 2,
    timeout: 300000, // 5 minutes
  },
  
  // Low priority, batch processing
  CLEANUP_OLD_DATA: {
    queue: 'maintenance',
    priority: 10,
    attempts: 1,
    repeat: { pattern: '0 2 * * *' }, // Daily at 2 AM
  },
};
```

### Worker Configuration

```typescript
// Worker scaling
import { Worker } from 'bullmq';

const workers = {
  notifications: new Worker('notifications', processor, {
    connection: redis,
    concurrency: 10,  // Process 10 jobs concurrently
    limiter: {
      max: 100,       // Max 100 jobs
      duration: 1000, // Per second
    },
  }),
  
  reports: new Worker('reports', reportProcessor, {
    connection: redis,
    concurrency: 3,
    limiter: {
      max: 10,
      duration: 60000, // 10 per minute
    },
  }),
};
```

---

## CDN Configuration

### CloudFlare Rules

```
# Page Rules

1. Static Assets
   URL: *example.com/_next/static/*
   Settings:
   - Cache Level: Cache Everything
   - Edge Cache TTL: 1 year
   - Browser Cache TTL: 1 year

2. API Endpoints
   URL: api.example.com/*
   Settings:
   - Cache Level: Bypass
   - Security Level: High
   - Rate Limiting: 100 requests/minute

3. Public Pages
   URL: example.com/projects/*
   Settings:
   - Cache Level: Standard
   - Edge Cache TTL: 5 minutes
   - Browser Cache TTL: 2 minutes
```

---

## Load Testing

### Test Scenarios

```typescript
// k6 load test script
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '2m', target: 100 },  // Ramp up to 100 users
    { duration: '5m', target: 100 },  // Stay at 100 users
    { duration: '2m', target: 500 },  // Ramp up to 500 users
    { duration: '5m', target: 500 },  // Stay at 500 users
    { duration: '2m', target: 1000 }, // Ramp up to 1000 users
    { duration: '5m', target: 1000 }, // Stay at 1000 users
    { duration: '2m', target: 0 },    // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<300', 'p(99)<1000'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = 'https://api.example.com';

export default function() {
  // Test login
  const loginRes = http.post(`${BASE_URL}/api/v1/auth/login`, {
    email: 'test@example.com',
    password: 'password',
  });
  
  check(loginRes, {
    'login successful': (r) => r.status === 200,
  });
  
  const token = loginRes.json('data.accessToken');
  
  // Test leads list
  const leadsRes = http.get(`${BASE_URL}/api/leads`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  
  check(leadsRes, {
    'leads retrieved': (r) => r.status === 200,
    'response time < 300ms': (r) => r.timings.duration < 300,
  });
  
  sleep(1);
}
```

### Performance Benchmarks

| Test | Users | Throughput | Latency (p95) | Errors |
|------|-------|------------|---------------|--------|
| API List | 100 | 250 req/s | 85ms | 0% |
| API List | 500 | 800 req/s | 180ms | 0.1% |
| API List | 1000 | 1200 req/s | 350ms | 0.5% |
| Dashboard | 100 | 50 req/s | 200ms | 0% |
| Dashboard | 500 | 150 req/s | 450ms | 0.2% |

---

## Cost Estimation

### Small Scale (1,000 users)

| Service | Configuration | Monthly Cost |
|---------|---------------|--------------|
| Application | 2x 2CPU/4GB | $100 |
| Database | 2CPU/4GB | $75 |
| Redis | 1GB | $20 |
| CDN | 1TB bandwidth | $20 |
| **Total** | | **$215/month** |

### Medium Scale (10,000 users)

| Service | Configuration | Monthly Cost |
|---------|---------------|--------------|
| Application | 5x 4CPU/8GB | $500 |
| Database | 4CPU/16GB + Read Replica | $400 |
| Redis | 4GB Cluster | $100 |
| CDN | 10TB bandwidth | $150 |
| Load Balancer | Managed | $50 |
| **Total** | | **$1,200/month** |

### Large Scale (100,000 users)

| Service | Configuration | Monthly Cost |
|---------|---------------|--------------|
| Application | 20x 8CPU/16GB | $4,000 |
| Database | Primary + 3 Replicas | $2,500 |
| Redis | 16GB Cluster | $400 |
| CDN | 50TB bandwidth | $500 |
| Monitoring | Full stack | $300 |
| **Total** | | **$7,700/month** |

---

## Scaling Triggers

### Scale Up Indicators

- CPU utilization > 70% for 5 minutes
- Memory utilization > 80% for 5 minutes
- Response time (p95) > 500ms for 2 minutes
- Error rate > 1% for 2 minutes
- Queue depth > 1000 jobs

### Scale Down Indicators

- CPU utilization < 30% for 15 minutes
- Memory utilization < 50% for 15 minutes
- Response time (p95) < 100ms for 10 minutes
- Queue depth < 100 jobs

---

## Disaster Recovery

### Backup Strategy

| Data Type | Backup Frequency | Retention | RTO | RPO |
|-----------|------------------|-----------|-----|-----|
| Database | Hourly incremental | 30 days | 4h | 1h |
| Full DB | Daily | 90 days | 8h | 24h |
| File Storage | Daily | 90 days | 4h | 24h |
| Configuration | On change | 1 year | 1h | 0 |

### Failover Procedure

```
1. Detect failure (automated health checks)
   └── Primary database unreachable

2. Promote replica
   └── Automated via Patroni/replication manager
   
3. Update DNS/routing
   └── Point to new primary

4. Verify functionality
   └── Health checks pass

5. Notify team
   └── Alert sent to on-call

Total RTO: < 5 minutes
```

---

*Document Version: 1.0*
*Last Updated: 2024*
