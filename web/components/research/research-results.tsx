"use client";

import { useState } from "react";

import { cleanResearchText } from "../../lib/research/text-cleaner";

import type {
  ResearchResult,
} from "../../lib/research/types";

interface ResearchResultsProps {
  results: ResearchResult[];
  productNames?: Record<string, string>;
}

function confidenceColor(score: number) {
  if (score >= 80) return "text-emerald-600";
  if (score >= 60) return "text-amber-600";
  return "text-slate-500";
}

function safeUrl(value: string): string | undefined {
  try {
    const url = new URL(value);

    if (
      url.protocol === "https:" ||
      url.protocol === "http:"
    ) {
      return url.href;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

export default function ResearchResults({
  results,
  productNames = {},
}: ResearchResultsProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [expanded, setExpanded] =
    useState<string[]>([]);

  const completed = results.filter(
    (result) => result.status === "completed"
  ).length;

  const cached = results.filter(
    (result) => result.cached
  ).length;

  const totalRequests = results.reduce(
    (sum, result) =>
      sum + (result.requestsUsed ?? 0),
    0
  );

  const totalCost = results.reduce(
    (sum, result) =>
      sum + (result.estimatedSearchCost ?? 0),
    0
  );

  const filtered = results.filter((result) => {
    if (
      filter !== "all" &&
      filter !== "cached" &&
      result.status !== filter
    ) return false;

    if (filter === "cached" && !result.cached) {
      return false;
    }

    const text = [
      productNames[result.productId],
      result.productId,
      ...result.queries,
    ].join(" ").toLowerCase();

    return text.includes(
      search.trim().toLowerCase()
    );
  });

  function toggle(id: string) {
    setExpanded((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  const control =
    "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm";

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 text-slate-900">

      <h2 className="text-lg font-semibold">
        Research Results
      </h2>

      <p className="mt-1 text-sm text-slate-500">
        Inspect sources, evidence and research confidence.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

        {[
          ["Completed", completed],
          ["Cache Hits", cached],
          ["Search Requests", totalRequests],
          ["Estimated Cost", `$${totalCost.toFixed(3)}`],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-lg bg-slate-50 p-4"
          >
            <p className="text-xs text-slate-500">
              {label}
            </p>

            <p className="mt-2 text-2xl font-semibold">
              {value}
            </p>
          </div>
        ))}

      </div>

      <div className="my-5 flex flex-wrap gap-2">

        <input
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          placeholder="Search research results..."
          className={`${control} min-w-48 flex-1`}
        />

        <select
          value={filter}
          onChange={(event) =>
            setFilter(event.target.value)
          }
          className={control}
        >
          <option value="all">All Results</option>
          <option value="completed">Completed</option>
          <option value="no_results">No Results</option>
          <option value="error">Errors</option>
          <option value="cached">Cached</option>
        </select>

      </div>

      <div className="space-y-3">

        {filtered.map((result) => {
          const open = expanded.includes(result.id);

          return (
            <article
              key={result.id}
              className="overflow-hidden rounded-xl border border-slate-200"
            >

              <button
                type="button"
                onClick={() => toggle(result.id)}
                aria-expanded={open}
                className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left hover:bg-slate-50"
              >

                <div>
                  <p className="font-semibold">
                    {productNames[result.productId] ||
                      result.productId}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {result.sources.length} sources
                    {" · "}
                    {result.suggestions.length} suggestions
                    {" · "}
                    {result.status.replaceAll("_", " ")}
                  </p>
                </div>

                <div className="flex items-center gap-3">

                  {result.cached && (
                    <span className="rounded-full bg-blue-50 px-2 py-1 text-xs text-blue-700">
                      Cached
                    </span>
                  )}

                  <span className={`text-lg font-semibold ${
                    confidenceColor(result.confidence)
                  }`}>
                    {result.confidence}/100
                  </span>

                  <span className="text-slate-400">
                    {open ? "−" : "+"}
                  </span>

                </div>

              </button>

              {open && (
                <div className="space-y-5 border-t border-slate-200 p-4">

                  {result.error && (
                    <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                      {result.error}
                    </p>
                  )}

                  <div className="grid gap-3 sm:grid-cols-3">

                    {[
                      ["Requests", result.requestsUsed ?? "—"],
                      [
                        "Estimated Cost",
                        result.estimatedSearchCost === undefined
                          ? "—"
                          : `$${result.estimatedSearchCost.toFixed(3)}`,
                      ],
                      [
                        "Early Stop",
                        result.stoppedEarly ? "Yes" : "No",
                      ],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="rounded-lg bg-slate-50 p-3"
                      >
                        <p className="text-xs text-slate-500">
                          {label}
                        </p>
                        <p className="mt-1 font-semibold">
                          {value}
                        </p>
                      </div>
                    ))}

                  </div>

                  <div>
                    <h3 className="mb-3 font-semibold">
                      Research Sources
                    </h3>

                    <div className="space-y-3">

                      {result.sources.map((source) => (
                        <div
                          key={source.id}
                          className="rounded-lg border border-slate-200 p-4"
                        >

                          <p className="text-sm font-semibold">
                            {cleanResearchText(source.title)}
                          </p>

                          {safeUrl(source.url) && (
                            <a
                              href={safeUrl(source.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 block break-all text-xs text-violet-600 hover:underline"
                            >
                              {source.url}
                            </a>
                          )}

                          <p className="mt-3 text-sm text-slate-600">
                            {cleanResearchText(source.snippet)}
                          </p>

                          <div className="mt-3 flex flex-wrap gap-2">

                            <span className="rounded-full bg-slate-100 px-2 py-1 text-xs">
                              {source.sourceType.replaceAll("_", " ")}
                            </span>

                            <span className="rounded-full bg-violet-50 px-2 py-1 text-xs text-violet-700">
                              {source.matchType.replaceAll("_", " ")}
                            </span>

                            <span className={`rounded-full px-2 py-1 text-xs ${
                              source.verified
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}>
                              {source.verified
                                ? "Verified"
                                : "Page verification pending"}
                            </span>

                          </div>

                          <p className="mt-3 text-xs text-slate-400">
                            Retrieved: {source.retrievedAt}
                          </p>

                        </div>
                      ))}

                      {!result.sources.length && (
                        <p className="text-sm text-slate-500">
                          No sources available.
                        </p>
                      )}

                    </div>
                  </div>

                  <div>

                    <h3 className="mb-3 font-semibold">
                      Suggested Improvements
                    </h3>

                    {!result.suggestions.length && (
                      <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                        No content suggestions available.
                        Source discovery does not automatically
                        generate or approve product content.
                      </div>
                    )}

                    {result.suggestions.map((suggestion) => (
                      <div
                        key={suggestion.id}
                        className="mb-3 rounded-lg border border-slate-200 p-4"
                      >

                        <div className="flex justify-between gap-3">
                          <p className="font-semibold">
                            {suggestion.fieldName}
                          </p>

                          <span className={
                            confidenceColor(
                              suggestion.confidence
                            )
                          }>
                            {suggestion.confidence}/100
                          </span>
                        </div>

                        <div className="mt-3 grid gap-3 md:grid-cols-2">

                          <div className="rounded-lg bg-slate-50 p-3">
                            <p className="mb-2 text-xs font-medium text-slate-500">
                              Current Value
                            </p>

                            <p className="whitespace-pre-wrap break-words text-sm">
                              {suggestion.currentValue || "Empty"}
                            </p>
                          </div>

                          <div className="rounded-lg bg-emerald-50 p-3">
                            <p className="mb-2 text-xs font-medium text-emerald-700">
                              Suggested Value
                            </p>

                            <p className="whitespace-pre-wrap break-words text-sm">
                              {suggestion.suggestedValue}
                            </p>
                          </div>

                        </div>

                        <p className="mt-3 text-sm text-slate-600">
                          {suggestion.reason}
                        </p>

                        <p className="mt-2 text-xs text-slate-500">
                          Status: {suggestion.status}
                          {" · Guidelines: "}
                          {suggestion.guidelineCompliant === null
                            ? "Not evaluated"
                            : suggestion.guidelineCompliant
                            ? "Passed"
                            : "Needs review"}
                        </p>

                        {suggestion.evidence.map((evidence, index) => (
                          <div
                            key={`${evidence.sourceId}-${index}`}
                            className="mt-3 rounded-lg border border-slate-100 p-3"
                          >
                            <p className="text-xs text-slate-600">
                              {evidence.excerpt}
                            </p>

                            {safeUrl(evidence.url) && (
                              <a
                                href={safeUrl(evidence.url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-2 block break-all text-xs text-violet-600"
                              >
                                {evidence.url}
                              </a>
                            )}
                          </div>
                        ))}

                      </div>
                    ))}

                  </div>

                  <details>
                    <summary className="cursor-pointer text-sm font-medium">
                      Search Queries
                    </summary>

                    <div className="mt-2 space-y-1">
                      {result.queries.map((query, index) => (
                        <p
                          key={index}
                          className="break-all rounded bg-slate-50 p-2 font-mono text-xs"
                        >
                          {query}
                        </p>
                      ))}
                    </div>
                  </details>

                </div>
              )}

            </article>
          );
        })}

        {!filtered.length && (
          <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center">
            <p className="font-medium">
              No research results yet
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Select products and run research to discover sources.
            </p>
          </div>
        )}

      </div>

    </section>
  );
}
