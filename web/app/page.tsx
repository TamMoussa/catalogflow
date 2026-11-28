"use client";

import { useState, useRef } from "react";
import {
  importCatalog,
  type CatalogImportResult,
} from "../lib/catalog-import";

export default function Home() {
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [catalog, setCatalog] =
    useState<CatalogImportResult | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleFileImport(file: File) {
    setLoading(true);
    setError("");

    try {
      const result = await importCatalog(file);
      setCatalog(result);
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
  return (
    <div className="flex min-h-screen bg-[#F5F6FA] text-slate-900">
      <aside className="w-64 shrink-0 bg-[#111827] p-6 text-white">
        <h1 className="text-2xl font-bold">
          Catalog<span className="text-violet-400">Flow</span>
        </h1>
        <p className="mt-2 text-xs text-slate-400">
          Intelligent Catalog Management
        </p>

        <nav className="mt-10 space-y-2">
          {modules.map((item, index) => (
            <div
              key={item}
              className={`rounded-lg px-4 py-3 text-sm ${
                index === 0
                  ? "bg-violet-600 text-white"
                  : "text-slate-300"
              }`}
            >
              {item}
            </div>
          ))}
        </nav>
      </aside>

      <main className="flex-1 p-10">
        <p className="text-sm text-slate-500">
          Workspace / Overview
        </p>

        <h2 className="mt-4 text-3xl font-bold">
          Catalog Overview
        </h2>

        <p className="mt-2 text-slate-500">
          Manage, validate and optimize your product catalog.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-5 xl:grid-cols-4">
          {[
            "Total Products",
            "Validated Products",
            "Issues Detected",
            "Catalog Quality",
          ].map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <p className="text-sm text-slate-500">{item}</p>
              <p className="mt-4 text-3xl font-bold">
  {item === "Total Products"
    ? catalog?.totalProducts ?? "—"
    : "—"}
</p>
            </div>
          ))}
        </div>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-10">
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
  onChange={(e) => {
    const file = e.target.files?.[0];
    if (file) void handleFileImport(file);
    e.target.value = "";
  }}
/>

<button
  onClick={() => fileInputRef.current?.click()}
  disabled={loading}
  className="mt-6 rounded-lg bg-violet-600 px-6 py-3 text-white hover:bg-violet-700 disabled:opacity-50"
>
  {loading ? "Importing..." : "Import Product Catalog"}
</button>

{error && (
  <p className="mt-4 text-sm text-red-600">
    {error}
  </p>
)}

{catalog && (
  <p className="mt-4 text-sm text-green-600">
    Successfully imported {catalog.totalProducts} products.
  </p>
)}        </section>
  {catalog && (
  <section className="mt-8 min-w-0 rounded-2xl border border-slate-200 bg-white p-6">
    <h3 className="text-xl font-semibold">
      Product Catalog
    </h3>

    <p className="mt-2 text-sm text-slate-500">
      {catalog.totalProducts} products imported
    </p>

    <div className="mt-6 max-h-[600px] overflow-auto rounded-lg border border-slate-200">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="sticky top-0 bg-slate-100">
          <tr>
            <th className="p-4">#</th>

            {catalog.headers.map((header, index) => (
              <th
                key={index}
                className="whitespace-nowrap p-4 font-semibold"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {catalog.rows.map((row, index) => (
            <tr
              key={index}
              className="border-t border-slate-200 hover:bg-violet-50"
            >
              <td className="p-4 text-slate-500">
                {index + 1}
              </td>

              {catalog.headers.map((header, colIndex) => (
                <td
                  key={colIndex}
                  className="max-w-xs truncate p-4"
                >
                  {String(
                    (row as Record<string, unknown>)[header] ?? ""
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
)}
      </main>
    </div>
  );
}