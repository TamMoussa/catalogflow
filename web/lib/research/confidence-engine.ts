import type {
  ResearchSource,
  ConfidenceLevel,
  ResearchEvidence,
} from "./types";

export function getConfidenceLevel(
  score: number
): ConfidenceLevel {
  if (score >= 85) return "high";
  if (score >= 60) return "medium";
  if (score >= 30) return "low";

  return "unverified";
}

export function calculateSourceConfidence(
  source: ResearchSource
): number {
  let score = 0;

  switch (source.matchType) {
    case "exact_barcode":
      score += 55;
      break;

    case "exact_product":
      score += 40;
      break;

    case "partial_match":
      score += 20;
      break;

    default:
      return 0;
  }

  switch (source.sourceType) {
    case "manufacturer":
    case "official_brand":
      score += 25;
      break;

    case "retailer":
      score += 15;
      break;

    case "distributor":
      score += 12;
      break;

    case "product_database":
      score += 10;
      break;

    default:
      score += 5;
  }

  if (source.verified) {
    score += 20;
  } else {
    score = Math.min(score, 59);
  }

  return Math.min(100, score);
}

export function rankSources(
  sources: ResearchSource[]
): ResearchSource[] {
  return [...sources].sort(
    (a, b) =>
      calculateSourceConfidence(b) -
      calculateSourceConfidence(a)
  );
}

export function calculateResearchConfidence(
  sources: ResearchSource[]
): number {
  if (!sources.length) return 0;

  return Math.max(
    ...sources.map(calculateSourceConfidence)
  );
}

export function calculateEvidenceConfidence(
  evidence: ResearchEvidence[],
  sources: ResearchSource[]
): number {
  const scores: number[] = [];

  for (const item of evidence) {
    const source = sources.find(
      (source) =>
        source.id === item.sourceId &&
        source.url === item.url
    );

    if (
      !source ||
      !item.extractedValue.trim() ||
      !item.excerpt.trim()
    ) {
      continue;
    }

    const text = item.excerpt
      .normalize("NFKC")
      .toLowerCase();

    const value = item.extractedValue
      .normalize("NFKC")
      .toLowerCase()
      .trim();

    if (!text.includes(value)) continue;

    scores.push(
      calculateSourceConfidence(source)
    );
  }

  if (!scores.length) return 0;

  return Math.max(...scores);
}
