'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import { LiveTrackingView } from '@/components/train/LiveTrackingView';
import { getSharedJourneyApi } from '@/services/api';

export default function SharedJourneyPage() {
  const params = useParams<{ shareId: string }>();
  const shareId = (params.shareId ?? '').trim();

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['share', shareId],
    queryFn: () => getSharedJourneyApi(shareId),
    enabled: Boolean(shareId),
    refetchInterval: 35_000,
    refetchIntervalInBackground: false,
  });

  const errorMessage = isError
    ? error instanceof Error
      ? error.message
      : 'Shared journey link is unavailable or expired.'
    : null;

  return (
    <AppShell>
      <LiveTrackingView
        trainNumber={data?.share.trainNumber ?? ''}
        journeyDate={data?.share.journeyDate ?? new Date().toISOString().slice(0, 10)}
        status={data?.status}
        route={data?.route}
        isLoading={isLoading}
        isRefreshing={isFetching}
        errorMessage={errorMessage}
        onManualRefresh={() => refetch()}
        readOnlyShare
      />
    </AppShell>
  );
}
