export default function SqueletteCartes({
  nombre = 3,
  colonnes = 'sm:grid-cols-2 lg:grid-cols-3',
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Chargement des sorties"
      className={`grid grid-cols-1 gap-5 ${colonnes}`}
    >
      {Array.from({ length: nombre }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="overflow-hidden rounded-2xl border border-campus-slate-200 bg-white"
        >
          <div className="aspect-[16/10] w-full animate-pulse bg-slate-200" />
          <div className="space-y-3 p-5">
            <div className="h-3 w-24 animate-pulse rounded-full bg-slate-200" />
            <div className="h-5 w-3/4 animate-pulse rounded-full bg-slate-200" />
            <div className="h-3 w-full animate-pulse rounded-full bg-slate-100" />
            <div className="h-3 w-2/3 animate-pulse rounded-full bg-slate-100" />
            <div className="h-10 w-full animate-pulse rounded-full bg-slate-200" />
          </div>
        </div>
      ))}
      <span className="sr-only">Chargement des sorties…</span>
    </div>
  )
}
