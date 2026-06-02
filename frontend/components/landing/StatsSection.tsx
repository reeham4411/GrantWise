'use client';

import { motion } from 'framer-motion';

const stats = [
  { value: '94%',  label: 'Decision accuracy',  sub: 'vs manual review teams' },
  { value: '< 60s', label: 'Analysis time',     sub: 'per RFP document' },
  { value: '6',    label: 'AI agents',           sub: 'working in sequence' },
  { value: '∞',    label: 'Opportunities',       sub: 'processed per month' },
];

const logos = ['USAID', 'UN Women', 'World Bank', 'UNDP', 'EU Grants', 'GIZ'];

export function StatsSection() {
  return (
    <section className="bg-white py-20 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-zinc-400 text-sm font-medium tracking-widest uppercase mb-8">Trusted by teams applying to</p>
          <div className="flex flex-wrap justify-center gap-x-10 gap-y-4">
            {logos.map(logo => (
              <span key={logo} className="text-zinc-300 font-semibold text-base tracking-wide">{logo}</span>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="text-center">
              <div className="text-4xl md:text-5xl font-semibold text-zinc-900 tracking-tight">{s.value}</div>
              <div className="text-zinc-700 font-medium text-sm mt-2">{s.label}</div>
              <div className="text-zinc-400 text-xs mt-0.5">{s.sub}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
