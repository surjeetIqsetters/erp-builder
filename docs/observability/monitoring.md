# Real Estate ERP - Observability & Monitoring

## Overview

This document defines the monitoring, logging, and alerting strategy for the Real Estate ERP platform.

---

## Observability Pillars

```
┌─────────────────────────────────────────────────────────────────┐
│                    OBSERVABILITY STACK                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐      │
│  │    METRICS    │  │     LOGS      │  │    TRACES     │      │
│  │               │  │               │  │               │      │
│  │  Prometheus   │  │    Pino       │  │ OpenTelemetry │      │
│  │  Grafana      │  │   ELK Stack   │  │   Jaeger      │      │
│  └───────────────┘  └───────────────┘  └───────────────┘      │
│         │                  │                  │                │
│         └──────────────────┼──────────────────┘                │
│                            │                                   │
│                    ┌───────▼───────┐                           │
│                    │   ALERTING    │                           │
│                    │   PagerDuty   │                           │
│                    │   Slack       │                           │
│                    └───────────────┘                           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Logging Strategy

### Log Levels

| Level | Usage | Example |
|-------|-------|---------|
| `ERROR` | System errors, exceptions | Database connection failed |
| `WARN` | Potential issues | Slow query detected |
| `INFO` | Business events | Lead created, booking confirmed |
| `DEBUG` | Development info | Request/response details |
| `TRACE` | Detailed debugging | Function entry/exit |

### Structured Logging

```typescript
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  formatters: {
    level: (label) => ({ level: label.toUpperCase() }),
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  base: {
    service: 'real-estate-erp',
    version: process.env.APP_VERSION,
    environment: process.env.NODE_ENV,
  },
});

// Usage
logger.info({
  event: 'lead.created',
  leadId: lead.id,
  tenantId: user.tenantId,
  userId: user.id,
  source: lead.source,
}, 'Lead created successfully');
```

### Log Format

```json
{
  "level": "INFO",
  "time": "2024-01-15T10:30:00.000Z",
  "service": "real-estate-erp",
  "version": "1.0.0",
  "environment": "production",
  "event": "booking.confirmed",
  "bookingId": "book_123",
  "propertyId": "prop_456",
  "tenantId": "tenant_789",
  "userId": "user_abc",
  "msg": "Booking confirmed successfully",
  "requestId": "req_xyz",
  "duration": 245
}
```

### Request Logging Middleware

```typescript
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const startTime = Date.now();
  const requestId = uuidv4();
  
  // Add to request context
  req.requestId = requestId;
  
  // Log request
  logger.info({
    event: 'request.started',
    requestId,
    method: req.method,
    path: req.path,
    query: req.query,
    userAgent: req.headers['user-agent'],
    ip: req.ip,
  });
  
  // Log response on finish
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    
    logger.info({
      event: 'request.completed',
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration,
      contentLength: res.getHeader('content-length'),
    });
  });
  
  next();
}
```

### Audit Logging

```typescript
interface AuditLog {
  id: string;
  tenantId: string;
  userId: string;
  action: string;
  entity: string;
  entityId: string;
  oldValues?: object;
  newValues?: object;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
}

async function logAudit(event: AuditEvent) {
  await db.auditLog.create({
    data: {
      tenantId: event.tenantId,
      userId: event.userId,
      action: event.action,
      entity: event.entity,
      entityId: event.entityId,
      oldValues: event.oldValues ? JSON.stringify(event.oldValues) : null,
      newValues: event.newValues ? JSON.stringify(event.newValues) : null,
      ipAddress: event.ipAddress,
      userAgent: event.userAgent,
    },
  });
  
  // Also log to external system
  logger.info({
    event: `audit.${event.action}`,
    ...event,
  });
}
```

---

## Metrics

### Application Metrics

```typescript
// Custom metrics with prom-client
import client from 'prom-client';

// Request duration histogram
const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'path', 'status'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
});

// Active users gauge
const activeUsersGauge = new client.Gauge({
  name: 'active_users_total',
  help: 'Number of active users',
  labelNames: ['tenant_id', 'role'],
});

// Business metrics
const leadsCreated = new client.Counter({
  name: 'leads_created_total',
  help: 'Total number of leads created',
  labelNames: ['tenant_id', 'source'],
});

const bookingsConfirmed = new client.Counter({
  name: 'bookings_confirmed_total',
  help: 'Total number of bookings confirmed',
  labelNames: ['tenant_id', 'project_id'],
});

