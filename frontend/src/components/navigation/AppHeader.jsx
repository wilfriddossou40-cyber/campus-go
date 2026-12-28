import { LoaderCircle, LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import { useAuth } from '@/context/AuthContext.js'
import Link from '@/routes/Link.jsx'
import { useRouter } from '@/routes/routerContext.js'
import { extraireMessageApi } from '@/utils/erreursApi.js'
import { destinationSelonRole, ROLE_ORGANISATEUR } from '@/utils/roles.js'

function initialesUtilisateur(utilisateur) {
  const prenom = utilisateur?.prenom?.trim()?.charAt(0) ?? ''
  const nom = utilisateur?.nom?.trim()?.charAt(0) ?? ''
  const initiales = `${prenom}${nom}`.toUpperCase()
  if (initiales) {
    return initiales
  }
  return (utilisateur?.email?.trim()?.slice(0, 2) || 'CG').toUpperCase()
}

function nomComplet(utilisateur) {
  const nom = `${utilisateur?.prenom ?? ''} ${utilisateur?.nom ?? ''}`.trim()
  return nom || utilisateur?.email || 'Utilisateur'
}

export default function AppHeader({ espace = 'public' }) {
  const { statut, utilisateur, deconnecter } = useAuth()
  const { location, navigate } = useRouter()
  const [menuOuvert, setMenuOuvert] = useState(false)
  const [deconnexionEnCours, setDeconnexionEnCours] = useState(false)

  const estOrganisateur = utilisateur?.role === ROLE_ORGANISATEUR
  const chemin = location.pathname.replace(/\/+$/, '') || '/'

  const liens =
    espace === 'organisateur'
      ? [
          {
            to: '/organisateur/sorties',
            libelle: 'Mes sorties',
            actif: chemin.startsWith('/organisateur/sorties'),
          },
          { to: '/', libelle: 'Accueil public', actif: false },
        ]
      : [
          { to: '/', libelle: 'Accueil', actif: chemin === '/' },
          {
            to: '/sorties',
            libelle: 'Découvrir les sorties',
            actif: chemin === '/sorties' || chemin.startsWith('/sorties/'),
          },
          ...(estOrganisateur
            ? [
                {
                  to: '/organisateur/sorties',
                  libelle: 'Mes sorties',
                  actif: chemin.startsWith('/organisateur/sorties'),
                },
              ]
            : []),
        ]

  const gererDeconnexion = async () => {
    if (deconnexionEnCours) {
      return
    }
    setDeconnexionEnCours(true)
    try {
      await deconnecter()
      setMenuOuvert(false)
      navigate('/connexion', {
        replace: true,
        state: { deconnexionReussie: true },
      })
    } catch (erreur) {
      toast.error(
        extraireMessageApi(
          erreur,
          'Impossible de vous déconnecter. Veuillez réessayer.',
        ),
      )
    } finally {
      setDeconnexionEnCours(false)
    }
  }

  const classesLien = (actif) =>
    `rounded-sm border-b-2 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-500 motion-reduce:transition-none ${
      actif
        ? 'border-campus-teal-500 text-white'
        : 'border-transparent text-slate-300 hover:border-campus-teal-500/60 hover:text-white'
    }`

  const blocUtilisateur = (
    <>
      <Link
        to={destinationSelonRole(utilisateur?.role)}
        title="Accéder à mon espace"
        className="inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-white/5 py-1 pl-1.5 pr-3.5 transition-colors hover:border-campus-teal-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-500 motion-reduce:transition-none"
      >
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-full bg-campus-teal-500 text-[11px] font-bold text-campus-navy-950"
        >
          {initialesUtilisateur(utilisateur)}
        </span>
        <span className="max-w-[150px] truncate text-xs font-medium text-white">
          {nomComplet(utilisateur)}
        </span>
      </Link>
      <button
        type="button"
        onClick={gererDeconnexion}
        disabled={deconnexionEnCours}
        aria-label="Se déconnecter"
        title="Se déconnecter"
        className="grid size-10 shrink-0 place-items-center rounded-full border border-white/20 text-slate-200 transition-colors hover:border-campus-teal-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-500 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
      >
        {deconnexionEnCours ? (
          <LoaderCircle
            aria-hidden="true"
            size={17}
            className="animate-spin motion-reduce:animate-none"
          />
        ) : (
          <LogOut aria-hidden="true" size={17} />
        )}
      </button>
    </>
  )

  return (
    <header className="relative z-30 bg-campus-navy-950 text-white">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
        <CampusGoBrand
          href={espace === 'organisateur' ? '/organisateur/sorties' : '/'}
        />

        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-8 md:flex lg:gap-10"
        >
          {liens.map((lien) => (
            <Link
              key={`${lien.to}-${lien.libelle}`}
              to={lien.to}
              aria-current={lien.actif ? 'page' : undefined}
              className={classesLien(lien.actif)}
            >
              {lien.libelle}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-4 md:flex">
          {statut === 'chargement' ? (
            <span
              aria-hidden="true"
              className="h-10 w-36 animate-pulse rounded-full bg-white/10"
            />
          ) : utilisateur ? (
            blocUtilisateur
          ) : (
            <>
              <Link
                to="/connexion"
                className="rounded-sm py-2 text-sm font-semibold text-white transition-colors hover:text-campus-teal-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-500 motion-reduce:transition-none"
              >
                Connexion
              </Link>
              <Link
                to="/inscription"
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-campus-teal-500 px-5 text-sm font-semibold text-campus-navy-950 transition-colors hover:bg-campus-teal-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none"
              >
                Rejoindre le campus
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label={menuOuvert ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={menuOuvert}
          aria-controls={menuOuvert ? 'app-mobile-navigation' : undefined}
          onClick={() => setMenuOuvert((ouvert) => !ouvert)}
          className="grid size-11 place-items-center rounded-lg text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-500 md:hidden motion-reduce:transition-none"
        >
          {menuOuvert ? (
            <X aria-hidden="true" size={22} />
          ) : (
            <Menu aria-hidden="true" size={22} />
          )}
        </button>
      </div>

      {menuOuvert ? (
        <div
          id="app-mobile-navigation"
          className="border-t border-white/10 px-5 pb-6 pt-3 md:hidden"
        >
          <nav aria-label="Navigation mobile" className="flex flex-col">
            {liens.map((lien) => (
              <Link
                key={`mobile-${lien.to}-${lien.libelle}`}
                to={lien.to}
                onClick={() => setMenuOuvert(false)}
                aria-current={lien.actif ? 'page' : undefined}
                className={`border-b py-3 text-sm font-semibold ${
                  lien.actif
                    ? 'border-campus-teal-500 text-white'
                    : 'border-white/10 text-slate-300'
                }`}
              >
                {lien.libelle}
              </Link>
            ))}
          </nav>

          <div className="mt-5">
            {utilisateur ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-campus-teal-500 text-xs font-bold text-campus-navy-950"
                  >
                    {initialesUtilisateur(utilisateur)}
                  </span>
                  <span className="truncate text-sm font-medium text-white">
                    {nomComplet(utilisateur)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={gererDeconnexion}
                  disabled={deconnexionEnCours}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/25 px-4 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deconnexionEnCours ? (
                    <LoaderCircle
                      aria-hidden="true"
                      size={15}
                      className="animate-spin motion-reduce:animate-none"
                    />
                  ) : (
                    <LogOut aria-hidden="true" size={15} />
                  )}
                  Se déconnecter
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link
                  to="/connexion"
                  onClick={() => setMenuOuvert(false)}
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/30 px-4 text-sm font-medium text-white"
                >
                  Connexion
                </Link>
                <Link
                  to="/inscription"
                  onClick={() => setMenuOuvert(false)}
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-campus-teal-500 px-4 text-sm font-semibold text-campus-navy-950"
                >
                  S’inscrire
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  )
}
