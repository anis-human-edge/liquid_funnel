interface Env {
  VARIANTS: KVNamespace;
  SLUGS: KVNamespace;
  ENVIRONMENT: string;
  ANALYTICS_ENDPOINT?: string;
  AI_RUNTIME_URL?: string;
}

interface RoutingRule {
  segmentId: string;
  conditions: Record<string, string>;
  priority: number;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Health check
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ status: 'ok', edge: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Visitor page route: /v/:slug
    if (url.pathname.startsWith('/v/')) {
      return handleVisitorPage(request, url, env);
    }

    // Analytics beacon endpoint
    if (url.pathname === '/api/visitor/events' && request.method === 'POST') {
      return handleAnalyticsBeacon(request, env);
    }

    return new Response('Not Found', { status: 404 });
  },
};

async function handleVisitorPage(
  request: Request,
  url: URL,
  env: Env,
): Promise<Response> {
  const slug = url.pathname.replace('/v/', '').replace(/\/$/, '');

  // Step 1: Resolve slug to journey ID (<1ms)
  const journeyId = await env.SLUGS.get(`slug:${slug}`);
  if (!journeyId) {
    return new Response(notFoundPage(), {
      status: 404,
      headers: { 'Content-Type': 'text/html' },
    });
  }

  // Step 2: Read routing rules (<1ms)
  const routingRaw = await env.VARIANTS.get(`j:${journeyId}:routing`);
  const routingRules: RoutingRule[] = routingRaw ? JSON.parse(routingRaw) : [];

  // Step 3: Match UTM params against rules (<0.1ms)
  const utmParams = Object.fromEntries(url.searchParams.entries());
  const matchedSegmentId = matchSegment(utmParams, routingRules);

  // Step 4: Fetch pre-rendered HTML (<1ms)
  const variantKey = matchedSegmentId
    ? `j:${journeyId}:s:${matchedSegmentId}`
    : `j:${journeyId}:default`;
  let html = await env.VARIANTS.get(variantKey);

  if (!html) {
    // Fallback to default variant
    html = await env.VARIANTS.get(`j:${journeyId}:default`);
  }

  if (!html) {
    return new Response(notFoundPage(), {
      status: 404,
      headers: { 'Content-Type': 'text/html' },
    });
  }

  // Step 5: Inject runtime variables
  const sessionId = crypto.randomUUID();
  html = injectRuntimeVars(html, {
    sessionId,
    journeyId,
    segmentId: matchedSegmentId || 'default',
    analyticsEndpoint: env.ANALYTICS_ENDPOINT || '/api/visitor/events',
    aiRuntimeUrl: env.AI_RUNTIME_URL || '',
    timestamp: Date.now().toString(),
  });

  // Step 6: Set headers and return
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Liquid-Segment': matchedSegmentId || 'default',
      'Set-Cookie': `_lq_sid=${sessionId}; Path=/; SameSite=Lax; Max-Age=86400`,
    },
  });
}

function matchSegment(
  utmParams: Record<string, string>,
  rules: RoutingRule[],
): string | null {
  // Sort by priority (highest first)
  const sorted = [...rules].sort((a, b) => b.priority - a.priority);

  for (const rule of sorted) {
    const matches = Object.entries(rule.conditions).every(
      ([key, value]) => utmParams[key] === value,
    );
    if (matches) {
      return rule.segmentId;
    }
  }

  return null;
}

function injectRuntimeVars(
  html: string,
  vars: Record<string, string>,
): string {
  let result = html;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
  }

  // Inject tracking script
  const trackingScript = `
<script>
window.__LIQUID__ = {
  sessionId: "${vars.sessionId}",
  journeyId: "${vars.journeyId}",
  segmentId: "${vars.segmentId}",
  analyticsEndpoint: "${vars.analyticsEndpoint}",
  aiRuntimeUrl: "${vars.aiRuntimeUrl}"
};
</script>
<script async src="/tracking.js"></script>`;

  result = result.replace('</body>', `${trackingScript}\n</body>`);
  return result;
}

async function handleAnalyticsBeacon(
  request: Request,
  env: Env,
): Promise<Response> {
  // Fire-and-forget: forward events to analytics pipeline
  // In production, this would forward to Kinesis/ClickHouse
  try {
    const _events = await request.json();
    // TODO: Forward to analytics ingestion service
  } catch {
    // Silently ignore malformed beacons
  }

  return new Response(null, { status: 202 });
}

function notFoundPage(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Not Found</title></head>
<body style="font-family:system-ui;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0">
<div style="text-align:center">
<h1 style="font-size:2rem;margin:0">Page Not Found</h1>
<p style="color:#666;margin-top:0.5rem">This journey doesn't exist or has been unpublished.</p>
</div>
</body>
</html>`;
}
