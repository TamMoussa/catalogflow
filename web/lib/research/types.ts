export type ResearchMode =
  | "quick"
  | "smart"
  | "deep";

export type ResearchStatus =
  | "pending"
  | "searching"
  | "completed"
  | "no_results"
  | "error";

export type SourceType =
  | "manufacturer"
  | "official_brand"
  | "retailer"
  | "distributor"
  | "product_database"
  | "other";

export type MatchType =
  | "exact_barcode"
  | "exact_product"
  | "partial_match"
  | "unverified";

export type ConfidenceLevel =
  | "high"
  | "medium"
  | "low"
  | "unverified";

export interface ResearchField {
  id: string;
  name: string;
  currentValue: string;
  language?: "en" | "ar";
  guideline?: string;
  required?: boolean;
}

export interface ResearchProduct {
  id: string;
  itemId?: string;
  sku?: string;
  barcode?: string;
  name?: string;
  brand?: string;
  category?: string;
  sheetId?: string;
  rowNumber?: number;
  fields: ResearchField[];
}

export interface ResearchSource {
  id: string;
  title: string;
  url: string;
  domain: string;
  snippet: string;
  sourceType: SourceType;
  retrievedAt: string;
  matchType: MatchType;
  verified: boolean;
}

export interface ResearchEvidence {
  sourceId: string;
  url: string;
  excerpt: string;
  extractedValue: string;
}

export interface ResearchSuggestion {
  id: string;
  fieldId: string;
  fieldName: string;
  currentValue: string;
  suggestedValue: string;
  reason: string;
  confidence: number;
  confidenceLevel: ConfidenceLevel;
  evidence: ResearchEvidence[];
  guidelineCompliant: boolean | null;
  status:
    | "pending"
    | "approved"
    | "rejected"
    | "edited";
}

export interface ResearchOptions {
  forceRefresh?: boolean;
  mode?: ResearchMode;
  maxRequests?: number;
  stopOnExactBarcode?: boolean;
  searchByBarcode: boolean;
  searchByName: boolean;
  preferredDomains: string[];
  excludedDomains: string[];
  maxSources: number;
  fillMissingFields: boolean;
  improveExistingFields: boolean;
  verifyExistingFields: boolean;
  targetFields: string[];
}

export interface ResearchRequest {
  product: ResearchProduct;
  options: ResearchOptions;
}

export interface ResearchResult {
  cached?: boolean;
  cachedAt?: string;
  requestsUsed?: number;
  estimatedSearchCost?: number;
  stoppedEarly?: boolean;
  id: string;
  productId: string;
  status: ResearchStatus;
  queries: string[];
  sources: ResearchSource[];
  suggestions: ResearchSuggestion[];
  confidence: number;
  startedAt: string;
  completedAt?: string;
  error?: string;
}

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface SearchProvider {
  name: string;

  search(
    query: string,
    limit?: number
  ): Promise<SearchResult[]>;
}

export const DEFAULT_RESEARCH_OPTIONS: ResearchOptions = {
  searchByBarcode: true,
  searchByName: true,
  preferredDomains: [],
  excludedDomains: [],
  maxSources: 10,
  fillMissingFields: true,
  improveExistingFields: true,
  verifyExistingFields: true,
  targetFields: [],
};
