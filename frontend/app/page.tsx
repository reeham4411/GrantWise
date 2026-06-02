import { Navbar } from '@/components/landing/Navbar';
import { HeroSection } from '@/components/landing/HeroSection';
import { StatsSection } from '@/components/landing/StatsSection';
import { FeatureSection } from '@/components/landing/FeatureSection';
import { WorkflowSection } from '@/components/landing/WorkflowSection';
import { Footer } from '@/components/landing/Footer';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0b]">
      <Navbar />
      <HeroSection />
      <StatsSection />
      <FeatureSection />
      <WorkflowSection />

      {/* CTA Section */}
      <section className="bg-[#0a0a0b] py-28 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-5xl font-semibold text-zinc-100 leading-tight mb-6">
            Ready to screen smarter?
          </h2>
          <p className="text-zinc-400 text-base md:text-lg mb-10 leading-relaxed">
            Upload your first RFP and get a full AI analysis — fit score, risk report, and proposal checklist — in under a minute.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href="/upload"
              className="px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full text-sm font-semibold transition-all shadow-lg shadow-indigo-600/25"
            >
              Upload your first RFP
            </a>
            <a
              href="/dashboard"
              className="px-8 py-3.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 rounded-full text-sm font-semibold border border-zinc-700 transition-all"
            >
              View Dashboard
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
