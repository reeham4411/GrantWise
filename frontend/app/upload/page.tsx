'use client';

import { useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, X, CheckCircle, Loader2, AlertCircle, Building2 } from 'lucide-react';
import { AppLayout } from '@/components/app/AppSidebar';
import { opportunitiesApi, organizationsApi } from '@/lib/api';
import { useEffect } from 'react';
import type { Organization } from '@/lib/types';

type Stage = 'idle' | 'uploading' | 'analyzing' | 'done' | 'error';

export default function UploadPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [stage, setStage] = useState<Stage>('idle');
  const [orgId, setOrgId] = useState('');
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ opportunity_id: string; analysis_id?: string } | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    organizationsApi.list().then(r => { setOrgs(r.data ?? []); if (r.data?.[0]) setOrgId(r.data[0].id); }).catch(() => {});
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDrag(false);
    const f = e.dataTransfer.files[0];
    if (f?.type === 'application/pdf') setFile(f);
    else setError('Please upload a PDF file.');
  }, []);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f?.type === 'application/pdf') { setFile(f); setError(''); }
    else setError('Please upload a PDF file.');
  };

  const handleSubmit = async () => {
    if (!file || !orgId) { setError('Select an organization and a PDF file.'); return; }
    setError(''); setProgress(0);

    try {
      setStage('uploading'); setProgress(20);
      const uploadRes = await opportunitiesApi.upload(orgId, file);
      const oppId = uploadRes.data?.opportunity_id;
      if (!oppId) throw new Error('Upload failed — no opportunity ID returned.');

      setStage('analyzing'); setProgress(50);

      // Simulate progress during analysis
      const ticker = setInterval(() => setProgress(p => Math.min(p + 5, 90)), 1500);
      const analyzeRes = await opportunitiesApi.analyze(oppId, orgId);
      clearInterval(ticker);

      setProgress(100);
      setResult({ opportunity_id: oppId, analysis_id: analyzeRes.data?.analysis_id });
      setStage('done');

      setTimeout(() => router.push(`/opportunities/${oppId}`), 1800);
    } catch (e: any) {
      setStage('error');
      setError(e.message ?? 'Analysis failed.');
    }
  };

  const stageLabels: Record<Stage, string> = {
    idle: '', uploading: 'Uploading and parsing PDF…', analyzing: 'Running AI analysis (6 agents)…',
    done: 'Analysis complete! Redirecting…', error: 'Analysis failed.',
  };

  return (
    <AppLayout>
      <div className="p-8 max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-zinc-100">Upload Opportunity</h1>
          <p className="text-zinc-500 text-sm mt-1">Upload an RFP, grant, or tender PDF for autonomous AI analysis</p>
        </div>

        {/* Org selector */}
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="w-4 h-4 text-indigo-400" />
            <label className="text-zinc-300 text-sm font-medium">Organization Profile</label>
          </div>
          {orgs.length === 0 ? (
            <div className="text-sm text-zinc-500">
              No organizations found.{' '}
              <a href="/profile" className="text-indigo-400 hover:text-indigo-300">Create one first →</a>
            </div>
          ) : (
            <select
              value={orgId}
              onChange={e => setOrgId(e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
            >
              {orgs.map(o => <option key={o.id} value={o.id}>{o.name} — {o.country}</option>)}
            </select>
          )}
        </div>

        {/* Dropzone */}
        <div
          onDragOver={e => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center cursor-pointer transition-all mb-4 ${
            drag ? 'border-indigo-500 bg-indigo-950/20' : file ? 'border-emerald-600/50 bg-emerald-950/10' : 'border-zinc-700 bg-zinc-900/40 hover:border-zinc-600 hover:bg-zinc-900/60'
          }`}
        >
          <input ref={inputRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={onFileChange} />
          {file ? (
            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-emerald-950/60 border border-emerald-700/50 flex items-center justify-center">
                <FileText className="w-6 h-6 text-emerald-400" />
              </div>
              <div className="text-center">
                <p className="text-zinc-200 font-medium text-sm">{file.name}</p>
                <p className="text-zinc-500 text-xs mt-0.5">{(file.size / 1024).toFixed(0)} KB</p>
              </div>
              <button onClick={e => { e.stopPropagation(); setFile(null); }} className="flex items-center gap-1 text-zinc-500 hover:text-zinc-300 text-xs transition-colors">
                <X className="w-3 h-3" /> Remove
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="w-14 h-14 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center">
                <Upload className="w-6 h-6 text-zinc-400" />
              </div>
              <div>
                <p className="text-zinc-300 font-medium text-sm">Drop your PDF here</p>
                <p className="text-zinc-500 text-xs mt-1">or click to browse · Max 50 MB</p>
              </div>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 px-4 py-3 bg-red-950/40 border border-red-800/50 rounded-xl mb-4 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        {/* Progress bar */}
        <AnimatePresence>
          {stage !== 'idle' && stage !== 'error' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-zinc-400 text-xs">{stageLabels[stage]}</span>
                <span className="text-zinc-500 text-xs">{progress}%</span>
              </div>
              <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                <motion.div
                  className={`h-full rounded-full ${stage === 'done' ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
              {stage === 'analyzing' && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {['Extracting document', 'Scoring compatibility', 'Analyzing risks', 'Making decision', 'Checking escalation', 'Saving results'].map((s, i) => (
                    <div key={s} className="flex items-center gap-1.5 text-xs text-zinc-500">
                      <Loader2 className="w-3 h-3 animate-spin text-indigo-400 shrink-0" />
                      {s}
                    </div>
                  ))}
                </div>
              )}
              {stage === 'done' && (
                <div className="flex items-center gap-2 mt-3 text-emerald-400 text-sm">
                  <CheckCircle className="w-4 h-4" /> Analysis complete! Redirecting to results…
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={!file || !orgId || stage === 'uploading' || stage === 'analyzing' || stage === 'done'}
          className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed text-white rounded-xl font-semibold text-sm transition-all"
        >
          {stage === 'uploading' ? 'Uploading…' : stage === 'analyzing' ? 'Analyzing…' : stage === 'done' ? 'Done!' : 'Upload & Analyze'}
        </button>
      </div>
    </AppLayout>
  );
}
