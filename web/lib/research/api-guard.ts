interface GuardState {
  requests: number[];
  activeRequests: number;
}

const globalGuard = globalThis as typeof globalThis & {
  catalogFlowResearchGuard?: GuardState;
};

const MAX_REQUESTS_PER_MINUTE = 20;
const MAX_CONCURRENT_REQUESTS = 2;
const WINDOW_MS = 60000;

function getState(): GuardState {
  if (!globalGuard.catalogFlowResearchGuard) {
    globalGuard.catalogFlowResearchGuard = {
      requests: [],
      activeRequests: 0,
    };
  }

  return globalGuard.catalogFlowResearchGuard;
}

export function validateResearchRequest(
  request: Request
): {
  allowed: boolean;
  status?: number;
  error?: string;
} {
  if (process.env.NODE_ENV === "production") {
    return {
      allowed: false,
      status: 503,
      error: "Production research requires authentication.",
    };
  }

  const url = new URL(request.url);

  const allowedHosts = [
    "localhost",
    "127.0.0.1",
    "[::1]",
  ];

  if (!allowedHosts.includes(url.hostname)) {
    return {
      allowed: false,
      status: 403,
      error: "Local research access only.",
    };
  }

  const origin = request.headers.get("origin");

  if (origin && origin !== url.origin) {
    return {
      allowed: false,
      status: 403,
      error: "Cross-origin research is not allowed.",
    };
  }

  if (
    request.headers.get("sec-fetch-site") ===
    "cross-site"
  ) {
    return {
      allowed: false,
      status: 403,
      error: "Cross-site request blocked.",
    };
  }

  const contentType =
    request.headers.get("content-type") ?? "";

  if (!contentType.toLowerCase().startsWith(
    "application/json"
  )) {
    return {
      allowed: false,
      status: 415,
      error: "JSON content type required.",
    };
  }

  const state = getState();
  const now = Date.now();

  state.requests = state.requests.filter(
    (time) => now - time < WINDOW_MS
  );

  if (
    state.requests.length >= MAX_REQUESTS_PER_MINUTE
  ) {
    return {
      allowed: false,
      status: 429,
      error: "Research rate limit reached.",
    };
  }

  if (
    state.activeRequests >= MAX_CONCURRENT_REQUESTS
  ) {
    return {
      allowed: false,
      status: 429,
      error: "Too many active research requests.",
    };
  }

  state.requests.push(now);
  state.activeRequests += 1;

  return { allowed: true };
}

export function releaseResearchRequest(): void {
  const state = getState();

  state.activeRequests = Math.max(
    0,
    state.activeRequests - 1
  );
}
