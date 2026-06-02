'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Upload, Building2, Users, Settings, Zap, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { label: 'Dashboard',    href: '/dashboard', icon: LayoutDashboard },
  { label: 'Upload RFP',   href: '/upload',    icon: Upload },
  { label: 'Organization', href: '/profile',   icon: Building2 },
  { label: 'Review Queue', href: '/review',    icon: Users },
  { label: 'Settings',     href: '/settings',  icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();
  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-[#0f0f10] border-r border-zinc-800/60 flex flex-col z-40">
      <div className="flex items-center gap-2.5 px-6 py-5 border-b border-zinc-800/60">
        <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
          <Zap className="w-4 h-4 text-white" />
        </div>
        <span className="text-zinc-100 font-semibold text-base tracking-tight">GrantWise</span>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {navItems.map(({ label, href, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link key={href} href={href}
              className={cn('flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                active ? 'bg-indigo-600/15 text-indigo-300 border border-indigo-600/25'
                       : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60')}>
              <Icon className="w-4 h-4 shrink-0" />
              {label}
              {active && <ChevronRight className="w-3 h-3 ml-auto text-indigo-400" />}
            </Link>
          );
        })}
      </nav>
      <div className="px-6 py-4 border-t border-zinc-800/60">
        <p className="text-zinc-600 text-xs">GrantWise v1.0</p>
        <p className="text-zinc-700 text-xs mt-0.5">AI-Powered Intelligence</p>
      </div>
    </aside>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[#0a0a0b]">
      <AppSidebar />
      <main className="flex-1 ml-64 min-h-screen">{children}</main>
    </div>
  );
}
