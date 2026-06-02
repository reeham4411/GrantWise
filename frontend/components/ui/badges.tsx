'use client';

import { cn } from '@/lib/utils';
import type { Recommendation, RiskSeverity, OpportunityStatus } from '@/lib/types';

const statusStyles: Record<OpportunityStatus, string> = {
  pending:   'bg-zinc-800 text-zinc-300 border-zinc-700',
  analyzing: 'bg-blue-950 text-blue-300 border-blue-800',
  complete:  'bg-emerald-950 text-emerald-300 border-emerald-800',
  failed:    'bg-red-950 text-red-300 border-red-800',
};
const statusLabels: Record<OpportunityStatus, string> = {
  pending: 'Pending', analyzing: '⟳ Analyzing…', complete: 'Complete', failed: 'Failed',
};
export function StatusBadge({ status }: { status: OpportunityStatus }) {
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border', statusStyles[status])}>
      {statusLabels[status]}
    </span>
  );
}

const recStyles: Record<Recommendation, string> = {
  'Apply':        'bg-emerald-950 text-emerald-300 border-emerald-700',
  'Reject':       'bg-red-950 text-red-300 border-red-700',
  'Human Review': 'bg-violet-950 text-violet-300 border-violet-700',
};
const recDots: Record<Recommendation, string> = {
  'Apply': 'bg-emerald-400', 'Reject': 'bg-red-400', 'Human Review': 'bg-violet-400',
};
export function RecommendationBadge({ rec }: { rec: Recommendation }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border', recStyles[rec])}>
      <span className={cn('w-1.5 h-1.5 rounded-full', recDots[rec])} />{rec}
    </span>
  );
}

export function ScoreBadge({ score, label }: { score: number; label: string }) {
  const color = score >= 80 ? 'text-emerald-400' : score >= 50 ? 'text-amber-400' : 'text-red-400';
  const ring  = score >= 80 ? 'border-emerald-700' : score >= 50 ? 'border-amber-700' : 'border-red-700';
  return (
    <div className={cn('flex flex-col items-center justify-center w-16 h-16 rounded-full border-2 bg-zinc-900/60', ring)}>
      <span className={cn('text-lg font-bold leading-none', color)}>{score}</span>
      <span className="text-zinc-500 text-[10px] mt-0.5">{label}</span>
    </div>
  );
}

const sevStyles: Record<RiskSeverity, string> = {
  low: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  medium: 'bg-amber-950 text-amber-300 border-amber-700',
  high: 'bg-orange-950 text-orange-300 border-orange-700',
  critical: 'bg-red-950 text-red-300 border-red-700',
};
export function SeverityBadge({ severity }: { severity: RiskSeverity }) {
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border capitalize', sevStyles[severity])}>
      {severity}
    </span>
  );
}
