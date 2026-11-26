import { CheckCircle2, TriangleAlert, X } from 'lucide-react'

import { cn } from '@/shared/lib/cn'

export type AdminToastItem = {
  id: number
  tone: 'good' | 'bad'
  title: string
  description?: string
}

type AdminToastProps = {
  toast: AdminToastItem | null
  onDismiss: () => void
}

export function AdminToast({ toast, onDismiss }: AdminToastProps) {
  if (!toast) return null

  const isError = toast.tone === 'bad'

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className={cn(
        'fixed bottom-5 right-5 z-[60] flex w-[min(420px,calc(100vw-2rem))] items-start gap-3 rounded-card border bg-panel px-4 py-3 shadow-modal',
        isError ? 'border-bad-soft' : 'border-ok-soft',
      )}
    >
      {isError ? (
        <TriangleAlert size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-bad" />
      ) : (
        <CheckCircle2 size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-ok" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-ink">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-xs leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
            {toast.description}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="inline-flex size-7 shrink-0 items-center justify-center rounded-control text-ink-3 transition-colors hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  )
}
