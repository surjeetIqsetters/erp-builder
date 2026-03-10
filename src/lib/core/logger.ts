/**
 * ============================================
 * LOGGER MODULE
 * ============================================
 * 
 * Purpose: Centralized logging utility with multiple transports
 * and structured logging support.
 * 
 * Features:
 * - Multiple log levels (debug, info, warn, error)
 * - Structured JSON logging for production
 * - Pretty printing for development
 * - Request/response logging
 * - Error stack trace capture
 * 
 * Usage:
 * ```typescript
 * import { logger } from '@/lib/core/logger';
 * 
 * logger.info('User logged in', { userId: '123' });
 * logger.error('Payment failed', { error: err, bookingId: '456' });
 * ```
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: Record<string, unknown>;
  traceId?: string;
  userId?: string;
  duration?: number;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

interface LoggerConfig {
  level: LogLevel;
  prettyPrint: boolean;
  includeTimestamp: boolean;
  context?: Record<string, unknown>;
}

/**
 * Logger class implementing singleton pattern
 * for consistent logging across the application
 */
class Logger {
  private static instance: Logger;
  private config: LoggerConfig;
  private levels: Record<LogLevel, number> = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
    fatal: 4,
  };

  private constructor(config?: Partial<LoggerConfig>) {
    this.config = {
      level: (process.env.LOG_LEVEL as LogLevel) || 'info',
      prettyPrint: process.env.NODE_ENV !== 'production',
      includeTimestamp: true,
      ...config,
    };
  }

  /**
   * Get singleton instance of Logger
   */
  public static getInstance(config?: Partial<LoggerConfig>): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger(config);
    }
    return Logger.instance;
  }

  /**
   * Format log entry for output
   */
  private formatEntry(entry: LogEntry): string {
    if (this.config.prettyPrint) {
      const colors: Record<LogLevel, string> = {
        debug: '\x1b[36m', // cyan
        info: '\x1b[32m',  // green
        warn: '\x1b[33m',  // yellow
        error: '\x1b[31m', // red
        fatal: '\x1b[35m', // magenta
      };
      const reset = '\x1b[0m';
      const color = colors[entry.level];
      
      let output = `${color}[${entry.level.toUpperCase().padEnd(5)}]${reset} `;
      output += `${entry.timestamp} `;
      output += `${entry.message}`;
      
      if (entry.context && Object.keys(entry.context).length > 0) {
        output += ` ${JSON.stringify(entry.context, null, 2)}`;
      }
      
      if (entry.error) {
        output += `\n  Error: ${entry.error.name}: ${entry.error.message}`;
        if (entry.error.stack) {
          output += `\n  ${entry.error.stack}`;
        }
      }
      
      if (entry.duration !== undefined) {
        output += ` (${entry.duration}ms)`;
      }
      
      return output;
    }

    // Production: JSON format
    return JSON.stringify(entry);
  }

  /**
   * Check if log level should be output
   */
  private shouldLog(level: LogLevel): boolean {
    return this.levels[level] >= this.levels[this.config.level];
  }

  /**
   * Create log entry
   */
  private createEntry(
    level: LogLevel,
    message: string,
    context?: Record<string, unknown>,
    error?: Error
  ): LogEntry {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context: { ...this.config.context, ...context },
    };

    if (error) {
      entry.error = {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }

    return entry;
  }

  /**
   * Log at specified level
   */
  private log(
    level: LogLevel,
    message: string,
    context?: Record<string, unknown>,
    error?: Error
  ): void {
    if (!this.shouldLog(level)) return;

    const entry = this.createEntry(level, message, context, error);
    const formatted = this.formatEntry(entry);

    const outputMethod = level === 'error' || level === 'fatal' 
      ? console.error 
      : level === 'warn' 
        ? console.warn 
        : console.log;

    outputMethod(formatted);
  }

  /**
   * Log debug message
   * Use for detailed debugging information
   */
  debug(message: string, context?: Record<string, unknown>): void {
    this.log('debug', message, context);
  }

  /**
   * Log info message
   * Use for general operational information
   */
  info(message: string, context?: Record<string, unknown>): void {
    this.log('info', message, context);
  }

  /**
   * Log warning message
   * Use for potentially harmful situations
   */
  warn(message: string, context?: Record<string, unknown>): void {
    this.log('warn', message, context);
  }

  /**
   * Log error message
   * Use for error events that might still allow the application to continue
   */
  error(message: string, error?: Error | unknown, context?: Record<string, unknown>): void {
    const err = error instanceof Error ? error : undefined;
    const ctx = error instanceof Error ? context : { ...context, error };
    this.log('error', message, ctx, err);
  }

  /**
   * Log fatal message
   * Use for severe errors that cause application termination
   */
  fatal(message: string, error?: Error, context?: Record<string, unknown>): void {
    this.log('fatal', message, context, error);
  }

  /**
   * Create child logger with additional context
   */
  child(context: Record<string, unknown>): Logger {
    return new Logger({
      ...this.config,
      context: { ...this.config.context, ...context },
    });
  }

  /**
   * Time measurement utility
   */
  time(label: string): { end: (context?: Record<string, unknown>) => void } {
    const start = Date.now();
    return {
      end: (context?: Record<string, unknown>) => {
        const duration = Date.now() - start;
        this.debug(`${label} completed`, { ...context, duration });
      },
    };
  }

  /**
   * Log HTTP request
   */
  request(method: string, path: string, statusCode: number, duration: number): void {
    this.info('HTTP Request', {
      method,
      path,
      statusCode,
      duration,
    });
  }
}

// Export singleton instance
export const logger = Logger.getInstance();

// Export class for testing
export { Logger };
export type { LogLevel, LogEntry, LoggerConfig };
