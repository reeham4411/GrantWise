'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, ChevronDown, BarChart2, ShieldAlert, Users, LayoutDashboard, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

const modules = [
  { id: 'scanner',   label: 'Opportunity Scanner',    desc: 'Ingest and parse RFPs, grants, and tenders from any PDF.',          icon: Search,          preview: 'Scan & extract structured opportunity data in seconds.' },
  { id: 'scoring',   label: 'Fit Scoring',             desc: 'AI compatibility scoring against your organization profile.',        icon: BarChart2,        preview: 'Get a precise 0–100 fit score with reasoning and matching factors.' },
  { id: 'risk',      label: 'Risk Analysis',           desc: 'Detect eligibility gaps, deadline pressure, and compliance risks.',  icon: ShieldAlert,      preview: 'Six risk categories: eligibility, budget, geographic, compliance and more.' },
  { id: 'review',    label: 'Human Review',            desc: 'Escalate ambiguous opportunities for expert human judgment.',        icon: Users,            preview: 'Smart escalation when confidence is low or info is missing.' },
  { id: 'dashboard', label: 'Intelligence Dashboard',  desc: 'Track your entire opportunity pipeline in one place.',              icon: LayoutDashboard,  preview: 'Full pipeline visibility with filters, badges, and status tracking.' },
];

const navLinks = ['Product', 'Solutions', 'Company', 'Resources'];

export function Navbar() {
  const [megaOpen, setMegaOpen] = useState(false);
  const [activeModule, setActiveModule] = useState(modules[0]);
  const [scrolled, setScrolled] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setMegaOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <nav ref={ref}
      className={cn('fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-5xl rounded-2xl border transition-all duration-300',
        scrolled ? 'bg-black/80 backdrop-blur-xl border-zinc-800/80 shadow-2xl shadow-black/40'
                 : 'bg-black/40 backdrop-blur-md border-zinc-800/40')}>
      <div className="flex items-center justify-between px-5 py-3.5">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center group-hover:bg-indigo-500 transition-colors">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span className="text-white font-semibold text-sm tracking-tight">GrantWise</span>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {navLinks.map(label =>
            label === 'Product' ? (
              <button key={label} onClick={() => setMegaOpen(!megaOpen)}
                className={cn('flex items-center gap-1 px-3.5 py-2 rounded-xl text-sm font-medium transition-all',
                  megaOpen ? 'text-white bg-white/10' : 'text-zinc-300 hover:text-white hover:bg-white/5')}>
                {label}<ChevronDown className={cn('w-3.5 h-3.5 transition-transform', megaOpen && 'rotate-180')} />
              </button>
            ) : (
              <Link key={label} href="#"
                className="px-3.5 py-2 rounded-xl text-sm font-medium text-zinc-300 hover:text-white hover:bg-white/5 transition-all">
                {label}
              </Link>
            )
          )}
        </div>

        <Link href="/dashboard"
          className="hidden md:flex items-center px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-all shadow-lg shadow-indigo-600/20">
          Open Dashboard
        </Link>
      </div>

      <AnimatePresence>
        {megaOpen && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }} transition={{ duration: 0.18 }}
            className="absolute top-full left-0 right-0 mt-2 mx-2 rounded-2xl bg-zinc-950/95 backdrop-blur-2xl border border-zinc-800/80 shadow-2xl shadow-black/60 overflow-hidden">
            <div className="flex">
              <div className="w-64 p-4 border-r border-zinc-800/60 space-y-0.5">
                {modules.map(mod => (
                  <button key={mod.id} onMouseEnter={() => setActiveModule(mod)} onClick={() => setMegaOpen(false)}
                    className={cn('w-full flex items-start gap-3 px-3 py-2.5 rounded-xl text-left transition-all',
                      activeModule.id === mod.id ? 'bg-indigo-600/15 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60')}>
                    <mod.icon className={cn('w-4 h-4 mt-0.5 shrink-0', activeModule.id === mod.id ? 'text-indigo-400' : 'text-zinc-500')} />
                    <div>
                      <div className="text-sm font-medium">{mod.label}</div>
                      <div className="text-xs text-zinc-500 mt-0.5 leading-relaxed">{mod.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
              <div className="flex-1 p-6 flex flex-col justify-between">
                <div>
                  <div className="w-full aspect-video rounded-xl bg-gradient-to-br from-zinc-900 to-zinc-800 border border-zinc-700/50 mb-4 flex items-center justify-center">
                    <activeModule.icon className="w-12 h-12 text-indigo-400/40" />
                  </div>
                  <h4 className="text-zinc-100 font-semibold text-sm">{activeModule.label}</h4>
                  <p className="text-zinc-400 text-sm mt-1 leading-relaxed">{activeModule.preview}</p>
                </div>
                <Link href="/dashboard" className="mt-4 text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors">
                  Explore {activeModule.label} →
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
