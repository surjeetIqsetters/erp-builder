# Architecture Decision Record: Advanced ERP Features

## Document Information
- **Date**: 2024
- **Status**: Approved
- **Decision Makers**: Platform Architecture Team

---

# Feature 1: Customer Portal - Payment Gateway & Digital Signatures

## 1. Problem Statement
Customers need to:
- Make payments online via multiple payment methods (UPI, Cards, NetBanking, Wallets)
- Sign documents digitally (agreements, KYC forms) from the portal
- Track payment history and download receipts
- Receive payment reminders and confirmations

## 2. Users
- **Primary**: End Customers (buyers/investors)
- **Secondary**: Finance Managers (monitor payments), Legal Managers (document signing)

## 3. System Impact Analysis

### Client (Frontend)
- Payment checkout UI with multiple methods
- Payment history and receipts view
- Digital signature pad component
- Document signing workflow
- E-Sign integration UI

### API Layer
- `/api/payments/gateway/*` - Payment gateway endpoints
- `/api/payments/verify` - Payment verification
- `/api/signatures/*` - Digital signature endpoints
- `/api/documents/sign` - Document signing

### Business Logic
- Payment processing service
- Payment verification service
- Digital signature service
- Document locking service
- Webhook handlers

### Database
- PaymentGatewayTransaction model
- DigitalSignature model
- SignedDocument model

### External Services
- Razorpay/PayTM/PhonePe APIs
- Aadhaar eSign API
- DocuSign/Adobe Sign API

## 4. Data Model - See Prisma Schema Update

## 5. API Design

### Payment Gateway APIs
```
POST   /api/payments/gateway/create-order     - Create payment order
POST   /api/payments/gateway/verify           - Verify payment
POST   /api/payments/gateway/webhook          - Webhook handler
GET    /api/payments/gateway/methods          - Available payment methods
POST   /api/payments/gateway/refund           - Initiate refund
GET    /api/payments/gateway/transactions     - Transaction history
```

### Digital Signature APIs
```
POST   /api/signatures/initiate               - Initiate signing
POST   /api/signatures/verify-otp             - Verify OTP for signing
POST   /api/signatures/aadhaar-esign          - Aadhaar eSign
POST   /api/signatures/complete               - Complete signature
GET    /api/signatures/status/:id             - Check status
GET    /api/documents/:id/sign                - Get document for signing
POST   /api/documents/:id/sign                - Sign document
```

## 6. Performance Plan
- Use webhook processing queue for payment confirmations
- Cache payment methods list
- Implement idempotency keys for payment operations
- Use connection pooling for database
- Store signed documents in CDN

## 7. Security Plan
- PCI-DSS compliance considerations (tokenization)
- HTTPS only for all transactions
- IP whitelisting for webhook endpoints
- Signature verification for all webhooks
- Rate limiting on payment endpoints
- Encrypted storage for sensitive data
- Audit trail for all operations

---

# Feature 2: WhatsApp Integration - Lead Communication Automation

## 1. Problem Statement
- Sales team spends 40% time on manual follow-ups
- Inconsistent communication with leads
- No tracking of WhatsApp conversations
- Slow response times affect conversion rates
- Need automated nurture campaigns

## 2. Users
- **Primary**: Sales Executives, Telecallers
- **Secondary**: Sales Managers, Marketing Team
- **End Users**: Leads, Customers, Channel Partners

## 3. System Impact Analysis

### Client (Frontend)
- WhatsApp chat interface
- Template message selector
- Campaign manager
- Conversation dashboard
- Broadcast scheduler

### API Layer
- `/api/whatsapp/send` - Send messages
- `/api/whatsapp/templates` - Template management
- `/api/whatsapp/webhook` - Incoming message handler
- `/api/whatsapp/campaigns` - Campaign management

### Database
- WhatsAppMessage model
- WhatsAppTemplate model
- WhatsAppCampaign model
- WhatsAppConversation model

### External Services
- WhatsApp Business API
- Meta Cloud API
- Third-party providers (Wati, Interakt, Gupshup)

## 5. API Design

