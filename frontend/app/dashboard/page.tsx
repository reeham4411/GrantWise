"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Plus,
  RefreshCw,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { AppLayout } from "@/components/app/AppSidebar";
import { StatusBadge, RecommendationBadge } from "@/components/ui/badges";
import { LoadingState, EmptyState, ErrorState } from "@/components/ui/states";
import { opportunitiesApi } from "@/lib/api";
import type { Opportunity } from "@/lib/types";
import { formatDate, truncate } from "@/lib/utils";

export default function DashboardPage() {
  const [opps, setOpps] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await opportunitiesApi.list();
      setOpps((res.data as Opportunity[]) ?? []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered =
    filter === "all" ? opps : opps.filter((o) => o.status === filter);

  const stats = [
    {
      label: "Total",
      value: opps.length,
      icon: TrendingUp,
      color: "text-indigo-400",
    },
    {
      label: "Analyzing",
      value: opps.filter((o) => o.status === "analyzing").length,
      icon: Clock,
      color: "text-blue-400",
    },
    {
      label: "Complete",
      value: opps.filter((o) => o.status === "complete").length,
      icon: CheckCircle,
      color: "text-emerald-400",
    },
    {
      label: "Failed",
      value: opps.filter((o) => o.status === "failed").length,
      icon: AlertTriangle,
      color: "text-red-400",
    },
  ];

  return (
    <AppLayout>
      <div className="w-full flex flex-col gap-10">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-zinc-100">Dashboard</h1>
            <p className="text-zinc-400 text-sm mt-2">
              All uploaded opportunities and their AI analysis status
            </p>
          </div>
          <div className="flex gap-4">
            <button
              onClick={load}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm border border-zinc-700 transition-all font-medium"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
            <Link
              href="/upload"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-all shadow-lg shadow-indigo-600/20"
            >
              <Plus className="w-4 h-4" /> Upload RFP
            </Link>
          </div>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-gradient-to-br from-zinc-900/80 to-zinc-900/40 border border-zinc-800/60 rounded-2xl p-6 hover:border-zinc-700/60 transition-all"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-zinc-400 text-sm font-medium">
                  {s.label}
                </span>
                <s.icon className={`w-5 h-5 ${s.color}`} />
              </div>
              <div className="text-4xl font-bold text-zinc-100">{s.value}</div>
            </motion.div>
          ))}
        </div>

        {/* Filter tabs */}
        <div className="flex gap-3">
          {["all", "pending", "analyzing", "complete", "failed"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${
                filter === f
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20"
                  : "bg-zinc-800/40 text-zinc-400 hover:text-zinc-200 border border-zinc-700/60 hover:border-zinc-700"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Table */}
        {loading ? (
          <LoadingState message="Loading opportunities…" />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No opportunities found"
            description="Upload your first RFP, grant, or tender PDF to get started."
            action={
              <Link
                href="/upload"
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-all"
              >
                Upload RFP
              </Link>
            }
          />
        ) : (
          <div className="bg-gradient-to-br from-zinc-900/60 to-zinc-900/30 border border-zinc-800/60 rounded-2xl overflow-hidden shadow-xl">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800/60 bg-zinc-900/40">
                  {[
                    "Title / File",
                    "Funder",
                    "Deadline",
                    "Status",
                    "Recommendation",
                    "Uploaded",
                  ].map((h) => (
                    <th
                      key={h}
                      className="text-left px-6 py-4 text-xs font-semibold text-zinc-400 tracking-wide uppercase"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((opp, i) => (
                  <motion.tr
                    key={opp.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="border-b border-zinc-800/30 last:border-0 hover:bg-zinc-800/40 transition-colors group"
                  >
                    <td className="px-6 py-4">
                      <Link
                        href={`/opportunities/${opp.id}`}
                        className="group-hover:text-indigo-400 transition-colors"
                      >
                        <div className="text-zinc-100 font-medium text-sm">
                          {truncate(opp.title ?? opp.file_name, 45)}
                        </div>
                        <div className="text-zinc-500 text-xs mt-1">
                          {opp.file_name}
                        </div>
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-zinc-400 text-sm">
                      {opp.funder ?? "—"}
                    </td>
                    <td className="px-6 py-4 text-zinc-400 text-sm">
                      {opp.deadline ?? "—"}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={opp.status} />
                    </td>
                    <td className="px-6 py-4">
                      {opp.status === "complete" ? (
                        <span className="text-zinc-400 text-xs font-medium hover:text-indigo-400 transition-colors">
                          View detail →
                        </span>
                      ) : (
                        <span className="text-zinc-600 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-zinc-500 text-xs">
                      {formatDate(opp.created_at)}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
