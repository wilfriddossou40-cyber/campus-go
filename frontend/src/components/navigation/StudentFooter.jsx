import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'

export default function StudentFooter() {
  return (
    <footer className="bg-campus-navy-950 text-white">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-8 border-b border-white/15 pb-8 md:flex-row md:items-start">
          <div className="max-w-sm">
            <CampusGoBrand />
            <p className="mt-4 text-sm leading-6 text-slate-300">Votre espace pour préparer et suivre les sorties académiques de l’ISGG.</p>
          </div>
          <nav aria-label="Navigation de pied de page étudiant" className="flex flex-wrap gap-x-8 gap-y-3 text-sm font-semibold text-slate-300">
            <a className="hover:text-campus-teal-500" href="/">Accueil</a>
            <a className="hover:text-campus-teal-500" href="/sorties">Découvrir les sorties</a>
            <a className="hover:text-campus-teal-500" href="/reservations">Mes réservations</a>
          </nav>
        </div>
        <div className="flex flex-col gap-2 pt-5 text-xs text-slate-400 sm:flex-row sm:justify-between"><p>© {new Date().getFullYear()} CAMPUS GO · ISGG Bénin</p><p>Institut Supérieur de Génie Civil et de Gestion</p></div>
      </div>
    </footer>
  )
}
