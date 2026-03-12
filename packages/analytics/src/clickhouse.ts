import type { VisitorEvent } from '@liquid/shared';

export interface AnalyticsEvent extends VisitorEvent {
  countryCode?: string;
}

export interface ClickHouseConfig {
  url: string;
  database: string;
  username: string;
  password: string;
}

export class ClickHouseClient {
  private config: ClickHouseConfig;

  constructor(config: ClickHouseConfig) {
    this.config = config;
  }

  async insertEvents(events: AnalyticsEvent[]): Promise<void> {
    const rows = events.map((e) => ({
      event_id: crypto.randomUUID(),
      journey_id: e.journeyId,
      session_id: e.sessionId,
      segment_id: e.segmentId || null,
      event_type: e.eventType,
      event_data: JSON.stringify(e.eventData || {}),
      device_type: e.deviceType,
      utm_source: e.utmParams?.utm_source || null,
      utm_segment: e.utmParams?.utm_segment || null,
      utm_campaign: e.utmParams?.utm_campaign || null,
      country_code: (e as AnalyticsEvent).countryCode || 'XX',
      created_at: new Date(e.timestamp).toISOString(),
    }));

    await this.query(
      `INSERT INTO visitor_events FORMAT JSONEachRow`,
      rows.map((r) => JSON.stringify(r)).join('\n'),
    );
  }

  async query(sql: string, body?: string): Promise<unknown> {
    const url = new URL(this.config.url);
    url.searchParams.set('database', this.config.database);
    url.searchParams.set('query', sql);

    const response = await fetch(url.toString(), {
      method: body ? 'POST' : 'GET',
      headers: {
        'X-ClickHouse-User': this.config.username,
        'X-ClickHouse-Key': this.config.password,
        'Content-Type': 'text/plain',
      },
      body,
    });

    if (!response.ok) {
      throw new Error(`ClickHouse query failed: ${response.statusText}`);
    }

    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
}
