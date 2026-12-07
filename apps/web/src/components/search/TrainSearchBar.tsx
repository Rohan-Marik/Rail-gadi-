'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Clock, Loader2, Search, TrainFront, X } from 'lucide-react';
import { validateTrainSearchQuery, type TrainSearchResult } from '@railgaadi/shared';
import { useTrainSearch } from '@/hooks/useTrainTracking';
import { useAppStore } from '@/stores/useAppStore';

interface TrainSearchBarProps {
  initialQuery?: string;
  size?: 'hero' | 'compact';
  onSubmitSearch?: (query: string) => void;
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const clean = query.trim();
  if (!clean) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(clean.toLowerCase());
  if (idx === -1) return <>{text}</>;

  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-blue-100 text-[#1D4ED8] rounded px-0.5 font-semibold">
        {text.slice(idx, idx + clean.length)}
      </mark>
      {text.slice(idx + clean.length)}
    </>
  );
}

export function TrainSearchBar({
  initialQuery = '',
  size = 'hero',
  onSubmitSearch,
}: TrainSearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [validationError, setValidationError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { recentSearches, addRecentSearch } = useAppStore();
  const { data: suggestions = [], isFetching, isError, error } = useTrainSearch(query);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const showRecent = open && query.trim().length < 2 && recentSearches.length > 0;
  const showSuggestions = open && query.trim().length >= 2;
  const visibleCount = showSuggestions
    ? suggestions.length
    : showRecent
      ? recentSearches.length
      : 0;

  const navigateToTrain = (item: {
    trainNumber: string;
    trainName: string;
    source: string;
    destination: string;
  }) => {
    addRecentSearch({
      trainNumber: item.trainNumber,
      trainName: item.trainName,
      source: item.source,
      destination: item.destination,
    });
    setOpen(false);
    router.push(`/train/${item.trainNumber}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0) {
      if (showSuggestions && suggestions[activeIndex]) {
        navigateToTrain(suggestions[activeIndex]);
        return;
      }
      if (showRecent && recentSearches[activeIndex]) {
        navigateToTrain(recentSearches[activeIndex]);
        return;
      }
    }

    const validation = validateTrainSearchQuery(query);
    if (!validation.valid) {
      setValidationError(validation.error ?? 'Invalid search input');
      return;
    }

    setValidationError(null);
    setOpen(false);
    if (onSubmitSearch) {
      onSubmitSearch(validation.normalized);
    } else {
      router.push(`/search?q=${encodeURIComponent(validation.normalized)}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!visibleCount) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % visibleCount);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? visibleCount - 1 : prev - 1));
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSubmit} role="search" aria-label="Search trains">
        <label htmlFor="train-search-input" className="sr-only">
          Train number or name
        </label>
        <div
          className={`flex items-center gap-2 rounded-[14px] border bg-white transition-all ${
            open
              ? 'border-[#2563EB] ring-4 ring-blue-500/10'
              : 'border-[#E5E7EB] hover:border-[#CBD5E1]'
          } ${
            size === 'hero'
              ? 'px-4 py-3 shadow-[0_8px_24px_rgba(15,23,42,0.08)]'
              : 'px-3.5 py-2 shadow-[0_1px_3px_rgba(15,23,42,0.05)]'
          }`}
        >
          <Search className="h-5 w-5 text-[#64748B] shrink-0" aria-hidden="true" />
          <input
            id="train-search-input"
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setValidationError(null);
              setActiveIndex(-1);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Enter train name or number..."
            autoComplete="off"
            aria-expanded={showSuggestions || showRecent}
            aria-controls="train-search-listbox"
            className={`w-full bg-transparent text-[#111827] placeholder:text-[#94A3B8] focus:outline-none ${
              size === 'hero' ? 'text-[15px]' : 'text-[14px]'
            }`}
          />

          {isFetching && (
            <Loader2
              className="h-4 w-4 animate-spin text-[#2563EB] shrink-0"
              aria-label="Searching trains"
            />
          )}

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setValidationError(null);
                setActiveIndex(-1);
              }}
              aria-label="Clear search"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#111827]"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          <button
            type="submit"
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] transition-colors shrink-0 cursor-pointer"
          >
            <span>Track</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {validationError && (
          <p role="alert" className="mt-2 text-xs font-medium text-[#DC2626]">
            {validationError}
          </p>
        )}
      </form>

      {/* Dropdown: Live Suggestions or Recent Searches */}
      {(showSuggestions || showRecent) && (
        <div
          id="train-search-listbox"
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-[14px] border border-[#E5E7EB] bg-white shadow-[0_16px_48px_rgba(15,23,42,0.12)]"
        >
          {showRecent && (
            <div className="p-2">
              <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                Recent Searches
              </div>
              {recentSearches.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={activeIndex === idx}
                  onClick={() => navigateToTrain(item)}
                  className={`w-full flex items-center justify-between gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    activeIndex === idx ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Clock className="h-4 w-4 text-[#94A3B8] shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[13px] tabular-nums text-[#2563EB]">
                          {item.trainNumber}
                        </span>
                        <span className="truncate text-[14px] font-medium text-[#111827]">
                          {item.trainName}
                        </span>
                      </div>
                      <div className="text-xs text-[#64748B] truncate">
                        {item.source} → {item.destination}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#94A3B8] shrink-0" />
                </button>
              ))}
            </div>
          )}

          {showSuggestions && (
            <div className="p-2">
              {isError ? (
                <div className="px-3 py-4 text-sm text-[#DC2626]">
                  {error instanceof Error
                    ? error.message
                    : 'Unable to reach train search right now. Please try again.'}
                </div>
              ) : suggestions.length === 0 && !isFetching ? (
                <div className="px-3 py-4 text-sm text-[#64748B]">
                  No trains found matching &ldquo;{query.trim()}&rdquo;. Try another train number or name.
                </div>
              ) : (
                suggestions.map((train: TrainSearchResult, idx: number) => (
                  <button
                    key={train.trainNumber}
                    type="button"
                    role="option"
                    aria-selected={activeIndex === idx}
                    onClick={() => navigateToTrain(train)}
                    className={`w-full flex items-center justify-between gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      activeIndex === idx ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-[#2563EB] shrink-0">
                        <TrainFront className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[13px] tabular-nums text-[#2563EB]">
                            <HighlightMatch text={train.trainNumber} query={query} />
                          </span>
                          <span className="truncate text-[14px] font-medium text-[#111827]">
                            <HighlightMatch text={train.trainName} query={query} />
                          </span>
                        </div>
                        <div className="text-xs text-[#64748B] truncate">
                          {train.source} ({train.sourceCode}) → {train.destination} ({train.destinationCode})
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#94A3B8] shrink-0" />
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
