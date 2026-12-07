'use client';

import { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  ArrowLeft,
  Clock,
  CloudSun,
  Heart,
  MapPin,
  RefreshCw,
  Share2,
  TrainFront,
  Wind,
} from 'lucide-react';
import { formatDelayLabel, type TrainRoute, type TrainStatus } from '@railgaadi/shared';
import { RunningStatusBadge } from '@/components/ui/RunningStatusBadge';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { JourneyTimeline } from '@/components/train/JourneyTimeline';
import { ShareJourneyModal } from '@/components/train/ShareJourneyModal';
import { useStationWeather } from '@/hooks/useTrainTracking';
import { useAppStore } from '@/stores/useAppStore';

// Dynamic import for MapLibre GL JS (FR-Performance)
const JourneyMap = dynamic(
  () => import('@/components/map/JourneyMap').then((mod) => mod.JourneyMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[420px] sm:h-[500px] lg:h-[580px] w-full rounded-[18px] bg-[#111827] animate-pulse flex items-center justify-center text-xs text-slate-400">
        Initializing dark railway map…
      </div>
    ),
  },
);

interface LiveTrackingViewProps {
  trainNumber: string;
  journeyDate: string;
  status?: TrainStatus;
  route?: TrainRoute;
  isLoading: boolean;
  isRefreshing?: boolean;
  errorMessage?: string | null;
  onManualRefresh?: () => void;
  readOnlyShare?: boolean;
}

