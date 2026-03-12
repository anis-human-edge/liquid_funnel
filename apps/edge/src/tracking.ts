/**
 * Liquid Tracking Script
 * Lightweight client-side behavioural tracking and intercept engine.
 * Target: <5KB gzipped. No external dependencies.
 */

interface LiquidConfig {
  sessionId: string;
  journeyId: string;
  segmentId: string;
  analyticsEndpoint: string;
  aiRuntimeUrl: string;
}

interface TrackedSection {
  element: Element;
  name: string;
  enterTime: number | null;
  totalDwellMs: number;
  isVisible: boolean;
}

interface VisitorState {
  scrollDirection: 'down' | 'up' | 'idle';
  lastScrollY: number;
  lastInteractionTime: number;
  intentScore: number;
  interceptTriggered: boolean;
  interceptDismissed: boolean;
  pageLoadTime: number;
  events: Array<{ type: string; data: Record<string, unknown>; ts: number }>;
}

(function () {
  const config: LiquidConfig = (window as unknown as { __LIQUID__: LiquidConfig }).__LIQUID__;
  if (!config) return;

  const state: VisitorState = {
    scrollDirection: 'idle',
    lastScrollY: window.scrollY,
    lastInteractionTime: Date.now(),
    intentScore: 0,
    interceptTriggered: false,
    interceptDismissed: false,
    pageLoadTime: Date.now(),
    events: [],
  };

  const sections: TrackedSection[] = [];
  const BEACON_INTERVAL_MS = 5000;
  const TRIGGER_CHECK_INTERVAL_MS = 500;

  // --- Section Tracking (Intersection Observer) ---

  function initSectionTracking() {
    const elements = document.querySelectorAll('[data-lq-section]');
    elements.forEach((el) => {
      sections.push({
        element: el,
        name: el.getAttribute('data-lq-section') || 'unknown',
        enterTime: null,
        totalDwellMs: 0,
        isVisible: false,
      });
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const section = sections.find((s) => s.element === entry.target);
          if (!section) return;

          if (entry.isIntersecting && !section.isVisible) {
            section.isVisible = true;
            section.enterTime = Date.now();
          } else if (!entry.isIntersecting && section.isVisible) {
            section.isVisible = false;
            if (section.enterTime) {
              section.totalDwellMs += Date.now() - section.enterTime;
              section.enterTime = null;
            }
          }
        });
      },
      { threshold: [0.3] },
    );

    sections.forEach((s) => observer.observe(s.element));
  }

  // --- Scroll Direction Tracking ---

  function initScrollTracking() {
    let ticking = false;

    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const currentY = window.scrollY;
          state.scrollDirection = currentY > state.lastScrollY ? 'down' : 'up';
          state.lastScrollY = currentY;
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  // --- Interaction Tracking ---

  function initInteractionTracking() {
    const events = ['click', 'touchstart', 'keydown'];
    events.forEach((evt) => {
      document.addEventListener(evt, () => {
        state.lastInteractionTime = Date.now();
      }, { passive: true });
    });

    // Track CTA clicks
    document.addEventListener('click', (e) => {
      const target = (e.target as Element).closest('[data-lq-cta]');
      if (target) {
        trackEvent('cta_clicked', {
          cta: target.getAttribute('data-lq-cta'),
        });
        state.intentScore += 0.5;
      }
    });
  }

  // --- Intent Scoring ---

  function calculateIntentScore(): number {
    let score = state.intentScore;

    // Dwell time signals
    sections.forEach((s) => {
      const dwell = getCurrentDwell(s);
      if (dwell > 10000) score += 0.1;
      if (dwell > 20000) score += 0.1;
    });

    return Math.min(score, 1.0);
  }

  function getCurrentDwell(section: TrackedSection): number {
    let dwell = section.totalDwellMs;
    if (section.isVisible && section.enterTime) {
      dwell += Date.now() - section.enterTime;
    }
    return dwell;
  }

  // --- Intercept Trigger Engine ---

  function checkIntercepts() {
    if (state.interceptTriggered || state.interceptDismissed) return;

    const timeSinceLoad = Date.now() - state.pageLoadTime;
    if (timeSinceLoad < 20000) return; // Minimum 20s before first trigger

    const timeSinceInteraction = Date.now() - state.lastInteractionTime;

    // Price objection: pricing section dwell > 10s + scrolling up
    const pricingSection = sections.find((s) => s.name === 'pricing');
    if (pricingSection) {
      const dwell = getCurrentDwell(pricingSection);
      if (dwell > 10000 && state.scrollDirection === 'up') {
        triggerIntercept('price_objection');
        return;
      }
    }

    // Confusion: any section dwell > 15s + no interaction for 8s
    for (const section of sections) {
      const dwell = getCurrentDwell(section);
      if (dwell > 15000 && timeSinceInteraction > 8000) {
        triggerIntercept('confusion');
        return;
      }
    }

    // General hesitation: scrolled past CTA + scrolling up
    const ctaSection = sections.find((s) => s.name === 'cta');
    if (ctaSection) {
      const dwell = getCurrentDwell(ctaSection);
      if (dwell > 5000 && state.scrollDirection === 'up') {
        triggerIntercept('general_hesitation');
        return;
      }
    }
  }

  function triggerIntercept(type: string) {
    state.interceptTriggered = true;
    trackEvent('intercept_triggered', { type });

    const interceptEl = createInterceptUI(type);
    document.body.appendChild(interceptEl);
  }

  // --- Intercept UI ---

  function createInterceptUI(type: string): HTMLElement {
    const messages: Record<string, { title: string; body: string }> = {
      price_objection: {
        title: 'Wondering if it pays for itself?',
        body: 'Let me run the numbers for your team size.',
      },
      confusion: {
        title: 'Have a question?',
        body: 'I can help you find what you\'re looking for.',
      },
      general_hesitation: {
        title: 'Not sure yet?',
        body: 'See how companies like yours are getting results.',
      },
      micro_hesitation: {
        title: 'Join hundreds of teams',
        body: 'who switched this week.',
      },
    };

    const msg = messages[type] || messages.confusion;

    const container = document.createElement('div');
    container.id = 'lq-intercept';
    container.style.cssText = `
      position: fixed; bottom: 24px; right: 24px; z-index: 99999;
      max-width: 360px; background: white; border-radius: 12px;
      box-shadow: 0 8px 30px rgba(0,0,0,0.12); padding: 20px;
      font-family: system-ui, -apple-system, sans-serif;
      animation: lqSlideIn 0.3s ease-out;
    `;

    container.innerHTML = `
      <style>
        @keyframes lqSlideIn { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      </style>
      <div style="display:flex;justify-content:space-between;align-items:start">
        <div>
          <div style="font-size:15px;font-weight:600;color:#0f172a">${msg.title}</div>
          <div style="font-size:13px;color:#64748b;margin-top:4px">${msg.body}</div>
        </div>
        <button id="lq-intercept-close" style="background:none;border:none;cursor:pointer;padding:4px;color:#94a3b8;font-size:18px">&times;</button>
      </div>
      <div style="margin-top:12px">
        <button id="lq-intercept-engage" style="
          width:100%;padding:10px;border:none;border-radius:8px;
          background:#2563eb;color:white;font-size:13px;font-weight:500;
          cursor:pointer;
        ">Tell me more</button>
      </div>
    `;

    // Event handlers
    setTimeout(() => {
      const closeBtn = document.getElementById('lq-intercept-close');
      const engageBtn = document.getElementById('lq-intercept-engage');

      closeBtn?.addEventListener('click', () => {
        state.interceptDismissed = true;
        container.remove();
        trackEvent('intercept_dismissed', { type });
      });

      engageBtn?.addEventListener('click', () => {
        trackEvent('intercept_engaged', { type });
        // TODO: Open chat WebSocket connection to AI Runtime
        container.innerHTML = `
          <div style="text-align:center;padding:20px">
            <div style="font-size:14px;color:#64748b">Connecting to assistant...</div>
          </div>
        `;
      });
    }, 0);

    return container;
  }

  // --- Analytics Beacon ---

  function trackEvent(type: string, data: Record<string, unknown> = {}) {
    state.events.push({
      type,
      data: {
        ...data,
        intentScore: calculateIntentScore(),
      },
      ts: Date.now(),
    });
  }

  function flushEvents() {
    if (state.events.length === 0) return;

    const payload = state.events.map((e) => ({
      eventType: e.type,
      journeyId: config.journeyId,
      sessionId: config.sessionId,
      segmentId: config.segmentId,
      deviceType: getDeviceType(),
      eventData: e.data,
      timestamp: e.ts,
    }));

    state.events = [];

    // Use sendBeacon for non-blocking delivery
    if (navigator.sendBeacon) {
      navigator.sendBeacon(
        config.analyticsEndpoint,
        JSON.stringify(payload),
      );
    } else {
      fetch(config.analyticsEndpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    }
  }

  function getDeviceType(): string {
    const width = window.innerWidth;
    if (width < 768) return 'mobile';
    if (width < 1024) return 'tablet';
    return 'desktop';
  }

  // --- Initialization ---

  function init() {
    trackEvent('page_load', {
      referrer: document.referrer,
      url: window.location.href,
    });

    initSectionTracking();
    initScrollTracking();
    initInteractionTracking();

    // Check intercept triggers every 500ms
    setInterval(checkIntercepts, TRIGGER_CHECK_INTERVAL_MS);

    // Flush analytics events every 5 seconds
    setInterval(flushEvents, BEACON_INTERVAL_MS);

    // Flush on page unload
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushEvents();
      }
    });
  }

  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
