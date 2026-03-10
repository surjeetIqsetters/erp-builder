/**
 * ============================================
 * JEST SETUP
 * ============================================
 * 
 * Global setup for Jest tests
 */

// Set test environment
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'file:./test.db';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-testing';
process.env.JWT_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

// Mock console methods in tests
const originalConsole = { ...console };

beforeAll(() => {
  global.console = {
    ...originalConsole,
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };
});

// Global test utilities
const testUtils = {
  mockDate: (date: Date) => {
    jest.useFakeTimers();
    jest.setSystemTime(date);
  },
  restoreDate: () => {
    jest.useRealTimers();
  },
  sleep: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),
};

// Assign to global
(global as Record<string, unknown>).testUtils = testUtils;

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks();
});

// Clean up after all tests
afterAll(() => {
  jest.useRealTimers();
});
