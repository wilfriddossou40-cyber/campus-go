import {
  CalendarDays,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import FormAlert from '@/components/auth/FormAlert.jsx'
import EtatVide from '@/components/common/EtatVide.jsx'
import ChampFiltre, {
  CLASSES_CHAMP_FILTRE,
} from '@/components/forms/ChampFiltre.jsx'
import AppFooter from '@/components/navigation/AppFooter.jsx'
import AppHeader from '@/components/navigation/AppHeader.jsx'
import CarteSortiePublique from '@/components/outings/CarteSortiePublique.jsx'
import SqueletteCartes from '@/components/outings/SqueletteCartes.jsx'
import Link from '@/routes/Link.jsx'
import { listerSortiesPubliques } from '@/services/sortiesService.js'
import {
  extraireMessageProbleme,
} from '@/utils/erreursApi.js'
import {
  extraireDateIso,
  formaterDate,
  normaliserRecherche,
} from '@/utils/sorties.js'

const FILTRES_VIDES = {
  recherche: '',
  date: '',
  lieu: '',
  type: '',
  publicConcerne: '',
}

export default function SortiesPubliquesPage() {
  const [sorties, setSorties] = useState([])
  const [etat, setEtat] = useState('chargement')
  const [erreur, setErreur] = useState(null)
  const [filtres, setFiltres] = useState(FILTRES_VIDES)
  const [rechargement, setRechargement] = useState(0)

  useEffect(() => {
    const controleur = new AbortController()

    const charger = async () => {
      setEtat('chargement')
      setErreur(null)
      try {
        const donnees = await listerSortiesPubliques({
          signal: controleur.signal,
        })
        if (controleur.signal.aborted) {
          return
        }
        setSorties(Array.isArray(donnees) ? donnees : [])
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
            'Impossible de charger les sorties. Veuillez réessayer.',
          ),
        )
        setEtat('erreur')
      }
    }

    charger()
    return () => controleur.abort()
  }, [rechargement])

  const options = useMemo(() => {
    const dates = new Map()
    const lieux = new Set()
    const types = new Set()
    const publics = new Set()

    for (const sortie of sorties) {
      const iso = extraireDateIso(sortie.dateSortie)
      if (iso) {
        dates.set(iso, formaterDate(iso))
      }
      if (sortie.lieu?.trim()) {
        lieux.add(sortie.lieu.trim())
      }
      if (sortie.typeSortie?.trim()) {
        types.add(sortie.typeSortie.trim())
      }
      if (sortie.publicConcerne?.trim()) {
        publics.add(sortie.publicConcerne.trim())
      }
    }

    const comparer = (a, b) => a.localeCompare(b, 'fr')
    return {
      dates: [...dates.entries()].sort(([a], [b]) => a.localeCompare(b)),
      lieux: [...lieux].sort(comparer),
      types: [...types].sort(comparer),
      publics: [...publics].sort(comparer),
    }
  }, [sorties])

  const sortiesFiltrees = useMemo(() => {
    const recherche = normaliserRecherche(filtres.recherche.trim())

    return sorties.filter((sortie) => {
      if (
        recherche &&
        !normaliserRecherche(
          [
            sortie.titre,
            sortie.description,
            sortie.lieu,
            sortie.typeSortie,
            sortie.publicConcerne,
          ].join(' '),
        ).includes(recherche)
      ) {
        return false
      }
      if (filtres.date && extraireDateIso(sortie.dateSortie) !== filtres.date) {
        return false
      }
      if (filtres.lieu && sortie.lieu?.trim() !== filtres.lieu) {
        return false
      }
      if (filtres.type && sortie.typeSortie?.trim() !== filtres.type) {
        return false
      }
      if (
        filtres.publicConcerne &&
        sortie.publicConcerne?.trim() !== filtres.publicConcerne
      ) {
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

  const texteCompteur =
    etat === 'pret'
      ? `${sortiesFiltrees.length} sortie${sortiesFiltrees.length > 1 ? 's' : ''} affichée${sortiesFiltrees.length > 1 ? 's' : ''}`
      : etat === 'chargement'
        ? 'Chargement des sorties…'
        : 'Sorties indisponibles'

  return (
    <div className="flex min-h-svh flex-col bg-campus-slate-50 text-campus-navy-950">
      <AppHeader espace="public" />

      <main className="flex-1 pb-16">
        <section className="mx-auto max-w-7xl px-5 pt-10 sm:px-8 sm:pt-12 lg:px-12">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-campus-teal-700">
            Agenda académique · ISGG
          </p>
          <h1 className="mt-3 max-w-3xl text-[clamp(2.2rem,4.6vw,3.75rem)] font-semibold leading-[1.02] tracking-[-0.055em] text-campus-navy-950">
            Découvrez vos prochaines expériences.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
            Visites, voyages d’étude et conférences : trouvez votre prochaine
            sortie académique.
          </p>
        </section>

        <section
          aria-label="Filtres des sorties"
          className="mx-auto mt-7 max-w-7xl px-5 sm:px-8 lg:px-12"
        >
          <div className="rounded-2xl border border-campus-slate-200 bg-white p-4 shadow-[0_12px_32px_rgba(16,38,63,0.04)] sm:p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <ChampFiltre id="filtre-recherche" label="Mot-clé">
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="filtre-recherche"
                    type="search"
                    value={filtres.recherche}
                    onChange={modifierFiltre('recherche')}
                    placeholder="Rechercher une sortie, un lieu…"
                    className={`${CLASSES_CHAMP_FILTRE} pl-10`}
                  />
                </div>
              </ChampFiltre>

              <ChampFiltre id="filtre-date" label="Date">
                <select
                  id="filtre-date"
                  value={filtres.date}
                  onChange={modifierFiltre('date')}
                  className={CLASSES_CHAMP_FILTRE}
                >
                  <option value="">Toutes</option>
                  {options.dates.map(([iso, libelle]) => (
                    <option key={iso} value={iso}>
                      {libelle}
                    </option>
                  ))}
                </select>
              </ChampFiltre>

              <ChampFiltre id="filtre-lieu" label="Lieu">
                <select
                  id="filtre-lieu"
                  value={filtres.lieu}
                  onChange={modifierFiltre('lieu')}
                  className={CLASSES_CHAMP_FILTRE}
                >
                  <option value="">Tous</option>
                  {options.lieux.map((lieu) => (
                    <option key={lieu} value={lieu}>
                      {lieu}
                    </option>
                  ))}
                </select>
              </ChampFiltre>

              <ChampFiltre id="filtre-type" label="Type de sortie">
                <select
                  id="filtre-type"
                  value={filtres.type}
                  onChange={modifierFiltre('type')}
                  className={CLASSES_CHAMP_FILTRE}
                >
                  <option value="">Tous</option>
                  {options.types.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </ChampFiltre>

              <ChampFiltre id="filtre-public" label="Public concerné">
                <select
                  id="filtre-public"
                  value={filtres.publicConcerne}
                  onChange={modifierFiltre('publicConcerne')}
                  className={CLASSES_CHAMP_FILTRE}
                >
                  <option value="">Tous</option>
                  {options.publics.map((publicConcerne) => (
                    <option key={publicConcerne} value={publicConcerne}>
                      {publicConcerne}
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

        <section
          aria-labelledby="liste-sorties-titre"
          className="mx-auto mt-8 max-w-7xl px-5 sm:px-8 lg:px-12"
        >
          <h2 id="liste-sorties-titre" className="sr-only">
            Liste des sorties publiées
          </h2>

          {etat === 'chargement' ? <SqueletteCartes nombre={3} /> : null}

          {etat === 'erreur' ? (
            <div className="rounded-2xl border border-campus-slate-200 bg-white p-5 sm:p-6">
              <FormAlert>
                {erreur ||
                  'Impossible de charger les sorties. Veuillez réessayer.'}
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

          {etat === 'pret' && sorties.length === 0 ? (
            <EtatVide
              icone={CalendarDays}
              titre="Aucune sortie publiée pour le moment"
              description="Les prochaines sorties académiques apparaîtront ici dès leur publication par les organisateurs."
              action={
                <Link
                  to="/"
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-campus-slate-200 bg-white px-5 text-sm font-semibold text-campus-navy-950 transition-colors hover:border-campus-teal-500 hover:text-campus-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
                >
                  Retour à l’accueil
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
              description="Essayez de modifier votre recherche ou réinitialisez les filtres pour retrouver toutes les sorties."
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
            <div className="grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {sortiesFiltrees.map((sortie) => (
                <CarteSortiePublique key={sortie.id} sortie={sortie} />
              ))}
            </div>
          ) : null}
        </section>
      </main>

      <AppFooter espace="public" />
    </div>
  )
}
