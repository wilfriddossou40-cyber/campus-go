import { useEffect, useRef } from 'react'

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Retour',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null)

  useEffect(() => {
    if (open) cancelRef.current?.focus()
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !busy) onCancel()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [busy, onCancel, open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-campus-navy-950/55 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) onCancel()
    }}>
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirmation-title"
        aria-describedby="confirmation-description"
        className="w-full max-w-md rounded-2xl border border-campus-slate-200 bg-white p-6 shadow-2xl sm:p-7"
      >
        <h2 id="confirmation-title" className="text-xl font-semibold text-campus-navy-950">{title}</h2>
        <p id="confirmation-description" className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button ref={cancelRef} type="button" disabled={busy} onClick={onCancel} className="inline-flex min-h-11 items-center justify-center rounded-full border border-campus-slate-200 px-5 text-sm font-semibold text-campus-navy-950 disabled:opacity-60">
            {cancelLabel}
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} className={`inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold disabled:opacity-60 ${danger ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-campus-teal-500 text-campus-navy-950 hover:bg-campus-teal-300'}`}>
            {busy ? 'Traitement…' : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}
