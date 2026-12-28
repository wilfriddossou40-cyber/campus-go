import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  Clock,
  MapPin,
  RefreshCw,
  Tag,
  Users,
  Wallet,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import FormAlert from '@/components/auth/FormAlert.jsx'
import AppFooter from '@/components/navigation/AppFooter.jsx'
import AppHeader from '@/components/navigation/AppHeader.jsx'
import StatutBadge from '@/components/outings/StatutBadge.jsx'
import { useAuth } from '@/context/AuthContext.js'
import Link from '@/routes/Link.jsx'
import { recupererSortiePublique } from '@/services/sortiesService.js'
import { extraireMessageProbleme } from '@/utils/erreursApi.js'
import { ROLE_ETUDIANT, ROLE_ORGANISATEUR } from '@/utils/roles.js'
import {
  estDateLimitePassee,
  estDebutSortiePasse,
  formaterDate,
  formaterHeure,
  formaterPrix,
  placesDisponiblesSortie,
  pourcentageDisponible,
  visuelSortie,
} from '@/utils/sorties.js'

function ElementInformation({ icone: Icone, libelle, children }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-xl border border-campus-slate-200 bg-campus-slate-50 text-campus-teal-700"
      >
        <Icone size={17} />
      </span>
      <div className="min-w-0">
        <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500">
          {libelle}
        </dt>
        <dd className="mt-1 break-words text-sm font-semibold leading-5 text-campus-navy-950">
          {children}
        </dd>
      </div>
    </div>
  )
}

function EtatIntrouvable() {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-campus-slate-200 bg-white p-8 text-center shadow-[0_16px_40px_rgba(16,38,63,0.06)] sm:p-10">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-campus-teal-700">
        Sortie indisponible
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-[-0.04em] text-campus-navy-950">
        Sortie introuvable
      </h1>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-600">
        Cette sortie n’existe pas ou n’est plus publiée. Elle a peut-être été
        retirée ou annulée par son organisateur.
      </p>
      <Link
        to="/sorties"
        className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-campus-teal-500 px-5 text-sm font-bold text-campus-navy-950 transition-colors hover:bg-campus-teal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
      >
        <ArrowLeft aria-hidden="true" size={16} />
        Voir les sorties publiées
      </Link>
    </div>
  )
}

function ChargementDetail() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <div className="h-4 w-56 animate-pulse rounded-full bg-slate-200" />
      <div className="h-[280px] w-full animate-pulse rounded-2xl bg-slate-200 sm:h-[380px] sm:rounded-3xl" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_350px]">
        <div className="space-y-6">
          <div className="h-36 animate-pulse rounded-2xl bg-white" />
          <div className="h-64 animate-pulse rounded-2xl bg-white" />
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-white" />
      </div>
      <span className="sr-only">Chargement du détail de la sortie…</span>
    </div>
  )
}

