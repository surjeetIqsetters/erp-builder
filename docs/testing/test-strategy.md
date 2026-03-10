# Real Estate ERP - Testing Strategy

## Overview

This document defines the testing approach and standards for the Real Estate ERP platform.

---

## Testing Pyramid

```
                 ┌─────────────────┐
                 │    E2E Tests    │
                 │   (Critical     │
                 │    Flows)       │
                 └────────┬────────┘
                          │
              ┌───────────┴───────────┐
              │   Integration Tests   │
              │   (API + Services)    │
              └───────────┬───────────┘
                          │
         ┌────────────────┴────────────────┐
         │         Unit Tests              │
         │   (Services, Repositories,      │
         │    Utilities, Validators)       │
         └─────────────────────────────────┘
```

### Coverage Targets

| Level | Target | Focus |
|-------|--------|-------|
| Unit Tests | 70% | Business logic |
| Integration Tests | 60% | API endpoints |
| E2E Tests | 20% | Critical user journeys |

---

## Testing Stack

| Type | Tools | Purpose |
|------|-------|---------|
| Unit | Jest, ts-jest | Service & utility testing |
| Integration | Jest, Supertest | API testing |
| E2E | Playwright | User flow testing |
| Mocking | jest.mock, MSW | External dependencies |
| Coverage | Istanbul | Code coverage reports |

---

## Unit Testing

### Test Structure

```typescript
describe('LeadService', () => {
  describe('createLead', () => {
    it('should create a lead with valid data', async () => {
      // Arrange
      const data = {
        name: 'John Doe',
        phone: '+91-98765-43210',
        source: 'WEBSITE',
      };
      
      // Act
      const result = await leadService.createLead(data, mockUser);
      
      // Assert
      expect(result).toBeDefined();
      expect(result.name).toBe('John Doe');
      expect(result.score).toBeGreaterThan(0);
    });

    it('should throw ValidationError for invalid phone', async () => {
      // Arrange
      const data = { name: 'John', phone: 'invalid' };
      
      // Act & Assert
      await expect(
        leadService.createLead(data, mockUser)
      ).rejects.toThrow(ValidationError);
    });

    it('should auto-assign lead based on round-robin', async () => {
      // Test round-robin assignment logic
    });
  });
});
```

### Service Tests

```typescript
// tests/services/booking.service.test.ts
describe('BookingService', () => {
  let bookingService: BookingService;
  let mockBookingRepo: jest.Mocked<BookingRepository>;
  let mockPropertyRepo: jest.Mocked<PropertyRepository>;
  let mockEventBus: jest.Mocked<EventBus>;

  beforeEach(() => {
    mockBookingRepo = createMockRepository();
    mockPropertyRepo = createMockRepository();
    mockEventBus = { publish: jest.fn() } as any;
    
    bookingService = new BookingService(
      mockBookingRepo,
      mockPropertyRepo,
      mockEventBus
    );
  });

  describe('createBooking', () => {
    it('should create booking and update property status', async () => {
      // Arrange
      const data = { customerId: 'cust_1', propertyId: 'prop_1' };
      mockPropertyRepo.findById.mockResolvedValue({ 
        id: 'prop_1', 
        status: 'AVAILABLE' 
      });
      mockBookingRepo.create.mockResolvedValue({ id: 'book_1', ...data });

      // Act
      const result = await bookingService.createBooking(data, mockUser);

      // Assert
      expect(result).toBeDefined();
      expect(mockPropertyRepo.update).toHaveBeenCalledWith(
        'prop_1',
        { status: 'BOOKED' }
      );
      expect(mockEventBus.publish).toHaveBeenCalledWith(
        'booking.created',
        expect.objectContaining({ bookingId: 'book_1' })
      );
    });

    it('should throw error if property not available', async () => {
      mockPropertyRepo.findById.mockResolvedValue({ 
        id: 'prop_1', 
        status: 'BOOKED' 
      });

      await expect(
        bookingService.createBooking({ propertyId: 'prop_1' }, mockUser)
      ).rejects.toThrow(BusinessRuleError);
    });
  });
});
```

### Repository Tests

