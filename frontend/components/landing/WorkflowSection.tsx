'use client';

import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

const steps = [
  { num: '01', title: 'Create Your Organization Profile',    desc: 'Enter your organization name, sector, services, certifications, team size, years of experience, and past projects. This profile is used by AI to assess fit for every opportunity.' },
  { num: '02', title: 'Upload an RFP or Grant PDF',          desc: 'Drag and drop any PDF. GrantWise uses PyMuPDF to extract clean text across all pages, then validates and caches it for analysis.' },
  { num: '03', title: 'AI Workflow Runs Automatically',      desc: 'Six LangGraph agents run sequentially — extracting document fields, scoring compatibility, identifying risks, making a decision, and flagging escalations.' },
  { num: '04', title: 'Receive a Structured Recommendation', desc: 'Get Apply, Reject, or Human Review with a fit score, confidence score, risk list, eligibility summary, required documents, and proposal checklist.' },
];

export function WorkflowSection() {
  return (
    <section className="bg-white py-28 px-6">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-zinc-400 text-sm font-medium tracking-widest uppercase mb-4">How it works</p>
          <h2 className="text-3xl md:text-5xl font-semibold text-zinc-900 leading-tight">
            From PDF to decision<br /><span className="text-zinc-400">in under a minute</span>
          </h2>
        </div>
        <div className="space-y-6">
          {steps.map((step, i) => (
            <motion.div key={step.num} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              className="flex gap-6 p-6 rounded-2xl border border-zinc-100 bg-zinc-50/50 hover:bg-zinc-50 hover:border-zinc-200 transition-all group">
              <div className="shrink-0 w-12 h-12 rounded-xl bg-zinc-900 text-zinc-100 flex items-center justify-center font-mono text-sm font-bold">
                {step.num}
              </div>
              <div>
                <h3 className="text-zinc-900 font-semibold text-base mb-1.5">{step.title}</h3>
                <p className="text-zinc-500 text-sm leading-relaxed">{step.desc}</p>
              </div>
              {i < steps.length - 1 && (
                <div className="shrink-0 ml-auto self-center hidden md:block">
                  <ArrowRight className="w-4 h-4 text-zinc-300" />
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
