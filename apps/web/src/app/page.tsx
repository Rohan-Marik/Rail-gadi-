'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Clock, Heart, MapPin, Sparkles, TrainFront, Trash2, X } from 'lucide-react';
import { formatDelayLabel } from '@railgaadi/shared';
import { AppShell } from '@/components/layout/AppShell';
import { TrainSearchBar } from '@/components/search/TrainSearchBar';
import { RunningStatusBadge } from '@/components/ui/RunningStatusBadge';
import { useTrainStatus } from '@/hooks/useTrainTracking';
import { useAppStore } from '@/stores/useAppStore';

function FavouriteTrainCard({
  trainNumber,
  trainName,
  source,
  destination,
  onRemove,
}: {
  trainNumber: string;
  trainName: string;
  source: string;
  destination: string;
  onRemove: () => void;
}) {
  const { data: status } = useTrainStatus(trainNumber);

  return (
    <div className="group relative rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_12px_28px_rgba(15,23,42,0.09)]">
      <div className="flex items-start justify-between gap-2">
        <Link href={`/train/${trainNumber}`} className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold tabular-nums text-[#2563EB]">
              {trainNumber}
            </span>
            {status && (
              <RunningStatusBadge
                status={status.status}
                labelOverride={
                  status.delayMinutes !== 0
                    ? formatDelayLabel(status.delayMinutes)
                    : status.statusMessage
                }
                size="sm"
              />
            )}
          </div>
          <h3 className="mt-2 truncate text-[15px] font-semibold text-[#111827] transition-colors group-hover:text-[#2563EB]">
            {trainName}
          </h3>
          <p className="mt-1 truncate text-xs text-[#64748B]">
            {source} → {destination}
          </p>
        </Link>

        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${trainNumber} from favourites`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-[#64748B]">
        <span className="tabular-nums">
          {status ? `${status.progressPercentage}% completed` : 'Loading live status…'}
        </span>
        <Link
          href={`/train/${trainNumber}`}
          className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:text-[#1D4ED8]"
        >
          <span>Track live</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { favourites, removeFavourite, recentSearches, removeRecentSearch, clearRecentSearches } =
    useAppStore();

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-9 px-4 py-6 md:px-6 md:py-9 lg:px-8">
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="dashboard-hero rounded-[28px] p-6 shadow-[0_20px_55px_rgba(15,35,70,0.2)] sm:p-9 lg:p-11"
        >
          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-blue-50 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                <span>YOUR INDIAN RAILWAYS COMPANION</span>
              </div>

              <h1 className="mt-5 text-[32px] font-bold leading-[1.12] tracking-tight text-white sm:text-[40px] lg:text-[44px]">
                Every journey,
                <br />
                <span className="text-blue-200">within reach.</span>
              </h1>
              <p className="mt-3 max-w-lg text-sm leading-6 text-blue-100/80 sm:text-[15px]">
                Find your train, follow its route, and travel with confidence.
              </p>

              <div className="mt-6 rounded-2xl bg-white p-1.5 shadow-[0_12px_30px_rgba(3,14,34,0.24)]">
                <TrainSearchBar size="hero" />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-100/75">
                <span>Search by train number or name.</span>
                <Link
                  href="/search"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-semibold text-white transition-colors hover:bg-white/10"
                >
                  Advanced search
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div aria-hidden="true" className="relative hidden min-h-[290px] lg:block">
              <div className="absolute inset-0 overflow-hidden rounded-[26px] border border-white/15 bg-white/[0.055] backdrop-blur-sm">
                <div className="absolute left-6 top-6 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-100/60">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
                  Explore the network
                </div>
                <svg
                  viewBox="0 0 440 280"
                  className="absolute inset-0 h-full w-full"
                  fill="none"
                >
                  <path
                    d="M44 210C104 210 100 118 174 118S236 208 296 170 345 68 408 68"
                    stroke="rgba(147,197,253,0.5)"
                    strokeDasharray="5 8"
                    strokeLinecap="round"
                    strokeWidth="2"
                  />
                  <path
                    d="M44 210C104 210 100 118 174 118S236 208 296 170 345 68 408 68"
                    stroke="url(#routeGlow)"
                    strokeLinecap="round"
                    strokeWidth="5"
                    opacity="0.35"
                  />
                  <defs>
                    <linearGradient id="routeGlow" x1="44" y1="210" x2="408" y2="68">
                      <stop stopColor="#38BDF8" />
                      <stop offset="1" stopColor="#A5B4FC" />
                    </linearGradient>
                  </defs>
                  <circle cx="44" cy="210" r="7" fill="#BAE6FD" />
                  <circle cx="174" cy="118" r="7" fill="#BAE6FD" />
                  <circle cx="296" cy="170" r="7" fill="#BAE6FD" />
                  <circle cx="408" cy="68" r="7" fill="#BAE6FD" />
                </svg>
                <div className="absolute left-[8%] top-[69%] flex items-center gap-2 rounded-xl border border-white/10 bg-[#0b1c38]/80 px-3 py-2 text-[11px] font-medium text-blue-50 shadow-lg backdrop-blur">
                  <MapPin className="h-3.5 w-3.5 text-sky-300" />
                  Search routes
                </div>
                <div className="absolute left-[42%] top-[37%] flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-sky-200 shadow-xl backdrop-blur">
                  <TrainFront className="h-6 w-6" />
                </div>
                <div className="absolute bottom-5 right-5 rounded-xl border border-white/10 bg-[#0b1c38]/80 px-3.5 py-2.5 text-right shadow-lg backdrop-blur">
                  <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-blue-100/55">
                    One simple place
                  </div>
                  <div className="mt-1 text-sm font-semibold text-white">Search · Track · Go</div>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        <section aria-labelledby="favourites-heading">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
                <Heart className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 id="favourites-heading" className="text-[18px] font-semibold text-[#111827]">
                Favourite Trains
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">Keep the journeys you follow close.</p>
              </div>
            </div>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium tabular-nums text-[#64748B]">
              {favourites.length} saved
            </span>
          </div>

          {favourites.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white/65 px-5 py-8 text-center sm:flex-row sm:gap-4 sm:text-left">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-400">
                <Heart className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="mt-3 sm:mt-0">
                <p className="text-sm font-semibold text-slate-800">Your saved trains will live here</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Add a train to favourites to get back to its live journey faster.
                </p>
              </div>
              <Link
                href="/search"
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 sm:ml-auto sm:mt-0"
              >
                Find a train
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {favourites.map((fav) => (
                <FavouriteTrainCard
                  key={fav.id}
                  trainNumber={fav.trainNumber}
                  trainName={fav.trainName}
                  source={fav.source}
                  destination={fav.destination}
                  onRemove={() => removeFavourite(fav.trainNumber)}
                />
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="recent-heading">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 id="recent-heading" className="text-[18px] font-semibold text-[#111827]">
                Recent Searches
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">Pick up where you left off.</p>
              </div>
            </div>
            {recentSearches.length > 0 && (
              <button
                type="button"
                onClick={clearRecentSearches}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#DC2626] transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear all
              </button>
            )}
          </div>

          {recentSearches.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/80 bg-white/65 px-5 py-5 text-sm text-[#64748B]">
              <p className="font-medium text-slate-700">No recent journeys yet</p>
              <p className="mt-1 text-xs leading-5">
                Your recent train searches will show up here for quick access.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.04)]">
              {recentSearches.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-[#F8FAFC] transition-colors"
                >
                  <Link href={`/train/${item.trainNumber}`} className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-[13px] tabular-nums text-[#2563EB]">
                        {item.trainNumber}
                      </span>
                      <span className="truncate text-[14px] font-medium text-[#111827]">
                        {item.trainName}
                      </span>
                    </div>
                    <div className="text-xs text-[#64748B] truncate mt-0.5">
                      {item.source} → {item.destination}
                    </div>
                  </Link>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/train/${item.trainNumber}`}
                      className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#111827] hover:bg-[#F8FAFC]"
                    >
                      Open
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeRecentSearch(item.trainNumber)}
                      aria-label={`Remove ${item.trainNumber} from recent searches`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