```typescript
// tests/repositories/lead.repository.test.ts
describe('LeadRepository', () => {
  let repository: LeadRepository;

  beforeEach(async () => {
    // Setup test database
    await setupTestDatabase();
    repository = new LeadRepository(db);
  });

  afterEach(async () => {
    await cleanupTestDatabase();
  });

  describe('findWithFilters', () => {
    it('should filter leads by status', async () => {
      await repository.create({ status: 'NEW', tenantId: 't1' });
      await repository.create({ status: 'CONTACTED', tenantId: 't1' });

      const result = await repository.findWithFilters({ status: 'NEW' });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].status).toBe('NEW');
    });

    it('should respect tenant isolation', async () => {
      await repository.create({ tenantId: 't1', name: 'Lead 1' });
      await repository.create({ tenantId: 't2', name: 'Lead 2' });

      const result = await repository.findWithFilters({}, 't1');

      expect(result.data).toHaveLength(1);
      expect(result.data[0].tenantId).toBe('t1');
    });
  });
});
```

---

## Integration Testing

### API Tests

```typescript
// tests/api/leads.test.ts
import request from 'supertest';
import { app } from '@/app';
import { createTestUser, generateToken } from '@/test/helpers';

describe('Lead API', () => {
  let token: string;
  let user: User;

  beforeEach(async () => {
    user = await createTestUser({ role: 'SALES_EXECUTIVE' });
    token = generateToken(user);
  });

  describe('GET /api/leads', () => {
    it('should return leads list', async () => {
      const response = await request(app)
        .get('/api/leads')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
    });

    it('should enforce authentication', async () => {
      await request(app)
        .get('/api/leads')
        .expect(401);
    });

    it('should filter by status', async () => {
      const response = await request(app)
        .get('/api/leads?status=NEW')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      response.body.data.forEach((lead: any) => {
        expect(lead.status).toBe('NEW');
      });
    });

    it('should paginate results', async () => {
      const response = await request(app)
        .get('/api/leads?page=1&limit=10')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(10);
    });
  });

  describe('POST /api/leads', () => {
    it('should create a lead', async () => {
      const response = await request(app)
        .post('/api/leads')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'John Doe',
          phone: '+91-98765-43210',
          source: 'WEBSITE',
        })
        .expect(201);

      expect(response.body.data.name).toBe('John Doe');
    });

    it('should validate phone format', async () => {
      const response = await request(app)
        .post('/api/leads')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'John',
          phone: 'invalid',
        })
        .expect(400);

      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });
});
```

### Authentication Tests

```typescript
// tests/api/auth.test.ts
describe('Authentication API', () => {
  describe('POST /api/v1/auth/login', () => {
    it('should login with valid credentials', async () => {
      const user = await createTestUser({ 
        email: 'test@example.com',
        password: 'Password123!' 
      });

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'Password123!',
        })
        .expect(200);

      expect(response.body.data.accessToken).toBeDefined();
      expect(response.body.data.refreshToken).toBeDefined();
    });

    it('should reject invalid credentials', async () => {
      await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'wrongpassword',
        })
        .expect(401);
    });

    it('should lock account after 5 failed attempts', async () => {
      const user = await createTestUser();

      for (let i = 0; i < 5; i++) {
        await request(app)
          .post('/api/v1/auth/login')
          .send({ email: user.email, password: 'wrong' });
      }

      await request(app)
        .post('/api/v1/auth/login')
        .send({ email: user.email, password: 'wrong' })
        .expect(423); // Locked
    });
  });
});
```

---

## E2E Testing

### Playwright Tests

```typescript
// e2e/booking-flow.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Booking Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Login
    await page.goto('/login');
    await page.fill('[name="email"]', 'sales@example.com');
    await page.fill('[name="password"]', 'password');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');
  });

  test('should complete booking flow', async ({ page }) => {
    // Navigate to leads
    await page.click('text=Leads');
    await expect(page.locator('h1')).toContainText('Lead Management');

    // Create new lead
    await page.click('text=Add Lead');
    await page.fill('[name="name"]', 'Test Customer');
    await page.fill('[name="phone"]', '+91-98765-43210');
    await page.click('button:has-text("Save")');

    // Verify lead created
    await expect(page.locator('text=Test Customer')).toBeVisible();

    // Navigate to property
    await page.click('text=Inventory');
    await page.click('[data-testid="property-A101"]');

    // Create booking
    await page.click('text=Book Unit');
    await page.selectOption('[name="customerId"]', 'Test Customer');
    await page.click('button:has-text("Confirm Booking")');

    // Verify booking created
    await expect(page.locator('text=Booking Confirmed')).toBeVisible();
  });

  test('should handle payment recording', async ({ page }) => {
    await page.goto('/bookings');
    await page.click('[data-testid="booking-1"]');
    await page.click('text=Record Payment');
    
    await page.fill('[name="amount"]', '500000');
    await page.selectOption('[name="paymentMode"]', 'BANK_TRANSFER');
    await page.click('button:has-text("Save")');

    await expect(page.locator('text=Payment recorded')).toBeVisible();
  });
});
```

