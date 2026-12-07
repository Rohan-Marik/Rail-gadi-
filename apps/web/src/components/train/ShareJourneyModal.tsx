'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, Loader2, Share2, X } from 'lucide-react';
import { createShareApi } from '@/services/api';

interface ShareJourneyModalProps {
  open: boolean;
  onClose: () => void;
  trainNumber: string;
  trainName: string;
  journeyDate: string;
}

export function ShareJourneyModal({
  open,
  onClose,
  trainNumber,
  trainName,
  journeyDate,
}: ShareJourneyModalProps) {
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) {
      setShareUrl(null);
      setError(null);
      setCopied(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    createShareApi({ trainNumber, journeyDate })
      .then((record) => {
        if (cancelled) return;
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        setShareUrl(`${origin}/share/${record.shareId}`);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Unable to create share link.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, trainNumber, journeyDate]);

  if (!open) return null;

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="w-full max-w-md rounded-[20px] border border-[#E5E7EB] bg-white p-6 shadow-[0_16px_48px_rgba(15,23,42,0.12)]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="share-modal-title" className="text-[18px] font-semibold text-[#111827]">
                Share Live Journey
              </h2>
              <p className="text-xs text-[#64748B]">
                {trainNumber} · {trainName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#111827]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-[13px] text-[#64748B] leading-relaxed">
          Anyone with this read-only link can follow live status and route progress for{' '}
          <span className="font-medium text-[#111827] tabular-nums">{journeyDate}</span>. No
          personal account data is shared.
        </p>

        <div className="mt-4">
          {loading ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-3 text-sm text-[#64748B]">
              <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
              <span>Generating secure share link…</span>
            </div>
          ) : error ? (
            <div className="rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-[#DC2626]">
              {error}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl ?? ''}
                aria-label="Shareable journey URL"
                className="w-full rounded-[10px] border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2.5 text-[13px] text-[#111827] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
