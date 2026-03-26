-- ============================================
-- ANALYTICS ALGORITHMS (Real Algorithms)
-- ============================================
-- Statistical and mathematical algorithms for analytics
-- These are REAL algorithms, not fake AI

-- ============================================
-- ALGORITHM 1: LEAD SCORING
-- Multi-factor scoring model (0-100 points)
-- ============================================

CREATE VIEW IF NOT EXISTS v_lead_scoring AS
WITH lead_activity_counts AS (
    SELECT 
        lead_id,
        COUNT(*) as total_activities,
        COUNT(CASE WHEN activity_type = 'CALL' THEN 1 END) as call_count,
        COUNT(CASE WHEN activity_type = 'SITE_VISIT' THEN 1 END) as site_visit_count,
        MAX(activity_timestamp) as last_activity_date
    FROM fact_lead_activity
    GROUP BY lead_id
),
lead_booking_status AS (
    SELECT 
        lead_id,
        COUNT(*) as bookings_count,
        SUM(total_amount) as total_booking_value
    FROM fact_booking
    WHERE booking_status != 'CANCELLED'
    GROUP BY lead_id
)
SELECT 
    l.lead_id,
    l.customer_id,
    l.project_id,
    l.agent_id,
    l.source_id,
    l.status as lead_status,
    l.stage as lead_stage,
    l.priority,
    l.created_at as lead_created_at,
    
    -- RECIENCY SCORE (0-25 points)
    -- How recent is the lead?
    CASE 
        WHEN julianday('now') - julianday(l.created_at) <= 1 THEN 25
        WHEN julianday('now') - julianday(l.created_at) <= 3 THEN 22
        WHEN julianday('now') - julianday(l.created_at) <= 7 THEN 18
        WHEN julianday('now') - julianday(l.created_at) <= 14 THEN 14
        WHEN julianday('now') - julianday(l.created_at) <= 30 THEN 10
        WHEN julianday('now') - julianday(l.created_at) <= 60 THEN 5
        ELSE 0
    END as recency_score,
    
    -- ENGAGEMENT SCORE (0-30 points)
    -- How engaged is the lead?
    LEAST(30, COALESCE(lac.total_activities, 0) * 3) as engagement_score,
    
    -- SOURCE QUALITY SCORE (0-15 points)
    -- Quality of lead source
    CASE l.source
        WHEN 'REFERENCE' THEN 15
        WHEN 'CHANNEL_PARTNER' THEN 13
        WHEN 'WEBSITE' THEN 12
        WHEN 'WALKIN' THEN 11
        WHEN 'EVENT' THEN 10
        WHEN 'TELECALLING' THEN 8
        WHEN 'SOCIAL_MEDIA' THEN 7
        WHEN 'ADVERTISEMENT' THEN 6
        ELSE 5
    END as source_score,
    
    -- BUDGET MATCH SCORE (0-15 points)
    -- Does lead budget match project pricing?
    CASE 
        WHEN l.budget_min >= p.price_range_min AND l.budget_max <= p.price_range_max THEN 15
        WHEN l.budget_min >= p.price_range_min * 0.9 THEN 12
        WHEN l.budget_min >= p.price_range_min * 0.8 THEN 9
        WHEN l.budget_min >= p.price_range_min * 0.7 THEN 6
        ELSE 3
    END as budget_score,
    
    -- STAGE SCORE (0-15 points)
    -- How far along in the funnel?
    CASE l.stage
        WHEN 'PROSPECT' THEN 3
        WHEN 'QUALIFIED' THEN 6
        WHEN 'HOT' THEN 10
        WHEN 'WARM' THEN 8
        WHEN 'SITE_VISIT' THEN 12
        WHEN 'NEGOTIATION' THEN 14
        WHEN 'BOOKED' THEN 15
        ELSE 0
    END as stage_score,
    
    -- TOTAL SCORE (0-100)
    (
        CASE 
            WHEN julianday('now') - julianday(l.created_at) <= 1 THEN 25
            WHEN julianday('now') - julianday(l.created_at) <= 3 THEN 22
            WHEN julianday('now') - julianday(l.created_at) <= 7 THEN 18
            WHEN julianday('now') - julianday(l.created_at) <= 14 THEN 14
            WHEN julianday('now') - julianday(l.created_at) <= 30 THEN 10
            WHEN julianday('now') - julianday(l.created_at) <= 60 THEN 5
            ELSE 0
        END
    ) + LEAST(30, COALESCE(lac.total_activities, 0) * 3) +
    (CASE l.source
        WHEN 'REFERENCE' THEN 15
        WHEN 'CHANNEL_PARTNER' THEN 13
        WHEN 'WEBSITE' THEN 12
        WHEN 'WALKIN' THEN 11
        WHEN 'EVENT' THEN 10
        WHEN 'TELECALLING' THEN 8
        WHEN 'SOCIAL_MEDIA' THEN 7
        WHEN 'ADVERTISEMENT' THEN 6
        ELSE 5
    END) +
    (CASE 
        WHEN l.budget_min >= p.price_range_min AND l.budget_max <= p.price_range_max THEN 15
        WHEN l.budget_min >= p.price_range_min * 0.9 THEN 12
        WHEN l.budget_min >= p.price_range_min * 0.8 THEN 9
        WHEN l.budget_min >= p.price_range_min * 0.7 THEN 6
        ELSE 3
    END) +
    (CASE l.stage
        WHEN 'PROSPECT' THEN 3
        WHEN 'QUALIFIED' THEN 6
        WHEN 'HOT' THEN 10
        WHEN 'WARM' THEN 8
        WHEN 'SITE_VISIT' THEN 12
        WHEN 'NEGOTIATION' THEN 14
        WHEN 'BOOKED' THEN 15
        ELSE 0
    END) as total_score,
    
    -- TEMPERATURE CLASSIFICATION
    CASE 
        WHEN (
            CASE 
                WHEN julianday('now') - julianday(l.created_at) <= 1 THEN 25
                WHEN julianday('now') - julianday(l.created_at) <= 3 THEN 22
                WHEN julianday('now') - julianday(l.created_at) <= 7 THEN 18
                WHEN julianday('now') - julianday(l.created_at) <= 14 THEN 14
                WHEN julianday('now') - julianday(l.created_at) <= 30 THEN 10
                WHEN julianday('now') - julianday(l.created_at) <= 60 THEN 5
                ELSE 0
            END
        ) + LEAST(30, COALESCE(lac.total_activities, 0) * 3) +
        (CASE l.source
            WHEN 'REFERENCE' THEN 15
            WHEN 'CHANNEL_PARTNER' THEN 13
            WHEN 'WEBSITE' THEN 12
            WHEN 'WALKIN' THEN 11
            WHEN 'EVENT' THEN 10
            WHEN 'TELECALLING' THEN 8
            WHEN 'SOCIAL_MEDIA' THEN 7
            WHEN 'ADVERTISEMENT' THEN 6
            ELSE 5
        END) +
        (CASE 
            WHEN l.budget_min >= p.price_range_min AND l.budget_max <= p.price_range_max THEN 15
            WHEN l.budget_min >= p.price_range_min * 0.9 THEN 12
            WHEN l.budget_min >= p.price_range_min * 0.8 THEN 9
            WHEN l.budget_min >= p.price_range_min * 0.7 THEN 6
            ELSE 3
        END) +
        (CASE l.stage
            WHEN 'PROSPECT' THEN 3
            WHEN 'QUALIFIED' THEN 6
            WHEN 'HOT' THEN 10
            WHEN 'WARM' THEN 8
            WHEN 'SITE_VISIT' THEN 12
            WHEN 'NEGOTIATION' THEN 14
            WHEN 'BOOKED' THEN 15
            ELSE 0
        END)
    ) >= 75 THEN 'HOT'
        WHEN (
            CASE 
                WHEN julianday('now') - julianday(l.created_at) <= 1 THEN 25
                WHEN julianday('now') - julianday(l.created_at) <= 3 THEN 22
                WHEN julianday('now') - julianday(l.created_at) <= 7 THEN 18
                WHEN julianday('now') - julianday(l.created_at) <= 14 THEN 14
                WHEN julianday('now') - julianday(l.created_at) <= 30 THEN 10
                WHEN julianday('now') - julianday(l.created_at) <= 60 THEN 5
                ELSE 0
            END
        ) + LEAST(30, COALESCE(lac.total_activities, 0) * 3) +
        (CASE l.source
            WHEN 'REFERENCE' THEN 15
            WHEN 'CHANNEL_PARTNER' THEN 13
            WHEN 'WEBSITE' THEN 12
            WHEN 'WALKIN' THEN 11
            WHEN 'EVENT' THEN 10
            WHEN 'TELECALLING' THEN 8
            WHEN 'SOCIAL_MEDIA' THEN 7
            WHEN 'ADVERTISEMENT' THEN 6
            ELSE 5
        END) +
        (CASE 
            WHEN l.budget_min >= p.price_range_min AND l.budget_max <= p.price_range_max THEN 15
            WHEN l.budget_min >= p.price_range_min * 0.9 THEN 12
            WHEN l.budget_min >= p.price_range_min * 0.8 THEN 9
            WHEN l.budget_min >= p.price_range_min * 0.7 THEN 6
            ELSE 3
        END) +
        (CASE l.stage
            WHEN 'PROSPECT' THEN 3
            WHEN 'QUALIFIED' THEN 6
            WHEN 'HOT' THEN 10
            WHEN 'WARM' THEN 8
            WHEN 'SITE_VISIT' THEN 12
            WHEN 'NEGOTIATION' THEN 14
            WHEN 'BOOKED' THEN 15
            ELSE 0
        END)
    ) >= 50 THEN 'WARM'
        WHEN (
            CASE 
                WHEN julianday('now') - julianday(l.created_at) <= 1 THEN 25
                WHEN julianday('now') - julianday(l.created_at) <= 3 THEN 22
                WHEN julianday('now') - julianday(l.created_at) <= 7 THEN 18
                WHEN julianday('now') - julianday(l.created_at) <= 14 THEN 14
                WHEN julianday('now') - julianday(l.created_at) <= 30 THEN 10
                WHEN julianday('now') - julianday(l.created_at) <= 60 THEN 5
                ELSE 0
            END
        ) + LEAST(30, COALESCE(lac.total_activities, 0) * 3) +
        (CASE l.source
            WHEN 'REFERENCE' THEN 15
            WHEN 'CHANNEL_PARTNER' THEN 13
            WHEN 'WEBSITE' THEN 12
            WHEN 'WALKIN' THEN 11
            WHEN 'EVENT' THEN 10
            WHEN 'TELECALLING' THEN 8
            WHEN 'SOCIAL_MEDIA' THEN 7
            WHEN 'ADVERTISEMENT' THEN 6
            ELSE 5
        END) +
        (CASE 
            WHEN l.budget_min >= p.price_range_min AND l.budget_max <= p.price_range_max THEN 15
            WHEN l.budget_min >= p.price_range_min * 0.9 THEN 12
            WHEN l.budget_min >= p.price_range_min * 0.8 THEN 9
            WHEN l.budget_min >= p.price_range_min * 0.7 THEN 6
            ELSE 3
        END) +
        (CASE l.stage
            WHEN 'PROSPECT' THEN 3
            WHEN 'QUALIFIED' THEN 6
            WHEN 'HOT' THEN 10
            WHEN 'WARM' THEN 8
            WHEN 'SITE_VISIT' THEN 12
            WHEN 'NEGOTIATION' THEN 14
            WHEN 'BOOKED' THEN 15
            ELSE 0
        END)
    ) >= 25 THEN 'COLD'
        ELSE 'INACTIVE'
    END as temperature,
    
    -- Priority based on score
    CASE 
        WHEN l.priority = 'HIGH' THEN 100
        WHEN l.priority = 'MEDIUM' THEN 50
        ELSE 25
    END as base_priority,
    
    -- Days since last contact
    CASE 
        WHEN lac.last_activity_date IS NULL THEN 999
        ELSE julianday('now') - julianday(lac.last_activity_date)
    END as days_since_last_contact

