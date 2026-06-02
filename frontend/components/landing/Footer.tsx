'use client';

import Link from 'next/link';
import { Zap } from 'lucide-react';

const cols = [
  {
    title: 'Product',
    links: ['Opportunity Scanner', 'Fit Scoring', 'Risk Analysis', 'Human Review', 'Dashboard'],
  },
  {
    title: 'Company',
    links: ['About', 'Blog', 'Careers', 'Press'],
  },
  {
    title: 'Resources',
    links: ['Documentation', 'API Reference', 'Changelog', 'Status'],
  },
  {
    title: 'Legal',
    links: ['Privacy Policy', 'Terms of Service', 'Security', 'Cookies'],
  },
];

export function Footer() {
  return (
    <footer className="bg-[#0a0a0b] border-t border-zinc-800/60">
      <div className="max-w-5xl mx-auto px-6 py-16">
        <div className="flex flex-col md:flex-row gap-12">
          {/* Brand */}
          <div className="w-full md:w-64 shrink-0">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <span className="text-zinc-100 font-semibold text-sm">GrantWise</span>
            </div>
            <p className="text-zinc-500 text-sm leading-relaxed">
              Autonomous RFP & grant intelligence. Score fit, detect risks, and decide with confidence.
            </p>
          </div>

          {/* Link columns */}
          <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-8">
            {cols.map((col) => (
              <div key={col.title}>
                <h4 className="text-zinc-300 text-xs font-semibold tracking-widest uppercase mb-4">{col.title}</h4>
                <ul className="space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link}>
                      <Link href="#" className="text-zinc-500 hover:text-zinc-300 text-sm transition-colors">
                        {link}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-zinc-800/60 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-zinc-600 text-sm">© 2025 GrantWise. All rights reserved.</p>
          <p className="text-zinc-700 text-xs">Powered by LangGraph · FastAPI · Supabase · Groq</p>
        </div>
      </div>
    </footer>
  );
}
