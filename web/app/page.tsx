
"use client";

import { useState, useRef, useMemo } from "react";
import {
  importCatalog,
  type CatalogImportResult,
} from "../lib/catalog-import";

const modules = [
  "Dashboard",
  "Product Catalog",
  "Catalog Audit",
  "Content Optimization",
  "Category Mapping",
  "Competitor Analysis",
  "Reports",
  "Settings",
];

function getCell(
  row: unknown,
  header: string,
  index: number
): string {
  if (Array.isArray(row)) {
    return String(row[index] ?? "");
  }

  if (row && typeof row === "object") {
    const record = row as Record<string, unknown>;
    return String(record[header] ?? "");
  }

  return "";
}

export default function Home() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const catalogRef = useRef<HTMLElement>(null);

  const [catalog, setCatalog] =
    useState<CatalogImportResult | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [fileName, setFileName] = useState("");
  const [activeModule, setActiveModule] =
    useState("Dashboard");

  async function handleFileImport(file: File) {
    setLoading(true);
    setError("");

    try {
      const result = await importCatalog(file);

      setCatalog(result);
      setFileName(file.name);
      setSearch("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to import catalog."
      );
    } finally {
      setLoading(false);
    }
  }

  const filteredRows = useMemo(() => {
    if (!catalog) return [];

    const query = search.trim().toLowerCase();

    if (!query) return catalog.rows;

    return catalog.rows.filter((row) =>
      catalog.headers.some((header, index) =>
        getCell(row, header, index)
          .toLowerCase()
          .includes(query)
      )
    );
  }, [catalog, search]);

  const stats = [
    {
      label: "Total Products",
      value: catalog?.totalProducts ?? "—",
    },
    {
      label: "Validated Products",
      value: "—",
    },
    {
      label: "Issues Detected",
      value: "—",
    },
    {
      label: "Catalog Quality",
      value: "—",
    },
  ];

  function handleNavigation(item: string) {
    setActiveModule(item);

    if (item === "Dashboard") {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }

    if (item === "Product Catalog") {
      if (catalogRef.current) {
        catalogRef.current.scrollIntoView({
          behavior: "smooth",
        });
      } else {
        fileInputRef.current?.click();
      }
    }
  }

  return (
    <div className="flex min-h-screen bg-[#F5F6FA] text-slate-900">

      {/* SIDEBAR */}

      <aside className="sticky top-0 h-screen w-64 shrink-0 bg-[#111827] px-6 py-7 text-white">

        <h1 className="text-2xl font-bold">
          Catalog
          <span className="text-violet-400">
            Flow
          </span>
        </h1>

        <p className="mt-2 text-xs text-slate-400">
          Intelligent Catalog Management
        </p>

        <nav className="mt-10 space-y-2">
          {modules.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => handleNavigation(item)}
              className={`w-full rounded-lg px-4 py-3 text-left text-sm transition-colors ${
                activeModule === item
                  ? "bg-violet-600 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-6 left-6">
          <p className="text-xs text-slate-500">
            CatalogFlow · v0.1.0
          </p>
        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="min-w-0 flex-1 p-8 lg:p-10">

        <p className="text-sm text-slate-500">
          Workspace / {activeModule}
        </p>

        <h2 className="mt-4 text-3xl font-bold">
          Catalog Overview
        </h2>

        <p className="mt-2 text-slate-500">
          Manage, validate and optimize your product catalog.
        </p>

        {/* UPCOMING MODULES */}

        {activeModule !== "Dashboard" &&
          activeModule !== "Product Catalog" && (
            <div className="mt-6 rounded-xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-700">
              {activeModule} is under development.
            </div>
          )}

        {/* DASHBOARD STATISTICS */}

        <div className="mt-8 grid grid-cols-2 gap-5 xl:grid-cols-4">

          {stats.map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <p className="text-sm text-slate-500">
                {item.label}
              </p>

              <p className="mt-4 text-3xl font-bold">
                {item.value}
              </p>
            </div>
          ))}

        </div>

        {/* IMPORT SECTION */}

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 lg:p-10">

          <h3 className="text-xl font-semibold">
            Start your catalog audit
          </h3>

          <p className="mt-3 text-slate-500">
            Import your product data to identify issues,
            standardize content and improve catalog quality.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.csv"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];

              if (file) {
                void handleFileImport(file);
              }

              event.target.value = "";
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            className="mt-6 rounded-lg bg-violet-600 px-6 py-3 font-medium text-white transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Importing..."
              : "Import Product Catalog"}
          </button>

          <p className="mt-3 text-xs text-slate-400">
            Supported formats: XLSX and CSV
          </p>

          {error && (
            <p
              role="alert"
              className="mt-4 text-sm text-red-600"
            >
              {error}
            </p>
          )}

          {catalog && (
            <div className="mt-4">
              <p
                role="status"
                className="text-sm text-green-600"
              >
                Successfully imported{" "}
                {catalog.totalProducts} products.
              </p>

              <p className="mt-2 text-xs text-slate-400">
                File: {fileName}
              </p>
            </div>
          )}

        </section>

        {/* PRODUCT CATALOG */}

        {catalog && (
          <section
            ref={catalogRef}
            className="mt-8 scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-6"
          >

            <div className="flex flex-wrap items-center justify-between gap-3">

              <div>
                <h3 className="text-xl font-semibold">
                  Product Catalog
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  View and search your imported products.
                </p>
              </div>

              <span className="rounded-full bg-violet-50 px-4 py-2 text-xs font-medium text-violet-700">
                {catalog.totalProducts} Products
              </span>

            </div>

            {/* SEARCH */}

            <div className="mt-6 flex gap-3">

              <input
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search by product name, barcode or Item ID..."
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition-colors focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />

              <button
                type="button"
                onClick={() => setSearch("")}
                className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Clear
              </button>

            </div>

            {/* SEARCH RESULTS COUNT */}

            <p className="mt-3 text-sm text-slate-500">
              Showing {filteredRows.length} of{" "}
              {catalog.totalProducts} products
            </p>

            {/* PRODUCT TABLE */}

            <div className="mt-6 max-h-[600px] overflow-auto rounded-xl border border-slate-200">

              <table className="w-full border-collapse text-left text-sm">

                <thead className="sticky top-0 z-10 bg-slate-100">

                  <tr>
                    <th className="whitespace-nowrap border-b border-slate-200 px-4 py-4 font-semibold">
                      #
                    </th>

                    {catalog.headers.map((header, index) => (
                      <th
                        key={`${header}-${index}`}
                        className="whitespace-nowrap border-b border-slate-200 px-4 py-4 font-semibold"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>

                </thead>

                <tbody>

                  {filteredRows.map((row, rowIndex) => (
                    <tr
                      key={rowIndex}
                      className="border-b border-slate-100 transition-colors hover:bg-violet-50/40"
                    >

                      <td className="px-4 py-4 text-slate-400">
                        {rowIndex + 1}
                      </td>

                      {catalog.headers.map(
                        (header, columnIndex) => {
                          const value = getCell(
                            row,
                            header,
                            columnIndex
                          );

                          return (
                            <td
                              key={columnIndex}
                              className="max-w-[450px] min-w-[120px] px-4 py-4 text-slate-700"
                            >
                              <div
                                dir="auto"
                                title={value}
                                className="truncate"
                              >
                                {value || "—"}
                              </div>
                            </td>
                          );
                        }
                      )}

                    </tr>
                  ))}

                  {filteredRows.length === 0 && (
                    <tr>
                      <td
                        colSpan={catalog.headers.length + 1}
                        className="px-6 py-12 text-center text-slate-500"
                      >
                        No products found matching your search.
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>

          </section>
        )}

        {/* FOOTER */}

        <footer className="mt-10 pb-4 text-center text-xs text-slate-400">
          CatalogFlow — Intelligent Catalog Management
        </footer>

      </main>

    </div>
  );
}
