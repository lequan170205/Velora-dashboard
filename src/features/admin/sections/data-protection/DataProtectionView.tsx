import { CheckCircle2, CircleOff, RefreshCw, ShieldAlert, TriangleAlert } from 'lucide-react'

import {
  Badge,
  CountTileSkeleton,
  EmptyState,
  RowCardsSkeleton,
} from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import {
  REPLICATION_CHECK_GROUP_LABELS,
  type ReplicationAlertInput,
  type ReplicationCheckGroup,
  type ReplicationCheckResult,
} from '../../dataProtection'
import { useDataProtectionAlertsQuery } from '../../hooks/useDataProtectionAlertsQuery'

const GROUP_ORDER: readonly ReplicationCheckGroup[] = ['vector', 'standby', 'probe']

const formatTimestamp = (value: string) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

const SEVERITY_TONE: Record<ReplicationAlertInput['severity'], 'bad' | 'warn' | 'info'> = {
  critical: 'bad',
  warning: 'warn',
  info: 'info',
}

function ReplicationSummaryRail({
  summary,
}: {
  summary: { total: number; okCount: number; firingCount: number } | null
}) {
  const tiles = [
    {
      label: 'checks',
      value: summary?.total ?? null,
      tone: '',
    },
    {
      label: 'ok',
      value: summary?.okCount ?? null,
      tone: summary && summary.okCount === summary.total ? 'text-ok' : '',
    },
    {
      label: 'firing',
      value: summary?.firingCount ?? null,
      tone: summary?.firingCount ? 'text-bad' : '',
    },
  ]

  return (
    <div
      className="grid grid-cols-1 divide-y divide-line rounded-card border border-line bg-panel sm:grid-cols-3 sm:divide-x sm:divide-y-0"
      aria-label="Data protection check summary"
    >
      {tiles.map((tile) => (
        <div key={tile.label} className="flex flex-col gap-0.5 px-4 py-3">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-3">
            {tile.label}
          </span>
          <span
            className={cn(
              'font-mono text-xl font-semibold leading-none tabular-nums text-ink',
              tile.tone,
            )}
          >
            {tile.value ?? '—'}
          </span>
        </div>
      ))}
    </div>
  )
}