function ActionReservation({ sortie }) {
  const { statut, utilisateur } = useAuth()
  const places = placesDisponiblesSortie(sortie)
  const complete = sortie.statut === 'Complete' || places === 0
  const close = estDateLimitePassee(sortie) || estDebutSortiePasse(sortie)

  if (statut === 'chargement') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mt-6 border-t border-campus-slate-200 pt-5"
      >
        <div
          aria-hidden="true"
          className="h-12 w-full animate-pulse rounded-full bg-campus-slate-200"
        />
        <span className="sr-only">Vérification de votre session…</span>
      </div>
    )
  }

  const classesSecondaire =
    'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-campus-slate-200 bg-white px-5 text-sm font-semibold text-campus-navy-950 transition-colors hover:border-campus-teal-500 hover:text-campus-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none'

  if (utilisateur?.role === ROLE_ORGANISATEUR) {
    return (
      <div className="mt-6 border-t border-campus-slate-200 pt-5">
        <Link to="/organisateur/sorties" className={classesSecondaire}>
          Gérer mes sorties
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
        <p className="mt-2.5 text-xs leading-5 text-slate-500">
          Les actions de gestion de vos sorties sont disponibles dans votre
          espace organisateur.
        </p>
      </div>
    )
  }

  if (complete) {
    return (
      <div className="mt-6 border-t border-campus-slate-200 pt-5">
        <button
          type="button"
          disabled
          className="inline-flex min-h-12 w-full cursor-not-allowed items-center justify-center rounded-full bg-campus-slate-200 px-5 text-sm font-semibold text-slate-500"
        >
          Sortie complète
        </button>
        <p className="mt-2.5 text-xs leading-5 text-slate-500">
          Toutes les places disponibles ont été attribuées.
        </p>
      </div>
    )
  }

  if (close) {
    return (
      <div className="mt-6 border-t border-campus-slate-200 pt-5">
        <button
          type="button"
          disabled
          className="inline-flex min-h-12 w-full cursor-not-allowed items-center justify-center rounded-full bg-campus-slate-200 px-5 text-sm font-semibold text-slate-500"
        >
          Réservations closes
        </button>
        <p className="mt-2.5 text-xs leading-5 text-slate-500">
          La date limite de réservation est dépassée.
        </p>
      </div>
    )
  }

  if (utilisateur?.role === ROLE_ETUDIANT) {
    return (
      <div className="mt-6 border-t border-campus-slate-200 pt-5">
        <button
          type="button"
          disabled
          className="inline-flex min-h-12 w-full cursor-not-allowed items-center justify-center rounded-full bg-campus-slate-200 px-5 text-sm font-semibold text-slate-500"
        >
          Réserver ma place
        </button>
        <p className="mt-2.5 text-xs leading-5 text-slate-500">
          La réservation en ligne sera disponible dans une prochaine version.
        </p>
      </div>
    )
  }

  return (
    <div className="mt-6 border-t border-campus-slate-200 pt-5">
      <Link
        to="/connexion"
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-campus-teal-500 px-5 text-sm font-bold text-campus-navy-950 transition-colors hover:bg-campus-teal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
      >
        Se connecter pour réserver
        <ArrowRight aria-hidden="true" size={16} />
      </Link>
      <p className="mt-2.5 text-xs leading-5 text-slate-500">
        Connectez-vous avec votre compte étudiant. La réservation en ligne sera
        disponible dans une prochaine version.
      </p>
    </div>
  )
}

