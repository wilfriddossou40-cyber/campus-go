import { Compass } from 'lucide-react'
import Link from '@/routes/Link.jsx'

export default function CampusGoBrand({
  href = '#accueil',
  variant = 'dark',
}) {
  const estClair = variant === 'light'
  const classesLien = estClair
    ? 'inline-flex w-fit items-center gap-3 rounded-sm text-campus-navy-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-700'
    : 'inline-flex w-fit items-center gap-3 rounded-sm text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-500'

  const contenu = (
    <>
      <span
        aria-hidden="true"
        className={`grid size-10 shrink-0 place-items-center rounded-xl ${
          estClair
            ? 'bg-campus-navy-950 text-white'
            : 'bg-white text-campus-teal-700'
        }`}
      >
        <Compass size={22} strokeWidth={2.3} />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-bold tracking-[0.08em]">
          CAMPUS{' '}
          <span
            className={
              estClair ? 'text-campus-teal-700' : 'text-campus-teal-500'
            }
          >
            GO
          </span>
        </span>
        <span
          className={`mt-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] ${
            estClair ? 'text-slate-500' : 'text-slate-300'
          }`}
        >
          ISGG · Bénin
        </span>
      </span>
    </>
  )

  if (href.startsWith('/')) {
    return (
      <Link
        to={href}
        aria-label="Campus Go, accueil de l'ISGG Bénin"
        className={classesLien}
      >
        {contenu}
      </Link>
    )
  }

  return (
    <a
      href={href}
      aria-label="Campus Go, accueil de l'ISGG Bénin"
      className={classesLien}
    >
      {contenu}
    </a>
  )
}
