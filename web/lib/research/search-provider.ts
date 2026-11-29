import type {
  SearchProvider,
  SearchResult,
} from "./types";

interface BraveSearchResponse {
  web?: {
    results?: {
      title?: string;
      url?: string;
      description?: string;
    }[];
  };
}

export class BraveSearchProvider
  implements SearchProvider
{
  name = "Brave Search";

  async search(
    query: string,
    limit = 10
  ): Promise<SearchResult[]> {
    const apiKey = process.env.BRAVE_SEARCH_API_KEY;

    if (!apiKey) {
      throw new Error(
        "BRAVE_SEARCH_API_KEY is not configured."
      );
    }

    if (!query.trim()) {
      return [];
    }

    const params = new URLSearchParams({
      q: query.trim(),
      count: String(Math.min(20, Math.max(1, limit))),
      country: "SA",
      search_lang: "en",
      safesearch: "moderate",
    });

    const response = await fetch(
      `https://api.search.brave.com/res/v1/web/search?${params}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          "X-Subscription-Token": apiKey,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    if (response.status === 429) {
      throw new Error(
        "Search API rate limit reached."
      );
    }

    if (!response.ok) {
      throw new Error(
        `Search API failed: ${response.status}`
      );
    }

    const data =
      (await response.json()) as BraveSearchResponse;

    return (data.web?.results ?? [])
      .filter((item) => item.url && item.title)
      .map((item) => ({
        title: item.title ?? "",
        url: item.url ?? "",
        snippet: item.description ?? "",
      }));
  }
}

export function getSearchProvider(): SearchProvider {
  return new BraveSearchProvider();
}