FROM leads l
LEFT JOIN dim_project p ON p.project_id = l.project_id
LEFT JOIN lead_activity_counts lac ON lac.lead_id = l.id
LEFT JOIN lead_booking_status lbs ON lbs.lead_id = l.id
WHERE l.status NOT IN ('LOST', 'JUNK');


-- ============================================
-- ALGORITHM 2: SALES FORECASTING (Linear Regression)
-- Simple Linear Regression: y = mx + b
-- ============================================

CREATE VIEW IF NOT EXISTS v_sales_forecast AS
WITH daily_revenue AS (
    SELECT 
        d.date_id,
        d.full_date,
        ROW_NUMBER() OVER (ORDER BY d.full_date) as day_number,
        COALESCE(SUM(fb.total_amount), 0) as daily_revenue,
        COUNT(fb.booking_id) as daily_bookings
    FROM dim_date d
    LEFT JOIN fact_booking fb ON fb.booking_date_id = d.date_id AND fb.booking_status != 'CANCELLED'
    WHERE d.full_date >= date('now', '-90 days')
    GROUP BY d.date_id, d.full_date
),
regression_params AS (
    SELECT 
        COUNT(*) as n,
        SUM(day_number) as sum_x,
        SUM(daily_revenue) as sum_y,
        SUM(day_number * daily_revenue) as sum_xy,
        SUM(day_number * day_number) as sum_x2,
        AVG(daily_revenue) as avg_revenue,
        -- Standard deviation for confidence interval
        SQRT(AVG(daily_revenue * daily_revenue) - AVG(daily_revenue) * AVG(daily_revenue)) as stddev_revenue
    FROM daily_revenue
    WHERE daily_revenue > 0
)
SELECT 
    'LINEAR_REGRESSION' as forecast_type,
    -- Slope (m): measures trend direction
    CASE 
        WHEN (n * sum_x2 - sum_x * sum_x) != 0 
        THEN (n * sum_xy - sum_x * sum_y) / (n * sum_x2 - sum_x * sum_x)
        ELSE 0
    END as slope,
    -- Intercept (b): baseline
    CASE 
        WHEN n != 0 
        THEN (sum_y * sum_x2 - sum_x * sum_xy) / (n * sum_x2 - sum_x * sum_x)
        ELSE 0
    END as intercept,
    -- R-squared (coefficient of determination)
    CASE 
        WHEN n > 1 AND stddev_revenue > 0
        THEN POWER((n * sum_xy - sum_x * sum_y) / (SQRT(n * sum_x2 - sum_x * sum_x) * SQRT(n * SUM(daily_revenue * daily_revenue) - sum_y * sum_y)), 2)
        ELSE 0
    END as r_squared,
    avg_revenue as avg_daily_revenue,
    stddev_revenue,
    n as sample_size,
    -- Trend interpretation
    CASE 
        WHEN (n * sum_xy - sum_x * sum_y) / (n * sum_x2 - sum_x * sum_x) > avg_revenue * 0.01 THEN 'UPWARD'
        WHEN (n * sum_xy - sum_x * sum_y) / (n * sum_x2 - sum_x * sum_x) < -avg_revenue * 0.01 THEN 'DOWNWARD'
        ELSE 'STABLE'
    END as trend_direction
