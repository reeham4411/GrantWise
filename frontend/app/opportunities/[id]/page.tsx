"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  FileText,
  Calendar,
  DollarSign,
  MapPin,
  Globe,
  Target,
  AlertTriangle,
  CheckSquare,
  List,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { AppLayout } from "@/components/app/AppSidebar";
import {
  StatusBadge,
  RecommendationBadge,
  ScoreBadge,
  SeverityBadge,
} from "@/components/ui/badges";
import { LoadingState, ErrorState } from "@/components/ui/states";
import { opportunitiesApi } from "@/lib/api";
import type { OpportunityDetail } from "@/lib/types";
import { formatDate } from "@/lib/utils";

type Tab = "overview" | "analysis" | "risks" | "documents" | "checklist";

export default function OpportunityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [opp, setOpp] = useState<OpportunityDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const r = await opportunitiesApi.get(id);
        setOpp(r.data ?? null);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handleDelete = async () => {
    if (!confirm("Delete this opportunity?")) return;
    setDeleting(true);
    try {
      await opportunitiesApi.delete(id);
      router.push("/dashboard");
    } catch (e: any) {
      setError(e.message);
      setDeleting(false);
    }
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "analysis", label: "AI Analysis" },
    { key: "risks", label: `Risks (${opp?.risks?.length ?? 0})` },
    { key: "documents", label: "Required Docs" },
    { key: "checklist", label: "Checklist" },
  ];

  if (loading)
    return (
      <AppLayout>
        <LoadingState message="Loading opportunity details…" />
      </AppLayout>
    );
  if (error || !opp)
    return (
      <AppLayout>
        <ErrorState message={error || "Opportunity not found"} />
      </AppLayout>
    );

  const a = opp.analysis;

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto">
        {/* Back + actions */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-zinc-500 hover:text-zinc-300 text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </button>
          <div className="flex gap-2">
            {opp.file_url && (
              <a
                href={opp.file_url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-sm border border-zinc-700 transition-all"
              >
                <ExternalLink className="w-3.5 h-3.5" /> View PDF
              </a>
            )}
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-red-950/40 hover:bg-red-950/60 text-red-400 rounded-xl text-sm border border-red-900/50 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />{" "}
              {deleting ? "Deleting…" : "Delete"}
            </button>
          </div>
        </div>

        {/* Title block */}
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 mb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-xl font-semibold text-zinc-100 leading-tight">
                {opp.title ?? opp.file_name}
              </h1>
              <p className="text-zinc-500 text-sm mt-1">{opp.file_name}</p>
              <div className="flex flex-wrap gap-3 mt-4">
                <StatusBadge status={opp.status} />
                {a && <RecommendationBadge rec={a.recommendation} />}
                {a?.escalation_status && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border bg-amber-950 text-amber-300 border-amber-700">
                    <AlertTriangle className="w-3.5 h-3.5" /> Escalated
                  </span>
                )}
              </div>
            </div>
            {a && (
              <div className="flex gap-4 shrink-0">
                <ScoreBadge score={a.fit_score} label="Fit" />
                <ScoreBadge score={a.confidence_score} label="Conf" />
              </div>
            )}
          </div>

          {/* Meta grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-zinc-800">
            {[
              { icon: Globe, label: "Funder", value: opp.funder },
              { icon: Calendar, label: "Deadline", value: opp.deadline },
              { icon: DollarSign, label: "Funding", value: opp.funding_amount },
              { icon: MapPin, label: "Location", value: opp.location },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label}>
                <div className="flex items-center gap-1.5 text-zinc-600 text-xs mb-1">
                  <Icon className="w-3 h-3" />
                  {label}
                </div>
                <div className="text-zinc-300 text-sm font-medium">
                  {value ?? "—"}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-4 bg-zinc-900/40 border border-zinc-800 rounded-xl p-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.key ? "bg-zinc-700 text-zinc-100" : "text-zinc-500 hover:text-zinc-300"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab panels */}
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15 }}
        >
          {tab === "overview" && (
            <div className="space-y-4">
              {opp.scope && (
                <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Target className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-zinc-300 font-medium text-sm">
                      Scope of Work
                    </h3>
                  </div>
                  <p className="text-zinc-400 text-sm leading-relaxed">
                    {opp.scope}
                  </p>
                </div>
              )}
              {a?.eligibility_criteria?.length ? (
                <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6">
                  <h3 className="text-zinc-300 font-medium text-sm mb-3">
                    Eligibility Criteria
                  </h3>
                  <ul className="space-y-1.5">
                    {a.eligibility_criteria.map((c, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-zinc-400 text-sm"
                      >
                        <span className="text-indigo-500 mt-0.5">•</span>
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {a?.evaluation_criteria?.length ? (
                <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6">
                  <h3 className="text-zinc-300 font-medium text-sm mb-3">
                    Evaluation Criteria
                  </h3>
                  <ul className="space-y-1.5">
                    {a.evaluation_criteria.map((c, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-zinc-400 text-sm"
                      >
                        <span className="text-emerald-500 mt-0.5">•</span>
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          )}

          {tab === "analysis" && a && (
            <div className="space-y-4">
              <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6">
                <div className="flex items-center gap-4 mb-4">
                  <ScoreBadge score={a.fit_score} label="Fit" />
                  <ScoreBadge score={a.confidence_score} label="Confidence" />
                  <div className="ml-4">
                    <RecommendationBadge rec={a.recommendation} />
                    {a.escalation_status && (
                      <p className="text-amber-400 text-xs mt-2">
                        ⚠ {a.escalation_reason}
                      </p>
                    )}
                  </div>
                </div>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  {a.reasoning}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-emerald-950/20 border border-emerald-800/30 rounded-2xl p-5">
                  <h3 className="text-emerald-400 font-medium text-sm mb-3">
                    ✓ Matching Factors
                  </h3>
                  <ul className="space-y-1.5">
                    {a.matching_factors.map((f, i) => (
                      <li
                        key={i}
                        className="text-zinc-400 text-sm flex items-start gap-2"
                      >
                        <span className="text-emerald-600 mt-0.5">+</span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-red-950/20 border border-red-800/30 rounded-2xl p-5">
                  <h3 className="text-red-400 font-medium text-sm mb-3">
                    ✗ Gap Factors
                  </h3>
                  <ul className="space-y-1.5">
                    {a.gap_factors.map((f, i) => (
                      <li
                        key={i}
                        className="text-zinc-400 text-sm flex items-start gap-2"
                      >
                        <span className="text-red-600 mt-0.5">−</span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {tab === "risks" && (
            <div className="space-y-3">
              {opp.risks.length === 0 ? (
                <div className="text-center py-12 text-zinc-500 text-sm">
                  No risks identified.
                </div>
              ) : (
                opp.risks.map((r) => (
                  <div
                    key={r.id}
                    className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                        <span className="text-zinc-300 font-medium text-sm capitalize">
                          {r.category.replace("_", " ")}
                        </span>
                      </div>
                      <SeverityBadge severity={r.severity} />
                    </div>
                    <p className="text-zinc-400 text-sm leading-relaxed mb-2">
                      {r.description}
                    </p>
                    {r.mitigation && (
                      <p className="text-zinc-500 text-xs border-l-2 border-zinc-700 pl-3">
                        {r.mitigation}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "documents" && (
            <div className="space-y-2">
              {opp.required_documents.length === 0 ? (
                <div className="text-center py-12 text-zinc-500 text-sm">
                  No required documents listed.
                </div>
              ) : (
                opp.required_documents.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center gap-3 bg-zinc-900/60 border border-zinc-800 rounded-xl p-4"
                  >
                    <FileText className="w-4 h-4 text-zinc-500 shrink-0" />
                    <span className="text-zinc-300 text-sm flex-1">
                      {d.document_name}
                    </span>
                    {d.is_mandatory && (
                      <span className="text-red-400 text-xs font-medium border border-red-800/50 bg-red-950/30 px-2 py-0.5 rounded">
                        Required
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "checklist" && (
            <div className="space-y-2">
              {opp.proposal_checklist.length === 0 ? (
                <div className="text-center py-12 text-zinc-500 text-sm">
                  No checklist items generated.
                </div>
              ) : (
                opp.proposal_checklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 bg-zinc-900/60 border border-zinc-800 rounded-xl p-4"
                  >
                    <CheckSquare className="w-4 h-4 text-zinc-600 mt-0.5 shrink-0" />
                    <div className="flex-1">
                      <span className="text-zinc-300 text-sm">{item.item}</span>
                      <div className="flex gap-2 mt-1">
                        <span className="text-zinc-600 text-xs capitalize">
                          {item.category}
                        </span>
                        <span className="text-zinc-700">·</span>
                        <span
                          className={`text-xs capitalize ${item.priority === "high" || item.priority === "critical" ? "text-amber-500" : "text-zinc-600"}`}
                        >
                          {item.priority} priority
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </motion.div>
      </div>
    </AppLayout>
  );
}