const revenueTotal = new client.Counter({
  name: 'revenue_total',
  help: 'Total revenue generated',
  labelNames: ['tenant_id', 'payment_mode'],
});
```

### System Metrics

```typescript
// Default metrics
const collectDefaultMetrics = client.collectDefaultMetrics;
collectDefaultMetrics({ register: client.register });

// Custom database metrics
const dbConnectionsGauge = new client.Gauge({
  name: 'database_connections_active',
  help: 'Number of active database connections',
});

const dbQueryDuration = new client.Histogram({
  name: 'database_query_duration_seconds',
  help: 'Duration of database queries',
  labelNames: ['operation', 'model'],
});
```

### Business KPIs

| Metric | Description | Alert Threshold |
|--------|-------------|-----------------|
| `leads_created_total` | New leads count | < 10/day |
| `bookings_confirmed_total` | Confirmed bookings | < 2/day |
| `revenue_total` | Revenue generated | < ₹10L/day |
| `conversion_rate` | Lead to booking rate | < 5% |
| `avg_response_time` | Lead response time | > 30 min |

### Metrics Endpoint

```typescript
// /api/metrics endpoint
app.get('/metrics', async (req, res) => {
  try {
    res.set('Content-Type', client.register.contentType);
    res.send(await client.register.metrics());
  } catch (error) {
    res.status(500).send(error.message);
  }
});
```

---

## Tracing

### OpenTelemetry Setup

```typescript
import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node';
import { JaegerExporter } from '@opentelemetry/exporter-jaeger';
import { Resource } from '@opentelemetry/resources';

const provider = new NodeTracerProvider({
  resource: new Resource({
    'service.name': 'real-estate-erp',
    'service.version': process.env.APP_VERSION,
  }),
});

provider.addSpanProcessor(
  new BatchSpanProcessor(
    new JaegerExporter({
      endpoint: process.env.JAEGER_ENDPOINT,
    })
  )
);

provider.register();
```

### Manual Tracing

```typescript
import { trace } from '@opentelemetry/api';

const tracer = trace.getTracer('real-estate-erp');

async function createBooking(data: BookingData, user: User) {
  const span = tracer.startSpan('createBooking');
  
  try {
    span.setAttributes({
      'booking.customerId': data.customerId,
      'booking.propertyId': data.propertyId,
      'user.id': user.id,
      'tenant.id': user.tenantId,
    });
    
    // Create booking
    const booking = await bookingService.create(data);
    
    span.addEvent('booking.created', { bookingId: booking.id });
    
    return booking;
  } catch (error) {
    span.recordException(error);
    throw error;
  } finally {
    span.end();
  }
}
```

### Trace Context Propagation

```typescript
// HTTP client with trace context
import { context, propagation } from '@opentelemetry/api';

async function fetchWithTrace(url: string, options: RequestInit) {
  const headers: Record<string, string> = {};
  
  propagation.inject(context.active(), headers);
  
  return fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      ...headers,
    },
  });
}
```

---

## Dashboards

### Application Health Dashboard

```
┌─────────────────────────────────────────────────────────────────┐
│                    APPLICATION HEALTH                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Request Rate           Error Rate           Latency (p95)     │
│  ┌─────────────┐        ┌─────────────┐      ┌─────────────┐   │
│  │   245/s     │        │   0.3%      │      │   145ms     │   │
│  │   ▲ 12%     │        │   ▼ 5%      │      │   ▲ 8%      │   │
│  └─────────────┘        └─────────────┘      └─────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                  REQUEST DURATION                       │   │
│  │  ──────────────────────────────────────────────────────  │   │
│  │  │██████████████                                        │   │
│  │  │██████████████████████                                │   │
│  │  │██████████████████████████████                        │   │
│  │  └──────────────────────────────────────────────────────│   │
│  │    0ms        100ms       200ms       300ms       400ms  │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────┐   ┌─────────────────────┐             │
│  │  DATABASE POOL      │   │  CACHE HIT RATE     │             │
│  │  Active: 12/50      │   │  87% ▼ 3%          │             │
│  │  Waiting: 0         │   │                     │             │
│  └─────────────────────┘   └─────────────────────┘             │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Business KPI Dashboard

