'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { LiveTrackingView } from '@/components/train/LiveTrackingView';
import { useTrainRoute, useTrainStatus } from '@/hooks/useTrainTracking';

export default function TrainTrackingPage() {
  const params = useParams<{ trainId: string }>();
  const searchParams = useSearchParams();
  const trainNumber = (params.trainId ?? '').trim();
  const journeyDate = searchParams.get('date') || new Date().toISOString().slice(0, 10);

  const statusQuery = useTrainStatus(trainNumber, journeyDate);
  const routeQuery = useTrainRoute(trainNumber, journeyDate);

  const errorMessage = statusQuery.isError
    ? statusQuery.error instanceof Error
      ? statusQuery.error.message
      : 'Unable to load train tracking information.'
    : routeQuery.isError
      ? routeQuery.error instanceof Error
        ? routeQuery.error.message
        : 'Unable to load train route.'
      : null;

  return (
    <AppShell>
      <LiveTrackingView
        trainNumber={trainNumber}
        journeyDate={journeyDate}
        status={statusQuery.data}
        route={routeQuery.data}
        isLoading={statusQuery.isLoading || routeQuery.isLoading}
        isRefreshing={statusQuery.isFetching}
        errorMessage={errorMessage}
        onManualRefresh={() => {
          statusQuery.refetch();
          routeQuery.refetch();
        }}
      />
    </AppShell>
  );
}
