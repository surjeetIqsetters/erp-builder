-- ============================================
-- ANALYTICS DATA WAREHOUSE SCHEMA
-- ============================================
-- Star schema design for analytics queries
-- Compatible with SQLite (current) and PostgreSQL (future)
-- Created: 2026-03-24

-- ============================================
-- DIMENSION TABLES
-- ============================================

-- Date dimension (pre-built calendar for fast aggregations)
CREATE TABLE IF NOT EXISTS dim_date (
    date_id INTEGER PRIMARY KEY,  -- YYYYMMDD format
    full_date TEXT NOT NULL,       -- ISO format YYYY-MM-DD
    year INTEGER NOT NULL,
    quarter INTEGER NOT NULL,
    month INTEGER NOT NULL,
    month_name TEXT NOT NULL,
    week_of_year INTEGER NOT NULL,
    day_of_month INTEGER NOT NULL,
    day_of_week INTEGER NOT NULL,  -- 0=Sunday, 6=Saturday
    day_name TEXT NOT NULL,
    is_weekend INTEGER NOT NULL DEFAULT 0,  -- 0=false, 1=true
    is_holiday INTEGER NOT NULL DEFAULT 0,
    fiscal_year INTEGER,
    fiscal_quarter INTEGER
);

-- Project dimension
CREATE TABLE IF NOT EXISTS dim_project (
    project_id TEXT PRIMARY KEY,
    project_name TEXT NOT NULL,
    city TEXT,
    state TEXT,
    status TEXT,
    project_type TEXT,  -- Residential, Commercial, Mixed-use
    launch_date TEXT,
    expected_completion TEXT,
    total_units INTEGER DEFAULT 0,
    total_value REAL DEFAULT 0,
    price_range_min REAL DEFAULT 0,
    price_range_max REAL DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Agent/User dimension
CREATE TABLE IF NOT EXISTS dim_agent (
    agent_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    agent_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    role TEXT NOT NULL,  -- SALES_MANAGER, TEAM_LEADER, SALES_EXECUTIVE, TELECALLER
    team TEXT,
    department TEXT DEFAULT 'SALES',
    manager_id TEXT,  -- For hierarchy
    hire_date TEXT,
    is_active INTEGER DEFAULT 1,
    target_monthly REAL DEFAULT 0,
    commission_rate REAL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Customer dimension (SCD Type 2 for history)
CREATE TABLE IF NOT EXISTS dim_customer (
    customer_id TEXT PRIMARY KEY,
    customer_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    customer_type TEXT DEFAULT 'INDIVIDUAL',  -- Individual, NRI, Company
    segment TEXT DEFAULT 'STANDARD',  -- Premium, Standard, Budget
    city TEXT,
    state TEXT,
    source TEXT,  -- Website, Walk-in, Reference, Channel Partner
    first_lead_date TEXT,
    first_booking_date TEXT,
    total_leads INTEGER DEFAULT 0,
    total_bookings INTEGER DEFAULT 0,
    total_bookings_value REAL DEFAULT 0,
    total_payments_received REAL DEFAULT 0,
    lifetime_value REAL DEFAULT 0,
    risk_score REAL DEFAULT 0,       -- 0-100, higher = more risky
    engagement_score REAL DEFAULT 0,  -- 0-100, higher = more engaged
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Lead source dimension
CREATE TABLE IF NOT EXISTS dim_lead_source (
    source_id TEXT PRIMARY KEY,
    source_name TEXT NOT NULL,
    source_type TEXT,  -- Digital, Offline, Referral, Partner
    channel TEXT,      -- Website, Social, Event, Walk-in, Reference
    cost_per_lead REAL DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
);

-- ============================================
-- FACT TABLES (Transaction-level)
-- ============================================

-- Lead events (grain: one row per lead stage change)
CREATE TABLE IF NOT EXISTS fact_lead_event (
    event_id TEXT PRIMARY KEY,
    lead_id TEXT NOT NULL,
    event_type TEXT NOT NULL,  -- created, contacted, qualified, site_visit, negotiation, booked, lost, junk
    event_date_id INTEGER,
    event_timestamp TEXT NOT NULL,
    
    -- Dimensions
    project_id TEXT,
    agent_id TEXT,
    source_id TEXT,
    customer_id TEXT,
    
    -- Measures
    lead_score REAL DEFAULT 0,
    days_to_convert INTEGER,
    touchpoint_count INTEGER DEFAULT 0,
    
    -- State change
    previous_stage TEXT,
    new_stage TEXT,
    
    -- Metadata
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    
    FOREIGN KEY (event_date_id) REFERENCES dim_date(date_id),
    FOREIGN KEY (project_id) REFERENCES dim_project(project_id),
    FOREIGN KEY (agent_id) REFERENCES dim_agent(agent_id),
    FOREIGN KEY (source_id) REFERENCES dim_lead_source(source_id)
);

-- Lead activity facts (grain: one row per activity)
CREATE TABLE IF NOT EXISTS fact_lead_activity (
    activity_id TEXT PRIMARY KEY,
    lead_id TEXT NOT NULL,
    activity_type TEXT NOT NULL,  -- CALL, EMAIL, SMS, WHATSAPP, MEETING, SITE_VISIT, NOTE
    activity_date_id INTEGER,
    activity_timestamp TEXT NOT NULL,
    
    -- Dimensions
    project_id TEXT,
    agent_id TEXT,
    customer_id TEXT,
    
    -- Measures
    duration_seconds INTEGER DEFAULT 0,  -- For calls
    outcome TEXT,  -- INTERESTED, NOT_INTERESTED, CALLBACK, NO_ANSWER
    
    -- Metadata
    description TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    
    FOREIGN KEY (activity_date_id) REFERENCES dim_date(date_id),
    FOREIGN KEY (project_id) REFERENCES dim_project(project_id),
    FOREIGN KEY (agent_id) REFERENCES dim_agent(agent_id)
);

-- Booking facts (grain: one row per booking)
CREATE TABLE IF NOT EXISTS fact_booking (
    booking_id TEXT PRIMARY KEY,
    booking_number TEXT,
    booking_date_id INTEGER NOT NULL,
    booking_timestamp TEXT NOT NULL,
    
    -- Dimensions
    project_id TEXT NOT NULL,
    agent_id TEXT,
    customer_id TEXT NOT NULL,
    source_id TEXT,
    
    -- Property details
    property_id TEXT,
    unit_number TEXT,
    property_type TEXT,
    configuration TEXT,
    floor_number INTEGER,
    super_area REAL,
    
    -- Financial measures
    base_amount REAL NOT NULL,
    plc_charges REAL DEFAULT 0,
    other_charges REAL DEFAULT 0,
    gst_amount REAL DEFAULT 0,
    discount_amount REAL DEFAULT 0,
    total_amount REAL NOT NULL,
    booking_amount REAL NOT NULL,
    agreement_value REAL,
    price_per_sqft REAL,
    
    -- Status
    booking_status TEXT DEFAULT 'PENDING',  -- PENDING, CONFIRMED, CANCELLED, REFUNDED
    cancellation_date_id INTEGER,
    cancellation_reason TEXT,
    
    -- Timing metrics
    lead_to_booking_days INTEGER,  -- Days from first lead to booking
    
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    
    FOREIGN KEY (booking_date_id) REFERENCES dim_date(date_id),
    FOREIGN KEY (project_id) REFERENCES dim_project(project_id),
    FOREIGN KEY (agent_id) REFERENCES dim_agent(agent_id),
    FOREIGN KEY (customer_id) REFERENCES dim_customer(customer_id)
);

-- Payment facts (grain: one row per payment milestone)
CREATE TABLE IF NOT EXISTS fact_payment (
    payment_id TEXT PRIMARY KEY,
    payment_number TEXT,
    due_date_id INTEGER NOT NULL,
    paid_date_id INTEGER,
    
    -- Dimensions
    booking_id TEXT NOT NULL,
    project_id TEXT NOT NULL,
    customer_id TEXT NOT NULL,
    agent_id TEXT,
    
    -- Payment details
    payment_type TEXT NOT NULL,  -- BOOKING, REGISTRATION, INSTALLMENT, MAINTENANCE, POSSESSION
    installment_number INTEGER,
    
    -- Amounts
    due_amount REAL NOT NULL,
    paid_amount REAL DEFAULT 0,
    outstanding_amount REAL DEFAULT 0,
    late_fee REAL DEFAULT 0,
    
    -- Status
    payment_status TEXT DEFAULT 'PENDING',  -- PENDING, PARTIAL, PAID, OVERDUE, CANCELLED
    days_overdue INTEGER DEFAULT 0,
    
    -- Timing
    due_date TEXT NOT NULL,
    paid_date TEXT,
    reminder_count INTEGER DEFAULT 0,
    last_reminder_date TEXT,
    
    -- Payment method
    payment_method TEXT,  -- CASH, CHEQUE, NEFT, RTGS, UPI, CARD
    
    created_at TEXT DEFAULT (datetime('now')),
    
    FOREIGN KEY (due_date_id) REFERENCES dim_date(date_id),
    FOREIGN KEY (paid_date_id) REFERENCES dim_date(date_id),
    FOREIGN KEY (project_id) REFERENCES dim_project(project_id),
    FOREIGN KEY (customer_id) REFERENCES dim_customer(customer_id)
);

-- Site visit facts
CREATE TABLE IF NOT EXISTS fact_site_visit (
    visit_id TEXT PRIMARY KEY,
    lead_id TEXT NOT NULL,
    scheduled_date_id INTEGER,
    actual_date_id INTEGER,
    
    -- Dimensions
    project_id TEXT NOT NULL,
    agent_id TEXT,
    customer_id TEXT,
    
    -- Visit details
    status TEXT DEFAULT 'SCHEDULED',  -- SCHEDULED, COMPLETED, CANCELLED, NO_SHOW
    interested BOOLEAN,
    interest_level TEXT,  -- HIGH, MEDIUM, LOW
    
    -- Measures
    duration_minutes INTEGER,
    
    created_at TEXT DEFAULT (datetime('now')),
    
    FOREIGN KEY (project_id) REFERENCES dim_project(project_id),
    FOREIGN KEY (agent_id) REFERENCES dim_agent(agent_id)
);

-- ============================================
-- AGGREGATION TABLES (Pre-computed)
-- ============================================

-- Daily metrics (pre-computed for dashboards)
CREATE TABLE IF NOT EXISTS agg_daily_metrics (
    date_id INTEGER NOT NULL,
    project_id TEXT NOT NULL DEFAULT 'ALL',
    metric_type TEXT NOT NULL DEFAULT 'summary',
    
    -- Lead metrics
    leads_new INTEGER DEFAULT 0,
    leads_contacted INTEGER DEFAULT 0,
    leads_qualified INTEGER DEFAULT 0,
    leads_site_visit INTEGER DEFAULT 0,
    leads_negotiation INTEGER DEFAULT 0,
    leads_booked INTEGER DEFAULT 0,
    leads_lost INTEGER DEFAULT 0,
    
    -- Booking metrics
    bookings_count INTEGER DEFAULT 0,
    booking_value REAL DEFAULT 0,
    avg_booking_value REAL DEFAULT 0,
    
    -- Revenue metrics
    revenue_due REAL DEFAULT 0,
    revenue_collected REAL DEFAULT 0,
    revenue_pending REAL DEFAULT 0,
    revenue_overdue REAL DEFAULT 0,
    
    -- Activity metrics
    total_calls INTEGER DEFAULT 0,
    total_site_visits INTEGER DEFAULT 0,
    total_meetings INTEGER DEFAULT 0,
    
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    
    PRIMARY KEY (date_id, project_id, metric_type)
);

-- Sales velocity tracking
CREATE TABLE IF NOT EXISTS agg_sales_velocity (
    date_id INTEGER NOT NULL,
    project_id TEXT NOT NULL,
    
    -- Velocity metrics
    units_sold_today INTEGER DEFAULT 0,
    revenue_today REAL DEFAULT 0,
    rolling_7d_units REAL DEFAULT 0,
    rolling_7d_revenue REAL DEFAULT 0,
    rolling_30d_units REAL DEFAULT 0,
    rolling_30d_revenue REAL DEFAULT 0,
    
    -- Forecasts
    forecast_7d_units REAL,
    forecast_7d_revenue REAL,
    forecast_30d_units REAL,
    forecast_30d_revenue REAL,
    confidence_score REAL DEFAULT 0,
    
    created_at TEXT DEFAULT (datetime('now')),
    
    PRIMARY KEY (date_id, project_id),
    FOREIGN KEY (date_id) REFERENCES dim_date(date_id),
    FOREIGN KEY (project_id) REFERENCES dim_project(project_id)
);

-- Agent performance daily
CREATE TABLE IF NOT EXISTS agg_agent_performance (
    date_id INTEGER NOT NULL,
    agent_id TEXT NOT NULL,
    
    -- Activity metrics
    calls_made INTEGER DEFAULT 0,
    calls_connected INTEGER DEFAULT 0,
    emails_sent INTEGER DEFAULT 0,
    site_visits_conducted INTEGER DEFAULT 0,
    meetings_held INTEGER DEFAULT 0,
    
    -- Outcome metrics
    leads_assigned INTEGER DEFAULT 0,
    leads_qualified INTEGER DEFAULT 0,
    leads_site_visit INTEGER DEFAULT 0,
    leads_converted INTEGER DEFAULT 0,
    bookings_made INTEGER DEFAULT 0,
    revenue_generated REAL DEFAULT 0,
    
    -- Efficiency metrics
    conversion_rate REAL DEFAULT 0,
    revenue_per_lead REAL DEFAULT 0,
    avg_response_time_hours REAL DEFAULT 0,
    connect_rate REAL DEFAULT 0,
    
    -- Scores (0-100)
    activity_score REAL DEFAULT 0,
    effectiveness_score REAL DEFAULT 0,
    composite_score REAL DEFAULT 0,
    
    created_at TEXT DEFAULT (datetime('now')),
    
    PRIMARY KEY (date_id, agent_id),
    FOREIGN KEY (date_id) REFERENCES dim_date(date_id),
    FOREIGN KEY (agent_id) REFERENCES dim_agent(agent_id)
);

-- Funnel conversion daily
CREATE TABLE IF NOT EXISTS agg_funnel_conversion (
    date_id INTEGER NOT NULL,
    project_id TEXT NOT NULL DEFAULT 'ALL',
    source_id TEXT NOT NULL DEFAULT 'ALL',
    
    -- Funnel stages (count)
    stage_new INTEGER DEFAULT 0,
    stage_contacted INTEGER DEFAULT 0,
    stage_qualified INTEGER DEFAULT 0,
    stage_site_visit INTEGER DEFAULT 0,
    stage_negotiation INTEGER DEFAULT 0,
    stage_booked INTEGER DEFAULT 0,
    stage_lost INTEGER DEFAULT 0,
    
    -- Conversion rates (stage to next)
    conv_new_to_contacted REAL DEFAULT 0,
    conv_contacted_to_qualified REAL DEFAULT 0,
    conv_qualified_to_site_visit REAL DEFAULT 0,
    conv_site_visit_to_negotiation REAL DEFAULT 0,
    conv_negotiation_to_booked REAL DEFAULT 0,
    
    -- Overall metrics
    overall_conversion_rate REAL DEFAULT 0,
    avg_days_in_funnel REAL DEFAULT 0,
    
    created_at TEXT DEFAULT (datetime('now')),
    
    PRIMARY KEY (date_id, project_id, source_id)
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX IF NOT EXISTS idx_fact_lead_event_date ON fact_lead_event(event_date_id);
CREATE INDEX IF NOT EXISTS idx_fact_lead_event_project ON fact_lead_event(project_id);
CREATE INDEX IF NOT EXISTS idx_fact_lead_event_agent ON fact_lead_event(agent_id);
CREATE INDEX IF NOT EXISTS idx_fact_lead_event_lead ON fact_lead_event(lead_id);
CREATE INDEX IF NOT EXISTS idx_fact_lead_event_type ON fact_lead_event(event_type);

CREATE INDEX IF NOT EXISTS idx_fact_lead_activity_date ON fact_lead_activity(activity_date_id);
CREATE INDEX IF NOT EXISTS idx_fact_lead_activity_lead ON fact_lead_activity(lead_id);
CREATE INDEX IF NOT EXISTS idx_fact_lead_activity_agent ON fact_lead_activity(agent_id);

CREATE INDEX IF NOT EXISTS idx_fact_booking_date ON fact_booking(booking_date_id);
CREATE INDEX IF NOT EXISTS idx_fact_booking_project ON fact_booking(project_id);
CREATE INDEX IF NOT EXISTS idx_fact_booking_agent ON fact_booking(agent_id);
CREATE INDEX IF NOT EXISTS idx_fact_booking_customer ON fact_booking(customer_id);
CREATE INDEX IF NOT EXISTS idx_fact_booking_status ON fact_booking(booking_status);

CREATE INDEX IF NOT EXISTS idx_fact_payment_due_date ON fact_payment(due_date_id);
CREATE INDEX IF NOT EXISTS idx_fact_payment_paid_date ON fact_payment(paid_date_id);
CREATE INDEX IF NOT EXISTS idx_fact_payment_booking ON fact_payment(booking_id);
CREATE INDEX IF NOT EXISTS idx_fact_payment_project ON fact_payment(project_id);
CREATE INDEX IF NOT EXISTS idx_fact_payment_customer ON fact_payment(customer_id);
CREATE INDEX IF NOT EXISTS idx_fact_payment_status ON fact_payment(payment_status);

CREATE INDEX IF NOT EXISTS idx_agg_daily_metrics_date ON agg_daily_metrics(date_id);
CREATE INDEX IF NOT EXISTS idx_agg_daily_metrics_project ON agg_daily_metrics(project_id);

CREATE INDEX IF NOT EXISTS idx_agg_agent_performance_date ON agg_agent_performance(date_id);
CREATE INDEX IF NOT EXISTS idx_agg_agent_performance_agent ON agg_agent_performance(agent_id);
