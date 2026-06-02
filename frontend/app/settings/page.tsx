"use client";

import { AppLayout } from "@/components/app/AppSidebar";
import { Settings, Zap, Globe, Shield, Bell } from "lucide-react";

export default function SettingsPage() {
  const apiBase =
    process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto flex flex-col gap-10">
        <div>
          <h1 className="text-3xl font-bold text-zinc-100">Settings</h1>
          <p className="text-zinc-400 text-sm mt-2">
            Platform configuration and API connection
          </p>
        </div>

        <div className="space-y-6">
          {/* API Connection */}
          <div className="bg-gradient-to-br from-zinc-900/80 to-zinc-900/40 border border-zinc-800/60 rounded-2xl p-8 hover:border-zinc-700/60 transition-all">
            <div className="flex items-center gap-3 mb-6">
              <Globe className="w-6 h-6 text-indigo-400" />
              <h3 className="text-zinc-200 font-semibold text-base">
                API Connection
              </h3>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-zinc-300 text-xs font-semibold mb-2 uppercase tracking-wide">
                  Backend URL
                </label>
                <div className="bg-zinc-800/60 border border-zinc-700/60 rounded-xl px-5 py-3 text-zinc-400 text-sm font-mono flex items-center justify-between">
                  <span>{apiBase}</span>
                  <span className="flex items-center gap-2 text-emerald-400 text-xs font-medium">
                    <span className="w-2 h-2 bg-emerald-400 rounded-full" />
                    Connected
                  </span>
                </div>
              </div>
              <p className="text-zinc-500 text-xs">
                Set via{" "}
                <code className="text-zinc-400 bg-zinc-800/40 px-2 py-1 rounded">
                  NEXT_PUBLIC_API_BASE_URL
                </code>{" "}
                environment variable
              </p>
            </div>
          </div>

          {/* AI Model */}
          <div className="bg-gradient-to-br from-zinc-900/80 to-zinc-900/40 border border-zinc-800/60 rounded-2xl p-8 hover:border-zinc-700/60 transition-all">
            <div className="flex items-center gap-3 mb-6">
              <Zap className="w-6 h-6 text-indigo-400" />
              <h3 className="text-zinc-200 font-semibold text-base">
                AI Configuration
              </h3>
            </div>
            <div className="space-y-3 text-sm">
              {[
                { label: "LLM Provider", value: "Groq" },
                { label: "Model", value: "llama-3.3-70b-versatile" },
                { label: "Orchestration", value: "LangGraph" },
                {
                  label: "Agents",
                  value:
                    "6 (Extraction → Scoring → Risk → Decision → Escalation)",
                },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className="flex justify-between items-center py-3 border-b border-zinc-800/40 last:border-0"
                >
                  <span className="text-zinc-400 font-medium">{label}</span>
                  <span className="text-zinc-200 max-w-xs text-right">
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Decision rules */}
          <div className="bg-gradient-to-br from-zinc-900/80 to-zinc-900/40 border border-zinc-800/60 rounded-2xl p-8 hover:border-zinc-700/60 transition-all">
            <div className="flex items-center gap-3 mb-6">
              <Shield className="w-6 h-6 text-indigo-400" />
              <h3 className="text-zinc-200 font-semibold text-base">
                Decision Rules
              </h3>
            </div>
            <div className="space-y-3">
              {[
                {
                  rule: "Fit score ≥ 80",
                  outcome: "✅ Apply",
                  color: "text-emerald-400",
                },
                {
                  rule: "Fit score 50–79",
                  outcome: "🔶 Human Review",
                  color: "text-amber-400",
                },
                {
                  rule: "Fit score < 50",
                  outcome: "❌ Reject",
                  color: "text-red-400",
                },
                {
                  rule: "Confidence < 70%",
                  outcome: "🚨 Escalate",
                  color: "text-violet-400",
                },
                {
                  rule: "Missing or ambiguous info",
                  outcome: "🚨 Escalate",
                  color: "text-violet-400",
                },
              ].map(({ rule, outcome, color }) => (
                <div
                  key={rule}
                  className="flex justify-between items-center py-3 px-4 bg-zinc-800/20 border border-zinc-800/40 rounded-lg hover:bg-zinc-800/30 transition-colors"
                >
                  <span className="text-zinc-300 text-sm font-medium">
                    {rule}
                  </span>
                  <span className={`text-sm font-semibold ${color}`}>
                    {outcome}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Version */}
          <div className="bg-gradient-to-r from-zinc-900/60 to-zinc-900/30 border border-zinc-800/60 rounded-2xl p-6 flex items-center justify-between">
            <span className="text-zinc-300 text-sm font-medium">
              GrantWise v1.0.0
            </span>
            <span className="text-zinc-500 text-xs">
              FastAPI · LangGraph · Supabase · PyMuPDF · Groq
            </span>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
