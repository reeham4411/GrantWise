'use client';

import { motion } from 'framer-motion';
import { Search, BarChart2, ShieldAlert, Users, Cpu, FileCheck } from 'lucide-react';

const features = [
  { icon: Search,     title: 'Opportunity Scanner',     desc: 'Upload any RFP, grant, or tender PDF. Our document extraction agent parses title, funder, deadline, funding amount, eligibility, and more — in seconds.',          color: 'text-indigo-400',  bg: 'bg-indigo-950/40',  border: 'border-indigo-800/40' },
  { icon: BarChart2,  title: 'Fit Scoring',             desc: 'A compatibility scoring agent compares your org\'s capabilities against the opportunity requirements and produces a precise 0–100 fit score with detailed reasoning.', color: 'text-emerald-400', bg: 'bg-emerald-950/40', border: 'border-emerald-800/40' },
  { icon: ShieldAlert,title: 'Risk Analysis',           desc: 'Identify unclear eligibility, unrealistic deadlines, missing certifications, compliance concerns, budget ambiguity, and geographic mismatches automatically.',        color: 'text-amber-400',   bg: 'bg-amber-950/40',   border: 'border-amber-800/40' },
  { icon: Users,      title: 'Human Review Queue',      desc: 'When confidence is below 70% or information is ambiguous, GrantWise escalates to your human review queue with specific reasons and missing data listed.',            color: 'text-violet-400',  bg: 'bg-violet-950/40',  border: 'border-violet-800/40' },
  { icon: Cpu,        title: '6-Agent AI Pipeline',     desc: 'LangGraph orchestrates six specialized agents: Extraction → Organization Intelligence → Scoring → Risk → Decision → Escalation.',                                    color: 'text-cyan-400',    bg: 'bg-cyan-950/40',    border: 'border-cyan-800/40' },
  { icon: FileCheck,  title: 'Proposal Checklist',      desc: 'Automatically generate submission checklists and required document lists extracted directly from the RFP, so your team never misses a critical requirement.',        color: 'text-pink-400',    bg: 'bg-pink-950/40',    border: 'border-pink-800/40' },
];

export function FeatureSection() {
  return (
    <section className="bg-[#0a0a0b] py-28 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-indigo-400 text-sm font-medium tracking-widest uppercase mb-4">Platform</p>
          <h2 className="text-3xl md:text-5xl font-semibold text-zinc-100 leading-tight">
            Everything your team needs<br /><span className="text-zinc-500">to evaluate opportunities faster</span>
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f, i) => (
            <motion.div key={f.title} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}
              className={`rounded-2xl border p-6 ${f.bg} ${f.border} hover:border-opacity-80 transition-all`}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 bg-zinc-900/80 border border-zinc-800">
                <f.icon className={`w-5 h-5 ${f.color}`} />
              </div>
              <h3 className="text-zinc-100 font-semibold text-base mb-2">{f.title}</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
