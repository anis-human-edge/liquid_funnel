-- ClickHouse schema for Liquid analytics
-- Run against ClickHouse Cloud or local instance

CREATE DATABASE IF NOT EXISTS liquid_analytics;

CREATE TABLE IF NOT EXISTS liquid_analytics.visitor_events (
  event_id UUID,
  journey_id UUID,
  session_id String,
  segment_id Nullable(String),
  event_type Enum8(
    'page_load'=1,
    'scroll'=2,
    'viewport_dwell'=3,
    'click'=4,
    'intercept_triggered'=5,
    'intercept_engaged'=6,
    'lead_magnet_started'=7,
    'lead_magnet_completed'=8,
    'lead_captured'=9,
    'cta_clicked'=10
  ),
  event_data String,
  device_type Enum8('desktop'=1, 'tablet'=2, 'mobile'=3),
  utm_source Nullable(String),
  utm_segment Nullable(String),
  utm_campaign Nullable(String),
  country_code FixedString(2),
  created_at DateTime64(3)
) ENGINE = MergeTree()
PARTITION BY toYYYYMM(created_at)
ORDER BY (journey_id, created_at, session_id)
TTL created_at + INTERVAL 90 DAY;

-- Materialized view for real-time funnel metrics
CREATE MATERIALIZED VIEW IF NOT EXISTS liquid_analytics.journey_metrics_mv
ENGINE = SummingMergeTree()
ORDER BY (journey_id, segment_id, date)
AS SELECT
  journey_id,
  coalesce(segment_id, 'default') as segment_id,
  toDate(created_at) as date,
  countIf(event_type = 'page_load') as visitors,
  countIf(event_type = 'lead_magnet_started') as magnet_started,
  countIf(event_type = 'lead_magnet_completed') as magnet_completed,
  countIf(event_type = 'lead_captured') as leads,
  countIf(event_type = 'intercept_triggered') as intercepts_triggered,
  countIf(event_type = 'intercept_engaged') as intercepts_engaged,
  countIf(event_type = 'cta_clicked') as cta_clicks
FROM liquid_analytics.visitor_events
GROUP BY journey_id, segment_id, date;