FROM regression_params;


-- ============================================
-- ALGORITHM 3: PAYMENT RISK SCORING
-- Multi-factor risk model (0-100, higher = riskier)
-- ============================================

CREATE VIEW IF NOT EXISTS v_payment_risk_scores AS
WITH customer_payment_history AS (
    SELECT 
        fp.customer_id,
        COUNT(*) as total_payments,
        COUNT(CASE WHEN fp.payment_status = 'PAID' THEN 1 END) as paid_count,
        COUNT(CASE WHEN fp.payment_status = 'OVERDUE' THEN 1 END) as overdue_count,
        COUNT(CASE WHEN fp.payment_status = 'PENDING' AND fp.due_date < date('now') THEN 1 END) as newly_overdue_count,
        AVG(fp.days_overdue) as avg_days_overdue,
        MAX(fp.days_overdue) as max_days_overdue,
        SUM(fp.late_fee) as total_late_fees,
        SUM(fp.paid_amount) as total_paid,
        SUM(fp.due_amount) as total_due
    FROM fact_payment fp
    WHERE fp.due_date >= date('now', '-365 days')
    GROUP BY fp.customer_id
),
customer_booking_info AS (
    SELECT 
        fb.customer_id,
        COUNT(*) as total_bookings,
        SUM(fb.total_amount) as total_booking_value
    FROM fact_booking fb
    WHERE fb.booking_status != 'CANCELLED'
    GROUP BY fb.customer_id
)
SELECT 
    c.customer_id,
    c.customer_name,
    c.phone,
    c.email,
    c.segment,
    
    -- PAYMENT HISTORY SCORE (0-40 points)
    -- Based on historical payment behavior
    LEAST(40, 
        CASE 
            WHEN cph.total_payments = 0 THEN 20  -- No history = moderate risk
            WHEN cph.overdue_count = 0 AND cph.paid_count = cph.total_payments THEN 0  -- Perfect history
            WHEN cph.overdue_count > 0 THEN (cph.overdue_count * 40.0 / cph.total_payments)
            ELSE 10
        END
    ) as payment_history_score,
    
    -- DELAY SEVERITY SCORE (0-30 points)
    -- Based on average days overdue
    LEAST(30, COALESCE(cph.avg_days_overdue, 0) * 3) as delay_severity_score,
    
    -- RECENCY SCORE (0-20 points)
    -- How recently did they have issues?
    CASE 
        WHEN cph.newly_overdue_count > 0 THEN 20  -- Currently has overdue
        WHEN cph.max_days_overdue > 0 AND cph.avg_days_overdue > 30 THEN 15
        WHEN cph.max_days_overdue > 0 AND cph.avg_days_overdue > 15 THEN 10
        WHEN cph.max_days_overdue > 0 THEN 5
        ELSE 0
    END as recency_score,
    
    -- FINANCIAL INDICATOR SCORE (0-10 points)
    -- Late fees as indicator
    LEAST(10, COALESCE(cph.total_late_fees, 0) / 10000) as financial_score,
    
    -- TOTAL RISK SCORE (0-100)
    LEAST(100,
        LEAST(40, 
            CASE 
                WHEN cph.total_payments = 0 THEN 20
                WHEN cph.overdue_count = 0 AND cph.paid_count = cph.total_payments THEN 0
                WHEN cph.overdue_count > 0 THEN (cph.overdue_count * 40.0 / cph.total_payments)
                ELSE 10
            END
        ) + LEAST(30, COALESCE(cph.avg_days_overdue, 0) * 3) +
        CASE 
            WHEN cph.newly_overdue_count > 0 THEN 20
            WHEN cph.max_days_overdue > 0 AND cph.avg_days_overdue > 30 THEN 15
            WHEN cph.max_days_overdue > 0 AND cph.avg_days_overdue > 15 THEN 10
            WHEN cph.max_days_overdue > 0 THEN 5
            ELSE 0
        END + LEAST(10, COALESCE(cph.total_late_fees, 0) / 10000)
    ) as total_risk_score,
    
    -- RISK CATEGORY
    CASE 
        WHEN LEAST(100,
            LEAST(40, 
                CASE 
                    WHEN cph.total_payments = 0 THEN 20
                    WHEN cph.overdue_count = 0 AND cph.paid_count = cph.total_payments THEN 0
                    WHEN cph.overdue_count > 0 THEN (cph.overdue_count * 40.0 / cph.total_payments)
                    ELSE 10
                END
            ) + LEAST(30, COALESCE(cph.avg_days_overdue, 0) * 3) +
            CASE 
                WHEN cph.newly_overdue_count > 0 THEN 20
                WHEN cph.max_days_overdue > 0 AND cph.avg_days_overdue > 30 THEN 15
                WHEN cph.max_days_overdue > 0 AND cph.avg_days_overdue > 15 THEN 10
                WHEN cph.max_days_overdue > 0 THEN 5
                ELSE 0
            END + LEAST(10, COALESCE(cph.total_late_fees, 0) / 10000)
        ) >= 70 THEN 'HIGH'
        WHEN LEAST(100,
            LEAST(40, 
                CASE 
                    WHEN cph.total_payments = 0 THEN 20
                    WHEN cph.overdue_count = 0 AND cph.paid_count = cph.total_payments THEN 0
                    WHEN cph.overdue_count > 0 THEN (cph.overdue_count * 40.0 / cph.total_payments)
                    ELSE 10
                END
            ) + LEAST(30, COALESCE(cph.avg_days_overdue, 0) * 3) +
            CASE 
                WHEN cph.newly_overdue_count > 0 THEN 20
                WHEN cph.max_days_overdue > 0 AND cph.avg_days_overdue > 30 THEN 15
                WHEN cph.max_days_overdue > 0 AND cph.avg_days_overdue > 15 THEN 10
                WHEN cph.max_days_overdue > 0 THEN 5
                ELSE 0
            END + LEAST(10, COALESCE(cph.total_late_fees, 0) / 10000)
        ) >= 40 THEN 'MEDIUM'
        ELSE 'LOW'
    END as risk_category,
    
    -- Payment stats
    cph.total_payments,
    cph.paid_count,
    cph.overdue_count,
    cph.avg_days_overdue,
    cph.total_late_fees,
    cbi.total_booking_value

