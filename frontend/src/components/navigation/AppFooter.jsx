import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import Link from '@/routes/Link.jsx'

const LIENS_PUBLICS = [
  { to: '/', libelle: 'Accueil' },
  { to: '/sorties', libelle: 'Découvrir les sorties' },
]

const LIENS_ORGANISATEUR = [
  { to: '/organisateur/sorties', libelle: 'Mes sorties' },
  { to: '/organisateur/sorties/nouvelle', libelle: 'Créer une sortie' },
  { to: '/', libelle: 'Accueil public' },
]

export default function AppFooter({ espace = 'public' }) {
  const liens = espace === 'organisateur' ? LIENS_ORGANISATEUR : LIENS_PUBLICS

  return (
    <footer className="border-t border-white/10 bg-campus-navy-950 text-white">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-14 lg:px-12">
        <div className="flex flex-col justify-between gap-10 border-b border-white/15 pb-10 md:flex-row md:items-start">
          <div className="max-w-md">
            <CampusGoBrand href="/" />
            <p className="mt-5 text-[10px] font-semibold uppercase leading-4 tracking-[0.08em] text-campus-teal-400">
              ISGG — Institut Supérieur de Génie Civil et de Gestion
            </p>
            <p className="mt-4 max-w-sm text-sm leading-7 text-slate-300">
              La plateforme officielle des sorties académiques, visites de
              chantiers et découvertes professionnelles du campus.
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Navigation
            </p>
            <nav
              aria-label="Navigation de pied de page"
              className="mt-4 flex flex-col gap-3 text-sm font-medium"
            >
              {liens.map((lien) => (
                <Link
                  key={lien.to}
                  to={lien.to}
                  className="w-fit rounded-sm text-slate-200 transition-colors hover:text-campus-teal-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-500 motion-reduce:transition-none"
                >
                  {lien.libelle}
                </Link>
              ))}
            </nav>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Campus
            </p>
            <p className="mt-4 text-sm font-medium text-slate-200">
              Cotonou, Bénin
            </p>
            <p className="mt-2 max-w-[220px] text-xs leading-5 text-slate-400">
              Institut Supérieur de Génie Civil et de Gestion
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CAMPUS GO — ISGG Bénin.</p>
          <p>Institut Supérieur de Génie Civil et de Gestion</p>
        </div>
      </div>
    </footer>
  )
}
