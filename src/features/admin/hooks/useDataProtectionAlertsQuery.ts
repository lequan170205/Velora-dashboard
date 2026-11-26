import { useQuery } from '@tanstack/react-query'

import { fetchMonitoringAlerts } from '@/features/monitoring/alertsApi'
import {
  mapAlertsToReplicationChecks,
  summarizeReplicationChecks,
} from '../dataProtection'

export const DATA_PROTECTION_REFRESH_INTERVAL_MS = 30_000

export function useDataProtectionAlertsQuery(enabled = true) {
  const query = useQuery({
    queryKey: ['admin', 'data-protection', 'alerts'],
    queryFn: ({ signal }) => fetchMonitoringAlerts(signal),
    refetchInterval: DATA_PROTECTION_REFRESH_INTERVAL_MS,
    staleTime: DATA_PROTECTION_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
    gcTime: 0,
    enabled,
  })

  const hasUsableData = query.data !== undefined
  const checks = hasUsableData ? mapAlertsToReplicationChecks(query.data.alerts) : []
  const summary = hasUsableData ? summarizeReplicationChecks(checks) : null

  return {
    response: query.data ?? null,
    checks,
    summary,
    lastRefreshedAt: query.data?.generatedAt ?? (query.dataUpdatedAt ? new Date(query.dataUpdatedAt).toISOString() : null),
    error: query.isError ? query.error.message : null,
    initialLoading: query.isPending,
    refreshing: query.isFetching && hasUsableData,
    hasUsableData,
    isStale: hasUsableData && query.isError,
    refreshNow: () => void query.refetch(),
  }
}