FROM dim_customer c
LEFT JOIN customer_payment_history cph ON cph.customer_id = c.customer_id
LEFT JOIN customer_booking_info cbi ON cbi.customer_id = c.customer_id
WHERE c.is_active = 1;


-- ============================================
-- ALGORITHM 4: ANOMALY DETECTION (Z-Score)
-- Statistical anomaly detection using Z-score
-- ============================================

CREATE VIEW IF NOT EXISTS v_sales_anomaly_detection AS
WITH daily_metrics AS (
    SELECT 
        adm.date_id,
        d.full_date,
        adm.project_id,
        adm.revenue_collected,
        adm.leads_new,
        adm.bookings_count
    FROM agg_daily_metrics adm
    JOIN dim_date d ON d.date_id = adm.date_id
    WHERE adm.metric_type = 'summary'
    AND d.full_date >= date('now', '-60 days')
),
revenue_stats AS (
    SELECT 
        project_id,
        AVG(revenue_collected) as avg_revenue,
        -- SQLite doesn't have STDDEV, calculate manually
        SQRT(AVG(revenue_collected * revenue_collected) - AVG(revenue_collected) * AVG(revenue_collected)) as stddev_revenue,
        COUNT(*) as sample_count
    FROM daily_metrics
    GROUP BY project_id
),
lead_stats AS (
    SELECT 
        project_id,
        AVG(leads_new) as avg_leads,
        SQRT(AVG(leads_new * leads_new) - AVG(leads_new) * AVG(leads_new)) as stddev_leads,
        COUNT(*) as sample_count
    FROM daily_metrics
    GROUP BY project_id
),
booking_stats AS (
    SELECT 
        project_id,
        AVG(bookings_count) as avg_bookings,
        SQRT(AVG(bookings_count * bookings_count) - AVG(bookings_count) * AVG(bookings_count)) as stddev_bookings,
        COUNT(*) as sample_count
    FROM daily_metrics
    GROUP BY project_id
),
latest_day AS (
    SELECT 
        dm.*,
        d.full_date
    FROM daily_metrics dm
    JOIN dim_date d ON d.date_id = dm.date_id
    WHERE dm.date_id = (SELECT MAX(date_id) FROM daily_metrics)
)
SELECT 
    ld.project_id,
    p.project_name,
    ld.full_date as analysis_date,
    
    -- Revenue metrics
    ld.revenue_collected as today_revenue,
    rs.avg_revenue as avg_revenue_60d,
    rs.stddev_revenue,
    CASE 
        WHEN rs.stddev_revenue > 0 
        THEN ROUND((ld.revenue_collected - rs.avg_revenue) / rs.stddev_revenue, 2)
        ELSE 0
    END as revenue_z_score,
    CASE 
        WHEN rs.stddev_revenue > 0 AND ABS((ld.revenue_collected - rs.avg_revenue) / rs.stddev_revenue) > 2 
        THEN 1 
        ELSE 0 
    END as is_revenue_anomaly,
    
    -- Lead metrics
    ld.leads_new as today_leads,
    ls.avg_leads as avg_leads_60d,
    ls.stddev_leads,
    CASE 
        WHEN ls.stddev_leads > 0 
        THEN ROUND((ld.leads_new - ls.avg_leads) / ls.stddev_leads, 2)
        ELSE 0
    END as leads_z_score,
    CASE 
        WHEN ls.stddev_leads > 0 AND ABS((ld.leads_new - ls.avg_leads) / ls.stddev_leads) > 2 
        THEN 1 
        ELSE 0 
    END as is_leads_anomaly,
    
    -- Booking metrics
    ld.bookings_count as today_bookings,
    bs.avg_bookings as avg_bookings_60d,
    bs.stddev_bookings,
    CASE 
        WHEN bs.stddev_bookings > 0 
        THEN ROUND((ld.bookings_count - bs.avg_bookings) / bs.stddev_bookings, 2)
        ELSE 0
    END as bookings_z_score,
    CASE 
        WHEN bs.stddev_bookings > 0 AND ABS((ld.bookings_count - bs.avg_bookings) / bs.stddev_bookings) > 2 
        THEN 1 
        ELSE 0 
    END as is_bookings_anomaly,
    
    -- Overall anomaly flag
    CASE 
        WHEN (rs.stddev_revenue > 0 AND ABS((ld.revenue_collected - rs.avg_revenue) / rs.stddev_revenue) > 2) OR
             (ls.stddev_leads > 0 AND ABS((ld.leads_new - ls.avg_leads) / ls.stddev_leads) > 2) OR
             (bs.stddev_bookings > 0 AND ABS((ld.bookings_count - bs.avg_bookings) / bs.stddev_bookings) > 2)
        THEN 'ANOMALY'
        ELSE 'NORMAL'
    END as overall_status,
    
    -- Anomaly description
    CASE 
        WHEN rs.stddev_revenue > 0 AND (ld.revenue_collected - rs.avg_revenue) / rs.stddev_revenue > 2 
        THEN 'Revenue significantly above average'
        WHEN rs.stddev_revenue > 0 AND (ld.revenue_collected - rs.avg_revenue) / rs.stddev_revenue < -2 
        THEN 'Revenue significantly below average'
        WHEN ls.stddev_leads > 0 AND (ld.leads_new - ls.avg_leads) / ls.stddev_leads > 2 
        THEN 'Lead count significantly above average'
        WHEN ls.stddev_leads > 0 AND (ld.leads_new - ls.avg_leads) / ls.stddev_leads < -2 
        THEN 'Lead count significantly below average'
        ELSE 'Within normal range'
    END as anomaly_description

