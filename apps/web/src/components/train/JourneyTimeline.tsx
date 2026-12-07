'use client';

import { CheckCircle2, Circle, Radio } from 'lucide-react';
import { formatDelayLabel, type RouteStation } from '@railgaadi/shared';

interface JourneyTimelineProps {
  stations: RouteStation[];
}

export function JourneyTimeline({ stations }: JourneyTimelineProps) {
  if (!stations.length) {
    return (
      <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-6 text-sm text-[#64748B]">
        Station timeline is currently unavailable.
      </div>
    );
  }

  return (
    <section
      aria-label="Chronological station timeline"
      className="rounded-[14px] border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]"
    >
      <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4">
        <div>
          <h2 className="text-[18px] font-semibold text-[#111827]">Station Timeline</h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Actual, estimated, and scheduled timings across {stations.length} stops
          </p>
        </div>
        <span className="text-xs font-medium text-[#64748B] tabular-nums">
          {stations.filter((s) => s.status === 'COMPLETED').length}/{stations.length} passed
        </span>
      </div>

      <ol className="divide-y divide-[#F1F5F9]">
        {stations.map((station) => {
          const isCompleted = station.status === 'COMPLETED';
          const isCurrent = station.status === 'CURRENT';

          const arrDisplay =
            station.actualArrival || station.estimatedArrival || station.scheduledArrival;
          const depDisplay =
            station.actualDeparture || station.estimatedDeparture || station.scheduledDeparture;

          return (
            <li
              key={`${station.stationCode}-${station.sequence}`}
              className={`flex items-start justify-between gap-4 px-5 py-3.5 transition-colors ${
                isCurrent ? 'bg-[#EFF6FF]/60' : 'hover:bg-[#F8FAFC]'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="mt-0.5 shrink-0">
                  {isCompleted ? (
                    <CheckCircle2 className="h-5 w-5 text-[#16A34A]" aria-label="Completed stop" />
                  ) : isCurrent ? (
                    <Radio className="h-5 w-5 text-[#2563EB] animate-pulse" aria-label="Current station" />
                  ) : (
                    <Circle className="h-5 w-5 text-[#CBD5E1]" aria-label="Upcoming stop" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[14px] text-[#111827]">
                      {station.stationName}
                    </span>
                    <span className="rounded-md border border-[#E5E7EB] bg-[#F8FAFC] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#64748B]">
                      {station.stationCode}
                    </span>
                    {isCurrent && (
                      <span className="rounded-full bg-[#2563EB] px-2 py-0.5 text-[11px] font-medium text-white">
                        Current
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B] tabular-nums">
                    <span>{station.distanceFromSourceKm} km</span>
                    {station.platform && <span>PF {station.platform}</span>}
                    {station.haltMinutes ? <span>{station.haltMinutes}m halt</span> : null}
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0 tabular-nums">
                <div className="text-[13px] font-semibold text-[#111827]">
                  {arrDisplay ? `Arr ${arrDisplay}` : `Dep ${depDisplay ?? '--'}`}
                </div>
                <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[11px]">
                  <span
                    className={`rounded px-1.5 py-0.5 font-medium ${
                      station.arrivalType === 'ACTUAL'
                        ? 'bg-emerald-50 text-[#16A34A]'
                        : 'bg-slate-100 text-[#64748B]'
                    }`}
                  >
                    {station.arrivalType === 'ACTUAL'
                      ? 'Actual'
                      : station.arrivalType === 'ESTIMATED'
                        ? 'Est.'
                        : 'Sched.'}
                  </span>
                  {typeof station.delayMinutes === 'number' && station.delayMinutes !== 0 && (
                    <span
                      className={
                        station.delayMinutes > 0 ? 'text-[#D97706]' : 'text-[#0284C7]'
                      }
                    >
                      {formatDelayLabel(station.delayMinutes)}
                    </span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
