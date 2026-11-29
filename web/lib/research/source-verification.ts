import type {
  ResearchProduct,
  ResearchSource,
  SearchResult,
  SourceType,
  MatchType,
} from "./types";

const RETAILER_DOMAINS = [
  "myaster.com",
  "nahdionline.com",
  "al-dawaa.com",
  "sporter.com",
  "amazon.sa",
  "noon.com",
];

const DATABASE_DOMAINS = [
  "openfoodfacts.org",
  "barcodeindex.com",
  "upcitemdb.com",
];

function normalize(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function getDomain(url: string): string {
  try {
    const parsed = new URL(url);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      return "";
    }

    return parsed.hostname
      .toLowerCase()
      .replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function matchesDomain(
  domain: string,
  target: string
): boolean {
  const clean = target
    .toLowerCase()
    .trim()
    .replace(/^www\./, "");

  return Boolean(clean) && (
    domain === clean ||
    domain.endsWith(`.${clean}`)
  );
}

export function classifySource(
  domain: string
): SourceType {
  if (
    RETAILER_DOMAINS.some(
      (item) => matchesDomain(domain, item)
    )
  ) {
    return "retailer";
  }

  if (
    DATABASE_DOMAINS.some(
      (item) => matchesDomain(domain, item)
    )
  ) {
    return "product_database";
  }

  return "other";
}

export function detectProductMatch(
  product: ResearchProduct,
  result: SearchResult
): MatchType {
  const rawText = `${result.title} ${result.snippet}`;
  const text = normalize(rawText);

  const barcode = product.barcode?.trim() ?? "";

  if (/^\d{8,14}$/.test(barcode)) {
    const pattern = new RegExp(
      `(^|[^0-9])${barcode}([^0-9]|$)`
    );

    if (pattern.test(rawText)) {
      return "exact_barcode";
    }
  }

  const name = normalize(product.name ?? "");
  const brand = normalize(product.brand ?? "");

  const brandMatches =
    !brand || text.includes(brand);

  if (
    name.length >= 8 &&
    text.includes(name) &&
    brandMatches
  ) {
    return "exact_product";
  }

  const words = [...new Set(
    name.split(" ").filter(
      (word) => word.length >= 3
    )
  )];

  if (words.length >= 2) {
    const matched = words.filter(
      (word) => text.split(" ").includes(word)
    );

    const ratio = matched.length / words.length;

    if (ratio >= 0.6 && brandMatches) {
      return "partial_match";
    }
  }

  return "unverified";
}

export function verifySources(
  product: ResearchProduct,
  results: SearchResult[],
  excludedDomains: string[] = []
): ResearchSource[] {
  const seen = new Set<string>();
  const sources: ResearchSource[] = [];

  for (const result of results) {
    const domain = getDomain(result.url);

    if (!domain) continue;

    if (
      excludedDomains.some(
        (item) => matchesDomain(domain, item)
      )
    ) {
      continue;
    }

    const url = new URL(result.url);
    url.hash = "";

    const key = url.toString();

    if (seen.has(key)) continue;

    seen.add(key);

    sources.push({
      id: crypto.randomUUID(),
      title: result.title,
      url: key,
      domain,
      snippet: result.snippet,
      sourceType: classifySource(domain),
      retrievedAt: new Date().toISOString(),
      matchType: detectProductMatch(
        product,
        result
      ),
      verified: false,
    });
  }

  return sources;
}
