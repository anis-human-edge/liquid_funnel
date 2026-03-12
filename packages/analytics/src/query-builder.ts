export class QueryBuilder {
  private conditions: string[] = [];
  private groupByFields: string[] = [];
  private orderByFields: string[] = [];
  private limitValue: number | null = null;

  constructor(private table: string = 'visitor_events') {}

  where(condition: string): this {
    this.conditions.push(condition);
    return this;
  }

  journeyId(id: string): this {
    return this.where(`journey_id = '${id}'`);
  }

  dateRange(start: Date, end: Date): this {
    return this.where(
      `created_at >= '${start.toISOString()}' AND created_at <= '${end.toISOString()}'`,
    );
  }

  eventType(type: string): this {
    return this.where(`event_type = '${type}'`);
  }

  groupBy(...fields: string[]): this {
    this.groupByFields.push(...fields);
    return this;
  }

  orderBy(field: string, direction: 'ASC' | 'DESC' = 'DESC'): this {
    this.orderByFields.push(`${field} ${direction}`);
    return this;
  }

  limit(n: number): this {
    this.limitValue = n;
    return this;
  }

  countByEventType(): string {
    return this.buildSelect(
      'event_type, count() as count',
      'event_type',
      'count DESC',
    );
  }

  conversionFunnel(): string {
    return `
      SELECT
        countIf(event_type = 'page_load') as visitors,
        countIf(event_type = 'lead_magnet_started') as magnet_started,
        countIf(event_type = 'lead_magnet_completed') as magnet_completed,
        countIf(event_type = 'lead_captured') as leads,
        countIf(event_type = 'lead_captured') / countIf(event_type = 'page_load') as conversion_rate
      FROM ${this.table}
      ${this.buildWhere()}
    `;
  }

  segmentComparison(): string {
    return `
      SELECT
        segment_id,
        count() as total_events,
        countIf(event_type = 'page_load') as visitors,
        countIf(event_type = 'lead_captured') as leads,
        countIf(event_type = 'lead_captured') / countIf(event_type = 'page_load') as conversion_rate
      FROM ${this.table}
      ${this.buildWhere()}
      GROUP BY segment_id
      ORDER BY conversion_rate DESC
    `;
  }

  private buildSelect(
    selectClause: string,
    groupBy?: string,
    orderBy?: string,
  ): string {
    let sql = `SELECT ${selectClause} FROM ${this.table}`;
    sql += this.buildWhere();
    if (groupBy) sql += ` GROUP BY ${groupBy}`;
    if (orderBy) sql += ` ORDER BY ${orderBy}`;
    if (this.limitValue) sql += ` LIMIT ${this.limitValue}`;
    return sql;
  }

  private buildWhere(): string {
    if (this.conditions.length === 0) return '';
    return ` WHERE ${this.conditions.join(' AND ')}`;
  }
}