FROM latest_day ld
LEFT JOIN dim_project p ON p.project_id = ld.project_id
LEFT JOIN revenue_stats rs ON rs.project_id = ld.project_id
LEFT JOIN lead_stats ls ON ls.project_id = ld.project_id
LEFT JOIN booking_stats bs ON bs.project_id = ld.project_id;


-- ============================================
-- ALGORITHM 5: NEXT BEST ACTION (Decision Tree)
-- Rule-based decision engine
-- ============================================

CREATE VIEW IF NOT EXISTS v_next_best_action AS
WITH lead_last_activity AS (
    SELECT 
        lead_id,
        MAX(activity_timestamp) as last_activity_date,
        COUNT(CASE WHEN activity_timestamp >= date('now', '-7 days') THEN 1 END) as activities_last_7d,
        COUNT(CASE WHEN activity_type = 'CALL' AND outcome = 'NO_ANSWER' THEN 1 END) as no_answer_calls
    FROM fact_lead_activity
    GROUP BY lead_id
),
lead_followup_status AS (
    SELECT 
        l.id as lead_id,
        l.next_follow_up,
        CASE 
            WHEN l.next_follow_up IS NULL THEN 'NO_FOLLOWUP_SET'
            WHEN l.next_follow_up < date('now') THEN 'OVERDUE'
            WHEN l.next_follow_up = date('now') THEN 'TODAY'
            WHEN l.next_follow_up <= date('now', '+1 day') THEN 'TOMORROW'
            ELSE 'SCHEDULED'
        END as followup_status,
        CASE 
            WHEN l.next_follow_up < date('now') THEN julianday('now') - julianday(l.next_followup)
            ELSE 0
        END as days_overdue
    FROM leads l
)
SELECT 
    l.id as lead_id,
    l.name as lead_name,
    l.phone,
    l.email,
    l.assigned_to_id as agent_id,
    l.project_id,
    l.status,
    l.stage,
    l.priority,
    l.source,
    l.created_at as lead_created_at,
    l.last_contacted_at,
    l.next_follow_up,
    
    -- FOLLOWUP URGENCY (0-100)
    CASE 
        WHEN l.next_follow_up < date('now') AND l.priority = 'HIGH' THEN 100
        WHEN l.next_follow_up < date('now') THEN 90
        WHEN l.next_follow_up = date('now') THEN 80
        WHEN l.priority = 'HIGH' THEN 70
        WHEN l.priority = 'MEDIUM' THEN 50
        ELSE 30
    END as followup_urgency,
    
    -- DAYS SINCE LAST CONTACT
    CASE 
        WHEN l.last_contacted_at IS NULL THEN 999
        ELSE julianday('now') - julianday(l.last_contacted_at)
    END as days_since_contact,
    
    -- RECOMMENDED ACTION (Decision Tree)
    CASE 
        -- Priority 1: Overdue follow-up on HIGH priority lead
        WHEN l.next_follow_up < date('now') AND l.priority = 'HIGH' THEN 'URGENT_CALL'
        
        -- Priority 2: Follow-up due today
        WHEN l.next_follow_up = date('now') THEN 'FOLLOW_UP_TODAY'
        
        -- Priority 3: Lead gone cold (no contact in 7+ days)
        WHEN l.last_contacted_at < date('now', '-7 days') AND l.stage IN ('HOT', 'WARM') THEN 'RE_ENGAGEMENT_CALL'
        
        -- Priority 4: Qualified lead needs site visit scheduling
        WHEN l.stage = 'QUALIFIED' AND l.status = 'CONTACTED' THEN 'SCHEDULE_SITE_VISIT'
        
        -- Priority 5: Site visit completed, follow up
        WHEN l.stage = 'SITE_VISIT' AND la.last_activity_date < date('now', '-3 days') then 'NEGOTIATION_FOLLOWUP'
        
        -- Priority 6: Hot lead without recent activity
        WHEN l.stage = 'HOT' AND (la.activities_last_7d = 0 OR la.activities_last_7d IS NULL) THEN 'HOT_LEAD_NURTURE'
        
        -- Priority 7: New lead (created in last 24h, not contacted)
        WHEN julianday('now') - julianday(l.created_at) <= 1 AND l.status = 'NEW' THEN 'INITIAL_CONTACT'
        
        -- Priority 8: No answer calls - try different time
        WHEN la.no_answer_calls >= 2 THEN 'CALL_BACK_DIFFERENT_TIME'
        
        -- Priority 9: Standard follow-up for warm leads
        WHEN l.stage = 'WARM' THEN 'STANDARD_FOLLOWUP'
        
        -- Default: General nurture
        ELSE 'NURTURE_SEQUENCE'
    END as recommended_action,
    
    -- ACTION PRIORITY SCORE (for sorting)
    CASE 
        WHEN l.next_follow_up < date('now') AND l.priority = 'HIGH' THEN 1000
        WHEN l.next_follow_up < date('now') THEN 900
        WHEN l.next_follow_up = date('now') THEN 800
        WHEN l.priority = 'HIGH' THEN 700
        WHEN l.stage = 'HOT' THEN 600
        WHEN l.stage = 'SITE_VISIT' THEN 500
        WHEN l.stage = 'QUALIFIED' THEN 400
        WHEN l.priority = 'MEDIUM' THEN 300
        ELSE 200
    END +
    -- Add recency bonus
    CASE 
        WHEN julianday('now') - julianday(l.created_at) <= 7 THEN 50
        WHEN julianday('now') - julianday(l.created_at) <= 30 THEN 25
        ELSE 0
    END as action_priority_score,
    
    -- ACTION REASON
    CASE 
        WHEN l.next_follow_up < date('now') AND l.priority = 'HIGH' THEN 'Overdue follow-up on high priority lead - immediate action required'
        WHEN l.next_follow_up < date('now') THEN 'Follow-up is overdue'
        WHEN l.next_follow_up = date('now') THEN 'Follow-up scheduled for today'
        WHEN l.last_contacted_at < date('now', '-7 days') AND l.stage IN ('HOT', 'WARM') THEN 'Lead going cold - re-engage immediately'
        WHEN l.stage = 'QUALIFIED' THEN 'Qualified lead ready for site visit'
        WHEN l.stage = 'SITE_VISIT' THEN 'Follow up after site visit'
        WHEN l.stage = 'HOT' THEN 'Hot lead needs attention'
        ELSE 'Continue nurture sequence'
    END as action_reason

