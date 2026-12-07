'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Compass,
  Home,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  TrainFront,
} from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';

interface AppShellProps {
  children: React.ReactNode;
  headerRight?: React.ReactNode;
}

export function AppShell({ children, headerRight }: AppShellProps) {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebar, recentSearches } = useAppStore();
  const navItems = [
    { href: '/', label: 'Dashboard', icon: Home },
    { href: '/search', label: 'Search Trains', icon: Search },
    ...(recentSearches[0]
      ? [
          {
            href: `/train/${recentSearches[0].trainNumber}`,
            label: 'Live Tracking',
            icon: MapPin,
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827] flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 h-16 border-b border-white/80 bg-white/80 shadow-[0_1px_12px_rgba(15,23,42,0.04)] backdrop-blur-xl">
        <div className="h-full px-4 md:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111827] transition-colors"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            <Link href="/" className="flex items-center gap-2.5 group">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] text-white shadow-[0_5px_14px_rgba(37,99,235,0.28)] transition-transform group-hover:scale-[1.04]">
                <TrainFront className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-semibold text-[16px] tracking-tight text-[#111827]">
                RailGaadi
              </span>
              <span className="hidden sm:inline-flex items-center rounded-full border border-blue-100 bg-blue-50/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#2563EB]">
                India
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {headerRight}
            <Link
              href="/search"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-[13px] font-medium text-[#64748B] shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-blue-200 hover:bg-blue-50/50 hover:text-[#1D4ED8] transition-colors"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Quick search</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar (240px collapsible) */}
        <aside
          aria-label="Primary navigation"
          className={`hidden lg:flex flex-col shrink-0 border-r border-white/80 bg-white/70 transition-[width] duration-200 ${
            sidebarCollapsed ? 'w-[68px]' : 'w-[240px]'
          }`}
        >
          <nav className="p-4 space-y-1.5 flex-1">
            {!sidebarCollapsed && (
              <div className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Workspace
              </div>
            )}
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href.split('/').slice(0, 2).join('/'));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition-all ${
                    isActive
                      ? 'bg-blue-50 text-[#1D4ED8] shadow-[inset_0_0_0_1px_rgba(37,99,235,0.08)]'
                      : 'text-[#64748B] hover:bg-white hover:text-[#111827] hover:shadow-[0_2px_8px_rgba(15,23,42,0.04)]'
                  }`}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <Icon
                    className={`h-[17px] w-[17px] shrink-0 ${
                      isActive ? 'text-[#2563EB]' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                    aria-hidden="true"
                  />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </nav>

          {!sidebarCollapsed && (
            <div className="p-4 m-3 rounded-2xl border border-blue-100/80 bg-gradient-to-br from-white to-blue-50/80 shadow-[0_4px_14px_rgba(37,99,235,0.05)]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-[#2563EB]">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span>Travel companion</span>
              </div>
              <p className="mt-2 text-[11px] text-[#64748B] leading-relaxed">
                Live railway corridor visualization, ETA tracking, and station weather.
              </p>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main className="app-main-background flex-1 min-w-0 pb-20 lg:pb-8">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-white bg-white/90 shadow-[0_-8px_24px_rgba(15,23,42,0.06)] backdrop-blur-xl flex items-center justify-around h-16 px-2"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href.split('/').slice(0, 2).join('/'));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[44px] min-w-[64px] flex-col items-center justify-center rounded-lg px-3 py-1 text-xs font-medium ${
                isActive ? 'bg-blue-50 text-[#2563EB]' : 'text-[#64748B]'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="mt-0.5">{item.label.split(' ')[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
