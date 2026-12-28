import { LoaderCircle } from 'lucide-react'
import { useEffect } from 'react'

export default function ConfirmDialog({
  ouverte,
  titre,
  description,
  libelleConfirmer,
  libelleAnnuler = 'Retour',
  variante = 'primary',
  enCours = false,
  onConfirmer,
  onAnnuler,
}) {
  useEffect(() => {
    if (!ouverte) {
      return undefined
    }

    const surTouche = (event) => {
      if (event.key === 'Escape' && !enCours) {
        onAnnuler?.()
      }
    }

    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  }, [ouverte, enCours, onAnnuler])

  if (!ouverte) {
    return null
  }

  const styleConfirmer =
    variante === 'danger'
      ? 'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600'
      : 'bg-campus-teal-500 text-campus-navy-950 hover:bg-campus-teal-400 focus-visible:outline-campus-teal-700'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-campus-navy-950/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !enCours) {
          onAnnuler?.()
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-titre"
        aria-describedby="confirm-dialog-description"
        className="w-full max-w-md rounded-2xl border border-campus-slate-200 bg-white p-6 shadow-[0_24px_60px_rgba(16,38,63,0.25)]"
      >
        <h2
          id="confirm-dialog-titre"
          className="text-xl font-semibold tracking-[-0.03em] text-campus-navy-950"
        >
          {titre}
        </h2>
        <p
          id="confirm-dialog-description"
          className="mt-3 text-sm leading-6 text-slate-600"
        >
          {description}
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onAnnuler}
            disabled={enCours}
            autoFocus
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-campus-slate-200 bg-white px-5 text-sm font-semibold text-campus-navy-950 transition-colors hover:border-campus-teal-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
          >
            {libelleAnnuler}
          </button>
          <button
            type="button"
            onClick={onConfirmer}
            disabled={enCours}
            aria-busy={enCours}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-70 motion-reduce:transition-none ${styleConfirmer}`}
          >
            {enCours ? (
              <LoaderCircle
                aria-hidden="true"
                size={16}
                className="animate-spin motion-reduce:animate-none"
              />
            ) : null}
            {libelleConfirmer}
          </button>
        </div>
      </div>
    </div>
  )
}