export default function DetailSortiePage({ params }) {
  const identifiantBrut = String(params?.id ?? '')
  const idValide = /^\d+$/.test(identifiantBrut) && Number(identifiantBrut) > 0
  const id = idValide ? Number(identifiantBrut) : null

  const [sortie, setSortie] = useState(null)
  const [etat, setEtat] = useState(idValide ? 'chargement' : 'introuvable')
  const [erreur, setErreur] = useState(null)
  const [rechargement, setRechargement] = useState(0)

  useEffect(() => {
    if (!idValide) {
      return undefined
    }

    const controleur = new AbortController()
    const charger = async () => {
      setEtat('chargement')
      setErreur(null)
      try {
        const donnees = await recupererSortiePublique(id, {
          signal: controleur.signal,
        })
        if (controleur.signal.aborted) {
          return
        }
        setSortie(donnees)
        setEtat('pret')
      } catch (erreurChargement) {
        if (
          controleur.signal.aborted ||
          erreurChargement?.name === 'AbortError'
        ) {
          return
        }
        if (erreurChargement?.status === 404) {
          setSortie(null)
          setEtat('introuvable')
          return
        }
        setErreur(
          extraireMessageProbleme(
            erreurChargement,
            'Impossible de charger cette sortie. Veuillez réessayer.',
          ),
        )
        setEtat('erreur')
      }
    }

    charger()
    return () => controleur.abort()
  }, [id, idValide, rechargement])

  const visuel = sortie ? visuelSortie(sortie) : null
  const places = sortie ? placesDisponiblesSortie(sortie) : null
  const capacite = sortie ? Number(sortie.nombrePlaces) : 0
  const pourcentage = sortie ? pourcentageDisponible(sortie) : 0
  const organisateur = sortie
    ? `${sortie.organisateurPrenom ?? ''} ${sortie.organisateurNom ?? ''}`.trim() ||
      '—'
    : '—'

  return (
    <div className="flex min-h-svh flex-col bg-campus-slate-50 text-campus-navy-950">
      <AppHeader espace="public" />

      <main className="flex-1 pb-16">
        <div className="mx-auto max-w-7xl px-5 pt-7 sm:px-8 sm:pt-9 lg:px-12">
          <nav aria-label="Fil d’Ariane" className="text-[11px] font-medium">
            <ol className="flex flex-wrap items-center gap-2 text-slate-500">
              <li>
                <Link
                  to="/"
                  className="rounded-sm hover:text-campus-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700"
                >
                  Accueil
                </Link>
              </li>
              <li aria-hidden="true">›</li>
              <li>
                <Link
                  to="/sorties"
                  className="rounded-sm hover:text-campus-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700"
                >
                  Découvrir les sorties
                </Link>
              </li>
              <li aria-hidden="true">›</li>
              <li aria-current="page" className="font-semibold text-campus-navy-950">
                Détail
              </li>
            </ol>
          </nav>

          <div className="mt-5">
            {etat === 'chargement' ? <ChargementDetail /> : null}

            {etat === 'introuvable' ? <EtatIntrouvable /> : null}

            {etat === 'erreur' ? (
              <div className="rounded-2xl border border-campus-slate-200 bg-white p-5 sm:p-6">
                <FormAlert>
                  {erreur ||
                    'Impossible de charger cette sortie. Veuillez réessayer.'}
                </FormAlert>
                <button
                  type="button"
                  onClick={() => setRechargement((valeur) => valeur + 1)}
                  className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-campus-teal-500 px-5 text-sm font-bold text-campus-navy-950 transition-colors hover:bg-campus-teal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
                >
                  <RefreshCw aria-hidden="true" size={16} />
                  Réessayer
                </button>
              </div>
            ) : null}

            {etat === 'pret' && sortie ? (
              <>
                <section
                  aria-labelledby="detail-sortie-titre"
                  className="relative isolate flex min-h-[300px] items-end overflow-hidden rounded-2xl bg-campus-navy-950 text-white sm:min-h-[380px] sm:rounded-3xl lg:min-h-[420px]"
                >
                  <img
                    src={visuel.src}
                    alt={visuel.alt}
                    decoding="async"
                    className="absolute inset-0 -z-20 h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 bg-linear-to-t from-campus-navy-950/90 via-campus-navy-950/35 to-campus-navy-950/10"
                  />
                  <div className="absolute right-5 top-5">
                    <StatutBadge statut={sortie.statut} />
                  </div>
                  <div className="w-full p-6 sm:p-9 lg:p-10">
                    <span className="inline-flex min-h-7 items-center rounded-full border border-white/35 bg-campus-navy-950/35 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-white">
                      {sortie.typeSortie || 'Sortie académique'}
                    </span>
                    <h1
                      id="detail-sortie-titre"
                      className="mt-3 max-w-4xl text-[clamp(1.9rem,4.2vw,3.25rem)] font-bold leading-[1.05] tracking-[-0.045em] text-white"
                    >
                      {sortie.titre}
                    </h1>
                  </div>
                </section>

                <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_360px]">
                  <div className="min-w-0 space-y-6">
                    <section
                      aria-labelledby="presentation-sortie-titre"
                      className="rounded-2xl border border-campus-slate-200 bg-white p-6 shadow-[0_10px_28px_rgba(16,38,63,0.04)] sm:p-7"
                    >
                      <h2
                        id="presentation-sortie-titre"
                        className="text-xl font-semibold tracking-[-0.03em] text-campus-navy-950"
                      >
                        Présentation de la sortie
                      </h2>
                      <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">
                        {sortie.description || 'Aucune description fournie.'}
                      </p>
                    </section>

                    <section
                      aria-labelledby="informations-sortie-titre"
                      className="rounded-2xl border border-campus-slate-200 bg-white p-6 shadow-[0_10px_28px_rgba(16,38,63,0.04)] sm:p-7"
                    >
                      <h2
                        id="informations-sortie-titre"
                        className="text-xl font-semibold tracking-[-0.03em] text-campus-navy-950"
                      >
                        Informations principales
                      </h2>
                      <dl className="mt-5 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                        <ElementInformation
                          icone={CalendarDays}
                          libelle="Date de la sortie"
                        >
                          <time dateTime={sortie.dateSortie?.slice(0, 10)}>
                            {formaterDate(sortie.dateSortie)}
                          </time>
                        </ElementInformation>
                        <ElementInformation icone={Clock} libelle="Heure de début">
                          {formaterHeure(sortie.heureDebut)}
                        </ElementInformation>
                        <ElementInformation icone={Clock} libelle="Heure de fin">
                          {sortie.heureFin
                            ? formaterHeure(sortie.heureFin)
                            : 'Non précisée'}
                        </ElementInformation>
                        <ElementInformation icone={MapPin} libelle="Lieu">
                          {sortie.lieu || '—'}
                        </ElementInformation>
                        <ElementInformation
                          icone={CalendarDays}
                          libelle="Date limite de réservation"
                        >
                          {formaterDate(sortie.dateLimiteReservation)}
                        </ElementInformation>
                        <ElementInformation icone={Users} libelle="Public concerné">
                          {sortie.publicConcerne || '—'}
                        </ElementInformation>
                        <ElementInformation icone={Tag} libelle="Type de sortie">
                          {sortie.typeSortie || '—'}
                        </ElementInformation>
                        <ElementInformation
                          icone={Building2}
                          libelle="Organisateur"
                        >
                          {organisateur}
                        </ElementInformation>
                        <ElementInformation
                          icone={Wallet}
                          libelle="Frais de participation"
                        >
                          {formaterPrix(sortie.prix)}
                        </ElementInformation>
                        <ElementInformation icone={Users} libelle="Capacité totale">
                          {capacite} {capacite > 1 ? 'places' : 'place'}
                        </ElementInformation>
                      </dl>
                    </section>
                  </div>

                  <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
                    <div className="rounded-2xl border border-campus-slate-200 bg-white p-6 shadow-[0_12px_34px_rgba(16,38,63,0.06)]">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-campus-teal-700">
                          Places disponibles
                        </p>
                        <StatutBadge statut={sortie.statut} />
                      </div>

                      <p className="mt-3 text-xl font-semibold tracking-[-0.03em] text-campus-navy-950">
                        {places === 0
                          ? `0 place disponible sur ${capacite}`
                          : `${places ?? 0} ${places > 1 ? 'places' : 'place'} disponible${places > 1 ? 's' : ''} sur ${capacite}`}
                      </p>

                      <div
                        role="progressbar"
                        aria-label="Places disponibles"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={pourcentage}
                        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-campus-slate-200"
                      >
                        <div
                          className={`h-full rounded-full ${
                            places === 0 ? 'bg-slate-400' : 'bg-campus-teal-500'
                          }`}
                          style={{ width: `${pourcentage}%` }}
                        />
                      </div>

                      <ul className="mt-5 space-y-3.5 border-t border-campus-slate-200 pt-5 text-sm">
                        <li className="flex items-start gap-2.5">
                          <CalendarDays
                            aria-hidden="true"
                            size={16}
                            className="mt-0.5 shrink-0 text-campus-teal-700"
                          />
                          <span
                            className={
                              estDateLimitePassee(sortie)
                                ? 'font-medium text-red-700'
                                : 'text-slate-600'
                            }
                          >
                            {estDateLimitePassee(sortie)
                              ? `Date limite de réservation dépassée (${formaterDate(sortie.dateLimiteReservation)}).`
                              : `Réservation ouverte jusqu’au ${formaterDate(sortie.dateLimiteReservation)}.`}
                          </span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <Clock
                            aria-hidden="true"
                            size={16}
                            className="mt-0.5 shrink-0 text-campus-teal-700"
                          />
                          <span className="text-slate-600">
                            Début de la sortie : {formaterDate(sortie.dateSortie)} à{' '}
                            {formaterHeure(sortie.heureDebut)}
                            {sortie.heureFin
                              ? `, fin à ${formaterHeure(sortie.heureFin)}`
                              : ''}
                            .
                          </span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <Wallet
                            aria-hidden="true"
                            size={16}
                            className="mt-0.5 shrink-0 text-campus-teal-700"
                          />
                          <span className="text-slate-600">
                            Frais de participation : {formaterPrix(sortie.prix)}.
                          </span>
                        </li>
                      </ul>

                      <ActionReservation sortie={sortie} />
                    </div>
                  </aside>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </main>

      <AppFooter espace="public" />
    </div>
  )
}
