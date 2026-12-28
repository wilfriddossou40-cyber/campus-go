export default function EtatVide({
  icone: Icone,
  titre,
  description,
  action,
  className = '',
}) {
  return (
    <div
      className={`rounded-2xl border border-campus-slate-200 bg-white px-6 py-12 text-center shadow-[0_12px_32px_rgba(16,38,63,0.04)] ${className}`}
    >
      {Icone ? (
        <span
          aria-hidden="true"
          className="mx-auto grid size-12 place-items-center rounded-full bg-campus-teal-50 text-campus-teal-700"
        >
          <Icone size={22} />
        </span>
      ) : null}
      <h2 className="mt-4 text-lg font-semibold tracking-[-0.025em] text-campus-navy-950">
        {titre}
      </h2>
      {description ? (
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  )
}
