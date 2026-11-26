import { useMutation } from '@tanstack/react-query'
import {
  ChevronLeft,
  ChevronRight,
  CircleOff,
  RefreshCw,
  Search,
  ShieldBan,
  ShieldCheck,
  TriangleAlert,
  Users as UsersIcon,
  X,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { useAuth } from '@/app/providers/auth'
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Label,
  SkeletonRows,
} from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import { banUser, unbanUser } from '../../api'
import { AdminToast, type AdminToastItem } from '../../components/AdminToast'
import { BanUserDialog } from '../../components/BanUserDialog'
import { UnbanUserDialog } from '../../components/UnbanUserDialog'
import { UserDetailDrawer } from '../../components/UserDetailDrawer'
import { useUsersQuery } from '../../hooks/useUsersQuery'
import {
  getAvatarInitial,
  getUserBanRestriction,
  type AdminUser,
} from '../../model'

const formatDate = (value: string | null) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function UsersView() {
  const { user: currentAdmin } = useAuth()
  const {
    page,
    setPage,
    searchInput,
    debouncedSearch,
    updateSearch,
    applySearchImmediately,
    users,
    meta,
    error,
    initialLoading,
    refreshing,
    searching,
    hasUsableData,
    isStale,
    lastUpdatedAt,
    refreshNow,
    recordBanResult,
  } = useUsersQuery()

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [banTarget, setBanTarget] = useState<AdminUser | null>(null)
  const [unbanTarget, setUnbanTarget] = useState<AdminUser | null>(null)
  const [dialogError, setDialogError] = useState<string | null>(null)
  const [toast, setToast] = useState<AdminToastItem | null>(null)

  const selectedUser = users.find((item) => item.id === selectedUserId) ?? null

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 5_000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const showToast = (tone: 'good' | 'bad', title: string, description?: string) => {
    setToast({ id: Date.now(), tone, title, description })
  }

  const banMutation = useMutation({
    mutationFn: ({ user, reason }: { user: AdminUser; reason: string }) =>
      banUser({ id: user.id, reason }),
    onSuccess: (result, variables) => {
      recordBanResult(variables.user.id, {
        status: 'BANNED',
        banReason: variables.reason,
        bannedAt: new Date().toISOString(),
        bannedBy: currentAdmin?.id ?? null,
      })
      setDialogError(null)
      setBanTarget(null)
      showToast(
        'good',
        result.message || 'User banned',
        `${variables.user.fullName || variables.user.email} is now banned.`,
      )
    },
    onError: (mutationError, variables) => {
      const message =
        mutationError instanceof Error ? mutationError.message : 'Unable to ban user'
      setDialogError(message)
      showToast(
        'bad',
        `Could not ban ${variables.user.username ? `@${variables.user.username}` : variables.user.email}`,
        message,
      )
    },
  })

  const unbanMutation = useMutation({
    mutationFn: (user: AdminUser) => unbanUser(user.id),
    onSuccess: (result, user) => {
      recordBanResult(user.id, {
        status: 'ACTIVE',
        banReason: null,
        bannedAt: null,
        bannedBy: null,
      })
      setDialogError(null)
      setUnbanTarget(null)
      showToast(
        'good',
        result.message || 'User unbanned',
        `${user.fullName || user.email} is active again.`,
      )
    },
    onError: (mutationError, user) => {
      const message =
        mutationError instanceof Error ? mutationError.message : 'Unable to unban user'
      setDialogError(message)
      showToast(
        'bad',
        `Could not unban ${user.username ? `@${user.username}` : user.email}`,
        message,
      )
    },
  })

  const openBanDialog = (target: AdminUser) => {
    setToast(null)
    setDialogError(null)
    setBanTarget(target)
  }

  const openUnbanDialog = (target: AdminUser) => {
    setToast(null)
    setDialogError(null)
    setUnbanTarget(target)
  }

  const openUserDetail = (userId: string) => {
    setToast(null)
    setSelectedUserId(userId)
  }

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault()
    applySearchImmediately()
  }

  const totalUsers = meta?.total ?? 0
  const lastPage = Math.max(1, meta?.lastPage ?? 1)
  const currentPage = Math.min(page, lastPage)
  const mutationPending = banMutation.isPending || unbanMutation.isPending

  return (
    <section
      className="flex flex-col gap-4"
      aria-labelledby="admin-users-title"
      aria-busy={initialLoading}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 className="sr-only" id="admin-users-title">
          User management
        </h2>
        <p className="text-xs text-ink-3">
          Directory moderation · search by name, @username, or email
        </p>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs lowercase tabular-nums text-ink-3">
            {lastUpdatedAt
              ? `${isStale ? 'stale · ' : ''}updated ${new Date(lastUpdatedAt).toLocaleTimeString()}`
              : error
                ? 'unavailable'
                : 'loading directory'}
          </span>
          <button
            type="button"
            onClick={refreshNow}
            disabled={refreshing}
            aria-busy={refreshing}
            aria-label="Refresh users"
            title="Refresh users"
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

      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-col gap-2.5 rounded-card border border-line bg-panel px-4 py-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1 sm:max-w-md">
          <Label htmlFor="admin-users-search">Search users</Label>
          <div className="relative">
            <Search
              size={14}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3"
            />
            <Input
              id="admin-users-search"
              type="search"
              value={searchInput}
              maxLength={120}
              onChange={(event) => updateSearch(event.target.value)}
              placeholder="Filter by name, @username, or email…"
              style={{
                paddingLeft: '2.125rem',
                paddingRight: searchInput ? '2.125rem' : undefined,
              }}
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => updateSearch('')}
                className="absolute right-2 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-control text-ink-3 hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs tabular-nums text-ink-3">
          {searching ? (
            <span>Searching…</span>
          ) : hasUsableData ? (
            <span>
              <span className="font-mono font-semibold text-ink-2">
                {totalUsers.toLocaleString()}
              </span>{' '}
              {totalUsers === 1 ? 'account' : 'accounts'}
              {debouncedSearch ? ` matching "${debouncedSearch}"` : ''}
            </span>
          ) : null}
        </div>
      </form>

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
                ? 'Refresh failed. Showing previously loaded users.'
                : 'User directory is temporarily unavailable.'}
            </strong>{' '}
            {error}
          </p>
        </div>
      )}

      {initialLoading ? (
        <div
          className="overflow-hidden rounded-card border border-line bg-panel"
          aria-label="Loading users"
        >
          <SkeletonRows rows={8} rowClassName="py-3.5" />
        </div>
      ) : !hasUsableData && error ? (
        <EmptyState
          icon={CircleOff}
          role="alert"
          title="Unable to load user directory."
          description="Verify your admin session and try refreshing."
          action={
            <Button variant="secondary" size="sm" onClick={refreshNow}>
              Retry
            </Button>
          }
        />
      ) : users.length === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title={debouncedSearch ? 'No matching users' : 'No users found'}
          description={
            debouncedSearch
              ? 'No account matched that name, username, or email.'
              : 'Accounts will appear here once registered.'
          }
          action={
            debouncedSearch ? (
              <Button variant="secondary" size="sm" onClick={() => updateSearch('')}>
                Clear search
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-card border border-line bg-panel md:block">
            <table className="au-table">
              <caption className="sr-only">
                Registered Velora accounts with status and moderation actions
              </caption>
              <thead>
                <tr>
                  <th scope="col">User</th>
                  <th scope="col">Email</th>
                  <th scope="col">Status</th>
                  <th scope="col">Created</th>
                  <th scope="col" className="text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((row) => {
                  const isBanned = row.status === 'BANNED'
                  const isSelf = Boolean(currentAdmin?.id && row.id === currentAdmin.id)
                  const restriction = getUserBanRestriction(row, currentAdmin)

                  return (
                    <tr
                      key={row.id}
                      onClick={(event) => {
                        if ((event.target as HTMLElement).closest('button, a')) return
                        openUserDetail(row.id)
                      }}
                      className="cursor-pointer"
                    >
                      <td>
                        <div className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className={cn(
                              'flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                              isBanned
                                ? 'border-bad-soft bg-bad-soft text-bad'
                                : 'border-line bg-raised text-ink-2',
                            )}
                          >
                            {getAvatarInitial(row)}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openUserDetail(row.id)}
                                className="truncate text-left text-[13px] font-medium text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                              >
                                {row.fullName || 'Unnamed user'}
                              </button>
                              {isSelf && <Badge tone="info">You</Badge>}
                              {row.roles?.includes('ADMIN') && !isSelf && (
                                <Badge tone="neutral">Admin</Badge>
                              )}
                            </div>
                            <p className="truncate font-mono text-xs text-ink-3">
                              {row.username ? `@${row.username}` : 'No username'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="font-mono text-xs text-ink-2 [overflow-wrap:anywhere]">
                        {row.email || '—'}
                      </td>

                      <td>
                        <div className="flex flex-col items-start gap-1">
                          <Badge tone={isBanned ? 'bad' : 'good'} dot>
                            {isBanned ? 'Banned' : 'Active'}
                          </Badge>
                          {isBanned && (row.banReason || row.bannedAt) && (
                            <div className="max-w-xs text-xs leading-snug text-ink-2">
                              {row.banReason && (
                                <p className="line-clamp-2 [overflow-wrap:anywhere]">
                                  {row.banReason}
                                </p>
                              )}
                              {row.bannedAt && (
                                <p className="font-mono text-[11px] tabular-nums text-ink-3">
                                  {formatDate(row.bannedAt)}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      <td
                        className="whitespace-nowrap font-mono text-xs tabular-nums text-ink-2"
                        title={row.createdAt || undefined}
                      >
                        {formatDate(row.createdAt)}
                      </td>

                      <td>
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openUserDetail(row.id)}
                          >
                            Details
                          </Button>
                          {isBanned ? (
                            <Button
                              key="unban"
                              variant="secondary"
                              size="sm"
                              disabled={mutationPending}
                              onClick={() => openUnbanDialog(row)}
                            >
                              <ShieldCheck size={13} aria-hidden="true" />
                              Unban
                            </Button>
                          ) : (
                            <Button
                              key="ban"
                              variant="danger"
                              size="sm"
                              disabled={restriction.disabled || mutationPending}
                              title={restriction.reason ?? undefined}
                              aria-label={
                                restriction.disabled && restriction.reason
                                  ? `Ban disabled: ${restriction.reason}`
                                  : `Ban ${row.fullName || row.email}`
                              }
                              onClick={() => openBanDialog(row)}
                            >
                              <ShieldBan size={13} aria-hidden="true" />
                              Ban
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-2.5 md:hidden">
            {users.map((row) => {
              const isBanned = row.status === 'BANNED'
              const isSelf = Boolean(currentAdmin?.id && row.id === currentAdmin.id)
              const restriction = getUserBanRestriction(row, currentAdmin)

              return (
                <article
                  key={row.id}
                  className="flex flex-col gap-3 rounded-card border border-line bg-panel p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'flex size-9 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                          isBanned
                            ? 'border-bad-soft bg-bad-soft text-bad'
                            : 'border-line bg-raised text-ink-2',
                        )}
                      >
                        {getAvatarInitial(row)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openUserDetail(row.id)}
                            className="truncate text-left text-sm font-semibold text-ink hover:underline focus-visible:outline-2 focus-visible:outline-brand"
                          >
                            {row.fullName || 'Unnamed user'}
                          </button>
                          {isSelf && <Badge tone="info">You</Badge>}
                        </div>
                        <p className="truncate font-mono text-xs text-ink-3">
                          {row.username ? `@${row.username}` : 'No username'}
                        </p>
                      </div>
                    </div>
                    <Badge tone={isBanned ? 'bad' : 'good'} dot>
                      {isBanned ? 'Banned' : 'Active'}
                    </Badge>
                  </div>

                  <dl className="grid gap-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-ink-3">Email</dt>
                      <dd className="min-w-0 truncate font-mono text-ink-2">{row.email}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-ink-3">Created</dt>
                      <dd className="font-mono tabular-nums text-ink-2">
                        {formatDate(row.createdAt)}
                      </dd>
                    </div>
                    {isBanned && (row.banReason || row.bannedAt) && (
                      <div className="mt-1 rounded-control border border-bad-soft bg-bad-soft/20 px-2.5 py-2">
                        {row.banReason && (
                          <p className="text-xs text-ink [overflow-wrap:anywhere]">
                            {row.banReason}
                          </p>
                        )}
                        {row.bannedAt && (
                          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-ink-3">
                            {formatDate(row.bannedAt)}
                          </p>
                        )}
                      </div>
                    )}
                  </dl>

                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openUserDetail(row.id)}
                    >
                      Details
                    </Button>
                    {isBanned ? (
                      <Button
                        key="unban"
                        variant="secondary"
                        size="sm"
                        disabled={mutationPending}
                        onClick={() => openUnbanDialog(row)}
                      >
                        <ShieldCheck size={13} aria-hidden="true" />
                        Unban
                      </Button>
                    ) : (
                      <Button
                        key="ban"
                        variant="danger"
                        size="sm"
                        disabled={restriction.disabled || mutationPending}
                        title={restriction.reason ?? undefined}
                        onClick={() => openBanDialog(row)}
                      >
                        <ShieldBan size={13} aria-hidden="true" />
                        Ban
                      </Button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>

          <nav
            aria-label="Users pagination"
            className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-panel px-4 py-2.5 text-xs"
          >
            <span className="font-mono tabular-nums text-ink-3">
              Page {currentPage} of {lastPage} · {totalUsers.toLocaleString()} total
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage <= 1 || refreshing}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                <ChevronLeft size={14} aria-hidden="true" />
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage >= lastPage || refreshing}
                onClick={() => setPage((value) => Math.min(lastPage, value + 1))}
              >
                Next
                <ChevronRight size={14} aria-hidden="true" />
              </Button>
            </div>
          </nav>
        </>
      )}

      <UserDetailDrawer
        user={selectedUser}
        currentAdminId={currentAdmin?.id ?? null}
        mutationPending={mutationPending}
        onClose={() => setSelectedUserId(null)}
        onRequestBan={openBanDialog}
        onRequestUnban={openUnbanDialog}
      />

      <BanUserDialog
        user={banTarget}
        pending={banMutation.isPending}
        serverError={dialogError}
        onClose={() => {
          setDialogError(null)
          setBanTarget(null)
        }}
        onConfirm={(user, reason) => banMutation.mutate({ user, reason })}
      />

      <UnbanUserDialog
        user={unbanTarget}
        pending={unbanMutation.isPending}
        serverError={dialogError}
        onClose={() => {
          setDialogError(null)
          setUnbanTarget(null)
        }}
        onConfirm={(user) => unbanMutation.mutate(user)}
      />

      <AdminToast toast={toast} onDismiss={() => setToast(null)} />
    </section>
  )
}
