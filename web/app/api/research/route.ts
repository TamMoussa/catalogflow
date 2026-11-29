import {
  validateResearchRequest,
  releaseResearchRequest,
} from "../../../lib/research/api-guard";

import {
  getCachedResearch,
  saveCachedResearch,
} from "../../../lib/research/research-cache";

import { NextResponse } from "next/server";

import { researchProduct } from "../../../lib/research/product-research";

import {
  DEFAULT_RESEARCH_OPTIONS,
  type ResearchRequest,
} from "../../../lib/research/types";


export async function GET() {
  const configured = Boolean(
    process.env.BRAVE_SEARCH_API_KEY
  );

  return NextResponse.json({
    service: "CatalogFlow Research API",
    version: "0.4.0",
    status: configured
      ? "ready"
      : "configuration_required",
    provider: "Brave Search",
    configured,
  });
}

export async function POST(request: Request) {
  const guard = validateResearchRequest(request);

  if (!guard.allowed) {
    return NextResponse.json(
      { error: guard.error },
      { status: guard.status ?? 403 }
    );
  }

  try {
    if (!process.env.BRAVE_SEARCH_API_KEY) {
      return NextResponse.json(
        {
          error: "Search API key is not configured.",
          code: "API_KEY_REQUIRED",
        },
        { status: 503 }
      );
    }

    const raw = await request.text();

    if (raw.length > 100000) {
      return NextResponse.json(
        { error: "Request is too large." },
        { status: 413 }
      );
    }

    let body;

    try {
      body = JSON.parse(raw);
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request." },
        { status: 400 }
      );
    }

    const product = body?.product;

    if (
      !product ||
      typeof product.id !== "string" ||
      !product.id.trim() ||
      !Array.isArray(product.fields)
    ) {
      return NextResponse.json(
        { error: "Invalid product data." },
        { status: 400 }
      );
    }

    const stringFields = [
      "barcode",
      "name",
      "brand",
      "sku",
      "itemId",
      "category",
      "sheetId",
    ];

    for (const field of stringFields) {
      if (
        product[field] !== undefined &&
        typeof product[field] !== "string"
      ) {
        return NextResponse.json(
          { error: `Invalid ${field}.` },
          { status: 400 }
        );
      }
    }

    if (
      product.fields.length > 200 ||
      product.fields.some(
        (field: unknown) => {
          if (!field || typeof field !== "object") {
            return true;
          }

          const value = field as Record<string, unknown>;

          return (
            typeof value.id !== "string" ||
            typeof value.name !== "string" ||
            typeof value.currentValue !== "string"
          );
        }
      )
    ) {
      return NextResponse.json(
        { error: "Invalid research fields." },
        { status: 400 }
      );
    }

    const barcode = product.barcode?.trim() ?? "";
    const name = product.name?.trim() ?? "";

    if (!/^\d{8,14}$/.test(barcode) && !name) {
      return NextResponse.json(
        {
          error: "A valid barcode or product name is required.",
        },
        { status: 400 }
      );
    }

    const input = body.options ?? {};

    const options = {
      ...DEFAULT_RESEARCH_OPTIONS,
    };

    const booleanKeys = [
      "searchByBarcode",
      "searchByName",
      "fillMissingFields",
      "improveExistingFields",
      "verifyExistingFields",
    ] as const;

    for (const key of booleanKeys) {
      if (typeof input[key] === "boolean") {
        options[key] = input[key];
      }
    }

    const arrayKeys = [
      "preferredDomains",
      "excludedDomains",
      "targetFields",
    ] as const;

    for (const key of arrayKeys) {
      if (Array.isArray(input[key])) {
        options[key] = input[key]
          .filter(
            (value: unknown) =>
              typeof value === "string"
          )
          .slice(0, 100);
      }
    }

    if (
      typeof input.maxSources === "number" &&
      Number.isFinite(input.maxSources)
    ) {
      options.maxSources = Math.min(
        20,
        Math.max(1, Math.floor(input.maxSources))
      );
    }

    if (
      input.mode === "quick" ||
      input.mode === "smart" ||
      input.mode === "deep"
    ) {
      options.mode = input.mode;
    }

    if (
      typeof input.maxRequests === "number" &&
      Number.isFinite(input.maxRequests)
    ) {
      options.maxRequests = Math.min(
        12,
        Math.max(1, Math.floor(input.maxRequests))
      );
    }

    if (
      typeof input.stopOnExactBarcode === "boolean"
    ) {
      options.stopOnExactBarcode =
        input.stopOnExactBarcode;
    }

    if (typeof input.forceRefresh === "boolean") {
      options.forceRefresh = input.forceRefresh;
    }

    const researchRequest: ResearchRequest = {
      product,
      options,
    };

    if (!options.forceRefresh) {
      const cached = await getCachedResearch(
        researchRequest
      );

      if (cached) {
        return NextResponse.json(cached);
      }
    }

    const result = await researchProduct(
      researchRequest
    );

    result.cached = false;

    try {
      await saveCachedResearch(
        researchRequest,
        result
      );
    } catch (error) {
      console.warn("Research cache write failed:", error);
    }

    return NextResponse.json(
      result,
      {
        status: result.status === "error"
          ? 502
          : 200,
      }
    );

  } catch (error) {
    console.error("Research API error:", error);

    return NextResponse.json(
      {
        error: "Unable to complete product research.",
        code: "RESEARCH_FAILED",
      },
      { status: 500 }
    );
  } finally {
    releaseResearchRequest();
  }
}
