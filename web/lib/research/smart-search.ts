import type {
  ResearchOptions,
  ResearchMode,
  ResearchSource,
} from "./types";

export const SEARCH_PRICE_PER_REQUEST = 0.005;

export const RESEARCH_MODE_LIMITS:
  Record<ResearchMode, number> = {
    quick: 1,
    smart: 3,
    deep: 12,
  };

export function getResearchMode(
  options: ResearchOptions
): ResearchMode {
  const mode = options.mode;

  if (
    mode === "quick" ||
    mode === "smart" ||
    mode === "deep"
  ) {
    return mode;
  }

  return "smart";
}

export function getRequestBudget(
  options: ResearchOptions
): number {
  const mode = getResearchMode(options);
  const limit = RESEARCH_MODE_LIMITS[mode];

  if (
    typeof options.maxRequests !== "number" ||
    !Number.isFinite(options.maxRequests)
  ) {
    return limit;
  }

  return Math.min(
    limit,
    Math.max(
      1,
      Math.floor(options.maxRequests)
    )
  );
}

export function estimateSearchCost(
  requests: number
): number {
  return Number(
    (
      Math.max(0, requests) *
      SEARCH_PRICE_PER_REQUEST
    ).toFixed(4)
  );
}

export function shouldStopResearch(
  sources: ResearchSource[],
  options: ResearchOptions
): boolean {
  const mode = getResearchMode(options);

  if (mode === "deep") return false;

  if (options.stopOnExactBarcode === false) {
    return false;
  }

  const exactMatches = sources.filter(
    (source) =>
      source.matchType === "exact_barcode"
  );

  const uniqueDomains = new Set(
    exactMatches.map(
      (source) => source.domain
    )
  );

  return uniqueDomains.size >= 2;
}
