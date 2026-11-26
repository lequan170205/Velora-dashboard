export type ReplicationCheckGroup = 'vector' | 'standby' | 'probe'

export type ReplicationCheckDefinition = {
  alertName: string
  group: ReplicationCheckGroup
  title: string
  description: string
}

export type ReplicationAlertInput = {
  name: string
  state: 'pending' | 'firing'
  severity: 'critical' | 'warning' | 'info'
  service: string
  host?: string | null
  activeAt: string | null
  value: number | null
  summary: string
  description: string
  labels: Record<string, string>
  annotations: Record<string, string>
}

export type ReplicationCheckStatus = 'OK' | 'FIRING'

export type ReplicationCheckResult = {
  definition: ReplicationCheckDefinition
  status: ReplicationCheckStatus
  firingAlerts: ReplicationAlertInput[]
}

export type ReplicationSummary = {
  total: number
  okCount: number
  firingCount: number
}

export const REPLICATION_CHECK_GROUP_LABELS: Record<ReplicationCheckGroup, string> = {
  vector: 'Vector store cluster',
  standby: 'Index database standby',
  probe: 'Replication probe',
}

export const REPLICATION_CHECKS: readonly ReplicationCheckDefinition[] = [
  {
    alertName: 'VeloraQdrantNodeUnreachable',
    group: 'vector',
    title: 'Vector node reachability',
    description:
      'Verifies that every Qdrant node in the vector store cluster answers cluster health checks.',
  },
  {
    alertName: 'VeloraQdrantReplicaNotActive',
    group: 'vector',
    title: 'Vector shard replica state',
    description:
      'Verifies that every Qdrant collection shard replica is active and serving reads and writes.',
  },
  {
    alertName: 'VeloraQdrantClusterPeerMissing',
    group: 'vector',
    title: 'Vector cluster peer membership',
    description:
      'Verifies that all expected Qdrant peer nodes remain present in the cluster consensus ring.',
  },
  {
    alertName: 'VeloraIndexingStandbyNotStreaming',
    group: 'standby',
    title: 'Standby streaming connection',
    description:
      'Verifies that the index database standby is actively streaming write-ahead log (WAL) updates from the primary.',
  },
  {
    alertName: 'VeloraIndexingStandbyReplayLag',
    group: 'standby',
    title: 'Standby replay lag',
    description:
      'Verifies that WAL replay on the index database standby keeps pace with the primary without excessive delay.',
  },
  {
    alertName: 'VeloraIndexingSlotWalRetention',
    group: 'standby',
    title: 'Replication slot WAL retention',
    description:
      'Verifies that the primary replication slot is not retaining excessive unconsumed WAL segments.',
  },
  {
    alertName: 'VeloraReplicationProbeFailing',
    group: 'probe',
    title: 'Replication probe execution',
    description:
      'Verifies that the end-to-end replication health probe is completing successfully.',
  },
  {
    alertName: 'VeloraReplicationProbeStale',
    group: 'probe',
    title: 'Replication probe freshness',
    description:
      'Verifies that the replication health probe has reported a fresh result within the expected interval.',
  },
] as const

/** Map live GET /monitoring/alerts entries onto the fixed replication checks. */
export const mapAlertsToReplicationChecks = (
  alerts: readonly ReplicationAlertInput[],
): ReplicationCheckResult[] => {
  const firingByName = new Map<string, ReplicationAlertInput[]>()

  for (const alert of alerts) {
    if (alert.state !== 'firing') continue
    const list = firingByName.get(alert.name)
    if (list) {
      list.push(alert)
    } else {
      firingByName.set(alert.name, [alert])
    }
  }

  return REPLICATION_CHECKS.map((definition) => {
    const firingAlerts = firingByName.get(definition.alertName) ?? []
    return {
      definition,
      status: firingAlerts.length > 0 ? 'FIRING' : 'OK',
      firingAlerts,
    }
  })
}

/** Summarize OK vs FIRING counts across all configured replication checks. */
export const summarizeReplicationChecks = (
  results: readonly ReplicationCheckResult[],
): ReplicationSummary => {
  const firingCount = results.filter((item) => item.status === 'FIRING').length
  return {
    total: results.length,
    okCount: results.length - firingCount,
    firingCount,
  }
}
