'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Search, TrainFront } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { TrainSearchBar } from '@/components/search/TrainSearchBar';
import { useTrainSearch } from '@/hooks/useTrainTracking';
import { useAppStore } from '@/stores/useAppStore';

function SearchResultsContent() {
  const router = useRouter();
  const params = useSearchParams();
  const query = params.get('q') ?? '';
  const { addRecentSearch } = useAppStore();
  const { data: results = [], isLoading, isError, error } = useTrainSearch(query);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 md:px-6 md:py-9 lg:px-8">
      <section className="rounded-[26px] border border-white/90 bg-white/80 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.06)] backdrop-blur sm:p-8">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
            <Search className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.17em] text-blue-600">
              Train discovery
            </div>
            <h1 className="mt-1 text-[26px] font-bold tracking-tight text-[#111827] sm:text-[30px]">
              Find your train
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-[#64748B]">
              Search Indian Railways by train number or name and explore the journey.
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl bg-slate-50/80 p-1.5 sm:p-2">
          <TrainSearchBar
            initialQuery={query}
            size="compact"
            onSubmitSearch={(nextQ) => router.push(`/search?q=${encodeURIComponent(nextQ)}`)}
          />
        </div>
        <p className="mt-3 flex items-center gap-2 pl-1 text-xs text-slate-500">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          Find a train to view its live route and journey details.
        </p>
      </section>

      {!query.trim() ? (
        <div className="flex flex-col items-center rounded-[22px] border border-dashed border-slate-200 bg-white/55 px-5 py-10 text-center sm:py-12">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-600 ring-1 ring-blue-100/80">
            <TrainFront className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-800">Ready to explore?</h2>
          <p className="mt-1.5 max-w-sm text-sm leading-6 text-slate-500">
            Enter a train name or number above to discover its route and journey information.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
              Search by train name
            </span>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
              Search by train number
            </span>
          </div>
        </div>
      ) : isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-slate-200/80 bg-white/70"
            />
          ))}
        </div>
      ) : isError ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50/90 p-5 text-sm text-[#DC2626] shadow-sm">
          {error instanceof Error ? error.message : 'Unable to search trains right now.'}
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-[22px] border border-slate-200/80 bg-white/65 px-5 py-10 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Search className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-sm font-semibold text-slate-800">No matching trains</h2>
          <p className="mt-1.5 text-sm text-[#64748B]">
            No trains matched &ldquo;{query}&rdquo;. Try a different train number or name.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {results.map((train) => (
            <div
              key={train.trainNumber}
              className="group flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_12px_28px_rgba(15,23,42,0.08)] sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 items-start gap-3.5">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-600 ring-1 ring-blue-100/80">
                  <TrainFront className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold tabular-nums text-[#2563EB]">
                        {train.trainNumber}
                    </span>
                      <h2 className="text-[15px] font-semibold text-[#111827]">{train.trainName}</h2>
                      {train.trainType && (
                        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-[#64748B]">
                          {train.trainType}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-[#64748B]">
                      {train.source} ({train.sourceCode}) → {train.destination} ({train.destinationCode})
                    </p>
                    {train.runningDays && (
                      <p className="mt-1.5 text-xs text-[#94A3B8]">
                        Runs: {train.runningDays.join(', ')}
                      </p>
                    )}
                </div>
              </div>

              <Link
                href={`/train/${train.trainNumber}`}
                onClick={() =>
                  addRecentSearch({
                    trainNumber: train.trainNumber,
                    trainName: train.trainName,
                    source: train.source,
                    destination: train.destination,
                  })
                }
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(37,99,235,0.2)] transition-all hover:bg-[#1D4ED8] hover:shadow-[0_6px_16px_rgba(37,99,235,0.28)]"
              >
                <span>View Journey</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="p-8 text-sm text-[#64748B]">Loading search…</div>}>
        <SearchResultsContent />
      </Suspense>
    </AppShell>
  );
}
