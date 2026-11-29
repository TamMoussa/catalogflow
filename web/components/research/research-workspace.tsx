"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type {
  CatalogSheet,
} from "../../lib/catalog-import";

import type {
  FieldDefinition,
  MappingResult,
} from "../../lib/column-mapping";

import {
  buildResearchCatalog,
  prepareResearchProduct,
} from "../../lib/research/research-adapter";

import {
  DEFAULT_RESEARCH_OPTIONS,
  type ResearchOptions,
  type ResearchResult,
} from "../../lib/research/types";

import ProductSelector from "./product-selector";
import ResearchSettings from "./research-settings";
import ResearchUsage from "./research-usage";
import ResearchResults from "./research-results";

interface ResearchWorkspaceProps {
  sheets: CatalogSheet[];
  mappings: Record<string, MappingResult>;
  customFields: FieldDefinition[];
}

type WorkspaceTab =
  | "products"
  | "settings"
  | "results";

export default function ResearchWorkspace({
  sheets,
  mappings,
  customFields,
}: ResearchWorkspaceProps) {

  const [tab, setTab] =
    useState<WorkspaceTab>("products");

  const [selectedOnly, setSelectedOnly] =
    useState(false);

  const [selectedIds, setSelectedIds] =
    useState<string[]>([]);

  const [options, setOptions] =
    useState<ResearchOptions>({
      ...DEFAULT_RESEARCH_OPTIONS,
      mode: "smart",
      maxRequests: 3,
      stopOnExactBarcode: true,
      targetFields: [],
    });

  const [results, setResults] =
    useState<ResearchResult[]>([]);

  const [running, setRunning] =
    useState(false);

  const [stopping, setStopping] =
    useState(false);

  const [processed, setProcessed] =
    useState(0);

  const [batchTotal, setBatchTotal] =
    useState(0);

  const [currentProduct, setCurrentProduct] =
    useState("");

  const [error, setError] =
    useState("");

  const [notice, setNotice] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  const stopRef = useRef(false);
  const runningRef = useRef(false);

  useEffect(() => {
    function warnBeforeUnload(event: BeforeUnloadEvent) {
      if (!runningRef.current) return;

      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener(
      "beforeunload",
      warnBeforeUnload
    );

    return function researchProtectionCleanup() {
      stopRef.current = true;

      window.removeEventListener(
        "beforeunload",
        warnBeforeUnload
      );
    };
  }, []);


  const catalog = useMemo(
    () =>
      buildResearchCatalog(
        sheets,
        mappings,
        customFields,
        selectedOnly
      ),
    [sheets, mappings, customFields, selectedOnly]
  );

  const selectedProducts = useMemo(() => {
    const ids = new Set(selectedIds);

    return catalog.products.filter(
      (product) =>
        ids.has(product.id) &&
        product.searchable
    );
  }, [catalog.products, selectedIds]);

  const productNames = useMemo(
    () =>
      Object.fromEntries(
        catalog.products.map((product) => [
          product.id,
          product.name ||
            product.barcode ||
            product.id,
        ])
      ),
    [catalog.products]
  );

  const mode = options.mode ?? "smart";

  const modeLimit =
    mode === "quick"
      ? 1
      : mode === "deep"
      ? 12
      : 3;

  const requestLimit = Math.min(
    modeLimit,
    Math.max(
      1,
      options.maxRequests ?? modeLimit
    )
  );

  const maxRequests =
    selectedProducts.length * requestLimit;

  const estimatedCost =
    maxRequests * 0.005;

  const progress =
    batchTotal > 0
      ? Math.round(
          (processed / batchTotal) * 100
        )
      : 0;

  async function runResearch() {
    if (runningRef.current) return;

    setError("");
    setNotice("");

    if (!selectedProducts.length) {
      setError("Select at least one product.");
      setTab("products");
      return;
    }

    if (
      !options.searchByBarcode &&
      !options.searchByName
    ) {
      setError(
        "Enable at least one search method."
      );
      setTab("settings");
      return;
    }

    const queue = [...selectedProducts];

    const invalid = queue.find(
      (product) =>
        !(
          (options.searchByBarcode && product.barcode) ||
          (options.searchByName && product.name)
        )
    );

    if (invalid) {
      setError(
        "Some selected products do not have an enabled search identifier."
      );
      return;
    }

    const validFieldIds = new Set(
      catalog.columns.map((column) => column.fieldId)
    );

    const targetFields =
      options.targetFields.filter(
        (id) => validFieldIds.has(id)
      );

    const confirmed = window.confirm(
      `Research ${queue.length} products?\n\n` +
      `Maximum requests: ${maxRequests}\n` +
      `Estimated gross cost: $${estimatedCost.toFixed(3)}\n\n` +
      `Only product identity is submitted in this source-discovery version.`
    );

    if (!confirmed) return;

    runningRef.current = true;
    stopRef.current = false;

    setRunning(true);
    setStopping(false);
    setProcessed(0);
    setBatchTotal(queue.length);
    setTab("results");

    let finished = 0;
    let failures = 0;

    try {
      for (const product of queue) {
        if (stopRef.current) break;

        setCurrentProduct(
          product.name ||
          product.barcode ||
          product.id
        );

        try {
          const prepared =
            prepareResearchProduct(
              product,
              []
            );

          const response = await fetch(
            "/api/research",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                product: prepared,
                options: {
                  ...options,
                  maxRequests: requestLimit,
                  targetFields,
                },
              }),
            }
          );

          const data = await response.json();

          if (
            !data ||
            typeof data.id !== "string" ||
            data.productId !== product.id ||
            !Array.isArray(data.sources) ||
            !Array.isArray(data.queries) ||
            !Array.isArray(data.suggestions)
          ) {
            throw new Error(
              typeof data?.error === "string"
                ? data.error
                : `Research failed (${response.status}).`
            );
          }

          const result = data as ResearchResult;

          setResults((previous) => [
            result,
            ...previous,
          ]);

          if (
            !response.ok ||
            result.status === "error"
          ) {
            failures += 1;

            setError(
              result.error ||
              "Research stopped after an API error."
            );

            finished += 1;
            setProcessed(finished);
            break;
          }

          finished += 1;
          setProcessed(finished);

        } catch (requestError) {
          failures += 1;

          setError(
            requestError instanceof Error
              ? requestError.message
              : "Research request failed."
          );

          break;

        } finally {
          setRefreshKey((value) => value + 1);
        }
      }

      setNotice(
        `Processed ${finished} of ${queue.length} products.` +
        (failures
          ? ` ${failures} error(s).`
          : stopRef.current
          ? " Research stopped."
          : " Research completed.")
      );

    } finally {
      runningRef.current = false;

      setRunning(false);
      setStopping(false);
      setCurrentProduct("");
      setRefreshKey((value) => value + 1);
    }
  }

  function stopResearch() {
    stopRef.current = true;
    setStopping(true);
  }

  const control =
    "rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40";

  return (
    <div className="space-y-5">

      <section className="rounded-xl border border-slate-200 bg-white p-6 text-slate-900">

        <div className="flex flex-wrap items-start justify-between gap-4">

          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-violet-600">
              CatalogFlow Intelligence
            </p>

            <h1 className="mt-2 text-2xl font-semibold">
              Online Product Research
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Discover product sources using your imported catalog.
            </p>
          </div>

          <button
            type="button"
            disabled={
              running ||
              !selectedProducts.length
            }
            onClick={() => void runResearch()}
            className="rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-40"
          >
            {running
              ? "Research Running..."
              : `Run Research (${selectedProducts.length})`}
          </button>

        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

          {[
            ["Available Products", catalog.totalProducts],
            ["Selected Products", selectedProducts.length],
            ["Maximum Requests", maxRequests],
            ["Estimated Gross Cost", `$${estimatedCost.toFixed(3)}`],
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

        <label className="mt-5 flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={selectedOnly}
            disabled={running}
            onChange={(event) => {
              setSelectedOnly(event.target.checked);
              setSelectedIds([]);
            }}
            className="h-4 w-4 accent-violet-600"
          />
          Use selected worksheets only
        </label>

        <p className="mt-3 text-xs text-slate-500">
          Source discovery only. Content generation and
          automatic guideline validation are not enabled yet.
        </p>

      </section>

      {catalog.conflicts.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">

          <p className="font-semibold">
            Worksheets excluded due to mapping conflicts
          </p>

          {catalog.conflicts.map((conflict) => (
            <p key={conflict} className="mt-2">
              {conflict}
            </p>
          ))}

        </section>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-lg bg-slate-100 p-4 text-sm text-slate-700"
        >
          {notice}
        </div>
      )}

      {running && (
        <section className="rounded-xl border border-violet-200 bg-white p-5">

          <div className="flex items-center justify-between gap-3">

            <div>
              <p className="font-semibold">
                Research in Progress
              </p>

              <p className="mt-1 text-sm text-slate-500">
                {currentProduct}
              </p>
            </div>

            <button
              type="button"
              disabled={stopping}
              onClick={stopResearch}
              className={control}
            >
              {stopping
                ? "Stopping..."
                : "Stop After Current Product"}
            </button>

          </div>

          <div className="mt-4 flex justify-between text-sm">
            <span>
              {processed} / {batchTotal}
            </span>

            <span>{progress}%</span>
          </div>

          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-violet-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>

        </section>
      )}

      <ResearchUsage refreshKey={refreshKey} />

      <nav className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2">

        {([
          ["products", "Product Selection"],
          ["settings", "Research Settings"],
          ["results", `Results (${results.length})`],
        ] as const).map(([id, label]) => (
          <button
            type="button"
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-lg px-4 py-3 text-sm font-medium ${
              tab === id
                ? "bg-violet-600 text-white"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}

      </nav>

      {tab === "products" && (
        <ProductSelector
          products={catalog.products}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          disabled={running}
        />
      )}

      {tab === "settings" && (
        <ResearchSettings
          columns={catalog.columns}
          options={options}
          onChange={setOptions}
          selectedCount={selectedProducts.length}
          disabled={running}
        />
      )}

      {tab === "results" && (
        <ResearchResults
          results={results}
          productNames={productNames}
        />
      )}

    </div>
  );
}
