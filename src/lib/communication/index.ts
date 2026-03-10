/**
 * ============================================
 * COMMUNICATION SERVICES INDEX
 * ============================================
 * 
 * Export all communication-related services
 */

export { emailService, EmailService } from './email.service';
export { smsService, SMSService } from './sms.service';

// Re-export types
export type {
  EmailProvider,
  EmailStatus,
  EmailPriority,
  SendEmailInput,
  EmailLog,
  EmailTemplate,
  EmailCampaign,
  SendResult as EmailSendResult,
  EmailStatistics,
} from './email.service';

export type {
  SMSProvider,
  SMSStatus,
  SMSType,
  SendSMSInput,
  SMSLog,
  SMSTemplate,
  SMSCampaign,
  SendResult as SMSSendResult,
  SMSStatistics,
} from './sms.service';
