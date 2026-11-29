"use client";

import { useEffect, useState } from "react";

interface ResearchUsageData {
  dailyLimit: number;
  monthlyLimit: number;
  dailyRequests: number;
  monthlyRequests: number;
  dailyRemaining: number;
  monthlyRemaining: number;
  estimatedMonthlyCost: number;
  canSearch: boolean;
  persistent: boolean;
  timezone?: string;
}

interface ResearchUsageProps {
  refreshKey?: number;
}

export default function ResearchUsage({
  refreshKey = 0,
}: ResearchUsageProps) {
  const [usage, setUsage] =
    useState<ResearchUsageData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsage() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          "/api/research/usage",
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load research usage.");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setUsage(data);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setUsage(null);
          setError(
            error instanceof Error
              ? error.message
              : "Usage service unavailable."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadUsage();

    return () => controller.abort();
  }, [refreshKey, refresh]);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 text-slate-900">

      <div className="flex items-center justify-between gap-3">

        <div>
          <h2 className="text-lg font-semibold">
            Research Usage
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Monitor search requests and estimated costs.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => setRefresh((value) => value + 1)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>

      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {!usage && loading && (
        <p className="mt-4 text-sm text-slate-500">
          Loading usage information...
        </p>
      )}

      {usage && (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

            {[
              ["Today", usage.dailyRequests],
              ["This Month", usage.monthlyRequests],
              ["Remaining Today", usage.dailyRemaining],
              [
                "Estimated Gross Cost",
                `$${usage.estimatedMonthlyCost.toFixed(3)}`,
              ],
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

          <div className="mt-5 space-y-5">

            {[
              {
                label: "Daily Usage",
                used: usage.dailyRequests,
                limit: usage.dailyLimit,
              },
              {
                label: "Monthly Usage",
                used: usage.monthlyRequests,
                limit: usage.monthlyLimit,
              },
            ].map((item) => {
              const progress =
                item.limit > 0
                  ? Math.min(
                      100,
                      Math.max(0, item.used / item.limit * 100)
                    )
                  : 100;

              return (
                <div key={item.label}>

                  <div className="mb-2 flex justify-between text-sm">
                    <span className="font-medium">
                      {item.label}
                    </span>

                    <span className="text-slate-500">
                      {item.used} / {item.limit}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">

                    <div
                      className={`h-full rounded-full transition-all ${
                        progress >= 100
                          ? "bg-red-500"
                          : progress >= 80
                          ? "bg-amber-500"
                          : "bg-violet-600"
                      }`}
                      style={{
                        width: `${progress}%`,
                      }}
                    />

                  </div>

                </div>
              );
            })}

          </div>

          <div className="mt-5 flex flex-wrap gap-2">

            <span className={`rounded-full px-3 py-1 text-xs ${
              usage.canSearch
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-700"
            }`}>
              {usage.canSearch
                ? "Research Available"
                : "Usage Limit Reached"}
            </span>

            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
              {usage.monthlyRemaining} requests remaining
            </span>

            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
              {usage.persistent
                ? "Persistent Tracking"
                : "Temporary Tracking"}
            </span>

          </div>

          <p className="mt-4 text-xs text-slate-400">
            CatalogFlow usage only. Estimated costs before
            credits and taxes. Reset timezone:
            {" "}{usage.timezone ?? "UTC"}.
          </p>

        </>
      )}

    </section>
  );
}