FROM leads l
LEFT JOIN lead_last_activity la ON la.lead_id = l.id
LEFT JOIN lead_followup_status fs ON fs.lead_id = l.id
WHERE l.status NOT IN ('LOST', 'JUNK', 'BOOKED')
AND l.assigned_to_id IS NOT NULL;


-- ============================================
-- ALGORITHM 6: CONVERSION FUNNEL ANALYSIS
-- Stage-by-stage conversion rates
-- ============================================

CREATE VIEW IF NOT EXISTS v_conversion_funnel_analysis AS
WITH funnel_counts AS (
    SELECT 
        project_id,
        -- Count leads at each stage
        COUNT(CASE WHEN 1=1 THEN 1 END) as total_leads,
        COUNT(CASE WHEN status != 'NEW' OR stage != 'PROSPECT' THEN 1 END) as contacted,
        COUNT(CASE WHEN stage IN ('QUALIFIED', 'HOT', 'WARM') THEN 1 END) as qualified,
        COUNT(CASE WHEN stage = 'SITE_VISIT' OR EXISTS (
            SELECT 1 FROM fact_site_visit fsv WHERE fsv.lead_id = leads.id AND fsv.status = 'COMPLETED'
        ) THEN 1 END) as site_visit_completed,
        COUNT(CASE WHEN stage = 'NEGOTIATION' THEN 1 END) as negotiation,
        COUNT(CASE WHEN status = 'BOOKED' OR EXISTS (
            SELECT 1 FROM fact_booking fb WHERE fb.customer_id = leads.customer_id
        ) THEN 1 END) as booked,
        COUNT(CASE WHEN status = 'LOST' THEN 1 END) as lost
    FROM leads
    GROUP BY project_id
)
SELECT 
    p.project_id,
    p.project_name,
    p.city,
    
    fc.total_leads,
    fc.contacted,
    fc.qualified,
    fc.site_visit_completed,
    fc.negotiation,
    fc.booked,
    fc.lost,
    
    -- Stage to next stage conversion rates
    ROUND(CASE WHEN fc.total_leads > 0 THEN (fc.contacted * 100.0 / fc.total_leads) ELSE 0 END, 1) as conv_total_to_contacted,
    ROUND(CASE WHEN fc.contacted > 0 THEN (fc.qualified * 100.0 / fc.contacted) ELSE 0 END, 1) as conv_contacted_to_qualified,
    ROUND(CASE WHEN fc.qualified > 0 THEN (fc.site_visit_completed * 100.0 / fc.qualified) ELSE 0 END, 1) as conv_qualified_to_sitevisit,
    ROUND(CASE WHEN fc.site_visit_completed > 0 THEN (fc.negotiation * 100.0 / fc.site_visit_completed) ELSE 0 END, 1) as conv_sitevisit_to_negotiation,
    ROUND(CASE WHEN fc.negotiation > 0 THEN (fc.booked * 100.0 / fc.negotiation) ELSE 0 END, 1) as conv_negotiation_to_booked,
    
    -- Overall conversion rate
    ROUND(CASE WHEN fc.total_leads > 0 THEN (fc.booked * 100.0 / fc.total_leads) ELSE 0 END, 1) as overall_conversion_rate,
    
    -- Drop-off analysis
    fc.total_leads - fc.contacted as dropoff_new,
    fc.contacted - fc.qualified as dropoff_contacted,
    fc.qualified - fc.site_visit_completed as dropoff_qualified,
    fc.site_visit_completed - fc.negotiation as dropoff_sitevisit,
    fc.negotiation - fc.booked as dropoff_negotiation,
    
    -- Leak analysis (% lost at each stage)
    ROUND(CASE WHEN fc.total_leads > 0 THEN (fc.lost * 100.0 / fc.total_leads) ELSE 0 END, 1) as overall_loss_rate

FROM funnel_counts fc
JOIN dim_project p ON p.project_id = fc.project_id
WHERE fc.total_leads > 0;


-- ============================================
-- ALGORITHM 7: AGENT PERFORMANCE SCORING
-- Multi-dimensional agent performance
-- ============================================

