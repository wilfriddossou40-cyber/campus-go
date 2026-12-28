import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import { CalendarDays, MapPin, MoveUpRight } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import Link from '@/routes/Link.jsx'

const categoryStyles = {
  'Visite académique': 'bg-campus-teal-50 text-campus-teal-800',
  'Voyage d’étude': 'bg-sky-50 text-sky-800',
  Conférence: 'bg-campus-navy-950 text-white',
}

export default function OutingTeaserCard({ outing }) {
  const shouldReduceMotion = useReducedMotion()
  const formattedDate = format(parseISO(outing.date), 'd MMMM yyyy', {
    locale: fr,
  })

  return (
    <motion.article
      whileHover={shouldReduceMotion ? undefined : { y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-campus-slate-200 bg-white transition-[border-color,box-shadow,transform] hover:border-campus-teal-500 hover:shadow-[0_16px_38px_rgba(16,38,63,0.09)] focus-within:-translate-y-1 focus-within:border-campus-teal-500 focus-within:shadow-[0_16px_38px_rgba(16,38,63,0.09)] motion-reduce:focus-within:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-campus-slate-100">
        <img
          src={outing.image}
          alt={outing.imageAlt}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.035] motion-reduce:transform-none motion-reduce:transition-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-campus-navy-950/35 via-transparent to-campus-navy-950/5"
        />
        <div className="absolute inset-x-4 bottom-4">
          <span
            className={`inline-flex min-h-8 items-center rounded-full px-3.5 text-[11px] font-semibold tracking-wide shadow-sm ${categoryStyles[outing.category] ?? 'bg-white text-campus-navy-950'}`}
          >
            {outing.category}
          </span>
        </div>
      </div>

      <div className="flex grow flex-col p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <CalendarDays
            aria-hidden="true"
            size={15}
            className="shrink-0 text-campus-teal-700"
          />
          <time dateTime={outing.date}>{formattedDate}</time>
        </div>
        <h3 className="mt-3 text-xl font-semibold leading-snug tracking-[-0.035em] text-campus-navy-950">
          {outing.title}
        </h3>
        <p className="mt-2 text-[15px] leading-6 text-slate-600">
          {outing.description}
        </p>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-3 border-t border-campus-slate-200 pt-4">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-600">
            <MapPin
              aria-hidden="true"
              size={15}
              className="shrink-0 text-campus-teal-700"
            />
            {outing.destination}
          </span>
          <Link
            to="/sorties"
            aria-label={`Découvrir ${outing.title}`}
            className="group/link inline-flex min-h-10 items-center gap-2 rounded-full text-sm font-semibold text-campus-navy-950 transition-colors hover:text-campus-teal-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
          >
            <span>Découvrir</span>
            <span className="grid size-8 place-items-center rounded-full border border-campus-slate-200 transition-[border-color,background-color,transform] group-hover/link:translate-x-0.5 group-hover/link:border-campus-teal-500 group-hover/link:bg-campus-teal-50 motion-reduce:transform-none motion-reduce:transition-none">
              <MoveUpRight aria-hidden="true" size={15} />
            </span>
          </Link>
        </div>
      </div>
    </motion.article>
  )
}
