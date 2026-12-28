import {
  CalendarDays,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import FormAlert from '@/components/auth/FormAlert.jsx'
import ConfirmDialog from '@/components/common/ConfirmDialog.jsx'
import EtatVide from '@/components/common/EtatVide.jsx'
import ChampFiltre, {
  CLASSES_CHAMP_FILTRE,
} from '@/components/forms/ChampFiltre.jsx'
import AppFooter from '@/components/navigation/AppFooter.jsx'
import AppHeader from '@/components/navigation/AppHeader.jsx'
import CarteSortieGestion from '@/components/outings/CarteSortieGestion.jsx'
import SqueletteCartes from '@/components/outings/SqueletteCartes.jsx'
import ProtectedRoute from '@/routes/ProtectedRoute.jsx'
import Link from '@/routes/Link.jsx'
import {
  annulerSortie,
  listerMesSorties,
  listerSortiesPubliques,
  publierSortie,
  terminerSortie,
} from '@/services/sortiesService.js'
import { extraireMessageProbleme } from '@/utils/erreursApi.js'
import { ROLE_ORGANISATEUR } from '@/utils/roles.js'
import {
  normaliserRecherche,
  STATUTS_SORTIE,
} from '@/utils/sorties.js'

const FILTRES_VIDES = {
  recherche: '',
  statut: '',
  type: '',
}

const ACTIONS = {
  publier: {
    titre: 'Publier la sortie ?',
    description: (sortie) =>
      `La sortie « ${sortie.titre} » deviendra visible dans la liste publique des sorties. Vous pourrez toujours la modifier ou l’annuler ensuite.`,
    libelleConfirmer: 'Publier la sortie',
    variante: 'primary',
    executer: publierSortie,
    succes: 'La sortie a été publiée.',
    erreur: 'Impossible de publier la sortie. Veuillez réessayer.',
  },
  annuler: {
    titre: 'Annuler la sortie ?',
    description: (sortie) =>
      `La sortie « ${sortie.titre} » passera au statut Annulée et ne sera plus visible dans la liste publique. Les réservations et paiements existants sont conservés, mais cette action est définitive.`,
    libelleConfirmer: 'Annuler la sortie',
    variante: 'danger',
    executer: annulerSortie,
    succes: 'La sortie a été annulée.',
    erreur: 'Impossible d’annuler la sortie. Veuillez réessayer.',
  },
  terminer: {
    titre: 'Terminer la sortie ?',
    description: (sortie) =>
      `La sortie « ${sortie.titre} » passera au statut Terminée. Cette action est définitive.`,
    libelleConfirmer: 'Terminer la sortie',
    variante: 'primary',
    executer: terminerSortie,
    succes: 'La sortie a été terminée.',
    erreur: 'Impossible de terminer la sortie. Veuillez réessayer.',
  },
}

function ContenuMesSorties() {
  const [sorties, setSorties] = useState([])
  const [etat, setEtat] = useState('chargement')
  const [erreur, setErreur] = useState(null)
  const [statutErreur, setStatutErreur] = useState(null)
  const [rechargement, setRechargement] = useState(0)
  const [filtres, setFiltres] = useState(FILTRES_VIDES)
  const [confirmation, setConfirmation] = useState(null)
  const [actionEnCours, setActionEnCours] = useState(null)
  const [erreurAction, setErreurAction] = useState(null)

  useEffect(() => {
    const controleur = new AbortController()

    const charger = async () => {
      setEtat('chargement')
      setErreur(null)
      setStatutErreur(null)
      try {
        const [mesSorties, publiques] = await Promise.all([
          listerMesSorties({ signal: controleur.signal }),
          listerSortiesPubliques({ signal: controleur.signal }).catch(
            () => [],
          ),
        ])
        if (controleur.signal.aborted) {
          return
        }

        const disponibilites = new Map(
          (Array.isArray(publiques) ? publiques : []).map((sortie) => [
            sortie.id,
            sortie,
          ]),
        )

        const enrichies = (Array.isArray(mesSorties) ? mesSorties : []).map(
          (sortie) => {
            const publique = disponibilites.get(sortie.id)
            return publique &&
              typeof publique.placesDisponibles === 'number'
              ? { ...sortie, placesDisponibles: publique.placesDisponibles }
              : sortie
          },
        )

        setSorties(enrichies)
        setEtat('pret')
      } catch (erreurChargement) {
        if (
          controleur.signal.aborted ||
          erreurChargement?.name === 'AbortError'
        ) {
          return
        }
        setErreur(
          extraireMessageProbleme(
            erreurChargement,
            'Impossible de charger vos sorties. Veuillez réessayer.',
          ),
        )
        setStatutErreur(erreurChargement?.status ?? null)
        setEtat('erreur')
      }
    }

    charger()
    return () => controleur.abort()
  }, [rechargement])

  const typesDisponibles = useMemo(() => {
    const types = new Set()
    for (const sortie of sorties) {
      if (sortie.typeSortie?.trim()) {
        types.add(sortie.typeSortie.trim())
      }
    }
    return [...types].sort((a, b) => a.localeCompare(b, 'fr'))
  }, [sorties])

  const sortiesFiltrees = useMemo(() => {
    const recherche = normaliserRecherche(filtres.recherche.trim())
    return sorties.filter((sortie) => {
      if (
        recherche &&
        !normaliserRecherche(`${sortie.titre} ${sortie.lieu}`).includes(
          recherche,
        )
      ) {
        return false
      }
      if (filtres.statut && sortie.statut !== filtres.statut) {
        return false
      }
      if (filtres.type && sortie.typeSortie?.trim() !== filtres.type) {
        return false
      }
      return true
    })
  }, [sorties, filtres])

  const filtresActifs = Object.values(filtres).some((valeur) => valeur !== '')
  const modifierFiltre = (champ) => (event) => {
    setFiltres((actuels) => ({ ...actuels, [champ]: event.target.value }))
  }
  const reinitialiser = () => setFiltres(FILTRES_VIDES)

  const demanderAction = (type, sortie) => {
    if (actionEnCours) {
      return
    }
    setErreurAction(null)
    setConfirmation({ type, sortie })
  }

  const confirmerAction = async () => {
    if (!confirmation || actionEnCours) {
      return
    }
    const { type, sortie } = confirmation
    const action = ACTIONS[type]
    setActionEnCours({ id: sortie.id, action: type })
    setErreurAction(null)
    try {
      await action.executer(sortie.id)
      setConfirmation(null)
      toast.success(action.succes)
      setRechargement((valeur) => valeur + 1)
    } catch (erreurActionApi) {
      setConfirmation(null)
      setErreurAction(
        extraireMessageProbleme(erreurActionApi, action.erreur),
      )
    } finally {
      setActionEnCours(null)
    }
  }

  const actionConfirmee = confirmation ? ACTIONS[confirmation.type] : null
  const texteCompteur =
    etat === 'pret'
      ? `${sortiesFiltrees.length} sortie${sortiesFiltrees.length > 1 ? 's' : ''} sur ${sorties.length}`
      : etat === 'chargement'
        ? 'Chargement de vos sorties…'
        : 'Sorties indisponibles'

  return (
    <div className="flex min-h-svh flex-col bg-campus-slate-50 text-campus-navy-950">
      <AppHeader espace="organisateur" />

      <main className="flex-1 pb-16">
        <section className="mx-auto max-w-7xl px-5 pt-10 sm:px-8 lg:px-12">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-campus-teal-700">
                Espace organisateur · ISGG
              </p>
              <h1 className="mt-3 text-[clamp(2.2rem,4.4vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.055em] text-campus-navy-950">
                Mes sorties
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
                Consultez et gérez les sorties académiques organisées par
                l’ISGG.
              </p>
            </div>
            <Link
              to="/organisateur/sorties/nouvelle"
              className="inline-flex min-h-12 w-fit shrink-0 items-center justify-center gap-2 rounded-full bg-campus-teal-500 px-5 text-sm font-bold text-campus-navy-950 transition-colors hover:bg-campus-teal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
            >
              <Plus aria-hidden="true" size={17} />
              Créer une sortie
            </Link>
          </div>
        </section>

        <section
          aria-label="Filtres de gestion"
          className="mx-auto mt-7 max-w-7xl px-5 sm:px-8 lg:px-12"
        >
          <div className="rounded-2xl border border-campus-slate-200 bg-white p-4 shadow-[0_12px_32px_rgba(16,38,63,0.04)] sm:p-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_220px_220px]">
              <ChampFiltre id="filtre-gestion-recherche" label="Recherche">
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="filtre-gestion-recherche"
                    type="search"
                    value={filtres.recherche}
                    onChange={modifierFiltre('recherche')}
                    placeholder="Rechercher par titre ou lieu…"
                    className={`${CLASSES_CHAMP_FILTRE} pl-10`}
                  />
                </div>
              </ChampFiltre>

              <ChampFiltre id="filtre-gestion-statut" label="Statut">
                <select
                  id="filtre-gestion-statut"
                  value={filtres.statut}
                  onChange={modifierFiltre('statut')}
                  className={CLASSES_CHAMP_FILTRE}
                >
                  <option value="">Statut : Toutes</option>
                  {STATUTS_SORTIE.map((statut) => (
                    <option key={statut.valeur} value={statut.valeur}>
                      {statut.libelle}
                    </option>
                  ))}
                </select>
              </ChampFiltre>

              <ChampFiltre id="filtre-gestion-type" label="Type">
                <select
                  id="filtre-gestion-type"
                  value={filtres.type}
                  onChange={modifierFiltre('type')}
                  className={CLASSES_CHAMP_FILTRE}
                >
                  <option value="">Type : Tous</option>
                  {typesDisponibles.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </ChampFiltre>
            </div>

            <div className="mt-4 flex flex-col gap-3 border-t border-campus-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p
                role="status"
                aria-live="polite"
                className="text-xs font-medium text-slate-500"
              >
                {texteCompteur}
              </p>
              <button
                type="button"
                onClick={reinitialiser}
                disabled={!filtresActifs}
                className="inline-flex min-h-10 w-fit items-center justify-center gap-2 rounded-full border border-campus-slate-200 bg-white px-4 text-xs font-semibold text-campus-navy-950 transition-colors hover:border-campus-teal-500 hover:text-campus-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
              >
                <RotateCcw aria-hidden="true" size={14} />
                Réinitialiser
              </button>
            </div>
          </div>
        </section>

        {erreurAction ? (
          <div className="mx-auto mt-5 max-w-7xl px-5 sm:px-8 lg:px-12">
            <FormAlert>{erreurAction}</FormAlert>
          </div>
        ) : null}

        <section
          aria-labelledby="liste-gestion-titre"
          className="mx-auto mt-7 max-w-7xl px-5 sm:px-8 lg:px-12"
        >
          <h2 id="liste-gestion-titre" className="sr-only">
            Liste de vos sorties
          </h2>

          {etat === 'chargement' ? (
            <SqueletteCartes
              nombre={4}
              colonnes="sm:grid-cols-2 lg:grid-cols-2"
            />
          ) : null}

          {etat === 'erreur' ? (
            <div className="rounded-2xl border border-campus-slate-200 bg-white p-5 sm:p-6">
              <FormAlert>
                {erreur ||
                  'Impossible de charger vos sorties. Veuillez réessayer.'}
              </FormAlert>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setRechargement((valeur) => valeur + 1)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-campus-teal-500 px-5 text-sm font-bold text-campus-navy-950 transition-colors hover:bg-campus-teal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
                >
                  <RefreshCw aria-hidden="true" size={16} />
                  Réessayer
                </button>
                {statutErreur === 401 ? (
                  <Link
                    to="/connexion"
                    className="inline-flex min-h-11 items-center justify-center rounded-full border border-campus-slate-200 bg-white px-5 text-sm font-semibold text-campus-navy-950 hover:border-campus-teal-500 hover:text-campus-teal-700"
                  >
                    Se reconnecter
                  </Link>
                ) : null}
              </div>
            </div>
          ) : null}

          {etat === 'pret' && sorties.length === 0 ? (
            <EtatVide
              icone={CalendarDays}
              titre="Vous n’avez pas encore créé de sortie"
              description="Créez votre première sortie académique pour la retrouver, la publier et la gérer depuis cet espace."
              action={
                <Link
                  to="/organisateur/sorties/nouvelle"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-campus-teal-500 px-5 text-sm font-bold text-campus-navy-950 transition-colors hover:bg-campus-teal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
                >
                  <Plus aria-hidden="true" size={16} />
                  Créer une sortie
                </Link>
              }
            />
          ) : null}

          {etat === 'pret' &&
          sorties.length > 0 &&
          sortiesFiltrees.length === 0 ? (
            <EtatVide
              icone={Search}
              titre="Aucune sortie ne correspond à vos filtres"
              description="Modifiez votre recherche ou réinitialisez les filtres pour retrouver toutes vos sorties."
              action={
                <button
                  type="button"
                  onClick={reinitialiser}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-campus-teal-500 px-5 text-sm font-bold text-campus-navy-950 transition-colors hover:bg-campus-teal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
                >
                  <RotateCcw aria-hidden="true" size={15} />
                  Réinitialiser les filtres
                </button>
              }
            />
          ) : null}

          {etat === 'pret' && sortiesFiltrees.length > 0 ? (
            <div className="grid auto-rows-fr grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6">
              {sortiesFiltrees.map((sortie) => (
                <CarteSortieGestion
                  key={sortie.id}
                  sortie={sortie}
                  actionEnCours={
                    actionEnCours?.id === sortie.id
                      ? actionEnCours.action
                      : null
                  }
                  actionsDesactivees={Boolean(actionEnCours)}
                  onPublier={(cible) => demanderAction('publier', cible)}
                  onAnnuler={(cible) => demanderAction('annuler', cible)}
                  onTerminer={(cible) => demanderAction('terminer', cible)}
                />
              ))}
            </div>
          ) : null}
        </section>
      </main>

      <AppFooter espace="organisateur" />

      <ConfirmDialog
        ouverte={Boolean(confirmation)}
        titre={actionConfirmee?.titre ?? ''}
        description={
          confirmation && actionConfirmee
            ? actionConfirmee.description(confirmation.sortie)
            : ''
        }
        libelleConfirmer={actionConfirmee?.libelleConfirmer ?? 'Confirmer'}
        variante={actionConfirmee?.variante ?? 'primary'}
        enCours={Boolean(actionEnCours)}
        onConfirmer={confirmerAction}
        onAnnuler={() => {
          if (!actionEnCours) {
            setConfirmation(null)
          }
        }}
      />
    </div>
  )
}

export default function MesSortiesPage() {
  return (
    <ProtectedRoute roleAttendu={ROLE_ORGANISATEUR}>
      <ContenuMesSorties />
    </ProtectedRoute>
  )
}
