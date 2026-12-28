import {
  Ban,
  CalendarDays,
  CheckCircle2,
  Globe,
  LoaderCircle,
  MapPin,
  Pencil,
  Users,
} from 'lucide-react'
import StatutBadge from '@/components/outings/StatutBadge.jsx'
import Link from '@/routes/Link.jsx'
import {
  estAnnulable,
  estCloturable,
  estDateLimitePassee,
  estDebutSortiePasse,
  estFinSortiePassee,
  estModifiable,
  estPubliable,
  formaterDate,
  placesDisponiblesSortie,
  pourcentageDisponible,
  visuelSortie,
} from '@/utils/sorties.js'

const classesBoutonBase =
  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none'

function IconeAction({ actionEnCours, Icone }) {
  if (actionEnCours) {
    return (
      <LoaderCircle
        aria-hidden="true"
        size={14}
        className="animate-spin motion-reduce:animate-none"
      />
    )
  }
  return <Icone aria-hidden="true" size={14} />
}

export default function CarteSortieGestion({
  sortie,
  actionEnCours = null,
  actionsDesactivees = false,
  onPublier,
  onAnnuler,
  onTerminer,
}) {
  const visuel = visuelSortie(sortie)
  const modifiable = estModifiable(sortie)
  const publiable = estPubliable(sortie)
  const annulable = estAnnulable(sortie)
  const cloturable = estCloturable(sortie)
  const places = placesDisponiblesSortie(sortie)
  const capacite = Number(sortie.nombrePlaces)
  const pourcentage = pourcentageDisponible(sortie)
  const publicationPossible =
    !estDebutSortiePasse(sortie) && !estDateLimitePassee(sortie)
  const cloturePossible = estFinSortiePassee(sortie)
  const desactive = actionsDesactivees || Boolean(actionEnCours)

  const messageNonModifiable =
    'Seules les sorties en brouillon ou publiées peuvent être modifiées.'
  const messageNonPubliable = !publicationPossible
    ? "La date de la sortie ou la date limite de réservation est dépassée."
    : 'Seules les sorties en brouillon peuvent être publiées.'
  const messageNonCloturable = !cloturePossible
    ? 'La clôture sera possible après la fin de la sortie.'
    : 'Seules les sorties publiées ou complètes peuvent être terminées.'
  const messageNonAnnulable =
    'Cette sortie ne peut plus être annulée dans son statut actuel.'

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-campus-slate-200 bg-white shadow-[0_8px_24px_rgba(16,38,63,0.04)]">
      <div className="relative aspect-[16/9] overflow-hidden bg-campus-slate-100">
        <img
          src={visuel.src}
          alt={visuel.alt}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-campus-navy-950/30 via-transparent to-campus-navy-950/5"
        />
        <span className="absolute left-4 top-4 inline-flex min-h-7 items-center rounded-full bg-campus-navy-950/90 px-3 text-[11px] font-semibold text-white shadow-sm">
          {sortie.typeSortie || 'Sortie académique'}
        </span>
        <div className="absolute right-4 top-4">
          <StatutBadge statut={sortie.statut} />
        </div>
      </div>

      <div className="flex grow flex-col p-5">
        <h3 className="text-lg font-semibold leading-snug tracking-[-0.03em] text-campus-navy-950 sm:text-xl">
          {sortie.titre}
        </h3>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
          <span className="inline-flex items-center gap-2">
            <CalendarDays
              aria-hidden="true"
              size={15}
              className="shrink-0 text-campus-teal-700"
            />
            <time dateTime={sortie.dateSortie?.slice(0, 10)}>
              {formaterDate(sortie.dateSortie)}
            </time>
          </span>
          <span className="inline-flex min-w-0 items-center gap-2">
            <MapPin
              aria-hidden="true"
              size={15}
              className="shrink-0 text-campus-teal-700"
            />
            <span className="break-words">{sortie.lieu || '—'}</span>
          </span>
        </div>

        <div className="mt-4 rounded-xl bg-campus-slate-50 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-campus-navy-950">
              <Users
                aria-hidden="true"
                size={15}
                className="text-campus-teal-700"
              />
              Capacité : {capacite} {capacite > 1 ? 'places' : 'place'}
            </p>
            {places !== null ? (
              <p className="text-xs font-semibold text-campus-navy-950">
                Places disponibles : {places} / {capacite}
              </p>
            ) : null}
          </div>

          {places !== null ? (
            <div className="mt-2.5">
              <div
                role="progressbar"
                aria-label="Places disponibles"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pourcentage}
                className="h-1.5 w-full overflow-hidden rounded-full bg-campus-slate-200"
              >
                <div
                  className={`h-full rounded-full ${
                    places === 0 ? 'bg-slate-400' : 'bg-campus-teal-500'
                  }`}
                  style={{ width: `${pourcentage}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] font-medium text-slate-500">
                {places === 0
                  ? 'Aucune place disponible'
                  : `${pourcentage} % de la capacité encore disponible`}
              </p>
            </div>
          ) : (
            <p className="mt-1.5 text-[11px] leading-5 text-slate-500">
              {sortie.statut === 'Brouillon'
                ? 'Aucune réservation possible avant la publication.'
                : 'Le nombre de places disponibles n’est pas exposé par l’API pour ce statut.'}
            </p>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-campus-slate-200 pt-4">
          {modifiable ? (
            <Link
              to={`/organisateur/sorties/${sortie.id}/modifier`}
              className={`${classesBoutonBase} border border-campus-slate-200 bg-white text-campus-navy-950 hover:border-campus-teal-500 hover:text-campus-teal-700`}
            >
              <Pencil aria-hidden="true" size={14} />
              Modifier
            </Link>
          ) : (
            <button
              type="button"
              disabled
              title={messageNonModifiable}
              className={`${classesBoutonBase} border border-campus-slate-200 bg-white text-campus-navy-950`}
            >
              <Pencil aria-hidden="true" size={14} />
              Modifier
            </button>
          )}

          {publiable ? (
            <button
              type="button"
              onClick={() => onPublier?.(sortie)}
              disabled={desactive || !publicationPossible}
              title={publicationPossible ? 'Publier la sortie' : messageNonPubliable}
              className={`${classesBoutonBase} border border-campus-teal-500/40 bg-campus-teal-50 text-campus-teal-800 hover:bg-campus-teal-100`}
            >
              <IconeAction
                actionEnCours={actionEnCours === 'publier'}
                Icone={Globe}
              />
              Publier
            </button>
          ) : null}

          {cloturable ? (
            <button
              type="button"
              onClick={() => onTerminer?.(sortie)}
              disabled={desactive || !cloturePossible}
              title={cloturePossible ? 'Clôturer la sortie' : messageNonCloturable}
              className={`${classesBoutonBase} border border-campus-navy-950/15 bg-campus-navy-950 text-white hover:bg-campus-navy-900`}
            >
              <IconeAction
                actionEnCours={actionEnCours === 'terminer'}
                Icone={CheckCircle2}
              />
              Terminer
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onAnnuler?.(sortie)}
            disabled={desactive || !annulable}
            title={annulable ? 'Annuler la sortie' : messageNonAnnulable}
            className={`${classesBoutonBase} ml-auto text-red-700 hover:bg-red-50`}
          >
            <IconeAction
              actionEnCours={actionEnCours === 'annuler'}
              Icone={Ban}
            />
            Annuler la sortie
          </button>
        </div>
      </div>
    </article>
  )
}
