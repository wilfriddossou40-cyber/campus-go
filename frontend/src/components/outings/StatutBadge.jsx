import { libelleStatut } from '@/utils/sorties.js'

const STYLES = {
  Brouillon: 'border-slate-200 bg-slate-100 text-slate-700',
  Publiee: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  Complete: 'border-campus-slate-200 bg-white text-campus-navy-950',
  Annulee: 'border-red-200 bg-red-50 text-red-700',
  Terminee: 'border-slate-700 bg-slate-700 text-white',
}

export default function StatutBadge({ statut, className = '' }) {
  const style =
    STYLES[statut] ?? 'border-campus-slate-200 bg-white text-campus-navy-950'

  return (
    <span
      className={`inline-flex min-h-7 w-fit items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold leading-none shadow-sm ${style} ${className}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {libelleStatut(statut)}
    </span>
  )
}
