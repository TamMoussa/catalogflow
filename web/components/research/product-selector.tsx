"use client";

import { useMemo, useState } from "react";

import type {
  ResearchCatalogProduct,
} from "../../lib/research/research-adapter";

interface ProductSelectorProps {
  products: ResearchCatalogProduct[];
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  disabled?: boolean;
}

const PAGE_SIZE = 25;

export default function ProductSelector({
  products,
  selectedIds,
  onSelectionChange,
  disabled = false,
}: ProductSelectorProps) {
  const [search, setSearch] = useState("");
  const [sheet, setSheet] = useState("all");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);

  const selected = useMemo(
    () => new Set(selectedIds),
    [selectedIds]
  );

  const sheets = useMemo(() => {
    const items = new Map<string, string>();

    products.forEach((product) => {
      if (product.sheetId) {
        items.set(
          product.sheetId,
          `${product.fileName} / ${product.sheetName}`
        );
      }
    });

    return Array.from(items.entries());
  }, [products]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      if (
        sheet !== "all" &&
        product.sheetId !== sheet
      ) return false;

      if (
        filter === "selected" &&
        !selected.has(product.id)
      ) return false;

      if (
        filter === "missing" &&
        product.missingFields === 0
      ) return false;

      if (
        filter === "searchable" &&
        !product.searchable
      ) return false;

      if (
        filter === "unsearchable" &&
        product.searchable
      ) return false;

      const text = [
        product.name,
        product.barcode,
        product.itemId,
        product.sku,
        product.brand,
        product.category,
      ].join(" ").toLowerCase();

      return !query || text.includes(query);
    });
  }, [products, search, sheet, filter, selected]);

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const eligible = filtered.filter(
    (product) => product.searchable
  );

  const validIds = new Set(
    products
      .filter((product) => product.searchable)
      .map((product) => product.id)
  );

  const selectedCount = products.filter(
    (product) =>
      product.searchable &&
      selected.has(product.id)
  ).length;

  function toggleProduct(id: string) {
    const next = new Set(
      selectedIds.filter((id) => validIds.has(id))
    );

    if (next.has(id)) {
      next.delete(id);
    } else if (validIds.has(id)) {
      next.add(id);
    }

    onSelectionChange(Array.from(next));
  }

  function selectProducts(
    items: ResearchCatalogProduct[]
  ) {
    const next = new Set(
      selectedIds.filter((id) => validIds.has(id))
    );

    items.forEach((product) => {
      if (product.searchable) {
        next.add(product.id);
      }
    });

    onSelectionChange(Array.from(next));
  }

  const control =
    "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700";

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 text-slate-900">

      <div className="mb-5">
        <h2 className="text-lg font-semibold">
          Product Selection
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Select products from your imported worksheets.
        </p>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {[
          ["Total Products", products.length],
          ["Searchable", validIds.size],
          ["Selected", selectedCount],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-lg bg-slate-50 p-4"
          >
            <p className="text-xs text-slate-500">
              {label}
            </p>
            <p className="mt-1 text-2xl font-semibold">
              {value}
            </p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">

        <input
          className={`${control} min-w-48 flex-1`}
          placeholder="Search name, barcode, SKU..."
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />

        <select
          className={control}
          value={sheet}
          onChange={(event) => {
            setSheet(event.target.value);
            setPage(1);
          }}
        >
          <option value="all">All worksheets</option>

          {sheets.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>

        <select
          className={control}
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value);
            setPage(1);
          }}
        >
          <option value="all">All products</option>
          <option value="selected">Selected only</option>
          <option value="missing">Missing fields</option>
          <option value="searchable">Searchable</option>
          <option value="unsearchable">Missing identity</option>
        </select>

      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">

        <button
          type="button"
          disabled={disabled || !eligible.length}
          onClick={() => selectProducts(eligible)}
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
        >
          Select Filtered ({eligible.length})
        </button>

        <button
          type="button"
          disabled={
            disabled ||
            !visible.some((p) => p.searchable)
          }
          onClick={() => selectProducts(visible)}
          className={control}
        >
          Select This Page
        </button>

        <button
          type="button"
          disabled={disabled || !selectedCount}
          onClick={() => onSelectionChange([])}
          className={control}
        >
          Clear Selection
        </button>

      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200">

        <table className="w-full text-left text-sm">

          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="p-3">Select</th>
              <th className="p-3">Item ID</th>
              <th className="p-3">Barcode</th>
              <th className="p-3">Product Name</th>
              <th className="p-3">Worksheet</th>
              <th className="p-3">Missing</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>

          <tbody>
            {visible.map((product) => (
              <tr
                key={product.id}
                className={`border-t border-slate-100 ${
                  selected.has(product.id)
                    ? "bg-violet-50"
                    : "hover:bg-slate-50"
                }`}
              >
                <td className="p-3">
                  <input
                    type="checkbox"
                    aria-label={`Select ${product.name || product.barcode || product.id}`}
                    checked={selected.has(product.id)}
                    disabled={
                      disabled || !product.searchable
                    }
                    onChange={() =>
                      toggleProduct(product.id)
                    }
                    className="h-4 w-4 accent-violet-600"
                  />
                </td>

                <td className="p-3">
                  {product.itemId || "—"}
                </td>

                <td className="whitespace-nowrap p-3 font-mono text-xs">
                  {product.barcode || "—"}
                </td>

                <td className="min-w-52 p-3">
                  <p className="font-medium">
                    {product.name || "Unnamed product"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {product.brand || ""}
                  </p>
                </td>

                <td className="p-3 text-xs">
                  {product.fileName}
                  <p className="text-slate-500">
                    {product.sheetName}
                    {" · Row "}
                    {product.sourceRowNumber}
                  </p>
                </td>

                <td className="p-3">
                  <span className={
                    product.missingFields
                      ? "text-amber-600"
                      : "text-emerald-600"
                  }>
                    {product.missingFields}
                  </span>
                </td>

                <td className="whitespace-nowrap p-3 text-xs">
                  {product.searchable ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-700">
                      Ready
                    </span>
                  ) : (
                    <span className="rounded-full bg-red-50 px-2 py-1 text-red-700">
                      Missing identity
                    </span>
                  )}
                </td>

              </tr>
            ))}

            {!visible.length && (
              <tr>
                <td
                  colSpan={7}
                  className="p-10 text-center text-slate-500"
                >
                  No matching products.
                </td>
              </tr>
            )}
          </tbody>

        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

        <p className="text-xs text-slate-500">
          {filtered.length} matching products
          {" · "}
          {selectedCount} selected
        </p>

        <div className="flex items-center gap-2">

          <button
            type="button"
            className={control}
            disabled={currentPage <= 1}
            onClick={() =>
              setPage(currentPage - 1)
            }
          >
            Previous
          </button>

          <span className="text-xs text-slate-500">
            {currentPage} / {totalPages}
          </span>

          <button
            type="button"
            className={control}
            disabled={currentPage >= totalPages}
            onClick={() =>
              setPage(currentPage + 1)
            }
          >
            Next
          </button>

        </div>
      </div>

    </section>
  );
}
