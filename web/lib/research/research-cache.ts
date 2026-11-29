import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  writeFile,
  rename,
  readdir,
  unlink,
} from "node:fs/promises";
import path from "node:path";

import type {
  ResearchRequest,
  ResearchResult,
} from "./types";

const CACHE_DIRECTORY = path.join(
  process.cwd(),
  ".research-cache"
);

const CACHE_DURATION =
  7 * 24 * 60 * 60 * 1000;

const MAX_CACHE_ENTRIES = 10000;

interface CacheEntry {
  key: string;
  createdAt: number;
  expiresAt: number;
  result: ResearchResult;
}

export function createResearchCacheKey(
  request: ResearchRequest
): string {
  const product = request.product;

  const payload = {
    version: "0.4.0",
    barcode: product.barcode?.trim() ?? "",
    name: product.name?.trim() ?? "",
    brand: product.brand?.trim() ?? "",
    category: product.category ?? "",
    fields: product.fields,
    options: {
      ...request.options,
      forceRefresh: false,
    },
  };

  return createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex");
}

export async function getCachedResearch(
  request: ResearchRequest
): Promise<ResearchResult | null> {
  const key = createResearchCacheKey(request);

  const file = path.join(
    CACHE_DIRECTORY,
    `${key}.json`
  );

  try {
    const raw = await readFile(file, "utf8");
    const entry = JSON.parse(raw) as CacheEntry;

    if (
      entry.key !== key ||
      entry.expiresAt <= Date.now() ||
      entry.result.status !== "completed"
    ) {
      return null;
    }

    return {
      ...entry.result,
      id: crypto.randomUUID(),
      productId: request.product.id,
      requestsUsed: 0,
      estimatedSearchCost: 0,
      cached: true,
      cachedAt: new Date(
        entry.createdAt
      ).toISOString(),
    };
  } catch {
    return null;
  }
}

export async function saveCachedResearch(
  request: ResearchRequest,
  result: ResearchResult
): Promise<void> {
  if (
    result.status !== "completed" ||
    !result.sources.length ||
    result.error
  ) {
    return;
  }

  const key = createResearchCacheKey(request);

  await mkdir(CACHE_DIRECTORY, {
    recursive: true,
    mode: 0o700,
  });

  const files = await readdir(CACHE_DIRECTORY);

  const entries = files.filter(
    (file) => /^[a-f0-9]{64}\.json$/.test(file)
  );

  if (
    entries.length >= MAX_CACHE_ENTRIES &&
    !entries.includes(`${key}.json`)
  ) {
    return;
  }

  const now = Date.now();

  const entry: CacheEntry = {
    key,
    createdAt: now,
    expiresAt: now + CACHE_DURATION,
    result,
  };

  const file = path.join(
    CACHE_DIRECTORY,
    `${key}.json`
  );

  const temporary = `${file}.${crypto.randomUUID()}.tmp`;

  try {
    await writeFile(
      temporary,
      JSON.stringify(entry),
      { encoding: "utf8", mode: 0o600 }
    );

    await rename(temporary, file);
  } finally {
    await unlink(temporary).catch(() => {});
  }
}
