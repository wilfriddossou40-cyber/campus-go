import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import logoIsgg from '@/assets/logo-isgg.png'

export default function StudentFooter() {
  return (
    <footer className="border-t border-white/10 bg-campus-ink-950 text-white">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-8 border-b border-white/10 pb-8 md:flex-row md:items-start">
          <div className="max-w-sm">
            <div className="inline-flex rounded-2xl bg-white p-2.5">
              <img
                src={logoIsgg}
                alt="Logo officiel de l’ISGG — Institut Supérieur de Génie Civil et de Gestion"
                className="h-16 w-auto"
              />
            </div>
            <div className="mt-4">
              <CampusGoBrand />
            </div>
            <p className="mt-3 text-[15px] leading-7 text-campus-sand-200">
              Votre espace pour préparer et suivre les sorties académiques de l’ISGG.
            </p>
          </div>
          <nav
            aria-label="Navigation de pied de page étudiant"
            className="flex flex-wrap gap-x-8 gap-y-3 text-[15px] font-semibold text-campus-sand-200"
          >
            <a className="py-1 transition-colors hover:text-campus-brand-400" href="/">Accueil</a>
            <a className="py-1 transition-colors hover:text-campus-brand-400" href="/sorties">Découvrir les sorties</a>
            <a className="py-1 transition-colors hover:text-campus-brand-400" href="/reservations">Mes réservations</a>
          </nav>
        </div>
        <div className="flex flex-col gap-2 pt-5 text-[13px] text-campus-sand-300 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} CAMPUS GO · ISGG Bénin</p>
          <p>Institut Supérieur de Génie Civil et de Gestion</p>
        </div>
      </div>
    </footer>
  )
}
