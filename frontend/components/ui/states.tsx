'use client';

import { Loader2 } from 'lucide-react';

export function LoadingState({ message = 'Loading…' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
      <p className="text-zinc-400 text-sm">{message}</p>
    </div>
  );
}

export function EmptyState({ title, description, action }: {
  title: string; description?: string; action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
        <span className="text-2xl">📂</span>
      </div>
      <div>
        <h3 className="text-zinc-200 font-semibold text-lg">{title}</h3>
        {description && <p className="text-zinc-500 text-sm mt-1 max-w-sm">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message, onRetry }: {
  title?: string; message?: string; onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-red-950 border border-red-800 flex items-center justify-center">
        <span className="text-2xl">⚠️</span>
      </div>
      <div>
        <h3 className="text-zinc-200 font-semibold text-lg">{title}</h3>
        {message && <p className="text-red-400 text-sm mt-1 max-w-sm">{message}</p>}
      </div>
      {onRetry && (
        <button onClick={onRetry}
          className="px-4 py-2 text-sm rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition-colors">
          Try again
        </button>
      )}
    </div>
  );
}
