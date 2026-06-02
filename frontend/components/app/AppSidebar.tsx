"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, createContext, useContext } from "react";
import {
  LayoutDashboard,
  Upload,
  Building2,
  Users,
  Settings,
  Zap,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Upload RFP", href: "/upload", icon: Upload },
  { label: "Organization", href: "/profile", icon: Building2 },
  { label: "Review Queue", href: "/review", icon: Users },
  { label: "Settings", href: "/settings", icon: Settings },
];

const SidebarContext = createContext<{
  isOpen: boolean;
  setIsOpen: (v: boolean) => void;
} | null>(null);

export function useSidebar() {
  const ctx = useContext(SidebarContext);
  if (!ctx) throw new Error("useSidebar must be used within SidebarProvider");
  return ctx;
}

export function AppSidebar() {
  const pathname = usePathname();
  const { isOpen, setIsOpen } = useSidebar();

  return (
    <>
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 h-screen bg-gradient-to-b from-[#0f0f10] to-[#0a0a0b] border-r border-zinc-800/60 flex flex-col z-40 transition-all duration-300 ease-in-out overflow-x-hidden lg:sticky lg:z-10",
          isOpen ? "w-72" : "w-20",
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-7 border-b border-zinc-800/60 bg-[#0f0f10]/80 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-indigo-700 flex items-center justify-center shadow-lg">
              <Zap className="w-5 h-5 text-white" />
            </div>
            {isOpen && (
              <span className="text-zinc-100 font-bold text-lg tracking-tight">
                GrantWise
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="p-2 hover:bg-zinc-800/60 rounded-lg transition-all text-zinc-400 hover:text-zinc-200"
            aria-label={isOpen ? "Collapse sidebar" : "Expand sidebar"}
          >
            {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-7 space-y-3 overflow-y-auto">
          {navItems.map(({ label, href, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                title={!isOpen ? label : undefined}
                className={cn(
                  "flex items-center rounded-xl text-sm font-medium transition-all duration-200 relative overflow-hidden group",
                  isOpen ? "gap-4 px-4 py-3.5" : "justify-center px-3 py-3",
                  active
                    ? "bg-gradient-to-r from-indigo-600/25 to-indigo-600/10 text-indigo-300 border border-indigo-600/40 shadow-lg shadow-indigo-600/10"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40 border border-transparent",
                )}
              >
                <Icon
                  className={cn(
                    "w-5 h-5 shrink-0",
                    active && "text-indigo-400",
                  )}
                />
                {isOpen && (
                  <>
                    <span className="flex-1">{label}</span>
                    {active && (
                      <ChevronRight className="w-4 h-4 text-indigo-400 ml-auto" />
                    )}
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-4 py-6 border-t border-zinc-800/60 bg-[#0f0f10]/80 backdrop-blur-sm">
          {isOpen ? (
            <div className="space-y-1">
              <p className="text-zinc-600 text-xs font-medium">
                GrantWise v1.0
              </p>
              <p className="text-zinc-700 text-xs">AI-Powered Intelligence</p>
            </div>
          ) : (
            <div className="flex justify-center">
              <div className="w-2 h-2 rounded-full bg-indigo-600/60"></div>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <SidebarContext.Provider value={{ isOpen, setIsOpen }}>
      <div className="flex min-h-screen bg-[#0a0a0b]">
        <AppSidebar />
        <main className="flex-1 min-h-screen overflow-x-hidden">
          <div className="mx-auto w-full max-w-6xl px-6 sm:px-8 lg:px-12 py-10 lg:py-12">
            {children}
          </div>
        </main>
      </div>
    </SidebarContext.Provider>
  );
}
