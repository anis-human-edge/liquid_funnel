// Journey types
export type JourneyStatus = 'draft' | 'published' | 'paused' | 'archived';

export type SlotType = 'S01' | 'S02' | 'S03' | 'S04' | 'S05' | 'S06' | 'S07' | 'S08' | 'S09' | 'S10' | 'S11' | 'S12';

export const SLOT_NAMES: Record<SlotType, string> = {
  S01: 'Hero Headline',
  S02: 'Hero Subheadline',
  S03: 'Hero Image',
  S04: 'Pain Point Section',
  S05: 'Solution Section',
  S06: 'Social Proof',
  S07: 'Bespoke Lead Magnet Block',
  S08: 'Objection Handler Script',
  S09: 'CTA Primary',
  S10: 'CTA Secondary',
  S11: 'Trust Elements',
  S12: 'Footer',
};

export type ContentCategory =
  | 'product_fact'
  | 'pricing'
  | 'claim'
  | 'testimonial'
  | 'objection_response'
  | 'competitor'
  | 'blocklist';

export type LeadMagnetType = 'url_audit' | 'roi_calculator' | 'strategy_snippet' | 'benchmark';

export type ToneOfVoice = 'professional' | 'conversational' | 'bold' | 'technical' | 'friendly';

export type DeviceType = 'desktop' | 'tablet' | 'mobile';

export type InterceptType = 'price_objection' | 'confusion' | 'general_hesitation' | 'micro_hesitation';

// Brand Kit
export interface BrandKit {
  primaryColor: string;
  secondaryColor: string;
  headingFont: string;
  bodyFont: string;
  logoUrl?: string;
  tone: ToneOfVoice;
  complianceRules: string[];
}

// UTM params
export interface UTMParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_segment?: string;
  utm_content?: string;
  utm_term?: string;
}

// Segment routing rules
export interface SegmentRule {
  field: keyof UTMParams;
  operator: 'equals' | 'contains' | 'starts_with';
  value: string;
}

// Slot content
export interface SlotContent {
  text?: string;
  imageUrl?: string;
  config?: Record<string, unknown>;
}

// Lead Magnet config
export interface LeadMagnetConfig {
  type: LeadMagnetType;
  promptTemplate: string;
  qualifyingQuestions: string[];
  outputFormat: 'chat' | 'email_report' | 'both';
}

// Objection config
export interface ObjectionTrigger {
  type: InterceptType;
  conditions: {
    section?: string;
    dwellTimeMs: number;
    scrollDirection?: 'reversing_up' | 'any';
    noInteractionMs?: number;
  };
  openingMessage: string;
  agentBehavior: string;
}

// Visitor events
export type VisitorEventType =
  | 'page_load'
  | 'scroll'
  | 'viewport_dwell'
  | 'click'
  | 'intercept_triggered'
  | 'intercept_engaged'
  | 'lead_magnet_started'
  | 'lead_magnet_completed'
  | 'lead_captured'
  | 'cta_clicked';

export interface VisitorEvent {
  eventType: VisitorEventType;
  journeyId: string;
  sessionId: string;
  segmentId?: string;
  deviceType: DeviceType;
  utmParams?: UTMParams;
  eventData?: Record<string, unknown>;
  timestamp: number;
}

// LLM Gateway types
export type LLMUseCase =
  | 'funnel_generation'
  | 'lead_magnet'
  | 'objection_intercept'
  | 'copilot_analytics'
  | 'guardrail'
  | 'embedding';

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMRequest {
  useCase: LLMUseCase;
  messages: LLMMessage[];
  systemPrompt: string;
  maxTokens: number;
  temperature: number;
  stream: boolean;
  metadata: {
    journeyId: string;
    customerId: string;
    visitorSessionId?: string;
  };
}

export interface LLMResponse {
  content: string;
  modelUsed: string;
  provider: string;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  latencyMs: number;
  cacheHit: boolean;
}

// API response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}