```
POST   /api/whatsapp/send                    - Send message
POST   /api/whatsapp/send-template           - Send template message
GET    /api/whatsapp/conversations           - List conversations
GET    /api/whatsapp/conversations/:id       - Get conversation with messages
POST   /api/whatsapp/webhook                 - Webhook for incoming messages
GET    /api/whatsapp/templates               - List templates
POST   /api/whatsapp/templates               - Create template
GET    /api/whatsapp/campaigns               - List campaigns
POST   /api/whatsapp/campaigns               - Create campaign
```

---

# Feature 3: Gantt Charts - Project Timeline Visualization

## 1. Problem Statement
- Project managers need visual timeline of construction phases
- Track dependencies between tasks
- Monitor delays and their impact
- Resource allocation planning
- Progress vs planned comparison

## 2. Users
- **Primary**: Project Managers, Construction Managers
- **Secondary**: Super Admin, Platform Owner
- **View Only**: Customers (construction progress)

## 3. System Impact Analysis

### Client (Frontend)
- Interactive Gantt chart component
- Drag-and-drop task scheduling
- Dependency line visualization
- Progress indicators
- Milestone markers
- Resource allocation view

### API Layer
- `/api/gantt/projects/:id` - Project timeline data
- `/api/gantt/tasks` - Task management
- `/api/gantt/milestones` - Milestone management
- `/api/gantt/resources` - Resource allocation

### Database
- GanttTask model
- GanttMilestone model
- GanttDependency model
- GanttResource model

## 5. API Design

```
GET    /api/gantt/projects/:id                - Get project Gantt data
POST   /api/gantt/tasks                       - Create task
PUT    /api/gantt/tasks/:id                   - Update task
DELETE /api/gantt/tasks/:id                   - Delete task
POST   /api/gantt/tasks/:id/dependencies      - Add dependency
DELETE /api/gantt/dependencies/:id            - Remove dependency
POST   /api/gantt/milestones                  - Create milestone
GET    /api/gantt/resources                   - Get resource allocations
POST   /api/gantt/snapshots                   - Create baseline/snapshot
GET    /api/gantt/critical-path/:projectId    - Calculate critical path
```

---

# Feature 4: Tally Integration - Financial Sync

## 1. Problem Statement
- Double entry of financial data in ERP and Tally
- Manual reconciliation is error-prone
- Delayed financial reporting
- GST filing requires Tally data
- Need real-time sync of payments, invoices, receipts

## 2. Users
- **Primary**: Finance Managers, Accountants
- **Secondary**: Super Admin
- **System**: Automated sync processes

## 3. System Impact Analysis

### Client (Frontend)
- Tally sync dashboard
- Manual sync triggers
- Sync status indicators
- Error resolution interface
- Mapping configuration

### API Layer
- `/api/tally/sync` - Trigger sync
- `/api/tally/status` - Sync status
- `/api/tally/mappings` - Ledger mappings
- `/api/tally/reconcile` - Reconciliation

### Database
- TallySync model
- TallyMapping model
- TallySyncLog model
- TallyLedger model

### External Services
- Tally.ERP 9 / Tally Prime
- Tally ODBC Server
- Tally XML API

## 5. API Design

```
GET    /api/tally/status                      - Get sync status
POST   /api/tally/sync                        - Trigger manual sync
POST   /api/tally/sync/payment/:id            - Sync single payment
POST   /api/tally/sync/invoice/:id            - Sync single invoice
GET    /api/tally/mappings                    - Get ledger mappings
POST   /api/tally/mappings                    - Create mapping
GET    /api/tally/logs                        - Get sync logs
POST   /api/tally/reconcile                   - Run reconciliation
GET    /api/tally/configuration               - Get Tally config
PUT    /api/tally/configuration               - Update Tally config
POST   /api/tally/test-connection             - Test Tally connection
```

---

## Implementation Priority

### Phase 1: Database Schema Updates
1. Add all new models to Prisma schema
2. Run migration

### Phase 2: Payment Gateway
1. Core API endpoints
2. Payment UI components
3. Webhook handling

### Phase 3: WhatsApp Integration
1. Template management
2. Message sending
3. Conversation tracking

### Phase 4: Gantt Charts
1. Task data structure
2. Visualization component
3. Dependencies handling

### Phase 5: Tally Integration
1. Connection setup
2. Sync mechanisms
3. Reconciliation

---

## Conclusion

This architecture document provides a comprehensive blueprint for implementing the four advanced features. Each feature follows the same systematic approach with clear problem definition, user identification, system impact analysis, data modeling, API design, and operational considerations.
