import {
  reserveSearchRequest,
} from "./usage-manager";

import {
  getRequestBudget,
  estimateSearchCost,
  shouldStopResearch,
} from "./smart-search";

import {
  DEFAULT_RESEARCH_OPTIONS,
  type ResearchRequest,
  type ResearchResult,
  type ResearchProduct,
  type ResearchOptions,
  type SearchResult,
  type SearchProvider,
} from "./types";

import { getSearchProvider } from "./search-provider";

import {
  verifySources,
  matchesDomain,
} from "./source-verification";

import {
  rankSources,
  calculateResearchConfidence,
} from "./confidence-engine";

function cleanQuery(value: string): string {
  return value
    .replace(/["\r\n]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 250);
}

export function buildResearchQueries(
  product: ResearchProduct,
  options: ResearchOptions
): string[] {
  const queries = new Set<string>();

  const barcode = product.barcode?.trim() ?? "";
  const name = cleanQuery(product.name ?? "");
  const brand = cleanQuery(product.brand ?? "");

  const validBarcode = /^\d{8,14}$/.test(barcode);

  if (options.searchByBarcode && validBarcode) {
    queries.add(`"${barcode}"`);

    if (brand) {
      queries.add(`"${barcode}" ${brand}`);
    }
  }

  if (options.searchByName && name) {
    queries.add(`"${name}"`);

    if (brand && !name.toLowerCase().includes(
      brand.toLowerCase()
    )) {
      queries.add(`${brand} "${name}"`);
    }
  }

  const domains = options.preferredDomains
    .map((domain) => domain.trim().toLowerCase())
    .filter((domain) =>
      /^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)
    )
    .slice(0, 5);

  for (const domain of domains) {
    if (
      options.excludedDomains.some(
        (excluded) => matchesDomain(domain, excluded)
      )
    ) {
      continue;
    }

    if (options.searchByBarcode && validBarcode) {
      queries.add(`"${barcode}" site:${domain}`);
    }

    if (options.searchByName && name) {
      queries.add(`"${name}" site:${domain}`);
    }
  }

  return [...queries].slice(0, 12);
}

export async function researchProduct(
  request: ResearchRequest,
  provider: SearchProvider = getSearchProvider()
): Promise<ResearchResult> {
  const product = request.product;

  const options: ResearchOptions = {
    ...DEFAULT_RESEARCH_OPTIONS,
    ...request.options,
  };

  const maxSources = Math.min(
    20,
    Math.max(
      1,
      Math.floor(options.maxSources || 10)
    )
  );

  const queries = buildResearchQueries(
    product,
    options
  );

  const result: ResearchResult = {
    id: crypto.randomUUID(),
    productId: product.id,
    status: "searching",
    queries,
    sources: [],
    suggestions: [],
    confidence: 0,
    startedAt: new Date().toISOString(),
  };

  if (!queries.length) {
    return {
      ...result,
      status: "error",
      error: "A valid barcode or product name is required.",
      completedAt: new Date().toISOString(),
    };
  }

  const searchResults: SearchResult[] = [];
  const errors: string[] = [];

  let successfulQueries = 0;
  let requestsUsed = 0;
  let stoppedEarly = false;

  const requestBudget = getRequestBudget(options);
  const attemptedQueries: string[] = [];

  for (const query of queries) {
    if (requestsUsed >= requestBudget) break;

    if (!reserveSearchRequest()) {
      errors.push("Research usage limit reached.");
      break;
    }

    requestsUsed += 1;
    attemptedQueries.push(query);

    try {
      const items = await provider.search(
        query,
        maxSources
      );

      searchResults.push(...items);
      successfulQueries += 1;

      const currentSources = verifySources(
        product,
        searchResults,
        options.excludedDomains
      );

      if (
        requestsUsed < Math.min(
          requestBudget,
          queries.length
        ) &&
        shouldStopResearch(currentSources, options)
      ) {
        stoppedEarly = true;
        break;
      }

    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Search request failed.";

      errors.push(message);

      if (
        message.includes("rate limit") ||
        message.includes("not configured") ||
        message.includes("401") ||
        message.includes("403")
      ) {
        break;
      }
    }
  }

  const sources = verifySources(
    product,
    searchResults,
    options.excludedDomains
  );

  const rankedSources = rankSources(sources)
    .slice(0, maxSources);

  const status =
    successfulQueries === 0
      ? "error"
      : rankedSources.length
        ? "completed"
        : errors.length
          ? "error"
          : "no_results";

  return {
    ...result,
    status,
    queries: attemptedQueries,
    requestsUsed,
    estimatedSearchCost: estimateSearchCost(
      requestsUsed
    ),
    stoppedEarly,
    sources: rankedSources,
    confidence: calculateResearchConfidence(
      rankedSources
    ),
    completedAt: new Date().toISOString(),
    ...(errors.length
      ? { error: [...new Set(errors)].join("; ") }
      : {}),
  };
}