function FiringAlertDetails({ alert }: { alert: ReplicationAlertInput }) {
  const labelEntries = Object.entries(alert.labels).sort(([a], [b]) => a.localeCompare(b))
  const action = alert.annotations.action?.trim()

  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-control border border-bad-soft bg-bad-soft/25 px-3 py-2.5 text-[13px]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={SEVERITY_TONE[alert.severity]} className="uppercase">
            {alert.severity}
          </Badge>
          {alert.service && (
            <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-ink-2">
              {alert.service}
            </span>
          )}
          {alert.host && (
            <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-ink-2">
              {alert.host}
            </span>
          )}
        </div>
        {alert.activeAt && (
          <time
            dateTime={alert.activeAt}
            className="font-mono text-xs tabular-nums text-ink-3"
          >
            Since {formatTimestamp(alert.activeAt)}
          </time>
        )}
      </div>

      {alert.summary && <p className="font-semibold text-ink">{alert.summary}</p>}
      {alert.description && (
        <p className="leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
          {alert.description}
        </p>
      )}
      {action && (
        <p className="rounded-control bg-panel/70 px-2.5 py-2 text-xs text-ink-2 [overflow-wrap:anywhere]">
          <strong className="font-semibold text-ink">Suggested action: </strong>
          {action}
        </p>
      )}

      {(alert.value !== null || labelEntries.length > 0) && (
        <dl className="grid gap-x-5 gap-y-1 border-t border-bad-soft/60 pt-2 text-xs sm:grid-cols-2">
          {alert.value !== null && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-3">Alert value</dt>
              <dd className="font-mono tabular-nums text-ink">{alert.value}</dd>
            </div>
          )}
          {labelEntries.map(([key, value]) => (
            <div key={key} className="flex items-center justify-between gap-2">
              <dt className="font-mono text-ink-3">{key}</dt>
              <dd className="truncate font-mono text-ink" title={value}>
                {value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

function ReplicationCheckCard({ item }: { item: ReplicationCheckResult }) {
  const isFiring = item.status === 'FIRING'

  return (
    <article
      className={cn(
        'flex flex-col gap-2.5 rounded-card border bg-panel px-4 py-3.5',
        isFiring ? 'border-bad-soft' : 'border-line',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {isFiring ? (
              <ShieldAlert size={15} aria-hidden="true" className="shrink-0 text-bad" />
            ) : (
              <CheckCircle2 size={15} aria-hidden="true" className="shrink-0 text-ok" />
            )}
            <h4 className="text-sm font-semibold text-ink">{item.definition.title}</h4>
          </div>
          <code className="mt-1 inline-block rounded-control border border-line bg-raised px-2 py-0.5 font-mono text-[11px] text-ink-2">
            {item.definition.alertName}
          </code>
        </div>

        <Badge tone={isFiring ? 'bad' : 'good'} dot className="shrink-0">
          {item.status}
        </Badge>
      </div>

      <p className="text-[13px] leading-relaxed text-ink-2">
        {item.definition.description}
      </p>

      {isFiring && (
        <div className="flex flex-col gap-2">
          {item.firingAlerts.map((alert, index) => (
            <FiringAlertDetails
              key={`${alert.name}:${alert.activeAt ?? index}:${alert.host ?? 'all'}`}
              alert={alert}
            />
          ))}
        </div>
      )}
    </article>
  )
}

export function DataProtectionView() {
  const {
    checks,
    summary,
    lastRefreshedAt,
    error,
    initialLoading,
    refreshing,
    hasUsableData,
    isStale,
    refreshNow,
  } = useDataProtectionAlertsQuery()

  return (
    <section
      className="flex flex-col gap-4"
      aria-labelledby="data-protection-title"
      aria-busy={initialLoading}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 className="sr-only" id="data-protection-title">
          Data protection
        </h2>
        <p className="text-xs text-ink-3">
          Vector store cluster &amp; index database standby · derived from active alerts
        </p>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs lowercase tabular-nums text-ink-3">
            {lastRefreshedAt
              ? `${isStale ? 'stale · ' : ''}updated ${formatTimestamp(lastRefreshedAt)} · auto 30s`
              : error
                ? 'unavailable'
                : 'waiting for Prometheus'}
          </span>
          <button
            type="button"
            onClick={refreshNow}
            disabled={refreshing}
            aria-busy={refreshing}
            aria-label="Refresh data protection checks"
            title="Refresh data protection checks"
            className={cn(
              'inline-flex size-8 items-center justify-center rounded-control border border-line bg-raised text-ink-2',
              'transition-colors duration-150 hover:border-line-strong hover:bg-inset hover:text-ink',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
              'disabled:pointer-events-none disabled:opacity-50',
            )}
          >
            <RefreshCw
              size={14}
              aria-hidden="true"
              className={refreshing ? 'animate-spin' : undefined}
            />
          </button>
        </div>
      </div>

      {error && (
        <div
          role={isStale ? 'status' : 'alert'}
          className={cn(
            'flex items-start gap-2.5 rounded-card border px-4 py-3 text-[13px]',
            isStale
              ? 'border-warn-soft bg-warn-soft/50'
              : 'border-bad-soft bg-bad-soft/50',
          )}
        >
          <TriangleAlert
            size={16}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-warn"
          />
          <p className="leading-relaxed text-ink">
            <strong className="font-semibold">
              {isStale
                ? 'Refresh failed. Showing previously loaded check state.'
                : 'Data protection status is temporarily unavailable.'}
            </strong>{' '}
            {error}
          </p>
        </div>
      )}

      {initialLoading ? (
        <>
          <div
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
            aria-label="Loading data protection summary"
          >
            {Array.from({ length: 3 }, (_, index) => (
              <CountTileSkeleton key={index} />
            ))}
          </div>
          <RowCardsSkeleton cards={4} />
        </>
      ) : !hasUsableData && error ? (
        <EmptyState
          icon={CircleOff}
          role="alert"
          title="Data protection status is temporarily unavailable."
          description="Unable to query GET /monitoring/alerts. Try refreshing once monitoring-service is reachable."
        />
      ) : (
        <>
          <ReplicationSummaryRail summary={summary} />

          <div className="flex flex-col gap-5">
            {GROUP_ORDER.map((group) => {
              const groupChecks = checks.filter(
                (item) => item.definition.group === group,
              )
              return (
                <section
                  key={group}
                  aria-labelledby={`dp-group-${group}`}
                  className="flex flex-col gap-2.5"
                >
                  <h3
                    id={`dp-group-${group}`}
                    className="px-1 text-xs font-semibold uppercase tracking-wider text-ink-3"
                  >
                    {REPLICATION_CHECK_GROUP_LABELS[group]}
                  </h3>
                  <div
                    className={cn(
                      'grid grid-cols-1 gap-2.5',
                      group === 'probe' ? 'lg:grid-cols-2' : 'lg:grid-cols-3',
                    )}
                  >
                    {groupChecks.map((item) => (
                      <ReplicationCheckCard
                        key={item.definition.alertName}
                        item={item}
                      />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        </>
      )}

      <p className="px-1 text-xs leading-relaxed text-ink-3">
        Derived exclusively from active Prometheus alerts on{' '}
        <code className="font-mono">GET /monitoring/alerts</code> — each check reports{' '}
        <strong className="font-medium text-ink-2">OK</strong> when no matching alert is
        firing and <strong className="font-medium text-ink-2">FIRING</strong> with alert
        details when active.
      </p>
    </section>
  )
}
