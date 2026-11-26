import * as Dialog from '@radix-ui/react-dialog'
import { Check, Copy, ShieldBan, ShieldCheck, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Badge, Button } from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import {
  getAvatarInitial,
  getUserBanRestriction,
  type AdminUser,
} from '../model'

type UserDetailDrawerProps = {
  user: AdminUser | null
  currentAdminId: string | null
  mutationPending: boolean
  onClose: () => void
  onRequestBan: (user: AdminUser) => void
  onRequestUnban: (user: AdminUser) => void
}

const formatTimestamp = (value: string | null) => {
  if (!value) return 'Unavailable'
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString()
}

export function UserDetailDrawer({
  user,
  currentAdminId,
  mutationPending,
  onClose,
  onRequestBan,
  onRequestUnban,
}: UserDetailDrawerProps) {
  const [copiedId, setCopiedId] = useState(false)

  useEffect(() => {
    setCopiedId(false)
  }, [user?.id])

  const copyId = async () => {
    if (!user) return
    try {
      await navigator.clipboard.writeText(user.id)
      setCopiedId(true)
      window.setTimeout(() => setCopiedId(false), 1_500)
    } catch {
      setCopiedId(false)
    }
  }

  const restriction = user
    ? getUserBanRestriction(user, { id: currentAdminId })
    : { disabled: false, reason: null }
  const isSelf = Boolean(user && currentAdminId && user.id === currentAdminId)
  const isBanned = user?.status === 'BANNED'

  return (
    <Dialog.Root
      open={user !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--au-overlay)] backdrop-blur-[3px]" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-line bg-canvas shadow-modal focus:outline-none sm:w-[min(560px,92vw)]">
          {user && (
            <>
              <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line bg-panel px-4 py-4 sm:px-5">
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    aria-hidden="true"
                    className={cn(
                      'flex size-10 shrink-0 items-center justify-center rounded-full border text-sm font-semibold',
                      isBanned
                        ? 'border-bad-soft bg-bad-soft text-bad'
                        : 'border-line bg-raised text-ink',
                    )}
                  >
                    {getAvatarInitial(user)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                      Account detail
                    </p>
                    <Dialog.Title className="mt-0.5 truncate text-base font-semibold text-ink">
                      {user.fullName || user.email || 'User account'}
                    </Dialog.Title>
                    <Dialog.Description className="mt-0.5 truncate text-xs text-ink-3">
                      {user.username ? `@${user.username} · ` : ''}
                      <span className="font-mono">{user.email}</span>
                    </Dialog.Description>
                  </div>
                </div>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close account detail"
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-control text-ink-2 transition-colors hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </Dialog.Close>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                <div className="flex flex-col gap-4">
                  <section
                    aria-label="Account status summary"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-panel px-4 py-3"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={isBanned ? 'bad' : 'good'} dot>
                        {isBanned ? 'Banned' : 'Active'}
                      </Badge>
                      {isSelf && <Badge tone="info">Signed-in admin</Badge>}
                      {user.roles?.map((role) => (
                        <Badge key={role} tone="neutral">
                          {role}
                        </Badge>
                      ))}
                    </div>
                    <Button variant="ghost" size="sm" onClick={copyId} className="-mr-2 h-7">
                      {copiedId ? (
                        <Check size={13} aria-hidden="true" />
                      ) : (
                        <Copy size={13} aria-hidden="true" />
                      )}
                      {copiedId ? 'Copied ID' : 'Copy user ID'}
                    </Button>
                  </section>

                  <section
                    aria-labelledby="detail-profile-heading"
                    className="rounded-card border border-line bg-panel p-4"
                  >
                    <h3
                      id="detail-profile-heading"
                      className="text-xs font-semibold uppercase tracking-wider text-ink-3"
                    >
                      Identity & membership
                    </h3>
                    <dl className="mt-3 grid gap-3 text-[13px] sm:grid-cols-2">
                      <div className="min-w-0">
                        <dt className="text-xs text-ink-3">Full name</dt>
                        <dd className="mt-0.5 font-medium text-ink [overflow-wrap:anywhere]">
                          {user.fullName || '—'}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-xs text-ink-3">Username</dt>
                        <dd className="mt-0.5 font-mono text-ink">
                          {user.username ? `@${user.username}` : 'Not set'}
                        </dd>
                      </div>
                      <div className="min-w-0 sm:col-span-2">
                        <dt className="text-xs text-ink-3">Email</dt>
                        <dd className="mt-0.5 font-mono text-ink [overflow-wrap:anywhere]">
                          {user.email || '—'}
                        </dd>
                      </div>
                      <div className="min-w-0 sm:col-span-2">
                        <dt className="text-xs text-ink-3">User ID</dt>
                        <dd className="mt-0.5 font-mono text-xs text-ink-2 [overflow-wrap:anywhere]">
                          {user.id}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-ink-3">Created</dt>
                        <dd
                          className="mt-0.5 font-mono text-xs tabular-nums text-ink"
                          title={user.createdAt || undefined}
                        >
                          {formatTimestamp(user.createdAt)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-ink-3">Roles</dt>
                        <dd className="mt-0.5 text-ink">
                          {user.roles && user.roles.length > 0
                            ? user.roles.join(', ')
                            : 'Not exposed by GET /users'}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  <section
                    aria-labelledby="detail-ban-heading"
                    className={cn(
                      'rounded-card border p-4',
                      isBanned
                        ? 'border-bad-soft bg-bad-soft/20'
                        : 'border-line bg-panel',
                    )}
                  >
                    <h3
                      id="detail-ban-heading"
                      className="text-xs font-semibold uppercase tracking-wider text-ink-3"
                    >
                      Ban status & history
                    </h3>
                    <dl className="mt-3 grid gap-3 text-[13px] sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-ink-3">Ban time</dt>
                        <dd
                          className="mt-0.5 font-mono text-xs tabular-nums text-ink"
                          title={user.bannedAt ?? undefined}
                        >
                          {user.bannedAt
                            ? formatTimestamp(user.bannedAt)
                            : isBanned
                              ? 'Not returned by API'
                              : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-ink-3">Banned by</dt>
                        <dd className="mt-0.5 font-mono text-xs text-ink [overflow-wrap:anywhere]">
                          {user.bannedBy ?? (isBanned ? 'Not returned by API' : '—')}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-xs text-ink-3">Ban reason</dt>
                        <dd className="mt-0.5 text-ink [overflow-wrap:anywhere]">
                          {user.banReason ??
                            (isBanned ? 'Not returned by API' : 'No active ban')}
                        </dd>
                      </div>
                    </dl>
                  </section>
                </div>
              </div>

              <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-line bg-panel px-4 py-3.5 sm:px-5">
                <p className="text-xs text-ink-3">
                  {isBanned
                    ? 'Lifting a ban restores normal sign-in access.'
                    : restriction.reason ?? 'Banning revokes all active sessions immediately.'}
                </p>
                {isBanned ? (
                  <Button
                    type="button"
                    disabled={mutationPending}
                    onClick={() => onRequestUnban(user)}
                  >
                    <ShieldCheck size={14} aria-hidden="true" />
                    Unban user
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="danger"
                    disabled={restriction.disabled || mutationPending}
                    title={restriction.reason ?? undefined}
                    onClick={() => onRequestBan(user)}
                  >
                    <ShieldBan size={14} aria-hidden="true" />
                    Ban user
                  </Button>
                )}
              </footer>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
