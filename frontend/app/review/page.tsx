"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { RefreshCw, Filter, AlertTriangle } from "lucide-react";
import { AppLayout } from "@/components/app/AppSidebar";
import { ScoreBadge, SeverityBadge } from "@/components/ui/badges";
import { LoadingState, EmptyState, ErrorState } from "@/components/ui/states";
import { opportunitiesApi } from "@/lib/api";
import type { OpportunityDetail } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export default function ReviewQueuePage() {
  const [items, setItems] = useState<OpportunityDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confFilter, setConfFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"deadline" | "confidence" | "created">(
    "created",
  );

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await opportunitiesApi.list();
      const opps = (res.data ?? []).filter((o) => o.status === "complete");

      // Fetch full details for complete ones to get analysis
      const detailed: OpportunityDetail[] = [];
      for (const opp of opps) {
        try {
          const d = await opportunitiesApi.get(opp.id);
          if (
            d.data?.analysis?.escalation_status ||
            d.data?.analysis?.recommendation === "Human Review"
          ) {
            detailed.push(d.data!);
          }
        } catch {}
      }
      setItems(detailed);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = items.filter((i) => {
    if (confFilter === "low") return (i.analysis?.confidence_score ?? 100) < 50;
    if (confFilter === "medium")
      return (
        (i.analysis?.confidence_score ?? 100) >= 50 &&
        (i.analysis?.confidence_score ?? 100) < 70
      );
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "confidence")
      return (
        (a.analysis?.confidence_score ?? 100) -
        (b.analysis?.confidence_score ?? 100)
      );
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return (
    <AppLayout>
      <div className="w-full flex flex-col gap-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-zinc-100">
              Human Review Queue
            </h1>
            <p className="text-zinc-400 text-sm mt-2">
              Opportunities flagged for human judgment due to low confidence or
              ambiguous data
            </p>
          </div>
          <button
            onClick={load}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-800/60 hover:bg-zinc-700/60 text-zinc-300 text-sm border border-zinc-700/60 transition-all font-medium"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-3 bg-zinc-900/40 border border-zinc-800/60 rounded-xl px-5 py-3">
            <Filter className="w-4 h-4 text-zinc-500" />
            <span className="text-zinc-400 text-xs font-medium">
              Confidence:
            </span>
            {["all", "low", "medium"].map((f) => (
              <button
                key={f}
                onClick={() => setConfFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${confFilter === f ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-zinc-200"}`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 bg-zinc-900/40 border border-zinc-800/60 rounded-xl px-5 py-3">
            <span className="text-zinc-400 text-xs font-medium">Sort:</span>
            {[
              ["created", "Date"],
              ["confidence", "Confidence"],
            ].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setSortBy(val as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${sortBy === val ? "bg-zinc-700/60 text-zinc-100" : "text-zinc-400 hover:text-zinc-200"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading review queue…" />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : sorted.length === 0 ? (
          <EmptyState
            title="Review queue is empty"
            description="Opportunities escalated for human review will appear here."
          />
        ) : (
          <div className="grid gap-6">
            {sorted.map((opp, i) => (
              <motion.div
                key={opp.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-gradient-to-br from-zinc-900/80 to-zinc-900/40 border border-zinc-800/60 rounded-2xl p-8 hover:border-zinc-700/60 transition-all"
              >
                <div className="flex items-start justify-between gap-6">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-3">
                      <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                      <h3 className="text-zinc-100 font-semibold text-lg truncate">
                        {opp.title ?? opp.file_name}
                      </h3>
                    </div>
                    {opp.analysis?.escalation_reason && (
                      <p className="text-amber-300 text-xs mb-4 border-l-2 border-amber-700/50 pl-4 font-medium">
                        {opp.analysis.escalation_reason}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-x-8 gap-y-2">
                      <span className="text-zinc-400 text-xs">
                        Funder:{" "}
                        <span className="text-zinc-200 font-medium">
                          {opp.funder ?? "—"}
                        </span>
                      </span>
                      <span className="text-zinc-400 text-xs">
                        Deadline:{" "}
                        <span className="text-zinc-200 font-medium">
                          {opp.deadline ?? "—"}
                        </span>
                      </span>
                      <span className="text-zinc-400 text-xs">
                        Uploaded:{" "}
                        <span className="text-zinc-200 font-medium">
                          {formatDate(opp.created_at)}
                        </span>
                      </span>
                      <span className="text-zinc-400 text-xs">
                        Risks:{" "}
                        <span className="text-red-400 font-semibold">
                          {opp.risks?.length ?? 0}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    {opp.analysis && (
                      <>
                        <ScoreBadge
                          score={opp.analysis.fit_score}
                          label="Fit"
                        />
                        <ScoreBadge
                          score={opp.analysis.confidence_score}
                          label="Conf"
                        />
                      </>
                    )}
                    <Link
                      href={`/opportunities/${opp.id}`}
                      className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-indigo-600/20 whitespace-nowrap"
                    >
                      Review →
                    </Link>
                  </div>
                </div>

                {/* Risk summary */}
                {opp.risks?.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-zinc-800/40">
                    <div className="flex flex-wrap gap-3">
                      {opp.risks.slice(0, 3).map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center gap-2 px-4 py-2 bg-zinc-800/40 border border-zinc-700/40 rounded-lg"
                        >
                          <span className="text-zinc-300 text-xs font-medium capitalize">
                            {r.category.replace("_", " ")}
                          </span>
                          <SeverityBadge severity={r.severity} />
                        </div>
                      ))}
                      {opp.risks.length > 3 && (
                        <span className="text-zinc-500 text-xs self-center font-medium">
                          +{opp.risks.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
