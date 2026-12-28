import { ArrowRight, CalendarDays, MapPin, Users } from 'lucide-react'
import StatutBadge from '@/components/outings/StatutBadge.jsx'
import Link from '@/routes/Link.jsx'
import {
  formaterDate,
  placesDisponiblesSortie,
  visuelSortie,
} from '@/utils/sorties.js'

function libellePlaces(sortie, places) {
  const capacite = Number(sortie.nombrePlaces)
  const motPlace = places > 1 ? 'places' : 'place'
  if (places === null) {
    return `${capacite} ${capacite > 1 ? 'places' : 'place'} au total`
  }
  if (places === 0) {
    return `Aucune place disponible sur ${capacite}`
  }
  if (places <= 5) {
    return `Dernières places : ${places} ${motPlace} sur ${capacite}`
  }
  return `${places} ${motPlace} disponible${places > 1 ? 's' : ''} sur ${capacite}`
}

export default function CarteSortiePublique({ sortie }) {
  const visuel = visuelSortie(sortie)
  const places = placesDisponiblesSortie(sortie)
  const complet = places === 0 || sortie.statut === 'Complete'
  const description = sortie.description?.trim() ?? ''

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-campus-slate-200 bg-white transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-campus-teal-500 hover:shadow-[0_16px_38px_rgba(16,38,63,0.09)] motion-reduce:hover:translate-y-0 motion-reduce:transition-none">
      <div className="relative aspect-[16/10] overflow-hidden bg-campus-slate-100">
        <img
          src={visuel.src}
          alt={visuel.alt}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-campus-navy-950/25 via-transparent to-campus-navy-950/5"
        />
        <div className="absolute right-4 top-4">
          <StatutBadge statut={sortie.statut} />
        </div>
      </div>

      <div className="flex grow flex-col p-5 sm:p-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-campus-teal-700">
          {sortie.typeSortie || 'Sortie académique'}
        </p>
        <h3 className="mt-2 text-xl font-semibold leading-snug tracking-[-0.035em] text-campus-navy-950">
          {sortie.titre}
        </h3>
        {description ? (
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
            {description}
          </p>
        ) : null}

        <div className="mt-4 space-y-2 text-sm text-slate-600">
          <p className="flex items-center gap-2">
            <CalendarDays
              aria-hidden="true"
              size={15}
              className="shrink-0 text-campus-teal-700"
            />
            <time dateTime={sortie.dateSortie?.slice(0, 10)}>
              {formaterDate(sortie.dateSortie)}
            </time>
          </p>
          <p className="flex items-center gap-2">
            <MapPin
              aria-hidden="true"
              size={15}
              className="shrink-0 text-campus-teal-700"
            />
            <span className="min-w-0 break-words">{sortie.lieu || '—'}</span>
          </p>
          <p
            className={`flex items-center gap-2 font-medium ${
              places !== null && places <= 5
                ? 'text-amber-700'
                : 'text-campus-navy-950'
            }`}
          >
            <Users
              aria-hidden="true"
              size={15}
              className="shrink-0 text-campus-teal-700"
            />
            <span>
              {libellePlaces(sortie, places)}
            </span>
          </p>
        </div>

        <div className="mt-auto pt-5">
          <Link
            to={`/sorties/${sortie.id}`}
            aria-label={`Voir les détails de ${sortie.titre}`}
            className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none ${
              complet
                ? 'bg-campus-slate-200 text-campus-navy-950 hover:bg-slate-300'
                : 'bg-campus-teal-500 text-campus-navy-950 hover:bg-campus-teal-400'
            }`}
          >
            Voir les détails
            <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </div>
    </article>
  )
}
