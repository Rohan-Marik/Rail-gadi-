'use client';

import { AlertTriangle, CheckCircle2, Clock, Flag, HelpCircle } from 'lucide-react';
import { getStatusMeta, type RunningStatusCode } from '@railgaadi/shared';

interface RunningStatusBadgeProps {
  status: RunningStatusCode;
  labelOverride?: string;
  size?: 'sm' | 'md';
}

const toneClasses: Record<string, string> = {
  success: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
  warning: 'bg-amber-50 text-[#D97706] border-amber-200',
  danger: 'bg-red-50 text-[#DC2626] border-red-200',
  info: 'bg-sky-50 text-[#0284C7] border-sky-200',
  neutral: 'bg-slate-100 text-[#64748B] border-[#E5E7EB]',
};

export function RunningStatusBadge({
  status,
  labelOverride,
  size = 'md',
}: RunningStatusBadgeProps) {
  const meta = getStatusMeta(status);
  const text = labelOverride ?? meta.label;
  const iconClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  const Icon =
    meta.iconName === 'check'
      ? CheckCircle2
      : meta.iconName === 'clock'
        ? Clock
        : meta.iconName === 'alert'
          ? AlertTriangle
          : meta.iconName === 'flag'
            ? Flag
            : HelpCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium tabular-nums ${
        toneClasses[meta.tone]
      } ${size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-[13px]'}`}
    >
      <Icon className={iconClass} aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
