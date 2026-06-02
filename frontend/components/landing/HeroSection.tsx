'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowRight, Zap } from 'lucide-react';

export function HeroSection() {
  return (
    <section className="relative w-full min-h-screen flex flex-col overflow-hidden bg-[#0a0a0b]">
      <div className="flex-1 flex items-stretch p-3 md:p-4 pt-0">
        <div className="relative w-full rounded-3xl overflow-hidden flex flex-col">

          {/* Hero image top section */}
          <div className="relative w-full" style={{ height: '62vh', minHeight: 380 }}>
            <Image src="/hero.png" alt="GrantWise intelligent landscape" fill priority className="object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-white" />
          </div>

          {/* White lower section */}
          <div className="bg-white flex-1 flex flex-col items-center justify-start pb-20 px-6 -mt-2">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-medium mb-5 mt-8">
              <Zap className="w-3 h-3" /> Powered by Multi-Agent AI
            </motion.div>

            <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
              className="text-4xl md:text-6xl font-semibold text-zinc-900 text-center leading-tight max-w-3xl">
              The new standard<br />in RFP intelligence
            </motion.h1>

            <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              className="mt-5 text-zinc-500 text-center text-base md:text-lg max-w-xl leading-relaxed">
              Autonomous opportunity screening for grants, tenders, and procurement teams.
              Score fit, detect risks, and escalate with confidence.
            </motion.p>

            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
              className="flex flex-col sm:flex-row gap-3 mt-8">
              <Link href="/dashboard" className="flex items-center gap-2 px-6 py-3 bg-zinc-900 hover:bg-zinc-800 text-white rounded-full text-sm font-semibold transition-all shadow-lg">
                Open Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/upload" className="flex items-center gap-2 px-6 py-3 bg-white hover:bg-zinc-50 text-zinc-700 rounded-full text-sm font-semibold border border-zinc-200 transition-all">
                Upload an RFP
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