### Critical User Journeys

```typescript
// e2e/critical-flows.spec.ts

test.describe('Critical Business Flows', () => {
  test('Complete sales cycle: Lead → Booking → Payment', async ({ page }) => {
    // 1. Create lead
    // 2. Schedule site visit
    // 3. Create quotation
    // 4. Create booking
    // 5. Record payment
    // 6. Generate agreement
  });

  test('Customer portal booking view', async ({ page }) => {
    // 1. Customer login
    // 2. View bookings
    // 3. Download documents
    // 4. View payment schedule
    // 5. Submit support ticket
  });

  test('Admin user management', async ({ page }) => {
    // 1. Create user
    // 2. Assign role
    // 3. Set permissions
    // 4. Verify access
  });
});
```

---

## Test Data Management

### Factories

```typescript
// tests/factories/lead.factory.ts
import { Factory } from 'rosie';

export const LeadFactory = new Factory()
  .sequence('id', (n) => `lead_${n}`)
  .attr('name', 'John Doe')
  .attr('phone', '+91-98765-43210')
  .attr('email', 'john@example.com')
  .attr('status', 'NEW')
  .attr('source', 'WEBSITE')
  .attr('tenantId', 'tenant_test');

// Usage
const lead = LeadFactory.build({ status: 'CONTACTED' });
const leads = LeadFactory.buildList(10);
```

### Database Setup

```typescript
// tests/setup/database.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function setupTestDatabase() {
  // Clean all tables
  const tables = ['Lead', 'Booking', 'Customer', 'User'];
  for (const table of tables) {
    await prisma.$executeRaw`DELETE FROM "${table}"`;
  }

  // Seed reference data
  await seedReferenceData();
}

export async function cleanupTestDatabase() {
  await prisma.$disconnect();
}
```

---

## Mocking Strategies

### External Services

```typescript
// tests/mocks/payment-gateway.mock.ts
export const mockPaymentGateway = {
  createOrder: jest.fn().mockResolvedValue({
    orderId: 'order_123',
    amount: 500000,
    currency: 'INR',
  }),
  verifyPayment: jest.fn().mockResolvedValue({
    verified: true,
    paymentId: 'pay_456',
  }),
};

// In tests
jest.mock('@/services/payment-gateway', () => mockPaymentGateway);
```

### API Mocking with MSW

```typescript
// tests/mocks/handlers.ts
import { rest } from 'msw';

export const handlers = [
  rest.post('/api/payment-gateway/create', (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        success: true,
        data: { orderId: 'test_order' },
      })
    );
  }),
];

// Setup
const server = setupServer(...handlers);
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

---

## Coverage Reporting

### Configuration

```javascript
// jest.config.js
module.exports = {
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/index.ts',
    '!src/types/**',
  ],
};
```

### Reports

```bash
# Generate coverage report
bun run test:coverage

# View HTML report
open coverage/lcov-report/index.html
```

---

## CI/CD Integration

### GitHub Actions

```yaml
# .github/workflows/test.yml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
    
    steps:
      - uses: actions/checkout@v3
      
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      
      - run: bun install
      
      - name: Run unit tests
        run: bun run test:unit --coverage
      
      - name: Run integration tests
        run: bun run test:integration
        env:
          DATABASE_URL: postgresql://postgres:test@localhost:5432/test
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

---

## Test Commands

```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:unit": "jest --testPathPattern=tests/unit",
    "test:integration": "jest --testPathPattern=tests/integration",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui"
  }
}
```

---

*Document Version: 1.0*
*Last Updated: 2024*
