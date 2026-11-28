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
              <p className="mt-4 text-3xl font-bold">—</p>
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
          <button
            disabled
            className="mt-6 rounded-lg bg-violet-600 px-6 py-3 text-white opacity-60"
          >
            Import Product Catalog
          </button>
        </section>
      </main>
    </div>
  );
}