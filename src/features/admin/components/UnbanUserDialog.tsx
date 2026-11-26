import * as Dialog from '@radix-ui/react-dialog'
import { Loader2, ShieldCheck, X } from 'lucide-react'

import { Button } from '@/shared/components/ui'
import type { AdminUser } from '../model'

type UnbanUserDialogProps = {
  user: AdminUser | null
  pending: boolean
  serverError: string | null
  onClose: () => void
  onConfirm: (user: AdminUser) => void
}

export function UnbanUserDialog({
  user,
  pending,
  serverError,
  onClose,
  onConfirm,
}: UnbanUserDialogProps) {
  return (
    <Dialog.Root
      open={user !== null}
      onOpenChange={(open) => {
        if (!open && !pending) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[55] bg-[var(--au-overlay)] backdrop-blur-[4px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[55] w-[min(480px,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 rounded-dialog border border-line bg-panel p-5 shadow-modal focus:outline-none">
          {user && (
            <>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                    Account moderation
                  </p>
                  <Dialog.Title className="mt-1 text-base font-semibold text-ink">
                    Unban account
                  </Dialog.Title>
                  <Dialog.Description className="mt-1 text-[13px] leading-relaxed text-ink-2">
                    Lift the ban and allow{' '}
                    <span className="font-medium text-ink">
                      {user.fullName || user.email}
                    </span>{' '}
                    to sign in again.
                  </Dialog.Description>
                </div>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    disabled={pending}
                    aria-label="Close unban dialog"
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-control text-ink-2 transition-colors hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:pointer-events-none disabled:opacity-50"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </Dialog.Close>
              </div>

              <dl className="mt-4 grid gap-2 rounded-control border border-line bg-raised/40 p-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-3">Email</dt>
                  <dd className="min-w-0 truncate font-mono text-ink">{user.email}</dd>
                </div>
                {user.username && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-3">Username</dt>
                    <dd className="font-mono text-ink">@{user.username}</dd>
                  </div>
                )}
                {user.banReason && (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-ink-3">Current ban reason</dt>
                    <dd className="text-right text-ink [overflow-wrap:anywhere]">
                      {user.banReason}
                    </dd>
                  </div>
                )}
              </dl>

              {serverError && (
                <p
                  role="alert"
                  className="mt-3 rounded-control border border-bad-soft bg-bad-soft/60 px-3 py-2 text-[13px] text-bad"
                >
                  {serverError}
                </p>
              )}

              <div className="mt-4 flex justify-end gap-2">
                <Dialog.Close asChild>
                  <Button variant="secondary" disabled={pending}>
                    Cancel
                  </Button>
                </Dialog.Close>
                <Button
                  type="button"
                  disabled={pending}
                  onClick={() => onConfirm(user)}
                >
                  {pending ? (
                    <>
                      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                      <span>Unbanning…</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={14} aria-hidden="true" />
                      <span>Confirm unban</span>
                    </>
                  )}
                </Button>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
