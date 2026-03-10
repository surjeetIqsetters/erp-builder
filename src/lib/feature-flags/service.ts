/**
 * ============================================
 * FEATURE FLAGS SERVICE
 * ============================================
 * 
 * Features:
 * - Kill switches for heavy features
 * - Gradual rollouts
 * - User-based targeting
 * - Environment-based defaults
 * - Runtime toggle without redeploy
 */

interface FeatureFlag {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  rolloutPercentage: number; // 0-100
  targetUsers: string[]; // User IDs
  targetRoles: string[]; // Role codes
  targetEnvironments: string[]; // dev, staging, production
  killSwitch: boolean; // Emergency off
  createdAt: Date;
  updatedAt: Date;
}

interface FeatureFlagConfig {
  key: string;
  name: string;
  description?: string;
  defaultEnabled?: boolean;
  rolloutPercentage?: number;
  targetRoles?: string[];
}

// Default feature flags
const DEFAULT_FLAGS: Record<string, FeatureFlag> = {
  // Analytics Features
  ANALYTICS_ADVANCED: {
    key: 'ANALYTICS_ADVANCED',
    name: 'Advanced Analytics',
    description: 'Heavy analytics with predictions and trends',
    enabled: true,
    rolloutPercentage: 100,
    targetUsers: [],
    targetRoles: [],
    targetEnvironments: ['production', 'staging', 'development'],
    killSwitch: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  ANALYTICS_REALTIME: {
    key: 'ANALYTICS_REALTIME',
    name: 'Real-time Analytics',
    description: 'Real-time dashboard updates via WebSocket',
    enabled: true,
    rolloutPercentage: 50,
    targetUsers: [],
    targetRoles: ['SUPER_ADMIN', 'MANAGING_DIRECTOR'],
    targetEnvironments: ['production', 'staging', 'development'],
    killSwitch: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  
  // Heavy Data Features
  ETL_PIPELINE: {
    key: 'ETL_PIPELINE',
    name: 'ETL Pipeline',
    description: 'Data engineering ETL processes',
    enabled: true,
    rolloutPercentage: 100,
    targetUsers: [],
    targetRoles: [],
    targetEnvironments: ['production', 'staging'],
    killSwitch: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  EXPORT_LARGE_DATA: {
    key: 'EXPORT_LARGE_DATA',
    name: 'Large Data Export',
    description: 'Export more than 10,000 records',
    enabled: true,
    rolloutPercentage: 100,
    targetUsers: [],
    targetRoles: ['SUPER_ADMIN', 'MANAGING_DIRECTOR', 'SALES_MANAGER'],
    targetEnvironments: ['production', 'staging', 'development'],
    killSwitch: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  
  // AI Features
  AI_PREDICTIONS: {
    key: 'AI_PREDICTIONS',
    name: 'AI Predictions',
    description: 'ML-based predictions for sales and revenue',
    enabled: false,
    rolloutPercentage: 25,
    targetUsers: [],
    targetRoles: ['SUPER_ADMIN'],
    targetEnvironments: ['staging', 'development'],
    killSwitch: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  FRAUD_DETECTION_AI: {
    key: 'FRAUD_DETECTION_AI',
    name: 'AI Fraud Detection',
    description: 'AI-powered fraud detection system',
    enabled: true,
    rolloutPercentage: 100,
    targetUsers: [],
    targetRoles: [],
    targetEnvironments: ['production', 'staging', 'development'],
    killSwitch: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  
  // Communication Features
  SMS_NOTIFICATIONS: {
    key: 'SMS_NOTIFICATIONS',
    name: 'SMS Notifications',
    description: 'Send SMS notifications to users',
    enabled: true,
    rolloutPercentage: 100,
    targetUsers: [],
    targetRoles: [],
    targetEnvironments: ['production'],
    killSwitch: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  EMAIL_MARKETING: {
    key: 'EMAIL_MARKETING',
    name: 'Email Marketing',
    description: 'Automated email marketing campaigns',
    enabled: true,
    rolloutPercentage: 100,
    targetUsers: [],
    targetRoles: ['SUPER_ADMIN', 'MARKETING_MANAGER'],
    targetEnvironments: ['production', 'staging'],
    killSwitch: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  
  // Performance Features
  QUERY_BATCHING: {
    key: 'QUERY_BATCHING',
    name: 'Query Batching',
    description: 'Batch database queries for performance',
    enabled: true,
    rolloutPercentage: 100,
    targetUsers: [],
    targetRoles: [],
    targetEnvironments: ['production', 'staging', 'development'],
    killSwitch: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  AGGRESSIVE_CACHING: {
    key: 'AGGRESSIVE_CACHING',
    name: 'Aggressive Caching',
    description: 'Extended cache TTLs for better performance',
    enabled: true,
    rolloutPercentage: 100,
    targetUsers: [],
    targetRoles: [],
    targetEnvironments: ['production'],
    killSwitch: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  
  // Experimental Features
  DARK_MODE: {
    key: 'DARK_MODE',
    name: 'Dark Mode',
    description: 'UI dark mode support',
    enabled: true,
    rolloutPercentage: 100,
    targetUsers: [],
    targetRoles: [],
    targetEnvironments: ['production', 'staging', 'development'],
    killSwitch: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  NEW_DASHBOARD: {
    key: 'NEW_DASHBOARD',
    name: 'New Dashboard Design',
    description: 'Experimental dashboard redesign',
    enabled: false,
    rolloutPercentage: 10,
    targetUsers: [],
    targetRoles: [],
    targetEnvironments: ['development'],
    killSwitch: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
};

/**
 * Feature Flags Service
 */
class FeatureFlagsService {
  private flags: Map<string, FeatureFlag> = new Map();
  private environment: string;

  constructor() {
    this.environment = process.env.NODE_ENV || 'development';
    this.initializeFlags();
  }

  private initializeFlags(): void {
    for (const [key, flag] of Object.entries(DEFAULT_FLAGS)) {
      this.flags.set(key, { ...flag });
    }
  }

  /**
   * Check if a feature is enabled for a user
   */
  isEnabled(
    key: string,
    options?: {
      userId?: string;
      userRole?: string;
    }
  ): boolean {
    const flag = this.flags.get(key);
    
    // Unknown flags are disabled by default
    if (!flag) return false;
    
    // Kill switch takes precedence
    if (flag.killSwitch) return false;
    
    // Check environment
    if (flag.targetEnvironments.length > 0 && !flag.targetEnvironments.includes(this.environment)) {
      return false;
    }
    
    // Not enabled globally
    if (!flag.enabled) return false;
    
    // Check role targeting
    if (flag.targetRoles.length > 0 && options?.userRole) {
      if (!flag.targetRoles.includes(options.userRole)) {
        return false;
      }
    }
    
    // Check user targeting (whitelist)
    if (flag.targetUsers.length > 0 && options?.userId) {
      if (!flag.targetUsers.includes(options.userId)) {
        return false;
      }
    }
    
    // Check rollout percentage
    if (flag.rolloutPercentage < 100) {
      // Use consistent hash for user-based rollout
      if (options?.userId) {
        const hash = this.hashString(options.userId + key);
        const percentage = (hash % 100) + 1;
        return percentage <= flag.rolloutPercentage;
      }
      return false;
    }
    
    return true;
  }

  /**
   * Simple string hash
   */
  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  /**
   * Enable a feature
   */
  enable(key: string): boolean {
    const flag = this.flags.get(key);
    if (!flag) return false;
    flag.enabled = true;
    flag.updatedAt = new Date();
    return true;
  }

  /**
   * Disable a feature
   */
  disable(key: string): boolean {
    const flag = this.flags.get(key);
    if (!flag) return false;
    flag.enabled = false;
    flag.updatedAt = new Date();
    return true;
  }

  /**
   * Emergency kill switch - immediately disable a feature
   */
  killSwitch(key: string): boolean {
    const flag = this.flags.get(key);
    if (!flag) return false;
    flag.killSwitch = true;
    flag.enabled = false;
    flag.updatedAt = new Date();
    console.warn(`🚨 KILL SWITCH ACTIVATED for feature: ${key}`);
    return true;
  }

  /**
   * Reset kill switch
   */
  resetKillSwitch(key: string): boolean {
    const flag = this.flags.get(key);
    if (!flag) return false;
    flag.killSwitch = false;
    flag.updatedAt = new Date();
    return true;
  }

  /**
   * Set rollout percentage
   */
  setRollout(key: string, percentage: number): boolean {
    const flag = this.flags.get(key);
    if (!flag) return false;
    flag.rolloutPercentage = Math.min(100, Math.max(0, percentage));
    flag.updatedAt = new Date();
    return true;
  }

  /**
   * Add user to whitelist
   */
  addTargetUser(key: string, userId: string): boolean {
    const flag = this.flags.get(key);
    if (!flag) return false;
    if (!flag.targetUsers.includes(userId)) {
      flag.targetUsers.push(userId);
      flag.updatedAt = new Date();
    }
    return true;
  }

  /**
   * Remove user from whitelist
   */
  removeTargetUser(key: string, userId: string): boolean {
    const flag = this.flags.get(key);
    if (!flag) return false;
    flag.targetUsers = flag.targetUsers.filter(id => id !== userId);
    flag.updatedAt = new Date();
    return true;
  }

  /**
   * Get all flags
   */
  getAllFlags(): FeatureFlag[] {
    return Array.from(this.flags.values());
  }

  /**
   * Get flag by key
   */
  getFlag(key: string): FeatureFlag | undefined {
    return this.flags.get(key);
  }

  /**
   * Create or update a flag
   */
  setFlag(config: FeatureFlagConfig): FeatureFlag {
    const existing = this.flags.get(config.key);
    
    if (existing) {
      existing.name = config.name;
      existing.description = config.description || existing.description;
      existing.enabled = config.defaultEnabled ?? existing.enabled;
      existing.rolloutPercentage = config.rolloutPercentage ?? existing.rolloutPercentage;
      existing.targetRoles = config.targetRoles ?? existing.targetRoles;
      existing.updatedAt = new Date();
      return existing;
    }
    
    const newFlag: FeatureFlag = {
      key: config.key,
      name: config.name,
      description: config.description || '',
      enabled: config.defaultEnabled ?? false,
      rolloutPercentage: config.rolloutPercentage ?? 100,
      targetUsers: [],
      targetRoles: config.targetRoles ?? [],
      targetEnvironments: ['production', 'staging', 'development'],
      killSwitch: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    this.flags.set(config.key, newFlag);
    return newFlag;
  }
}

// Export singleton
export const featureFlags = new FeatureFlagsService();
export { FeatureFlagsService };
export type { FeatureFlag, FeatureFlagConfig };
