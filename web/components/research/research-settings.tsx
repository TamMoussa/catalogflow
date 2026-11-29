"use client";

import { useMemo, useState } from "react";

import type {
  ResearchOptions,
  ResearchMode,
} from "../../lib/research/types";

import type {
  ResearchColumn,
} from "../../lib/research/research-adapter";

interface ResearchSettingsProps {
  columns: ResearchColumn[];
  options: ResearchOptions;
  onChange: (options: ResearchOptions) => void;
  selectedCount: number;
  disabled?: boolean;
}

const MODES = [
  {
    id: "quick",
    name: "Quick Research",
    description: "Fast product discovery",
    limit: 1,
  },
  {
    id: "smart",
    name: "Smart Research",
    description: "Balanced search and cost",
    limit: 3,
  },
  {
    id: "deep",
    name: "Deep Research",
    description: "Extended source discovery",
    limit: 12,
  },
] as const;

const SOURCES = [
  { name: "My Aster", domain: "myaster.com" },
  { name: "Nahdi Online", domain: "nahdionline.com" },
  { name: "Al-Dawaa", domain: "al-dawaa.com" },
  { name: "Sporter", domain: "sporter.com" },
  { name: "Amazon Saudi Arabia", domain: "amazon.sa" },
  { name: "Noon", domain: "noon.com" },
];

