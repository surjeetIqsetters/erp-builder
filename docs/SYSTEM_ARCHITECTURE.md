# Real Estate ERP - Comprehensive System Architecture Document

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [Dashboard Requirements by Role](#2-dashboard-requirements-by-role)
3. [Frontend Specifications](#3-frontend-specifications)
4. [Backend Infrastructure](#4-backend-infrastructure)
5. [Database Schema](#5-database-schema)
6. [User Flow Diagrams](#6-user-flow-diagrams)
7. [Security Architecture](#7-security-architecture)
8. [API Reference](#8-api-reference)

---

## 1. Executive Summary

### Platform Overview
This document outlines the comprehensive architecture for a multi-tenant Real Estate ERP platform that serves multiple user roles with distinct responsibilities and access patterns.

### Role Hierarchy
```
┌─────────────────────────────────────────────────────────────────┐
│  LEVEL 0: Platform Owner (Multi-Tenant SaaS Administrator)      │
├─────────────────────────────────────────────────────────────────┤
│  LEVEL 1: Super Admin (Full System Access)                      │
├─────────────────────────────────────────────────────────────────┤
│  LEVEL 2: Managing Director (Organization Head)                  │
├─────────────────────────────────────────────────────────────────┤
│  LEVEL 3: Department Heads (Sales Director, Finance Director)   │
├─────────────────────────────────────────────────────────────────┤
│  LEVEL 4: Managers (Sales Manager, Finance Manager, Legal Mgr)  │
├─────────────────────────────────────────────────────────────────┤
│  LEVEL 5: Team Leads, Support Lead                               │
├─────────────────────────────────────────────────────────────────┤
│  LEVEL 6-7: Executives, Senior Staff                             │
├─────────────────────────────────────────────────────────────────┤
│  LEVEL 8+: External Users (Channel Partners, Vendors, Customers)│
└─────────────────────────────────────────────────────────────────┘
```

### Tenant Architecture
```
┌─────────────────────────────────────────────────────────────────┐
│                     PLATFORM LAYER                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │ Platform    │  │ Subscription│  │ Billing & Payments      │  │
│  │ Admin       │  │ Management  │  │                         │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
├─────────────────────────────────────────────────────────────────┤
│                      TENANT LAYER                                │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │ Tenant A    │  │ Tenant B    │  │ Tenant C    │   ...        │
│  │ ABC Builders│  │ XYZ Const.  │  │ Dream Home  │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
│       │                │                │                        │
│       ▼                ▼                ▼                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │ Users       │  │ Users       │  │ Users       │              │
│  │ Projects    │  │ Projects    │  │ Projects    │              │
│  │ Properties  │  │ Properties  │  │ Properties  │              │
│  │ Leads       │  │ Leads       │  │ Leads       │              │
│  │ Bookings    │  │ Bookings    │  │ Bookings    │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Dashboard Requirements by Role

### 2.1 Platform Owner Dashboard

#### Purpose
Multi-tenant SaaS administrator overseeing all builder companies on the platform.

#### Key Metrics & KPIs
```
┌────────────────────────────────────────────────────────────────────────────┐
│                         PLATFORM OWNER DASHBOARD                            │
├────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │ Total        │  │ Active       │  │ Monthly      │  │ Total        │   │
│  │ Companies    │  │ Subscriptions│  │ Revenue(MRR) │  │ Users        │   │
│  │     127      │  │      98      │  │   ₹24.5L     │  │    3,450     │   │
│  │  +12 this mo │  │   77% active │  │  +8.3% ↑     │  │  Across all  │   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘   │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  ┌─────────────────────────────┐  ┌─────────────────────────────────────┐ │
│  │   SUBSCRIPTION DISTRIBUTION │  │     REVENUE TREND (6 MONTHS)        │ │
│  │                             │  │                                     │ │
│  │   Enterprise  ████████ 23   │  │   ₹30L ─┬─────────────────●─────    │ │
│  │   Professional████████████45│  │   ₹25L ─┤        ●─────────         │ │
│  │   Starter     ██████████ 30 │  │   ₹20L ─┤   ●──────                 │ │
│  │   Trial       ████████ 15   │  │   ₹15L ─┤●─────                     │ │
│  │   Custom      ██ 4          │  │         └───────────────────────    │ │
│  │                             │  │           J  F  M  A  M  J          │ │
│  └─────────────────────────────┘  └─────────────────────────────────────┘ │
│                                                                            │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                    PLATFORM-WIDE RESOURCE USAGE                      │  │
│  │  Leads: 45,230  │  Customers: 12,450  │  Properties: 8,900          │  │
│  │  Bookings: 3,200│  Projects: 234      │  Storage: 1.2TB / 5TB       │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                            │
│  ┌───────────────────────────────────┐  ┌───────────────────────────────┐│
│  │     RECENT TENANT ACTIVITY        │  │    TRIAL CONVERSIONS          ││
│  │  • ABC Builders - New booking     │  │  15 trials expiring in 7 days ││
│  │  • XYZ Constructions - Upgraded   │  │  3 trials converted this week ││
│  │  • Dream Home - Payment received  │  │  Conversion rate: 34%         ││
│  │  • Green Valley - Support ticket  │  │                               ││
│  └───────────────────────────────────┘  └───────────────────────────────┘│
└────────────────────────────────────────────────────────────────────────────┘
```

#### Data Visualizations
| Visualization Type | Purpose | Data Source |
|-------------------|---------|-------------|
| **MRR Chart** | Monthly recurring revenue trend | Subscription + Payment tables |
| **Tenant Distribution** | Subscription plan breakdown | SubscriptionPlan + Tenant |
| **Resource Usage Bar** | Platform-wide resource consumption | TenantUsage aggregates |
| **Conversion Funnel** | Trial to paid conversion | Subscription status changes |
| **Geographic Map** | Tenant distribution by region | Tenant address fields |

#### Quick Actions
- Add New Company
- Manage Subscription Plans
- View All Companies
- Billing & Invoices
- Platform Analytics

---

### 2.2 Super Admin Dashboard

#### Purpose
Full system access within a tenant organization. Manages users, roles, and system configuration.

#### Key Metrics & KPIs
```
┌────────────────────────────────────────────────────────────────────────────┐
│                         SUPER ADMIN DASHBOARD                               │
├────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │ Total Users  │  │ Active       │  │ System       │  │ Storage      │   │
│  │    45        │  │ Sessions     │  │ Health       │  │ Used         │   │
│  │  8 roles     │  │     32       │  │   98.5%      │  │   2.3GB/10GB │   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘   │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  ┌─────────────────────────────┐  ┌─────────────────────────────────────┐ │
│  │    USER ACTIVITY HEATMAP    │  │     ROLE DISTRIBUTION               │ │
│  │                             │  │                                     │ │
│  │   Mon Tue Wed Thu Fri Sat   │  │   Sales Team      ████████ 20       │ │
│  │   9am  ██  ██  ███ ███ ██   │  │   Finance         ████ 8            │ │
│  │   11am ███ ███ ███ ███ ███  │  │   Legal           ███ 5             │ │
│  │   2pm  ███ ███ ███ ███ ███  │  │   Construction    ███ 6             │ │
│  │   4pm  ██  ███ ██  ███ ██   │  │   Marketing      ██ 4               │ │
│  │                             │  │   Support        ██ 2                │ │
│  └─────────────────────────────┘  └─────────────────────────────────────┘ │
│                                                                            │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                    SYSTEM STATUS                                     │  │
│  │  ✓ Database: Healthy (45ms avg)  ✓ Cache: Connected                 │  │
│  │  ✓ API: Operational (99.9%)     ✓ Email: Working                    │  │
│  │  ✓ SMS Gateway: Active          ✓ Backup: Last run 2h ago           │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────────┘
```

#### Features
- **User Management**: Create, edit, deactivate users
- **Role Assignment**: Assign roles and permissions
- **Audit Logs**: View all system activities
- **System Settings**: Configure organization settings
- **Integration Management**: Manage third-party integrations

---

### 2.3 Sales Executive Dashboard

#### Purpose
Front-line sales staff managing leads, follow-ups, and customer interactions.

#### Key Metrics & KPIs
```
┌────────────────────────────────────────────────────────────────────────────┐
│                       SALES EXECUTIVE DASHBOARD                             │
├────────────────────────────────────────────────────────────────────────────┤
│  Sales Executive: Rahul Sharma  │  Today: 15 Jan 2025  │  Target: 80%    │
├────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │ My Leads     │  │ Follow-ups   │  │ Site Visits  │  │ Converted    │   │
│  │     45       │  │    12        │  │     5        │  │     8        │   │
│  │  15 hot      │  │  Due today   │  │  This week   │  │  This month  │   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘   │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  ┌─────────────────────────────┐  ┌─────────────────────────────────────┐ │
│  │      PIPELINE FUNNEL        │  │     TODAY'S TASKS                   │ │
│  │                             │  │                                     │ │
│  │   NEW        ████████ 15    │  │  ☐ Call Mr. Patel (10:00 AM)        │ │
│  │   CONTACTED  ██████████ 20  │  │  ☐ Follow-up Mrs. Gupta (11:30 AM)  │ │
│  │   INTERESTED ██████ 12      │  │  ☐ Site visit - Tower A (2:00 PM)   │ │
│  │   NEGOTIATION ████ 8        │  │  ☐ Send quotation (4:00 PM)         │ │
│  │   BOOKED     ███ 5          │  │  ☐ Update CRM entries               │ │
│  │                             │  │                                     │ │
│  │  Conversion: 15.6%          │  │  [ 5 / 8 tasks completed ]          │ │
│  └─────────────────────────────┘  └─────────────────────────────────────┘ │
│                                                                            │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                    UPCOMING FOLLOW-UPS                                │  │
│  │  Name         │ Project    │ Status    │ Follow-up Date │ Action     │  │
│  │  Amit Shah    │ Tower A    │ Hot       │ Today 2:00 PM  │ [Call]     │  │
│  │  Priya Mehta  │ Tower B    │ Warm      │ Today 4:00 PM  │ [Call]     │  │
│  │  Raj Kumar    │ Villa Proj │ Cold      │ Tomorrow       │ [Email]    │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                            │
│  ┌───────────────────────────────────┐  ┌───────────────────────────────┐│
│  │     PERFORMANCE VS TARGET         │  │    QUICK ACTIONS              ││
│  │                                   │  │  [+ Add Lead] [📞 Make Call]  ││
│  │  Leads:    ████████░░ 80%         │  │  [📅 Schedule Visit]          ││
│  │  Visits:   ██████░░░░ 60%         │  │  [📧 Send Email]              ││
│  │  Bookings: ███████░░░ 70%         │  │  [📄 Generate Quote]          ││
│  │                                   │  │                               ││
│  └───────────────────────────────────┘  └───────────────────────────────┘│
└────────────────────────────────────────────────────────────────────────────┘
```

#### Data Visualizations
| Visualization Type | Purpose | Update Frequency |
|-------------------|---------|------------------|
| **Pipeline Funnel** | Lead conversion tracking | Real-time |
| **Activity Timeline** | Daily tasks and interactions | Real-time |
| **Performance Gauge** | Target vs achievement | Daily |
| **Calendar View** | Follow-up scheduling | Real-time |
| **Lead Score Cards** | Lead prioritization | Real-time |

#### Quick Actions
- Add New Lead
- Log Call
- Schedule Site Visit
- Send Quotation
- Update Lead Status

---

### 2.4 Finance Manager Dashboard

#### Purpose
Manages financial operations, payments, invoices, and commission disbursements.

#### Key Metrics & KPIs
```
┌────────────────────────────────────────────────────────────────────────────┐
│                       FINANCE MANAGER DASHBOARD                             │
├────────────────────────────────────────────────────────────────────────────┤
│  Finance Manager: Priya Verma  │  Month: January 2025  │  Collection: 87% │
├────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │ Total        │  │ Collected    │  │ Outstanding  │  │ Overdue      │   │
│  │ Receivable   │  │ This Month   │  │ Amount       │  │ Amount       │   │
│  │  ₹4.5 Cr     │  │  ₹1.2 Cr     │  │  ₹85 Lakhs   │  │  ₹32 Lakhs   │   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘   │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  ┌─────────────────────────────┐  ┌─────────────────────────────────────┐ │
│  │    COLLECTION TREND         │  │     PAYMENT STATUS BREAKDOWN        │ │
│  │                             │  │                                     │ │
│  │  ₹1.5Cr ─┬───────●──────    │  │   Paid        ████████████ 65%     │ │
│  │  ₹1.0Cr ─┤    ●──           │  │   Pending     ██████ 20%           │ │
│  │  ₹0.5Cr ─┤ ●──              │  │   Overdue     ████ 12%             │ │
│  │          └──────────────    │  │   Part-paid   ██ 3%                │ │
│  │           W1 W2 W3 W4       │  │                                     │ │
│  │                             │  │   Total: ₹4.5 Cr across 234 units   │ │
│  └─────────────────────────────┘  └─────────────────────────────────────┘ │
│                                                                            │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                    PENDING APPROVALS                                 │  │
│  │  Type          │ Amount    │ Requested By │ Days Pending │ Action   │  │
│  │  Discount      │ ₹2.5L     │ Sales Team   │ 2            │ [Approve]│  │
│  │  Waiver        │ ₹45K      │ Collections  │ 1            │ [Review] │  │
│  │  Commission    │ ₹1.2L     │ Partner      │ 3            │ [Process]│  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                            │
│  ┌───────────────────────────────────┐  ┌───────────────────────────────┐│
│  │     COMMISSION SUMMARY            │  │    UPCOMING DUES              ││
│  │                                   │  │                               ││
│  │  Total Payable: ₹8.5L             │  │  15 dues in next 7 days        ││
│  │  Paid: ₹5.2L (61%)                │  │  Total amount: ₹45 Lakhs       ││
│  │  Pending: ₹3.3L (39%)             │  │  [View Schedule]               ││
│  │                                   │  │                               ││
│  │  [Process Commissions]            │  │                               ││
│  └───────────────────────────────────┘  └───────────────────────────────┘│
└────────────────────────────────────────────────────────────────────────────┘
```

#### Features
- **Payment Collection**: Track and record payments
- **Invoice Management**: Generate and send invoices
- **Commission Processing**: Calculate and disburse commissions
- **Financial Reports**: Generate financial statements
- **Approval Workflows**: Approve discounts, waivers

---

### 2.5 Legal Manager Dashboard

#### Purpose
Manages legal documentation, agreements, compliance, and KYC verification.

#### Key Metrics & KPIs
```
┌────────────────────────────────────────────────────────────────────────────┐
│                        LEGAL MANAGER DASHBOARD                              │
├────────────────────────────────────────────────────────────────────────────┤
│  Legal Manager: Amit Joshi  │  Pending Agreements: 23  │  Compliance: 94% │
├────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │ Agreements   │  │ KYC Pending  │  │ Compliance   │  │ Disputes     │   │
│  │ Pending      │  │ Verification │  │ Score        │  │ Active       │   │
│  │     23       │  │     15       │  │    94%       │  │     3        │   │
│  │  5 urgent    │  │  3 critical  │  │  2 issues    │  │  1 high risk │   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘   │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  ┌─────────────────────────────┐  ┌─────────────────────────────────────┐ │
│  │    AGREEMENT STATUS         │  │     KYC VERIFICATION QUEUE          │ │
│  │                             │  │                                     │ │
│  │  Draft     ██████ 12        │  │  Customer      │ Status   │ Action  │ │
│  │  Sent      ████████ 25      │  │  Amit Shah     │ Pending  │ [Review]│ │
│  │  Signed    █████████████ 45 │  │  Priya Mehta   │ Docs OK  │ [Approve│ │
│  │  Executed  ██████████ 30    │  │  Raj Kumar     │ Missing  │ [Request│ │
│  │  Expired   ██ 5             │  │  Sunita Devi   │ Pending  │ [Review]│ │
│  │                             │  │                                     │ │
│  └─────────────────────────────┘  └─────────────────────────────────────┘ │
│                                                                            │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                    COMPLIANCE CHECKLIST                              │  │
│  │  ✓ RERA Registration: Valid till Dec 2025                           │  │
│  │  ✓ GST Filings: Up to date                                          │  │
│  │  ⚠ Project Completion Certificate: Pending for Tower B              │  │
│  │  ✓ Builder-Buyer Agreement: Template updated                        │  │
│  │  ✓ Property Title Clearance: 98% clear                              │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                            │
│  ┌───────────────────────────────────┐  ┌───────────────────────────────┐│
│  │     DOCUMENT TEMPLATES            │  │    QUICK ACTIONS              ││
│  │                                   │  │                               ││
│  │  Agreement Template v2.3          │  │  [📄 New Agreement]           ││
│  │  KYC Checklist                    │  │  [✓ Verify KYC]               ││
│  │  Cancellation Deed                │  │  [📋 Compliance Report]       ││
│  │  Power of Attorney                │  │  [📧 Send for Signature]      ││
│  └───────────────────────────────────┘  └───────────────────────────────┘│
└────────────────────────────────────────────────────────────────────────────┘
```

---

### 2.6 Customer Dashboard

#### Purpose
End customer portal for property buyers to track bookings, payments, and documents.

#### Key Metrics & KPIs
```
┌────────────────────────────────────────────────────────────────────────────┐
│                         CUSTOMER PORTAL                                     │
├────────────────────────────────────────────────────────────────────────────┤
│  Welcome: Amit Shah  │  Booking: BK-2024-0156  │  Unit: A-1203, Tower A   │
├────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │ Unit Value   │  │ Paid Amount  │  │ Outstanding  │  │ Next Due     │   │
│  │  ₹85 Lakhs   │  │  ₹42.5 Lakhs │  │  ₹42.5 Lakhs │  │  ₹4.25 Lakhs │   │
│  │  3BHK, 1450sf│  │    50%       │  │    50%       │  │  15 Feb 2025 │   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘   │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                    PAYMENT PROGRESS                                   │  │
│  │                                                                       │  │
│  │   Booking    Agreement   30%        60%        90%       Handover    │  │
│  │   ✓ Paid     ✓ Paid      ✓ Paid     ○ Due      ○ Due      ○ Due     │  │
│  │   ₹8.5L      ₹8.5L       ₹17L       ₹17L       ₹17L       ₹17L       │  │
│  │                                                                       │  │
│  │   ████████████████████████████░░░░░░░░░░░░░░░░░░░░░░░░░░  50%       │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                            │
│  ┌─────────────────────────────┐  ┌─────────────────────────────────────┐ │
│  │    CONSTRUCTION PROGRESS    │  │     MY DOCUMENTS                    │ │
│  │                             │  │                                     │ │
│  │  Foundation    ✓ 100%       │  │  ✓ Booking Confirmation             │ │
│  │  Structure     ✓ 100%       │  │  ✓ Payment Receipts (5)             │ │
│  │  Brickwork     ● 85%        │  │  ✓ Agreement Copy                   │ │
│  │  Plastering    ○ 40%        │  │  ⏳ Allotment Letter                │ │
│  │  Flooring      ○ 0%         │  │  ⏳ Possession Certificate          │ │
│  │  Possession    Dec 2025     │  │                                     │ │
│  │                             │  │  [View All Documents]               │ │
│  └─────────────────────────────┘  └─────────────────────────────────────┘ │
│                                                                            │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                    QUICK ACTIONS                                      │  │
│  │  [💳 Make Payment]  [📄 Download Receipt]  [📅 Site Visit]           │  │
│  │  [📧 Raise Query]   [📞 Contact Support]  [📋 Payment Schedule]     │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────────┘
```

---

### 2.7 Channel Partner Dashboard

#### Purpose
External sales partners managing their leads, bookings, and commissions.

#### Key Metrics & KPIs
```
┌────────────────────────────────────────────────────────────────────────────┐
│                     CHANNEL PARTNER PORTAL                                  │
├────────────────────────────────────────────────────────────────────────────┤
│  Partner: Sharma Associates  │  Code: CP-00234  │  Tier: Gold              │
├────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │ Total Leads  │  │ Converted    │  │ Commission   │  │ This Month   │   │
│  │    125       │  │     32       │  │ Earned       │  │ Earnings     │   │
│  │  18 active   │  │   25.6%      │  │  ₹12.5 Lakhs │  │  ₹1.8 Lakhs  │   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘   │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  ┌─────────────────────────────┐  ┌─────────────────────────────────────┐ │
│  │    COMMISSION BREAKDOWN     │  │     MY BOOKINGS                     │ │
│  │                             │  │                                     │ │
│  │  Earned:    ████████ ₹12.5L │  │  Customer   │ Unit   │ Status      │ │
│  │  Paid:      ██████ ₹8.5L    │  │  Amit Shah  │ A-1203 │ Confirmed   │ │
│  │  Pending:   ███ ₹4.0L       │  │  Priya      │ B-504  │ Booked      │ │
│  │                             │  │  Rajesh     │ C-302  │ In Process  │ │
│  │  Next Payout: Feb 15, 2025  │  │                                     │ │
│  │  Estimated: ₹1.2L           │  │  [View All Bookings]                │ │
│  └─────────────────────────────┘  └─────────────────────────────────────┘ │
│                                                                            │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                    PERFORMANCE METRICS                                │  │
│  │  Lead Conversion: 25.6% │ Avg Deal Size: ₹75L │ Rating: 4.8/5       │  │
│  │  Response Time: 2.5hrs  │ Customer NPS: 85   │ On-time: 98%         │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                            │
│  ┌───────────────────────────────────┐  ┌───────────────────────────────┐│
│  │     AVAILABLE PROJECTS            │  │    MARKETING MATERIALS        ││
│  │                                   │  │                               ││
│  │  • Tower A - 3 Units Available    │  │  [📄 Brochures]               ││
│  │  • Tower B - 5 Units Available    │  │  [🖼 Floor Plans]              ││
│  │  • Villas - 2 Available           │  │  [📊 Price List]              ││
│  │                                   │  │  [🎬 Virtual Tours]           ││
│  │  [Submit Lead]                    │  │                               ││
│  └───────────────────────────────────┘  └───────────────────────────────┘│
└────────────────────────────────────────────────────────────────────────────┘
```

---

### 2.8 Vendor Dashboard

#### Purpose
External vendors/suppliers managing purchase orders, invoices, and contracts.

#### Key Metrics & KPIs
```
┌────────────────────────────────────────────────────────────────────────────┐
│                        VENDOR PORTAL                                        │
├────────────────────────────────────────────────────────────────────────────┤
│  Vendor: Steel Corp India  │  Category: Construction Materials            │
│  Rating: ★★★★☆ (4.5)  │  Active Since: Jan 2023                           │
├────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │ Active POs   │  │ Pending      │  │ Payments     │  │ Contracts    │   │
│  │     8        │  │ Invoices     │  │ Received     │  │ Active       │   │
│  │  ₹45 Lakhs   │  │     3        │  │  ₹32 Lakhs   │  │     2        │   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘   │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  ┌─────────────────────────────┐  ┌─────────────────────────────────────┐ │
│  │    PURCHASE ORDERS          │  │     PAYMENT STATUS                  │ │
│  │                             │  │                                     │ │
│  │  PO-2025-089  ₹8.5L  Active │  │   Received    ████████████ ₹32L     │ │
│  │  PO-2025-087  ₹5.2L  Active │  │   Pending     ████ ₹12L            │ │
│  │  PO-2025-085  ₹3.1L  Pending│  │   Overdue     ██ ₹2L               │ │
│  │  PO-2025-082  ₹6.8L  Complete│  │                                     │ │
│  │                             │  │   Next Payment: Feb 20, ₹5.2L       │ │
│  │  [View All Orders]          │  │                                     │ │
│  └─────────────────────────────┘  └─────────────────────────────────────┘ │
│                                                                            │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                    PERFORMANCE SCORECARD                              │  │
│  │  On-Time Delivery: 96% │ Quality Rating: 4.6/5 │ Documentation: 98% │  │
│  │  Response Time: 4hrs   │ Price Competitiveness: Good │ Overall: A    │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                            │
│  ┌───────────────────────────────────┐  ┌───────────────────────────────┐│
│  │     QUICK ACTIONS                 │  │    DOCUMENTS                  ││
│  │                                   │  │                               ││
│  │  [📄 Submit Invoice]              │  │  [📋 Contracts]               ││
│  │  [📦 Update Delivery]             │  │  [📊 Statements]              ││
│  │  [💬 Raise Issue]                 │  │  [📄 Invoices]                ││
│  │  [📞 Contact Buyer]               │  │                               ││
│  └───────────────────────────────────┘  └───────────────────────────────┘│
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Frontend Specifications

### 3.1 Navigation Structure

#### Platform Owner Navigation
```
┌─────────────────────────────────────────────────────────────┐
│  PLATFORM ADMIN                                              │
├─────────────────────────────────────────────────────────────┤
│  📊 Dashboard                                                │
│  🏢 Companies                                                │
│     ├─ All Companies                                         │
│     ├─ Add Company                                           │
│     └─ Trial Management                                      │
│  👑 Subscription Plans                                       │
│     ├─ All Plans                                             │
│     └─ Create Plan                                           │
│  💳 Billing                                                  │
│     ├─ Invoices                                              │
│     ├─ Payments                                              │
│     └─ Revenue Reports                                       │
│  📈 Analytics                                                │
│     ├─ Platform Metrics                                      │
│     ├─ Usage Reports                                         │
│     └─ Tenant Analytics                                      │
│  ⚙️ Settings                                                 │
│     ├─ Platform Settings                                     │
│     └─ Integration Management                                │
└─────────────────────────────────────────────────────────────┘
```

#### Sales Executive Navigation
```
┌─────────────────────────────────────────────────────────────┐
│  SALES EXECUTIVE PORTAL                                      │
├─────────────────────────────────────────────────────────────┤
│  📊 Dashboard                                                │
│  👥 My Leads                                                 │
│     ├─ All Leads                                             │
│     ├─ Hot Leads                                             │
│     ├─ Follow-ups Today                                      │
│     └─ Add Lead                                              │
│  📅 Site Visits                                              │
│     ├─ Scheduled                                             │
│     ├─ Completed                                             │
│     └─ Schedule New                                          │
│  🏠 Properties                                               │
│     ├─ Available Units                                       │
│     └─ Project Info                                          │
│  📈 My Performance                                           │
│     ├─ Targets                                               │
│     └─ Achievements                                          │
│  📞 Communication                                            │
│     ├─ Call Log                                              │
│     ├─ Emails                                                │
│     └─ Messages                                              │
└─────────────────────────────────────────────────────────────┘
```

#### Customer Navigation
```
┌─────────────────────────────────────────────────────────────┐
│  CUSTOMER PORTAL                                             │
├─────────────────────────────────────────────────────────────┤
│  🏠 My Home                                                  │
│     ├─ Booking Details                                       │
│     ├─ Unit Information                                      │
│     └─ Project Updates                                       │
│  💳 Payments                                                 │
│     ├─ Payment Schedule                                      │
│     ├─ Make Payment                                          │
│     ├─ Payment History                                       │
│     └─ Download Receipts                                     │
│  📄 Documents                                                │
│     ├─ Agreements                                            │
│     ├─ KYC Documents                                         │
│     └─ All Documents                                         │
│  🏗 Construction                                             │
│     ├─ Progress Updates                                      │
│     └─ Photo Gallery                                         │
│  🎫 Support                                                  │
│     ├─ Raise Ticket                                          │
│     ├─ My Tickets                                            │
│     └─ FAQ                                                   │
│  👤 Profile                                                  │
│     ├─ Personal Details                                      │
│     └─ Settings                                              │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 Component Library

#### Shared UI Components
```
src/components/ui/
├── alert.tsx              # Alert notifications
├── avatar.tsx             # User avatars with initials/images
├── badge.tsx              # Status badges, tags
├── button.tsx             # Primary, secondary, ghost variants
├── card.tsx               # Card containers with header/content/footer
├── chart.tsx              # Chart wrapper (recharts integration)
├── data-table.tsx         # Advanced data table with sorting/filtering
├── dialog.tsx             # Modal dialogs
├── dropdown-menu.tsx      # Context menus
├── form.tsx               # Form components with validation
├── input.tsx              # Text inputs, search fields
├── kpi-card.tsx           # KPI metric display cards
├── progress.tsx           # Progress bars
├── select.tsx             # Dropdown selects
├── sidebar.tsx            # Navigation sidebar
├── skeleton.tsx           # Loading placeholders
├── tabs.tsx               # Tab navigation
├── table.tsx              # Basic table components
├── toast.tsx              # Toast notifications
├── tooltip.tsx            # Hover tooltips
└── widget.tsx             # Dashboard widgets
```

#### Role-Specific Component Structure
```
src/components/
├── platform-admin/          # Platform Owner components
│   ├── PlatformAdminDashboard.tsx
│   ├── TenantManagement.tsx
│   ├── TenantDetail.tsx
│   └── SubscriptionPlansPage.tsx
│
├── erp/
│   ├── super-admin/         # Super Admin components
│   │   ├── SuperAdminDashboard.tsx
│   │   └── TenantManagement.tsx
│   │
│   ├── sales/               # Sales team components
│   │   ├── SalesExecutivePortal.tsx
│   │   ├── SalesManagerPortal.tsx
│   │   └── LeadManagement.tsx
│   │
│   ├── finance/             # Finance team components
│   │   ├── FinanceManagerPortal.tsx
│   │   ├── PaymentManagement.tsx
│   │   └── CommissionManagement.tsx
│   │
│   ├── legal/               # Legal team components
│   │   ├── LegalManagerPortal.tsx
│   │   ├── AgreementManagement.tsx
│   │   └── KYCManagement.tsx
│   │
│   ├── portals/             # External user portals
│   │   ├── CustomerPortal.tsx
│   │   ├── ChannelPartnerPortal.tsx
│   │   └── VendorPortal.tsx
│   │
│   └── dashboards/          # Role-specific dashboards
│       └── RoleDashboards.tsx
```

### 3.3 Responsive Design Breakpoints

```typescript
// Tailwind CSS breakpoints
const breakpoints = {
  sm: '640px',   // Mobile landscape
  md: '768px',   // Tablets
  lg: '1024px',  // Small laptops
  xl: '1280px',  // Desktops
  '2xl': '1536px' // Large screens
};

// Layout behavior by breakpoint
const layoutConfig = {
  mobile: {
    sidebar: 'hidden',      // Hamburger menu
    content: 'full-width',
    cards: 'stacked',
    table: 'card-view'      // Convert tables to cards
  },
  tablet: {
    sidebar: 'collapsed',   // Icon-only sidebar
    content: 'with-padding',
    cards: '2-column-grid',
    table: 'scrollable'
  },
  desktop: {
    sidebar: 'expanded',    // Full sidebar
    content: 'centered-max-width',
    cards: '4-column-grid',
    table: 'full-view'
  }
};
```

---

## 4. Backend Infrastructure

### 4.1 API Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           API GATEWAY                                    │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │
│  │ Rate        │  │ Auth        │  │ Request     │  │ Response    │   │
│  │ Limiting    │  │ Middleware  │  │ Validation  │  │ Transform   │   │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                    ┌───────────────┼───────────────┐
                    ▼               ▼               ▼
            ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
            │ /api/v1/auth │ │ /api/erp/*   │ │ /api/platform│
            │              │ │              │ │ /*           │
            │ - login      │ │ - leads      │ │ - tenants    │
            │ - logout     │ │ - bookings   │ │ - plans      │
            │ - refresh    │ │ - payments   │ │ - stats      │
            │ - me         │ │ - projects   │ │ - billing    │
            └──────────────┘ └──────────────┘ └──────────────┘
```

### 4.2 Role-Specific API Endpoints

#### Platform Owner APIs
```yaml
# Platform Management
GET    /api/platform/stats              # Platform dashboard statistics
GET    /api/platform/tenants            # List all tenants (paginated, filtered)
POST   /api/platform/tenants            # Create new tenant
GET    /api/platform/tenants/:id        # Get tenant details
PATCH  /api/platform/tenants/:id        # Update tenant
DELETE /api/platform/tenants/:id        # Soft delete tenant

GET    /api/platform/tenants/:id/usage  # Tenant resource usage
GET    /api/platform/tenants/:id/users  # Tenant users list

# Subscription Plans
GET    /api/platform/plans              # List all subscription plans
POST   /api/platform/plans              # Create new plan
PATCH  /api/platform/plans/:id          # Update plan

# Billing
GET    /api/platform/invoices           # Platform-wide invoices
GET    /api/platform/payments           # Platform payment history
GET    /api/platform/revenue            # Revenue reports
```

#### Sales Executive APIs
```yaml
# Lead Management
GET    /api/leads                       # List my leads
POST   /api/leads                       # Create new lead
GET    /api/leads/:id                   # Get lead details
PUT    /api/leads/:id                   # Update lead
DELETE /api/leads/:id                   # Delete lead

GET    /api/leads/hot                   # Hot leads list
GET    /api/leads/follow-ups            # Today's follow-ups
POST   /api/leads/:id/activities        # Log activity

# Site Visits
GET    /api/site-visits                 # My site visits
POST   /api/site-visits                 # Schedule visit
PUT    /api/site-visits/:id             # Update visit

# Properties
GET    /api/properties                  # Available properties
GET    /api/properties/:id              # Property details

# Performance
GET    /api/my/performance              # My performance metrics
GET    /api/my/targets                  # My targets
```

#### Finance Manager APIs
```yaml
# Payment Management
GET    /api/payments                    # All payments (filtered)
POST   /api/payments                    # Record payment
GET    /api/payments/:id                # Payment details
PUT    /api/payments/:id                # Update payment
POST   /api/payments/:id/approve        # Approve payment

GET    /api/payments/pending            # Pending payments
GET    /api/payments/overdue            # Overdue payments

# Invoice Management
GET    /api/invoices                    # All invoices
POST   /api/invoices                    # Generate invoice
GET    /api/invoices/:id                # Invoice details
POST   /api/invoices/:id/send           # Send invoice

# Commissions
GET    /api/commissions                 # All commissions
POST   /api/commissions/:id/approve     # Approve commission
POST   /api/commissions/:id/disburse    # Disburse commission

# Reports
GET    /api/reports/collections         # Collection report
GET    /api/reports/demand              # Demand letter report
```

#### Customer APIs
```yaml
# My Booking
GET    /api/my/booking                  # My booking details
GET    /api/my/unit                     # My unit details
GET    /api/my/construction             # Construction progress

# Payments
GET    /api/my/payments                 # My payment history
GET    /api/my/payments/schedule        # Payment schedule
POST   /api/my/payments                 # Make payment
GET    /api/my/payments/:id/receipt     # Download receipt

# Documents
GET    /api/my/documents                # My documents
GET    /api/my/documents/:id            # Download document

# Support
GET    /api/my/tickets                  # My support tickets
POST   /api/my/tickets                  # Create ticket
```

#### Channel Partner APIs
```yaml
# Lead Management
GET    /api/partner/leads               # My leads
POST   /api/partner/leads               # Submit lead
PUT    /api/partner/leads/:id           # Update lead

# Bookings
GET    /api/partner/bookings            # My bookings
GET    /api/partner/bookings/:id        # Booking details

# Commissions
GET    /api/partner/commissions         # My commissions
GET    /api/partner/commissions/payouts # Payout history

# Marketing
GET    /api/partner/materials           # Marketing materials
GET    /api/partner/projects            # Available projects
```

#### Vendor APIs
```yaml
# Purchase Orders
GET    /api/vendor/purchase-orders      # My purchase orders
GET    /api/vendor/purchase-orders/:id  # PO details
PUT    /api/vendor/purchase-orders/:id  # Update delivery status

# Invoices
GET    /api/vendor/invoices             # My invoices
POST   /api/vendor/invoices             # Submit invoice
GET    /api/vendor/invoices/:id         # Invoice details

# Contracts
GET    /api/vendor/contracts            # My contracts
GET    /api/vendor/contracts/:id        # Contract details

# Profile
GET    /api/vendor/profile              # My profile
PUT    /api/vendor/profile              # Update profile
```

### 4.3 Authentication & Authorization

```typescript
// JWT Token Structure
interface JWTPayload {
  userId: string;
  email: string;
  tenantId?: string;         // null for platform owner
  roleCode: string;
  permissions: string[];
  sessionId: string;
  iat: number;
  exp: number;
}

// Authentication Middleware
async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  // 1. Extract token from HttpOnly cookie
  const token = req.cookies.access_token;
  
  // 2. Verify JWT
  const payload = verifyJWT(token);
  
  // 3. Check session validity
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) }
  });
  
  if (!session || session.expiresAt < new Date()) {
    throw new AuthenticationError('Session expired');
  }
  
  // 4. Attach user to request
  req.user = {
    id: payload.userId,
    email: payload.email,
    tenantId: payload.tenantId,
    roleCode: payload.roleCode,
    permissions: payload.permissions
  };
  
  next();
}

// Permission Check Middleware
function requirePermission(permission: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.user;
    
    // Platform Owner has all permissions
    if (user.roleCode === 'PLATFORM_OWNER') {
      return next();
    }
    
    // Check specific permission
    if (!user.permissions.includes(permission) && !user.permissions.includes('*')) {
      throw new ForbiddenError(`Missing permission: ${permission}`);
    }
    
    next();
  };
}

// Tenant Isolation Middleware
function tenantIsolation(req: Request, res: Response, next: NextFunction) {
  const user = req.user;
  const requestedTenantId = req.params.tenantId || req.query.tenantId;
  
  // Platform Owner can access any tenant
  if (user.roleCode === 'PLATFORM_OWNER') {
    return next();
  }
  
  // Regular users can only access their own tenant
  if (requestedTenantId && requestedTenantId !== user.tenantId) {
    throw new ForbiddenError('Cannot access other tenant data');
  }
  
  // Inject tenant filter into query
  req.tenantFilter = { tenantId: user.tenantId };
  
  next();
}
```

### 4.4 Data Access Patterns

```typescript
// Repository Pattern with Tenant Isolation
class LeadRepository {
  async findMany(filters: LeadFilters, tenantFilter?: TenantFilter) {
    const where = {
      ...filters,
      ...(tenantFilter && { tenantId: tenantFilter.tenantId })
    };
    
    return db.lead.findMany({ where });
  }
  
  async findByUser(userId: string, tenantFilter?: TenantFilter) {
    return db.lead.findMany({
      where: {
        assignedToId: userId,
        ...(tenantFilter && { tenantId: tenantFilter.tenantId })
      }
    });
  }
  
  async create(data: CreateLeadDTO, tenantId: string) {
    return db.lead.create({
      data: {
        ...data,
        tenantId
      }
    });
  }
}

// Service Layer with Business Logic
class LeadService {
  constructor(private leadRepo: LeadRepository) {}
  
  async getLeadsForUser(user: UserContext) {
    // Role-based data access
    switch (user.roleCode) {
      case 'SALES_EXECUTIVE':
        return this.leadRepo.findByUser(user.id, { tenantId: user.tenantId });
      
      case 'SALES_MANAGER':
        return this.leadRepo.findByTeam(user.teamId, { tenantId: user.tenantId });
      
      case 'SALES_DIRECTOR':
        return this.leadRepo.findMany({}, { tenantId: user.tenantId });
      
      case 'PLATFORM_OWNER':
        return this.leadRepo.findMany({});  // All tenants
      
      default:
        throw new ForbiddenError('Cannot access leads');
    }
  }
}
```

---

## 5. Database Schema

### 5.1 Core Tables

```sql
-- ============================================
-- PLATFORM LAYER (Multi-Tenant Management)
-- ============================================

-- Tenants (Companies)
CREATE TABLE tenants (
    id                  VARCHAR(30) PRIMARY KEY,
    name                VARCHAR(255) NOT NULL,
    slug                VARCHAR(100) UNIQUE NOT NULL,
    email               VARCHAR(255) NOT NULL,
    phone               VARCHAR(20),
    logo                VARCHAR(500),
    website             VARCHAR(500),
    
    -- Address
    address             TEXT,
    city                VARCHAR(100),
    state               VARCHAR(100),
    country             VARCHAR(100) DEFAULT 'India',
    pincode             VARCHAR(10),
    
    -- Business Details
    gst_number          VARCHAR(20),
    pan_number          VARCHAR(10),
    industry            VARCHAR(100),
    company_size        ENUM('STARTUP', 'SMALL', 'MEDIUM', 'LARGE', 'ENTERPRISE'),
    
    -- Settings
    timezone            VARCHAR(50) DEFAULT 'Asia/Kolkata',
    currency            VARCHAR(3) DEFAULT 'INR',
    date_format         VARCHAR(20) DEFAULT 'DD/MM/YYYY',
    
    -- Status
    status              ENUM('TRIAL', 'ACTIVE', 'SUSPENDED', 'CANCELLED') DEFAULT 'TRIAL',
    is_active           BOOLEAN DEFAULT TRUE,
    
    -- Onboarding
    onboarding_complete BOOLEAN DEFAULT FALSE,
    onboarding_step     INTEGER DEFAULT 0,
    
    -- White-labeling
    custom_domain       VARCHAR(255),
    primary_color       VARCHAR(7),
    
    -- Limits
    max_users           INTEGER DEFAULT 10,
    max_projects        INTEGER DEFAULT 5,
    max_properties      INTEGER DEFAULT 100,
    max_storage_mb      INTEGER DEFAULT 1000,
    
    -- Timestamps
    trial_ends_at       TIMESTAMP,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_tenants_status ON tenants(status);
CREATE INDEX idx_tenants_email ON tenants(email);

-- Subscription Plans
CREATE TABLE subscription_plans (
    id                  VARCHAR(30) PRIMARY KEY,
    name                VARCHAR(100) NOT NULL,
    code                VARCHAR(50) UNIQUE NOT NULL,
    description         TEXT,
    
    -- Pricing
    price_monthly       DECIMAL(12,2) NOT NULL,
    price_yearly        DECIMAL(12,2) NOT NULL,
    currency            VARCHAR(3) DEFAULT 'INR',
    
    -- Features (JSON array)
    features            TEXT NOT NULL,
    
    -- Limits
    max_users           INTEGER NOT NULL,
    max_projects        INTEGER NOT NULL,
    max_properties      INTEGER NOT NULL,
    max_storage_mb      INTEGER NOT NULL,
    
    -- Modules
    modules             TEXT,  -- JSON array of module codes
    
    -- Support
    support_level       ENUM('EMAIL', 'PRIORITY', 'DEDICATED') DEFAULT 'EMAIL',
    sla_hours           INTEGER DEFAULT 48,
    
    -- Status
    is_active           BOOLEAN DEFAULT TRUE,
    sort_order          INTEGER DEFAULT 0,
    
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Subscriptions
CREATE TABLE subscriptions (
    id                  VARCHAR(30) PRIMARY KEY,
    tenant_id           VARCHAR(30) UNIQUE NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    plan_id             VARCHAR(30) NOT NULL REFERENCES subscription_plans(id),
    
    -- Billing
    billing_cycle       ENUM('MONTHLY', 'YEARLY') DEFAULT 'MONTHLY',
    start_date          TIMESTAMP NOT NULL,
    end_date            TIMESTAMP NOT NULL,
    
    -- Pricing
    base_amount         DECIMAL(12,2) NOT NULL,
    discount_percent    DECIMAL(5,2) DEFAULT 0,
    discount_amount     DECIMAL(12,2) DEFAULT 0,
    final_amount        DECIMAL(12,2) NOT NULL,
    
    -- Status
    status              ENUM('ACTIVE', 'PAST_DUE', 'CANCELLED', 'EXPIRED') DEFAULT 'ACTIVE',
    auto_renew          BOOLEAN DEFAULT TRUE,
    cancelled_at        TIMESTAMP,
    cancel_reason       TEXT,
    
    -- Payment
    payment_method      ENUM('CARD', 'UPI', 'NETBANKING', 'WALLET'),
    payment_method_id   VARCHAR(100),
    
    -- Trial
    trial_used          BOOLEAN DEFAULT FALSE,
    
    -- Coupon
    coupon_code         VARCHAR(50),
    
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_end_date ON subscriptions(end_date);

-- Tenant Usage Tracking
CREATE TABLE tenant_usage (
    id                  VARCHAR(30) PRIMARY KEY,
    tenant_id           VARCHAR(30) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    date                DATE NOT NULL,
    
    -- User stats
    active_users        INTEGER DEFAULT 0,
    total_logins        INTEGER DEFAULT 0,
    
    -- Resource counts
    lead_count          INTEGER DEFAULT 0,
    customer_count      INTEGER DEFAULT 0,
    property_count      INTEGER DEFAULT 0,
    project_count       INTEGER DEFAULT 0,
    booking_count       INTEGER DEFAULT 0,
    payment_count       INTEGER DEFAULT 0,
    document_count      INTEGER DEFAULT 0,
    
    -- Storage
    storage_used_mb     INTEGER DEFAULT 0,
    
    -- API calls
    api_calls           INTEGER DEFAULT 0,
    
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(tenant_id, date)
);

CREATE INDEX idx_tenant_usage_tenant_date ON tenant_usage(tenant_id, date);

-- ============================================
-- USER MANAGEMENT
-- ============================================

-- Users
CREATE TABLE users (
    id                  VARCHAR(30) PRIMARY KEY,
    email               VARCHAR(255) UNIQUE NOT NULL,
    password_hash       VARCHAR(255) NOT NULL,
    name                VARCHAR(255) NOT NULL,
    phone               VARCHAR(20),
    avatar              VARCHAR(500),
    
    -- Status
    is_active           BOOLEAN DEFAULT TRUE,
    email_verified      TIMESTAMP,
    phone_verified      TIMESTAMP,
    
    -- Login tracking
    last_login_at       TIMESTAMP,
    failed_login_count  INTEGER DEFAULT 0,
    locked_until        TIMESTAMP,
    
    -- Security
    password_changed_at TIMESTAMP,
    must_change_password BOOLEAN DEFAULT FALSE,
    two_factor_enabled  BOOLEAN DEFAULT FALSE,
    two_factor_secret   VARCHAR(100),
    
    -- Soft delete
    deleted_at          TIMESTAMP,
    
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);

-- User-Tenant Relationship
CREATE TABLE user_tenants (
    id                  VARCHAR(30) PRIMARY KEY,
    user_id             VARCHAR(30) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tenant_id           VARCHAR(30) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    
    -- Role within tenant
    role                ENUM('OWNER', 'ADMIN', 'MEMBER') DEFAULT 'MEMBER',
    is_primary          BOOLEAN DEFAULT FALSE,
    
    -- Status
    is_active           BOOLEAN DEFAULT TRUE,
    invited_by          VARCHAR(30),
    invited_at          TIMESTAMP,
    joined_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(user_id, tenant_id)
);

CREATE INDEX idx_user_tenants_tenant ON user_tenants(tenant_id);

-- Roles
CREATE TABLE roles (
    id                  VARCHAR(30) PRIMARY KEY,
    code                VARCHAR(50) UNIQUE NOT NULL,
    name                VARCHAR(100) UNIQUE NOT NULL,
    description         TEXT,
    type                ENUM('INTERNAL', 'EXTERNAL', 'CUSTOMER') DEFAULT 'INTERNAL',
    level               INTEGER DEFAULT 0,
    parent_id           VARCHAR(30) REFERENCES roles(id),
    
    is_active           BOOLEAN DEFAULT TRUE,
    is_system           BOOLEAN DEFAULT FALSE,
    
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_roles_code ON roles(code);
CREATE INDEX idx_roles_type ON roles(type);

-- Permissions
CREATE TABLE permissions (
    id                  VARCHAR(30) PRIMARY KEY,
    code                VARCHAR(100) UNIQUE NOT NULL,
    name                VARCHAR(100) NOT NULL,
    description         TEXT,
    module              VARCHAR(50) NOT NULL,
    action              VARCHAR(50) NOT NULL,
    resource            VARCHAR(50) NOT NULL,
    scope               ENUM('OWN', 'TEAM', 'DEPARTMENT', 'PROJECT', 'ALL') DEFAULT 'OWN',
    
    is_active           BOOLEAN DEFAULT TRUE,
    
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(module, action, resource)
);

CREATE INDEX idx_permissions_code ON permissions(code);
CREATE INDEX idx_permissions_module ON permissions(module);

-- Role-Permission Mapping
CREATE TABLE role_permissions (
    id                  VARCHAR(30) PRIMARY KEY,
    role_id             VARCHAR(30) NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id       VARCHAR(30) NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    conditions          TEXT,  -- JSON conditions for dynamic permissions
    
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(role_id, permission_id)
);

-- User-Role Assignment
CREATE TABLE user_roles (
    id                  VARCHAR(30) PRIMARY KEY,
    user_id             VARCHAR(30) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id             VARCHAR(30) NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    
    assigned_by_id      VARCHAR(30) REFERENCES users(id),
    assigned_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at          TIMESTAMP,
    
    is_primary          BOOLEAN DEFAULT FALSE,
    is_active           BOOLEAN DEFAULT TRUE,
    
    UNIQUE(user_id, role_id)
);

CREATE INDEX idx_user_roles_user ON user_roles(user_id);
CREATE INDEX idx_user_roles_role ON user_roles(role_id);

-- Sessions
CREATE TABLE sessions (
    id                  VARCHAR(30) PRIMARY KEY,
    user_id             VARCHAR(30) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash          VARCHAR(255) UNIQUE NOT NULL,
    
    ip_address          VARCHAR(45),
    user_agent          TEXT,
    device_id           VARCHAR(100),
    device_name         VARCHAR(255),
    
    current_role_id     VARCHAR(30) REFERENCES roles(id),
    current_role_code   VARCHAR(50),
    
    expires_at          TIMESTAMP NOT NULL,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_activity_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_token ON sessions(token_hash);

-- Refresh Tokens
CREATE TABLE refresh_tokens (
    id                  VARCHAR(30) PRIMARY KEY,
    user_id             VARCHAR(30) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash          VARCHAR(255) UNIQUE NOT NULL,
    
    expires_at          TIMESTAMP NOT NULL,
    is_revoked          BOOLEAN DEFAULT FALSE,
    revoked_at          TIMESTAMP,
    revoked_reason      VARCHAR(255),
    
    ip_address          VARCHAR(45),
    user_agent          TEXT,
    
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token_hash);

-- Audit Logs
CREATE TABLE audit_logs (
    id                  VARCHAR(30) PRIMARY KEY,
    user_id             VARCHAR(30) REFERENCES users(id),
    session_id          VARCHAR(30),
    tenant_id           VARCHAR(30) REFERENCES tenants(id),
    
    action              VARCHAR(100) NOT NULL,
    module              VARCHAR(50) NOT NULL,
    entity_type         VARCHAR(50) NOT NULL,
    entity_id           VARCHAR(30),
    
    old_value           TEXT,
    new_value           TEXT,
    
    ip_address          VARCHAR(45),
    user_agent          TEXT,
    request_method      VARCHAR(10),
    request_path        VARCHAR(500),
    request_params      TEXT,
    
    status_code         INTEGER,
    error_message       TEXT,
    
    duration            INTEGER,  -- milliseconds
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_module ON audit_logs(module);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at);
```

### 5.2 Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           ENTITY RELATIONSHIPS                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────┐     1:N     ┌─────────────┐     N:1     ┌─────────────┐   │
│  │  Tenant     │────────────▶│ UserTenant  │◀────────────│   User      │   │
│  └─────────────┘             └─────────────┘             └─────────────┘   │
│        │                           │                             │          │
│        │ 1:1                       │ N:1                         │ 1:N      │
│        ▼                           ▼                             ▼          │
│  ┌─────────────┐             ┌─────────────┐             ┌─────────────┐   │
│  │Subscription │             │   Tenant    │             │  UserRole   │   │
│  └─────────────┘             │   (via)     │             └─────────────┘   │
│        │                     └─────────────┘                    │          │
│        │ N:1                                                    │ N:1      │
│        ▼                                                        ▼          │
│  ┌─────────────┐                                          ┌─────────────┐   │
│  │Subscription │                                          │    Role     │   │
│  │    Plan     │                                          └─────────────┘   │
│  └─────────────┘                                                │          │
│                                                                 │ 1:N      │
│                                                                 ▼          │
│                                                          ┌─────────────┐   │
│                                                          │    Role     │   │
│                                                          │ Permission  │   │
│                                                          └─────────────┘   │
│                                                                │ N:1       │
│                                                                ▼           │
│                                                          ┌─────────────┐   │
│                                                          │ Permission  │   │
│                                                          └─────────────┘   │
│                                                                              │
│  ┌─────────────┐     1:N     ┌─────────────┐     N:1     ┌─────────────┐   │
│  │   Tenant    │────────────▶│ TenantUsage │             │   Tenant    │   │
│  └─────────────┘             └─────────────┘             │  Invoice    │   │
│        │                                                 └─────────────┘   │
│        │ 1:N                                                                 │
│        ▼                                                                     │
│  ┌─────────────┐                                                            │
│  │   Tenant    │                                                            │
│  │  Payment    │                                                            │
│  └─────────────┘                                                            │
│                                                                              │
│  ┌─────────────┐     1:N     ┌─────────────┐                               │
│  │    User     │────────────▶│   Session   │                               │
│  └─────────────┘             └─────────────┘                               │
│        │                                                                     │
│        │ 1:N                                                                 │
│        ▼                                                                     │
│  ┌─────────────┐                                                            │
│  │    Audit    │                                                            │
│  │     Log     │                                                            │
│  └─────────────┘                                                            │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. User Flow Diagrams

### 6.1 Platform Owner - Tenant Onboarding Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    PLATFORM OWNER - TENANT ONBOARDING                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────┐                                                                │
│  │  START  │                                                                │
│  └────┬────┘                                                                │
│       │                                                                      │
│       ▼                                                                      │
│  ┌─────────────────┐                                                        │
│  │ Click "Add      │                                                        │
│  │ Company"        │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐     ┌─────────────────┐                               │
│  │ Enter Company   │────▶│ Validate Data   │                               │
│  │ Details         │     │ (email unique,  │                               │
│  │ - Name          │     │  slug unique)   │                               │
│  │ - Slug          │     └────────┬────────┘                               │
│  │ - Email         │              │                                         │
│  │ - Phone         │              ▼                                         │
│  │ - City/State    │     ┌─────────────────┐                               │
│  └─────────────────┘     │   Valid?        │                               │
│                          └────────┬────────┘                               │
│                                   │                                          │
│                    ┌──────────────┴──────────────┐                          │
│                    │ NO                          │ YES                       │
│                    ▼                             ▼                          │
│          ┌─────────────────┐          ┌─────────────────┐                   │
│          │ Show Error      │          │ Select Plan     │                   │
│          │ Message         │          │ (Optional)      │                   │
│          │ - Duplicate     │          └────────┬────────┘                   │
│          │   email/slug    │                   │                             │
│          └─────────────────┘                   ▼                             │
│                                        ┌─────────────────┐                   │
│                                        │ Select Billing  │                   │
│                                        │ Cycle           │                   │
│                                        │ (Monthly/Yearly)│                   │
│                                        └────────┬────────┘                   │
│                                                 │                            │
│                                                 ▼                            │
│                                        ┌─────────────────┐                   │
│                                        │ Set Trial       │                   │
│                                        │ Period          │                   │
│                                        │ (Default: 14d)  │                   │
│                                        └────────┬────────┘                   │
│                                                 │                            │
│                                                 ▼                            │
│                                        ┌─────────────────┐                   │
│                                        │ Create Tenant   │                   │
│                                        │ in Database     │                   │
│                                        └────────┬────────┘                   │
│                                                 │                            │
│                                                 ▼                            │
│                                        ┌─────────────────┐                   │
│                                        │ Create          │                   │
│                                        │ Subscription    │                   │
│                                        │ (if plan set)   │                   │
│                                        └────────┬────────┘                   │
│                                                 │                            │
│                                                 ▼                            │
│                                        ┌─────────────────┐                   │
│                                        │ Send Welcome    │                   │
│                                        │ Email to Admin  │                   │
│                                        └────────┬────────┘                   │
│                                                 │                            │
│                                                 ▼                            │
│                                        ┌─────────────────┐                   │
│                                        │   END           │                   │
│                                        │ Tenant Created  │                   │
│                                        │ Status: TRIAL   │                   │
│                                        └─────────────────┘                   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 6.2 Sales Executive - Lead to Booking Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    SALES EXECUTIVE - LEAD TO BOOKING                         │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────┐                                                                │
│  │  START  │                                                                │
│  │ New Lead│                                                                │
│  └────┬────┘                                                                │
│       │                                                                      │
│       ▼                                                                      │
│  ┌─────────────────┐                                                        │
│  │ Add Lead        │                                                        │
│  │ - Name          │                                                        │
│  │ - Phone         │                                                        │
│  │ - Source        │                                                        │
│  │ - Interest      │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐                                                        │
│  │ Initial Contact │                                                        │
│  │ (Call/Email)    │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐     ┌─────────────────┐                               │
│  │ Log Activity    │────▶│ Update Status   │                               │
│  │ - Type          │     │ NEW → CONTACTED │                               │
│  │ - Outcome       │     └─────────────────┘                               │
│  │ - Next Action   │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐                                                        │
│  │ Qualified?      │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│    ┌──────┴──────┐                                                          │
│    │ NO          │ YES                                                       │
│    ▼             ▼                                                           │
│  ┌───────────┐  ┌─────────────────┐                                         │
│  │ Mark as   │  │ Schedule Site   │                                         │
│  │ COLD/     │  │ Visit           │                                         │
│  │ JUNK      │  └────────┬────────┘                                         │
│  └─────┬─────┘           │                                                    │
│        │                 ▼                                                    │
│        │        ┌─────────────────┐                                          │
│        │        │ Conduct Site    │                                          │
│        │        │ Visit           │                                          │
│        │        └────────┬────────┘                                          │
│        │                 │                                                    │
│        │                 ▼                                                    │
│        │        ┌─────────────────┐                                          │
│        │        │ Customer        │                                          │
│        │        │ Interested?     │                                          │
│        │        └────────┬────────┘                                          │
│        │                 │                                                    │
│        │          ┌──────┴──────┐                                             │
│        │          │ NO          │ YES                                          │
│        │          ▼             ▼                                              │
│        │    ┌───────────┐  ┌─────────────────┐                               │
│        │    │ Follow-up │  │ Send Quotation  │                               │
│        │    │ or Close  │  │ - Unit details  │                               │
│        │    └─────┬─────┘  │ - Price         │                               │
│        │          │        │ - Payment plan  │                               │
│        │          │        └────────┬────────┘                               │
│        │          │                 │                                         │
│        │          │                 ▼                                         │
│        │          │        ┌─────────────────┐                               │
│        │          │        │ Negotiation     │                               │
│        │          │        │ Phase           │                               │
│        │          │        └────────┬────────┘                               │
│        │          │                 │                                         │
│        │          │                 ▼                                         │
│        │          │        ┌─────────────────┐                               │
│        │          │        │ Agreed?         │                               │
│        │          │        └────────┬────────┘                               │
│        │          │                 │                                         │
│        │          │          ┌──────┴──────┐                                  │
│        │          │          │ NO          │ YES                               │
│        │          │          ▼             ▼                                   │
│        │          │    ┌───────────┐  ┌─────────────────┐                    │
│        │          │    │ Revise    │  │ Create Booking  │                    │
│        │          │    │ Quote or  │  │ - Select unit   │                    │
│        │          │    │ Close     │  │ - Customer      │                    │
│        │          │    └─────┬─────┘  │ - Amount        │                    │
│        │          │          │        │ - Payment plan  │                    │
│        │          │          │        └────────┬────────┘                    │
│        │          │          │                 │                              │
│        │          │          │                 ▼                              │
│        │          │          │        ┌─────────────────┐                    │
│        │          │          │        │ Block Property  │                    │
│        │          │          │        │ Status: BLOCKED │                    │
│        │          │          │        └────────┬────────┘                    │
│        │          │          │                 │                              │
│        │          │          │                 ▼                              │
│        │          │          │        ┌─────────────────┐                    │
│        │          │          │        │ Submit for      │                    │
│        │          │          │        │ Approval        │                    │
│        │          │          │        └────────┬────────┘                    │
│        │          │          │                 │                              │
│        │          │          │                 ▼                              │
│        │          │          │        ┌─────────────────┐                    │
│        │          │          │        │ Manager         │                    │
│        │          │          │        │ Approves?       │                    │
│        │          │          │        └────────┬────────┘                    │
│        │          │          │                 │                              │
│        │          │          │          ┌──────┴──────┐                       │
│        │          │          │          │ NO          │ YES                    │
│        │          │          │          ▼             ▼                        │
│        │          │          │    ┌───────────┐  ┌─────────────────┐          │
│        │          │          │    │ Reject    │  │ Booking         │          │
│        │          │          │    │ Booking   │  │ Confirmed       │          │
│        │          │          │    │ Unit      │  │ Status: BOOKED  │          │
│        │          │          │    │ Released  │  │ Lead → Customer │          │
│        │          │          │    └─────┬─────┘  └────────┬────────┘          │
│        │          │          │          │                 │                    │
│        ▼          ▼          ▼          ▼                 ▼                    │
│  ┌─────────────────────────────────────────────────────────────────┐         │
│  │                            END                                    │         │
│  └─────────────────────────────────────────────────────────────────┘         │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 6.3 Customer - Payment Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         CUSTOMER - PAYMENT FLOW                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────┐                                                                │
│  │  START  │                                                                │
│  │Customer │                                                                │
│  │ Login   │                                                                │
│  └────┬────┘                                                                │
│       │                                                                      │
│       ▼                                                                      │
│  ┌─────────────────┐                                                        │
│  │ View Dashboard  │                                                        │
│  │ - Payment Due   │                                                        │
│  │ - Progress      │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐                                                        │
│  │ Click "Make     │                                                        │
│  │ Payment"        │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐                                                        │
│  │ Select Payment  │                                                        │
│  │ Installment     │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐                                                        │
│  │ Choose Payment  │                                                        │
│  │ Method          │                                                        │
│  │ - UPI           │                                                        │
│  │ - Net Banking   │                                                        │
│  │ - Card          │                                                        │
│  │ - Wallet        │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐                                                        │
│  │ Redirect to     │                                                        │
│  │ Payment Gateway │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐                                                        │
│  │ Complete        │                                                        │
│  │ Payment         │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐                                                        │
│  │ Payment         │                                                        │
│  │ Successful?     │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│    ┌──────┴──────┐                                                          │
│    │ NO          │ YES                                                       │
│    ▼             ▼                                                           │
│  ┌───────────┐  ┌─────────────────┐                                         │
│  │ Show Error│  │ Update Payment  │                                         │
│  │ Retry     │  │ Status: PAID    │                                         │
│  │ Option    │  └────────┬────────┘                                         │
│  └─────┬─────┘           │                                                    │
│        │                 ▼                                                    │
│        │        ┌─────────────────┐                                          │
│        │        │ Generate        │                                          │
│        │        │ Receipt         │                                          │
│        │        └────────┬────────┘                                          │
│        │                 │                                                    │
│        │                 ▼                                                    │
│        │        ┌─────────────────┐                                          │
│        │        │ Send Receipt    │                                          │
│        │        │ via Email/WhatsApp                                         │
│        │        └────────┬────────┘                                          │
│        │                 │                                                    │
│        │                 ▼                                                    │
│        │        ┌─────────────────┐                                          │
│        │        │ Update Payment  │                                          │
│        │        │ Progress Bar    │                                          │
│        │        └────────┬────────┘                                          │
│        │                 │                                                    │
│        │                 ▼                                                    │
│        │        ┌─────────────────┐                                          │
│        │        │ Check if All    │                                          │
│        │        │ Installments    │                                          │
│        │        │ Paid?           │                                          │
│        │        └────────┬────────┘                                          │
│        │                 │                                                    │
│        │          ┌──────┴──────┐                                             │
│        │          │ NO          │ YES                                          │
│        │          ▼             ▼                                              │
│        │    ┌───────────┐  ┌─────────────────┐                               │
│        │    │ Show Next │  │ Mark Booking    │                               │
│        │    │ Due Date  │  │ Fully Paid      │                               │
│        │    │ Reminder  │  │ Update Status   │                               │
│        │    └─────┬─────┘  └────────┬────────┘                               │
│        │          │                 │                                         │
│        ▼          ▼                 ▼                                         │
│  ┌─────────────────────────────────────────────────────────────────┐         │
│  │                            END                                    │         │
│  └─────────────────────────────────────────────────────────────────┘         │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 6.4 Channel Partner - Commission Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    CHANNEL PARTNER - COMMISSION FLOW                         │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────┐                                                                │
│  │  START  │                                                                │
│  │Partner  │                                                                │
│  │ Login   │                                                                │
│  └────┬────┘                                                                │
│       │                                                                      │
│       ▼                                                                      │
│  ┌─────────────────┐                                                        │
│  │ View Dashboard  │                                                        │
│  │ - Total Leads   │                                                        │
│  │ - Conversions   │                                                        │
│  │ - Commission    │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐                                                        │
│  │ Submit Lead     │                                                        │
│  │ - Customer info │                                                        │
│  │ - Project/unit  │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐                                                        │
│  │ Lead Assigned   │                                                        │
│  │ to Sales Team   │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐                                                        │
│  │ Sales Process   │                                                        │
│  │ (Visit, Quote,  │                                                        │
│  │  Negotiation)   │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐                                                        │
│  │ Booking         │                                                        │
│  │ Confirmed?      │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│    ┌──────┴──────┐                                                          │
│    │ NO          │ YES                                                       │
│    ▼             ▼                                                           │
│  ┌───────────┐  ┌─────────────────┐                                         │
│  │ No        │  │ Calculate       │                                         │
│  │ Commission│  │ Commission      │                                         │
│  │ Earned    │  │ Based on Plan   │                                         │
│  └─────┬─────┘  └────────┬────────┘                                         │
│        │                 │                                                    │
│        │                 ▼                                                    │
│        │        ┌─────────────────┐                                          │
│        │        │ Create          │                                          │
│        │        │ Commission      │                                          │
│        │        │ Record          │                                          │
│        │        │ Status: PENDING │                                          │
│        │        └────────┬────────┘                                          │
│        │                 │                                                    │
│        │                 ▼                                                    │
│        │        ┌─────────────────┐                                          │
│        │        │ Trigger         │                                          │
│        │        │ Milestone       │                                          │
│        │        │ (Booking, 50%,  │                                          │
│        │        │  Agreement)     │                                          │
│        │        └────────┬────────┘                                          │
│        │                 │                                                    │
│        │                 ▼                                                    │
│        │        ┌─────────────────┐                                          │
│        │        │ Finance         │                                          │
│        │        │ Manager         │                                          │
│        │        │ Approves        │                                          │
│        │        └────────┬────────┘                                          │
│        │                 │                                                    │
│        │                 ▼                                                    │
│        │        ┌─────────────────┐                                          │
│        │        │ Status:         │                                          │
│        │        │ APPROVED        │                                          │
│        │        └────────┬────────┘                                          │
│        │                 │                                                    │
│        │                 ▼                                                    │
│        │        ┌─────────────────┐                                          │
│        │        │ Disburse        │                                          │
│        │        │ Commission      │                                          │
│        │        │ - Bank Transfer │                                          │
│        │        │ - UPI           │                                          │
│        │        └────────┬────────┘                                          │
│        │                 │                                                    │
│        │                 ▼                                                    │
│        │        ┌─────────────────┐                                          │
│        │        │ Status: PAID    │                                          │
│        │        │ Partner         │                                          │
│        │        │ Notified        │                                          │
│        │        └────────┬────────┘                                          │
│        │                 │                                                    │
│        ▼                 ▼                                                    │
│  ┌─────────────────────────────────────────────────────────────────┐         │
│  │                            END                                    │         │
│  └─────────────────────────────────────────────────────────────────┘         │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 7. Security Architecture

### 7.1 Authentication Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          AUTHENTICATION FLOW                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Client                    Frontend                    Backend              │
│    │                          │                           │                  │
│    │  1. Email/Password       │                           │                  │
│    │────────────────────────▶ │                           │                  │
│    │                          │  2. POST /api/auth/login  │                  │
│    │                          │─────────────────────────▶ │                  │
│    │                          │                           │                  │
│    │                          │                    ┌──────┴──────┐           │
│    │                          │                    │ Validate    │           │
│    │                          │                    │ Credentials │           │
│    │                          │                    └──────┬──────┘           │
│    │                          │                           │                  │
│    │                          │                    ┌──────┴──────┐           │
│    │                          │                    │ Check Rate  │           │
│    │                          │                    │ Limit       │           │
│    │                          │                    └──────┬──────┘           │
│    │                          │                           │                  │
│    │                          │                    ┌──────┴──────┐           │
│    │                          │                    │ Generate    │           │
│    │                          │                    │ JWT + Refresh│          │
│    │                          │                    └──────┬──────┘           │
│    │                          │                           │                  │
│    │                          │  3. Set HttpOnly Cookies │                  │
│    │                          │◀───────────────────────── │                  │
│    │                          │                           │                  │
│    │                          │    Set-Cookie:            │                  │
│    │                          │    access_token=xxx       │                  │
│    │                          │    HttpOnly; Secure       │                  │
│    │                          │                           │                  │
│    │                          │    Set-Cookie:            │                  │
│    │                          │    refresh_token=xxx      │                  │
│    │                          │    HttpOnly; Secure       │                  │
│    │                          │                           │                  │
│    │  4. Redirect to Dashboard│                           │                  │
│    │◀───────────────────────── │                           │                  │
│    │                          │                           │                  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 7.2 Token Structure

```typescript
// Access Token (15 minutes)
interface AccessToken {
  header: {
    alg: 'HS256';
    typ: 'JWT';
  };
  payload: {
    userId: string;
    email: string;
    tenantId: string | null;
    roleCode: string;
    permissions: string[];
    sessionId: string;
    iat: number;  // Issued at
    exp: number;  // Expiration (15 min)
  };
  signature: string;
}

// Refresh Token (7 days)
interface RefreshToken {
  header: {
    alg: 'HS256';
    typ: 'JWT';
  };
  payload: {
    userId: string;
    sessionId: string;
    tokenVersion: number;
    iat: number;
    exp: number;  // Expiration (7 days)
  };
  signature: string;
}
```

### 7.3 Permission Checking

```typescript
// Permission Check Flow
function checkPermission(user: UserContext, requiredPermission: string): boolean {
  // 1. Platform Owner has all permissions
  if (user.roleCode === 'PLATFORM_OWNER') {
    return true;
  }
  
  // 2. Check for wildcard permission
  if (user.permissions.includes('*')) {
    return true;
  }
  
  // 3. Check exact permission
  if (user.permissions.includes(requiredPermission)) {
    return true;
  }
  
  // 4. Check module-level wildcard
  const [module] = requiredPermission.split('.');
  if (user.permissions.includes(`${module}.*`)) {
    return true;
  }
  
  return false;
}

// Scope-based Data Access
function applyScopeFilter(user: UserContext, query: any, permission: string): any {
  const perm = user.permissions.find(p => p === permission);
  
  switch (perm?.scope) {
    case 'OWN':
      query.where = { ...query.where, createdById: user.id };
      break;
    case 'TEAM':
      query.where = { ...query.where, teamId: user.teamId };
      break;
    case 'DEPARTMENT':
      query.where = { ...query.where, departmentId: user.departmentId };
      break;
    case 'ALL':
      // No filter needed
      break;
  }
  
  return query;
}
```

---

## 8. API Reference

### 8.1 Authentication APIs

```yaml
POST /api/v1/auth/login
  Description: Authenticate user and set session cookies
  Request Body:
    {
      "email": "string",
      "password": "string"
    }
  Response:
    {
      "success": true,
      "data": {
        "user": {
          "id": "string",
          "email": "string",
          "name": "string",
          "currentRole": {
            "code": "string",
            "name": "string",
            "permissions": ["string"]
          }
        }
      }
    }
  Cookies Set:
    - access_token (HttpOnly, Secure, 15 min)
    - refresh_token (HttpOnly, Secure, 7 days)

POST /api/v1/auth/logout
  Description: Invalidate session and clear cookies
  Response:
    {
      "success": true,
      "message": "Logged out successfully"
    }

POST /api/v1/auth/refresh
  Description: Refresh access token using refresh token
  Response:
    {
      "success": true
    }
  Cookies Set:
    - access_token (new token)

GET /api/v1/auth/me
  Description: Get current user information
  Response:
    {
      "success": true,
      "data": {
        "user": { ... },
        "permissions": ["string"]
      }
    }
```

### 8.2 Platform Admin APIs

```yaml
GET /api/platform/stats
  Permission: PLATFORM_OWNER
  Response:
    {
      "tenants": {
        "total": 127,
        "active": 98,
        "trial": 15,
        "suspended": 10
      },
      "revenue": {
        "mrr": 2450000,
        "monthlyRevenue": { "2025-01": 2450000 }
      },
      "users": { "total": 3450 },
      "resources": {
        "leads": 45230,
        "customers": 12450,
        "properties": 8900,
        "bookings": 3200
      },
      "plans": [
        { "name": "Enterprise", "subscribers": 23 }
      ]
    }

GET /api/platform/tenants
  Permission: PLATFORM_OWNER
  Query Parameters:
    - page: number (default: 1)
    - limit: number (default: 20)
    - status: TRIAL | ACTIVE | SUSPENDED | CANCELLED
    - search: string
  Response:
    {
      "tenants": [
        {
          "id": "string",
          "name": "string",
          "slug": "string",
          "status": "string",
          "usersCount": 45,
          "subscription": {
            "planName": "Professional",
            "status": "ACTIVE"
          }
        }
      ],
      "pagination": {
        "page": 1,
        "limit": 20,
        "total": 127,
        "totalPages": 7
      }
    }
```

---

## Appendix: Technology Stack

### Frontend
- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4
- **UI Components**: shadcn/ui (New York style)
- **Icons**: Lucide React
- **State Management**: Zustand (client), TanStack Query (server)
- **Charts**: Recharts
- **Forms**: React Hook Form + Zod

### Backend
- **Runtime**: Node.js with Bun
- **API**: Next.js API Routes
- **Database**: SQLite (via Prisma ORM)
- **Authentication**: JWT with HttpOnly cookies
- **Rate Limiting**: Token bucket (Redis or in-memory fallback)
- **Queue**: BullMQ for background jobs

### Infrastructure
- **Deployment**: Docker containers
- **Gateway**: Caddy reverse proxy
- **Monitoring**: Built-in logging and audit trails
- **File Storage**: Local filesystem or S3-compatible storage

---

*Document Version: 1.0*
*Last Updated: January 2025*