function formatTimeStamp(iso?: string): string {
  if (!iso) return '--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--';
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function LiveTrackingView({
  trainNumber,
  journeyDate,
  status,
  route,
  isLoading,
  isRefreshing,
  errorMessage,
  onManualRefresh,
  readOnlyShare = false,
}: LiveTrackingViewProps) {
  const [shareOpen, setShareOpen] = useState(false);
  const { favourites, addFavourite, removeFavourite } = useAppStore();
  const isFav = favourites.some((f) => f.trainNumber === trainNumber);

  const currentStationCode = status?.currentStation?.stationCode ?? route?.sourceStationCode;
  const nextStationCode = status?.nextStation?.stationCode;
  const { data: currentWeather } = useStationWeather(currentStationCode, false);
  const { data: nextWeather } = useStationWeather(nextStationCode, true);

  if (errorMessage) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-[18px] border border-[#E5E7EB] bg-white p-8 text-center shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
          <p className="text-base font-semibold text-[#111827]">{errorMessage}</p>
          <p className="mt-1 text-sm text-[#64748B]">
            Verify the train number or try again in a moment.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#111827] hover:bg-[#F8FAFC]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
            {onManualRefresh && (
              <button
                type="button"
                onClick={onManualRefresh}
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8] cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                Retry
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const trainName = status?.trainName ?? route?.trainName ?? `Train ${trainNumber}`;
  const sourceName = route?.sourceStationName ?? 'Origin';
  const destName = route?.destinationStationName ?? 'Destination';

  const handleToggleFavourite = () => {
    if (isFav) {
      removeFavourite(trainNumber);
    } else {
      addFavourite({
        trainNumber,
        trainName,
        source: sourceName,
        destination: destName,
      });
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 md:px-6 lg:px-8 py-6 space-y-6">
      {/* Journey Header */}
      <div className="rounded-[18px] border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              {!readOnlyShare && (
                <Link
                  href="/"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#111827]"
                  aria-label="Back to dashboard"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-[13px] font-bold tabular-nums text-[#2563EB]">
                <TrainFront className="h-3.5 w-3.5" aria-hidden="true" />
                {trainNumber}
              </span>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827]">
                {trainName}
              </h1>
              {readOnlyShare && (
                <span className="rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-medium text-[#64748B]">
                  Shared live view
                </span>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-[#64748B]">
              <span className="font-medium text-[#111827]">
                {sourceName} ({route?.sourceStationCode ?? '—'}) → {destName} (
                {route?.destinationStationCode ?? '—'})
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
              {status?.lastUpdatedAt && (
                <span className="inline-flex items-center gap-1 text-xs tabular-nums text-[#64748B]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Updated {formatTimeStamp(status.lastUpdatedAt)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!readOnlyShare && (
              <>
                <button
                  type="button"
                  onClick={handleToggleFavourite}
                  aria-pressed={isFav}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-medium transition-colors cursor-pointer ${
                    isFav
                      ? 'border-rose-200 bg-rose-50 text-rose-600'
                      : 'border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-500' : ''}`} />
                  <span>{isFav ? 'Saved' : 'Save'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#E5E7EB] bg-white px-3 text-[13px] font-medium text-[#111827] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                >
                  <Share2 className="h-4 w-4 text-[#64748B]" />
                  <span>Share</span>
                </button>
              </>
            )}

            {onManualRefresh && (
              <button
                type="button"
                onClick={onManualRefresh}
                disabled={isRefreshing}
                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[#2563EB] px-3.5 text-[13px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            )}
          </div>
        </div>

        {/* Stale Data Banner */}
        {status?.isStale && (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-[#D97706]">
            Last updated at {formatTimeStamp(status.lastUpdatedAt)}. Upstream data may be delayed.
          </div>
        )}
      </div>

      {/* Two-column Tracking Layout (Design.md Section 8) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Workspace (~66% width on desktop) */}
        <div className="lg:col-span-8 space-y-6">
          <JourneyMap route={route} status={status} isLoading={isLoading} />
          <JourneyTimeline stations={route?.stations ?? []} />
        </div>

        {/* Right Contextual Information Panel (~34% width) */}
        <aside className="lg:col-span-4 space-y-4">
          {/* Journey Progress Card */}
          <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Journey Progress
              </span>
              {status?.progressIsEstimated && (
                <span className="rounded-full bg-[#F8FAFC] border border-[#E5E7EB] px-2 py-0.5 text-[11px] text-[#64748B]">
                  Estimated
                </span>
              )}
            </div>

            <div className="mt-2 flex items-baseline justify-between">
              <div className="text-[30px] font-bold tracking-tight text-[#111827] tabular-nums">
                <AnimatedCounter value={status?.progressPercentage ?? 0} decimals={1} suffix="%" />
              </div>
              <div className="text-xs text-[#64748B] tabular-nums">
                {status?.totalDistanceKm ?? route?.totalDistanceKm ?? 0} km total
              </div>
            </div>

            <div
              className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]"
              role="progressbar"
              aria-valuenow={Math.round(status?.progressPercentage ?? 0)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-[#16A34A] transition-all duration-500"
                style={{ width: `${Math.min(100, status?.progressPercentage ?? 0)}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 pt-3 border-t border-[#F1F5F9]">
              <div>
                <div className="text-[11px] font-medium text-[#64748B]">Distance Covered</div>
                <div className="mt-0.5 text-[15px] font-semibold text-[#111827] tabular-nums">
                  <AnimatedCounter value={status?.distanceCoveredKm ?? 0} decimals={1} suffix=" km" />
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-[#64748B]">Remaining</div>
                <div className="mt-0.5 text-[15px] font-semibold text-[#111827] tabular-nums">
                  <AnimatedCounter
                    value={status?.distanceRemainingKm ?? 0}
                    decimals={1}
                    suffix=" km"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Current Station Card */}
          <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Current / Last Passed Station</span>
            </div>
            {status?.currentStation ? (
              <div className="mt-2.5">
                <div className="text-[18px] font-semibold text-[#111827]">
                  {status.currentStation.stationName}{' '}
                  <span className="text-sm font-medium text-[#64748B] tabular-nums">
                    ({status.currentStation.stationCode})
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-[#64748B] tabular-nums">
                  <div>
                    <span className="block text-[11px] text-[#94A3B8]">Scheduled</span>
                    <span className="font-medium text-[#111827]">
                      {status.currentStation.scheduledArrival ??
                        status.currentStation.scheduledDeparture ??
                        '--'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-[#94A3B8]">Actual / Est.</span>
                    <span className="font-medium text-[#111827]">
                      {status.currentStation.actualArrival ??
                        status.currentStation.estimatedDeparture ??
                        '--'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-[#64748B]">Loading station status…</p>
            )}
          </div>

          {/* Next Station ETA Card */}
          <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Next Station ETA
            </div>
            {status?.nextStation ? (
              <div className="mt-2.5">
                <div className="text-[18px] font-semibold text-[#111827]">
                  {status.nextStation.stationName}{' '}
                  <span className="text-sm font-medium text-[#64748B] tabular-nums">
                    ({status.nextStation.stationCode})
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-xs tabular-nums">
                  <div>
                    <span className="block text-[11px] text-[#94A3B8]">Scheduled</span>
                    <span className="font-medium text-[#111827]">
                      {status.nextStation.scheduledArrival ?? '--'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-[#94A3B8]">Estimated</span>
                    <span className="font-semibold text-[#2563EB]">
                      {status.nextStation.estimatedArrival ?? '--'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-[#94A3B8]">Distance</span>
                    <span className="font-medium text-[#111827]">
                      {Math.max(
                        0,
                        Math.round(
                          status.nextStation.distanceFromSourceKm - status.distanceCoveredKm,
                        ),
                      )}{' '}
                      km
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-[#64748B]">
                {status ? 'Approaching final destination.' : 'Loading upcoming station…'}
              </p>
            )}
          </div>

          {/* Weather Glance Card (Independent, gracefully isolated) */}
          <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <CloudSun className="h-4 w-4 text-[#0284C7]" aria-hidden="true" />
                <span>Station Weather</span>
              </div>
              <span className="text-[11px] text-[#94A3B8]">Travel Companion</span>
            </div>

            {currentWeather ? (
              <div className="mt-3 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs text-[#64748B]">
                      Current · {currentWeather.locationName ?? currentStationCode}
                    </div>
                    <div className="text-sm font-medium text-[#111827]">
                      {currentWeather.condition}
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-[#111827] tabular-nums">
                    {currentWeather.temperature}°C
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs text-[#64748B] tabular-nums">
                  <span>Humidity {currentWeather.humidity}%</span>
                  <span className="inline-flex items-center gap-1">
                    <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                    {currentWeather.windSpeed} km/h
                  </span>
                </div>

                {nextWeather && (
                  <div className="pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
                    <span className="text-[#64748B]">
                      Forecast @ {nextWeather.locationName ?? nextStationCode}
                    </span>
                    <span className="font-semibold text-[#111827] tabular-nums">
                      {nextWeather.temperature}°C · {nextWeather.condition}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#64748B]">
                Weather information is currently unavailable.
              </p>
            )}
          </div>

          {/* Data Source & Attribution Notice (FR-002 / Section 15.1) */}
          {status && (
            <div className="rounded-[14px] border border-[#E5E7EB] bg-[#F8FAFC] p-4 text-[11px] text-[#64748B] space-y-1">
              <div className="font-semibold text-[#111827]">Data Transparency</div>
              <p>Provider: {status.providerName}</p>
              <p>
                Position source:{' '}
                <span className="font-medium text-[#111827]">
                  {status.position?.label ?? 'Unavailable'}
                </span>
              </p>
              <p className="tabular-nums">Retrieved: {formatTimeStamp(status.retrievedAt)}</p>
            </div>
          )}
        </aside>
      </div>

      <ShareJourneyModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        trainNumber={trainNumber}
        trainName={trainName}
        journeyDate={journeyDate}
      />
    </div>
  );
}
