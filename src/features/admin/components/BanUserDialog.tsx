import * as Dialog from '@radix-ui/react-dialog'
import { Loader2, ShieldBan, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { Button, Label, Textarea } from '@/shared/components/ui'
import {
  BAN_REASON_MAX_LENGTH,
  BAN_REASON_MIN_LENGTH,
  validateBanReason,
  type AdminUser,
} from '../model'

type BanUserDialogProps = {
  user: AdminUser | null
  pending: boolean
  serverError: string | null
  onClose: () => void
  onConfirm: (user: AdminUser, reason: string) => void
}

export function BanUserDialog({
  user,
  pending,
  serverError,
  onClose,
  onConfirm,
}: BanUserDialogProps) {
  const [reasonInput, setReasonInput] = useState('')
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    if (!user) return
    setReasonInput('')
    setSubmitted(false)
  }, [user?.id])

  const validation = validateBanReason(reasonInput)
  const trimmedLength = reasonInput.trim().length
  const showValidationError = submitted && !validation.valid

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!user || pending) return
    setSubmitted(true)
    if (!validation.valid) return
    onConfirm(user, validation.reason)
  }

  return (
    <Dialog.Root
      open={user !== null}
      onOpenChange={(open) => {
        if (!open && !pending) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[55] bg-[var(--au-overlay)] backdrop-blur-[4px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[55] w-[min(520px,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 rounded-dialog border border-line bg-panel p-5 shadow-modal focus:outline-none">
          {user && (
            <>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-bad">
                    Account moderation
                  </p>
                  <Dialog.Title className="mt-1 text-base font-semibold text-ink">
                    Ban account
                  </Dialog.Title>
                  <Dialog.Description className="mt-1 text-[13px] leading-relaxed text-ink-2">
                    Immediately revokes active sessions and blocks sign-in for{' '}
                    <span className="font-medium text-ink">
                      {user.fullName || user.email}
                    </span>
                    {user.username ? (
                      <span className="font-mono text-xs text-ink-3">
                        {' '}
                        (@{user.username})
                      </span>
                    ) : null}
                    .
                  </Dialog.Description>
                </div>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    disabled={pending}
                    aria-label="Close ban dialog"
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-control text-ink-2 transition-colors hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:pointer-events-none disabled:opacity-50"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </Dialog.Close>
              </div>

              <div className="mt-3 rounded-control border border-line bg-raised/50 px-3 py-2 text-xs text-ink-2">
                <span className="text-ink-3">Account: </span>
                <span className="font-mono text-ink">{user.email}</span>
              </div>

              <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="ban-reason-input">Ban reason</Label>
                    <span className="font-mono text-[11px] tabular-nums text-ink-3">
                      {trimmedLength} / {BAN_REASON_MAX_LENGTH}
                    </span>
                  </div>
                  <Textarea
                    id="ban-reason-input"
                    autoFocus
                    value={reasonInput}
                    maxLength={BAN_REASON_MAX_LENGTH}
                    disabled={pending}
                    onChange={(event) => setReasonInput(event.target.value)}
                    placeholder={`Describe why this account is being banned (${BAN_REASON_MIN_LENGTH}–${BAN_REASON_MAX_LENGTH} characters)…`}
                    aria-invalid={showValidationError}
                    aria-describedby="ban-reason-help"
                  />
                  <p id="ban-reason-help" className="text-xs text-ink-3">
                    Required ({BAN_REASON_MIN_LENGTH} to {BAN_REASON_MAX_LENGTH} characters).
                  </p>
                  {showValidationError && validation.error && (
                    <p role="alert" className="text-xs font-medium text-bad">
                      {validation.error}
                    </p>
                  )}
                </div>

                {serverError && (
                  <p
                    role="alert"
                    className="rounded-control border border-bad-soft bg-bad-soft/60 px-3 py-2 text-[13px] text-bad"
                  >
                    {serverError}
                  </p>
                )}

                <div className="mt-1 flex justify-end gap-2">
                  <Dialog.Close asChild>
                    <Button variant="secondary" disabled={pending}>
                      Cancel
                    </Button>
                  </Dialog.Close>
                  <Button type="submit" variant="danger" disabled={pending}>
                    {pending ? (
                      <>
                        <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                        <span>Banning…</span>
                      </>
                    ) : (
                      <>
                        <ShieldBan size={14} aria-hidden="true" />
                        <span>Confirm ban</span>
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
