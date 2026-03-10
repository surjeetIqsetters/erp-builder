/**
 * ============================================
 * TEST UTILITIES
 * ============================================
 * 
 * Shared utilities for testing
 */

// ============================================
// MOCK DATA GENERATORS
// ============================================

/**
 * Generate mock lead data
 */
export function createMockLead(overrides: Record<string, unknown> = {}) {
  return {
    id: `LEAD-${Date.now()}`,
    name: 'John Doe',
    email: 'john@example.com',
    phone: '+919876543210',
    source: 'WEBSITE',
    status: 'NEW',
    stage: 'NEW',
    priority: 'MEDIUM',
    projectId: 'PROJ-001',
    ...overrides,
  };
}

/**
 * Generate mock customer data
 */
export function createMockCustomer(overrides: Record<string, unknown> = {}) {
  return {
    id: `CUST-${Date.now()}`,
    name: 'Jane Doe',
    email: 'jane@example.com',
    phone: '+919876543211',
    panNumber: 'ABCDE1234F',
    aadhaarNumber: '123456789012',
    status: 'ACTIVE',
    ...overrides,
  };
}

/**
 * Generate mock property data
 */
export function createMockProperty(overrides: Record<string, unknown> = {}) {
  return {
    id: `PROP-${Date.now()}`,
    projectId: 'PROJ-001',
    towerId: 'TOWER-001',
    unitNumber: 'A-101',
    propertyType: 'APARTMENT',
    configuration: '2BHK',
    superArea: 1200,
    carpetArea: 900,
    basePrice: 5000000,
    totalPrice: 5500000,
    status: 'AVAILABLE',
    ...overrides,
  };
}

/**
 * Generate mock booking data
 */
export function createMockBooking(overrides: Record<string, unknown> = {}) {
  return {
    id: `BOOK-${Date.now()}`,
    bookingNumber: `BK-${Date.now()}`,
    customerId: 'CUST-001',
    propertyId: 'PROP-001',
    projectId: 'PROJ-001',
    bookingAmount: 500000,
    agreementValue: 5500000,
    status: 'PENDING',
    paymentPlan: 'CLP',
    ...overrides,
  };
}

/**
 * Generate mock payment data
 */
export function createMockPayment(overrides: Record<string, unknown> = {}) {
  return {
    id: `PAY-${Date.now()}`,
    bookingId: 'BOOK-001',
    amount: 500000,
    paymentMode: 'BANK_TRANSFER',
    status: 'RECEIVED',
    paymentDate: new Date(),
    ...overrides,
  };
}

/**
 * Generate mock user data
 */
export function createMockUser(overrides: Record<string, unknown> = {}) {
  return {
    id: `USER-${Date.now()}`,
    email: 'user@example.com',
    name: 'Test User',
    phone: '+919876543212',
    password: '$2a$10$hashedPassword',
    roleId: 'ROLE-001',
    status: 'ACTIVE',
    ...overrides,
  };
}

// ============================================
// ASSERTION HELPERS
// ============================================

/**
 * Assert that an error is of expected type
 */
export function expectErrorToBe(error: unknown, errorClass: new (...args: unknown[]) => Error, message?: string) {
  if (!(error instanceof errorClass)) {
    throw new Error(`Expected error to be instance of ${errorClass.name}`);
  }
  if (message && !error.message.includes(message)) {
    throw new Error(`Expected error message to contain "${message}", got "${error.message}"`);
  }
}

/**
 * Assert pagination result structure
 */
export function expectPaginatedResult(result: { pagination: Record<string, unknown> }) {
  if (!('data' in result)) throw new Error('Expected result to have data property');
  if (!('pagination' in result)) throw new Error('Expected result to have pagination property');
  const requiredFields = ['page', 'limit', 'total', 'totalPages', 'hasNext', 'hasPrev'];
  for (const field of requiredFields) {
    if (!(field in result.pagination)) {
      throw new Error(`Expected pagination to have ${field} property`);
    }
  }
}

// ============================================
// DATE HELPERS
// ============================================

/**
 * Get date N days from now
 */
export function getDateFromNow(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

/**
 * Get date N days ago
 */
export function getDateDaysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

// ============================================
// STRING HELPERS
// ============================================

/**
 * Generate random string
 */
export function randomString(length: number = 10): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return Array.from({ length }, () => chars.charAt(Math.floor(Math.random() * chars.length))).join('');
}

/**
 * Generate random email
 */
export function randomEmail(): string {
  return `test-${randomString(8)}@example.com`;
}

/**
 * Generate random phone number (Indian format)
 */
export function randomPhone(): string {
  return `+91${Math.floor(6000000000 + Math.random() * 4000000000)}`;
}

// ============================================
// WAIT HELPERS
// ============================================

/**
 * Sleep for specified milliseconds
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Wait for condition to be true
 */
export async function waitFor(
  condition: () => boolean | Promise<boolean>,
  timeout: number = 5000,
  interval: number = 100
): Promise<void> {
  const startTime = Date.now();
  
  while (Date.now() - startTime < timeout) {
    if (await condition()) {
      return;
    }
    await sleep(interval);
  }
  
  throw new Error('Condition not met within timeout');
}