CREATE VIEW IF NOT EXISTS v_agent_performance_scoring AS
WITH agent_activity_counts AS (
    SELECT 
        agent_id,
        DATE(activity_timestamp) as activity_date,
        COUNT(CASE WHEN activity_type = 'CALL' THEN 1 END) as calls,
        COUNT(CASE WHEN activity_type = 'EMAIL' THEN 1 END) as emails,
        COUNT(CASE WHEN activity_type = 'MEETING' THEN 1 END) as meetings,
        COUNT(CASE WHEN activity_type = 'SITE_VISIT' THEN 1 END) as site_visits
    FROM fact_lead_activity
    WHERE activity_timestamp >= date('now', '-30 days')
    GROUP BY agent_id, DATE(activity_timestamp)
),
agent_lead_outcomes AS (
    SELECT 
        agent_id,
        COUNT(*) as total_leads,
        COUNT(CASE WHEN stage IN ('QUALIFIED', 'HOT', 'WARM', 'SITE_VISIT', 'NEGOTIATION') THEN 1 END) as qualified_leads,
        COUNT(CASE WHEN status = 'BOOKED' THEN 1 END) as converted_leads,
        AVG(julianday(COALESCE(last_contacted_at, created_at)) - julianday(created_at)) as avg_response_days
    FROM leads
    WHERE created_at >= date('now', '-90 days')
    GROUP BY agent_id
),
agent_booking_metrics AS (
    SELECT 
        agent_id,
        COUNT(*) as total_bookings,
        SUM(total_amount) as total_revenue,
        AVG(total_amount) as avg_deal_size,
        COUNT(CASE WHEN booking_date_id >= CAST(strftime('%Y%m%d', date('now', 'start of month')) AS INTEGER) THEN 1 END) as bookings_this_month,
        SUM(CASE WHEN booking_date_id >= CAST(strftime('%Y%m%d', date('now', 'start of month')) AS INTEGER) THEN total_amount ELSE 0 END) as revenue_this_month
    FROM fact_booking
    WHERE booking_status != 'CANCELLED'
    AND booking_timestamp >= date('now', '-90 days')
    GROUP BY agent_id
)
SELECT 
    a.agent_id,
    a.user_id,
    a.agent_name,
    a.role,
    a.team,
    a.department,
    a.target_monthly,
    
    -- ACTIVITY METRICS (last 30 days)
    COALESCE(SUM(ac.calls), 0) as calls_30d,
    COALESCE(SUM(ac.emails), 0) as emails_30d,
    COALESCE(SUM(ac.meetings), 0) as meetings_30d,
    COALESCE(SUM(ac.site_visits), 0) as site_visits_30d,
    COALESCE(SUM(ac.calls + ac.emails + ac.meetings + ac.site_visits), 0) as total_activities_30d,
    
    -- OUTCOME METRICS
    COALESCE(alo.total_leads, 0) as total_leads_90d,
    COALESCE(alo.qualified_leads, 0) as qualified_leads_90d,
    COALESCE(alo.converted_leads, 0) as converted_leads_90d,
    COALESCE(alo.avg_response_days, 0) as avg_response_days,
    
    -- BOOKING METRICS
    COALESCE(abm.total_bookings, 0) as total_bookings_90d,
    COALESCE(abm.total_revenue, 0) as total_revenue_90d,
    COALESCE(abm.avg_deal_size, 0) as avg_deal_size,
    COALESCE(abm.bookings_this_month, 0) as bookings_this_month,
    COALESCE(abm.revenue_this_month, 0) as revenue_this_month,
    
    -- EFFICIENCY METRICS
    ROUND(CASE WHEN COALESCE(alo.total_leads, 0) > 0 
        THEN (COALESCE(alo.converted_leads, 0) * 100.0 / alo.total_leads) 
        ELSE 0 END, 1) as conversion_rate,
    ROUND(CASE WHEN COALESCE(alo.total_leads, 0) > 0 
        THEN (COALESCE(abm.total_revenue, 0) / alo.total_leads) 
        ELSE 0 END, 0) as revenue_per_lead,
    
    -- ACTIVITY SCORE (0-100)
    -- Based on daily activity average
    LEAST(100, 
        CASE 
            WHEN COUNT(DISTINCT ac.activity_date) > 0
            THEN (SUM(ac.calls + ac.emails + ac.meetings + ac.site_visits) * 100.0 / (COUNT(DISTINCT ac.activity_date) * 20))
            ELSE 0
        END
    ) as activity_score,
    
    -- EFFECTIVENESS SCORE (0-100)
    -- Based on conversion and response time
    LEAST(100,
        (CASE WHEN COALESCE(alo.total_leads, 0) > 0 
            THEN (COALESCE(alo.converted_leads, 0) * 100.0 / alo.total_leads) * 2 
            ELSE 0 END) +
        (CASE WHEN COALESCE(alo.avg_response_days, 0) < 1 THEN 30
              WHEN COALESCE(alo.avg_response_days, 0) < 2 THEN 20
              WHEN COALESCE(alo.avg_response_days, 0) < 3 THEN 10
              ELSE 0 END)
    ) as effectiveness_score,
    
    -- COMPOSITE SCORE (0-100)
    -- Weighted combination
    ROUND(
        (LEAST(100, 
            CASE 
                WHEN COUNT(DISTINCT ac.activity_date) > 0
                THEN (SUM(ac.calls + ac.emails + ac.meetings + ac.site_visits) * 100.0 / (COUNT(DISTINCT ac.activity_date) * 20))
                ELSE 0
            END
        ) * 0.3) +
        (LEAST(100,
            (CASE WHEN COALESCE(alo.total_leads, 0) > 0 
                THEN (COALESCE(alo.converted_leads, 0) * 100.0 / alo.total_leads) * 2 
                ELSE 0 END) +
            (CASE WHEN COALESCE(alo.avg_response_days, 0) < 1 THEN 30
                  WHEN COALESCE(alo.avg_response_days, 0) < 2 THEN 20
                  WHEN COALESCE(alo.avg_response_days, 0) < 3 THEN 10
                  ELSE 0 END)
        ) * 0.4) +
        (CASE WHEN a.target_monthly > 0 
            THEN LEAST(100, (COALESCE(abm.revenue_this_month, 0) * 100.0 / a.target_monthly))
            ELSE 50 END * 0.3)
    , 1) as composite_score,
    
    -- TARGET ACHIEVEMENT
    ROUND(CASE WHEN a.target_monthly > 0 
        THEN (COALESCE(abm.revenue_this_month, 0) * 100.0 / a.target_monthly)
        ELSE 0 END, 1) as target_achievement_pct,
    
    -- RANKING
    RANK() OVER (ORDER BY 
        ROUND(
            (LEAST(100, 
                CASE 
                    WHEN COUNT(DISTINCT ac.activity_date) > 0
                    THEN (SUM(ac.calls + ac.emails + ac.meetings + ac.site_visits) * 100.0 / (COUNT(DISTINCT ac.activity_date) * 20))
                    ELSE 0
                END
            ) * 0.3) +
            (LEAST(100,
                (CASE WHEN COALESCE(alo.total_leads, 0) > 0 
                    THEN (COALESCE(alo.converted_leads, 0) * 100.0 / alo.total_leads) * 2 
                    ELSE 0 END) +
                (CASE WHEN COALESCE(alo.avg_response_days, 0) < 1 THEN 30
                      WHEN COALESCE(alo.avg_response_days, 0) < 2 THEN 20
                      WHEN COALESCE(alo.avg_response_days, 0) < 3 THEN 10
                      ELSE 0 END)
            ) * 0.4) +
            (CASE WHEN a.target_monthly > 0 
                THEN LEAST(100, (COALESCE(abm.revenue_this_month, 0) * 100.0 / a.target_monthly))
                ELSE 50 END * 0.3)
        , 1) DESC
    ) as performance_rank