```
┌─────────────────────────────────────────────────────────────────┐
│                    BUSINESS METRICS                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Leads Today            Bookings Today         Revenue Today    │
│  ┌─────────────┐        ┌─────────────┐      ┌─────────────┐   │
│  │     45      │        │     12      │      │  ₹2.5Cr     │   │
│  │   ▲ 23%     │        │   ▲ 15%     │      │   ▲ 18%     │   │
│  └─────────────┘        └─────────────┘      └─────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                  LEAD SOURCE BREAKDOWN                   │   │
│  │  Website       ████████████████████████████  45%        │   │
│  │  Referral      ████████████████              30%        │   │
│  │  Walk-in       ████████                       15%        │   │
│  │  Partner       ███████                        10%        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              CONVERSION FUNNEL                          │   │
│  │  Leads ──► Contacted ──► Site Visit ──► Booking        │   │
│  │   45         38            15            12              │   │
│  │  100%        84%           33%           27%            │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Alerting

### Alert Rules

```yaml
# alerting/rules.yml
groups:
  - name: application
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: High error rate detected
          description: Error rate is {{ $value }} requests/s

      - alert: HighLatency
        expr: histogram_quantile(0.95, http_request_duration_seconds_bucket) > 1
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: High latency detected
          description: P95 latency is {{ $value }}s

      - alert: DatabaseConnectionPoolExhausted
        expr: database_connections_active / database_connections_max > 0.9
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: Database connection pool nearly exhausted

      - alert: CacheHitRateLow
        expr: cache_hit_rate < 0.7
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: Cache hit rate below 70%

  - name: business
    rules:
      - alert: LowLeadCreation
        expr: rate(leads_created_total[1h]) < 0.5
        for: 2h
        labels:
          severity: warning
        annotations:
          summary: Low lead creation rate
          description: Lead creation rate is {{ $value }}/s

      - alert: NoBookingsToday
        expr: increase(bookings_confirmed_total[24h]) == 0
        for: 24h
        labels:
          severity: warning
        annotations:
          summary: No bookings in the last 24 hours
```

### Alert Notifications

```typescript
// Slack notification
async function sendSlackAlert(alert: Alert) {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL;
  
  await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      channel: '#alerts',
      username: 'ERP Alert Bot',
      icon_emoji: ':warning:',
      attachments: [{
        color: alert.severity === 'critical' ? 'danger' : 'warning',
        title: alert.name,
        text: alert.message,
        fields: [
          { title: 'Severity', value: alert.severity, short: true },
          { title: 'Time', value: new Date().toISOString(), short: true },
        ],
      }],
    }),
  });
}
```

---

## Health Checks

### Application Health

```typescript
// /api/health endpoint
interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  version: string;
  checks: {
    database: HealthCheck;
    cache: HealthCheck;
    storage: HealthCheck;
  };
}

app.get('/api/health', async (req, res) => {
  const checks = {
    database: await checkDatabase(),
    cache: await checkCache(),
    storage: await checkStorage(),
  };
  
  const status = Object.values(checks).every(c => c.healthy)
    ? 'healthy'
    : Object.values(checks).some(c => c.healthy)
    ? 'degraded'
    : 'unhealthy';
  
  res.status(status === 'unhealthy' ? 503 : 200).json({
    status,
    timestamp: new Date().toISOString(),
    version: process.env.APP_VERSION,
    checks,
  });
});
```

### Readiness Probe

```typescript
// /api/ready endpoint
app.get('/api/ready', async (req, res) => {
  // Check if app is ready to receive traffic
  const isReady = await Promise.all([
    checkDatabaseConnection(),
    checkCacheConnection(),
  ]).then(results => results.every(Boolean));
  
  res.status(isReady ? 200 : 503).send();
});
```

### Liveness Probe

```typescript
// /api/live endpoint
app.get('/api/live', (req, res) => {
  // Just check if the process is alive
  res.status(200).send('OK');
});
```

---

## Incident Response

### Severity Levels

| Level | Description | Response Time | Resolution Time |
|-------|-------------|---------------|-----------------|
| P1 | Service down | 5 minutes | 1 hour |
| P2 | Degraded service | 15 minutes | 4 hours |
| P3 | Minor issues | 1 hour | 24 hours |
| P4 | Low priority | 4 hours | 1 week |

### Runbook Template

```markdown
# Incident: High Error Rate

## Symptoms
- Error rate above 5%
- HTTP 500 responses increasing

## Investigation Steps
1. Check application logs: `kubectl logs -f deployment/api`
2. Check database connections: `SELECT count(*) FROM pg_stat_activity`
3. Check memory usage: `kubectl top pods`
4. Review recent deployments

## Resolution Steps
1. If database issue: Restart connection pool
2. If memory issue: Scale horizontally
3. If code issue: Rollback deployment

## Escalation
- Primary: DevOps team
- Secondary: Engineering Manager
```

---

*Document Version: 1.0*
*Last Updated: 2024*