export default function ResearchSettings({
  columns,
  options,
  onChange,
  selectedCount,
  disabled = false,
}: ResearchSettingsProps) {
  const [fieldSearch, setFieldSearch] = useState("");
  const [customDomain, setCustomDomain] = useState("");
  const [excludedDomain, setExcludedDomain] = useState("");
  const [domainError, setDomainError] = useState("");

  const mode = options.mode ?? "smart";

  const modeLimit =
    MODES.find((item) => item.id === mode)?.limit ?? 3;

  const requestLimit = Math.min(
    modeLimit,
    Math.max(1, options.maxRequests ?? modeLimit)
  );

  const estimatedRequests =
    selectedCount * requestLimit;

  const estimatedCost =
    estimatedRequests * 0.005;

  const selectedFields = new Set(
    options.targetFields
  );

  const uniqueColumns = useMemo(() => {
    const items = new Map<string, ResearchColumn>();

    for (const column of columns) {
      if (!items.has(column.fieldId)) {
        items.set(column.fieldId, column);
      }
    }

    return Array.from(items.values());
  }, [columns]);

  const filteredColumns = uniqueColumns.filter(
    (column) =>
      [
        column.label,
        column.sourceColumn,
        column.group,
        column.language,
      ]
        .join(" ")
        .toLowerCase()
        .includes(fieldSearch.toLowerCase())
  );

  const groups = Array.from(
    new Set(filteredColumns.map((item) => item.group))
  );

  function update(
    values: Partial<ResearchOptions>
  ) {
    onChange({
      ...options,
      ...values,
    });
  }

  function changeMode(value: ResearchMode) {
    const limit =
      MODES.find((item) => item.id === value)?.limit ?? 3;

    update({
      mode: value,
      maxRequests: limit,
      stopOnExactBarcode: value !== "deep",
    });
  }

  function toggleField(id: string) {
    const next = new Set(options.targetFields);

    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }

    update({
      targetFields: Array.from(next),
    });
  }

  function selectFields(
    items: ResearchColumn[]
  ) {
    update({
      targetFields: Array.from(
        new Set([
          ...options.targetFields,
          ...items.map((item) => item.fieldId),
        ])
      ),
    });
  }

  function toggleDomain(domain: string) {
    const next = new Set(options.preferredDomains);

    if (next.has(domain)) {
      next.delete(domain);
    } else {
      next.add(domain);
    }

    update({
      preferredDomains: Array.from(next),
    });
  }

  function addDomain(excluded = false) {
    const input = excluded
      ? excludedDomain
      : customDomain;

    let domain = input.trim().toLowerCase();

    try {
      const url = new URL(
        domain.includes("://")
          ? domain
          : `https://${domain}`
      );

      domain = url.hostname.replace(/^www\./, "");
    } catch {
      setDomainError("Invalid domain.");
      return;
    }

    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
      setDomainError("Enter a valid website domain.");
      return;
    }

    const key = excluded
      ? "excludedDomains"
      : "preferredDomains";

    update({
      [key]: Array.from(
        new Set([...options[key], domain])
      ),
    });

    setDomainError("");

    if (excluded) {
      setExcludedDomain("");
    } else {
      setCustomDomain("");
    }
  }

  const control =
    "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700";

  const button =
    "rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40";

  const card =
    "rounded-xl border border-slate-200 bg-white p-5 text-slate-900";

  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 space-y-5 disabled:opacity-60"
    >

      <section className={card}>

        <h2 className="text-lg font-semibold">
          Research Mode
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Choose the search depth and request budget.
        </p>

        <div className="mt-4 grid gap-3 md:grid-cols-3">

          {MODES.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => changeMode(item.id)}
              className={`rounded-xl border p-4 text-left ${
                mode === item.id
                  ? "border-violet-600 bg-violet-50"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <p className="font-semibold">
                {item.name}
              </p>

              <p className="mt-2 text-2xl font-semibold text-violet-600">
                {item.limit}
              </p>

              <p className="text-xs text-slate-500">
                Maximum requests per product
              </p>

              <p className="mt-3 text-sm text-slate-600">
                {item.description}
              </p>
            </button>
          ))}

        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">

          <label className="space-y-2 text-sm">
            <span className="font-medium">
              Requests per product
            </span>

            <input
              type="number"
              min={1}
              max={modeLimit}
              value={requestLimit}
              onChange={(event) =>
                update({
                  maxRequests: Math.min(
                    modeLimit,
                    Math.max(
                      1,
                      Math.floor(Number(event.target.value) || 1)
                    )
                  ),
                })
              }
              className={`${control} w-full`}
            />
          </label>

          <label className="space-y-2 text-sm">
            <span className="font-medium">
              Maximum sources
            </span>

            <input
              type="number"
              min={1}
              max={20}
              value={options.maxSources}
              onChange={(event) =>
                update({
                  maxSources: Math.min(
                    20,
                    Math.max(
                      1,
                      Math.floor(Number(event.target.value) || 1)
                    )
                  ),
                })
              }
              className={`${control} w-full`}
            />
          </label>

        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">

          {[
            ["searchByBarcode", "Search by barcode"],
            ["searchByName", "Search by product name"],
            ["stopOnExactBarcode", "Stop on matching barcode results"],
            ["forceRefresh", "Force refresh — bypass cache"],
          ].map(([key, label]) => {
            const optionKey = key as
              | "searchByBarcode"
              | "searchByName"
              | "stopOnExactBarcode"
              | "forceRefresh";

            return (
              <label
                key={key}
                className="flex items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={
                    options[optionKey] ??
                    (optionKey === "stopOnExactBarcode")
                  }
                  onChange={(event) =>
                    update({
                      [optionKey]: event.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-violet-600"
                />

                {label}
              </label>
            );
          })}

        </div>

      </section>

      <section className={card}>

        <h2 className="text-lg font-semibold">
          Research Objectives
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Settings for the upcoming content enrichment engine.
        </p>

        <div className="mt-4 grid gap-3">

          {[
            ["fillMissingFields", "Fill missing fields"],
            ["improveExistingFields", "Improve existing content"],
            ["verifyExistingFields", "Verify existing information"],
          ].map(([key, label]) => {
            const optionKey = key as
              | "fillMissingFields"
              | "improveExistingFields"
              | "verifyExistingFields";

            return (
              <label
                key={key}
                className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm"
              >
                <input
                  type="checkbox"
                  checked={options[optionKey]}
                  onChange={(event) =>
                    update({
                      [optionKey]: event.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-violet-600"
                />

                {label}
              </label>
            );
          })}

        </div>

      </section>

      <section className={card}>

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div>
            <h2 className="text-lg font-semibold">
              Dynamic Field Selection
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Choose mapped and custom worksheet fields.
            </p>
          </div>

          <span className="rounded-full bg-violet-50 px-3 py-1 text-sm text-violet-700">
            {uniqueColumns.filter(
              (item) => selectedFields.has(item.fieldId)
            ).length} selected
          </span>

        </div>

        <input
          value={fieldSearch}
          onChange={(event) =>
            setFieldSearch(event.target.value)
          }
          placeholder="Search fields, columns, language..."
          className={`${control} mt-4 w-full`}
        />

        <div className="my-4 flex flex-wrap gap-2">

          <button
            type="button"
            className={button}
            onClick={() =>
              selectFields(filteredColumns)
            }
          >
            Select Filtered
          </button>

          <button
            type="button"
            className={button}
            onClick={() =>
              selectFields(
                uniqueColumns.filter(
                  (item) => item.language === "en"
                )
              )
            }
          >
            English Fields
          </button>

          <button
            type="button"
            className={button}
            onClick={() =>
              selectFields(
                uniqueColumns.filter(
                  (item) => item.language === "ar"
                )
              )
            }
          >
            Arabic Fields
          </button>

          <button
            type="button"
            className={button}
            onClick={() =>
              selectFields(
                uniqueColumns.filter(
                  (item) => item.custom
                )
              )
            }
          >
            Custom Fields
          </button>

          <button
            type="button"
            className={button}
            onClick={() =>
              update({ targetFields: [] })
            }
          >
            Clear All
          </button>

        </div>

        <div className="max-h-96 space-y-4 overflow-y-auto">

          {groups.map((group) => (
            <div key={group}>

              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {group}
              </h3>

              <div className="grid gap-2 md:grid-cols-2">

                {filteredColumns
                  .filter((item) => item.group === group)
                  .map((column) => (
                    <label
                      key={column.fieldId}
                      className={`flex items-start gap-3 rounded-lg border p-3 ${
                        selectedFields.has(column.fieldId)
                          ? "border-violet-300 bg-violet-50"
                          : "border-slate-200"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedFields.has(
                          column.fieldId
                        )}
                        onChange={() =>
                          toggleField(column.fieldId)
                        }
                        className="mt-1 h-4 w-4 accent-violet-600"
                      />

                      <div className="min-w-0">

                        <p className="text-sm font-medium">
                          {column.label}
                        </p>

                        <p className="break-all text-xs text-slate-500">
                          {column.sourceColumn}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {column.language.toUpperCase()}
                          {" · "}
                          {column.dataType}
                          {column.custom ? " · Custom" : ""}
                          {!column.mapped ? " · Unmapped" : ""}
                        </p>

                      </div>

                    </label>
                  ))}

              </div>
            </div>
          ))}

          {!filteredColumns.length && (
            <p className="py-6 text-center text-sm text-slate-500">
              No matching fields.
            </p>
          )}

        </div>

      </section>

      <section className={card}>

        <h2 className="text-lg font-semibold">
          Source Manager
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Prioritize websites or exclude unwanted domains.
        </p>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">

          {SOURCES.map((source) => (
            <label
              key={source.domain}
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-3"
            >
              <input
                type="checkbox"
                checked={options.preferredDomains.includes(
                  source.domain
                )}
                onChange={() =>
                  toggleDomain(source.domain)
                }
                className="h-4 w-4 accent-violet-600"
              />

              <div>
                <p className="text-sm font-medium">
                  {source.name}
                </p>

                <p className="text-xs text-slate-500">
                  {source.domain}
                </p>
              </div>
            </label>
          ))}

        </div>

        <div className="mt-5 space-y-3">

          <div className="flex gap-2">
            <input
              value={customDomain}
              onChange={(event) =>
                setCustomDomain(event.target.value)
              }
              placeholder="Add official brand website..."
              className={`${control} min-w-0 flex-1`}
            />

            <button
              type="button"
              className={button}
              onClick={() => addDomain()}
            >
              Add Source
            </button>
          </div>

          <div className="flex flex-wrap gap-2">

            {options.preferredDomains.map((domain) => (
              <button
                type="button"
                key={domain}
                onClick={() => toggleDomain(domain)}
                className="rounded-full bg-violet-50 px-3 py-1 text-xs text-violet-700"
              >
                {domain} ×
              </button>
            ))}

          </div>

          <div className="flex gap-2">

            <input
              value={excludedDomain}
              onChange={(event) =>
                setExcludedDomain(event.target.value)
              }
              placeholder="Exclude website..."
              className={`${control} min-w-0 flex-1`}
            />

            <button
              type="button"
              className={button}
              onClick={() => addDomain(true)}
            >
              Exclude
            </button>

          </div>

          <div className="flex flex-wrap gap-2">

            {options.excludedDomains.map((domain) => (
              <button
                type="button"
                key={domain}
                onClick={() =>
                  update({
                    excludedDomains:
                      options.excludedDomains.filter(
                        (item) => item !== domain
                      ),
                  })
                }
                className="rounded-full bg-red-50 px-3 py-1 text-xs text-red-700"
              >
                {domain} ×
              </button>
            ))}

          </div>

          {domainError && (
            <p className="text-sm text-red-600">
              {domainError}
            </p>
          )}

        </div>

      </section>

      <section className={card}>

        <h2 className="text-lg font-semibold">
          Estimated Search Budget
        </h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">

          {[
            ["Selected Products", selectedCount],
            ["Maximum Requests", estimatedRequests],
            ["Estimated Gross Cost", `$${estimatedCost.toFixed(3)}`],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-lg bg-slate-50 p-4"
            >
              <p className="text-xs text-slate-500">
                {label}
              </p>

              <p className="mt-2 text-xl font-semibold">
                {value}
              </p>
            </div>
          ))}

        </div>

        <p className="mt-3 text-xs text-slate-500">
          Maximum estimated search cost before free credits.
          Cache hits and early stopping may reduce actual usage.
          AI processing is not included.
        </p>

      </section>

    </fieldset>
  );
}