FROM dim_agent a
LEFT JOIN agent_activity_counts ac ON ac.agent_id = a.agent_id
LEFT JOIN agent_lead_outcomes alo ON alo.agent_id = a.agent_id
LEFT JOIN agent_booking_metrics abm ON abm.agent_id = a.agent_id
WHERE a.is_active = 1
AND a.department = 'SALES'
GROUP BY a.agent_id, a.user_id, a.agent_name, a.role, a.team, a.department, a.target_monthly,
         alo.total_leads, alo.qualified_leads, alo.converted_leads, alo.avg_response_days,
         abm.total_bookings, abm.total_revenue, abm.avg_deal_size, abm.bookings_this_month, abm.revenue_this_month;


-- ============================================
-- ALGORITHM 8: COLLECTION AGING ANALYSIS
-- Payment aging buckets for collections
-- ============================================

CREATE VIEW IF NOT EXISTS v_collection_aging_analysis AS
WITH aging_buckets AS (
    SELECT 
        fp.customer_id,
        fp.project_id,
        fp.booking_id,
        fp.payment_id,
        fp.due_amount,
        fp.outstanding_amount,
        fp.due_date,
        fp.days_overdue,
        -- Age buckets
        CASE 
            WHEN fp.payment_status = 'PAID' THEN 'CURRENT'
            WHEN fp.days_overdue <= 0 THEN 'CURRENT'
            WHEN fp.days_overdue BETWEEN 1 AND 30 THEN '1-30_DAYS'
            WHEN fp.days_overdue BETWEEN 31 AND 60 THEN '31-60_DAYS'
            WHEN fp.days_overdue BETWEEN 61 AND 90 THEN '61-90_DAYS'
            WHEN fp.days_overdue BETWEEN 91 AND 120 THEN '91-120_DAYS'
            ELSE '120+_DAYS'
        END as aging_bucket
    FROM fact_payment fp
    WHERE fp.payment_status IN ('PENDING', 'PARTIAL', 'OVERDUE')
    AND fp.due_date <= date('now')
)
SELECT 
    ab.project_id,
    p.project_name,
    ab.customer_id,
    c.customer_name,
    c.phone,
    c.email,
    c.segment,
    
    -- Aging bucket counts
    COUNT(CASE WHEN ab.aging_bucket = 'CURRENT' THEN 1 END) as current_count,
    COUNT(CASE WHEN ab.aging_bucket = '1-30_DAYS' THEN 1 END) as bucket_1_30_count,
    COUNT(CASE WHEN ab.aging_bucket = '31-60_DAYS' THEN 1 END) as bucket_31_60_count,
    COUNT(CASE WHEN ab.aging_bucket = '61-90_DAYS' THEN 1 END) as bucket_61_90_count,
    COUNT(CASE WHEN ab.aging_bucket = '91-120_DAYS' THEN 1 END) as bucket_91_120_count,
    COUNT(CASE WHEN ab.aging_bucket = '120+_DAYS' THEN 1 END) as bucket_120_plus_count,
    
    -- Aging bucket amounts
    SUM(CASE WHEN ab.aging_bucket = 'CURRENT' THEN ab.outstanding_amount ELSE 0 END) as current_amount,
    SUM(CASE WHEN ab.aging_bucket = '1-30_DAYS' THEN ab.outstanding_amount ELSE 0 END) as bucket_1_30_amount,
    SUM(CASE WHEN ab.aging_bucket = '31-60_DAYS' THEN ab.outstanding_amount ELSE 0 END) as bucket_31_60_amount,
    SUM(CASE WHEN ab.aging_bucket = '61-90_DAYS' THEN ab.outstanding_amount ELSE 0 END) as bucket_61_90_amount,
    SUM(CASE WHEN ab.aging_bucket = '91-120_DAYS' THEN ab.outstanding_amount ELSE 0 END) as bucket_91_120_amount,
    SUM(CASE WHEN ab.aging_bucket = '120+_DAYS' THEN ab.outstanding_amount ELSE 0 END) as bucket_120_plus_amount,
    
    -- Total outstanding
    SUM(ab.outstanding_amount) as total_outstanding,
    COUNT(*) as total_overdue_payments,
    
    -- Risk indicator
    CASE 
        WHEN SUM(CASE WHEN ab.aging_bucket IN ('91-120_DAYS', '120+_DAYS') THEN ab.outstanding_amount ELSE 0 END) > 0 THEN 'HIGH_RISK'
        WHEN SUM(CASE WHEN ab.aging_bucket IN ('61-90_DAYS') THEN ab.outstanding_amount ELSE 0 END) > 0 THEN 'MEDIUM_RISK'
        ELSE 'LOW_RISK'
    END as collection_priority,
    
    -- Recommended action
    CASE 
        WHEN SUM(CASE WHEN ab.aging_bucket = '120+_DAYS' THEN 1 ELSE 0 END) > 0 THEN 'LEGAL_NOTICE'
        WHEN SUM(CASE WHEN ab.aging_bucket = '91-120_DAYS' THEN 1 ELSE 0 END) > 0 THEN 'ESCALATION_CALL'
        WHEN SUM(CASE WHEN ab.aging_bucket = '61-90_DAYS' THEN 1 ELSE 0 END) > 0 THEN 'URGENT_CALL'
        WHEN SUM(CASE WHEN ab.aging_bucket = '31-60_DAYS' THEN 1 ELSE 0 END) > 0 THEN 'FOLLOW_UP_CALL'
        ELSE 'SEND_REMINDER'
    END as recommended_action

FROM aging_buckets ab
JOIN dim_customer c ON c.customer_id = ab.customer_id
JOIN dim_project p ON p.project_id = ab.project_id
GROUP BY ab.project_id, p.project_name, ab.customer_id, c.customer_name, c.phone, c.email, c.segment
ORDER BY total_outstanding DESC;
