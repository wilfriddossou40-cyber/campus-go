import { ArrowLeft, LogOut, LoaderCircle } from 'lucide-react'
import { useRef, useState } from 'react'
import FormAlert from '@/components/auth/FormAlert.jsx'
import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import { useAuth } from '@/context/AuthContext.js'
import Link from '@/routes/Link.jsx'
import { useRouter } from '@/routes/routerContext.js'
import { extraireMessageApi } from '@/utils/erreursApi.js'
import { libelleRole } from '@/utils/roles.js'

function InformationUtilisateur({ libelle, valeur }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
        {libelle}
      </dt>
      <dd className="mt-1 break-words text-sm font-medium text-campus-navy-950">
        {valeur || '—'}
      </dd>
    </div>
  )
}

export default function EspaceBienvenue({ titre, description }) {
  const { utilisateur, deconnecter } = useAuth()
  const { navigate } = useRouter()
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState(null)
  const deconnexionEnCours = useRef(false)

  const gererDeconnexion = async () => {
    if (deconnexionEnCours.current) {
      return
    }

    deconnexionEnCours.current = true
    setEnCours(true)
    setErreur(null)

    try {
      await deconnecter()
      navigate('/connexion', {
        replace: true,
        state: { deconnexionReussie: true },
      })
    } catch (erreurDeconnexion) {
      setErreur(
        extraireMessageApi(
          erreurDeconnexion,
          'Impossible de vous déconnecter. Veuillez réessayer.',
        ),
      )
    } finally {
      deconnexionEnCours.current = false
      setEnCours(false)
    }
  }

  return (
    <div className="flex min-h-svh flex-col bg-campus-slate-50 text-campus-navy-950">
      <header className="bg-campus-navy-950 text-white">
        <div className="mx-auto flex min-h-[76px] max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <CampusGoBrand href="/" />
          <Link
            to="/"
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/30 px-4 text-[13px] font-semibold text-white transition-colors hover:border-campus-teal-500 hover:text-campus-teal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-500 motion-reduce:transition-none"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            <span>Retour à l&apos;accueil</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
        <section className="rounded-2xl border border-campus-slate-200 bg-white p-6 shadow-[0_16px_40px_rgba(16,38,63,0.06)] sm:p-10">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-campus-teal-700">
            <span aria-hidden="true" className="h-px w-6 bg-campus-teal-500" />
            Votre espace CAMPUS GO
          </p>
          <h1 className="mt-3 text-[clamp(2rem,4vw,2.75rem)] font-bold leading-[1.05] tracking-[-0.045em] text-campus-navy-950">
            {titre}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
            {description}
          </p>

          {utilisateur ? (
            <dl className="mt-8 grid gap-x-8 gap-y-5 border-t border-campus-slate-200 pt-6 sm:grid-cols-2 lg:grid-cols-3">
              <InformationUtilisateur
                libelle="Nom complet"
                valeur={`${utilisateur.prenom ?? ''} ${utilisateur.nom ?? ''}`.trim()}
              />
              <InformationUtilisateur
                libelle="Rôle"
                valeur={libelleRole(utilisateur.role)}
              />
              <InformationUtilisateur
                libelle="Adresse e-mail"
                valeur={utilisateur.email}
              />
              <InformationUtilisateur
                libelle="Matricule"
                valeur={utilisateur.matricule}
              />
              <InformationUtilisateur
                libelle="Filière"
                valeur={utilisateur.filiere}
              />
              <InformationUtilisateur
                libelle="Niveau"
                valeur={utilisateur.niveau}
              />
            </dl>
          ) : null}

          {erreur ? (
            <div className="mt-6">
              <FormAlert>{erreur}</FormAlert>
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={gererDeconnexion}
              disabled={enCours}
              aria-busy={enCours}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-campus-navy-950 px-5 text-sm font-semibold text-white transition-colors hover:bg-campus-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 disabled:cursor-not-allowed disabled:opacity-70 motion-reduce:transition-none"
            >
              {enCours ? (
                <LoaderCircle
                  aria-hidden="true"
                  size={17}
                  className="animate-spin motion-reduce:animate-none"
                />
              ) : (
                <LogOut aria-hidden="true" size={17} />
              )}
              <span>{enCours ? 'Déconnexion…' : 'Se déconnecter'}</span>
            </button>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-campus-slate-200 bg-white px-5 text-sm font-semibold text-campus-navy-950 transition-colors hover:border-campus-teal-500 hover:text-campus-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
            >
              Retour à l&apos;accueil
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
