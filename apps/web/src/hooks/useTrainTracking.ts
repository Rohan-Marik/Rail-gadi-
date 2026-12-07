'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { validateTrainSearchQuery } from '@railgaadi/shared';
import {
  getStationWeatherApi,
  getTrainRouteApi,
  getTrainStatusApi,
  searchTrainsApi,
} from '@/services/api';

export function useDebouncedValue<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export function usePageVisibility(): boolean {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const onVis = () => setVisible(document.visibilityState === 'visible');
    onVis();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  return visible;
}

export function useTrainSearch(rawQuery: string) {
  const debounced = useDebouncedValue(rawQuery, 250);
  const validation = validateTrainSearchQuery(debounced);

  return useQuery({
    queryKey: ['trains', 'search', validation.normalized],
    queryFn: () => searchTrainsApi(validation.normalized),
    enabled: validation.valid,
    staleTime: 5 * 60 * 1000,
  });
}

export function useTrainStatus(trainNumber: string, journeyDate?: string) {
  const isVisible = usePageVisibility();

  return useQuery({
    queryKey: ['trains', 'status', trainNumber, journeyDate ?? 'today'],
    queryFn: () => getTrainStatusApi(trainNumber, journeyDate),
    enabled: Boolean(trainNumber),
    staleTime: 15_000,
    // Auto refresh every 35 seconds when page is visible; pause when hidden (FR-006)
    refetchInterval: isVisible ? 35_000 : false,
    refetchIntervalInBackground: false,
  });
}

export function useTrainRoute(trainNumber: string, journeyDate?: string) {
  return useQuery({
    queryKey: ['trains', 'route', trainNumber, journeyDate ?? 'today'],
    queryFn: () => getTrainRouteApi(trainNumber, journeyDate),
    enabled: Boolean(trainNumber),
    staleTime: 60 * 60 * 1000,
  });
}

export function useStationWeather(stationCode?: string, forecast = false) {
  return useQuery({
    queryKey: ['weather', 'station', stationCode, forecast],
    queryFn: () => getStationWeatherApi(stationCode!, forecast),
    enabled: Boolean(stationCode),
    staleTime: forecast ? 30 * 60 * 1000 : 10 * 60 * 1000,
  });
}
