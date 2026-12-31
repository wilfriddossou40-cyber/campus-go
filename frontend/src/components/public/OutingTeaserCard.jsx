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
  const complete =
    outing.statut === 'Complete' ||
    (outing.placesDisponibles !== undefined && outing.placesDisponibles < 1)

  return (
    <motion.article
      whileHover={shouldReduceMotion ? undefined : { y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
      className="group relative flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-campus-sand-200 bg-white transition-[border-color,box-shadow] hover:border-campus-brand-500 hover:shadow-[var(--shadow-lift)] focus-within:border-campus-brand-500 focus-within:shadow-[var(--shadow-lift)]"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-campus-sand-100">
        {image ? (
          <img
            src={image}
            alt={imageAlt}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
          />
        ) : (
          <div className="flex h-full items-end bg-[linear-gradient(135deg,#0e0e0e_0%,#2b2724_55%,#a9470a_100%)] p-5 sm:p-6">
            <span className="rounded-full border border-white/30 bg-white/10 px-4 py-2 text-[13px] font-semibold text-white">
              {type}
            </span>
          </div>
        )}
        {complete && (
          <span className="absolute right-4 top-4 rounded-full bg-campus-ink-950/90 px-3 py-1.5 text-[13px] font-semibold text-white">
            Complet
          </span>
        )}
      </div>

      <div className="flex grow flex-col p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-campus-ink-600">
          <CalendarDays aria-hidden="true" size={17} className="shrink-0 text-campus-brand-700" />
          <time dateTime={dateValue}>{date}</time>
        </div>
        <h3 className="mt-3 font-heading text-xl font-bold leading-snug tracking-[-0.02em] text-campus-ink-950">
          {title}
        </h3>
        <p className="mt-2 line-clamp-3 text-[15px] leading-6 text-campus-ink-700">
          {outing.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="inline-flex items-center gap-2 font-medium text-campus-ink-700">
            <MapPin aria-hidden="true" size={17} className="shrink-0 text-campus-brand-700" />
            {location}
          </span>
          {outing.prix !== undefined && (
            <span className="font-bold text-campus-ink-950">
              {outing.prix === 0 ? 'Gratuit' : `${Number(outing.prix).toLocaleString('fr-FR')} FCFA`}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-campus-sand-200 pt-4">
          <span className="text-[13px] font-medium text-campus-ink-600">
            {outing.placesDisponibles === undefined
              ? type
              : complete
                ? 'Plus de places'
                : `${outing.placesDisponibles} place(s) disponible(s)`}
          </span>
          <a
            href={id ? `/sorties/${id}` : '/sorties'}
            aria-label={id ? `Voir la sortie : ${title}` : `Découvrir : ${title}`}
            className="group/link inline-flex min-h-10 items-center gap-2 rounded-full border border-campus-sand-300 bg-white py-1 pl-4 pr-1 text-sm font-semibold text-campus-ink-950 transition-colors hover:border-campus-brand-500 hover:bg-campus-brand-50"
          >
            <span>{id ? 'Voir la sortie' : 'Découvrir'}</span>
            <span className="grid size-8 place-items-center rounded-full bg-campus-brand-500 text-campus-ink-950 transition-colors group-hover/link:bg-campus-brand-400">
              <MoveUpRight aria-hidden="true" size={15} />
            </span>
          </a>
        </div>
      </div>
    </motion.article>
  )
}
