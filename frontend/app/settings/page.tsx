'use client';

import { AppLayout } from '@/components/app/AppSidebar';
import { Settings, Zap, Globe, Shield, Bell } from 'lucide-react';

export default function SettingsPage() {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000';

  return (
    <AppLayout>
      <div className="p-8 max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-zinc-100">Settings</h1>
          <p className="text-zinc-500 text-sm mt-1">Platform configuration and API connection</p>
        </div>

        <div className="space-y-4">
          {/* API Connection */}
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Globe className="w-4 h-4 text-indigo-400" />
              <h3 className="text-zinc-300 font-medium text-sm">API Connection</h3>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-zinc-500 text-xs mb-1.5 uppercase tracking-wide">Backend URL</label>
                <div className="bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-400 text-sm font-mono flex items-center justify-between">
                  <span>{apiBase}</span>
                  <span className="flex items-center gap-1.5 text-emerald-400 text-xs">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                    Connected
                  </span>
                </div>
              </div>
              <p className="text-zinc-600 text-xs">Set via <code className="text-zinc-500 bg-zinc-800 px-1 py-0.5 rounded">NEXT_PUBLIC_API_BASE_URL</code> environment variable</p>
            </div>
          </div>

          {/* AI Model */}
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Zap className="w-4 h-4 text-indigo-400" />
              <h3 className="text-zinc-300 font-medium text-sm">AI Configuration</h3>
            </div>
            <div className="space-y-3 text-sm">
              {[
                { label: 'LLM Provider', value: 'Groq' },
                { label: 'Model', value: 'llama-3.3-70b-versatile' },
                { label: 'Orchestration', value: 'LangGraph' },
                { label: 'Agents', value: '6 (Extraction → Scoring → Risk → Decision → Escalation)' },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between">
                  <span className="text-zinc-500">{label}</span>
                  <span className="text-zinc-300 font-medium text-right max-w-xs">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Decision rules */}
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-4 h-4 text-indigo-400" />
              <h3 className="text-zinc-300 font-medium text-sm">Decision Rules</h3>
            </div>
            <div className="space-y-2.5">
              {[
                { rule: 'Fit score ≥ 80', outcome: '✅ Apply', color: 'text-emerald-400' },
                { rule: 'Fit score 50–79', outcome: '🔶 Human Review', color: 'text-amber-400' },
                { rule: 'Fit score < 50', outcome: '❌ Reject', color: 'text-red-400' },
                { rule: 'Confidence < 70%', outcome: '🚨 Escalate', color: 'text-violet-400' },
                { rule: 'Missing or ambiguous info', outcome: '🚨 Escalate', color: 'text-violet-400' },
              ].map(({ rule, outcome, color }) => (
                <div key={rule} className="flex justify-between items-center py-2 border-b border-zinc-800/60 last:border-0">
                  <span className="text-zinc-400 text-sm">{rule}</span>
                  <span className={`text-sm font-medium ${color}`}>{outcome}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Version */}
          <div className="bg-zinc-900/40 border border-zinc-800/60 rounded-2xl p-4 flex items-center justify-between">
            <span className="text-zinc-600 text-sm">GrantWise v1.0.0</span>
            <span className="text-zinc-700 text-xs">FastAPI · LangGraph · Supabase · PyMuPDF · Groq</span>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
