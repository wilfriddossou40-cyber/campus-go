import logoEmblem from '@/assets/logo-isgg-emblem.png'

export default function CampusGoBrand({ tone = 'dark', href = '/' }) {
  const onDark = tone === 'dark'

  return (
    <a
      href={href}
      aria-label="Campus Go — ISGG Bénin, retour à l'accueil"
      className="inline-flex w-fit items-center gap-3 rounded-lg"
    >
      <span
        className={`grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-white p-1.5 shadow-sm ring-1 ${
          onDark ? 'ring-white/20' : 'ring-campus-sand-200'
        }`}
      >
        <img
          src={logoEmblem}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-contain"
        />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-heading text-xl font-extrabold tracking-[-0.02em] ${
            onDark ? 'text-white' : 'text-campus-ink-950'
          }`}
        >
          CAMPUS <span className="text-campus-brand-500">GO</span>
        </span>
        <span
          className={`mt-1.5 text-xs font-semibold uppercase tracking-[0.08em] ${
            onDark ? 'text-campus-sand-200' : 'text-campus-ink-600'
          }`}
        >
          ISGG · Bénin
        </span>
      </span>
    </a>
  )
}
