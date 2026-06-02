'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Save, Building2, CheckCircle, AlertCircle } from 'lucide-react';
import { AppLayout } from '@/components/app/AppSidebar';
import { organizationsApi } from '@/lib/api';
import type { Organization, OrganizationCreate } from '@/lib/types';
import { LoadingState, ErrorState } from '@/components/ui/states';

const EMPTY: OrganizationCreate = {
  name: '', country: '', sector: '', services: [], certifications: [],
  years_of_experience: 0, team_size: 1, past_projects: [], website: '', description: '',
};

function TagInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [input, setInput] = useState('');
  const add = () => {
    const v = input.trim();
    if (v && !value.includes(v)) { onChange([...value, v]); setInput(''); }
  };
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
          placeholder={placeholder}
          className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 placeholder:text-zinc-600"
        />
        <button onClick={add} type="button" className="px-4 py-2.5 bg-zinc-700 hover:bg-zinc-600 text-zinc-200 rounded-xl text-sm transition-colors">
          <Plus className="w-4 h-4" />
        </button>
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map(v => (
            <span key={v} className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-950/50 border border-indigo-800/50 text-indigo-300 rounded-lg text-xs">
              {v}
              <button onClick={() => onChange(value.filter(x => x !== v))} className="text-indigo-500 hover:text-indigo-300 transition-colors">×</button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [selected, setSelected] = useState<Organization | null>(null);
  const [form, setForm] = useState<OrganizationCreate>(EMPTY);
  const [mode, setMode] = useState<'list' | 'create' | 'edit'>('list');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try { const r = await organizationsApi.list(); setOrgs(r.data ?? []); }
    catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const startCreate = () => { setForm(EMPTY); setMode('create'); setSuccess(''); setError(''); };
  const startEdit = (org: Organization) => {
    setSelected(org);
    setForm({ name: org.name, country: org.country, sector: org.sector, services: org.services, certifications: org.certifications, years_of_experience: org.years_of_experience, team_size: org.team_size, past_projects: org.past_projects, website: org.website ?? '', description: org.description ?? '' });
    setMode('edit'); setSuccess(''); setError('');
  };

  const handleSave = async () => {
    setSaving(true); setError(''); setSuccess('');
    try {
      if (mode === 'create') { await organizationsApi.create(form); setSuccess('Organization created!'); }
      else if (mode === 'edit' && selected) { await organizationsApi.update(selected.id, form); setSuccess('Profile updated!'); }
      await load(); setMode('list');
    } catch (e: any) { setError(e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this organization?')) return;
    try { await organizationsApi.delete(id); await load(); }
    catch (e: any) { setError(e.message); }
  };

  const f = (key: keyof OrganizationCreate, val: unknown) => setForm(p => ({ ...p, [key]: val }));

  const fieldClass = "w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 placeholder:text-zinc-600";
  const labelClass = "block text-zinc-400 text-xs font-medium mb-1.5 uppercase tracking-wide";

  return (
    <AppLayout>
      <div className="p-8 max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-zinc-100">Organization Profile</h1>
            <p className="text-zinc-500 text-sm mt-1">Your profile is used by AI to score opportunity fit</p>
          </div>
          {mode === 'list' && (
            <button onClick={startCreate} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-all">
              <Plus className="w-4 h-4" /> New Profile
            </button>
          )}
        </div>

        {success && (
          <div className="flex items-center gap-2 px-4 py-3 bg-emerald-950/40 border border-emerald-800/50 rounded-xl mb-6 text-emerald-300 text-sm">
            <CheckCircle className="w-4 h-4" /> {success}
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2 px-4 py-3 bg-red-950/40 border border-red-800/50 rounded-xl mb-6 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        )}

        {mode === 'list' ? (
          loading ? <LoadingState message="Loading profiles…" /> : orgs.length === 0 ? (
            <div className="text-center py-20">
              <Building2 className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
              <p className="text-zinc-400 font-medium">No organization profiles yet</p>
              <p className="text-zinc-600 text-sm mt-1 mb-6">Create one to start analyzing opportunities</p>
              <button onClick={startCreate} className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-all">Create Profile</button>
            </div>
          ) : (
            <div className="space-y-4">
              {orgs.map(org => (
                <motion.div key={org.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 hover:border-zinc-700 transition-all">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-zinc-100 font-semibold">{org.name}</h3>
                      <p className="text-zinc-500 text-sm mt-0.5">{org.country} · {org.sector} · {org.team_size} people</p>
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {org.services.slice(0, 4).map(s => (
                          <span key={s} className="px-2 py-0.5 bg-zinc-800 text-zinc-400 text-xs rounded-md">{s}</span>
                        ))}
                        {org.services.length > 4 && <span className="text-zinc-600 text-xs">+{org.services.length - 4} more</span>}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => startEdit(org)} className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-xs border border-zinc-700 transition-all">Edit</button>
                      <button onClick={() => handleDelete(org.id)} className="px-3 py-1.5 bg-red-950/40 hover:bg-red-950/60 text-red-400 rounded-lg text-xs border border-red-900/50 transition-all">Delete</button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )
        ) : (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-8 space-y-6">
            <h2 className="text-lg font-semibold text-zinc-100">{mode === 'create' ? 'New Organization' : 'Edit Profile'}</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div><label className={labelClass}>Organization Name *</label><input value={form.name} onChange={e => f('name', e.target.value)} placeholder="TechBridge Solutions" className={fieldClass} /></div>
              <div><label className={labelClass}>Country *</label><input value={form.country} onChange={e => f('country', e.target.value)} placeholder="Pakistan" className={fieldClass} /></div>
              <div><label className={labelClass}>Sector *</label><input value={form.sector} onChange={e => f('sector', e.target.value)} placeholder="Technology" className={fieldClass} /></div>
              <div><label className={labelClass}>Website</label><input value={form.website} onChange={e => f('website', e.target.value)} placeholder="https://example.com" className={fieldClass} /></div>
              <div><label className={labelClass}>Years of Experience *</label><input type="number" value={form.years_of_experience} onChange={e => f('years_of_experience', +e.target.value)} min={0} className={fieldClass} /></div>
              <div><label className={labelClass}>Team Size *</label><input type="number" value={form.team_size} onChange={e => f('team_size', +e.target.value)} min={1} className={fieldClass} /></div>
            </div>

            <div><label className={labelClass}>Description</label><textarea value={form.description} onChange={e => f('description', e.target.value)} rows={3} placeholder="Brief organization description…" className={`${fieldClass} resize-none`} /></div>
            <div><label className={labelClass}>Services *</label><TagInput value={form.services} onChange={v => f('services', v)} placeholder="Add service (press Enter)" /></div>
            <div><label className={labelClass}>Certifications</label><TagInput value={form.certifications} onChange={v => f('certifications', v)} placeholder="Add certification (press Enter)" /></div>
            <div><label className={labelClass}>Past Projects</label><TagInput value={form.past_projects} onChange={v => f('past_projects', v)} placeholder="Add project (press Enter)" /></div>

            <div className="flex gap-3 pt-2">
              <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white rounded-xl text-sm font-medium transition-all">
                <Save className="w-4 h-4" /> {saving ? 'Saving…' : 'Save Profile'}
              </button>
              <button onClick={() => setMode('list')} className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-sm border border-zinc-700 transition-all">Cancel</button>
            </div>
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
