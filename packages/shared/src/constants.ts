export const SLOT_TYPES = ['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S08', 'S09', 'S10', 'S11', 'S12'] as const;

export const MAX_VARIANTS_PER_FUNNEL = 20;
export const MAX_HEADLINE_WORDS = 15;
export const MAX_SUBHEADLINE_WORDS = 30;
export const MAX_VISITOR_MESSAGES_PER_SESSION = 20;
export const MAX_CONCURRENT_AI_SESSIONS_PER_JOURNEY = 5;

export const INTERCEPT_RATE_LIMIT = {
  maxPerSession: 1,
  minPageDwellMs: 20_000,
};

export const TRIGGER_THRESHOLDS = {
  pricingDwellMs: 10_000,
  confusionDwellMs: 15_000,
  noInteractionMs: 8_000,
  ctaPassDwellMs: 5_000,
  cursorHoverCtaMs: 2_000,
};

export const PERFORMANCE_TARGETS = {
  edgeTtfbMs: 50,
  firstContentfulPaintMs: 1_000,
  largestContentfulPaintMs: 1_500,
  leadMagnetFirstResponseMs: 3_000,
  chatResponseMs: 2_000,
  copilotQueryMs: 5_000,
  funnelGenerationMs: 60_000,
};

export const GOOGLE_FONTS_SUBSET = [
  'Inter',
  'Roboto',
  'Open Sans',
  'Lato',
  'Montserrat',
  'Poppins',
  'Raleway',
  'Nunito',
  'Playfair Display',
  'Merriweather',
  'Source Sans Pro',
  'DM Sans',
  'Space Grotesk',
  'Plus Jakarta Sans',
  'Outfit',
] as const;
