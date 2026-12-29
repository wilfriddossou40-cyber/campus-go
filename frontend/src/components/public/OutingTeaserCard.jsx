import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import { CalendarDays, MapPin, MoveUpRight } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'

export default function OutingTeaserCard({ outing }) {
  const shouldReduceMotion = useReducedMotion()
  const id = outing.id
  const title = outing.titre ?? outing.title
  const type = outing.typeSortie ?? outing.category
  const dateValue = outing.dateSortie ?? outing.date
  const date = format(parseISO(dateValue), 'd MMMM yyyy', { locale: fr })
  const location = outing.lieu ?? outing.destination
  const image = outing.imageUrl ?? outing.image
  const imageAlt = outing.imageAlt ?? `Photo de la sortie : ${title}`
  const complete = outing.statut === 'Complete' || (outing.placesDisponibles !== undefined && outing.placesDisponibles < 1)

  return (
    <motion.article
      whileHover={shouldReduceMotion ? undefined : { y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-campus-slate-200 bg-white transition-[border-color,box-shadow,transform] hover:border-campus-teal-500 hover:shadow-[0_16px_38px_rgba(16,38,63,0.09)] focus-within:-translate-y-1 focus-within:border-campus-teal-500 focus-within:shadow-[0_16px_38px_rgba(16,38,63,0.09)] motion-reduce:focus-within:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-campus-slate-100">
        {image ? (
          <img
            src={image}
            alt={imageAlt}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.035] motion-reduce:transform-none motion-reduce:transition-none"
          />
        ) : (
          <div className="flex h-full items-end bg-linear-to-br from-campus-navy-900 via-campus-navy-800 to-campus-teal-700 p-5 sm:p-6">
            <span className="rounded-full border border-white/50 bg-campus-navy-950/35 px-4 py-2 text-xs font-semibold tracking-wide text-white">
              {type}
            </span>
          </div>
        )}
        {complete && <span className="absolute right-4 top-4 rounded-full bg-campus-navy-950 px-3 py-1.5 text-xs font-semibold text-white">Complet</span>}
      </div>

      <div className="flex grow flex-col p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <CalendarDays aria-hidden="true" size={15} className="shrink-0 text-campus-teal-700" />
          <time dateTime={dateValue}>{date}</time>
        </div>
        <h3 className="mt-3 text-xl font-semibold leading-snug tracking-[-0.035em] text-campus-navy-950">
          {title}
        </h3>
        <p className="mt-2 line-clamp-3 text-[15px] leading-6 text-slate-600">
          {outing.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="inline-flex items-center gap-2 font-medium text-slate-600">
            <MapPin aria-hidden="true" size={15} className="shrink-0 text-campus-teal-700" />
            {location}
          </span>
          {outing.prix !== undefined && <span className="font-semibold text-campus-navy-950">
            {outing.prix === 0 ? 'Gratuit' : `${Number(outing.prix).toLocaleString('fr-FR')} FCFA`}
          </span>}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-campus-slate-200 pt-4">
          <span className="text-xs font-medium text-slate-500">
            {outing.placesDisponibles === undefined ? type : complete ? 'Plus de places' : `${outing.placesDisponibles} place(s) disponible(s)`}
          </span>
          <a
            href={id ? `/sorties/${id}` : '/sorties'}
            aria-label={id ? `Voir la sortie : ${title}` : `Découvrir : ${title}`}
            className="group/link inline-flex min-h-10 items-center gap-2 rounded-full border border-campus-slate-200 bg-white py-1 pl-4 pr-1 text-sm font-semibold text-campus-navy-950 transition-[border-color,background-color,color] hover:border-campus-teal-500 hover:bg-campus-teal-50 hover:text-campus-teal-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
          >
            <span>{id ? 'Voir la sortie' : 'Découvrir'}</span>
            <span className="grid size-8 place-items-center rounded-full bg-campus-teal-500 transition-[background-color,transform] group-hover/link:translate-x-0.5 group-hover/link:bg-campus-teal-300 motion-reduce:transform-none motion-reduce:transition-none">
              <MoveUpRight aria-hidden="true" size={15} />
            </span>
          </a>
        </div>
      </div>
    </motion.article>
  )
}
